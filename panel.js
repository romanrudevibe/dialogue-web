// Interactive, reduced DIALOGUE panel. Coordinates are measured on the 1448 x 1086 panel render.
// The sound is a small WebAudio model, not the plug-in engine.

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
];

// Toggles: wave (saw, triangle, square) and octave (16', 8', 4', 2').
const TOGGLES = [
  { id: "wave1", label: "VCO 1 WAVE", x: 157, y: 143, w: 26, h: 56, n: 3, v: 0, names: ["SAW", "TRIANGLE", "SQUARE"] },
  { id: "oct1", label: "VCO 1 OCTAVE", x: 230, y: 143, w: 26, h: 56, n: 4, v: 1, names: ["16'", "8'", "4'", "2'"] },
  { id: "wave2", label: "VCO 2 WAVE", x: 157, y: 287, w: 26, h: 56, n: 3, v: 0, names: ["SAW", "TRIANGLE", "SQUARE"] },
  { id: "oct2", label: "VCO 2 OCTAVE", x: 230, y: 287, w: 26, h: 56, n: 4, v: 1, names: ["16'", "8'", "4'", "2'"] },
];

const PRESETS = [
  { name: "Init", p: {}, t: {} },
  { name: "Bass", p: { cutoff: 0.45, res: 0.3, egInt: 0.7, aA: 0.1, aD: 0.5, aS: 0.7, aR: 0.4, fD: 0.45, fS: 0, mix2: 0.5, depth: 0 }, t: { oct1: 1, oct2: 0, wave2: 1 } },
  { name: "Pad", p: { cutoff: 0.62, res: 0.2, egInt: 0.55, aA: 0.75, aD: 0.6, aS: 0.8, aR: 0.8, mix2: 0.7, pitch2: 0.502, dMix: 0.4, dTime: 0.7, dFb: 0.4 }, t: {} },
  { name: "Pluck", p: { cutoff: 0.45, res: 0.25, egInt: 0.75, aA: 0.05, aD: 0.45, aS: 0, aR: 0.4, fD: 0.4, fS: 0, mix2: 0.5, pitch2: 0.503, dMix: 0.25 }, t: {} },
];

const p = Object.fromEntries(KNOBS.map((k) => [k.id, k.v]));
const sw = Object.fromEntries(TOGGLES.map((t) => [t.id, t.v]));
const state = { mode: 0, octave: 2, playing: false, step: 0, preset: 0, audio: false, bend: 0, attract: true };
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
const idleLcd = () => { lcdTitle.textContent = ""; lcdValue.textContent = PRESETS[state.preset].name; lcd.classList.add("is-idle"); };
const showLcd = (title, value) => {
  lcd.classList.remove("is-idle");
  lcdTitle.textContent = title;
  lcdValue.textContent = value;
  clearTimeout(lcdTimer);
  lcdTimer = setTimeout(idleLcd, 1600);
};

// ---------- audio ----------
let ac, voiceBus, delayNode, fbGain, wetGain, lfo, lfoGain, bendSrc, noiseBuf;
const audio = () => {
  if (ac) return ac;
  ac = new AudioContext();
  const master = ac.createGain();
  const comp = ac.createDynamicsCompressor();
  voiceBus = ac.createGain();
  delayNode = ac.createDelay(1);
  fbGain = ac.createGain();
  wetGain = ac.createGain();
  voiceBus.connect(master);
  master.connect(comp);
  master.connect(delayNode);
  delayNode.connect(fbGain).connect(delayNode);
  delayNode.connect(wetGain).connect(comp);
  comp.connect(ac.destination);
  audio.master = master;
  lfo = ac.createOscillator();
  lfoGain = ac.createGain();
  lfo.connect(lfoGain);
  lfo.start();
  bendSrc = ac.createConstantSource();
  bendSrc.start();
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  noiseBuf.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  applyAudio();
  return ac;
};
const applyAudio = () => {
  if (!ac) return;
  const t = ac.currentTime;
  audio.master.gain.setTargetAtTime(p.master * 0.5, t, 0.02);
  delayNode.delayTime.setTargetAtTime(0.01 * 150 ** p.dTime, t, 0.05);
  fbGain.gain.setTargetAtTime(p.dFb * 0.9, t, 0.02);
  wetGain.gain.setTargetAtTime(p.dMix * 0.7, t, 0.02);
  lfo.frequency.setTargetAtTime(0.05 * 400 ** p.lfoRate, t, 0.02);
  lfoGain.gain.setTargetAtTime(p.lfoInt * 2400, t, 0.02);
  bendSrc.offset.setTargetAtTime(state.bend * 200, t, 0.01);
};

