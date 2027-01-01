# SHARED_STATE — mathlow

Last updated: 2027-01-01 (repo gap closed).

## What is live
- Site: **https://mathlow.pages.dev** (Cloudflare Pages project `mathlow`, id `7e8d1af6-a729-44c5-86fc-9eabfbfba454`, account `0ffd02ee02c783d91df54ea6b703b74c`).
  - Production deployment: `f00ddb12-6fad-4dc0-8370-1dcb796c4248`.
  - Project is **Direct Upload only** (Git-linked builds are blocked with `8000069`). Deploy = upload assets + create deployment.
- API: **https://mathlow-api.smokemixlab.workers.dev** (Worker `mathlow-api`, D1 binding `DB` → `mathlow-db`, id `a4dff364-73a2-48ab-8ede-cae4a4764361`).
  - Endpoints: `GET /api/health`, `POST /api/formula/generate`, `POST /api/formula/save`, `GET /api/formula/list`, `GET /api/search`, `POST /api/presets`, `GET /api/presets?id=`, `GET /api/stats`.
  - Tables: `formulas`, `presets`, `usage`.
  - `js/api.js` sets `DEFAULT_API` to the Worker; override with `window.MATHLOW_API`.

## Repo source layout (GitHub `smxkeplugg-oss/mathlow`, main)
Every file the live site serves is now on main, byte-for-byte equal to the live copy:
- `index.html` — page markup (search, formula maker, tone controls, step edit, chain, keys/MIDI, recorder).
- `css/styles.css` — full stylesheet (in one file, 30,403 bytes).
- `css/fonts.css` — font face rules.
- `js/app.js` — the file the live site serves at `/js/app.js`. It is the **deployed loader** (2,009 bytes).
- `js/app1.b64`, `js/app2.b64` — the gzip of the minified app bundle, base64-encoded and split into two 9,389-byte parts (total 18,778 bytes). The loader fetches both, inflates them and imports the module.
- `js/dsp.js` — offline DSP: safety analysis, WAV export. Pure module.
- `js/worklet.js` — audio worklet: per-sample synthesis, sequencer clock, tone controls, safety chain.
- `js/library.js` — 30 built-in equations + pure formula engine (sound groups, prompt parsing, dedupe, compiler).
- `js/tex.js` — math typesetting.
- `js/api.js` — backend client.
- `workers/worker-body.js` — backend Worker logic (formula generate + dedupe, presets, search, stats).
- `workers/entry-pages.js`, `workers/entry.js`, `scripts/*`, `deploy/app-loader.js`, `deploy/app1.b64`, `deploy/app2.b64` — build/deploy helpers.
- `README.md`, `LICENSE`, `VSTPORT.md`, `SHARED_STATE.md`, `package.json`, `.gitignore`.

Notes on the loader layout:
- `js/app.js` on main is the loader, not the readable app source. The readable app source is the minified bundle carried by `js/app1.b64` + `js/app2.b64` (base64 → gunzip → concatenate, about 41 KB). It is not stored as a plain file because the GitHub commit tool truncates calls over about 32 KB.
- The loader rewrites module specifiers to absolute URLs and imports the module as a blob, because a blob module has no base URL.
- `_worker.js` is generated and gitignored; the live Direct Upload project does not run it.
- Fonts (`assets/fonts/*.woff2`) are not in git; run `node scripts/fetch-fonts.mjs` before a fresh build.

## Live asset md5s (deployment f00ddb12, all match main)
index.html `ca77af2b33c538284a0a9f3a6a34eeff`, css/styles.css `f6274a45bb6f8478d201172635b44ab4`, css/fonts.css `7c1f6a5cde08dbf6e38bf5e00609ae97`, js/app.js `9162668ccff2b69259a2f8bb37c0f5b8`, js/app1.b64 `def2b6d4788a2f62f318112c4822e462`, js/app2.b64 `d5949f68c6b180b3fb83c44cfb84c71d`, js/library.js `55532b06a2ea6e2ad17a01c891923546`, js/dsp.js `2a7818c3cf570a447da6398ed420b748`, js/worklet.js `890f4047af3b90d38ac025f845f77506`, js/tex.js `a795ec80582b0828cd25e5420de5ce0c`, js/api.js `c85c4dfea90e5b5ee2c7dddf7781f580`, fonts: JetBrainsMono `b636a65da4f00129f08c7df6e5dd75ac`, STIXItalic `e5af0d113a98382ee0ea7de682574780`, STIXNormal `50787b9fd0c073f326b9d2ca63ef4d4e`, SpaceGrotesk `87c506d88b9f587f0e2292bc271f5083`.

## Last verified
- URL: https://mathlow.pages.dev — HTTP 200 on `/`, `/css/styles.css`, `/js/app.js`, `/js/app1.b64`, `/js/app2.b64`, `/js/library.js`, `/js/dsp.js`, `/js/worklet.js`, `/js/tex.js`, `/js/api.js`; API `/api/health` 200.
- Repo gap close: on 2027-01-01 the six files above were added to main and each was read back and compared with the live file. All matched by byte size and md5. See `git log -1` for the newest `main` commit (the state file commit).
- Earlier verified snapshot commit: `f9c1872c50fdb1ed2cca370fc8e8b39e355ca481`.

## Open bugs / known gaps
1. `js/app.min.js` (the readable minified bundle, about 41.6 KB) is not on main because one commit call over about 32 KB truncates. Recover it from `js/app1.b64` + `js/app2.b64`, or push it with a normal git client.
2. Pages project cannot be Git-linked (Direct Upload). Deploys are manual.
3. No Cloudflare or GitHub tokens in the chat terminal, so `wrangler deploy` / `git push` cannot run there.
4. `workers/worker-body.js` carries a compact second copy of the generator for the server path (the browser uses `js/library.js`); keep the two in sync.
5. Live `/js/app.js` is a loader plus base64 chunks rather than a plain readable file. The loader comment mentions `scripts/build-app.mjs`, which is not in the repo yet.
6. `js/library.js` on main differs from the live file only by one duplicated word in a descriptor list (no behaviour change).
7. `_worker.js` is generated and gitignored; not active on the live Direct Upload project.
8. Fonts are fetched, not versioned.

## NEXT UP
1. Push a readable `js/app.min.js` (or a plain readable `js/app.src.js`) with a normal git client, add `scripts/build-app.mjs`, then drop the base64 loader workaround.
2. With a Cloudflare API token: `node scripts/build-worker.mjs && npx wrangler deploy` for the Worker and `npx wrangler pages deploy . --project-name mathlow` for Pages so the API is same-origin.
3. Port the engine to VST3 per `VSTPORT.md` (pure `js/library.js` + `js/dsp.js`).
4. Add CI check (`node scripts/check.mjs`) on push.

## Ownership
Mathlow — Concept by Frank (Houck V. Franklin). Built for Smoke Mix Lab. Code and docs: see `LICENSE` and `README.md`.
