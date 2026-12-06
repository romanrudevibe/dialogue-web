// Interactive, reduced DIALOGUE panel. Coordinates are measured on the 1448 x 1086 panel render.
// The sound is the real DIALOGUE engine (C++), compiled to WebAssembly and run in an AudioWorklet.

const W = 1448;
const H = 1086;
const root = document.querySelector("[data-panel]");

// ---------- app wording (port of voiceDepthReadout, Native/UI/ReadoutFormatting.swift) ----------
const CHORDS = ["POWER FIFTH", "SUS2", "MINOR", "MAJOR", "SUS4", "MINOR 7", "DOMINANT 7", "7 SUS4", "MAJOR 7", "AUGMENTED", "DIMINISHED", "HALF-DIM 7", "MINOR-MAJOR 7", "MAJOR 7 (b5)"];
const ARP = ["UP: LOW TO HIGH", "DOWN: HIGH TO LOW", "UP/DOWN: BOTH WAYS", "RANDOM ORDER"];
const VOICE_NAMES = ["Poly", "Duo", "Unison", "Mono", "Chord", "Delay", "Arp", "Sidechain"];

const depthReadout = (mode, d, bpm) => {
  switch (mode) {
    case 0: return ["POLY INVERSION", `${Math.round(d * 8)} STEPS`];
    case 1: return ["DUO DETUNE", `+/- ${(d * 25).toFixed(1)} CENTS`];
    case 2: return ["UNISON DETUNE", `+/- ${(d * 25).toFixed(1)} CENTS`];
    case 3: return ["MONO SUB LEVELS", `-12: ${(Math.min(1, 2 * d) * 100).toFixed(0)}% -24: ${(Math.max(0, 2 * d - 1) * 50).toFixed(0)}%`];
    case 4: return ["CHORD TYPE", CHORDS[Math.min(13, Math.floor(d * 14))]];
    case 5: return ["VOICE DELAY", `${((240 / bpm) * (1 / 192 + d * (0.25 - 1 / 192)) * 1000).toFixed(0)} ms / VOICE`];
    case 6: return ["ARP PATTERN", ARP[Math.min(3, Math.floor(d * 4))]];
    default: return ["OLDER NOTE LEVEL", `${((1 - d) * 100).toFixed(0)}%`];
  }
};

// ---------- state ----------
const fmtPct = (v) => `${Math.round(v * 100)}%`;
const fmtTime = (v, lo, hi) => { const s = lo * (hi / lo) ** v; return s < 1 ? `${(s * 1000).toFixed(s < 0.01 ? 1 : 0)} ms` : `${s.toFixed(2)} s`; };
const cutoffHz = (v) => 20 * 1000 ** v;
const bpmOf = (v) => 20 + v * 280;
const T_ATTACK = [0.001, 8];
const T_SLOW = [0.005, 8];

