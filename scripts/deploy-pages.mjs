// Deploy the repo root to the Cloudflare Pages project "mathlow" (direct upload).
// Needs: npx wrangler, Cloudflare API token with Pages:Edit (env CLOUDFLARE_API_TOKEN) and
// CLOUDFLARE_ACCOUNT_ID=0ffd02ee02c783d91df54ea6b703b74c.
// Usage:
//   node scripts/build-worker.mjs && node scripts/fetch-fonts.mjs && node scripts/deploy-pages.mjs
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(join(root, '_worker.js'))) { console.error('Run node scripts/build-worker.mjs first.'); process.exit(1); }
if (!existsSync(join(root, 'assets/fonts/SpaceGrotesk-normal-400-3.woff2'))) {
  console.error('Run node scripts/fetch-fonts.mjs first (fonts are not in git).'); process.exit(1);
}
const args = ['wrangler', 'pages', 'deploy', root, '--project-name', 'mathlow', '--branch', 'main', '--commit-dirty=true'];
if (process.argv.includes('--preview')) args[args.length - 1] = '--commit-dirty=true';
console.log('+ npx ' + args.join(' '));
const res = spawnSync('npx', args, { stdio: 'inherit', cwd: root });
process.exit(res.status || 0);
