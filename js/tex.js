// Tiny TeX-subset to HTML renderer for clean on-screen math.
// Supports \frac, \sqrt, \sum with limits, ^ and _, function names, Greek symbols and spacing.

const FUNCS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log', 'abs', 'sign', 'sgn', 'max', 'min',
  'floor', 'round', 'ceil',
]);

const SYM = {
  pi: 'π', cdot: '·', times: '×', propto: '∝', approx: '≈', le: '≤', ge: '≥',
  ne: '≠', infty: '∞', pm: '±', to: '→', lfloor: '⌊', rfloor: '⌋', lceil: '⌈',
  rceil: '⌉', quad: '&#8195;', qquad: '&#8195;&#8195;', ',': '&#8201;', ';': '&#8201;&#8201;',
  ':': '&#8201;', '!': '&#8201;', ' ': '&#8201;', langle: '⟨', rangle: '⟩', partial: '∂',
  Delta: 'Δ', omega: 'ω', phi: 'φ', theta: 'θ',
};

function renderSeq(s) {
  let out = '';
  let i = 0;

  const readName = () => {
    let j = i;
    while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
    const n = s.slice(i, j);
    i = j;
    return n;
  };

  // s[i] must be '{'
  const readRawGroup = () => {
    let depth = 0;
    let j = i;
    for (;;) {
      if (j >= s.length) break;
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (!depth) { j++; break; } }
      j++;
    }
    const raw = s.slice(i + 1, j - 1);
    i = j;
    return raw;
  };

  const readArg = () => {
    if (s[i] === '{') return readRawGroup();
    if (s[i] === '\\') { i++; const n = readName(); return '\\' + n; }
    const ch = s[i] || '';
    i++;
    return ch;
  };

  while (i < s.length) {
    const c = s[i];

    if (c === '\\') {
      i++;
      const name = readName();
      if (!name) {
        const ch = s[i++] || '';
        out += SYM[ch] !== undefined ? SYM[ch] : ch;
      } else if (name === 'frac') {
        const a = readRawGroup();
        const b = readRawGroup();
        out += `<span class="frac"><span class="num">${renderSeq(a)}</span><span class="den">${renderSeq(b)}</span></span>`;
      } else if (name === 'sqrt') {
        const a = readRawGroup();
        out += `<span class="sqrt"><span class="radic">√</span><span class="rad">${renderSeq(a)}</span></span>`;
      } else if (name === 'sum' || name === 'prod') {
        let sup = '';
        let sub = '';
        for (let k = 0; k < 2; k++) {
          if (s[i] === '_') { i++; sub = renderSeq(readRawGroup()); }
          else if (s[i] === '^') { i++; sup = renderSeq(readRawGroup()); }
        }
        out += `<span class="bigop"><span class="lim">${sup}</span><span class="op">${name === 'sum' ? '∑' : '∏'}</span><span class="lim">${sub}</span></span>`;
      } else if (name === 'text' || name === 'operatorname' || name === 'mathrm') {
        const a = readRawGroup();
        out += `<span class="fn">${a.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]))}</span>`;
      } else if (FUNCS.has(name)) {
        out += `<span class="fn">${name}</span>`;
      } else if (name === 'left' || name === 'right' || name === 'big' || name === 'Big') {
        // sizing hint only; the next character is rendered normally
      } else if (SYM[name] !== undefined) {
        out += SYM[name];
      } else {
        out += name;
      }
    } else if (c === '^') {
      i++;
      out += `<sup>${renderSeq(readArg())}</sup>`;
    } else if (c === '_') {
      i++;
      out += `<sub>${renderSeq(readArg())}</sub>`;
    } else if (c === '{') {
      const a = readRawGroup();
      out += `<span class="grp">${renderSeq(a)}</span>`;
    } else if (c === '-') {
      out += '<span class="mo">−</span>';
      i++;
    } else if (c === '+' || c === '=' || c === '<' || c === '>') {
      out += `<span class="mo">${c}</span>`;
      i++;
    } else if (c === '*') {
      out += '<span class="mo">·</span>';
      i++;
    } else if (c === ' ') {
      out += '&#8201;';
      i++;
    } else if (c === '|') {
      out += '<span class="bar">|</span>';
      i++;
    } else if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      out += `<span class="num-l">${s.slice(i, j)}</span>`;
      i = j;
    } else if (/[a-zA-Z]/.test(c)) {
      out += `<i>${c}</i>`;
      i++;
    } else if (c === '(' || c === ')' || c === '[' || c === ']') {
      out += `<span class="paren">${c}</span>`;
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

export function renderTex(src) {
  return renderSeq(src);
}
