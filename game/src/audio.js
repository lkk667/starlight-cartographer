// Starlight Cartographer: small synthesized sounds, made with the Web Audio
// API at run time. No audio file is shipped, so the game stays fully offline.
let audioCtx = null;
let thrustNode = null;

function context() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

/** One short beep: frequency in Hz, length in seconds, quiet by default. */
export function blip(freq, seconds, gainValue) {
  try {
    const ctx = context();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue ?? 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a browser without audio still plays the game.
  }
}

export function scanCompleteSound() {
  blip(660, 0.12, 0.09);
  setTimeout(() => blip(990, 0.18, 0.09), 110);
}

export function hitSound() {
  blip(120, 0.25, 0.14);
}

export function dockSound() {
  blip(440, 0.1, 0.07);
  setTimeout(() => blip(587, 0.14, 0.07), 100);
}

export function winSound() {
  [523, 659, 784, 1047].forEach((freq, i) => setTimeout(() => blip(freq, 0.22, 0.09), i * 130));
}

/** A soft filtered-noise hum while the engine burns. */
export function setThrustHum(on) {
  try {
    const ctx = context();
    if (on && !thrustNode) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = ctx.createGain();
      gain.gain.value = 0.03;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      thrustNode = { source, gain };
    } else if (!on && thrustNode) {
      thrustNode.source.stop();
      thrustNode = null;
    }
  } catch {
    // See blip: no audio, no problem.
  }
}