const KNOBS = [
  { id: "master", label: "MASTER", x: 70, y: 171, r: 30, v: 0.65, fmt: fmtPct },
  { id: "tempo", label: "TEMPO", x: 70, y: 315, r: 30, v: 0.357, fmt: (v) => `${Math.round(bpmOf(v))} BPM` },
  { id: "pitch1", label: "VCO 1 PITCH", x: 316, y: 171, r: 30, v: 0.5, zero: 0.5, fmt: (v) => `${((v - 0.5) * 24).toFixed(2)} ST` },
  { id: "pitch2", label: "VCO 2 PITCH", x: 316, y: 315, r: 30, v: 0.5029, zero: 0.5, fmt: (v) => `${((v - 0.5) * 24).toFixed(2)} ST` },
  { id: "mix1", label: "VCO 1 LEVEL", x: 514, y: 171, r: 30, v: 0.7, fmt: fmtPct },
  { id: "mix2", label: "VCO 2 LEVEL", x: 514, y: 315, r: 30, v: 0.5, fmt: fmtPct },
  { id: "noise", label: "NOISE", x: 514, y: 459, r: 30, v: 0, fmt: fmtPct },
  { id: "cutoff", label: "CUTOFF", x: 692, y: 192, r: 50, v: 0.767, fmt: (v) => { const h = cutoffHz(v); return h >= 1000 ? `${(h / 1000).toFixed(2)} kHz` : `${Math.round(h)} Hz`; } },
  { id: "res", label: "RESONANCE", x: 647, y: 315, r: 30, v: 0.15, fmt: fmtPct },
  { id: "egInt", label: "EG INT", x: 736, y: 315, r: 30, v: 0.625, zero: 0.5, fmt: (v) => `${((v - 0.5) * 16).toFixed(1)} OCT` },
  { id: "aA", label: "AMP ATTACK", x: 844, y: 171, r: 30, v: 0.256, fmt: (v) => fmtTime(v, ...T_ATTACK) },
  { id: "aD", label: "AMP DECAY", x: 922, y: 171, r: 30, v: 0.555, fmt: (v) => fmtTime(v, ...T_SLOW) },
  { id: "aS", label: "AMP SUSTAIN", x: 999, y: 171, r: 30, v: 0.7, fmt: (v) => v.toFixed(2) },
  { id: "aR", label: "AMP RELEASE", x: 1076, y: 171, r: 30, v: 0.53, fmt: (v) => fmtTime(v, ...T_SLOW) },
  { id: "fA", label: "EG ATTACK", x: 844, y: 315, r: 30, v: 0.256, fmt: (v) => fmtTime(v, ...T_ATTACK) },
  { id: "fD", label: "EG DECAY", x: 922, y: 315, r: 30, v: 0.594, fmt: (v) => fmtTime(v, ...T_SLOW) },
  { id: "fS", label: "EG SUSTAIN", x: 999, y: 315, r: 30, v: 0, fmt: (v) => v.toFixed(2) },
  { id: "fR", label: "EG RELEASE", x: 1076, y: 315, r: 30, v: 0.5, fmt: (v) => fmtTime(v, ...T_SLOW) },
  { id: "dTime", label: "DELAY TIME", x: 1174, y: 171, r: 30, v: 0.636, fmt: (v) => fmtTime(v, 0.01, 1.5) },
  { id: "dFb", label: "DELAY FEEDBACK", x: 1243, y: 171, r: 30, v: 0.222, fmt: (v) => (v * 0.9).toFixed(2) },
  { id: "dMix", label: "DELAY MIX", x: 1313, y: 171, r: 30, v: 0, fmt: (v) => (v * 0.7).toFixed(2) },
  { id: "depth", label: "VOICE DEPTH", x: 1369, y: 315, r: 30, v: 0, fmt: null },
  { id: "lfoRate", label: "LFO RATE", x: 1013, y: 459, r: 30, v: 0.5, fmt: (v) => `${(0.05 * 400 ** v).toFixed(2)} HZ` },
  { id: "lfoInt", label: "LFO INT", x: 1106, y: 459, r: 30, v: 0, fmt: (v) => (v * 4).toFixed(2) },
  { id: "shape1", label: "VCO 1 SHAPE", x: 389, y: 171, r: 30, v: 0.1, fmt: fmtPct },
  { id: "shape2", label: "VCO 2 SHAPE", x: 389, y: 315, r: 30, v: 0.1, fmt: fmtPct },
  { id: "crossMod", label: "CROSS MOD", x: 170, y: 459, r: 30, v: 0, fmt: fmtPct },
  { id: "pitchEg", label: "PITCH EG", x: 243, y: 459, r: 30, v: 0.5, zero: 0.5, fmt: (v) => `${((v - 0.5) * 96).toFixed(1)} ST` },
  { id: "hiPass", label: "DELAY HI PASS", x: 1382, y: 171, r: 30, v: 0, fmt: fmtPct },
];

