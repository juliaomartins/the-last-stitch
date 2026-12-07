let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let masterVolume = 0.8;
let musicVolume = 0.6;
/** Rain and hum pass through this filter; pausing closes it so the storm sounds muffled. */
let ambientFilter: BiquadFilterNode | null = null;
let musicBus: GainNode | null = null;
let uiBus: GainNode | null = null;
/** Whether the storm is (being) muffled by the pause menu. */
let muffled = false;
const OPEN_AMBIENCE_HZ = 18000;
const MUFFLED_AMBIENCE_HZ = 650;

export function setMusicVolume(volume: number) {
  musicVolume = Math.min(1, Math.max(0, volume));
  if (musicBus && ctx)
    musicBus.gain.setTargetAtTime(musicVolume, ctx.currentTime, 0.05);
}

export function setMasterVolume(volume: number) {
  masterVolume = Math.min(1, Math.max(0, volume));
  if (master && ctx)
    master.gain.setTargetAtTime(masterVolume, ctx.currentTime, 0.05);
}

function makeNoise(context: AudioContext): AudioBuffer {
  const length = context.sampleRate * 4;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

function noiseSource(): AudioBufferSourceNode | null {
  if (!ctx || !noiseBuffer) return null;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  return src;
}

export function initAudio() {
  if (typeof window === 'undefined') return;
  if (ctx) {
    void ctx.resume();
    return;
  }
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = masterVolume;
  master.connect(ctx.destination);
  noiseBuffer = makeNoise(ctx);
  ambientFilter = ctx.createBiquadFilter();
  ambientFilter.type = 'lowpass';
  ambientFilter.frequency.value = OPEN_AMBIENCE_HZ;
  ambientFilter.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicVolume;
  musicBus.connect(master);
  uiBus = ctx.createGain();
  uiBus.gain.value = 1;
  uiBus.connect(master);

  const rain = noiseSource();
  if (rain) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 600;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5000;
    const g = ctx.createGain();
    g.gain.value = 0.09;
    rain.connect(hp).connect(lp).connect(g).connect(ambientFilter);
    rain.start();
  }

  const hum = ctx.createOscillator();
  hum.type = 'sawtooth';
  hum.frequency.value = 55;
  const humFilter = ctx.createBiquadFilter();
  humFilter.type = 'lowpass';
  humFilter.frequency.value = 180;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.018;
  hum.connect(humFilter).connect(humGain).connect(ambientFilter);
  hum.start();
}

export function thunder(strength = 1) {
  if (!ctx || !master) return;
  const src = noiseSource();
  if (!src) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 160 + strength * 140;
  const g = ctx.createGain();
  const t = ctx.currentTime + 0.4 + Math.random() * 1.2;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.9 * strength, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.25 * strength, t + 0.9);
  g.gain.exponentialRampToValueAtTime(0.001, t + 4.5);
  src.connect(lp).connect(g).connect(master);
  src.start(t, Math.random() * 3);
  src.stop(t + 5);
}

export function crackle(duration = 0.25, volume = 0.25) {
  if (!ctx || !master) return;
  const src = noiseSource();
  if (!src) return;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2500;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  for (let i = 0; i < 8; i++) {
    const at = t + Math.random() * duration;
    g.gain.setValueAtTime(volume * Math.random(), at);
    g.gain.setValueAtTime(0, at + 0.02);
  }
  src.connect(hp).connect(g).connect(master);
  src.start(t);
  src.stop(t + duration + 0.05);
}

export function chime() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  [523, 784].forEach((f, i) => {
    const o = ctx!.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = ctx!.createGain();
    g.gain.setValueAtTime(0, t + i * 0.08);
    g.gain.linearRampToValueAtTime(0.08, t + i * 0.08 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.8);
    o.connect(g).connect(master!);
    o.start(t + i * 0.08);
    o.stop(t + i * 0.08 + 0.9);
  });
}

export function roar() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(90, t);
  o.frequency.linearRampToValueAtTime(60, t + 1.6);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 600;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.35, t + 0.15);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
  o.connect(lp).connect(g).connect(master);
  o.start(t);
  o.stop(t + 1.9);
  const n = noiseSource();
  if (n) {
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.4, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 400;
    n.connect(bp).connect(ng).connect(master);
    n.start(t);
    n.stop(t + 1.6);
  }
}

export function heartbeat() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  [0, 0.28].forEach((d) => {
    const o = ctx!.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(60, t + d);
    o.frequency.exponentialRampToValueAtTime(35, t + d + 0.15);
    const g = ctx!.createGain();
    g.gain.setValueAtTime(0.5, t + d);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2);
    o.connect(g).connect(master!);
    o.start(t + d);
    o.stop(t + d + 0.25);
  });
}

type MenuMusic = {
  voices: OscillatorNode[];
  gain: GainNode;
  bells: number;
  stopping: number | null;
};

