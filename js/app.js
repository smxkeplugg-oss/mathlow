// Mathlow deployed loader (see SHARED_STATE.md → "Deployed js/app.js").
// The readable source lives in js/app.js. For the Direct Upload path used from this chat,
// the minified bundle is stored gzipped and base64-split into js/app1.b64 + js/app2.b64
// (scripts/build-app.mjs rebuilds those files). This loader fetches both parts, inflates
// them with DecompressionStream('gzip'), rewrites the module specifiers to absolute URLs
// (a blob: module has no base URL) and imports the module.
(async () => {
  try {
    const load = (name) => fetch(new URL(name, import.meta.url)).then((r) => {
      if (!r.ok) throw new Error('asset ' + name + ' ' + r.status);
      return r.text();
    });
    const parts = await Promise.all([load('./app1.b64'), load('./app2.b64')]);
    const bin = atob(parts.join('').replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    let code = await new Response(stream).text();
    const abs = (p) => new URL(p, location.origin).href;
    code = code
      .replaceAll('from"./library.js"', 'from"' + abs('/js/library.js') + '"')
      .replaceAll('from"./tex.js"', 'from"' + abs('/js/tex.js') + '"')
      .replaceAll('from"./dsp.js"', 'from"' + abs('/js/dsp.js') + '"')
      .replaceAll('from"./api.js"', 'from"' + abs('/js/api.js') + '"')
      .replaceAll('new URL("./worklet.js",import.meta.url)', 'new URL("' + abs('/js/worklet.js') + '")');
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    await import(url);
    URL.revokeObjectURL(url);
  } catch (err) {
    const p = document.createElement('p');
    p.style.cssText = 'padding:24px;font:16px system-ui;color:#ffd7d0;background:#3a0f0a;margin:0';
    p.textContent = 'Mathlow could not start: ' + (err && err.message ? err.message : 'unknown error');
    document.body.appendChild(p);
  }
})();
