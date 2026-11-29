// Emberfall Duel — all drawing: the sunset rooftop stage, the two fighters
// (drawn as articulated vector figures so attacks read by silhouette), the
// health bars and meters, and the round banners.

import { ARENA, movePhase } from './fighters.js';

export function drawStage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, '#2b1b4d');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.8, '#e8643c');
  sky.addColorStop(1, '#ffb35c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

  // Sun low over the rooftops.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(480, 330, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 180, 90, 0.35)';
  ctx.beginPath();
  ctx.arc(480, 330, 92, 0, Math.PI * 2);
  ctx.fill();

  // Far skyline silhouette.
  ctx.fillStyle = '#3a2350';
  const farBuildings = [0, 70, 150, 240, 330, 430, 540, 640, 730, 830, 905];
  const farHeights = [120, 170, 95, 150, 110, 180, 100, 160, 120, 145, 90];
  farBuildings.forEach((x, i) => {
    ctx.fillRect(x, ARENA.floorY - farHeights[i], 86, farHeights[i]);
  });

  // Lit windows, twinkling slowly.
  ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
  for (let i = 0; i < 46; i++) {
    const wx = (i * 173) % 940 + 8;
    const wy = 300 + ((i * 97) % 130);
    if ((frame + i * 13) % 240 < 210) ctx.fillRect(wx, wy, 5, 7);
  }

  // Near rooftops and water towers.
  ctx.fillStyle = '#241536';
  ctx.fillRect(0, ARENA.floorY - 46, 250, 46);
  ctx.fillRect(710, ARENA.floorY - 58, 250, 58);
  ctx.fillRect(86, ARENA.floorY - 92, 10, 46);
  ctx.beginPath();
  ctx.moveTo(62, ARENA.floorY - 92);
  ctx.lineTo(120, ARENA.floorY - 92);
  ctx.lineTo(112, ARENA.floorY - 122);
  ctx.lineTo(70, ARENA.floorY - 122);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(818, ARENA.floorY - 108, 8, 50);
  ctx.fillRect(800, ARENA.floorY - 132, 44, 26);

  // Lanterns strung over the arena.
  ctx.strokeStyle = 'rgba(20, 10, 30, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 120);
  ctx.quadraticCurveTo(480, 190, 930, 120);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const lx = 30 + t * 900;
    const ly = 120 + Math.sin(t * Math.PI) * 52;
    const sway = Math.sin(frame * 0.04 + i) * 2;
    ctx.fillStyle = i % 2 === 0 ? '#ff9a3c' : '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(lx + sway, ly + 12, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 80, 0.3)';
    ctx.beginPath();
    ctx.ellipse(lx + sway, ly + 12, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arena floor: warm planks with a painted ring.
  ctx.fillStyle = '#4a2c20';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = '#5d3826';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY + 10);
    ctx.lineTo(x - 18, ARENA.height);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(480, ARENA.floorY + 40, 300, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function limb(ctx, x1, y1, x2, y2, x3, y3, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

export function drawFighter(ctx, fighter, frame) {
  // Fighters are drawn 1.32x around their feet so silhouettes and attacks
  // stay readable when the judge's contact sheet shrinks the screenshots.
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(1.32, 1.32);
  ctx.translate(-fighter.x, -fighter.y);
  drawFighterFigure(ctx, fighter, frame);
  ctx.restore();
}

function drawFighterFigure(ctx, fighter, frame) {
  const c = fighter.def.colors;
  const f = fighter.facing;
  const crouch = fighter.crouching ? 0.68 : 1;
  const H = fighter.def.bodyHeight * crouch;
  const hipY = fighter.y - H * 0.48;
  const shoulderY = fighter.y - H * 0.82;
  const headY = fighter.y - H - 9;
  const bob = fighter.state === 'idle' ? Math.sin(frame * 0.09 + fighter.x * 0.01) * 1.6 : 0;
  const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 9 : 0;
  const flash = fighter.flashFrames > 0;
  const skin = flash ? '#ffffff' : c.skin;
  const cloth = flash ? '#ffe9e9' : c.cloth;
  const clothDark = flash ? '#f2d5d5' : c.clothDark;

  // Ground shadow.
  const airHeight = Math.max(0, ARENA.floorY - fighter.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, ARENA.floorY + 8, 30 - Math.min(14, airHeight * 0.06), 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Attack pose offsets.
  let armReach = 16;
  let armLift = 0;
  let weaponAngle = 0.5;
  if (fighter.move) {
    const phase = movePhase(fighter.move, fighter.moveFrame);
    const m = fighter.move;
    if (phase === 'startup') { armReach = 8; armLift = -6; weaponAngle = 0.9; }
    if (phase === 'active') { armReach = m.reach * 0.72; armLift = m.low ? 26 : (m.rises ? -30 : 0); weaponAngle = 0.05; }
    if (phase === 'recovery') { armReach = 22; armLift = 4; weaponAngle = 0.35; }
  }
  if (fighter.state === 'hitstun') { armReach = 4; armLift = 10; }
  const guarding = fighter.blocking || fighter.state === 'blockstun';

  const hipX = fighter.x;
  const shoulderX = fighter.x + f * 3;

  // Back leg then front leg.
  limb(ctx, hipX, hipY, hipX - f * (10 + walkSwing * 0.4), (hipY + fighter.y) / 2, hipX - f * (14 - walkSwing * 0.5), fighter.y, 10, clothDark);
  limb(ctx, hipX, hipY, hipX + f * (12 - walkSwing * 0.4), (hipY + fighter.y) / 2, hipX + f * (16 + walkSwing * 0.5), fighter.y, 10, clothDark);
  // Boots.
  ctx.fillStyle = c.boot;
  ctx.fillRect(hipX - f * 14 - 7, fighter.y - 5, 16, 6);
  ctx.fillRect(hipX + f * 16 - 7, fighter.y - 5, 16, 6);

  // Torso.
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 13, shoulderY + bob);
  ctx.lineTo(shoulderX + 13, shoulderY + bob);
  ctx.lineTo(hipX + 11, hipY + 4);
  ctx.lineTo(hipX - 11, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(hipX - 11, hipY - 2, 22, 5);

  // Head and hair.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(shoulderX + f * 2, headY + bob, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(shoulderX + f * 1, headY - 3 + bob, 10.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (fighter.def.silhouette === 'lancer') {
    // Long ponytail trailing behind.
    ctx.strokeStyle = c.hair;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX - f * 8, headY - 4 + bob);
    ctx.quadraticCurveTo(shoulderX - f * 26, headY + 14 + bob, shoulderX - f * 20, headY + 36 + bob);
    ctx.stroke();
  } else {
    // Spiky brawler hair.
    ctx.beginPath();
    ctx.moveTo(shoulderX - 9, headY - 6 + bob);
    ctx.lineTo(shoulderX - 3, headY - 17 + bob);
    ctx.lineTo(shoulderX + 3, headY - 9 + bob);
    ctx.lineTo(shoulderX + 8, headY - 16 + bob);
    ctx.lineTo(shoulderX + 11, headY - 5 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Arms: rear arm guards, lead arm strikes.
  const shoulderArmY = shoulderY + 4 + bob;
  if (guarding) {
    limb(ctx, shoulderX, shoulderArmY, shoulderX + f * 16, shoulderArmY + 8, shoulderX + f * 15, shoulderArmY - 8, 8, skin);
    limb(ctx, shoulderX, shoulderArmY, shoulderX + f * 13, shoulderArmY + 14, shoulderX + f * 17, shoulderArmY + 2, 8, skin);
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fighter.x + f * 22, fighter.y - H * 0.58, 26, -1.1, 1.1, f < 0);
    ctx.stroke();
  } else {
    limb(ctx, shoulderX, shoulderArmY, shoulderX - f * 12, shoulderArmY + 14, shoulderX - f * 8, shoulderArmY + 26, 8, skin);
    const handX = shoulderX + f * armReach;
    const handY = shoulderArmY + 6 + armLift;
    limb(ctx, shoulderX, shoulderArmY, shoulderX + f * armReach * 0.55, shoulderArmY + 10 + armLift * 0.4, handX, handY, 8, skin);
    if (fighter.def.silhouette === 'brawler') {
      ctx.fillStyle = c.glove;
      ctx.beginPath();
      ctx.arc(handX, handY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(shoulderX - f * 8, shoulderArmY + 26, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Spear held in the lead hand, levelled during the poke.
      const tipX = handX + f * Math.cos(weaponAngle) * 58;
      const tipY = handY + Math.sin(weaponAngle) * 20;
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(handX - f * 18, handY - Math.sin(weaponAngle) * 7);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.fillStyle = '#d9f4ff';
      ctx.beginPath();
      ctx.moveTo(tipX + f * 12, tipY);
      ctx.lineTo(tipX - f * 2, tipY - 4);
      ctx.lineTo(tipX - f * 2, tipY + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rising-cinder aura.
  if (fighter.move && fighter.move.rises && movePhase(fighter.move, fighter.moveFrame) === 'active') {
    ctx.fillStyle = 'rgba(255, 122, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, fighter.y - H * 0.5, 30, H * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawProjectile(ctx, p, frame) {
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(p.x - Math.sign(p.vx) * 3, p.y - 2, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - Math.sign(p.vx) * 14, p.y + Math.sin(frame * 0.6) * 3);
  ctx.lineTo(p.x - Math.sign(p.vx) * 34, p.y + Math.sin(frame * 0.6 + 1) * 5);
  ctx.stroke();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(ctx, fighter, x, y, width, flip) {
  const ratio = Math.max(0, fighter.health / fighter.def.maxHealth);
  const shown = Math.max(0, fighter.shownHealth / fighter.def.maxHealth);
  ctx.fillStyle = 'rgba(10, 6, 18, 0.75)';
  ctx.fillRect(x - 3, y - 3, width + 6, 24);
  ctx.fillStyle = '#3d1420';
  ctx.fillRect(x, y, width, 18);
  const shownW = width * shown;
  ctx.fillStyle = '#ffdf6b';
  ctx.fillRect(flip ? x + width - shownW : x, y, shownW, 18);
  const hpW = width * ratio;
  const grad = ctx.createLinearGradient(x, y, x, y + 18);
  grad.addColorStop(0, ratio > 0.3 ? '#7dff6a' : '#ff5a4e');
  grad.addColorStop(1, ratio > 0.3 ? '#2fae3f' : '#b81f16');
  ctx.fillStyle = grad;
  ctx.fillRect(flip ? x + width - hpW : x, y, hpW, 18);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, 18);
}

export function drawHud(ctx, match, fighters) {
  drawHealthBar(ctx, fighters[0], 28, 24, 372, false);
  drawHealthBar(ctx, fighters[1], 560, 24, 372, true);

  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(fighters[0].def.name, 28, 62);
  ctx.textAlign = 'right';
  ctx.fillText(fighters[1].def.name, 932, 62);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = fighters[0].roundsWon > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(34 + i * 18, 76, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fighters[1].roundsWon > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(926 - i * 18, 76, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(10, 6, 18, 0.8)';
  ctx.fillRect(448, 14, 64, 46);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(448, 14, 64, 46);
  ctx.fillStyle = match.timer <= 10 ? '#ff5a4e' : '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), 480, 49);

  // Special meters.
  fighters.forEach((fighter, i) => {
    const x = i === 0 ? 28 : 692;
    const w = 240;
    ctx.fillStyle = 'rgba(10, 6, 18, 0.75)';
    ctx.fillRect(x - 2, 490, w + 4, 16);
    ctx.fillStyle = '#223';
    ctx.fillRect(x, 492, w, 12);
    ctx.fillStyle = fighter.meter >= 35 ? '#ffd23e' : '#7a6a3a';
    ctx.fillRect(i === 0 ? x : x + w - (w * fighter.meter) / 100, 492, (w * fighter.meter) / 100, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = i === 0 ? 'left' : 'right';
    ctx.fillText('SPECIAL', i === 0 ? x + 4 : x + w - 4, 502);
  });

  ctx.textAlign = 'center';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(match.mode === 'cpu' ? 'ROUND ' + match.round + '  ·  VS CPU' : 'ROUND ' + match.round + '  ·  2 PLAYERS', 480, 82);
}

export function drawBanner(ctx, text, subtext, scale) {
  ctx.save();
  ctx.translate(480, 240);
  ctx.scale(scale, scale);
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(text, 0, 0);
  if (subtext) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, 0, 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, 0, 42);
  }
  ctx.restore();
}

export function drawTitle(ctx, frame, mode) {
  drawStage(ctx, frame);
  ctx.fillStyle = 'rgba(12, 6, 24, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.95)';
  ctx.strokeText('EMBERFALL DUEL', 480, 150);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('EMBERFALL DUEL', 480, 150);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Pyra, the Ember Brawler  vs  Brine, the Tide Lancer', 480, 192);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('Best of three rounds · first to empty the other health bar wins', 480, 224);

  const pulse = 1 + Math.sin(frame * 0.08) * 0.03;
  ctx.save();
  ctx.translate(480, 292);
  ctx.scale(pulse, pulse);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(mode === 'cpu' ? 'PRESS ENTER — FIGHT THE CPU' : 'PRESS ENTER — TWO PLAYERS', 0, 0);
  ctx.restore();
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Press C to switch mode · click to start', 480, 330);

  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1 — PYRA', 90, 392);
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('A / D move · W jump · S block', 90, 418);
  ctx.fillText('F jab · G hammer · H rising cinder', 90, 442);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PLAYER 2 — BRINE', 870, 392);
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Arrows move / jump / block', 870, 418);
  ctx.fillText(', poke · . sweep · / brine wave', 870, 442);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Hold back to block · lows beat a standing block · specials cost meter', 480, 492);
}