const WAVES = ["sawtooth", "triangle", "square"];
const OCT = [0.5, 1, 2, 4];
const envTime = (v, lo, hi) => lo * (hi / lo) ** v;
const ATK = (v) => envTime(v, ...T_ATTACK);
const SLOW = (v) => envTime(v, ...T_SLOW);
const baseMidi = () => 48 + (state.octave - 2) * 12;
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

const voices = new Map();
const noteOn = (id, midi) => {
  const a = audio();
  a.resume();
  state.audio = true;
  if (voices.has(id)) noteOff(id, true);
  if (state.mode === 3) [...voices.keys()].forEach((k) => noteOff(k, true));
  const t = a.currentTime;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoffHz(p.cutoff);
  f.Q.value = 0.5 + p.res ** 2 * 16;
  const amp = a.createGain();
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(1, t + ATK(p.aA));
  amp.gain.setTargetAtTime(p.aS, t + ATK(p.aA), SLOW(p.aD) / 3);
  const peak = (p.egInt - 0.5) * 16 * 1200;
  f.detune.setValueAtTime(0, t);
  f.detune.linearRampToValueAtTime(peak, t + ATK(p.fA));
  f.detune.setTargetAtTime(peak * p.fS, t + ATK(p.fA), SLOW(p.fD) / 3);
  f.connect(amp).connect(voiceBus);
  lfoGain.connect(f.detune);

  const oscs = [];
  const intervals = state.mode === 4 ? [0, 4, 7] : [0];
  const spread = state.mode === 1 ? [-1, 1] : state.mode === 2 ? [-1, 0, 1] : [0];
  const cents = p.depth * 25;
  const norm = Math.sqrt(intervals.length * spread.length);
  const osc = (type, hz, detune, level) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = hz;
    o.detune.value = detune;
    bendSrc.connect(o.detune);
    g.gain.value = level / norm;
    o.connect(g).connect(f);
    o.start(t);
    oscs.push(o);
  };
  [1, 2].forEach((n) => {
    const level = p[`mix${n}`];
    if (level < 0.01) return;
    const hz = midiHz(midi) * OCT[sw[`oct${n}`]] * 2 ** (((p[`pitch${n}`] - 0.5) * 24) / 12);
    intervals.forEach((iv) => spread.forEach((s) => osc(WAVES[sw[`wave${n}`]], hz * 2 ** (iv / 12), s * cents, level * 0.5)));
  });
  if (state.mode === 3) osc("square", midiHz(midi) / 2, 0, p.depth * 0.5);
  let noise;
  if (p.noise > 0.01) {
    noise = a.createBufferSource();
    const g = a.createGain();
    noise.buffer = noiseBuf;
    noise.loop = true;
    g.gain.value = p.noise * 0.3;
    noise.connect(g).connect(f);
    noise.start(t);
  }
  voices.set(id, { amp, f, oscs, noise });
};
const noteOff = (id, quick = false) => {
  const v = voices.get(id);
  if (!v) return;
  voices.delete(id);
  const a = ac;
  const t = a.currentTime;
  const rel = quick ? 0.02 : SLOW(p.aR);
  v.amp.gain.cancelScheduledValues(t);
  v.amp.gain.setValueAtTime(v.amp.gain.value, t);
  v.amp.gain.setTargetAtTime(0, t, rel / 4);
  const end = t + rel + 0.1;
  v.oscs.forEach((o) => { o.stop(end); });
  v.noise?.stop(end);
  setTimeout(() => {
    lfoGain.disconnect(v.f.detune);
    v.oscs.forEach((o) => bendSrc.disconnect(o.detune));
  }, (rel + 0.2) * 1000);
};

