// Mathlow backend worker. Serves /api/* for the Pages project "mathlow" through _worker.js
// (same origin), or runs as a standalone Worker. Storage: D1 binding "DB".
// The worker has a compact server-side formula generator. The full engine and the 30-equation
// tone library live in js/library.js (one pure module) and run in the browser.

const H = {
  'content-type': 'application/json; charset=utf-8',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type',
  'cache-control': 'no-store',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: H });
const clean = (s, n) => String(s == null ? '' : s).slice(0, n || 200);
const now = () => Date.now();
const r3 = (v) => Math.round(v * 1000) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function shortId(prefix) {
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  let s = '';
  for (const x of b) s += x.toString(36).padStart(2, '0');
  return (prefix || '') + s.slice(0, 9);
}

export function hashString(s) {
  let h = 2166136261 >>> 0;
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export function signatureOf(code) {
  const c = String(code || '').replace(/\s+/g, '');
  return hashString(c) + '-' + c.length;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROUPS = {
  '808': { hz: [35, 62], kind: 'drop', dec: [2.2, 5.5], drop: [0.15, 0.9], k: [22, 48], noun: '808' },
  kick: { hz: [42, 68], kind: 'drop', dec: [14, 32], drop: [0.6, 2.2], k: [40, 95], noun: 'Kick' },
  tom: { hz: [85, 190], kind: 'drop', dec: [7, 16], drop: [0.25, 0.9], k: [22, 55], noun: 'Tom' },
  snare: { hz: [150, 250], kind: 'noiseBody', dec: [18, 42], metal: [1.2, 2.6], noun: 'Snare' },
  hat: { hz: [320, 760], kind: 'noise', dec: [34, 90], metal: [4.5, 9], noun: 'Hat' },
  cymbal: { hz: [250, 520], kind: 'noise', dec: [4.5, 12], metal: [5, 9.5], noun: 'Cymbal' },
  clap: { hz: [700, 1500], kind: 'clap', dec: [24, 46], metal: [2.5, 5.5], noun: 'Clap' },
  perc: { hz: [180, 640], kind: 'noiseBody', dec: [12, 34], metal: [1.6, 3.4], noun: 'Perc' },
  rim: { hz: [380, 900], kind: 'ping', dec: [45, 95], metal: [1.8, 3.2], noun: 'Rim' },
  bass: { hz: [41, 98], kind: 'stack', noun: 'Bass' },
  pluck: { hz: [200, 660], kind: 'pluck', dec: [6, 18], noun: 'Pluck' },
  synth: { hz: [110, 440], kind: 'stack', noun: 'Synth' },
  lead: { hz: [260, 880], kind: 'stack', noun: 'Lead' },
  pad: { hz: [110, 330], kind: 'stack', noun: 'Pad' },
  keys: { hz: [130, 520], kind: 'stack', noun: 'Keys' },
  fx: { hz: [60, 1100], kind: 'sweep', dec: [1.5, 6], noun: 'FX' },
};
const ALIAS = { bell: 'perc', cowbell: 'perc', guitar: 'pluck', piano: 'keys', organ: 'keys', strings: 'pad', sub: 'bass', reese: 'bass', trap: '808', phonk: '808', crash: 'cymbal', shaker: 'hat', riser: 'fx', sweep: 'fx', brass: 'lead', flute: 'lead', pluck: 'pluck' };

function pickGroup(text) {
  const t = String(text || '').toLowerCase();
  for (const w of t.split(/[^a-z0-9]+/)) {
    if (GROUPS[w]) return w;
    if (ALIAS[w]) return ALIAS[w];
  }
  for (const w of Object.keys(ALIAS)) if (t.includes(w)) return ALIAS[w];
  return 'synth';
}

function waveCode(wave, cyc) {
  const c = `(${cyc})`;
  if (wave === 'saw') return `2*(${c} - floor(${c} + 0.5))`;
  if (wave === 'square') return `tanh(3*sin(TAU*${c}))`;
  if (wave === 'tri') return `(2/PI)*asin(sin(TAU*${c}))`;
  return `sin(TAU*${c})`;
}
const waveTex = (wave, arg) => wave === 'saw' ? `\\operatorname{saw}(2\\pi ${arg})` : wave === 'square' ? `\\tanh(3\\sin(2\\pi ${arg}))` : wave === 'tri' ? `\\tfrac{2}{\\pi}\\arcsin(\\sin(2\\pi ${arg}))` : `\\sin(2\\pi ${arg})`;

const ADJ = { low: ['Deep', 'Subby', 'Heavy'], high: ['Airy', 'High', 'Bright'], long: ['Long', 'Sustained'], short: ['Short', 'Tight', 'Snappy'], bright: ['Crisp', 'Glassy', 'Sharp'], dark: ['Dark', 'Mellow', 'Warm'], hard: ['Hard', 'Gritty', 'Raw'], punch: ['Punchy', 'Snappy'], wet: ['Wet', 'Spacious'], wide: ['Wide', 'Lush'], noisy: ['Noisy', 'Dusty'], soft: ['Soft', 'Smooth'] };

export function makeFormula(group, prompt, seed) {
  const p = String(prompt || '').toLowerCase();
  let gid = GROUPS[group] ? group : pickGroup(prompt || group);
  const g = GROUPS[gid];
  const r = rng(seed);
  const tags = new Set();
  const rules = [[/deep|low|sub|heavy|fat|big|boomy/, 'low'], [/high|thin|airy|piercing/, 'high'], [/long|sustained|slow|tail|ring/, 'long'], [/short|tight|quick|snappy|snap|chop|stab/, 'short'], [/bright|crisp|sharp|shiny|metallic|glassy|acid|cutting/, 'bright'], [/dark|mellow|dull|muffled|warm|round|soft/, 'dark'], [/hard|gritty|distorted|crushed|dirty|aggressive|raw|broken|screaming|nasty/, 'hard'], [/punchy|knock|thump|click|attack/, 'punch'], [/noisy|noise|air|breath|hiss|dust|gravel|sizzle/, 'noisy'], [/wet|spacious|reverb|hall|dub/, 'wet'], [/wide|stereo|spread|lush/, 'wide'], [/soft|smooth|gentle|clean|pure/, 'soft']];
  for (const [re, tag] of rules) if (re.test(p)) tags.add(tag);
  const hzM = /(\d+(?:\.\d+)?)\s*hz/.exec(p);

  let hz = g.hz[0] + r() * (g.hz[1] - g.hz[0]);
  if (tags.has('low')) hz *= 0.72;
  if (tags.has('high')) hz *= 1.45;
  if (hzM) hz = Number(hzM[1]);
  hz = clamp(r3(hz), 25, 2000);

  const drums = ['808', 'kick', 'tom', 'snare', 'hat', 'clap', 'perc', 'rim', 'cymbal'].includes(gid);
  const bright = tags.has('bright') || tags.has('hard') ? 1 : (tags.has('dark') || tags.has('soft') ? 0.45 : 0.75);
  const wave = drums ? 'sine' : (tags.has('hard') || (bright > 0.7 && r() > 0.45)) ? (r() > 0.5 ? 'saw' : 'square') : ['sine', 'tri', 'saw'][Math.floor(r() * 3)];
  let kind = g.kind;
  if (tags.has('short') && kind === 'stack') kind = 'pluck';
  if (tags.has('short') && kind === 'ping') kind = 'ping';

  let k = g.dec ? g.dec[0] + r() * (g.dec[1] - g.dec[0]) : 0;
  if (tags.has('long')) k *= 0.45;
  if (tags.has('short')) k *= 1.9;

  const codeParts = [];
  const texParts = [];
  let phase = 'f*t', phaseTex = 'f t', mod = null, envK = 0, fold = 0, drive = 0;
  const extraCode = [];
  const extraTex = [];

  if (kind === 'drop') {
    const d = (g.drop[0] + r() * (g.drop[1] - g.drop[0])) * (tags.has('punch') ? 1.3 : 1);
    const kk = (g.k[0] + r() * (g.k[1] - g.k[0])) * (tags.has('short') ? 1.4 : 1);
    phase = `f*(t + ${r3(d)}*(1 - exp(-${r3(kk)}*t))/${r3(kk)})`;
    phaseTex = `f\\,(t + ${r3(d)}(1-e^{-${r3(kk)}t})/${r3(kk)})`;
    envK = k;
    const c = r3(0.08 + r() * 0.22);
    extraCode.push(`${r3((tags.has('punch') || gid === 'kick' ? 0.25 : 0.1) + r() * 0.2)}*sin(TAU*${r3(5 + r() * 8)}*f*t)*exp(-${r3(140 + r() * 160)}*t)`);
    extraTex.push('\\text{transient}');
    if (bright > 0.6) codeParts.push({ h: 2, a: c });
  } else if (kind === 'noise' || kind === 'clap') {
    const m = g.metal[0] + r() * (g.metal[1] - g.metal[0]);
    phase = `f*t*${r3(m)}`;
    phaseTex = `${r3(m)}\\,f t`;
    mod = { idx: r3(1.2 + bright * 1.6 + r() * 0.6), ratio: r3(1.3 + r() * 0.6) };
    envK = k;
    codeParts.push({ h: 1, a: 1 }, { h: r3(1.31 + r() * 0.2), a: r3(0.35 + r() * 0.3) });
    if (kind === 'clap') {
      const gap = r3(0.009 + r() * 0.008);
      codeParts.length = 1; envK = k * 0.8;
      extraCode.push(`(t>=${gap})*${r3(0.25 + r() * 0.2)}*sin(TAU*f*t)*exp(-${r3(k * 2.1)}*max(0,t-${gap}))`);
      extraCode.push(`(t>=${r3(gap * 2.2)})*${r3(0.3 + r() * 0.25)}*sin(TAU*${r3(1.2 + r() * 0.4)}*f*t)*exp(-${r3(k * 1.6)}*max(0,t-${r3(gap * 2.2)}))`);
      extraTex.push('\\text{bursts}');
    }
    if (tags.has('hard')) fold = r3(1.4 + r() * 1.6);
    extraCode.push(`${r3(0.06 + r() * 0.12)}*sin(TAU*${r3(3 + r() * 5)}*f*t)*exp(-${r3(120 + r() * 120)}*t)`);
    extraTex.push('\\text{transient}');
  } else if (kind === 'noiseBody') {
    phase = 'f*t';
    envK = k;
    const m = g.metal[0] + r() * (g.metal[1] - g.metal[0]);
    codeParts.push({ h: 1, a: r3(0.55 + r() * 0.35) }, { h: r3(1.52 + r() * 0.6), a: r3(0.2 + r() * 0.3) });
    const nm = r3(m);
    extraCode.push(`${r3(0.22 + r() * 0.3 + (tags.has('noisy') ? 0.2 : 0))}*sin(TAU*${nm}*f*t)*sin(TAU*${r3(nm * 1.731)}*f*t + 1.3*sin(TAU*${r3(nm * 2.417)}*f*t))*exp(-${r3(k * 1.4 + 10)}*t)`);
    extraCode.push(`${r3(0.08 + r() * 0.15)}*sin(TAU*${r3(4 + r() * 6)}*f*t)*exp(-${r3(130 + r() * 120)}*t)`);
    extraTex.push('\\text{noise}');
  } else if (kind === 'ping') {
    const kd = r3(60 + r() * 60);
    phase = `f*(t + ${r3(0.05 + r() * 0.15)}*(1 - exp(-${kd}*t))/${kd})`;
    envK = k;
    codeParts.push({ h: 1, a: 1 }, { h: r3(g.metal[0] + r() * (g.metal[1] - g.metal[0])), a: r3(0.25 + r() * 0.35) });
  } else if (kind === 'pluck') {
    phase = 'f*t';
    if (!k) k = 6 + r() * 12;
    envK = k;
    codeParts.push({ h: 1, a: 1 }, { h: 2, a: r3(0.15 + r() * 0.35 * bright) }, { h: r3(2 + r() * 1.6), a: r3(0.05 + r() * 0.28 * bright) });
  } else if (kind === 'sweep') {
    const up = r() > 0.35;
    const span = r3(2 + r() * 6);
    phase = up ? `f*t*(1 + ${span}*t)` : `f*t/(1 + ${span}*t)`;
    phaseTex = up ? `f\\,t(1 + ${span}t)` : `\\frac{f\\,t}{1 + ${span}t}`;
    mod = { idx: r3(0.5 + r() * 2), ratio: r3(1.5 + r() * 2) };
    envK = r3(0.4 + r() * 1.2);
    codeParts.push({ h: 1, a: 1 }, { h: r3(1.5 + r()), a: r3(0.2 + r() * 0.3) });
  } else {
    phase = 'f*t';
    if (!k) k = r() * 0.25;
    if (k > 0.04) envK = k;
    const count = 2 + Math.floor(2 + bright * 3 + r() * 2);
    codeParts.push({ h: 1, a: 1 });
    for (let i = 1; i < count; i++) {
      const a = r3((0.5 + r() * 0.5) * Math.pow(bright, i * 0.55) / Math.pow(i + 1, 0.8));
      if (a > 0.015) codeParts.push({ h: i + 1, a });
    }
    if (tags.has('hard') || r() > 0.72) mod = { idx: r3((0.4 + r() * 1.2) * (tags.has('hard') ? 2.2 : 1)), ratio: r3([1.5, 2, 2.76, 3, 0.5][Math.floor(r() * 5)]) };
    if (tags.has('hard')) fold = r3(1.6 + r() * 1.6);
    if (tags.has('hard') && r() > 0.5) drive = r3(1.2 + r() * 1.8);
    if (tags.has('wide') || tags.has('soft')) extraCode.push(`0.4*${waveCode(wave, 'f*t*1.006')}`);
  }

  let cyc = `(${phase})`;
  if (mod) cyc = `${cyc} + ${mod.idx}*sin(TAU*${mod.ratio}*${phase})/TAU`;
  let body = codeParts.map((c) => `${c.a === 1 ? '' : c.a + '*'}${waveCode(wave, `${cyc}*${c.h}`)}`).join(' + ');
  if (fold) body = `sin(${fold}*(${body}))`;
  if (drive) body = `tanh(${drive}*(${body}))`;
  if (envK) body = `(${body})*exp(-${r3(envK)}*t)`;
  for (const x of extraCode) body += ` + ${x}`;
  const code = body;

  let arg = phaseTex;
  if (mod) arg = `${phaseTex} + \\frac{${mod.idx}}{2\\pi}\\sin(2\\pi \\cdot ${mod.ratio}\\,${phaseTex})`;
  let texBody = codeParts.map((c, i) => `${i ? '+ ' : ''}${c.a === 1 ? '' : c.a + '\\,'}${waveTex(wave, c.h === 1 ? arg : `${c.h}\\,${arg}`)}`).join(' ');
  if (fold) texBody = `\\sin\\!\\left(${fold}\\,(${texBody})\\right)`;
  if (drive) texBody = `\\tanh\\!\\left(${drive}\\,(${texBody})\\right)`;
  let tex = `y = ${texBody}`;
  if (envK) tex += `\\,e^{-${r3(envK)}t}`;
  if (extraTex.length || (extraCode.length && !extraTex.length)) tex += ' + \\text{transient}';

  let adj = null;
  for (const t of ['punch', 'hard', 'bright', 'low', 'high', 'long', 'short', 'dark', 'soft', 'noisy', 'wet', 'wide']) {
    if (tags.has(t)) { const arr = ADJ[t]; adj = arr[Math.floor(r() * arr.length) % arr.length]; break; }
  }
  if (!adj) adj = ['Fresh', 'New', 'Clean', 'Bold', 'Loose'][Math.floor(r() * 5)];
  const sig = signatureOf(code);
  const tone = {
    attack: tags.has('punch') ? 0.001 : (gid === 'pad' ? 0.25 : 0.004), decay: 0, sustain: 1,
    release: tags.has('long') ? 0.22 : (tags.has('short') || drums ? 0.03 : 0.08),
    pitch: 0, glide: 0,
    cutoff: tags.has('dark') ? 2600 : (tags.has('bright') ? 18000 : 20000),
    resonance: tags.has('bright') || tags.has('hard') ? 2.2 : 0.7,
    drive: tags.has('hard') ? 0.35 : 0,
    delay: tags.has('wet') ? 0.22 : 0, reverb: tags.has('wet') ? 0.28 : 0,
    length: tags.has('long') ? 2.4 : (tags.has('short') || drums ? 0.75 : 1.4),
    pan: 0, width: tags.has('wide') ? 0.45 : 0, velocity: 0.85,
  };
  const id = `gen-${gid}-${sig.slice(0, 6)}`;
  return {
    id, group: gid, level: 'generated', name: `${adj} ${g.noun}`, code, tex, hz,
    desc: `Made on the server for “${prompt || gid}”. ${g.noun} family, ${kind} recipe.`,
    signature: sig, tone, tags: [...tags], prompt: clean(prompt, 120), harsh: !!(fold || drive),
    spec: { group: gid, wave, recipe: kind, phase, phaseTex, mod, partials: codeParts, env: envK ? { k: r3(envK) } : null, fold: fold || null, drive: drive || null, extras: [], hz, prompt: clean(prompt, 120), recipeName: kind },
  };
}

async function bump(env, group) {
  await env.DB.prepare('INSERT INTO usage (group_name, count, last_at) VALUES (?,1,?) ON CONFLICT(group_name) DO UPDATE SET count = count + 1, last_at = excluded.last_at').bind(group, now()).run();
}
function rowToFormula(row, extra) {
  let spec = null, tone = null;
  try { spec = row.spec ? JSON.parse(row.spec) : null; } catch (e) { spec = null; }
  try { tone = row.params ? JSON.parse(row.params) : null; } catch (e) { tone = null; }
  return Object.assign({
    id: row.id, group: row.group_name, name: row.name, prompt: row.prompt, code: row.code, tex: row.tex,
    hz: row.hz, spec, tone, signature: row.signature, source: row.source, uses: row.uses, level: 'generated',
    desc: row.prompt ? `Prompt: “${row.prompt}”.` : 'Saved in the Mathlow cloud library.',
  }, extra || {});
}
async function body(req) { try { return await req.json(); } catch (e) { return null; } }

async function generate(req, env) {
  const b = await body(req);
  if (!b) return json({ ok: false, error: 'Invalid JSON body.' }, 400);
  const group = clean(b.group || 'synth', 24);
  const prompt = clean(b.prompt || '', 120);
  const exclude = new Set((Array.isArray(b.exclude) ? b.exclude : []).map((x) => clean(x, 80)).filter(Boolean));
  for (let i = 0; i < 10; i++) {
    const f = makeFormula(group, prompt, now() + i * 104729 + Math.floor(Math.random() * 100000));
    if (exclude.has(f.signature)) continue;
    const dup = await env.DB.prepare('SELECT id FROM formulas WHERE signature = ?').bind(f.signature).first();
    if (dup) { exclude.add(f.signature); continue; }
    try {
      await env.DB.prepare('INSERT INTO formulas (id, signature, group_name, name, prompt, code, tex, spec, hz, params, source, uses, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?)')
        .bind(f.id, f.signature, f.group, f.name, prompt, f.code, f.tex, JSON.stringify(f.spec), f.hz, JSON.stringify(f.tone), 'generated', now()).run();
    } catch (e) { exclude.add(f.signature); continue; }
    await bump(env, f.group);
    return json({ ok: true, source: 'backend', formula: f });
  }
  return json({ ok: false, error: 'Could not make a unique formula. Try again.' }, 503);
}

async function saveFormula(req, env) {
  const b = await body(req);
  const f = b && b.formula;
  if (!f || !f.code) return json({ ok: false, error: 'Formula code is missing.' }, 400);
  const sig = signatureOf(f.code);
  const group = clean(f.group || 'synth', 24);
  const ex = await env.DB.prepare('SELECT id, signature, group_name, name, prompt, code, tex, spec, hz, params, source, uses FROM formulas WHERE signature = ?').bind(sig).first();
  if (ex) {
    await env.DB.prepare('UPDATE formulas SET uses = uses + 1 WHERE signature = ?').bind(sig).run();
    await bump(env, ex.group_name);
    return json({ ok: true, duplicate: true, formula: rowToFormula({ ...ex, uses: ex.uses + 1 }) });
  }
  const id = clean(f.id || ('sav-' + group + '-' + sig.slice(0, 6)), 80);
  await env.DB.prepare('INSERT INTO formulas (id, signature, group_name, name, prompt, code, tex, spec, hz, params, source, uses, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?)')
    .bind(id, sig, group, clean(f.name || 'Saved formula', 60), clean(f.prompt || '', 120), f.code, clean(f.tex || '', 2000),
      f.spec ? JSON.stringify(f.spec) : null, Number(f.hz) || 220, JSON.stringify(f.tone || {}), clean(f.source || 'saved', 16), now()).run();
  await bump(env, group);
  return json({ ok: true, duplicate: false, formula: rowToFormula({ id, signature: sig, group_name: group, name: f.name || 'Saved formula', prompt: f.prompt || '', code: f.code, tex: f.tex || '', spec: f.spec ? JSON.stringify(f.spec) : null, hz: Number(f.hz) || 220, params: JSON.stringify(f.tone || {}), source: f.source || 'saved', uses: 1 }) });
}

async function list(url, env) {
  const group = clean(url.searchParams.get('group') || '', 24);
  const q = clean(url.searchParams.get('q') || '', 80).replace(/[%_]/g, '');
  const limit = clamp(Number(url.searchParams.get('limit')) || 40, 1, 100);
  let sql = 'SELECT id, signature, group_name, name, prompt, code, tex, spec, hz, params, source, uses FROM formulas';
  const where = [], params = [];
  if (group) { where.push('group_name = ?'); params.push(group); }
  if (q) { where.push('(name LIKE ? OR prompt LIKE ? OR code LIKE ? OR group_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  const res = await env.DB.prepare(sql).bind(...params).all();
  const rows = (res.results || []).map((r) => rowToFormula(r));
  return json({ ok: true, formulas: rows, builtin: [], count: rows.length });
}

async function search(url, env) {
  const q = clean(url.searchParams.get('q') || '', 80).replace(/[%_]/g, '');
  const limit = clamp(Number(url.searchParams.get('limit')) || 20, 1, 50);
  const like = `%${q}%`;
  const fr = q ? await env.DB.prepare('SELECT id, signature, group_name, name, prompt, code, tex, spec, hz, params, source, uses FROM formulas WHERE name LIKE ? OR prompt LIKE ? OR group_name LIKE ? ORDER BY uses DESC LIMIT ?').bind(like, like, like, limit).all() : { results: [] };
  const pr = q ? await env.DB.prepare('SELECT id, name, created_at, loads FROM presets WHERE name LIKE ? ORDER BY created_at DESC LIMIT ?').bind(like, limit).all() : { results: [] };
  const ql = q.toLowerCase();
  const groups = Object.keys(GROUPS).filter((g) => !q || g.includes(ql)).map((g) => ({ id: g, label: GROUPS[g].noun }));
  return json({ ok: true, q, groups, formulas: (fr.results || []).map((r) => rowToFormula(r)), presets: pr.results || [], builtin: [] });
}

async function savePreset(req, env) {
  const b = await body(req);
  if (!b || !b.data) return json({ ok: false, error: 'Pattern data is missing.' }, 400);
  const data = JSON.stringify(b.data);
  if (data.length > 80000) return json({ ok: false, error: 'Pattern is too big.' }, 413);
  const name = clean(b.name || 'Untitled', 60);
  let id = clean(b.id || '', 40);
  if (id) {
    const ex = await env.DB.prepare('SELECT id FROM presets WHERE id = ?').bind(id).first();
    if (ex) {
      await env.DB.prepare('UPDATE presets SET name = ?, data = ?, created_at = ? WHERE id = ?').bind(name, data, now(), id).run();
      return json({ ok: true, id, updated: true, url: `https://mathlow.pages.dev/#c=${id}` });
    }
  } else id = shortId('p');
  await env.DB.prepare('INSERT INTO presets (id, name, data, created_at, loads) VALUES (?,?,?,?,0)').bind(id, name, data, now()).run();
  return json({ ok: true, id, updated: false, url: `https://mathlow.pages.dev/#c=${id}` });
}

async function getPreset(url, env) {
  const id = clean(url.searchParams.get('id') || '', 40);
  if (!id) return json({ ok: false, error: 'Missing id.' }, 400);
  const row = await env.DB.prepare('SELECT id, name, data, created_at, loads FROM presets WHERE id = ?').bind(id).first();
  if (!row) return json({ ok: false, error: 'Preset not found.' }, 404);
  await env.DB.prepare('UPDATE presets SET loads = loads + 1 WHERE id = ?').bind(id).run();
  let data = null;
  try { data = JSON.parse(row.data); } catch (e) { data = null; }
  return json({ ok: true, preset: { id: row.id, name: row.name, data, created_at: row.created_at, loads: row.loads + 1 } });
}

async function stats(env) {
  const usage = await env.DB.prepare('SELECT group_name, count FROM usage ORDER BY count DESC').bind().all();
  const totals = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM formulas) AS formulas, (SELECT COUNT(*) FROM presets) AS presets, (SELECT COALESCE(SUM(uses),0) FROM formulas) AS uses').bind().first();
  return json({ ok: true, usage: usage.results || [], totals: totals || { formulas: 0, presets: 0, uses: 0 } });
}

async function api(req, env, url) {
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '' || path === '/' || path === '/api' || path === '/api/health') {
    return json({ ok: true, name: 'mathlow-api', version: 2, builtinEquations: 30, groups: Object.keys(GROUPS) });
  }
  if (path === '/api/formula/generate' && req.method === 'POST') return generate(req, env);
  if (path === '/api/formula/save' && req.method === 'POST') return saveFormula(req, env);
  if (path === '/api/formula/list' && req.method === 'GET') return list(url, env);
  if (path === '/api/search' && req.method === 'GET') return search(url, env);
  if (path === '/api/presets' && req.method === 'POST') return savePreset(req, env);
  if (path === '/api/presets' && req.method === 'GET') return getPreset(url, env);
  if (path === '/api/stats' && req.method === 'GET') return stats(env);
  return json({ ok: false, error: 'Not found.' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      try {
        if (!env.DB) return json({ ok: false, error: 'Database binding DB is missing.' }, 500);
        return await api(req, env, url);
      } catch (err) {
        return json({ ok: false, error: 'Server error: ' + (err && err.message ? err.message : 'unknown') }, 500);
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return json({ ok: true, name: 'mathlow-api', hint: 'API only. Call /api/health, /api/formula/generate, /api/presets and more.' });
  },
};
