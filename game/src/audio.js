// Every sound the game makes, synthesized with WebAudio: no audio files, no network,
// nothing to load. A tiny plucked melody loops quietly under the run; every event
// (jump, pickup, hit, dash, hide, caught, escaped) has its own short voice.

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0 };

/** The autumn walk: a slow plucked line the music loop steps through. */
const MELODY = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.A4, NOTE.G4, NOTE.E4, NOTE.D4, NOTE.E4, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.A4, NOTE.G4, NOTE.E4, NOTE.D4];

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let melodyIndex = 0;
  let melodyBar = 0;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function resume() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  /** One short oscillator voice: a tone that slides and fades. */
  function tone(freq, endFreq, duration, type, volume, delay) {
    if (!ensure()) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** A burst of filtered noise: wind, thuds and whooshes. */
  function noise(duration, volume, lowFreq, delay) {
    if (!ensure()) return;
    const start = context.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 800;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function pluck(freq, delay) {
    if (!ensure()) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.5, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(start);
    osc.stop(start + 0.6);
  }

  function musicStep() {
    if (!context || muted) return;
    const note = MELODY[melodyIndex % MELODY.length];
    pluck(note, 0);
    if (melodyBar % 2 === 0) pluck(note / 2, 0.02);
    melodyIndex += 1;
    melodyBar += 1;
  }

  const sounds = {
    unlock() { resume(); },
    startMusic() {
      if (!ensure() || musicTimer !== null) return;
      resume();
      musicTimer = window.setInterval(musicStep, 340);
    },
    stopMusic() {
      if (musicTimer !== null) { window.clearInterval(musicTimer); musicTimer = null; }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() { return muted; },
    click() { tone(660, 660, 0.07, 'square', 0.12); },
    jump() { tone(280, 620, 0.16, 'sine', 0.25); noise(0.1, 0.08, 1200); },
    land() { noise(0.09, 0.16, 500); },
    dash() { noise(0.28, 0.3, 2400); tone(300, 900, 0.22, 'sawtooth', 0.08); },
    corn() { tone(880, 880, 0.08, 'sine', 0.2); tone(1318, 1318, 0.12, 'sine', 0.18, 0.07); },
    feather() { tone(1046, 1046, 0.09, 'sine', 0.18); tone(1568, 1568, 0.1, 'sine', 0.16, 0.08); tone(2093, 2093, 0.16, 'sine', 0.14, 0.15); },
    shield() { tone(523, 784, 0.2, 'triangle', 0.2); tone(784, 1046, 0.2, 'triangle', 0.16, 0.1); },
    hit() { noise(0.22, 0.4, 420); tone(160, 60, 0.3, 'sawtooth', 0.3); },
    nearMiss() { tone(1200, 1800, 0.1, 'sine', 0.12); },
    hide() { tone(500, 300, 0.14, 'sine', 0.16); },
    found() { tone(220, 440, 0.18, 'square', 0.14); },
    alarm() { tone(392, 392, 0.12, 'square', 0.14); tone(311, 311, 0.12, 'square', 0.14, 0.14); },
    stage() { tone(523, 523, 0.1, 'triangle', 0.2); tone(659, 659, 0.1, 'triangle', 0.2, 0.09); tone(784, 784, 0.18, 'triangle', 0.2, 0.18); },
    caught() { tone(392, 392, 0.22, 'sawtooth', 0.2); tone(370, 370, 0.22, 'sawtooth', 0.2, 0.22); tone(349, 349, 0.22, 'sawtooth', 0.2, 0.44); tone(311, 233, 0.55, 'sawtooth', 0.22, 0.66); },
    escaped() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((freq, i) => tone(freq, freq, 0.16, 'triangle', 0.2, i * 0.11));
    },
  };
  return sounds;
}