// Toggles: wave (saw, triangle, square) and octave (16', 8', 4', 2').
const TOGGLES = [
  { id: "wave1", label: "VCO 1 WAVE", x: 157, y: 143, w: 26, h: 56, n: 3, v: 0, names: ["SAW", "TRIANGLE", "SQUARE"], eng: "wave1" },
  { id: "oct1", label: "VCO 1 OCTAVE", x: 230, y: 143, w: 26, h: 56, n: 4, v: 1, names: ["16'", "8'", "4'", "2'"], eng: "octave1" },
  { id: "wave2", label: "VCO 2 WAVE", x: 157, y: 287, w: 26, h: 56, n: 3, v: 0, names: ["SAW", "TRIANGLE", "SQUARE"], eng: "wave2" },
  { id: "oct2", label: "VCO 2 OCTAVE", x: 230, y: 287, w: 26, h: 56, n: 4, v: 1, names: ["16'", "8'", "4'", "2'"], eng: "octave2" },
  { id: "sync", label: "SYNC", x: 303, y: 431, w: 26, h: 56, n: 2, v: 1, names: ["ON", "OFF"], eng: "sync", inv: true },
  { id: "ring", label: "RING", x: 376, y: 431, w: 26, h: 56, n: 2, v: 1, names: ["ON", "OFF"], eng: "ring", inv: true },
  { id: "pole", label: "FILTER SLOPE", x: 618, y: 431, w: 26, h: 56, n: 2, v: 0, names: ["4-POLE", "2-POLE"], eng: "poles", inv: true },
  { id: "keyTrack", label: "KEY TRACK", x: 678, y: 431, w: 26, h: 56, n: 3, v: 1, names: ["100%", "50%", "0%"], eng: "keyTrack", inv: true, scale: 0.5 },
  { id: "velocity", label: "VELOCITY", x: 737, y: 431, w: 26, h: 56, n: 3, v: 2, names: ["100%", "50%", "0%"], eng: "filterVelocity", inv: true },
  { id: "routing", label: "ROUTING", x: 1140, y: 287, w: 26, h: 56, n: 3, v: 1, names: ["POST FILTER", "PRE FILTER", "BYPASS"], eng: "delayRouting", inv: true, led: [1184, [295, 315, 334]] },
  { id: "lfoWave", label: "LFO WAVE", x: 814, y: 431, w: 26, h: 56, n: 3, v: 0, names: ["SAW", "TRIANGLE", "SQUARE"], eng: "lfoWave" },
  { id: "egMod", label: "EG MOD", x: 897, y: 431, w: 26, h: 56, n: 3, v: 2, names: ["INT", "RATE", "OFF"], eng: "lfoEgMod", inv: true },
  { id: "target", label: "LFO TARGET", x: 1174, y: 431, w: 26, h: 56, n: 3, v: 2, names: ["PITCH", "SHAPE", "CUTOFF"], eng: "lfoTarget", inv: true, led: [1219, [439, 458, 478]] },
];

const toEngine = (t, pos) => (t.inv ? t.n - 1 - pos : pos) * (t.scale ?? 1);
const fromEngine = (t, x) => { const k = Math.min(t.n - 1, Math.max(0, Math.round(x / (t.scale ?? 1)))); return t.inv ? t.n - 1 - k : k; };

const p = Object.fromEntries(KNOBS.map((k) => [k.id, k.v]));
const sw = Object.fromEntries(TOGGLES.map((t) => [t.id, t.v]));
const state = { mode: 0, octave: 2, playing: false, step: 0, preset: 8, bend: 0 };
let bank = null;
state.notes = [0, 0, 7, 3, 0, 10, 5, 7, 0, 0, 7, 12, 0, 10, 5, 3];
state.tie = Array(16).fill(false);
state.hold = false;
state.rec = false;
state.tieMode = false;
state.cursor = 0;
state.steps = Array.from({ length: 16 }, (_, i) => [0, 3, 5, 8, 11, 13].includes(i));
const SCALE = [0, 0, 7, 3, 0, 10, 5, 7, 0, 0, 7, 12, 0, 10, 5, 3];
const bpm = () => bpmOf(p.tempo);

const views = [];
const refresh = () => views.forEach((fn) => fn());

// ---------- DOM helpers ----------
const make = (tag, cls, parent = root) => {
  const el = document.createElement(tag);
  el.className = cls;
  parent.append(el);
  return el;
};
const place = (el, x, y, w, h) => {
  el.style.left = `${(x / W) * 100}%`;
  el.style.top = `${(y / H) * 100}%`;
  if (w) el.style.width = `${(w / W) * 100}%`;
  if (h) el.style.height = `${(h / H) * 100}%`;
  return el;
};
const button = (cls, label, x, y, w, h) => {
  const b = make("button", cls);
  b.type = "button";
  b.setAttribute("aria-label", label);
  return place(b, x, y, w, h);
};

