// Emberfall Duel — game loop, input, round state machine and the CPU opponent.
// Fixed 60 fps logic: every frame the fighters act on the keys held that frame,
// combat resolves, then the scene is drawn. Deterministic ?shot= scenes pose
// the fighters for the entry's screenshots.

import { ARENA, FIGHTERS, MOVES, createFighter, moveTotalFrames } from './fighters.js';
import {
  resolveMeleeHit, updateProjectiles, updateParticles,
  clampToArena, separateFighters,
} from './combat.js';
import {
  drawStage, drawFighter, drawProjectile, drawParticles,
  drawHud, drawBanner, drawTitle,
} from './render.js';
import {
  ensureAudio, playSwing, playHit, playBlock, playJump,
  playSpecial, playKo, playRoundBell,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const keys = new Set();
const pressed = new Set();
addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
  if (!event.repeat) pressed.add(event.key.toLowerCase());
  keys.add(event.key.toLowerCase());
  ensureAudio();
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  pressed.add('enter');
});

const CONTROLS = [
  { left: 'a', right: 'd', jump: 'w', down: 's', light: 'f', heavy: 'g', special: 'h' },
  { left: 'arrowleft', right: 'arrowright', jump: 'arrowup', down: 'arrowdown', light: ',', heavy: '.', special: '/' },
];

function newMatch(mode) {
  const fighters = [
    createFighter(FIGHTERS[0], 300, 1),
    createFighter(FIGHTERS[1], 660, -1),
  ];
  return {
    mode,
    fighters,
    phase: 'intro',
    phaseFrame: 0,
    round: 1,
    timer: 99,
    frame: 0,
    hitstop: 0,
    shake: 0,
    particles: [],
    projectiles: [],
    events: [],
    winner: null,
    bannerText: 'ROUND 1',
    bannerSub: '',
  };
}

let mode = 'versus';
let screen = 'title';
let match = newMatch(mode);

function resetRound() {
  const wins = match.fighters.map((f) => f.roundsWon);
  match.fighters = [
    createFighter(FIGHTERS[0], 300, 1),
    createFighter(FIGHTERS[1], 660, -1),
  ];
  match.fighters[0].roundsWon = wins[0];
  match.fighters[1].roundsWon = wins[1];
  match.timer = 99;
  match.projectiles = [];
  match.particles = [];
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.bannerText = 'ROUND ' + match.round;
  match.bannerSub = '';
}

function startMove(fighter, moveKey, opponent) {
  const move = MOVES[moveKey];
  if (move.meterCost && fighter.meter < move.meterCost) return;
  if (move.meterCost) fighter.meter -= move.meterCost;
  fighter.move = move;
  fighter.moveFrame = 0;
  fighter.moveHasHit = false;
  fighter.state = 'attack';
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  if (move.rises && fighter.grounded) {
    fighter.vy = -9.5;
    fighter.grounded = false;
  }
  if (move.meterCost) playSpecial(); else playSwing();
}

function cpuInput(fighter, opponent, frame) {
  const input = { left: false, right: false, jump: false, down: false, light: false, heavy: false, special: false };
  const distance = Math.abs(opponent.x - fighter.x);
  const toward = opponent.x > fighter.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';
  const tick = Math.floor(frame / 9);
  if (opponent.move && distance < 130 && tick % 3 !== 0) {
    input[away] = true;
    if (opponent.move.low) input.down = true;
    return input;
  }
  if (distance > 95) {
    input[toward] = true;
    if (fighter.meter >= 35 && tick % 11 === 0) input.special = true;
  } else if (distance > 58) {
    if (tick % 4 === 0) input.light = true;
    else input[toward] = true;
  } else {
    if (tick % 5 === 0) input.heavy = true;
    else if (tick % 2 === 0) input.light = true;
    else input[away] = true;
  }
  if (tick % 17 === 0) input.jump = true;
  return input;
}

function readInput(index, fighter, opponent) {
  if (match.mode === 'cpu' && index === 1) return cpuInput(fighter, opponent, match.frame);
  const c = CONTROLS[index];
  return {
    left: keys.has(c.left),
    right: keys.has(c.right),
    jump: pressed.has(c.jump),
    down: keys.has(c.down),
    light: pressed.has(c.light),
    heavy: pressed.has(c.heavy),
    special: pressed.has(c.special),
  };
}

