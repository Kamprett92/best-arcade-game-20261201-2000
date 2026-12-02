// World state and rules for Ember Harvest: the skiff, the falling field,
// waves, scoring, combo and lives. Nothing here draws; render.js owns
// every pixel. All fall speeds and spawn rates scale with the wave, so a
// run that survives gets visibly faster and denser.

import { makeRandom, range, pick } from './random.js';
import * as audio from './audio.js';

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const PLAYER_Y = 648;
export const PLAYER_HALF = 46;
export const PLAYER_SPEED = 560;

const EMBER_POINTS = 10;
const COMET_POINTS = 50;
const CATCHES_PER_WAVE = 20;

export function createWorld(seed) {
  const rnd = makeRandom(seed === undefined ? null : seed);
  return {
    rnd,
    seed: seed === undefined ? null : seed,
    state: 'title',
    time: 0,
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    catches: 0,
    combo: 0,
    bestCombo: 0,
    spawnTimer: 0.4,
    shake: 0,
    flash: 0,
    playerX: WORLD_W / 2,
    playerTarget: null,
    playerTilt: 0,
    items: [],
    particles: [],
    popups: [],
    stars: makeStars(rnd),
    message: '',
    messageTimer: 0,
  };
}

function makeStars(rnd) {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: rnd() * WORLD_W,
      y: rnd() * WORLD_H,
      size: 0.6 + rnd() * 1.9,
      speed: 6 + rnd() * 26,
      twinkle: rnd() * Math.PI * 2,
      hue: pick(rnd, [210, 45, 280, 190]),
    });
  }
  return stars;
}

export function startRun(world) {
  world.state = 'playing';
  world.time = 0;
  world.score = 0;
  world.lives = 3;
  world.wave = 1;
  world.catches = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.spawnTimer = 0.35;
  world.shake = 0;
  world.flash = 0;
  world.playerX = WORLD_W / 2;
  world.playerTarget = null;
  world.items = [];
  world.particles = [];
  world.popups = [];
  world.message = 'WAVE 1 — HARVEST THE EMBERS';
  world.messageTimer = 2.2;
  audio.playStart();
}

function waveSpeed(world) {
  return 150 + world.wave * 26;
}

function spawnInterval(world) {
  return Math.max(0.18, 0.6 - world.wave * 0.06);
}

function spawnItem(world) {
  const roll = world.rnd();
  let kind = 'ember';
  if (roll < 0.07) kind = 'comet';
  else if (roll < 0.13 && world.lives < 3) kind = 'heart';
  else if (roll < 0.13 + 0.16 + world.wave * 0.012) kind = 'rock';
  const speed = waveSpeed(world) * range(world.rnd, 0.85, 1.3);
  world.items.push({
    kind,
    x: range(world.rnd, 40, WORLD_W - 40),
    y: -24,
    vx: range(world.rnd, -26, 26),
    vy: speed,
    radius: kind === 'rock' ? range(world.rnd, 15, 24) : kind === 'comet' ? 15 : range(world.rnd, 11, 15),
    spin: range(world.rnd, -2.4, 2.4),
    angle: range(world.rnd, 0, Math.PI * 2),
    wobble: range(world.rnd, 0, Math.PI * 2),
    wobbleSpeed: range(world.rnd, 1.2, 3.2),
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rnd() * Math.PI * 2;
    const velocity = range(world.rnd, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 40,
      life: range(world.rnd, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rnd, 2, 5.5),
      color,
    });
  }
}

function addPopup(world, x, y, text, color, big) {
  world.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1, big: !!big });
}

