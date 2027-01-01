# Mathlow

Live app: **https://mathlow.pages.dev**

Mathlow turns math equations into sound. Each sound is a formula that an audio worklet computes
sample by sample. You can browse 30 built-in equations, make new formulas from a prompt
(for example "deep long 808"), tweak the tone, play a 16-step sequencer, record, and export WAV
or a preset pack.

Concept by **Frank (Houck V. Franklin)**.

## Ownership and licence

- **Concept and direction:** Frank (Houck V. Franklin).
- **Code, app and repository:** Smoke Mix Lab / `smxkeplugg-oss`, held by the GitHub account owner.
- The repository is made to transfer to Frank. On transfer, Frank owns the app, the code and the
  live Cloudflare Pages project.
- Licence: **MIT** (see [LICENSE](LICENSE)). Bundled fonts are under the SIL Open Font License 1.1.
- Credit line "Concept by Frank (Houck V. Franklin)" stays in the app header, the footer and the docs.

## What is in the repo

| Path | What it does |
| --- | --- |
| `index.html` | App shell. All UI sections. |
| `css/styles.css`, `css/fonts.css` | Styles, phone-first layout, font faces. |
| `assets/fonts/*.woff2` | Bundled fonts (not in git; run `node scripts/fetch-fonts.mjs`). |
| `js/library.js` | **Pure module** (no DOM, no Web Audio, no network). The 30 built-in equations, the sound groups, the prompt parser, the auto formula maker, the signature/dedupe helpers and the formula compiler. |
| `js/dsp.js` | **Pure module.** Equation compiler, safety analysis (8 kHz clamp, octave shift), tone defaults and the offline WAV renderer. Mirrors the worklet. |
| `js/worklet.js` | Audio worklet: voices, ADSR, filter, drive, glide, pan, delay, reverb, sequencer clock and the safety chain (20 Hz high-pass, 8 kHz low-pass clamp, soft limiter at -6 dBFS). |
| `js/tex.js` | Small TeX subset to HTML renderer for the on-screen math. |
| `js/api.js` | API client for the Cloudflare Worker `mathlow-api`. Falls back to offline mode when the API is not there. |
| `js/app.js` | UI logic: library, search, formula maker, tone controls, sequencer, step edit, chain, tap tempo, keys/MIDI, recorder, save/share/export. |
| `workers/worker-body.js` | Backend API worker: formula generation + dedupe (D1), formula save, library list, search, preset save/load, usage counts. |
| `workers/entry.js`, `workers/entry-pages.js` | Entry points for the standalone Worker and for the Pages Advanced Mode worker (`_worker.js`). |
| `workers/dist/mathlow-api.js` | Built standalone Worker (generated). |
| `_worker.js` | Built Pages Advanced Mode worker (generated). Serves `/api/*` and passes everything else to static assets. |
| `deploy/app-loader.js` | The loader that is live at `/js/app.js` (see Deploy). |
| `scripts/build-worker.mjs` | Copies `workers/worker-body.js` into `_worker.js` and `workers/dist/mathlow-api.js`. |
| `scripts/check.mjs` | Quick local checks (formula engine, 30 equations, WAV render). |
| `scripts/fetch-fonts.mjs` | Downloads the four bundled fonts from the live site. |
| `scripts/deploy-pages.mjs` | One-command Pages deploy with wrangler (needs `CLOUDFLARE_API_TOKEN`). |
| `SHARED_STATE.md` | Current state: what is live, commit SHA, open bugs, NEXT UP. Read this first. |
| `VSTPORT.md` | Plan to port the engine to a VST3 plugin. |

## Pure core (for the VST port)

`js/library.js` and `js/dsp.js` contain no DOM and no Web Audio calls. The same formula engine runs in
the browser, in the Worker (`workers/worker-body.js` carries a compact server-side copy) and can be
ported to C++ for a VST3 instrument. See [VSTPORT.md](VSTPORT.md).

