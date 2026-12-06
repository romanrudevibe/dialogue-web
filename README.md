# DIALOGUE web

Landing page for DIALOGUE (a paid, closed-source synthesizer). Static HTML, CSS and one script (`panel.js`). No build step.

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

- `panel.js` ports `voiceDepthReadout` from the app. Keep the wording in sync.
- `assets/logo.svg` and the panel images are exported from the app itself, not redrawn.
- Font: Archivo (variable, self-hosted, Latin subset, weights 400 to 700, 27 KB).

## TODO before launch

- Price and the Buy button (payment provider, download after payment) — currently a disabled placeholder.
- Contact, Terms, Privacy links (see supercommon.systems for the pattern).
- The source repo stays private; do not link it from the page.

## Notes

- The panel is interactive (`panel.js`): knobs, switches, pads, keys, sequencer and pitch bend. Nothing animates on its own.
- Sound is the real DIALOGUE engine: `tools/wasm/engine_api.cpp` wraps `Native/Core/Engine.hpp` and `tools/wasm/build.sh <path to DIALOGUE repo>` compiles it with Emscripten to `assets/engine/dialogue.wasm` (about 70 KB, committed). `assets/engine/worklet.js` runs it in an AudioWorklet. `assets/presets.json` holds the 26 factory presets (parameters only), taken from `Factory.dialoguebank`.
- Panel values map to engine parameters in `ENGINE` and `TOGGLES` in `panel.js`. Voice modes, arp, delay, Hold (sustain pedal CC 64) and pitch bend are handled by the engine. The 16-step sequencer and REC/TIE live in `panel.js` (the engine has no sequencer).
- Rebuild after the engine changes. Emscripten from Homebrew needs a config file pointing `LLVM_ROOT` and `BINARYEN_ROOT` at its `libexec`, passed with `EM_CONFIG`.
- The LCD uses a monospace font on purpose: it reproduces the product's own display.
- Knob tapers use the app's own law, `value = low + (high - low) * position^(1/skew)` (see `PanelDial.swift`). Double-click restores the loaded preset value.
- Cache busting: bump `?v=` in `index.html` (styles, panel) and `manual.html` (styles), and in `panel.js` (worklet, wasm), whenever those files change.
- `manual.html` is a separate page built from `assets/DIALOGUE-User-Manual-EN.pdf`. Regenerate it by hand when the manual changes.
- Background `assets/metal.jpg` was generated in Weave (brushed aluminium, no product shown).

- Favicon and share image: `favicon.svg` is the app mark from the logo; `assets/og.jpg` (1200x630) is rendered from `tools/og.html` with headless Chrome. The `og:` URLs in `index.html` and `manual.html` are absolute and name the current domain; change them if the domain moves.