// ---------- knobs ----------
const clamp = (v) => Math.min(1, Math.max(0, v));
const angle = (v) => -135 + v * 270;
const setParam = (k, v, announce = true) => {
  p[k.id] = clamp(v);
  k.dial.style.transform = `rotate(${angle(p[k.id])}deg)`;
  k.el.setAttribute("aria-valuenow", Math.round(p[k.id] * 100));
  applyAudio();
  if (!announce) return;
  state.attract = false;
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
  const draw = () => {
    thumb.style.top = `${((2 + sw[t.id] * ((t.h - t.w) / (t.n - 1))) / t.h) * 100}%`;
    el.setAttribute("aria-label", `${t.label}: ${t.names[sw[t.id]]}`);
  };
  el.addEventListener("click", () => {
    sw[t.id] = (sw[t.id] + 1) % t.n;
    state.attract = false;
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
    state.attract = false;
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
octDown.addEventListener("click", () => { state.octave = Math.max(0, state.octave - 1); state.attract = false; refresh(); showLcd("OCTAVE", `${state.octave - 2 >= 0 ? "+" : ""}${state.octave - 2}`); });
octUp.addEventListener("click", () => { state.octave = Math.min(4, state.octave + 1); state.attract = false; refresh(); showLcd("OCTAVE", `${state.octave - 2 >= 0 ? "+" : ""}${state.octave - 2}`); });
const playPad = pad("Play sequencer", 1114, 574, 62, 42);
const clearPad = pad("Clear sequencer", 1348, 574, 62, 42);
const stepPads = [38, 125, 211, 298, 385, 472, 558, 645, 732, 819, 905, 992, 1079, 1166, 1252, 1339].map((x, i) => {
  const b = pad(`Step ${i + 1}`, x, 704, 73, 54);
  b.addEventListener("click", () => {
    state.steps[i] = !state.steps[i];
    state.attract = false;
    if (state.steps[i] && !state.playing) { noteOn("prev", baseMidi() + SCALE[i]); setTimeout(() => noteOff("prev"), 180); }
    refresh();
  });
  return b;
});
clearPad.addEventListener("click", () => { state.steps.fill(false); state.attract = false; refresh(); });

views.push(() => {
  voicePads.forEach((b, i) => { b.classList.toggle("is-on", i === state.mode); b.setAttribute("aria-pressed", String(i === state.mode)); });
  dots.forEach((d, i) => d.classList.toggle("is-on", i === state.octave));
  playPad.classList.toggle("is-on", state.playing && !state.attract);
  playPad.setAttribute("aria-pressed", String(state.playing && !state.attract));
  stepPads.forEach((b, i) => {
    b.classList.toggle("is-on", state.steps[i]);
    b.classList.toggle("is-head", state.playing && ((state.step + 15) % 16) === i);
    b.setAttribute("aria-pressed", String(state.steps[i]));
  });
});

// ---------- sequencer clock ----------
let clock;
let attractClock = false;
const tick = () => {
  const i = state.step;
  if (state.steps[i] && state.audio && !state.attract) {
    const id = `seq${i}`;
    noteOn(id, baseMidi() + SCALE[i]);
    setTimeout(() => noteOff(id), (30 / bpm()) * 900);
  }
  state.step = (i + 1) % 16;
  refresh();
  clock = setTimeout(tick, (30 / bpm()) * 1000);
};
const startClock = () => { clearTimeout(clock); state.step = 0; state.playing = true; tick(); };
const stopClock = () => { clearTimeout(clock); state.playing = false; refresh(); };
playPad.addEventListener("click", () => {
  const wasAttract = state.attract;
  state.attract = false;
  attractClock = false;
  audio().resume();
  state.audio = true;
  if (state.playing && !wasAttract) stopClock(); else startClock();
});

// ---------- presets ----------
const loadPreset = (i) => {
  state.preset = (i + PRESETS.length) % PRESETS.length;
  const base = PRESETS[0];
  const pr = PRESETS[state.preset];
  KNOBS.forEach((k) => { p[k.id] = pr.p[k.id] ?? base.p[k.id] ?? k.v; });
  TOGGLES.forEach((t) => { sw[t.id] = pr.t[t.id] ?? t.v; });
  state.attract = false;
  applyAudio();
  refresh();
  showLcd("PATCH", pr.name);
};
const prev = button("hit", "Previous patch", 815, 29, 40, 40);
const next = button("hit", "Next patch", 864, 29, 40, 40);
const init = button("hit", "Init patch", 1139, 38, 58, 34);
prev.addEventListener("click", () => loadPreset(state.preset - 1));
next.addEventListener("click", () => loadPreset(state.preset + 1));
init.addEventListener("click", () => loadPreset(0));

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
  applyAudio();
  showLcd("PITCH BEND", `${(state.bend * 2).toFixed(1)} ST`);
};
bendThumb.addEventListener("pointerdown", (e) => { bendThumb.setPointerCapture(e.pointerId); bendDrag = true; state.attract = false; audio(); });
bendThumb.addEventListener("pointermove", (e) => { if (bendDrag) setBend(e.clientX); });
const bendRelease = () => {
  bendDrag = false;
  const from = state.bend;
  const t0 = performance.now();
  const back = (now) => {
    const k = Math.min(1, (now - t0) / 140);
    state.bend = from * (1 - k);
    bendThumb.style.left = `${((834 + state.bend * 83 - 24) / W) * 100}%`;
    applyAudio();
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
  const down = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); state.attract = false; noteOn(id, baseMidi() + offset); keyEls.get(offset).classList.add("is-down"); };
  const up = () => { noteOff(id); keyEls.get(offset).classList.remove("is-down"); };
  b.addEventListener("pointerdown", down);
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", up);
  keyEls.set(offset, b);
};
for (let o = 0; o <= 36; o += 1) if (!IS_BLACK[o % 12]) addKey(o);
for (let o = 0; o <= 36; o += 1) if (IS_BLACK[o % 12] && Math.floor(o / 12) * 7 + WHITE_OF[o % 12] + 1 < WHITE) addKey(o);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "z" || e.key === "x") { state.octave = Math.min(4, Math.max(0, state.octave + (e.key === "x" ? 1 : -1))); state.attract = false; refresh(); }
});
const COMPUTER = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ";": 16, "'": 17 };
const down = new Set();
window.addEventListener("keydown", (e) => {
  const o = COMPUTER[e.key.toLowerCase()];
  if (o === undefined || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  down.add(e.key);
  state.attract = false;
  noteOn(`k${o}`, baseMidi() + o);
  keyEls.get(o)?.classList.add("is-down");
});
window.addEventListener("keyup", (e) => {
  const o = COMPUTER[e.key.toLowerCase()];
  if (o === undefined || !down.delete(e.key)) return;
  noteOff(`k${o}`);
  keyEls.get(o)?.classList.remove("is-down");
});

// ---------- attract mode: the panel plays itself, silently, until touched ----------
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let visible = false;
let t0 = performance.now();
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(root);
const attract = () => {
  if (state.attract && visible && !reduce.matches) {
    const t = (performance.now() - t0) / 1000;
    setParam(KNOBS.find((k) => k.id === "cutoff"), 0.55 + 0.3 * Math.sin(t * 0.9), false);
    setParam(KNOBS.find((k) => k.id === "aD"), 0.5 + 0.3 * Math.sin(t * 0.5 + 1), false);
    setParam(KNOBS.find((k) => k.id === "dMix"), 0.2 + 0.2 * Math.sin(t * 0.6), false);
    if (!state.playing) { attractClock = true; state.playing = true; tick(); }
    state.mode = Math.floor(t / 3) % 8;
    state.octave = 2;
    refresh();
  } else if (attractClock && !state.attract) {
    attractClock = false;
    stopClock();
  }
  requestAnimationFrame(attract);
};

refresh();
idleLcd();
requestAnimationFrame(attract);
window.dialogue = { state, p, sw };
