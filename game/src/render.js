// All drawing for Ember Harvest: canyon backdrop, starfield, the skiff,
// the falling field, particles, the HUD (score top centre, lives top left,
// wave top right) and the title / pause / game-over screens. The HUD is
// drawn every frame in every state so it is unmistakable in any screenshot.

import { WORLD_W, WORLD_H, PLAYER_Y, PLAYER_HALF } from './world.js';

const SCORE_FONT = '700 44px "Segoe UI", system-ui, sans-serif';
const HUD_FONT = '700 24px "Segoe UI", system-ui, sans-serif';
const TITLE_FONT = '800 84px "Segoe UI", system-ui, sans-serif';
const SUB_FONT = '600 24px "Segoe UI", system-ui, sans-serif';
const SMALL_FONT = '600 19px "Segoe UI", system-ui, sans-serif';

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0.4) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackdrop(ctx, world);
  drawItems(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 70, 70, ${world.flash * 0.45})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'paused') drawPaused(ctx);
  else if (world.state === 'over') drawGameOver(ctx, world);
  else if (world.messageTimer > 0) drawBanner(ctx, world);
}

function drawBackdrop(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#0a0618');
  sky.addColorStop(0.55, '#141033');
  sky.addColorStop(1, '#241536');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Distant ember nebula: two soft radial glows, cheap and static.
  const glowA = ctx.createRadialGradient(220, 130, 10, 220, 130, 340);
  glowA.addColorStop(0, 'rgba(255, 120, 40, 0.20)');
  glowA.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const glowB = ctx.createRadialGradient(1080, 90, 10, 1080, 90, 300);
  glowB.addColorStop(0, 'rgba(90, 60, 255, 0.18)');
  glowB.addColorStop(1, 'rgba(90, 60, 255, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  for (const star of world.stars) {
    const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.hue === 45 ? '#ffd27a' : star.hue === 280 ? '#c9a7ff' : '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Canyon floor: layered ridges the skiff hovers above.
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H);
  ctx.lineTo(0, 692);
  ctx.lineTo(180, 668);
  ctx.lineTo(430, 690);
  ctx.lineTo(700, 664);
  ctx.lineTo(980, 688);
  ctx.lineTo(1280, 670);
  ctx.lineTo(1280, WORLD_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 170, 60, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 692);
  ctx.lineTo(180, 668);
  ctx.lineTo(430, 690);
  ctx.lineTo(700, 664);
  ctx.lineTo(980, 688);
  ctx.lineTo(1280, 670);
  ctx.stroke();
}

function drawItems(ctx, world) {
  for (const item of world.items) {
    if (item.kind === 'ember') drawEmber(ctx, item);
    else if (item.kind === 'comet') drawComet(ctx, item);
    else if (item.kind === 'heart') drawHeart(ctx, item);
    else drawRock(ctx, item);
  }
}

