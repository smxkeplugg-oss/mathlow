# Mathlow VST3 port plan

Goal: a VST3 instrument (Windows, macOS) that loads Mathlow preset packs (`.presetpack.json`)
and plays the same math formulas with the same safety chain.

## Why the port is small

The formula engine and tone library are in one pure module, `js/library.js`. It has no DOM and no
Web Audio calls. `js/dsp.js` is also pure and holds the offline renderer, which mirrors the worklet.
The VST needs three pieces: a formula compiler, a voice renderer and the safety chain.

## Steps

1. **Freeze the data format.** Keep `presetpack.json` (format `mathlow-preset-pack`, version 1) as the
   import format. Fields per voice: `code`, `baseHz`, `playHz`, `steps`, `velocity`, `pitchSemitones`,
   `accent`, `tone` (attack, decay, sustain, release, pitch, glide, cutoff, resonance, drive, delay,
   reverb, length, pan, width, velocity), `spec`.
2. **Formula compiler in C++.** The formula `code` uses a small set of functions: `sin cos tan asin
   acos atan tanh exp ln abs sign floor ceil round sqrt pow max min PI TAU`. Write a small parser
   (Pratt or recursive descent) to a bytecode or an AST, then a fast evaluator. No `eval` in the
   plugin. Unit-test every built-in equation (`LIBRARY`) and generated formulas against the JS
   results at fixed `t` and `f` values.
3. **Voice renderer.** Port the worklet voice loop in `js/worklet.js`: phase-less per-sample formula
   call, tanh drive, state-variable low-pass, ADSR, glide, pan/width, velocity and accent. Use
   `double` inside, `float` at the output. Render 16-step patterns from the host tempo and swing.
4. **Effects.** Stereo ping-pong delay (3/16 note feedback 0.35) and the Schroeder reverb sends.
   Keep them simple and deterministic, same as the worklet.
5. **Safety chain.** Same order as the web app: 20 Hz high-pass (biquad), 8 kHz linear-phase FIR
   (201 taps, Blackman window, cutoff 7650 Hz), soft limiter at -6 dBFS (knee 0.7 x ceiling), then
   the host gain. Expose a switch to bypass the clamp for advanced users, off by default.
6. **Generator.** Port `generateFormula` (rng, profiles, spec -> equation) or call the Mathlow API
   from the plugin UI when online. Offline: use the ported generator and keep a local registry of
   signatures, with the same hash (FNV-1a of the code without spaces, plus length).
7. **UI (JUCE or iPlug2).** 16-step grid with per-step velocity, pitch and accent; sound group +
   prompt box with Make button; tone controls; waveform selector for made formulas; preset browser;
   import of `.presetpack.json`; export of `.wav` with the same offline renderer.
8. **Testing.** Compare plugin output to `renderPatternWav` for a set of patterns (null test,
   tolerance -60 dB). Check every formula for NaN and for the -6 dBFS ceiling.

## Order of work

1. C++ compiler + tests (formula parity).
2. Voice + ADSR + filter + drive + safety chain (offline parity against `js/dsp.js`).
3. Sequencer, swing, accents, per-step pitch/velocity.
4. Effects (delay, reverb, stereo).
5. Preset pack import/export.
6. Plugin UI and packaging (VST3 + standalone).
