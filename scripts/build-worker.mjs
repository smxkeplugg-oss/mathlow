// Build the deployable workers from workers/worker-body.js:
//   _worker.js                    -> Cloudflare Pages Advanced Mode worker (API + static assets)
//   workers/dist/mathlow-api.js   -> standalone Worker copy
// Usage: node scripts/build-worker.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'workers/worker-body.js'), 'utf8');
const banner = '// GENERATED from workers/worker-body.js by scripts/build-worker.mjs. Do not edit.\n';
mkdirSync(join(root, 'workers/dist'), { recursive: true });
writeFileSync(join(root, '_worker.js'), banner + src);
writeFileSync(join(root, 'workers/dist/mathlow-api.js'), banner + src);
console.log('wrote _worker.js and workers/dist/mathlow-api.js', src.length, 'bytes');
