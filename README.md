# DIALOGUE web

Landing page for DIALOGUE (a paid, closed-source synthesizer). Static HTML, CSS and one script (`panel.js`). No build step.

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

- `panel.js` ports `voiceDepthReadout` from the app. Keep the wording in sync.
- `assets/logo.svg` and the panel images are exported from the app itself, not redrawn.
- Font: Archivo (variable, self-hosted).

## TODO before launch

- Price and the Buy button (payment provider, download after payment) — currently a disabled placeholder.
- Contact, Terms, Privacy links (see supercommon.systems for the pattern).
- The source repo stays private; do not link it from the page.

## Notes

- The panel is interactive (`panel.js`): knobs, switches, pads, keys, sequencer and pitch bend. Nothing animates on its own.
- Sound is recorded from the real DIALOGUE engine: `tools/render.cpp` includes `Native/Core/Engine.hpp` from the app repo and renders 9 notes for each of the 26 factory presets. `tools/render-samples.py <path to DIALOGUE repo>` builds it and writes AAC files to `assets/samples/` (4.4 MB) with `presets.json`. The browser pitch-shifts the nearest sample.
- Only Master, Cutoff, Resonance, Attack and Release change the sound (WebAudio filter and gain). Other knobs only move. A live engine would need the C++ core compiled to WebAssembly (Emscripten).
- The LCD uses a monospace font on purpose: it reproduces the product's own display.
- Knob scaling follows the manual (e.g. cutoff 20 Hz to 20 kHz, double-click sets zero clamped to the minimum).
- `manual.html` is a separate page built from `assets/DIALOGUE-User-Manual-EN.pdf`. Regenerate it by hand when the manual changes.
- Background `assets/metal.jpg` was generated in Weave (brushed aluminium, no product shown).