/** The single menu score; never more than one plays. */
let music: MenuMusic | null = null;
/** Scores whose oscillators are still running, including one fading out. */
let liveScores = 0;
const MUSIC_LEVEL = 0.16;

/** A distant glass bell over the drone, at irregular intervals. */
function bell(out: GainNode) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = [587.33, 698.46, 880, 1174.66];
  const f = notes[Math.floor(Math.random() * notes.length)] ?? 880;
  for (const [mult, level] of [
    [1, 0.05],
    [2.76, 0.012],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f * mult;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 4.6);
  }
}

/**
 * Menu music, generated on the fly (no audio files): a slow D-minor organ drone that breathes through
 * a moving filter, with an occasional bell. Starting it while it plays does nothing; starting it while
 * it fades out brings it back instead of layering a second copy.
 */
export function startMenuMusic() {
  if (!ctx || !musicBus) return;
  const t = ctx.currentTime;
  if (music) {
    if (music.stopping !== null) {
      window.clearTimeout(music.stopping);
      music.stopping = null;
      music.gain.gain.cancelScheduledValues(t);
      music.gain.gain.setTargetAtTime(MUSIC_LEVEL, t, 0.6);
    }
    return;
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + 3);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 650;
  filter.Q.value = 0.7;
  filter.connect(gain).connect(musicBus);

  const voices: OscillatorNode[] = [];
  // D2, A2, D3, F3: a hollow minor chord, each note two slightly detuned voices.
  for (const f of [73.42, 110, 146.83, 174.61]) {
    for (const [type, detune, level] of [
      ['triangle', -6, 0.22],
      ['sawtooth', 7, 0.07],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g).connect(filter);
      o.start(t);
      voices.push(o);
    }
  }
  // The filter slowly opens and closes, so the drone seems to breathe.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.06;
  const depth = ctx.createGain();
  depth.gain.value = 260;
  lfo.connect(depth).connect(filter.frequency);
  lfo.start(t);
  voices.push(lfo);

  const bells = window.setInterval(() => {
    if (Math.random() < 0.55) bell(gain);
  }, 5200);
  music = { voices, gain, bells, stopping: null };
  liveScores++;
}

export function stopMenuMusic(fadeSeconds = 1.6) {
  if (!ctx || !music || music.stopping !== null) return;
  const current = music;
  const t = ctx.currentTime;
  current.gain.gain.cancelScheduledValues(t);
  current.gain.gain.setValueAtTime(current.gain.gain.value, t);
  current.gain.gain.linearRampToValueAtTime(0, t + fadeSeconds);
  current.stopping = window.setTimeout(
    () => {
      window.clearInterval(current.bells);
      for (const v of current.voices) v.stop();
      current.gain.disconnect();
      liveScores--;
      if (music === current) music = null;
    },
    fadeSeconds * 1000 + 100
  );
}

let lastHoverAt = 0;

/** A soft tick as a menu item gains focus. Rate-limited so sweeping the mouse never chatters. */
export function uiHover() {
  if (!ctx || !uiBus) return;
  const now = performance.now();
  if (now - lastHoverAt < 70) return;
  lastHoverAt = now;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(1320, t);
  o.frequency.exponentialRampToValueAtTime(990, t + 0.05);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.022, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g).connect(uiBus);
  o.start(t);
  o.stop(t + 0.08);
}

function tone(from: number, to: number, seconds: number, level: number) {
  if (!ctx || !uiBus) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.05);
  o.connect(g).connect(uiBus);
  o.start(t);
  o.stop(t + seconds + 0.1);
}

/** Confirming a menu choice: a short brass-like knock with a spark of static. */
export function uiSelect() {
  tone(392, 261.63, 0.12, 0.07);
  crackle(0.05, 0.05);
}

export function uiBack() {
  tone(261.63, 196, 0.12, 0.05);
}

/** Pausing muffles the storm, as if a door had closed on it. */
export function pauseFx() {
  muffled = true;
  if (!ctx || !ambientFilter) return;
  ambientFilter.frequency.setTargetAtTime(
    MUFFLED_AMBIENCE_HZ,
    ctx.currentTime,
    0.12
  );
  tone(220, 146.83, 0.35, 0.05);
}

export function resumeFx() {
  muffled = false;
  if (!ctx || !ambientFilter) return;
  ambientFilter.frequency.setTargetAtTime(
    OPEN_AMBIENCE_HZ,
    ctx.currentTime,
    0.15
  );
  tone(146.83, 220, 0.25, 0.04);
}

/** For automated checks: whether the score is playing and how many copies exist. */
export function audioDebug() {
  return {
    started: ctx !== null,
    music: music ? (music.stopping !== null ? 'stopping' : 'playing') : 'off',
    musicCopies: liveScores,
    muffled,
    context: ctx?.state ?? 'none',
  };
}
