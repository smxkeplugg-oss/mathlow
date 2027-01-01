// Mathlow equation library: 30 equations across three levels.
// tex  = clean math typography for the screen
// code = the same equation as a JavaScript expression of t (seconds since the note started) and f (frequency in Hz)
// hz   = base pitch in Hz
// harsh = true when the equation tends to be bright, buzzy or piercing (gain is capped in the app)

const saw8Code = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => (n === 1 ? 'sin(TAU*f*t)' : `sin(TAU*${n}*f*t)/${n}`)).join(' + ');

export const LEVELS = [
  { id: 'simple', name: 'Simple', blurb: 'One line of math. One clear sound.' },
  { id: 'medium', name: 'Medium', blurb: 'Combined waves, envelopes and modulation.' },
  { id: 'hard', name: 'Hard', blurb: 'Nonlinear math: folding, crushing, feedback.' },
];

export const LIBRARY = [
  // ───────────── SIMPLE ─────────────
  {
    id: 'sine', level: 'simple', name: 'Pure Sine',
    tex: 'y = \\sin(2\\pi f t)',
    code: 'sin(TAU*f*t)',
    hz: 261.63,
    desc: 'One clean tone with no overtones. Smooth and hollow.',
  },
  {
    id: 'two-partial', level: 'simple', name: 'Two-Partial Tone',
    tex: 'y = \\sin(2\\pi f t) + 0.5\\,\\sin(2\\pi \\cdot 2f\\, t)',
    code: 'sin(TAU*f*t) + 0.5*sin(TAU*2*f*t)',
    hz: 220,
    desc: 'A sine with a quiet octave above it. Warmer and fuller than a pure tone.',
  },
  {
    id: 'odd-stack', level: 'simple', name: 'Odd-Harmonic Stack',
    tex: 'y = \\sin(2\\pi f t) + 0.33\\,\\sin(2\\pi \\cdot 3f\\,t) + 0.2\\,\\sin(2\\pi \\cdot 5f\\,t)',
    code: 'sin(TAU*f*t) + 0.33*sin(TAU*3*f*t) + 0.2*sin(TAU*5*f*t)',
    hz: 196,
    desc: 'Odd multiples of the pitch, like a clarinet. Hollow and woody.',
  },
  {
    id: 'soft-square', level: 'simple', name: 'Soft Square',
    tex: 'y = \\tanh(2\\,\\sin(2\\pi f t))',
    code: 'tanh(2*sin(TAU*f*t))',
    hz: 164.81,
    desc: 'A rounded square wave. Thick and smooth, with a soft edge.',
  },
  {
    id: 'hard-square', level: 'simple', name: 'Hard Square', harsh: true,
    tex: 'y = \\operatorname{sign}(\\sin(2\\pi f t))',
    code: 'sign(sin(TAU*f*t))',
    hz: 110,
    desc: 'A raw square wave. Buzzy, hollow, and sharp on purpose.',
  },
  {
    id: 'triangle', level: 'simple', name: 'Triangle',
    tex: 'y = \\frac{2}{\\pi}\\,\\arcsin(\\sin(2\\pi f t))',
    code: '(2/PI)*asin(sin(TAU*f*t))',
    hz: 246.94,
    desc: 'A gentle triangle wave. Soft and flute-like.',
  },
  {
    id: 'saw', level: 'simple', name: 'Sawtooth Ramp', harsh: true,
    tex: 'y = 2\\,(f t - \\lfloor f t + 0.5 \\rfloor)',
    code: '2*(f*t - floor(f*t + 0.5))',
    hz: 130.81,
    desc: 'A ramp that rises and snaps back each cycle. Bright and buzzy.',
  },
  {
    id: 'rectified', level: 'simple', name: 'Full-Wave Rectified',
    tex: 'y = |\\sin(2\\pi f t)|',
    code: 'abs(sin(TAU*f*t))',
    hz: 98,
    desc: 'A sine flipped upward at zero. It sings the octave above with a hump.',
  },
  {
    id: 'cosine', level: 'simple', name: 'Cosine',
    tex: 'y = \\cos(2\\pi f t)',
    code: 'cos(TAU*f*t)',
    hz: 293.66,
    desc: 'A pure tone that starts at its peak. The same sound as sine, started later.',
  },
  {
    id: 'sub-fund', level: 'simple', name: 'Sub + Fundamental',
    tex: 'y = 0.6\\,\\sin(2\\pi f t) + 0.8\\,\\sin(\\pi f t)',
    code: '0.6*sin(TAU*f*t) + 0.8*sin(PI*f*t)',
    hz: 110,
    desc: 'A sine plus the octave below it. Deep, round, and heavy.',
  },

  // ───────────── MEDIUM ─────────────
  {
    id: 'organ', level: 'medium', name: 'Organ 1-2-4',
    tex: 'y = \\sin(2\\pi f t) + 0.5\\,\\sin(2\\pi \\cdot 2f\\,t) + 0.25\\,\\sin(2\\pi \\cdot 4f\\,t)',
    code: 'sin(TAU*f*t) + 0.5*sin(TAU*2*f*t) + 0.25*sin(TAU*4*f*t)',
    hz: 220,
    desc: 'Pitch plus two octaves above. A drawbar-organ tone, clear and round.',
  },
  {
    id: 'fifth-stack', level: 'medium', name: 'Fifth Stack',
    tex: 'y = \\sin(2\\pi f t) + 0.45\\,\\sin(3\\pi f t) + 0.3\\,\\sin(4\\pi f t)',
    code: 'sin(TAU*f*t) + 0.45*sin(TAU*1.5*f*t) + 0.3*sin(TAU*2*f*t)',
    hz: 174.61,
    desc: 'Pitch with a fifth and an octave stacked above. Open and brassy.',
  },
  {
    id: 'tremolo', level: 'medium', name: 'Tremolo Sine',
    tex: 'y = \\sin(2\\pi f t)\\,(0.65 + 0.35\\,\\sin(2\\pi \\cdot 6\\,t))',
    code: 'sin(TAU*f*t)*(0.65 + 0.35*sin(TAU*6*t))',
    hz: 261.63,
    desc: 'A sine whose level rises and falls six times a second. A steady pulse.',
  },
  {
    id: 'ring-bell', level: 'medium', name: 'Ring-Mod Bell',
    tex: 'y = \\sin(2\\pi f t)\\,\\cos(2\\pi \\cdot 2.76f\\,t)',
    code: 'sin(TAU*f*t)*cos(TAU*2.76*f*t)',
    hz: 220,
    desc: 'Two waves multiplied. Out come clangy sidebands at 1.76f and 3.76f, like a small bell.',
  },
  {
    id: 'am-octave', level: 'medium', name: 'AM Octave',
    tex: 'y = \\sin(2\\pi f t)\\,(1 + 0.8\\,\\cos(2\\pi \\cdot 2f\\,t))',
    code: 'sin(TAU*f*t)*(1 + 0.8*cos(TAU*2*f*t))',
    hz: 196,
    desc: 'A sine multiplied by a wave at twice its pitch. A slim fundamental remains, with a strong third harmonic above it.',
  },
  {
    id: 'fm-mild', level: 'medium', name: 'Mild FM',
    tex: 'y = \\sin(2\\pi f t + 1.5\\,\\sin(2\\pi \\cdot 2f\\,t))',
    code: 'sin(TAU*f*t + 1.5*sin(TAU*2*f*t))',
    hz: 220,
    desc: 'The frequency wobbles at twice the pitch. Brighter than a sine, a little vocal.',
  },
  {
    id: 'fm-metal', level: 'medium', name: 'Metallic FM', harsh: true,
    tex: 'y = \\sin(2\\pi f t + 3.5\\,\\sin(2\\pi \\cdot 2.76f\\,t))',
    code: 'sin(TAU*f*t + 3.5*sin(TAU*2.76*f*t))',
    hz: 220,
    desc: 'Deep frequency modulation by a non-whole ratio. Clangy, electric, and bright.',
  },
  {
    id: 'fm-growl', level: 'medium', name: 'FM Feedback Growl', harsh: true,
    tex: 'y = \\sin(2\\pi f t + 2.5\\,\\sin(2\\pi f t + 1.8\\,\\sin(2\\pi f t)))',
    code: 'sin(TAU*f*t + 2.5*sin(TAU*f*t + 1.8*sin(TAU*f*t)))',
    hz: 110,
    desc: 'A wave that modulates itself twice. A growling, glassy bass tone.',
  },
  {
    id: 'pluck', level: 'medium', name: 'Pluck Envelope',
    tex: 'y = \\sin(2\\pi f t)\\,e^{-6t}',
    code: 'sin(TAU*f*t)*exp(-6*t)',
    hz: 329.63,
    desc: 'A sine that dies away on its own, like a plucked string. Here t is the time since the step started.',
  },
  {
    id: 'stab', level: 'medium', name: 'Decay Stab',
    tex: 'y = (\\sin(2\\pi f t) + 0.5\\,\\sin(4\\pi f t))\\,e^{-9t}',
    code: '(sin(TAU*f*t) + 0.5*sin(TAU*2*f*t))*exp(-9*t)',
    hz: 220,
    desc: 'Two partials with a fast fade. A short, bright keyboard stab.',
  },

  // ───────────── HARD ─────────────
  {
    id: 'glass-bell', level: 'hard', name: 'Glass Bell', harsh: true,
    tex: 'y = \\sin(2\\pi f t + 5\\,\\sin(2\\pi \\cdot 3.5f\\,t))\\,e^{-3t}',
    code: 'sin(TAU*f*t + 5*sin(TAU*3.5*f*t))*exp(-3*t)',
    hz: 440,
    desc: 'A high modulation index with a falling tail. A glassy bell that rings and fades.',
  },
  {
    id: 'fold-bite', level: 'hard', name: 'Fold Bite', harsh: true,
    tex: 'y = \\sin(3.2\\,\\sin(2\\pi f t))',
    code: 'sin(3.2*sin(TAU*f*t))',
    hz: 146.83,
    desc: 'A sine pushed through a wave folder. Bright with a soft bite.',
  },
  {
    id: 'falling-pluck', level: 'hard', name: 'Falling Pluck',
    tex: 'y = \\sin\\!\\left(\\pi f (1 - e^{-2t})\\right)e^{-3t}',
    code: 'sin(PI*f*(1 - exp(-2*t)))*exp(-3*t)',
    hz: 440,
    desc: 'A pluck that slides from its pitch down toward the octave below as it fades.',
  },
  {
    id: 'bitcrush', level: 'hard', name: 'Bit-Crushed Sine', harsh: true,
    tex: 'y = \\frac{1}{4}\\,\\operatorname{round}(4\\,\\sin(2\\pi f t))',
    code: 'round(4*sin(TAU*f*t))/4',
    hz: 220,
    desc: 'A sine snapped to eight steps. Gritty and early-digital.',
  },
  {
    id: 'scream-fm', level: 'hard', name: 'Scream FM', harsh: true,
    tex: 'y = \\sin(2\\pi f t + 4.5\\,\\sin(2\\pi f t + 4\\,\\sin(2\\pi f t)))',
    code: 'sin(TAU*f*t + 4.5*sin(TAU*f*t + 4*sin(TAU*f*t)))',
    hz: 220,
    desc: 'Feedback modulation pushed hard. A screaming lead with a ragged edge.',
  },
  {
    id: 'harmonic-saw', level: 'hard', name: 'Eight-Harmonic Saw', harsh: false,
    tex: 'y = \\sum_{n=1}^{8} \\frac{\\sin(2\\pi n f t)}{n}',
    code: saw8Code,
    hz: 110,
    desc: 'The first eight harmonics added one by one. A sawtooth with no fizz above the eighth.',
  },
  {
    id: 'inharmonic-metal', level: 'hard', name: 'Inharmonic Metal', harsh: true,
    tex: 'y = \\sin(2\\pi f t) + 0.6\\,\\sin(2\\pi \\cdot 2.76f\\,t) + 0.4\\,\\sin(2\\pi \\cdot 5.4f\\,t) + 0.3\\,\\sin(2\\pi \\cdot 8.93f\\,t)',
    code: 'sin(TAU*f*t) + 0.6*sin(TAU*2.76*f*t) + 0.4*sin(TAU*5.4*f*t) + 0.3*sin(TAU*8.93*f*t)',
    hz: 174.61,
    desc: 'Four partials at non-whole ratios. A struck metal pipe.',
  },
  {
    id: 'vowel', level: 'hard', name: 'Vowel Formant',
    tex: 'y = \\sin(2\\pi f t) + 0.8\\,\\sin(6\\pi f t)\\,e^{-3t} + 0.6\\,\\sin(10\\pi f t)\\,e^{-8t}',
    code: 'sin(TAU*f*t) + 0.8*sin(TAU*3*f*t)*exp(-3*t) + 0.6*sin(TAU*5*f*t)*exp(-8*t)',
    hz: 130.81,
    desc: 'Upper formants that fade faster than the base. A vowel-like "ah".',
  },
  {
    id: 'growl', level: 'hard', name: 'Sub + Fifth Growl',
    tex: 'y = \\tanh\\!\\left(2\\,(\\sin(2\\pi f t) + 0.7\\,\\sin(\\pi f t) + 0.4\\,\\sin(3\\pi f t))\\right)',
    code: 'tanh(2*(sin(TAU*f*t) + 0.7*sin(PI*f*t) + 0.4*sin(TAU*1.5*f*t)))',
    hz: 110,
    desc: 'A saturated blend of pitch, sub, and fifth. A thick, fuzzy bass.',
  },
  {
    id: 'fold-slope', level: 'hard', name: 'Slope of a Fold', harsh: true,
    tex: 'y \\propto \\cos(3\\sin x)\\,\\cos x,\\quad x = 2\\pi f t',
    code: 'cos(3*sin(TAU*f*t))*cos(TAU*f*t)',
    hz: 110,
    desc: 'The slope of a folded sine, taken with calculus. Sharp, electric, and buzzing.',
  },
];