function updateFighter(fighter, opponent, input) {
  fighter.flashFrames = Math.max(0, fighter.flashFrames - 1);
  if (fighter.shownHealth > fighter.health) {
    fighter.shownHealth = Math.max(fighter.health, fighter.shownHealth - 0.35);
  } else {
    fighter.shownHealth = fighter.health;
  }
  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.stateFrame++;
    fighter.x += fighter.vx;
    fighter.vx *= 0.82;
    if (fighter.stateFrame >= fighter.stunFrames) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
    return;
  }
  if (fighter.move) {
    fighter.moveFrame++;
    if (fighter.move.projectile && fighter.moveFrame === fighter.move.startup) {
      match.projectiles.push({
        x: fighter.x + fighter.facing * 30,
        y: fighter.y - fighter.def.bodyHeight * 0.62,
        vx: fighter.facing * 6.4,
        frame: 0,
        color: fighter.def.colors.aura,
        move: fighter.move,
        targetIndex: match.fighters.indexOf(opponent),
        dead: false,
      });
    }
    if (fighter.moveFrame >= moveTotalFrames(fighter.move)) {
      fighter.move = null;
      fighter.state = 'idle';
    }
    return;
  }

  const holdingBack = (fighter.facing > 0 && input.left) || (fighter.facing < 0 && input.right);
  fighter.blocking = holdingBack || input.down;
  fighter.crouching = input.down;

  if (input.special) { startMove(fighter, fighter.def.specialMove, opponent); return; }
  if (input.heavy) { startMove(fighter, fighter.def.heavyMove, opponent); return; }
  if (input.light) { startMove(fighter, fighter.def.lightMove, opponent); return; }

  if (input.jump && fighter.grounded && !fighter.crouching) {
    fighter.vy = ARENA.jumpVelocity;
    fighter.grounded = false;
    playJump();
  }
  let moveX = 0;
  if (input.left) moveX -= 1;
  if (input.right) moveX += 1;
  if (fighter.crouching) moveX = 0;
  fighter.x += moveX * fighter.def.walkSpeed * (fighter.grounded ? 1 : 0.75);
  fighter.state = moveX !== 0 && fighter.grounded ? 'walk' : 'idle';
  if (fighter.state === 'walk') fighter.walkPhase += 0.32;
  if (fighter.grounded) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }
}

function applyGravity(fighter) {
  if (!fighter.grounded) {
    fighter.vy += ARENA.gravity;
    fighter.y += fighter.vy;
    if (fighter.y >= ARENA.floorY) {
      fighter.y = ARENA.floorY;
      fighter.vy = 0;
      fighter.grounded = true;
    }
  }
}

function handleEvents() {
  for (const event of match.events) {
    if (event.type === 'hit') playHit(event.heavy);
    if (event.type === 'block') playBlock();
    if (event.type === 'ko') {
      playKo();
      endRound(event.loser);
    }
  }
  match.events = [];
}

function endRound(loser) {
  if (match.phase !== 'fight') return;
  const winner = match.fighters.find((f) => f !== loser);
  winner.roundsWon++;
  match.winner = winner;
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  match.bannerText = loser.health <= 0 ? 'K.O.!' : 'TIME UP';
  match.bannerSub = winner.def.name + ' takes the round';
  statusLine.textContent = winner.def.name + ' wins the round.';
}

function updateMatch() {
  match.frame++;
  match.phaseFrame++;
  match.particles = updateParticles(match.particles);
  match.shake *= 0.85;
  if (match.shake < 0.2) match.shake = 0;

  if (match.phase === 'intro') {
    if (match.phaseFrame === 45) { match.bannerText = 'FIGHT!'; match.bannerSub = ''; playRoundBell(); }
    if (match.phaseFrame >= 75) { match.phase = 'fight'; match.phaseFrame = 0; }
    return;
  }
  if (match.phase === 'roundEnd') {
    for (const f of match.fighters) applyGravity(f);
    if (match.phaseFrame >= 170) {
      if (match.winner.roundsWon >= 2) {
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
        match.bannerText = match.winner.def.name + ' WINS';
        match.bannerSub = 'Press Enter to fight again · Esc for title';
        statusLine.textContent = match.winner.def.name + ' wins the match.';
      } else {
        match.round++;
        resetRound();
      }
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    if (pressed.has('enter')) { match = newMatch(mode); }
    if (pressed.has('escape')) { screen = 'title'; }
    return;
  }

  // Fight phase.
  match.timer -= 1 / 60;
  if (match.timer <= 0) {
    match.timer = 0;
    const [a, b] = match.fighters;
    endRound(a.health === b.health ? b : (a.health < b.health ? a : b));
    return;
  }
  if (match.hitstop > 0) {
    match.hitstop--;
    return;
  }
  const [f0, f1] = match.fighters;
  updateFighter(f0, f1, readInput(0, f0, f1));
  updateFighter(f1, f0, readInput(1, f1, f0));
  applyGravity(f0);
  applyGravity(f1);
  clampToArena(f0);
  clampToArena(f1);
  separateFighters(f0, f1);
  resolveMeleeHit(f0, f1, match);
  resolveMeleeHit(f1, f0, match);
  updateProjectiles(match, match.fighters);
  handleEvents();
}

function draw() {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, match.frame);
  for (const p of match.projectiles) drawProjectile(ctx, p, match.frame);
  drawFighter(ctx, match.fighters[0], match.frame);
  drawFighter(ctx, match.fighters[1], match.frame);
  drawParticles(ctx, match.particles);
  ctx.restore();
  drawHud(ctx, match, match.fighters);
  if (match.phase === 'intro') {
    const scale = match.phaseFrame < 45 ? 0.6 + (match.phaseFrame / 45) * 0.4 : 1.15;
    drawBanner(ctx, match.bannerText, match.bannerSub, scale);
  } else if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    drawBanner(ctx, match.bannerText, match.bannerSub, 1);
  }
}

