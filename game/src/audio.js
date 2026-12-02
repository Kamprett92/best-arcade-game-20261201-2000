// Synthesised sound for Ember Harvest: every effect is a small WebAudio
// patch, so the game ships no audio files and makes no network request.
// All calls are safe before any user gesture (the context is created lazily
// and every play is guarded).

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensure() {
  if (ctx) return ctx;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const audio = ensure();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
}

function tone(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const audio = ensure();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}

export function playCatch(combo) {
  const base = 520 + Math.min(combo, 12) * 32;
  tone(base, 0.09, 'sine', 0.16);
  tone(base * 1.5, 0.12, 'sine', 0.1);
}

export function playComet() {
  tone(880, 0.1, 'triangle', 0.18, 1760);
  tone(1320, 0.22, 'sine', 0.12, 660);
}

export function playHeart() {
  tone(660, 0.12, 'sine', 0.15);
  tone(990, 0.2, 'sine', 0.12);
}

export function playHit() {
  tone(160, 0.25, 'sawtooth', 0.2, 55);
  tone(90, 0.3, 'square', 0.12, 40);
}

export function playWave() {
  tone(392, 0.1, 'triangle', 0.14);
  setTimeout(() => tone(523, 0.1, 'triangle', 0.14), 90);
  setTimeout(() => tone(784, 0.18, 'triangle', 0.14), 180);
}

export function playOver() {
  tone(392, 0.22, 'triangle', 0.16, 370);
  setTimeout(() => tone(311, 0.22, 'triangle', 0.16, 294), 200);
  setTimeout(() => tone(233, 0.5, 'triangle', 0.16, 220), 400);
}

export function playStart() {
  tone(523, 0.08, 'triangle', 0.14);
  setTimeout(() => tone(784, 0.14, 'triangle', 0.14), 80);
}