// ═════════════ AUTO FORMULA MAKER ═════════════
// Pure module: no DOM, no Web Audio, no network. The Worker inlines this file.

export const SOUND_GROUPS = [
  { id: '808', label: '808', hz: [35, 62], words: '808 trap sub boom' },
  { id: 'kick', label: 'Kick', hz: [42, 68], words: 'kick drum thump' },
  { id: 'snare', label: 'Snare', hz: [150, 250], words: 'snare' },
  { id: 'hat', label: 'Hat', hz: [320, 760], words: 'hat hihat hi-hat closed open' },
  { id: 'clap', label: 'Clap', hz: [700, 1500], words: 'clap' },
  { id: 'perc', label: 'Perc', hz: [180, 640], words: 'perc percussion cowbell woodblock clave shaker' },
  { id: 'tom', label: 'Tom', hz: [85, 190], words: 'tom' },
  { id: 'rim', label: 'Rim', hz: [380, 900], words: 'rim rimshot' },
  { id: 'cymbal', label: 'Cymbal', hz: [250, 520], words: 'cymbal crash ride' },
  { id: 'bass', label: 'Bass', hz: [41, 98], words: 'bass reese acid wobble sub' },
  { id: 'pluck', label: 'Pluck', hz: [200, 660], words: 'pluck arp guitar marimba kalimba' },
  { id: 'synth', label: 'Synth', hz: [110, 440], words: 'synth' },
  { id: 'lead', label: 'Lead', hz: [260, 880], words: 'lead brass horn flute whistle' },
  { id: 'pad', label: 'Pad', hz: [110, 330], words: 'pad strings choir drone ambient' },
  { id: 'keys', label: 'Keys', hz: [130, 520], words: 'keys piano rhodes organ stab' },
  { id: 'fx', label: 'FX', hz: [60, 1100], words: 'fx riser sweep zap laser noise drop' },
];