// Deterministic screenshot poses: the same fighters, mid-action, every load.
function poseShot(name) {
  match = newMatch('versus');
  match.phase = 'fight';
  match.timer = 73;
  const [pyra, brine] = match.fighters;
  if (name === 'fight') {
    pyra.x = 430; brine.x = 540;
    pyra.health = 72; pyra.shownHealth = 80; pyra.meter = 48;
    brine.health = 64; brine.shownHealth = 74; brine.meter = 55;
    pyra.move = MOVES.heavy; pyra.moveFrame = MOVES.heavy.startup + 1; pyra.state = 'attack';
    brine.state = 'hitstun'; brine.flashFrames = 4; brine.stunFrames = 19;
    match.frame = 812;
    match.particles = [];
    for (let i = 0; i < 14; i++) {
      match.particles.push({
        x: 515 + Math.cos(i * 1.7) * 16, y: 392 + Math.sin(i * 2.3) * 14,
        vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, life: 12, maxLife: 20,
        color: '#ff7a2a', size: 3,
      });
    }
    match.projectiles = [];
  } else if (name === 'wave') {
    pyra.x = 330; brine.x = 640;
    pyra.health = 88; pyra.shownHealth = 88; pyra.meter = 62;
    brine.health = 51; brine.shownHealth = 51; brine.meter = 10;
    brine.move = MOVES.wave; brine.moveFrame = MOVES.wave.startup + 4; brine.state = 'attack';
    pyra.blocking = true; pyra.state = 'idle';
    match.projectiles = [{
      x: 470, y: 390, vx: -6.4, frame: 18, color: '#2ec9e8',
      move: MOVES.wave, targetIndex: 0, dead: false,
    }];
    match.frame = 1405;
  } else if (name === 'ko') {
    pyra.x = 470; brine.x = 585;
    pyra.health = 34; pyra.shownHealth = 34; pyra.meter = 70;
    brine.health = 0; brine.shownHealth = 6; brine.meter = 22;
    pyra.roundsWon = 1; brine.roundsWon = 1;
    brine.state = 'hitstun'; brine.flashFrames = 3; brine.y = ARENA.floorY - 26; brine.grounded = false;
    match.winner = pyra;
    match.phase = 'matchEnd';
    match.bannerText = 'PYRA WINS';
    match.bannerSub = 'Press Enter to fight again · Esc for title';
    match.frame = 2200;
    match.particles = [];
    for (let i = 0; i < 10; i++) {
      match.particles.push({
        x: 565 + Math.cos(i * 2.1) * 20, y: 380 + Math.sin(i * 1.3) * 16,
        vx: Math.cos(i) * 1.6, vy: Math.sin(i) * 1.6, life: 10, maxLife: 20,
        color: '#ffd23e', size: 3.4,
      });
    }
  } else {
    pyra.x = 300; brine.x = 660;
    match.phase = 'intro';
    match.phaseFrame = 46;
    match.bannerText = 'FIGHT!';
    match.frame = 46;
  }
  screen = 'game';
}

let lastTime = 0;
let accumulator = 0;
function loop(timestamp) {
  requestAnimationFrame(loop);
  if (!lastTime) lastTime = timestamp;
  accumulator += Math.min(100, timestamp - lastTime);
  lastTime = timestamp;
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    if (screen === 'title') {
      match.frame++;
      if (pressed.has('c')) mode = mode === 'versus' ? 'cpu' : 'versus';
      if (pressed.has('enter')) {
        match = newMatch(mode);
        screen = 'game';
      }
    } else {
      updateMatch();
    }
    pressed.clear();
  }
  if (screen === 'title') drawTitle(ctx, match.frame, mode);
  else draw();
}

if (shotMode) {
  poseShot(shotMode);
  draw();
} else {
  requestAnimationFrame(loop);
}
