// Download the bundled fonts (SIL OFL) into assets/fonts/.
// The .woff2 files are not in git (binary files). Run this after a clone: node scripts/fetch-fonts.mjs
// Source of truth: the live site https://mathlow.pages.dev/assets/fonts/
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.MATHLOW_FONT_BASE || 'https://mathlow.pages.dev';

export const FONTS = [
  'JetBrainsMono-normal-400-0.woff2',
  'STIXTwoText-italic-400-1.woff2',
  'STIXTwoText-normal-400-2.woff2',
  'SpaceGrotesk-normal-400-3.woff2',
];

const dir = join(root, 'assets/fonts');
mkdirSync(dir, { recursive: true });
for (const name of FONTS) {
  const res = await fetch(`${BASE}/assets/fonts/${name}`);
  if (!res.ok) { console.error('FAIL', name, res.status); process.exitCode = 1; continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(dir, name), buf);
  console.log('ok', name, buf.length, 'bytes');
}
