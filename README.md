# DIALOGUE web

Landing page for DIALOGUE (a paid, closed-source synthesizer). Static HTML, CSS and one small script. No build step.

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

- `demo.js` is a port of `voiceDepthReadout` from the app. Keep the wording in sync.
- `assets/logo.svg` and the panel images are exported from the app itself, not redrawn.
- Font: Archivo (variable, self-hosted).

## TODO before launch

- Price and the Buy button (payment provider, download after payment) — currently a disabled placeholder.
- Contact, Terms, Privacy links (see supercommon.systems for the pattern).
- The source repo stays private; do not link it from the page.

## Notes

- The panel is interactive (`panel.js`): knobs, switches, pads, keys and a small WebAudio model. It is not the plug-in engine. Delay, Arp and Sidechain modes only light up.
- The LCD uses a monospace font on purpose: it reproduces the product's own display.
- Knob scaling follows the manual (e.g. cutoff 20 Hz to 20 kHz, double-click sets zero clamped to the minimum).
- `manual.html` is a separate page built from `assets/DIALOGUE-User-Manual-EN.pdf`. Regenerate it by hand when the manual changes.
- Background `assets/metal.jpg` was generated in Weave (brushed aluminium, no product shown).
