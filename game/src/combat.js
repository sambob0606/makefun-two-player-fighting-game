// Emberfall Duel — combat resolution: hitboxes, damage, blocking, hitstop,
// projectiles and impact particles. Kept apart from rendering so the rules of
// a hit can be read (and tuned) without touching the drawing code.

import { ARENA, movePhase } from './fighters.js';

export function fighterBodyBox(fighter) {
  const w = fighter.def.bodyWidth;
  const h = fighter.crouching ? fighter.def.bodyHeight * 0.68 : fighter.def.bodyHeight;
  return {
    x: fighter.x - w / 2,
    y: fighter.y - h,
    width: w,
    height: h,
  };
}

export function attackBox(attacker) {
  if (!attacker.move) return null;
  if (movePhase(attacker.move, attacker.moveFrame) !== 'active') return null;
  const m = attacker.move;
  if (m.projectile) return null;
  const reach = m.reach;
  const x = attacker.facing > 0 ? attacker.x + 6 : attacker.x - 6 - reach;
  const baseY = m.low ? attacker.y - 20 : attacker.y - attacker.def.bodyHeight * 0.62;
  const y = m.rises ? attacker.y - attacker.def.bodyHeight - 18 : baseY - m.height / 2;
  return { x, y, width: reach, height: m.height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function spawnHitSparks(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.9);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 0.6,
      life: 10 + Math.random() * 10,
      maxLife: 20,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function applyHit(attacker, defender, move, match, hitX, hitY) {
  const wasBlocking = defender.blocking && defender.grounded && !defender.move;
  const lowBeatsStandBlock = move.low && !defender.crouching;
  const blocked = wasBlocking && !lowBeatsStandBlock;
  const damage = blocked ? move.chip : move.damage;
  defender.health = Math.max(0, defender.health - damage);
  defender.flashFrames = blocked ? 3 : 6;
  defender.vx = attacker.facing * move.pushback * (blocked ? 0.7 : 1);
  defender.state = blocked ? 'blockstun' : 'hitstun';
  defender.stateFrame = 0;
  defender.stunFrames = blocked ? move.blockstun : move.hitstun;
  defender.move = null;
  attacker.meter = Math.min(100, attacker.meter + (move.meterGain || 0) + (blocked ? 1 : 3));
  defender.meter = Math.min(100, defender.meter + (blocked ? 3 : 5));
  match.hitstop = move.hitstop;
  match.shake = blocked ? 2 : Math.min(7, 2 + move.damage * 0.35);
  const sparkColor = blocked ? '#9fd8ff' : attacker.def.colors.aura;
  spawnHitSparks(match.particles, hitX, hitY, sparkColor, blocked ? 8 : 16, blocked ? 2.4 : 3.8);
  match.events.push({
    type: blocked ? 'block' : 'hit',
    heavy: move.damage >= 11,
    x: hitX, y: hitY,
  });
  if (defender.health <= 0) {
    match.events.push({ type: 'ko', loser: defender });
  }
  return blocked;
}

export function resolveMeleeHit(attacker, defender, match) {
  if (!attacker.move || attacker.moveHasHit) return;
  const box = attackBox(attacker);
  if (!box) return;
  const body = fighterBodyBox(defender);
  if (!boxesOverlap(box, body)) return;
  attacker.moveHasHit = true;
  const hitX = defender.x - attacker.facing * 10;
  const hitY = defender.y - defender.def.bodyHeight * 0.6;
  applyHit(attacker, defender, attacker.move, match, hitX, hitY);
}

export function updateProjectiles(match, fighters) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.frame++;
    if (p.frame % 3 === 0) {
      spawnHitSparks(match.particles, p.x, p.y, p.color, 1, 0.7);
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.x > -30 && p.x < ARENA.width + 30 && !p.dead);
  for (const p of match.projectiles) {
    const defender = fighters[p.targetIndex];
    const attacker = fighters[1 - p.targetIndex];
    const body = fighterBodyBox(defender);
    const box = { x: p.x - 14, y: p.y - 12, width: 28, height: 24 };
    if (boxesOverlap(box, body)) {
      p.dead = true;
      applyHit(attacker, defender, p.move, match, p.x, p.y);
    }
  }
  match.projectiles = match.projectiles.filter((p) => !p.dead);
}

export function updateParticles(particles) {
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life--;
  }
  return particles.filter((p) => p.life > 0);
}

export function clampToArena(fighter) {
  const half = fighter.def.bodyWidth / 2;
  fighter.x = Math.max(ARENA.leftWall + half, Math.min(ARENA.rightWall - half, fighter.x));
}

export function separateFighters(a, b) {
  const minGap = (a.def.bodyWidth + b.def.bodyWidth) / 2 + 2;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 60) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    clampToArena(a);
    clampToArena(b);
  }
}