// ---------- display ----------
const lcd = make("div", "lcd");
place(lcd, 590, 25, 215, 48);
const lcdTitle = make("span", "lcd__t", lcd);
const lcdValue = make("span", "lcd__v", lcd);
let lcdTimer;
const idleLcd = () => { lcdTitle.textContent = ""; lcdValue.textContent = bank ? bank.presets[state.preset].name : ""; lcd.classList.add("is-idle"); };
const showLcd = (title, value) => {
  lcd.classList.remove("is-idle");
  lcdTitle.textContent = title;
  lcdValue.textContent = value;
  clearTimeout(lcdTimer);
  lcdTimer = setTimeout(idleLcd, 1600);
};

// ---------- sound: recordings of the real DIALOGUE engine (tools/render-samples.py) ----------
// ---------- live engine ----------
let ac, node;
let ids = [];
let ev = [];
const queue = [];
const send = (m) => (node ? node.port.postMessage(m) : queue.push(m));
const audio = () => {
  if (ac) return ac;
  ac = new AudioContext({ latencyHint: "interactive" });
  (async () => {
    await ac.audioWorklet.addModule("assets/engine/worklet.js?v=9");
    const module = await WebAssembly.compile(await (await fetch("assets/engine/dialogue.wasm?v=9")).arrayBuffer());
    const n = new AudioWorkletNode(ac, "dialogue", { outputChannelCount: [2], processorOptions: { module, rate: ac.sampleRate } });
    const gain = new GainNode(ac, { gain: 3 });
    const limiter = new DynamicsCompressorNode(ac, { threshold: -10, knee: 6, ratio: 12, attack: 0.002, release: 0.1 });
    n.connect(gain).connect(limiter).connect(ac.destination);
    n.port.onmessage = ({ data }) => {
      if (data.t !== "ready") return;
      node = n;
      n.port.postMessage({ t: "all", v: ev });
      queue.splice(0).forEach((m) => n.port.postMessage(m));
    };
  })().catch((e) => { console.error(e); showLcd("AUDIO", "NOT AVAILABLE"); });
  return ac;
};
const setEngine = (id, value) => {
  const i = ids.indexOf(id);
  if (i < 0) return;
  ev[i] = value;
  send({ t: "p", i, v: value });
};
const lerpLog = (v, [lo, hi]) => lo * (hi / lo) ** v;
const baseMidi = () => 48 + (state.octave - 2) * 12;

// Knob position (0..1) to the engine's own units, and back for presets.
const ENGINE = {
  master: ["gain", (v) => v, (r) => r],
  tempo: ["bpm", bpmOf, (r) => (r - 20) / 280],
  pitch1: ["tune1", (v) => v * 24 - 12, (r) => (r + 12) / 24],
  pitch2: ["tune2", (v) => v * 24 - 12, (r) => (r + 12) / 24],
  mix1: ["level1", (v) => v, (r) => r],
  mix2: ["level2", (v) => v, (r) => r],
  noise: ["noise", (v) => v, (r) => r],
  cutoff: ["cutoff", cutoffHz, (r) => Math.log(r / 20) / Math.log(1000)],
  res: ["resonance", (v) => v, (r) => r],
  egInt: ["egAmount", (v) => v * 16 - 8, (r) => (r + 8) / 16],
  aA: ["attack", (v) => lerpLog(v, T_ATTACK), (r) => Math.log(r / T_ATTACK[0]) / Math.log(T_ATTACK[1] / T_ATTACK[0])],
  aD: ["decay", (v) => lerpLog(v, T_SLOW), (r) => Math.log(r / T_SLOW[0]) / Math.log(T_SLOW[1] / T_SLOW[0])],
  aS: ["sustain", (v) => v, (r) => r],
  aR: ["release", (v) => lerpLog(v, T_SLOW), (r) => Math.log(r / T_SLOW[0]) / Math.log(T_SLOW[1] / T_SLOW[0])],
  fA: ["egAttack", (v) => lerpLog(v, T_ATTACK), (r) => Math.log(r / T_ATTACK[0]) / Math.log(T_ATTACK[1] / T_ATTACK[0])],
  fD: ["egDecay", (v) => lerpLog(v, T_SLOW), (r) => Math.log(r / T_SLOW[0]) / Math.log(T_SLOW[1] / T_SLOW[0])],
  fS: ["egSustain", (v) => v, (r) => r],
  fR: ["egRelease", (v) => lerpLog(v, T_SLOW), (r) => Math.log(r / T_SLOW[0]) / Math.log(T_SLOW[1] / T_SLOW[0])],
  dTime: ["delayTime", (v) => lerpLog(v, [0.01, 1.5]), (r) => Math.log(r / 0.01) / Math.log(150)],
  dFb: ["delayFeedback", (v) => v * 0.9, (r) => r / 0.9],
  dMix: ["delayMix", (v) => v * 0.7, (r) => r / 0.7],
  depth: ["voiceDepth", (v) => v, (r) => r],
  lfoRate: ["lfoRate", (v) => 0.05 * 400 ** v, (r) => Math.log(r / 0.05) / Math.log(400)],
  lfoInt: ["lfoDepth", (v) => v * 4, (r) => r / 4],
  shape1: ["shape1", (v) => v, (r) => r],
  shape2: ["shape2", (v) => v, (r) => r],
  crossMod: ["crossMod", (v) => v, (r) => r],
  pitchEg: ["pitchEg", (v) => v * 96 - 48, (r) => (r + 48) / 96],
  hiPass: ["delayHighPass", (v) => 20000 * v ** 3, (r) => (r / 20000) ** (1 / 3)],
};

