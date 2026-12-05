/* 离线音色烘焙：中性 SAPI 渲染 -> 每个语音包独立的音高/EQ/合唱/饱和/颤音处理 -> voices/{packId}/{key}.mp3
   运行：node _bake_packs.mjs （依赖 .shots/wav/*.wav 与 @breezystack/lamejs） */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'fs';
const { Mp3Encoder } = await import('@breezystack/lamejs');
const SR = 16000;

const RECIPES = {
  xiaoxiao: { spd: 1.06, lp: 8200, hs: .26, hp: 70,  ch: { d: .10, ms: 17, hz: .6,  mod: 2 },   sat: 0,   vib: null },
  xiaoyi:   { spd: 1.18, lp: 8500, hs: .30, hp: 90,  ch: { d: .16, ms: 21, hz: .9,  mod: 3 },   sat: 0,   vib: { hz: 5.5, amp: .006 } },
  xiaochen: { spd: 1.00, lp: 6200, hs: .04, hp: 60,  ch: { d: .05, ms: 15, hz: .5,  mod: 1.5 }, sat: 0,   vib: null },
  xiaorui:  { spd: .94,  lp: 5600, hs: 0,   hp: 60,  ch: { d: .10, ms: 19, hz: .4,  mod: 2 },   sat: .12, vib: null },
  yunxi:    { spd: .88,  lp: 6800, hs: .14, hp: 100, ch: { d: .15, ms: 23, hz: .7,  mod: 3 },   sat: .10, vib: null },
  yunyang:  { spd: .82,  lp: 5200, hs: 0,   hp: 110, ch: { d: .10, ms: 13, hz: .5,  mod: 1.5 }, sat: .28, vib: null },
  yunjian:  { spd: .76,  lp: 4400, hs: 0,   hp: 90,  ch: { d: .20, ms: 27, hz: .45, mod: 3.5 }, sat: .40, vib: null },
  yunze:    { spd: .70,  lp: 4000, hs: 0,   hp: 80,  ch: { d: .22, ms: 31, hz: .35, mod: 4 },   sat: .30, vib: null },
  yunxia:   { spd: 1.26, lp: 8000, hs: .22, hp: 120, ch: { d: .12, ms: 16, hz: 1.1, mod: 2 },   sat: 0,   vib: { hz: 6, amp: .004 } },
  xiaobei:  { spd: 1.12, lp: 7600, hs: .24, hp: 85,  ch: { d: .15, ms: 20, hz: 1.3, mod: 3 },   sat: .08, vib: { hz: 7, amp: .014 } }
};

function readWav(file) {
  const b = readFileSync(file);
  const di = b.indexOf(Buffer.from('data')) + 8;
  const n = (b.length - di) >> 1;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b.readInt16LE(di + i * 2) / 32768;
  return out;
}
const pole = fc => 1 - Math.exp(-2 * Math.PI * fc / SR);

function dsp(x, r) {
  // 1) 去直流/低频隆隆
  let y = new Float32Array(x.length);
  if (r.hp) {
    const a = pole(r.hp); let prevIn = 0, prevOut = 0;
    for (let i = 0; i < x.length; i++) { const v = x[i]; prevOut = (1 - a) * (prevOut + v - prevIn); prevIn = v; y[i] = prevOut; }
  } else y.set(x);
  // 2) 变速变调（含颤音调制）
  const nOut = Math.max(1, Math.floor(y.length / r.spd));
  const z = new Float32Array(nOut);
  let pos = 0;
  for (let j = 0; j < nOut; j++) {
    const step = r.vib ? r.spd * (1 + r.vib.amp * Math.sin(2 * Math.PI * r.vib.hz * j / SR)) : r.spd;
    const i0 = Math.floor(pos), fr = pos - i0;
    const a = y[i0] || 0, b = y[i0 + 1] !== undefined ? y[i0 + 1] : a;
    z[j] = a + (b - a) * fr;
    pos += step;
    if (pos >= y.length - 1) { for (let k = j + 1; k < nOut; k++) z[k] = 0; break; }
  }
  // 3) 低通（胸腔/沉稳感）
  if (r.lp) { const a = pole(r.lp); let acc = 0; for (let i = 0; i < z.length; i++) { acc += a * (z[i] - acc); z[i] = acc; } }
  // 4) 高频搁架（明亮/甜美）
  if (r.hs) { const a = pole(2600); let acc = 0; for (let i = 0; i < z.length; i++) { acc += a * (z[i] - acc); z[i] = z[i] + r.hs * (z[i] - acc); } }
  // 5) 合唱/双轨（厚度）
  if (r.ch && r.ch.d) {
    const base = Math.round(r.ch.ms * SR / 1000), mod = r.ch.mod * SR / 1000;
    const out = new Float32Array(z.length);
    for (let i = 0; i < z.length; i++) {
      const d = base + mod * Math.sin(2 * Math.PI * r.ch.hz * i / SR);
      const p = i - d, i0 = Math.floor(p), fr = p - i0;
      const s = i0 >= 0 ? (z[i0] || 0) + ((z[i0 + 1] || 0) - (z[i0] || 0)) * fr : 0;
      out[i] = z[i] + r.ch.d * s;
    }
    z.set(out);
  }
  // 6) 软饱和（磁性/播音腔）
  if (r.sat) { const k = 1 + r.sat * 5, norm = Math.tanh(k); for (let i = 0; i < z.length; i++) z[i] = (1 - r.sat) * z[i] + r.sat * Math.tanh(k * z[i]) / norm; }
  // 7) 峰值归一
  let peak = 0; for (let i = 0; i < z.length; i++) peak = Math.max(peak, Math.abs(z[i]));
  const g = peak > 0 ? .89 / peak : 1;
  const pcm = new Int16Array(z.length);
  for (let i = 0; i < z.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(z[i] * g * 32767)));
  return pcm;
}
function mp3(pcm) {
  const enc = new Mp3Encoder(1, SR, 40);
  const chunks = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const buf = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (buf.length) chunks.push(Buffer.from(buf));
  }
  const tail = enc.flush(); if (tail.length) chunks.push(Buffer.from(tail));
  return Buffer.concat(chunks);
}

const wavsAll = readdirSync('.shots/wav').filter(f => f.endsWith('.wav'));
const wavs = process.env.SMOKE ? wavsAll.slice(0, 2) : wavsAll;
const recipes = process.env.SMOKE ? { xiaoxiao: RECIPES.xiaoxiao, yunze: RECIPES.yunze } : RECIPES;
let total = 0, bytes = 0;
for (const [id, r] of Object.entries(recipes)) {
  mkdirSync('voices/' + id, { recursive: true });
  let n = 0;
  for (const f of wavs) {
    const key = f.slice(0, -4);
    const dst = `voices/${id}/${key}.mp3`;
    const pcm = dsp(readWav('.shots/wav/' + f), r);
    const buf = mp3(pcm);
    writeFileSync(dst, buf);
    n++; bytes += buf.length;
  }
  total += n;
  console.log(id, 'spd', r.spd, 'clips', n);
}
console.log('BAKED', total, 'files', (bytes / 1048576).toFixed(2), 'MB');