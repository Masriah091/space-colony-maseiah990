// audio.js — synthesized sound effects with plain WebAudio: no audio files,
// no network. Warp whoosh, coin clink, contract stamp. Silent until the
// player first presses a key or clicks (browsers require a gesture).
let audioCtx = null;

export function initAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch (e) { audioCtx = null; }
}

function tone(freqFrom, freqTo, seconds, type, gain) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export function playWarp() {
  tone(180, 900, 0.35, 'sawtooth', 0.12);
  tone(90, 480, 0.4, 'sine', 0.1);
}

export function playCoin() {
  tone(880, 880, 0.08, 'square', 0.08);
  setTimeout(() => tone(1320, 1320, 0.12, 'square', 0.08), 70);
}

export function playStamp() {
  tone(220, 110, 0.18, 'triangle', 0.16);
  tone(440, 440, 0.1, 'square', 0.06);
}
