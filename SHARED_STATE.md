# SHARED_STATE — mathlow

Last updated: 2027-01-01 (end of takeover turn).

## What is live
- Site: **https://mathlow.pages.dev** (Cloudflare Pages project `mathlow`, id `7e8d1af6-a729-44c5-86fc-9eabfbfba454`, account `0ffd02ee02c783d91df54ea6b703b74c`).
  - Production deployment: `f00ddb12-6fad-4dc0-8370-1dcb796c4248`.
  - Project is **Direct Upload only** (Git-linked builds are blocked with `8000069`). Deploy = upload assets + create deployment.
- API: **https://mathlow-api.smokemixlab.workers.dev** (Worker `mathlow-api`, D1 binding `DB` → `mathlow-db`, id `a4dff364-73a2-48ab-8ede-cae4a4764361`).
  - Endpoints: `GET /api/health`, `POST /api/formula/generate`, `POST /api/formula/save`, `GET /api/formula/list`, `GET /api/search`, `POST /api/presets`, `GET /api/presets?id=`, `GET /api/stats`.
  - Tables: `formulas`, `presets`, `usage`.
  - `js/api.js` sets `DEFAULT_API` to the Worker; override with `window.MATHLOW_API`.
- Live asset notes:
  - `/js/app.js` is the small loader `deploy/app-loader.js` (md5 `9162668ccff2b69259a2f8bb37c0f5b8`). It fetches `/js/app1.b64` + `/js/app2.b64`, inflates gzip of the esbuild-minified source `js/app.js`, rewrites imports to absolute URLs and imports the blob module. Reason: the deploy upload tool truncated payloads over ~32 KB.
  - `_worker.js` is NOT used by the live Pages deployment (`uses_functions:false` for a Direct Upload manifest); the backend runs as the standalone Worker above.
  - Fonts: `assets/fonts/*.woff2` are not in git; run `node scripts/fetch-fonts.mjs` before a fresh build.
- Live asset md5s (deployment f00ddb12): index.html `ca77af2b33c538284a0a9f3a6a34eeff`, css/styles.css `f6274a45bb6f8478d201172635b44ab4`, js/library.js `55532b06a2ea6e2ad17a01c891923546`, js/dsp.js `2a7818c3cf570a447da6398ed420b748`, js/worklet.js `910f788c02e02cc6fea740f09342eda7`, js/tex.js `a795ec80582b0828cd25e5420de5ce0c`, js/api.js `c85c4dfea90e5b5ee2c7dddf7781f580`, app1.b64 `def2b6d4788a2f62f318112c4822e462`, app2.b64 `d5949f68c6b180b3fb83c44cfb84c71d`.

## Last verified
- URL: https://mathlow.pages.dev — HTTP 200 on `/`, `/css/styles.css`, `/js/app.js`, `/js/app1.b64`, `/js/app2.b64`, `/js/library.js`, `/js/dsp.js`, `/js/worklet.js`, `/js/tex.js`, `/js/api.js`; API `/api/health` 200.
- GitHub `main` snapshot commit before this state file: `f9c1872c50fdb1ed2cca370fc8e8b39e355ca481` (js/library.js). The SHARED_STATE commit is the newest `main` commit; see `git log -1`.

## Repo state on GitHub `smxkeplugg-oss/mathlow` (main)
Present: `index.html`, `js/library.js`, `js/api.js`, `js/tex.js`, `css/fonts.css`, `workers/worker-body.js`, `deploy/app-loader.js`, `scripts/*`, `README.md`, `LICENSE`, `VSTPORT.md`, `package.json`, `.gitignore`, `SHARED_STATE.md`.
**Not yet committed (only in the takeover chat workspace / live site):** `js/app.js`, `css/styles.css`, `js/dsp.js`, `js/worklet.js`, `deploy/app1.b64`, `deploy/app2.b64`, `workers/entry-pages.js`, `workers/entry.js`, `scripts/deploy-pages.mjs`. They could not be pushed in this turn because the GitHub commit tool truncates calls over ~32 KB.
To restore cold:
- `js/dsp.js`, `js/worklet.js`, `js/tex.js`, `css/styles.css`, `css/fonts.css`: `curl -o <path> https://mathlow.pages.dev/<path>` (live copies differ from source only by trailing whitespace/comments in a few files).
- `js/app.js`: the readable source is the esbuild-minified bundle carried by `/js/app1.b64` + `/js/app2.b64` (base64 → gunzip → concatenate); format with prettier/esbuild to edit.

## Open bugs / known gaps
1. Repo source incomplete (see list above): `js/app.js`, `js/dsp.js`, `js/worklet.js`, `css/styles.css` missing from GitHub main.
2. Pages project cannot be Git-linked (Direct Upload). Deploys are manual.
3. No Cloudflare or GitHub tokens in the chat terminal, so `wrangler deploy` / `git push` cannot run there.
4. `workers/worker-body.js` carries a compact second copy of the generator for the server path (the browser uses `js/library.js`); keep the two in sync.
5. Live `/js/app.js` is a loader + base64 chunks rather than the plain readable file.
6. `_worker.js` (same-origin Functions build) is generated and gitignored; not active on the live Direct Upload project.
7. Fonts are fetched, not versioned.

## NEXT UP
1. Push the missing source files (`js/app.js`, `js/dsp.js`, `js/worklet.js`, `css/styles.css`) with a normal git client; then remove the loader workaround.
2. With a Cloudflare API token: `node scripts/build-worker.mjs && npx wrangler deploy` for the Worker and `npx wrangler pages deploy . --project-name mathlow` for Pages so the API is same-origin.
3. Port the engine to VST3 per `VSTPORT.md` (pure `js/library.js` + `js/dsp.js`, no DOM/Web Audio).
4. Add CI check (`node scripts/check.mjs`) on push.

## Ownership
Mathlow — Concept by Frank (Houck V. Franklin). Built for Smoke Mix Lab. Code and docs: see `LICENSE` and `README.md`.
