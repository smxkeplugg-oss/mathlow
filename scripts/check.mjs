// Local sanity checks for Mathlow. Run: node scripts/check.mjs
import { LIBRARY, LEVELS, SOUND_GROUPS, generateFormula, validateFormulaCode, detectGroup, buildFromSpec, signatureOf } from '../js/library.js';
import { analyzeSafety, renderPatternWav } from '../js/dsp.js';

let failed = 0;
const check = (name, ok, detail) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) failed++;
};

check('30 built-in equations', LIBRARY.length === 30, String(LIBRARY.length));
check('10 simple / 10 medium / 10 hard', LEVELS.every((l) => LIBRARY.filter((e) => e.level === l.id).length === 10));
const safe = LIBRARY.map((e) => analyzeSafety(e));
check('all built-in equations compile and analyze', safe.every((s) => !s.bad));
check('all built-in frequencies stay in the safe band', safe.every((s) => s.freq >= 40 && s.freq <= 4000));

const sigs = new Set();
let bad = 0;
for (const g of SOUND_GROUPS) {
  for (const prompt of ['', 'deep long', 'bright short', 'tight punchy', 'dark warm', 'hard gritty', 'wide wet']) {
    const f = generateFormula({ group: g.id, prompt, seed: 99, exclude: [...sigs] });
    sigs.add(f.signature);
    if (!validateFormulaCode(f.code)) bad++;
  }
}
check('generator makes unique, valid formulas for every group and detail', bad === 0 && sigs.size === SOUND_GROUPS.length * 7, `${sigs.size} formulas`);
check('same prompt twice gives different formulas',
  generateFormula({ group: '808', prompt: 'deep long 808', seed: 1 }).signature !==
  generateFormula({ group: '808', prompt: 'deep long 808', seed: 2 }).signature);
check('unknown instrument words map to a group', detectGroup('cowbell') === 'perc' && detectGroup('guitar') === 'pluck', detectGroup('flute'));

const g = generateFormula({ group: 'bass', prompt: 'hard bright', seed: 5 });
const spec = JSON.parse(JSON.stringify(g.spec));
check('waveform tweak rebuilds a valid formula', validateFormulaCode(buildFromSpec(spec, 'tri').code));
check('signature is stable', signatureOf(g.code) === g.signature);

const rows = [
  { code: LIBRARY.find((e) => e.id === 'pluck').code, f: 329.63, gain: 0.5, steps: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], mute: false, tone: { delay: 0.2, reverb: 0.2, pan: 0.2, cutoff: 4000, drive: 0.2 } },
  { code: g.code, f: g.hz, gain: 0.6, steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], mute: false, pitch: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, -2, 0, 0, 0], vel: [1, 1, 1, 1, 0.5, 1, 1, 1, 1, 1, 1, 1, 0.7, 1, 1, 1], accent: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], tone: {} },
];
const { wav, seconds } = renderPatternWav(rows, 120, 0.2, 0.7, 1);
const dv = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
let peak = 0;
for (let i = 44; i + 1 < wav.length; i += 2) {
  const v = Math.abs(dv.getInt16(i, true)) / 32768;
  if (v > peak) peak = v;
}
check('WAV export renders a stereo RIFF file', String.fromCharCode(...wav.slice(0, 4)) === 'RIFF' && dv.getUint16(22, true) === 2, `${seconds.toFixed(2)} s, ${wav.length} bytes`);
check('WAV stays under the -6 dBFS ceiling (-0.5 linear)', peak <= 0.501, 'peak ' + peak.toFixed(3));

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