function drawEmber(ctx, item) {
  const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 130, 30, 0.35)');
  glow.addColorStop(1, 'rgba(255, 130, 30, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(item.x - item.radius * 0.3, item.y - item.radius * 0.3, item.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawComet(ctx, item) {
  ctx.strokeStyle = 'rgba(255, 225, 77, 0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(item.x, item.y - item.radius * 4.2);
  ctx.lineTo(item.x - item.vx * 0.12, item.y - item.radius * 1.2);
  ctx.stroke();
  const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.radius * 3);
  glow.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
  glow.addColorStop(0.5, 'rgba(255, 200, 40, 0.4)');
  glow.addColorStop(1, 'rgba(255, 200, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3a0';
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeart(ctx, item) {
  const r = item.radius;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = '#ff6b9d';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.7, -r, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 0.7, -r, r * 1.3, -r * 0.1, 0, r * 0.9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(-r * 0.4, -r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.angle);
  ctx.fillStyle = '#5a6270';
  ctx.beginPath();
  const r = item.radius;
  ctx.moveTo(-r, -r * 0.4);
  ctx.lineTo(-r * 0.4, -r);
  ctx.lineTo(r * 0.6, -r * 0.7);
  ctx.lineTo(r, r * 0.1);
  ctx.lineTo(r * 0.5, r * 0.9);
  ctx.lineTo(-r * 0.5, r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c8594';
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.5);
  ctx.lineTo(0, -r * 0.8);
  ctx.lineTo(r * 0.5, -r * 0.3);
  ctx.lineTo(0, r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(-r * 0.25, r * 0.25, r * 0.14, 0, Math.PI * 2);
  ctx.arc(r * 0.35, -r * 0.2, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const x = world.playerX;
  const y = PLAYER_Y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.playerTilt);
  // Engine glow.
  const glow = ctx.createRadialGradient(0, 14, 2, 0, 14, 44);
  glow.addColorStop(0, 'rgba(80, 200, 255, 0.55)');
  glow.addColorStop(1, 'rgba(80, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 14, 44, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a swept harvester skiff with side scoops.
  ctx.fillStyle = '#19b8d8';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(26, 6);
  ctx.lineTo(46, 2);
  ctx.lineTo(40, 16);
  ctx.lineTo(14, 18);
  ctx.lineTo(-14, 18);
  ctx.lineTo(-40, 16);
  ctx.lineTo(-46, 2);
  ctx.lineTo(-26, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0e7d99';
  ctx.beginPath();
  ctx.moveTo(-26, 6);
  ctx.lineTo(26, 6);
  ctx.lineTo(14, 18);
  ctx.lineTo(-14, 18);
  ctx.closePath();
  ctx.fill();
  // Canopy.
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.ellipse(0, -8, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(0, -8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Catch net arc above the skiff.
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -6, PLAYER_HALF, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = p.big ? '800 26px "Segoe UI", system-ui, sans-serif' : '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar: a dark strip so the HUD reads over any field.
  ctx.fillStyle = 'rgba(5, 3, 16, 0.62)';
  ctx.fillRect(0, 0, WORLD_W, 64);
  ctx.fillStyle = 'rgba(255, 170, 60, 0.55)';
  ctx.fillRect(0, 64, WORLD_W, 2);

  // Lives, top left: three hearts, lost ones drawn as dim outlines.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = HUD_FONT;
  ctx.fillStyle = '#ff8fb8';
  ctx.fillText('LIVES', 24, 33);
  for (let i = 0; i < 3; i++) {
    drawMiniHeart(ctx, 118 + i * 38, 33, 11, i < world.lives);
  }

  // Score, top centre, big and amber. Alphabetic baselines keep the label
  // and the number from touching (a middle baseline let them overlap).
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText('SCORE', WORLD_W / 2, 20);
  ctx.font = SCORE_FONT;
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(String(world.score), WORLD_W / 2, 58);
  ctx.textBaseline = 'middle';

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = HUD_FONT;
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText(`WAVE ${world.wave}`, WORLD_W - 24, 33);

  // Combo meter under the score when it is alive.
  if (world.combo >= 2 && world.state === 'playing') {
    ctx.textAlign = 'center';
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(`COMBO x${world.combo}`, WORLD_W / 2, 92);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawMiniHeart(ctx, x, y, r, alive) {
  ctx.save();
  ctx.translate(x, y);
  if (alive) {
    ctx.fillStyle = '#ff6b9d';
  } else {
    ctx.strokeStyle = 'rgba(255, 107, 157, 0.4)';
    ctx.lineWidth = 2;
  }
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.7, -r, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 0.7, -r, r * 1.3, -r * 0.1, 0, r * 0.9);
  ctx.closePath();
  if (alive) ctx.fill();
  else ctx.stroke();
  ctx.restore();
}

function drawBanner(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(world.message, WORLD_W / 2, 130);
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 3, 16, 0.66)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

function drawTitle(ctx, world) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('A  N E O N  H A R V E S T  A R C A D E', WORLD_W / 2, 168);
  ctx.fillStyle = '#ffd27a';
  ctx.font = TITLE_FONT;
  ctx.fillText('EMBER HARVEST', WORLD_W / 2, 262);
  ctx.fillStyle = '#eafcff';
  ctx.font = SUB_FONT;
  ctx.fillText('Catch the falling embers. Dodge the slag. Chase the comets.', WORLD_W / 2, 322);
  ctx.fillStyle = '#c9a7ff';
  ctx.font = SMALL_FONT;
  ctx.fillText('← →  or  A D  to steer   ·   mouse works too   ·   P pause   ·   M mute', WORLD_W / 2, 372);
  ctx.fillText('Ember +10  ·  Comet +50  ·  Heart +1 life  ·  Rock costs a life', WORLD_W / 2, 404);
  ctx.fillText('Every 20 catches the wave rises and the falls get faster.', WORLD_W / 2, 436);
  ctx.fillStyle = '#ffe14d';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE TO START', WORLD_W / 2, 516);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9aa7bd';
  ctx.font = SMALL_FONT;
  ctx.fillText('Best this session: ' + world.best, WORLD_W / 2, 566);
}

function drawPaused(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafcff';
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', WORLD_W / 2, 330);
  ctx.fillStyle = '#c9a7ff';
  ctx.font = SUB_FONT;
  ctx.fillText('Press P or Space to keep harvesting', WORLD_W / 2, 388);
}

function drawGameOver(ctx, world) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', WORLD_W / 2, 236);
  ctx.fillStyle = '#c9a7ff';
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', WORLD_W / 2, 300);
  ctx.fillStyle = '#ffd27a';
  ctx.font = '800 96px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.score), WORLD_W / 2, 396);
  ctx.fillStyle = '#eafcff';
  ctx.font = SUB_FONT;
  ctx.fillText(`Reached wave ${world.wave}  ·  Best combo x${world.bestCombo}  ·  ${world.catches} embers caught`, WORLD_W / 2, 452);
  ctx.fillStyle = '#ffe14d';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS R TO PLAY AGAIN', WORLD_W / 2, 528);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9aa7bd';
  ctx.font = SMALL_FONT;
  ctx.fillText('Best this session: ' + world.best, WORLD_W / 2, 578);
}