## Sound groups and the auto formula maker

Groups: 808, kick, snare, hat, clap, perc, tom, rim, cymbal, bass, pluck, synth, lead, pad, keys, fx.
Any other instrument or drum word typed in the prompt (guitar, cowbell, flute, reese, riser, ...) maps
to the nearest group. The prompt parser reads detail words (deep, long, bright, short, tight, punchy,
dark, hard, wet, wide, detuned, noisy, ...) and an optional `NNN hz` pitch.

Every generated formula gets a signature (FNV-1a hash of the code without spaces, plus its length).
The registry is kept in the app (`localStorage`, key `mathlow.registry.v1`) and on the backend
(`formulas.signature`, UNIQUE in D1). A new formula is checked against both, so the same prompt gives
a fresh formula each time. Press **Save formula** or **Reuse saved** to keep one.

## Backend API (same Cloudflare account, D1)

Live API base: **https://mathlow-api.smokemixlab.workers.dev** (Cloudflare Worker script `mathlow-api`,
same account). It runs `workers/worker-body.js` with D1 binding `DB` -> `mathlow-db`
(`a4dff364-73a2-48ab-8ede-cae4a4764361`). `js/api.js` points at it by default; set
`window.MATHLOW_API = ''` before `js/app.js` loads to use same-origin `/api` instead (a wrangler
deploy that ships `_worker.js` as Pages Functions exposes the same routes on the Pages origin).
The frontend works offline: if a call fails, search and the formula maker run in the browser.

- `GET /api/health` - status, built-in equation count, sound groups.
- `POST /api/formula/generate` - `{group, prompt, exclude[]}`. Makes a unique formula, stores it, counts usage.
- `POST /api/formula/save` - save a formula (dedupe by signature).
- `GET /api/formula/list?group=&q=&limit=` - library by sound group, with search.
- `GET /api/search?q=` - search formulas, presets, groups.
- `POST /api/presets` - `{name, data, id?}`. Save a pattern. Returns `{id, url}`.
- `GET /api/presets?id=` - load a pattern (counts loads).
- `GET /api/stats` - usage counts by group and totals.

Tables: `formulas`, `presets`, `usage`. Schema already applied in the D1 database `mathlow-db`.

## Deploy

- Hosting: Cloudflare Pages project `mathlow` (account `0ffd02ee02c783d91df54ea6b703b74c`).
- Source: GitHub `smxkeplugg-oss/mathlow`, branch `main`.
- Normal path: `npm install`, `node scripts/fetch-fonts.mjs`, then `node scripts/deploy-pages.mjs`
  with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set. That uploads the repo root with
  `_worker.js` as Pages Functions (same-origin `/api`), fonts included.
- Pages project D1 binding: `DB` -> `mathlow-db` (`a4dff364-73a2-48ab-8ede-cae4a4764361`).
- Standalone Worker `mathlow-api`: deployed from `workers/worker-body.js`, D1 binding `DB`,
  workers.dev route enabled on the account subdomain `smokemixlab`.
- `_worker.js` in the repo root is only used by a wrangler Pages deploy (Pages Functions). The
  chat Direct Upload path cannot attach Functions, so the live API runs as the standalone Worker.
- Deployed `js/app.js` note: the live `/js/app.js` is `deploy/app-loader.js`, which fetches
  `/js/app1.b64` + `/js/app2.b64`, inflates the gzipped minified bundle of the real `js/app.js` and
  imports it. A normal `wrangler pages deploy` does not need the loader: it serves `js/app.js`
  directly. The loader exists only because the chat upload tool cannot post a 62 KB file in one call.

## Local checks

```bash
npm install                 # esbuild only (worker build)
node scripts/build-worker.mjs
node scripts/check.mjs
node scripts/fetch-fonts.mjs # optional: fonts for local preview
python3 -m http.server 3000 # then open http://localhost:3000
```