const sounding = new Map();
const noteOn = (id, midi, velocity = 0.85) => {
  audio().resume();
  if (sounding.has(id)) send({ t: "n", k: sounding.get(id), v: 0, d: 0 });
  sounding.set(id, midi);
  send({ t: "n", k: midi, v: velocity, d: 1 });
};
const noteOff = (id) => {
  if (!sounding.has(id)) return;
  send({ t: "n", k: sounding.get(id), v: 0, d: 0 });
  sounding.delete(id);
};
const sendBend = () => {
  const value = 8192 + Math.round(state.bend * 8191);
  send({ t: "m", s: 0xe0, a: value & 127, b: value >> 7 });
};

// ---------- knobs ----------
const clamp = (v) => Math.min(1, Math.max(0, v));
const angle = (v) => -135 + v * 270;
const setParam = (k, v, announce = true) => {
  p[k.id] = clamp(v);
  k.dial.style.transform = `rotate(${angle(p[k.id])}deg)`;
  k.el.setAttribute("aria-valuenow", Math.round(p[k.id] * 100));
  if (ENGINE[k.id]) setEngine(ENGINE[k.id][0], ENGINE[k.id][1](p[k.id]));
  if (!announce) return;
  if (k.id === "depth") {
    const [t, val] = depthReadout(state.mode, p.depth, bpm());
    showLcd(t, val);
  } else {
    showLcd(k.label, k.fmt(p[k.id]));
  }
};

KNOBS.forEach((k) => {
  const size = (k.r + 3) * 2;
  const el = make("div", "knob");
  place(el, k.x - size / 2, k.y - size / 2, size);
  el.tabIndex = 0;
  el.setAttribute("role", "slider");
  el.setAttribute("aria-label", k.label);
  el.setAttribute("aria-valuemin", "0");
  el.setAttribute("aria-valuemax", "100");
  k.el = el;
  k.dial = make("span", "knob__dial", el);
  let startY;
  let startV;
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    startY = e.clientY;
    startV = p[k.id];
    el.classList.add("is-drag");
    audio();
  });
  el.addEventListener("pointermove", (e) => {
    if (startY === undefined) return;
    setParam(k, startV + ((startY - e.clientY) / (e.shiftKey ? 600 : 180)));
  });
  const end = () => { startY = undefined; el.classList.remove("is-drag"); };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("dblclick", () => setParam(k, k.zero ?? 0));
  el.addEventListener("keydown", (e) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setParam(k, p[k.id] + step * (e.shiftKey ? 0.1 : 0.02));
  });
  views.push(() => { k.dial.style.transform = `rotate(${angle(p[k.id])}deg)`; el.setAttribute("aria-valuenow", Math.round(p[k.id] * 100)); });
});

