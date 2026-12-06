// Port of voiceDepthReadout (Native/UI/ReadoutFormatting.swift). Keep wording in sync with the app.
const TEMPO = 120;
const CHORDS = ["POWER FIFTH", "SUS2", "MINOR", "MAJOR", "SUS4", "MINOR 7", "DOMINANT 7", "7 SUS4", "MAJOR 7", "AUGMENTED", "DIMINISHED", "HALF-DIM 7", "MINOR-MAJOR 7", "MAJOR 7 (b5)"];
const ARP = ["UP: LOW TO HIGH", "DOWN: HIGH TO LOW", "UP/DOWN: BOTH WAYS", "RANDOM ORDER"];

const readout = (mode, d) => {
  switch (mode) {
    case 0: return ["POLY INVERSION", `${Math.round(d * 8)} STEPS`];
    case 1: return ["DUO DETUNE", `+/- ${(d * 25).toFixed(1)} CENTS`];
    case 2: return ["UNISON DETUNE", `+/- ${(d * 25).toFixed(1)} CENTS`];
    case 3: return ["MONO SUB LEVELS", `-12: ${(Math.min(1, 2 * d) * 100).toFixed(0)}% -24: ${(Math.max(0, 2 * d - 1) * 50).toFixed(0)}%`];
    case 4: return ["CHORD TYPE", CHORDS[Math.min(13, Math.floor(d * 14))]];
    case 5: {
      const seconds = (240 / TEMPO) * (1 / 192 + d * (0.25 - 1 / 192));
      return ["VOICE DELAY", `${(seconds * 1000).toFixed(0)} ms / VOICE`];
    }
    case 6: return ["ARP PATTERN", ARP[Math.min(3, Math.floor(d * 4))]];
    default: return ["OLDER NOTE LEVEL", `${((1 - d) * 100).toFixed(0)}%`];
  }
};

const demo = document.querySelector("[data-demo]");
if (demo) {
  const buttons = [...demo.querySelectorAll("[data-mode]")];
  const depth = demo.querySelector("#depth");
  const title = demo.querySelector("[data-title]");
  const value = demo.querySelector("[data-value]");
  let mode = 0;

  const render = () => {
    const [t, v] = readout(mode, Number(depth.value) / 100);
    title.textContent = t;
    value.textContent = v;
  };

  const select = (index, focus) => {
    mode = index;
    buttons.forEach((b, i) => {
      b.setAttribute("aria-checked", String(i === index));
      b.tabIndex = i === index ? 0 : -1;
    });
    if (focus) buttons[index].focus();
    render();
  };

  buttons.forEach((b, i) => {
    b.addEventListener("click", () => select(i, false));
    b.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      select((i + step + buttons.length) % buttons.length, true);
    });
  });
  depth.addEventListener("input", render);
  select(0, false);
}
