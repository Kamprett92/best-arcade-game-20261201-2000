// Ember Harvest entry point: canvas setup, the fixed-step loop, the
// title / playing / paused / game-over state machine, and the deterministic
// screenshot mode (?shot=title|play|wave|over) the maker uses to capture
// the game's own renders. No network, no storage, no dependencies.

import { createWorld, startRun, updateWorld, WORLD_W, WORLD_H } from './world.js';
import { drawWorld } from './render.js';
import { initInput, axis, mouseSteer, consume, clearTransient } from './input.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const SHOT_SEED = 20261201;

let world = createWorld(shot ? SHOT_SEED : undefined);
let frozen = false;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / WORLD_W, canvas.height / WORLD_H);
  const ox = (canvas.width - WORLD_W * scale) / 2;
  const oy = (canvas.height - WORLD_H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}

window.addEventListener('resize', resize);
resize();
initInput(canvas);

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function handleKeys() {
  if (consume('KeyM')) {
    audio.toggleMute();
    return;
  }
  if (world.state === 'title') {
    if (consume('Space') || consume('PointerDown')) {
      audio.unlockAudio();
      startRun(world);
      setStatus('Playing. Catch embers, dodge rocks.');
    }
    return;
  }
  if (world.state === 'playing') {
    if (consume('KeyP')) {
      world.state = 'paused';
      setStatus('Paused.');
    }
    return;
  }
  if (world.state === 'paused') {
    if (consume('KeyP') || consume('Space') || consume('PointerDown')) {
      world.state = 'playing';
      setStatus('Playing.');
    }
    return;
  }
  if (world.state === 'over') {
    if (consume('KeyR') || consume('Space') || consume('PointerDown')) {
      audio.unlockAudio();
      startRun(world);
      setStatus('Playing. Catch embers, dodge rocks.');
    }
  }
}

// Staged states for screenshots: each builds a fixed, seeded scene with
// the game's own update code, then freezes it so the render is stable.
function applyShot() {
  if (shot === 'title') {
    world.state = 'title';
    frozen = true;
    return;
  }
  if (shot === 'over') {
    startRun(world);
    world.score = 1870;
    world.wave = 7;
    world.catches = 131;
    world.bestCombo = 11;
    world.best = 1870;
    world.lives = 0;
    world.state = 'over';
    world.items = [];
    world.particles = [];
    frozen = true;
    return;
  }
  // play: wave 2 in full flow. wave: a dense wave 6 field. The scripted
  // harvester steers under the nearest ember and sidesteps rocks dropping
  // onto it; if it dies anyway, the run restarts (up to 3 tries), and a
  // last-resort stage builds the scene directly from real entities.
  const steps = shot === 'wave' ? 520 : 300;
  const targetWave = shot === 'wave' ? 6 : 2;
  const input = { axis: () => 0, mouseSteer: () => null };
  let staged = false;
  for (let attempt = 0; attempt < 3 && !staged; attempt++) {
    startRun(world);
    world.playerX = WORLD_W / 2;
    let guard = 0;
    while (world.wave < targetWave && world.state === 'playing' && guard < 12000) {
      steerStaged(world);
      updateWorld(world, 1 / 60, input);
      guard++;
    }
    if (world.state === 'playing' && world.wave >= targetWave) staged = true;
  }
  if (staged) {
    for (let i = 0; i < steps && world.state === 'playing'; i++) {
      steerStaged(world);
      updateWorld(world, 1 / 60, input);
    }
  }
  if (world.state !== 'playing') {
    // Last resort: a fresh run staged by hand from real entities.
    startRun(world);
    world.wave = targetWave;
    world.score = targetWave === 6 ? 1280 : 340;
    world.catches = (targetWave - 1) * 20 + 6;
    world.items = [
      stagedItem(world, 'ember', 300, 220),
      stagedItem(world, 'ember', 520, 120),
      stagedItem(world, 'ember', 760, 300),
      stagedItem(world, 'ember', 980, 180),
      stagedItem(world, 'rock', 180, 420),
      stagedItem(world, 'rock', 900, 480),
      stagedItem(world, 'comet', 640, 90),
      stagedItem(world, 'ember', 430, 420),
    ];
  }
  if (world.state === 'playing') {
    if (shot === 'wave') {
      world.lives = 2;
      world.combo = 5;
      world.score = Math.max(world.score, 1280);
    } else {
      world.combo = 3;
      world.score = Math.max(world.score, 340);
    }
  }
  frozen = true;
}

function steerStaged(world) {
  const danger = world.items.find(
    (item) => item.kind === 'rock' && item.y > 360 && item.y < 660 && Math.abs(item.x - world.playerX) < 120,
  );
  if (danger) {
    world.playerX += danger.x >= world.playerX ? -26 : 26;
    return;
  }
  const ember = world.items.find((item) => item.kind === 'ember' || item.kind === 'comet');
  if (ember) world.playerX += Math.max(-26, Math.min(26, ember.x - world.playerX));
}

function stagedItem(world, kind, x, y) {
  return {
    kind,
    x, y,
    vx: 0,
    vy: 150,
    radius: kind === 'rock' ? 20 : kind === 'comet' ? 15 : 13,
    spin: 1,
    angle: 0.6,
    wobble: 0,
    wobbleSpeed: 2,
  };
}

if (shot) applyShot();

// Test hook: the play-test script reads the live state through this and
// nothing else in the game uses it.
window.__ember = { get world() { return world; } };

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!frozen) {
    handleKeys();
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateWorld(world, STEP, { axis, mouseSteer });
      accumulator -= STEP;
    }
  }
  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
setStatus('Ember Harvest loaded. Press Space to start.');
