// Mathlow offline DSP: equation compiler, safety analysis (octave shift) and WAV export.
// The offline renderer mirrors the audio worklet: same equation compiler, same tone controls,
// same high-pass, low-pass clamp, soft limiter and effects, so the exported WAV matches the mix.
// Pure module: no DOM, no Web Audio.

const PRE = 'const sin=Math.sin,cos=Math.cos,tan=Math.tan,asin=Math.asin,acos=Math.acos,atan=Math.atan,'
  + 'tanh=Math.tanh,exp=Math.exp,ln=Math.log,abs=Math.abs,sign=Math.sign,floor=Math.floor,ceil=Math.ceil,'
  + 'round=Math.round,sqrt=Math.sqrt,pow=Math.pow,max=Math.max,min=Math.min,PI=Math.PI,TAU=2*Math.PI;';

export function compile(code) {
  return new Function('t', 'f', '"use strict";' + PRE + 'return (' + code + ');');
}

// ───────────── FFT ─────────────
function fftMag(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + half] * cr - im[i + k + half] * ci;
        const vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  const mag = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
  return mag;
}

// Ratio of the strongest partial above `cutoff` to the strongest partial overall.
function highPartialRatio(fn, f, sr, N, cutoff) {
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  let mean = 0;
  for (let n = 0; n < N; n++) {
    let v = fn(n / sr, f);
    if (!(v > -1e6 && v < 1e6)) v = 0;
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (N - 1));
    re[n] = v * w;
    mean += re[n];
  }
  mean /= N;
  for (let n = 0; n < N; n++) re[n] -= mean;
  const mag = fftMag(re, im);
  let max = 0;
  let hi = 0;
  for (let k = 1; k < mag.length; k++) {
    const freq = (k * sr) / N;
    const m = mag[k];
    if (freq < 20) continue;
    if (m > max) max = m;
    if (freq > cutoff && m > hi) hi = m;
  }
  return max > 0 ? hi / max : 0;
}

export const SAFE_LOW = 40;
export const SAFE_HIGH = 4000;
export const CUT_OFF_HZ = 8000;
export const HI_RATIO_LIMIT = 0.01;

// Pick the final playback pitch and the octave shift needed to keep every strong
// partial under 8 kHz and the pitch inside the 40 Hz – 4 kHz safe band.
export function analyzeSafety(entry) {
  const base = entry.hz;
  let f = base;
  let shift = 0;

  if (f > SAFE_HIGH) {
    const k = Math.ceil(Math.log2(f / SAFE_HIGH));
    f /= 2 ** k;
    shift += k;
  }
  if (f < SAFE_LOW) {
    const k = Math.ceil(Math.log2(SAFE_LOW / f));
    f *= 2 ** k;
    shift -= k;
  }

  let fn;
  try { fn = compile(entry.code); } catch (err) { return { base, freq: f, shift, harshAuto: false, hiRatio: 0, bad: true }; }

  const SR = 48000;
  const N = 4096;
  let ratio = highPartialRatio(fn, f, SR, N, CUT_OFF_HZ);
  let guard = 0;
  while (ratio > HI_RATIO_LIMIT && guard < 6) {
    const next = f / 2;
    if (next < SAFE_LOW) break;
    f = next;
    shift++;
    guard++;
    ratio = highPartialRatio(fn, f, SR, N, CUT_OFF_HZ);
  }
  return { base, freq: f, shift, harshAuto: ratio > HI_RATIO_LIMIT, hiRatio: ratio, bad: false };
}

// ───────────── shared tone defaults ─────────────
export const DEF_TONE = {
  attack: 0.004, decay: 0, sustain: 1, release: 0.04, pitch: 0, glide: 0,
  cutoff: 20000, resonance: 0.7, drive: 0, delay: 0, reverb: 0,
  length: 1.75, pan: 0, width: 0, velocity: 0.8,
};
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function normTone(t) {
  const o = {};
  for (const k of Object.keys(DEF_TONE)) o[k] = num(t && t[k], DEF_TONE[k]);
  o.attack = clamp(o.attack, 0.0005, 2);
  o.decay = clamp(o.decay, 0, 3);
  o.sustain = clamp(o.sustain, 0, 1);
  o.release = clamp(o.release, 0.005, 2);
  o.pitch = clamp(o.pitch, -36, 36);
  o.glide = clamp(o.glide, 0, 2);
  o.cutoff = clamp(o.cutoff, 40, 20000);
  o.resonance = clamp(o.resonance, 0.3, 24);
  o.drive = clamp(o.drive, 0, 1);
  o.delay = clamp(o.delay, 0, 0.85);
  o.reverb = clamp(o.reverb, 0, 0.85);
  o.length = clamp(o.length, 0.1, 8);
  o.pan = clamp(o.pan, -1, 1);
  o.width = clamp(o.width, 0, 1);
  o.velocity = clamp(o.velocity, 0, 1);
  return o;
}