// ---------- toggles ----------
TOGGLES.forEach((t) => {
  const el = button("toggle", t.label, t.x, t.y, t.w, t.h);
  const thumb = make("span", "toggle__thumb", el);
  const leds = (t.led ? t.led[1] : []).map((y) => place(make("span", "dot dot--led"), t.led[0] - 7, y - 7, 14, 14));
  const draw = () => {
    leds.forEach((d, i) => d.classList.toggle("is-on", i === sw[t.id]));
    thumb.style.top = `${((2 + sw[t.id] * ((t.h - t.w) / (t.n - 1))) / t.h) * 100}%`;
    el.setAttribute("aria-label", `${t.label}: ${t.names[sw[t.id]]}`);
  };
  el.addEventListener("click", () => {
    sw[t.id] = (sw[t.id] + 1) % t.n;
    setEngine(t.eng, toEngine(t, sw[t.id]));
    draw();
    showLcd(t.label, t.names[sw[t.id]]);
  });
  views.push(draw);
});

// ---------- pads ----------
const pad = (label, x, y, w, h) => button("pad", label, x, y, w, h);
const voicePads = [38, 123, 208, 293, 378, 463, 548, 633].map((x, i) => {
  const b = pad(VOICE_NAMES[i], x, 574, 70, 42);
  b.setAttribute("aria-pressed", "false");
  b.addEventListener("click", () => {
    state.mode = i;
    setEngine("voiceMode", i + 1);
    refresh();
    const [t, v] = depthReadout(i, p.depth, bpm());
    showLcd(t, v);
  });
  return b;
});
const dots = [980, 1000, 1020, 1040, 1060].map((x) => {
  const d = make("span", "dot");
  d.setAttribute("aria-hidden", "true");
  return place(d, x - 5, 569, 10, 10);
});
const octDown = pad("Octave down", 969, 584, 47, 34);
const octUp = pad("Octave up", 1026, 584, 47, 34);
octDown.addEventListener("click", () => { state.octave = Math.max(0, state.octave - 1); refresh(); showLcd("OCTAVE", `${state.octave - 2 >= 0 ? "+" : ""}${state.octave - 2}`); });
octUp.addEventListener("click", () => { state.octave = Math.min(4, state.octave + 1); refresh(); showLcd("OCTAVE", `${state.octave - 2 >= 0 ? "+" : ""}${state.octave - 2}`); });
const playPad = pad("Play sequencer", 1114, 574, 62, 42);
const clearPad = pad("Clear sequencer", 1348, 574, 62, 42);
const stepPads = [38, 125, 211, 298, 385, 472, 558, 645, 732, 819, 905, 992, 1079, 1166, 1252, 1339].map((x, i) => {
  const b = pad(`Step ${i + 1}`, x, 704, 73, 54);
  b.addEventListener("click", () => {
    if (state.tieMode) { state.tie[i] = !state.tie[i]; refresh(); showLcd("TIE", `STEP ${i + 1} ${state.tie[i] ? "ON" : "OFF"}`); return; }
    state.steps[i] = !state.steps[i];
    if (state.steps[i] && !state.playing) { noteOn("prev", baseMidi() + state.notes[i]); setTimeout(() => noteOff("prev"), 180); }
    refresh();
  });
  return b;
});
clearPad.addEventListener("click", () => { state.steps.fill(false); state.tie.fill(false); state.cursor = 0; refresh(); showLcd("SEQ", "CLEARED"); });
const recPad = pad("Record into sequencer", 1192, 574, 62, 42);
const tiePad = pad("Tie steps", 1270, 574, 62, 42);
const holdPad = pad("Hold", 41, 431, 56, 56);
recPad.addEventListener("click", () => { state.rec = !state.rec; state.cursor = 0; refresh(); showLcd("REC", state.rec ? "PLAY KEYS" : "OFF"); });
tiePad.addEventListener("click", () => { state.tieMode = !state.tieMode; refresh(); showLcd("TIE", state.tieMode ? "TAP STEPS" : "OFF"); });
holdPad.addEventListener("click", () => {
  state.hold = !state.hold;
  send({ t: "m", s: 0xb0, a: 64, b: state.hold ? 127 : 0 });
  refresh();
  showLcd("HOLD", state.hold ? "ON" : "OFF");
});
const record = (offset) => {
  if (!state.rec) return;
  const i = state.playing ? (state.step + 15) % 16 : state.cursor;
  state.notes[i] = offset;
  state.steps[i] = true;
  if (!state.playing) state.cursor = (i + 1) % 16;
  refresh();
  showLcd("REC", `STEP ${i + 1}`);
};

