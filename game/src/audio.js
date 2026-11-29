// Emberfall Duel — synthesized sound effects. No audio files: every sound is
// built from oscillators and filtered noise so the game stays fully offline.

let context = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

function tone(freqStart, freqEnd, seconds, type, gainPeak) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

function noiseBurst(seconds, filterFreq, gainPeak) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export function playSwing() {
  noiseBurst(0.09, 1800, 0.05);
}

export function playHit(heavy) {
  tone(heavy ? 150 : 210, 55, heavy ? 0.2 : 0.12, 'triangle', heavy ? 0.32 : 0.2);
  noiseBurst(0.08, 900, 0.14);
}

export function playBlock() {
  tone(620, 420, 0.07, 'square', 0.07);
  noiseBurst(0.05, 2600, 0.06);
}

export function playJump() {
  tone(300, 560, 0.12, 'sine', 0.06);
}

export function playSpecial() {
  tone(180, 880, 0.28, 'sawtooth', 0.09);
  noiseBurst(0.22, 1400, 0.08);
}

export function playKo() {
  tone(420, 40, 0.7, 'triangle', 0.35);
  noiseBurst(0.5, 500, 0.2);
}

export function playRoundBell() {
  tone(880, 880, 0.35, 'sine', 0.12);
  setTimeout(() => tone(1174, 1174, 0.4, 'sine', 0.1), 140);
}
