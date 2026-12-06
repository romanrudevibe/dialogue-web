// Clickable overlays on the real panel crops. Coordinates are measured on the crops (2576 px wide frame).
const PERF = { w: 2576, h: 231 };
const SEQ = { w: 2576, h: 294 };
const VOICE_X = [67, 219, 370, 520, 671, 823, 974, 1125];
const VOICE_NAMES = ["Poly", "Duo", "Unison", "Mono", "Chord", "Delay", "Arp", "Sidechain"];
const STEP_X = [66, 221, 374, 528, 683, 838, 991, 1146, 1300, 1455, 1608, 1763, 1918, 2073, 2226, 2381];
const OCT_DOT_X = [1742, 1777, 1813, 1849, 1884];
const SCALE = [0, 0, 7, 3, 0, 10, 5, 7, 0, 0, 7, 12, 0, 10, 5, 3];

const state = { mode: 0, octave: 2, playing: false, step: 0, steps: STEP_X.map((_, i) => [0, 3, 5, 8, 11, 13].includes(i)), depth: 0.5 };
const listeners = [];
const emit = () => listeners.forEach((fn) => fn());

const pct = (v, total) => `${(v / total) * 100}%`;
const pad = (host, frame, x, y, w, h, label, cls = "pad") => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.setAttribute("aria-label", label);
  Object.assign(b.style, { left: pct(x, frame.w), top: pct(y, frame.h), width: pct(w, frame.w), height: pct(h, frame.h) });
  host.append(b);
  return b;
};

// ---- sound: small WebAudio preview, not the plug-in engine ----
let ctx;
const audio = () => (ctx ??= new AudioContext());
const hz = (semi) => 55 * 2 ** ((semi + (state.octave - 2) * 12) / 12);
const blip = (semi) => {
  const ac = audio();
  const t = ac.currentTime;
  const detune = [0, 8, 1, 0, 0, 0, 0, 0][state.mode] * 0 + (state.mode === 1 || state.mode === 2 ? state.depth * 25 : 0);
  const intervals = state.mode === 4 ? [0, 4, 7] : [0];
  const voices = state.mode === 2 ? [-1, 0, 1] : state.mode === 1 ? [-1, 1] : [0];
  const out = ac.createGain();
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(2400, t);
  lp.frequency.exponentialRampToValueAtTime(380, t + 0.22);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(0.16 / (voices.length * intervals.length) ** 0.5, t + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  out.connect(lp).connect(ac.destination);
  intervals.forEach((iv) => voices.forEach((v) => {
    const o = ac.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = hz(semi + iv);
    o.detune.value = v * detune;
    o.connect(out);
    o.start(t);
    o.stop(t + 0.3);
  }));
  if (state.mode === 3) {
    const sub = ac.createOscillator();
    sub.type = "square";
    sub.frequency.value = hz(semi) / 2;
    sub.connect(out);
    sub.start(t);
    sub.stop(t + 0.3);
  }
};

// ---- sequencer clock, 120 BPM eighth notes ----
let timer;
const tick = () => {
  if (state.steps[state.step]) blip(SCALE[state.step]);
  emit();
  state.step = (state.step + 1) % 16;
};
const play = (on) => {
  state.playing = on;
  clearInterval(timer);
  if (on) {
    audio().resume();
    state.step = 0;
    tick();
    timer = setInterval(tick, 250);
  } else {
    emit();
  }
};

// ---- performance strip ----
const perf = document.querySelector("[data-strip=perf]");
if (perf) {
  const voicePads = VOICE_X.map((x, i) => {
    const b = pad(perf, PERF, x, 86, 124, 76, VOICE_NAMES[i]);
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => { state.mode = i; emit(); window.dispatchEvent(new CustomEvent("dialogue:mode", { detail: i })); });
    return b;
  });
  const dots = OCT_DOT_X.map((x) => {
    const d = document.createElement("span");
    d.className = "dot";
    d.setAttribute("aria-hidden", "true");
    Object.assign(d.style, { left: pct(x - 8, PERF.w), top: pct(85 - 8, PERF.h), width: pct(16, PERF.w), height: pct(16, PERF.h) });
    perf.append(d);
    return d;
  });
  const down = pad(perf, PERF, 1722, 104, 85, 59, "Octave down");
  const up = pad(perf, PERF, 1821, 104, 85, 59, "Octave up");
  down.addEventListener("click", () => { state.octave = Math.max(0, state.octave - 1); emit(); });
  up.addEventListener("click", () => { state.octave = Math.min(4, state.octave + 1); emit(); });
  const playPad = pad(perf, PERF, 1980, 86, 111, 76, "Play sequencer");
  const clearPad = pad(perf, PERF, 2395, 86, 111, 76, "Clear sequencer");
  playPad.addEventListener("click", () => play(!state.playing));
  clearPad.addEventListener("click", () => { state.steps.fill(false); emit(); });
  listeners.push(() => {
    voicePads.forEach((b, i) => { b.setAttribute("aria-checked", String(i === state.mode)); b.classList.toggle("is-on", i === state.mode); });
    dots.forEach((d, i) => d.classList.toggle("is-on", i === state.octave));
    playPad.classList.toggle("is-on", state.playing);
    playPad.setAttribute("aria-pressed", String(state.playing));
  });
}

// ---- sequencer strip ----
const seq = document.querySelector("[data-strip=seq]");
if (seq) {
  const stepPads = STEP_X.map((x, i) => {
    const b = pad(seq, SEQ, x, 86, 130, 99, `Step ${i + 1}`);
    b.addEventListener("click", () => {
      state.steps[i] = !state.steps[i];
      if (state.steps[i] && !state.playing) blip(SCALE[i]);
      emit();
    });
    return b;
  });
  listeners.push(() => stepPads.forEach((b, i) => {
    b.classList.toggle("is-on", state.steps[i]);
    b.classList.toggle("is-head", state.playing && ((state.step + 15) % 16) === i);
    b.setAttribute("aria-pressed", String(state.steps[i]));
  }));
}

// keep the Depth demo and the strip in one state
window.dialogueState = state;
window.dialogueOnState = (fn) => listeners.push(fn);
emit();