// ───────────── WAV export ─────────────
function designHP(sr) {
  const f0 = 20, Q = 0.7071;
  const w0 = (2 * Math.PI * f0) / sr;
  const alpha = Math.sin(w0) / (2 * Q);
  const c = Math.cos(w0);
  const a0 = 1 + alpha;
  return {
    b0: (1 + c) / 2 / a0, b1: -(1 + c) / a0, b2: (1 + c) / 2 / a0,
    a1: (-2 * c) / a0, a2: (1 - alpha) / a0,
    x1: 0, x2: 0, y1: 0, y2: 0,
  };
}

function designFIR(sr) {
  const N = 201, M = (N - 1) / 2, fc = 7650;
  const h = new Float32Array(N);
  let sum = 0;
  for (let k = 0; k < N; k++) {
    const x = k - M;
    const s = x === 0 ? (2 * fc) / sr : Math.sin((2 * Math.PI * fc * x) / sr) / (Math.PI * x);
    const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * k) / (N - 1)) + 0.08 * Math.cos((4 * Math.PI * k) / (N - 1));
    h[k] = s * w;
    sum += h[k];
  }
  for (let k = 0; k < N; k++) h[k] /= sum;
  return h;
}

function encodeWav(samplesL, samplesR, sr) {
  const n = samplesL.length;
  const ch = samplesR ? 2 : 1;
  const dataBytes = n * ch * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const dv = new DataView(buf);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);        // PCM
  dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * ch * 2, true);
  dv.setUint16(32, ch * 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, dataBytes, true);
  let off = 44;
  const put = (v) => {
    v = Math.max(-1, Math.min(1, v));
    dv.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    off += 2;
  };
  for (let i = 0; i < n; i++) {
    put(samplesL[i]);
    if (ch === 2) put(samplesR[i]);
  }
  return new Uint8Array(buf);
}