const EXTRA_GROUP_WORDS = {
  bell: 'perc', bells: 'perc', chime: 'cymbal', gong: 'cymbal', tambourine: 'hat',
  ride: 'cymbal', crash: 'cymbal', sub: 'bass', growl: 'bass', mid: 'bass',
  house: 'synth', techno: 'synth', trap: '808', phonk: '808', boom: 'kick',
  riser: 'fx', uplifter: 'fx', downlifter: 'fx', sweep: 'fx', impact: 'fx',
  cello: 'pad', violin: 'pad', string: 'pad', vocal: 'lead', voice: 'lead',
  bassline: 'bass', hats: 'hat',
};

const DESCRIPTORS = [
  ['low', 'deep low sub heavy fat big huge boomy weighty bottom'],
  ['high', 'high bright thin airy tiny light piercing top'],
  ['long', 'long sustained slow tail ring endless ambient'],
  ['short', 'short tight quick snappy fast chopped stab tiny click'],
  ['bright', 'bright crisp sharp shiny glassy metallic acid cutting harsh edgy'],
  ['dark', 'dark mellow dull muffled warm round smooth soft subby'],
  ['hard', 'hard gritty distorted crushed dirty aggressive raw broken screaming nasty fold folded'],
  ['soft', 'soft smooth gentle mellow round warm clean pure'],
  ['punch', 'punchy knock thump click attack snap cracky crack'],
  ['noisy', 'noisy noise air breath hiss dust gravel sizzle fizz'],
  ['wet', 'wet spacious reverb hall cavern dub vast'],
  ['wide', 'wide stereo spread lush'],
  ['detune', 'detuned wobble wobbling drifting unstable'],
];

