// Mathlow audio worklet: per-sample synthesis from equations, step sequencer clock,
// tone controls (ADSR, filter, drive, glide, pan, delay, reverb) and the output safety chain
// (20 Hz high-pass, 8 kHz low-pass clamp, soft limiter at -6 dBFS).

const PRE = 'const sin=Math.sin,cos=Math.cos,tan=Math.tan,asin=Math.asin,acos=Math.acos,atan=Math.atan,'
  + 'tanh=Math.tanh,exp=Math.exp,ln=Math.log,abs=Math.abs,sign=Math.sign,floor=Math.floor,ceil=Math.ceil,'
  + 'round=Math.round,sqrt=Math.sqrt,pow=Math.pow,max=Math.max,min=Math.min,PI=Math.PI,TAU=2*Math.PI;';

function makeFn(code) {
  const fn = new Function('t', 'f', '"use strict";' + PRE + 'return (' + code + ');');
  fn(0.01, 220);
  return fn;
}

const DEF_TONE = {
  attack: 0.004, decay: 0, sustain: 1, release: 0.04, pitch: 0, glide: 0,
  cutoff: 20000, resonance: 0.7, drive: 0, delay: 0, reverb: 0,
  length: 1.75, pan: 0, width: 0, velocity: 0.8,
};
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function normTone(t) {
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

// Linear-phase windowed-sinc low-pass: passband to ~7.4 kHz, stopband from ~8.2 kHz.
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

// Lightweight stereo delay + Schroeder reverb sends.
function makeFx(sr, delayTimeFrames) {
  const len = Math.max(64, Math.round(delayTimeFrames));
  const rev = (n) => new Float32Array(Math.max(1, Math.round(n * sr / 44100)));
  return {
    delayL: new Float32Array(len), delayR: new Float32Array(len), dpos: 0, fb: 0.35,
    combL: [rev(1116), rev(1188), rev(1277), rev(1356)], combR: [rev(1133), rev(1205), rev(1294), rev(1373)],
    cpos: [0, 0, 0, 0], cposR: [0, 0, 0, 0], dampL: [0, 0, 0, 0], dampR: [0, 0, 0, 0],
    apL: [rev(556), rev(441)], apR: [rev(573), rev(458)], aposL: [0, 0], aposR: [0, 0],
  };
}

const CEIL = 0.5;          // -6 dBFS
const KNEE = 0.7 * CEIL;   // linear below this, soft above

class MathlowProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sr = sampleRate;
    this.playing = false;
    this.bpm = 120;
    this.swing = 0;          // 0..1
    this.rows = [];
    this.fxSend = { delay: 0, reverb: 0 };
    this.stepIndex = 0;
    this.nextStepFrame = 0;
    this.voices = [];
    this.frame = 0;
    this.stopFade = 0;
    this.stopFadeLen = 1;
    this.hpL = designHP(this.sr);
    this.hpR = designHP(this.sr);
    this.fir = designFIR(this.sr);
    this.firBufL = new Float32Array(this.fir.length);
    this.firBufR = new Float32Array(this.fir.length);
    this.firPos = 0;
    this.needStereo = false;
    this.fx = makeFx(this.sr, 0.2 * this.sr);
    this.port.onmessage = (e) => this.onMessage(e.data);
    this.port.postMessage({ type: 'ready', sr: this.sr });
  }

  onMessage(m) {
    if (!m) return;
    switch (m.type) {
      case 'config': {
        const rows = [];
        let stereo = false;
        let dSend = 0, rSend = 0;
        for (const r of m.rows || []) {
          try {
            const tone = normTone(r.tone);
            if (tone.pan !== 0 || tone.width > 0) stereo = true;
            dSend = Math.max(dSend, r.mute ? 0 : tone.delay);
            rSend = Math.max(rSend, r.mute ? 0 : tone.reverb);
            rows.push({
              fn: makeFn(r.code), f: r.f, gain: r.gain, steps: r.steps, mute: !!r.mute,
              vel: r.vel || null, pitch: r.pitch || null, accent: r.accent || null, tone,
            });
          } catch (err) {
            // skip a broken equation, keep the rest playing
          }
        }
        this.rows = rows;
        this.bpm = num(m.bpm, 120);
        this.swing = num(m.swing, 0);
        this.fxSend = { delay: dSend, reverb: rSend };
        if (dSend > 0 || rSend > 0) stereo = true;
        const stepDurFrames = (60 / Math.max(20, this.bpm) / 4) * this.sr;
        if (this.fx && Math.round(stepDurFrames * 3) !== this.fx.delayL.length) {
          const old = this.fx;
          this.fx = makeFx(this.sr, stepDurFrames * 3);
          this.fx.cpos = old.cpos; this.fx.cposR = old.cposR; this.fx.aposL = old.aposL; this.fx.aposR = old.aposR;
        }
        this.needStereo = stereo;
        break;
      }
      case 'play': {
        this.playing = true;
        this.stopFade = 0;
        this.stepIndex = 0;
        this.nextStepFrame = this.frame + Math.round(0.03 * this.sr);
        break;
      }
      case 'stop': {
        this.playing = false;
        this.stopFade = Math.max(1, Math.round(0.02 * this.sr));
        this.stopFadeLen = this.stopFade;
        break;
      }
      case 'audition': {
        try {
          const tone = normTone(m.tone);
          const start = this.frame + 64;
          const freq = m.f * Math.pow(2, tone.pitch / 12);
          const gate = Math.round((m.len || 0.95) * this.sr);
          const total = gate + Math.round(tone.release * this.sr);
          this.voices.push({
            fn: makeFn(m.code), f: freq, fFrom: freq, gain: m.gain, start, end: start + total,
            gate: start + gate, tone, pan: tone.pan, flt: { low: 0, band: 0 },
          });
          if (tone.pan !== 0 || tone.width > 0 || tone.delay > 0 || tone.reverb > 0) this.needStereo = true;
          this.fxSend = { delay: Math.max(this.fxSend.delay, tone.delay), reverb: Math.max(this.fxSend.reverb, tone.reverb) };
        } catch (err) { /* ignore */ }
        break;
      }
      case 'panic': {
        this.playing = false;
        this.voices = [];
        this.stopFade = 0;
        break;
      }
      default: break;
    }
  }

  process(inputs, outputs) {
    const out = outputs[0];
    const L = out[0];
    const R = out[1] || out[0];
    const n = L.length;
    const sr = this.sr;
    const stepDur = (60 / Math.max(20, this.bpm) / 4) * sr;
    const fir = this.fir;
    const N = fir.length;
    const stereo = this.needStereo;

    for (let i = 0; i < n; i++) {
      const fr = this.frame;

      // ── sequencer clock ──
      if (this.playing && fr >= this.nextStepFrame) {
        const base = Math.max(fr, this.nextStepFrame);
        const si = this.stepIndex;
        const swingDelay = (si % 2 === 1) ? this.swing * 0.45 * stepDur : 0;
        for (let r = 0; r < this.rows.length; r++) {
          const row = this.rows[r];
          if (row.mute || !row.steps[si]) continue;
          const tone = row.tone;
          const stepPitch = row.pitch && row.pitch[si] ? row.pitch[si] : 0;
          const velMul = row.vel && row.vel[si] != null ? clamp(row.vel[si], 0, 1) : 1;
          const accent = row.accent && row.accent[si] ? 1.45 : 1;
          const freq = row.f * Math.pow(2, (tone.pitch + stepPitch) / 12);
          const gateFrames = Math.round(stepDur * tone.length);
          const total = gateFrames + Math.round(tone.release * sr);
          const s0 = Math.round(base + swingDelay);
          const pan = clamp(tone.pan + (si % 2 ? tone.width : -tone.width), -1, 1);
          this.voices.push({
            fn: row.fn, f: freq, fFrom: freq, gain: row.gain * velMul * accent,
            start: s0, end: s0 + total, gate: s0 + gateFrames, tone, pan, flt: { low: 0, band: 0 },
          });
        }
        this.port.postMessage({ type: 'step', step: si });
        this.stepIndex = (si + 1) % 16;
        this.nextStepFrame += stepDur;
      }

      // ── voices ──
      let xl = 0, xr = 0;
      for (let v = 0; v < this.voices.length; v++) {
        const vo = this.voices[v];
        if (fr < vo.start || fr >= vo.end) continue;
        const tone = vo.tone;
        const t = (fr - vo.start) / sr;
        let fNow = vo.f;
        if (tone.glide > 0) fNow = vo.fFrom * Math.pow(vo.f / vo.fFrom, Math.min(1, t / tone.glide));
        let y = vo.fn(t, fNow);
        if (!(y > -9 && y < 9)) y = y !== y ? 0 : (y > 0 ? 9 : -9);
        if (tone.drive > 0) y = Math.tanh(y * (1 + 8 * tone.drive)) / (1 + 2 * tone.drive);
        if (tone.cutoff < 18000) {
          const f = 2 * Math.sin(Math.PI * Math.min(tone.cutoff, sr * 0.45) / sr);
          const q = 1 / tone.resonance;
          const low = vo.flt.low + f * vo.flt.band;
          const high = y - low - q * vo.flt.band;
          vo.flt.low = low; vo.flt.band = vo.flt.band + f * high;
          y = low;
        }
        // ADSR envelope
        const a = tone.attack, d = tone.decay, s = tone.sustain, r = tone.release;
        let env;
        const gateT = (vo.gate - vo.start) / sr;
        if (t < a) env = t / a;
        else if (d > 0 && t < a + d) env = 1 - (1 - s) * ((t - a) / d);
        else if (t < gateT) env = s;
        else env = s * Math.max(0, 1 - (t - gateT) / r);
        y *= env * vo.gain;
        const p = vo.pan;
        const gl = p <= 0 ? 1 : 1 - p;
        const gr = p >= 0 ? 1 : 1 + p;
        xl += y * gl;
        xr += y * gr;
      }

      // ── stop fade ──
      if (this.stopFade > 0) {
        const k = this.stopFade / this.stopFadeLen;
        xl *= k; xr *= k;
        this.stopFade--;
        if (this.stopFade === 0) this.voices = [];
      }

      // ── delay + reverb sends ──
      if (this.fx && (this.fxSend.delay > 0 || this.fxSend.reverb > 0)) {
        const fx = this.fx;
        const dl = this.fxSend.delay, rv = this.fxSend.reverb;
        let dlOut = 0, drOut = 0;
        if (dl > 0) {
          const rd = fx.delayL[fx.dpos];
          const rd2 = fx.delayR[fx.dpos];
          fx.delayL[fx.dpos] = xl + rd2 * fx.fb;   // ping-pong cross feedback
          fx.delayR[fx.dpos] = xr * 0.4 + rd * fx.fb;
          fx.dpos = (fx.dpos + 1) % fx.delayL.length;
          dlOut = rd * dl; drOut = rd2 * dl;
        }
        let rl = 0, rr = 0;
        if (rv > 0) {
          const inL = (xl + dlOut) * 0.25, inR = (xr + drOut) * 0.25;
          const combOut = (combs, pos, damp, input) => {
            let acc = 0;
            for (let c = 0; c < combs.length; c++) {
              const buf = combs[c];
              const outv = buf[pos[c]];
              damp[c] = outv * 0.7 + damp[c] * 0.3;
              buf[pos[c]] = input + damp[c] * 0.8;
              pos[c] = (pos[c] + 1) % buf.length;
              acc += outv;
            }
            return acc;
          };
          const cL = combOut(fx.combL, fx.cpos, fx.dampL, inL);
          const cR = combOut(fx.combR, fx.cposR, fx.dampR, inR);
          const ap = (bufs, pos, input) => {
            let v = input;
            for (let a = 0; a < bufs.length; a++) {
              const buf = bufs[a];
              const bo = buf[pos[a]];
              const o = -v + bo;
              buf[pos[a]] = v + bo * 0.5;
              pos[a] = (pos[a] + 1) % buf.length;
              v = o;
            }
            return v;
          };
          rl = ap(fx.apL, fx.aposL, cL) * rv * 0.7;
          rr = ap(fx.apR, fx.aposR, cR) * rv * 0.7;
        }
        xl = xl + dlOut + rl;
        xr = xr + drOut + rr;
      }

      // ── safety chain: 20 Hz high-pass, 8 kHz low-pass clamp, limiter at -6 dBFS ──
      if (!stereo) {
        const hp = this.hpL;
        const y0 = hp.b0 * xl + hp.b1 * hp.x1 + hp.b2 * hp.x2 - hp.a1 * hp.y1 - hp.a2 * hp.y2;
        hp.x2 = hp.x1; hp.x1 = xl; hp.y2 = hp.y1; hp.y1 = y0;
        const buf = this.firBufL;
        buf[this.firPos] = y0;
        let acc = 0, p = this.firPos;
        for (let k = 0; k < N; k++) { acc += fir[k] * buf[p]; p--; if (p < 0) p += N; }
        this.firPos = (this.firPos + 1) % N;
        let o;
        const a = acc < 0 ? -acc : acc;
        if (a <= KNEE) o = acc;
        else o = (acc < 0 ? -1 : 1) * (KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE)));
        L[i] = o; R[i] = o;
      } else {
        const hpL = this.hpL, hpR = this.hpR;
        const yL = hpL.b0 * xl + hpL.b1 * hpL.x1 + hpL.b2 * hpL.x2 - hpL.a1 * hpL.y1 - hpL.a2 * hpL.y2;
        hpL.x2 = hpL.x1; hpL.x1 = xl; hpL.y2 = hpL.y1; hpL.y1 = yL;
        const yR = hpR.b0 * xr + hpR.b1 * hpR.x1 + hpR.b2 * hpR.x2 - hpR.a1 * hpR.y1 - hpR.a2 * hpR.y2;
        hpR.x2 = hpR.x1; hpR.x1 = xr; hpR.y2 = hpR.y1; hpR.y1 = yR;
        const bufL = this.firBufL, bufR = this.firBufR;
        bufL[this.firPos] = yL; bufR[this.firPos] = yR;
        let accL = 0, accR = 0, p = this.firPos;
        for (let k = 0; k < N; k++) { accL += fir[k] * bufL[p]; accR += fir[k] * bufR[p]; p--; if (p < 0) p += N; }
        this.firPos = (this.firPos + 1) % N;
        let oL, oR;
        let a = accL < 0 ? -accL : accL;
        if (a <= KNEE) oL = accL;
        else oL = (accL < 0 ? -1 : 1) * (KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE)));
        a = accR < 0 ? -accR : accR;
        if (a <= KNEE) oR = accR;
        else oR = (accR < 0 ? -1 : 1) * (KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE)));
        L[i] = oL; R[i] = oR;
      }
      this.frame++;
    }

    if (this.voices.length) {
      const fr = this.frame;
      this.voices = this.voices.filter((v) => v.end > fr);
    }
    return true;
  }
}

registerProcessor('mathlow-processor', MathlowProcessor);