// rows: [{ code, f, gain, steps, mute, vel?, pitch?, accent?, tone? }]
export function renderPatternWav(rows, bpm, swing, masterGain, bars = 2, sr = 44100) {
  const stepDur = 60 / bpm / 4;
  const bodySec = 16 * bars * stepDur;
  let maxTail = 0.6;
  for (const r of rows) {
    const tone = normTone(r.tone);
    maxTail = Math.max(maxTail, stepDur * tone.length + tone.release + (tone.delay > 0 ? stepDur * 3 * 2 : 0));
  }
  const total = Math.ceil((bodySec + maxTail + 0.6) * sr);
  const mixL = new Float32Array(total);
  const mixR = new Float32Array(total);
  const CEIL = 0.5, KNEE = 0.7 * CEIL;

  const compiled = rows.map((r) => ({ ...r, tone: normTone(r.tone), fn: compile(r.code) }));

  for (let s = 0; s < 16 * bars; s++) {
    const si = s % 16;
    const delayS = si % 2 === 1 ? swing * 0.45 * stepDur : 0;
    for (const r of compiled) {
      if (r.mute || !r.steps[si]) continue;
      const tone = r.tone;
      const stepPitch = r.pitch && r.pitch[si] ? r.pitch[si] : 0;
      const velMul = r.vel && r.vel[si] != null ? clamp(r.vel[si], 0, 1) : 1;
      const accent = r.accent && r.accent[si] ? 1.45 : 1;
      const gain = r.gain * velMul * accent;
      const f = r.f * Math.pow(2, (tone.pitch + stepPitch) / 12);
      const gateSec = stepDur * tone.length;
      const voiceSec = gateSec + tone.release;
      const start = Math.round((s * stepDur + delayS) * sr);
      const len = Math.round(voiceSec * sr);
      const pan = clamp(tone.pan + (si % 2 ? tone.width : -tone.width), -1, 1);
      const gl = pan <= 0 ? 1 : 1 - pan;
      const gr = pan >= 0 ? 1 : 1 + pan;
      const useFlt = tone.cutoff < 18000;
      const fltF = 2 * Math.sin(Math.PI * Math.min(tone.cutoff, sr * 0.45) / sr);
      const fltQ = 1 / tone.resonance;
      let low = 0, band = 0;
      for (let n = 0; n < len; n++) {
        const idx = start + n;
        if (idx >= total) break;
        const t = n / sr;
        const fNow = f; // offline renderer has no previous-note memory, so glide stays on the note pitch
        let y = r.fn(t, fNow);
        if (!(y > -9 && y < 9)) y = y !== y ? 0 : (y > 0 ? 9 : -9);
        if (tone.drive > 0) y = Math.tanh(y * (1 + 8 * tone.drive)) / (1 + 2 * tone.drive);
        if (useFlt) {
          const l2 = low + fltF * band;
          const high = y - l2 - fltQ * band;
          band += fltF * high;
          low = l2;
          y = low;
        }
        let env;
        const a = tone.attack, d = tone.decay, sus = tone.sustain, rel = tone.release;
        if (t < a) env = t / a;
        else if (d > 0 && t < a + d) env = 1 - (1 - sus) * ((t - a) / d);
        else if (t < gateSec) env = sus;
        else env = sus * Math.max(0, 1 - (t - gateSec) / rel);
        y *= env * gain;
        mixL[idx] += y * gl;
        mixR[idx] += y * gr;
      }
    }
  }

  // ── effects sends (same as the worklet) ──
  let dSend = 0, rSend = 0;
  for (const r of compiled) {
    if (r.mute) continue;
    dSend = Math.max(dSend, r.tone.delay);
    rSend = Math.max(r.tone.reverb, rSend);
  }
  const fxL = new Float32Array(total);
  const fxR = new Float32Array(total);
  if (dSend > 0) {
    const dl = Math.max(64, Math.round(stepDur * 3 * sr));
    const dL = new Float32Array(total), dR = new Float32Array(total);
    const bufL = new Float32Array(dl), bufR = new Float32Array(dl);
    let pos = 0;
    for (let i = 0; i < total; i++) {
      const rdL = bufL[pos], rdR = bufR[pos];
      bufL[pos] = mixL[i] + rdR * 0.35;
      bufR[pos] = mixR[i] * 0.4 + rdL * 0.35;
      pos = (pos + 1) % dl;
      dL[i] = rdL * dSend; dR[i] = rdR * dSend;
    }
    for (let i = 0; i < total; i++) { fxL[i] += dL[i]; fxR[i] += dR[i]; }
  }
  if (rSend > 0) {
    const mk = (n) => new Float32Array(Math.max(1, Math.round(n * sr / 44100)));
    const combs = [[mk(1116), mk(1188), mk(1277), mk(1356)], [mk(1133), mk(1205), mk(1294), mk(1373)]];
    const aps = [[mk(556), mk(441)], [mk(573), mk(458)]];
    for (let chI = 0; chI < 2; chI++) {
      const pos = [0, 0, 0, 0], apos = [0, 0], damp = [0, 0, 0, 0];
      const src = chI === 0 ? mixL : mixR;
      const src2 = chI === 0 ? fxL : fxR;
      const out = chI === 0 ? fxL : fxR;
      const cbufs = combs[chI], abufs = aps[chI];
      for (let i = 0; i < total; i++) {
        const input = (src[i] + src2[i]) * 0.25;
        let acc = 0;
        for (let c = 0; c < 4; c++) {
          const buf = cbufs[c];
          const o = buf[pos[c]];
          damp[c] = o * 0.7 + damp[c] * 0.3;
          buf[pos[c]] = input + damp[c] * 0.8;
          pos[c] = (pos[c] + 1) % buf.length;
          acc += o;
        }
        let v = acc;
        for (let a = 0; a < 2; a++) {
          const buf = abufs[a];
          const bo = buf[apos[a]];
          const o = -v + bo;
          buf[apos[a]] = v + bo * 0.5;
          apos[a] = (apos[a] + 1) % buf.length;
          v = o;
        }
        out[i] += v * rSend * 0.7;
      }
    }
  }

  // ── safety chain + master, same order as the worklet ──
  const hpL = designHP(sr), hpR = designHP(sr);
  const fir = designFIR(sr);
  const N = fir.length;
  const bufL = new Float32Array(N), bufR = new Float32Array(N);
  let pos = 0;
  const outL = new Float32Array(total), outR = new Float32Array(total);
  const lim = (acc) => {
    const a = acc < 0 ? -acc : acc;
    if (a <= KNEE) return acc;
    return (acc < 0 ? -1 : 1) * (KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE)));
  };
  for (let i = 0; i < total; i++) {
    const xL = mixL[i] + fxL[i];
    const xR = mixR[i] + fxR[i];
    const yL = hpL.b0 * xL + hpL.b1 * hpL.x1 + hpL.b2 * hpL.x2 - hpL.a1 * hpL.y1 - hpL.a2 * hpL.y2;
    hpL.x2 = hpL.x1; hpL.x1 = xL; hpL.y2 = hpL.y1; hpL.y1 = yL;
    const yR = hpR.b0 * xR + hpR.b1 * hpR.x1 + hpR.b2 * hpR.x2 - hpR.a1 * hpR.y1 - hpR.a2 * hpR.y2;
    hpR.x2 = hpR.x1; hpR.x1 = xR; hpR.y2 = hpR.y1; hpR.y1 = yR;
    bufL[pos] = yL; bufR[pos] = yR;
    let accL = 0, accR = 0, p = pos;
    for (let k = 0; k < N; k++) { accL += fir[k] * bufL[p]; accR += fir[k] * bufR[p]; p--; if (p < 0) p += N; }
    pos = (pos + 1) % N;
    outL[i] = lim(accL) * masterGain;
    outR[i] = lim(accR) * masterGain;
  }

  // short fade-out at the very end to avoid a click
  const fade = Math.min(total, Math.round(0.03 * sr));
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    outL[total - 1 - i] *= k;
    outR[total - 1 - i] *= k;
  }

  return { wav: encodeWav(outL, outR, sr), seconds: total / sr };
}