export function hashString(s) {
  let h = 2166136261 >>> 0;
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

export function normalizeCode(code) { return String(code || '').replace(/\s+/g, ''); }
export function signatureOf(code) { return hashString(normalizeCode(code)) + '-' + normalizeCode(code).length; }

export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parsePrompt(text) {
  const low = String(text || '').toLowerCase();
  const tags = new Set();
  for (const [tag, words] of DESCRIPTORS) {
    if (words.split(' ').some((w) => w && low.includes(w))) tags.add(tag);
  }
  let hz = null;
  const m = /(\d+(?:\.\d+)?)\s*hz/.exec(low);
  if (m) hz = Number(m[1]);
  return { tags, hz, text: low };
}

export function detectGroup(text, fallback) {
  const low = String(text || '').toLowerCase();
  if (!low.trim()) return fallback || 'synth';
  const ids = new Set(SOUND_GROUPS.map((g) => g.id));
  for (const tok of low.split(/[^a-z0-9-]+/)) {
    if (ids.has(tok)) return tok;
    if (EXTRA_GROUP_WORDS[tok]) return EXTRA_GROUP_WORDS[tok];
  }
  for (const g of SOUND_GROUPS) {
    if (g.words.split(' ').some((w) => w.length > 2 && low.includes(w))) return g.id;
  }
  for (const [w, gid] of Object.entries(EXTRA_GROUP_WORDS)) {
    if (low.includes(w)) return gid;
  }
  return fallback || 'synth';
}

const r3 = (v) => Math.round(v * 1000) / 1000;
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

// ───────────── waveform helpers ─────────────
export const WAVES = [
  { id: 'sine', label: 'Sine' },
  { id: 'tri', label: 'Triangle' },
  { id: 'saw', label: 'Saw' },
  { id: 'square', label: 'Square' },
];

export function waveCode(wave, cyc) {
  const c = `(${cyc})`;
  if (wave === 'saw') return `2*(${c} - floor(${c} + 0.5))`;
  if (wave === 'square') return `tanh(3*sin(TAU*${c}))`;
  if (wave === 'tri') return `(2/PI)*asin(sin(TAU*${c}))`;
  return `sin(TAU*${c})`;
}
function waveTex(wave, arg) {
  if (wave === 'saw') return `\\operatorname{saw}(2\\pi ${arg})`;
  if (wave === 'square') return `\\tanh(3\\sin(2\\pi ${arg}))`;
  if (wave === 'tri') return `\\tfrac{2}{\\pi}\\arcsin(\\sin(2\\pi ${arg}))`;
  return `\\sin(2\\pi ${arg})`;
}

const ADJ = {
  low: ['Deep', 'Subby', 'Heavy', 'Low'], high: ['Bright', 'Airy', 'High'], long: ['Long', 'Sustained'],
  short: ['Short', 'Tight', 'Snappy'], bright: ['Bright', 'Crisp', 'Glassy'], dark: ['Dark', 'Mellow'],
  hard: ['Hard', 'Gritty', 'Raw'], soft: ['Soft', 'Smooth'], punch: ['Punchy', 'Snappy'],
  noisy: ['Noisy', 'Dusty'], wet: ['Wet', 'Spacious'], wide: ['Wide', 'Lush'], detune: ['Drifting', 'Wobbly'],
};

// ───────────── per-group character ─────────────
const PROFILES = {
  '808': { recipes: ['drop'], decay: [2.2, 5.5], drop: [0.15, 0.9], k: [22, 48], tone: 'sine' },
  kick: { recipes: ['drop'], decay: [14, 32], drop: [0.6, 2.2], k: [40, 95], tone: 'sine' },
  tom: { recipes: ['drop'], decay: [7, 16], drop: [0.25, 0.9], k: [22, 55], tone: 'sine' },
  snare: { recipes: ['noiseBody'], decay: [18, 42], drop: [0.1, 0.5], k: [35, 70], noise: [1.2, 2.6] },
  hat: { recipes: ['noise'], decay: [34, 90], metal: [4.5, 9.0] },
  clap: { recipes: ['clap'], decay: [24, 46], metal: [2.5, 5.5] },
  perc: { recipes: ['ping', 'noiseBody', 'clap'], decay: [12, 34], drop: [0.2, 0.8], k: [30, 60], metal: [1.6, 3.4] },
  rim: { recipes: ['ping'], decay: [45, 95], drop: [0.0, 0.15], k: [55, 110], metal: [1.8, 3.2] },
  cymbal: { recipes: ['noise'], decay: [4.5, 12], metal: [5.0, 9.5] },
  bass: { recipes: ['stack', 'fm', 'stack'], decay: [0.0, 0.35], metal: [1.5, 3.2], fold: [1.6, 3.6] },
  pluck: { recipes: ['pluck', 'stack'], decay: [6, 18], metal: [2.0, 3.6] },
  synth: { recipes: ['stack', 'fm', 'pluck'], decay: [0.0, 0.25], metal: [1.4, 3.4], fold: [1.4, 3.0] },
  lead: { recipes: ['stack', 'fm'], decay: [0.0, 0.15], metal: [1.2, 3.0], fold: [1.2, 2.6] },
  pad: { recipes: ['stack'], decay: [0.0, 0.05], metal: [1.2, 2.6] },
  keys: { recipes: ['stack', 'fm', 'pluck'], decay: [1.2, 7], metal: [1.4, 2.8] },
  fx: { recipes: ['sweep', 'noiseBody', 'fm'], decay: [1.5, 6], drop: [0.4, 2.4], k: [8, 26], metal: [2.0, 4.0] },
};

function toneDefaults(group, tags) {
  const drums = ['808', 'kick', 'snare', 'hat', 'clap', 'perc', 'tom', 'rim', 'cymbal'].includes(group);
  return {
    attack: tags.has('punch') ? 0.001 : (group === 'pad' ? 0.25 : 0.004),
    decay: 0, sustain: 1,
    release: tags.has('long') ? 0.22 : (tags.has('short') || drums ? 0.03 : 0.08),
    pitch: 0, glide: 0,
    cutoff: tags.has('dark') ? 2600 : (tags.has('bright') ? 18000 : 20000),
    resonance: tags.has('bright') || tags.has('hard') ? 2.2 : 0.7,
    drive: tags.has('hard') ? 0.35 : 0,
    delay: tags.has('wet') ? 0.22 : 0,
    reverb: tags.has('wet') ? 0.28 : 0,
    length: tags.has('long') ? 2.4 : (tags.has('short') || drums ? 0.75 : 1.4),
    pan: 0,
    width: tags.has('wide') ? 0.45 : 0,
    velocity: 0.85,
  };
}

function buildSpec(group, prompt, rng) {
  const prof = PROFILES[group] || PROFILES.synth;
  const tags = prompt.tags;
  const recipe = recipeFor(prof, tags, rng);
  const ginfo = SOUND_GROUPS.find((g) => g.id === group) || SOUND_GROUPS.find((g) => g.id === 'synth');
  const lo = ginfo.hz[0], hi = ginfo.hz[1];
  let hz = lo + rng() * (hi - lo);
  if (tags.has('low')) hz *= 0.72;
  if (tags.has('high')) hz *= 1.45;
  if (prompt.hz) hz = prompt.hz;
  hz = Math.max(25, Math.min(2000, hz));

  const bright = tags.has('bright') || tags.has('hard') ? 1 : (tags.has('dark') || tags.has('soft') ? 0.45 : 0.75);
  const hard = tags.has('hard');
  const noise = tags.has('noisy');
  const detune = tags.has('detune');
  const long = tags.has('long');
  const short = tags.has('short');
  const drums = ['808', 'kick', 'tom', 'snare', 'hat', 'clap', 'perc', 'rim', 'cymbal'].includes(group);
  const waveBase = drums ? 'sine' : pick(rng, ['sine', 'saw', 'square', 'tri']);
  const wave = hard && rng() > 0.4 ? 'saw' : (bright > 0.7 && rng() > 0.5 && !['808', 'kick', 'tom'].includes(group) ? pick(rng, ['saw', 'square']) : waveBase);

  const spec = {
    group, recipe, wave, hz: r3(hz), phase: 'f*t', phaseTex: 'f t',
    mod: null, partials: [], env: null, fold: null, drive: null, extras: [], detune: 0,
  };

  const dec = prof.decay || [1, 6];
  let k = (dec[0] + rng() * (dec[1] - dec[0]));
  if (long) k *= 0.45;
  if (short) k *= 1.9;

  if (recipe === 'drop') {
    const d = (prof.drop ? prof.drop[0] + rng() * (prof.drop[1] - prof.drop[0]) : 0.5) * (tags.has('punch') ? 1.3 : 1);
    const kk = (prof.k ? prof.k[0] + rng() * (prof.k[1] - prof.k[0]) : 30) * (tags.has('short') || tags.has('punch') ? 1.4 : 1);
    spec.phase = `f*(t + ${r3(d)}*(1 - exp(-${r3(kk)}*t))/${r3(kk)})`;
    spec.phaseTex = `f\\,(t + ${r3(d)}(1-e^{-${r3(kk)}t})/${r3(kk)})`;
    spec.partials = [{ h: 1, a: 1 }];
    if (bright > 0.6) spec.partials.push({ h: 2, a: r3(0.08 + rng() * 0.22 * bright) });
    spec.env = { k: r3(k) };
    spec.extras.push({ kind: 'click', a: r3((tags.has('punch') || group === 'kick' ? 0.25 : 0.08) + rng() * 0.2), m: r3(5 + rng() * 8), k: r3(140 + rng() * 160) });
    if (hard) spec.drive = r3(1.2 + rng() * 2.2);
    if (noise) spec.extras.push({ kind: 'burst', a: r3(0.1 + rng() * 0.15), m: r3(2 + rng() * 3), k: r3(40 + rng() * 40), d: 0 });
  } else if (recipe === 'noise' || recipe === 'clap') {
    const m = prof.metal ? prof.metal[0] + rng() * (prof.metal[1] - prof.metal[0]) : 3 + rng() * 3;
    spec.phase = `f*t*${r3(m)}`;
    spec.phaseTex = `${r3(m)}\\,f t`;
    spec.mod = { idx: r3(1.2 + bright * 1.6 + rng() * 0.6), ratio: r3(1.3 + rng() * 0.6) };
    spec.partials = [{ h: 1, a: 1 }, { h: r3(1.31 + rng() * 0.2), a: r3(0.35 + rng() * 0.3) }];
    spec.env = { k: r3(k) };
    if (recipe === 'clap') {
      const gap = r3(0.009 + rng() * 0.008);
      spec.partials = [{ h: 1, a: 1 }];
      spec.env = { k: r3(k * 0.8) };
      spec.extras.push({ kind: 'burst', a: r3(0.25 + rng() * 0.2), m: 1, k: r3(k * 2.1), d: gap });
      spec.extras.push({ kind: 'burst', a: r3(0.3 + rng() * 0.25), m: r3(1.2 + rng() * 0.4), k: r3(k * 1.6), d: r3(gap * 2.2) });
    }
    if (hard) spec.fold = r3(1.4 + rng() * 1.6);
    spec.extras.push({ kind: 'click', a: r3(0.06 + rng() * 0.12), m: r3(3 + rng() * 5), k: r3(120 + rng() * 120) });
  } else if (recipe === 'noiseBody') {
    const toneAmt = r3(0.55 + rng() * 0.35);
    const m = prof.metal ? prof.metal[0] + rng() * (prof.metal[1] - prof.metal[0]) : 2 + rng() * 2;
    spec.phase = 'f*t';
    spec.partials = [{ h: 1, a: toneAmt }, { h: r3(1.52 + rng() * 0.6), a: r3(0.2 + rng() * 0.3) }];
    spec.env = { k: r3(k) };
    spec.extras.push({ kind: 'noise', a: r3(0.22 + rng() * 0.3 + (noise ? 0.2 : 0)), m: r3(m), k: r3(k * 1.4 + 10) });
    spec.extras.push({ kind: 'click', a: r3(0.08 + rng() * 0.15), m: r3(4 + rng() * 6), k: r3(130 + rng() * 120) });
  } else if (recipe === 'ping') {
    const kd = r3(60 + rng() * 60);
    spec.phase = `f*(t + ${r3(0.05 + rng() * 0.15)}*(1 - exp(-${kd}*t))/${kd})`;
    spec.phaseTex = 'f t';
    const m = prof.metal ? prof.metal[0] + rng() * (prof.metal[1] - prof.metal[0]) : 2.2;
    spec.partials = [{ h: 1, a: 1 }, { h: r3(m), a: r3(0.25 + rng() * 0.35) }];
    spec.env = { k: r3(k) };
  } else if (recipe === 'pluck') {
    spec.phase = 'f*t';
    const m = prof.metal ? prof.metal[0] + rng() * (prof.metal[1] - prof.metal[0]) : 2.4;
    spec.partials = [{ h: 1, a: 1 }, { h: 2, a: r3(0.15 + rng() * 0.35 * bright) }, { h: r3(m), a: r3(0.05 + rng() * 0.28 * bright) }];
    spec.env = { k: r3(k) };
    if (hard) spec.drive = r3(1.3 + rng() * 1.8);
  } else if (recipe === 'fm') {
    spec.phase = 'f*t';
    spec.mod = { idx: r3((0.6 + bright * 2.4 + rng() * 1.2) * (hard ? 1.8 : 1)), ratio: r3(1 + Math.floor(rng() * 4) * (rng() > 0.5 ? 1 : 0.5)) };
    spec.partials = [{ h: 1, a: 1 }];
    spec.env = k > 0.05 ? { k: r3(k) } : null;
    if (hard) spec.drive = r3(1.2 + rng() * 2);
    if (bright > 0.6) spec.partials.push({ h: 2, a: r3(0.1 + rng() * 0.2) });
  } else if (recipe === 'sweep') {
    const up = rng() > 0.35;
    const span = r3(2 + rng() * 6);
    spec.phase = up ? `f*t*(1 + ${span}*t)` : `f*t/(1 + ${span}*t)`;
    spec.phaseTex = up ? `f\\,t(1 + ${span}t)` : `\\frac{f\\,t}{1 + ${span}t}`;
    spec.mod = { idx: r3(0.5 + rng() * 2), ratio: r3(1.5 + rng() * 2) };
    spec.partials = [{ h: 1, a: 1 }, { h: r3(1.5 + rng()), a: r3(0.2 + rng() * 0.3) }];
    spec.env = { k: r3(0.4 + rng() * 1.2) };
  } else {
    // stack: harmonic stack with optional FM / fold / drive / detune
    const count = 2 + Math.floor(2 + bright * 3 + rng() * 2);
    const parts = [{ h: 1, a: 1 }];
    for (let i = 1; i < count; i++) {
      const h = i + 1;
      const a = r3((0.5 + rng() * 0.5) * Math.pow(bright, i * 0.55) / Math.pow(h, 0.8));
      if (a > 0.015) parts.push({ h, a });
    }
    if (hard || rng() > 0.72) spec.mod = { idx: r3((0.4 + rng() * 1.2) * (hard ? 2.2 : 1)), ratio: r3(pick(rng, [1.5, 2, 2.76, 3, 0.5])) };
    spec.partials = parts;
    spec.env = k > 0.04 ? { k: r3(k) } : null;
    if (hard) spec.fold = r3(prof.fold ? prof.fold[0] + rng() * (prof.fold[1] - prof.fold[0]) : 1.8);
    if (hard && rng() > 0.5) spec.drive = r3(1.2 + rng() * 1.8);
    if (detune || group === 'pad') {
      spec.detune = r3(0.004 + rng() * 0.012);
      spec.extras.push({ kind: 'detune', a: r3(0.35 + rng() * 0.3) });
    }
  }
  if (noise && !spec.extras.some((e) => e.kind === 'noise' || e.kind === 'burst') && !['noise', 'clap'].includes(recipe)) {
    spec.extras.push({ kind: 'noise', a: r3(0.15 + rng() * 0.2), m: r3(2 + rng() * 3), k: r3(Math.max(8, k) + 12) });
  }
  spec.tags = [...tags];
  spec.prompt = prompt.text || '';
  spec.recipeName = recipe;
  return spec;
}

// "long"/"short" nudge soft synth groups toward pluck or stack recipes.
function recipeFor(prof, tags, rng) {
  const list = prof.recipes.slice();
  if (tags.has('short') && list.includes('stack') && rng() > 0.35) return 'pluck';
  if (tags.has('long') && list.includes('pluck') && rng() > 0.35) return 'stack';
  return pick(rng, list);
}

export function specToEquation(spec, waveOverride) {
  const wave = waveOverride || spec.wave || 'sine';
  const base = spec.phase || 'f*t';
  let cyc = `(${base})`;
  if (spec.mod) cyc = `${cyc} + ${spec.mod.idx}*sin(TAU*${spec.mod.ratio}*${base})/TAU`;
  const parts = spec.partials && spec.partials.length ? spec.partials : [{ h: 1, a: 1 }];
  let body = parts.map((p) => `${p.a === 1 ? '' : p.a + '*'}${waveCode(wave, `${cyc}*${p.h}`)}`).join(' + ');
  if (spec.detune) body += ` + 0.4*${waveCode(wave, `(${base})*${r3(1 + spec.detune)}`)}`;
  if (spec.fold) body = `sin(${spec.fold}*(${body}))`;
  if (spec.drive) body = `tanh(${spec.drive}*(${body}))`;
  if (spec.env) body = `(${body})*exp(-${spec.env.k}*t)`;
  for (const ex of spec.extras || []) {
    if (ex.kind === 'click') body += ` + ${ex.a}*sin(TAU*${ex.m}*f*t)*exp(-${ex.k}*t)`;
    else if (ex.kind === 'burst') body += ` + (t>=${ex.d})*${ex.a}*sin(TAU*${ex.m}*f*t)*exp(-${ex.k}*max(0,t-${ex.d}))`;
    else if (ex.kind === 'noise') body += ` + ${ex.a}*sin(TAU*${ex.m}*f*t)*sin(TAU*${r3(ex.m * 1.731)}*f*t + 1.3*sin(TAU*${r3(ex.m * 2.417)}*f*t))*exp(-${ex.k}*t)`;
    else if (ex.kind === 'detune' && !spec.detune) body += ` + ${ex.a}*${waveCode(wave, `(${base})*1.006`)}`;
  }
  return body;
}

function specToTex(spec, waveOverride) {
  const wave = waveOverride || spec.wave || 'sine';
  const ph = spec.phaseTex || 'f t';
  let arg = ph;
  if (spec.mod) arg = `${ph} + \\frac{${spec.mod.idx}}{2\\pi}\\sin(2\\pi \\cdot ${spec.mod.ratio}\\,${ph})`;
  const parts = spec.partials && spec.partials.length ? spec.partials : [{ h: 1, a: 1 }];
  let body = parts.map((p, i) => {
    const term = waveTex(wave, p.h === 1 ? arg : `${p.h}\\,${arg}`);
    return `${i === 0 ? '' : '+'} ${p.a === 1 ? '' : p.a + '\\,'}${term}`;
  }).join(' ');
  if (spec.detune) body += ` + 0.4\\,${waveTex(wave, `(1+${spec.detune})\\,${arg}`)}`;
  if (spec.fold) body = `\\sin\\!\\left(${spec.fold}\\,(${body})\\right)`;
  if (spec.drive) body = `\\tanh\\!\\left(${spec.drive}\\,(${body})\\right)`;
  let tex = `y = ${body}`;
  if (spec.env) tex += `\\,e^{-${spec.env.k}t}`;
  if ((spec.extras || []).length > 0) tex += ' + \\text{transient}';
  return tex;
}

export function buildFromSpec(spec, waveOverride) {
  return {
    code: specToEquation(spec, waveOverride),
    tex: specToTex(spec, waveOverride),
    hz: spec.hz,
  };
}

const NOUNS = {
  '808': '808', kick: 'Kick', snare: 'Snare', hat: 'Hat', clap: 'Clap', perc: 'Perc', tom: 'Tom',
  rim: 'Rim', cymbal: 'Cymbal', bass: 'Bass', pluck: 'Pluck', synth: 'Synth', lead: 'Lead',
  pad: 'Pad', keys: 'Keys', fx: 'FX',
};
const GROUP_DESC = {
  '808': 'A tuned sub drop with a present transient. Sits low and holds its pitch.',
  kick: 'A fast pitch drop with a click at the front. Short and punchy.',
  snare: 'A tuned body plus noisy texture. Cuts through a mix.',
  hat: 'A dense metallic burst. Short and bright.',
  clap: 'Three tight bursts stacked into one clap.',
  perc: 'A tuned percussion hit with a short tail.',
  tom: 'A pitched drum drop with a rounded tone.',
  rim: 'A short bright ping.',
  cymbal: 'A wide metallic wash with a long tail.',
  bass: 'A low harmonic stack. Full and moving.',
  pluck: 'A bright pluck that decays fast.',
  synth: 'A shapeable synth tone built from harmonics.',
  lead: 'A cutting lead with bright overtones.',
  pad: 'A wide sustained stack with slow movement.',
  keys: 'A clean keyboard tone with a short decay.',
  fx: 'A swept effect tone that moves in pitch.',
};

export function generateFormula({ group, prompt, seed, exclude }) {
  const gid = SOUND_GROUPS.some((g) => g.id === group) ? group : detectGroup(group || prompt || 'synth');
  const parsed = parsePrompt(prompt);
  const excludeSet = new Set(exclude || []);
  let last = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const s = (Number(seed) || 1) + attempt * 7919 + Math.floor(Math.random() * 100000);
    const rng = makeRng(s);
    const spec = buildSpec(gid, parsed, rng);
    const eq = buildFromSpec(spec);
    const sig = signatureOf(eq.code);
    last = finalizeFormula({ group: gid, spec, eq, sig, parsed });
    if (!excludeSet.has(sig) && validateFormulaCode(eq.code)) return last;
  }
  // Guaranteed fresh fallback: add a tiny unique transient
  const bump = r3(0.001 + Math.random() * 0.0009);
  last.spec.extras.push({ kind: 'click', a: bump, m: r3(11 + Math.random()), k: 220 });
  const eq = buildFromSpec(last.spec);
  last.tex = eq.tex; last.code = eq.code; last.equation = eq;
  last.signature = signatureOf(eq.code);
  last.id = `gen-${gid}-${last.signature.slice(0, 6)}`;
  return last;
}

