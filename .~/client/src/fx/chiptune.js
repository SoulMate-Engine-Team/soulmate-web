// Tiny Web Audio chiptune engine. Each engine module is one instrument layer, so the music
// mirrors the modular design: EngineCore is the bass line, every module you add brings a part in.
// Nothing here makes a sound until start() is called from a click (no autoplay).

const BPM = 112;
const STEP = 60 / BPM / 4; // sixteenth notes
const LOOKAHEAD = 0.12;
const N = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI note -> Hz

// A minor, 2 bars of 16 steps (null = rest)
const BASS = [45, null, 45, null, 52, null, 45, null, 41, null, 41, null, 43, null, 43, 47];
const ARP = [69, 72, 76, 72, 69, 72, 76, 79, 65, 69, 72, 69, 67, 71, 74, 71];
const LEAD = [81, null, null, 79, null, 76, null, null, 77, null, 76, null, 74, null, 71, null];
const PAD = [[57, 60, 64], null, null, null, null, null, null, null, [53, 57, 60], null, null, null, [55, 59, 62], null, null, null];
const KICK = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0];
const HAT = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0];
const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const BLIP = [null, null, null, 88, null, null, null, null, null, null, 84, null, null, null, null, 91];
const COUNTER = [null, 64, null, null, 67, null, null, 64, null, 60, null, null, 62, null, 59, null];

// Instrument per module slug; modules not listed take the remaining instruments in order
export const LAYERS = {
  EngineCore: 'bass',
  WindowManager: 'pad',
  RendererModule: 'arp',
  InputModule: 'hat',
  AudioModule: 'lead',
  PhysicsModule: 'kick',
  ParticleModule: 'blip',
  TilemapModule: 'counter',
  UIModule: 'snare'
};
const ALL = ['bass', 'pad', 'arp', 'hat', 'lead', 'kick', 'blip', 'counter', 'snare'];

export function instrumentsFor(modules) {
  const used = new Set(['bass']);
  const out = new Set(['bass']);
  modules.forEach((m) => {
    const known = LAYERS[m];
    const pick = known && !used.has(known) ? known : ALL.find((i) => !used.has(i));
    if (pick) {
      used.add(pick);
      out.add(pick);
    }
  });
  return out;
}

let ctx = null;
let master = null;
let timer = null;
let step = 0;
let nextTime = 0;
let active = new Set(['bass']);

function tone(freq, t, dur, type = 'square', gain = 0.06) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

let noiseBuf = null;
function noise(t, dur, gain, hp) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noiseBuf;
  f.type = 'highpass';
  f.frequency.value = hp;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}

function kick(t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.17);
}

function playStep(i, t) {
  const s = i % 16;
  if (active.has('bass') && BASS[s] !== null) tone(N(BASS[s]), t, STEP * 1.8, 'triangle', 0.16);
  if (active.has('arp')) tone(N(ARP[s]), t, STEP * 0.9, 'square', 0.035);
  if (active.has('lead') && LEAD[s] !== null) tone(N(LEAD[s]), t, STEP * 2.5, 'square', 0.045);
  if (active.has('pad') && PAD[s]) PAD[s].forEach((n) => tone(N(n), t, STEP * 8, 'triangle', 0.03));
  if (active.has('kick') && KICK[s]) kick(t);
  if (active.has('hat') && HAT[s]) noise(t, 0.04, 0.05, 7000);
  if (active.has('snare') && SNARE[s]) noise(t, 0.12, 0.08, 1500);
  if (active.has('blip') && BLIP[s] !== null) tone(N(BLIP[s]), t, STEP * 0.6, 'square', 0.03);
  if (active.has('counter') && COUNTER[s] !== null) tone(N(COUNTER[s]), t, STEP * 1.5, 'triangle', 0.06);
}

function schedule() {
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    playStep(step, nextTime);
    nextTime += STEP;
    step++;
  }
}

export function setLayers(modules) {
  active = instrumentsFor(modules);
  return active.size;
}

export async function start(modules = []) {
  setLayers(modules);
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
  }
  await ctx.resume();
  if (!timer) {
    step = 0;
    nextTime = ctx.currentTime + 0.05;
    timer = setInterval(schedule, 25);
  }
  return true;
}

export function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  ctx?.suspend();
}

// Short "build succeeded" jingle; only call it when sound is on
export async function jingle() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
  }
  await ctx.resume();
  const t = ctx.currentTime + 0.02;
  [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.09, 0.16, 'square', 0.06));
  tone(N(88), t + 0.36, 0.4, 'square', 0.05);
}

// Save CPU when the tab is hidden
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !timer) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
}