views.push(() => {
  voicePads.forEach((b, i) => { b.classList.toggle("is-on", i === state.mode); b.setAttribute("aria-pressed", String(i === state.mode)); });
  dots.forEach((d, i) => d.classList.toggle("is-on", i === state.octave));
  playPad.classList.toggle("is-on", state.playing);
  recPad.classList.toggle("is-on", state.rec);
  tiePad.classList.toggle("is-on", state.tieMode);
  holdPad.classList.toggle("is-on", state.hold);
  playPad.setAttribute("aria-pressed", String(state.playing));
  stepPads.forEach((b, i) => {
    b.classList.toggle("is-on", state.steps[i]);
    b.classList.toggle("is-tie", state.tie[i]);
    b.classList.toggle("is-head", state.playing && ((state.step + 15) % 16) === i);
    b.setAttribute("aria-pressed", String(state.steps[i]));
  });
});

// ---------- sequencer clock ----------
let clock;
const tick = () => {
  const i = state.step;
  const back = (i + 15) % 16;
  if (state.steps[i] && !(state.steps[back] && state.tie[back])) noteOn(`seq${i}`, baseMidi() + state.notes[i]);
  if (state.steps[i]) {
    const stretch = state.tie[i] && state.steps[(i + 1) % 16] ? 1.9 : 0.9;
    setTimeout(() => noteOff(`seq${i}`), (30 / bpm()) * 1000 * stretch);
  }
  state.step = (i + 1) % 16;
  refresh();
  clock = setTimeout(tick, (30 / bpm()) * 1000);
};
const startClock = () => { clearTimeout(clock); state.step = 0; state.playing = true; tick(); };
const stopClock = () => { clearTimeout(clock); state.playing = false; refresh(); };
playPad.addEventListener("click", () => {
  audio().resume();
  if (state.playing) stopClock(); else startClock();
});

// ---------- factory presets: parameter values come straight from Factory.dialoguebank ----------
const loadPreset = (i) => {
  const count = bank.presets.length;
  state.preset = (i + count) % count;
  const pr = bank.presets[state.preset];
  ev = ids.map((id) => pr.params[id]);
  KNOBS.forEach((k) => { if (ENGINE[k.id]) p[k.id] = clamp(ENGINE[k.id][2](pr.params[ENGINE[k.id][0]])); });
  TOGGLES.forEach((t) => { sw[t.id] = fromEngine(t, pr.params[t.eng]); });
  const vm = pr.params.voiceMode;
  state.mode = vm === 0 ? (pr.params.arp > 0.5 ? 6 : 0) : vm - 1;
  sounding.clear();
  send({ t: "r" });
  send({ t: "all", v: ev });
  refresh();
  showLcd("PATCH", pr.name);
};
const prev = button("hit", "Previous patch", 815, 29, 40, 40);
const next = button("hit", "Next patch", 864, 29, 40, 40);
const init = button("hit", "First patch", 1139, 38, 58, 34);
prev.addEventListener("click", () => loadPreset(state.preset - 1));
next.addEventListener("click", () => loadPreset(state.preset + 1));
init.addEventListener("click", () => loadPreset(8));
const load = button("hit", "Reload patch", 1235, 38, 58, 34);
const edit = button("hit", "Edit", 1331, 38, 58, 34);
load.addEventListener("click", () => loadPreset(state.preset));
edit.addEventListener("click", () => showLcd("EDIT", "TURN ANY KNOB"));

// ---------- pitch bend ----------
const track = make("span", "bend__track");
place(track, 743, 592, 184, 8);
const bendThumb = make("div", "bend");
place(bendThumb, 834 - 24, 596 - 24, 48);
bendThumb.tabIndex = 0;
bendThumb.setAttribute("role", "slider");
bendThumb.setAttribute("aria-label", "Pitch bend");
let bendDrag = false;
const setBend = (x) => {
  const r = root.getBoundingClientRect();
  const px = ((x - r.left) / r.width) * W;
  state.bend = Math.max(-1, Math.min(1, (px - 834) / 83));
  bendThumb.style.left = `${((834 + state.bend * 83 - 24) / W) * 100}%`;
  sendBend();
  showLcd("PITCH BEND", `${(state.bend * 2).toFixed(1)} ST`);
};
bendThumb.addEventListener("pointerdown", (e) => { bendThumb.setPointerCapture(e.pointerId); bendDrag = true; audio(); });
bendThumb.addEventListener("pointermove", (e) => { if (bendDrag) setBend(e.clientX); });
const bendRelease = () => {
  bendDrag = false;
  const from = state.bend;
  const t0 = performance.now();
  const back = (now) => {
    const k = Math.min(1, (now - t0) / 140);
    state.bend = from * (1 - k);
    bendThumb.style.left = `${((834 + state.bend * 83 - 24) / W) * 100}%`;
    sendBend();
    if (k < 1) requestAnimationFrame(back);
  };
  requestAnimationFrame(back);
};
bendThumb.addEventListener("pointerup", bendRelease);
bendThumb.addEventListener("pointercancel", bendRelease);