function catchItem(world, item) {
  const y = PLAYER_Y - 14;
  if (item.kind === 'ember') {
    world.combo += 1;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    const multiplier = 1 + Math.min(world.combo - 1, 9) * 0.1;
    const points = Math.round(EMBER_POINTS * multiplier);
    world.score += points;
    world.catches += 1;
    burst(world, item.x, y, '#ffb347', 12, 190);
    addPopup(world, item.x, y - 18, `+${points}`, '#ffd27a', world.combo >= 5);
    audio.playCatch(world.combo);
    if (world.catches % CATCHES_PER_WAVE === 0) nextWave(world);
  } else if (item.kind === 'comet') {
    world.combo += 2;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    world.score += COMET_POINTS;
    world.catches += 1;
    burst(world, item.x, y, '#ffe14d', 22, 260);
    addPopup(world, item.x, y - 18, `+${COMET_POINTS} COMET!`, '#ffe14d', true);
    audio.playComet();
    if (world.catches % CATCHES_PER_WAVE === 0) nextWave(world);
  } else if (item.kind === 'heart') {
    world.lives = Math.min(3, world.lives + 1);
    burst(world, item.x, y, '#ff6b9d', 14, 170);
    addPopup(world, item.x, y - 18, '+1 LIFE', '#ff8fb8', true);
    audio.playHeart();
  } else if (item.kind === 'rock') {
    world.lives -= 1;
    world.combo = 0;
    world.shake = 14;
    world.flash = 0.35;
    burst(world, item.x, y, '#b8c0cc', 18, 240);
    addPopup(world, item.x, y - 18, 'SLAG HIT!', '#ff5d5d', true);
    audio.playHit();
    if (world.lives <= 0) endRun(world);
  }
}

function nextWave(world) {
  world.wave += 1;
  world.message = `WAVE ${world.wave} — FASTER FALLS`;
  world.messageTimer = 2.0;
  audio.playWave();
}

function endRun(world) {
  world.state = 'over';
  world.lives = 0;
  world.best = Math.max(world.best, world.score);
  world.shake = 10;
  audio.playOver();
}

function missItem(world, item) {
  if (item.kind === 'ember' || item.kind === 'comet') {
    if (world.combo >= 3) addPopup(world, item.x, WORLD_H - 90, 'COMBO LOST', '#9aa7bd', false);
    world.combo = 0;
  }
}

export function updateWorld(world, dt, input) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.messageTimer > 0) world.messageTimer -= dt;
  for (const star of world.stars) {
    star.y += star.speed * dt;
    star.twinkle += dt * 2.4;
    if (star.y > WORLD_H + 2) {
      star.y = -2;
      star.x = world.rnd() * WORLD_W;
    }
  }
  updateParticles(world, dt);
  updatePopups(world, dt);
  if (world.state !== 'playing') return;

  // Steering: keys move at a fixed speed, the mouse sets a target the
  // skiff chases (fast, so it answers in the same frame it matters).
  const axis = input.axis();
  const steer = input.mouseSteer();
  if (axis !== 0) {
    world.playerTarget = null;
    world.playerX += axis * PLAYER_SPEED * dt;
    world.playerTilt += (axis * 0.22 - world.playerTilt) * Math.min(1, dt * 14);
  } else if (steer !== null) {
    world.playerTarget = steer;
    const delta = steer - world.playerX;
    world.playerX += delta * Math.min(1, dt * 18);
    world.playerTilt += (Math.max(-0.22, Math.min(0.22, delta * 0.0012)) - world.playerTilt) * Math.min(1, dt * 14);
  } else {
    world.playerTilt += (0 - world.playerTilt) * Math.min(1, dt * 10);
  }
  world.playerX = Math.max(PLAYER_HALF, Math.min(WORLD_W - PLAYER_HALF, world.playerX));

  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnItem(world);
    world.spawnTimer = spawnInterval(world) * range(world.rnd, 0.75, 1.25);
  }

  const catchTop = PLAYER_Y - 26;
  const catchBottom = PLAYER_Y + 22;
  const kept = [];
  for (const item of world.items) {
    item.wobble += item.wobbleSpeed * dt;
    item.angle += item.spin * dt;
    item.x += item.vx * dt + Math.sin(item.wobble) * 14 * dt;
    item.y += item.vy * dt;
    const nearX = Math.abs(item.x - world.playerX) < PLAYER_HALF + item.radius * 0.7;
    if (item.y > catchTop && item.y < catchBottom && nearX) {
      catchItem(world, item);
      if (world.state !== 'playing') return;
      continue;
    }
    if (item.y > WORLD_H + 30) {
      missItem(world, item);
      continue;
    }
    kept.push(item);
  }
  world.items = kept;
}

function updateParticles(world, dt) {
  const kept = [];
  for (const p of world.particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    kept.push(p);
  }
  world.particles = kept;
}

function updatePopups(world, dt) {
  const kept = [];
  for (const p of world.popups) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.y -= 42 * dt;
    kept.push(p);
  }
  world.popups = kept;
}
