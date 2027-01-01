// Mathlow API client. Uses the Cloudflare Worker "mathlow-api" (D1 backed) by default;
// override with window.MATHLOW_API (for example '' to force same-origin /api on a
// wrangler deployment that ships _worker.js as Pages Functions). Falls back to offline
// mode when the API is absent.

const DEFAULT_API = 'https://mathlow-api.smokemixlab.workers.dev';
const BASE = (typeof location !== 'undefined' && location.protocol.startsWith('http'))
  ? (window.MATHLOW_API !== undefined ? window.MATHLOW_API : DEFAULT_API)
  : '';

let online = null; // null = unknown, true/false = last result

export function isOnline() { return online === true; }

async function call(path, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout || 5000);
  try {
    const res = await fetch(BASE + path, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'content-type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.ok === false) throw new Error(data.error || 'API error');
    online = true;
    return data;
  } catch (err) {
    online = false;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function health() {
  return call('/api/health', { timeout: 3000 });
}

export async function generateRemote(group, prompt, exclude) {
  return call('/api/formula/generate', { method: 'POST', body: { group, prompt, exclude } });
}

export async function saveFormulaRemote(formula) {
  return call('/api/formula/save', { method: 'POST', body: { formula } });
}

export async function listFormulas(group, q) {
  const qs = new URLSearchParams();
  if (group) qs.set('group', group);
  if (q) qs.set('q', q);
  return call('/api/formula/list?' + qs.toString());
}

export async function searchRemote(q) {
  return call('/api/search?q=' + encodeURIComponent(q || ''));
}

export async function savePresetRemote(name, data, id) {
  return call('/api/presets', { method: 'POST', body: { name, data, id } });
}

export async function getPresetRemote(id) {
  return call('/api/presets?id=' + encodeURIComponent(id));
}

export async function statsRemote() {
  return call('/api/stats');
}