// ---------- keyboard ----------
const WHITE = 22;
const KEY_X0 = 22;
const KEY_W = 1406 / WHITE;
const WHITE_OF = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];
const NOTE = ["C", "C sharp", "D", "D sharp", "E", "F", "F sharp", "G", "G sharp", "A", "A sharp", "B"];
const keyEls = new Map();
const piano = make("div", "piano");
piano.setAttribute("role", "group");
piano.setAttribute("aria-label", "Keyboard. On a computer keyboard, play with the A to apostrophe rows.");
place(piano, KEY_X0, 803, 1406, 257);
const addKey = (offset) => {
  const n = offset % 12;
  const whiteIndex = Math.floor(offset / 12) * 7 + WHITE_OF[n];
  const black = IS_BLACK[n];
  const b = make("button", black ? "key key--black" : "key", piano);
  b.type = "button";
  b.tabIndex = -1;
  b.setAttribute("aria-label", `${NOTE[n]} ${Math.floor(offset / 12) + 1}`);
  const left = black ? (whiteIndex + 1) * KEY_W - 19 : whiteIndex * KEY_W;
  b.style.left = `${(left / 1406) * 100}%`;
  b.style.width = `${((black ? 38 : KEY_W) / 1406) * 100}%`;
  if (black) b.style.height = "63%";
  const id = `m${offset}`;
  const down = (e) => {
    e.preventDefault();
    try { b.releasePointerCapture(e.pointerId); } catch {}
    b.classList.add("is-down");
    noteOn(id, baseMidi() + offset, Math.min(1, 0.45 + 0.65 * ((e.offsetY ?? 100) / Math.max(1, b.offsetHeight))));
    record(offset);
  };
  const up = () => { if (!b.classList.contains("is-down")) return; b.classList.remove("is-down"); noteOff(id); };
  b.addEventListener("pointerdown", down);
  b.addEventListener("pointerenter", (e) => { if (e.buttons === 1) down(e); });
  b.addEventListener("pointerleave", up);
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", up);
  keyEls.set(offset, b);
};
for (let o = 0; o <= 36; o += 1) if (!IS_BLACK[o % 12]) addKey(o);
for (let o = 0; o <= 36; o += 1) if (IS_BLACK[o % 12] && Math.floor(o / 12) * 7 + WHITE_OF[o % 12] + 1 < WHITE) addKey(o);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "z" || e.key === "x") { state.octave = Math.min(4, Math.max(0, state.octave + (e.key === "x" ? 1 : -1))); refresh(); }
});
const COMPUTER = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ";": 16, "'": 17 };
const down = new Set();
window.addEventListener("keydown", (e) => {
  const o = COMPUTER[e.key.toLowerCase()];
  if (o === undefined || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  down.add(e.key);
  keyEls.get(o)?.classList.add("is-down");
  noteOn(`k${o}`, baseMidi() + o);
  record(o);
});
window.addEventListener("keyup", (e) => {
  const o = COMPUTER[e.key.toLowerCase()];
  if (o === undefined || !down.delete(e.key)) return;
  noteOff(`k${o}`);
  keyEls.get(o)?.classList.remove("is-down");
});

root.addEventListener("pointerdown", () => document.body.classList.add("touched"), { once: true });
window.addEventListener("keydown", () => document.body.classList.add("touched"), { once: true });
refresh();
fetch("assets/presets.json").then((r) => r.json()).then((b) => { bank = b; ids = b.ids; loadPreset(8); });
window.dialogue = { state, p, sw };