function finalizeFormula({ group, spec, eq, sig, parsed }) {
  const tags = parsed.tags;
  let adj = null;
  for (const t of ['punch', 'hard', 'bright', 'low', 'high', 'long', 'short', 'dark', 'soft', 'noisy', 'wet', 'wide', 'detune']) {
    if (tags.has(t)) { adj = pick(makeRng(hashString(spec.prompt + t + spec.hz)), ADJ[t] || [t]); break; }
  }
  if (!adj) adj = pick(makeRng(hashString(spec.prompt + spec.recipe + sig)), ['Fresh', 'New', 'Clean', 'Bold', 'Loose']);
  const noun = NOUNS[group] || group;
  const f = {
    id: `gen-${group}-${sig.slice(0, 6)}`,
    group, level: 'generated', name: `${adj} ${noun}`, tex: eq.tex, code: eq.code, hz: eq.hz,
    desc: (GROUP_DESC[group] || GROUP_DESC.synth) + (spec.prompt ? ` Prompt: “${spec.prompt}”.` : ''),
    tags: spec.tags || [], spec, signature: sig, tone: toneDefaults(group, tags), prompt: spec.prompt || '',
    harsh: !!spec.fold || !!spec.drive,
  };
  f.equation = eq;
  return f;
}

// Default tone for the 30 built-in equations (keeps the old sound)
export function defaultTone() {
  return {
    attack: 0.004, decay: 0, sustain: 1, release: 0.04, pitch: 0, glide: 0,
    cutoff: 20000, resonance: 0.7, drive: 0, delay: 0, reverb: 0,
    length: 1.75, pan: 0, width: 0, velocity: 0.8,
  };
}

const PRE = 'const sin=Math.sin,cos=Math.cos,tan=Math.tan,asin=Math.asin,acos=Math.acos,atan=Math.atan,'
  + 'tanh=Math.tanh,exp=Math.exp,ln=Math.log,abs=Math.abs,sign=Math.sign,floor=Math.floor,ceil=Math.ceil,'
  + 'round=Math.round,sqrt=Math.sqrt,pow=Math.pow,max=Math.max,min=Math.min,PI=Math.PI,TAU=2*Math.PI;';

export function compileFormula(code) {
  return new Function('t', 'f', '"use strict";' + PRE + 'return (' + code + ');');
}

export function validateFormulaCode(code) {
  try {
    const fn = compileFormula(code);
    return Number.isFinite(fn(0.01, 220)) && Number.isFinite(fn(0.02, 220));
  } catch (err) { return false; }
}
