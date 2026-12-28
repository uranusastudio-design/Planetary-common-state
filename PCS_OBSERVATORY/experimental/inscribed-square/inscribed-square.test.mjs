import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { squares, crosses } from './squares.mjs';
import { tour } from './start.mjs';
import { flow, worm } from './flow.mjs';
import { inner } from './inner.mjs';
import { W, H, tools, adapt, alike } from './moon.mjs';
import { light3, build3, within } from './moon-three-lights.mjs';
import * as star from './distant.mjs';
import * as photo from './photo.mjs';
import * as earth from './earth.mjs';
import { SCENES } from './page.mjs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
/** A repeatable source of random numbers. */
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const isSquare = (p, e) => { const s = [0, 1, 2, 3].map((i) => Math.hypot(p[i][0] - p[(i + 1) % 4][0], p[i][1] - p[(i + 1) % 4][1])); const d = [0, 1].map((i) => Math.hypot(p[i][0] - p[i + 2][0], p[i][1] - p[i + 2][1])); return Math.max(...s) - Math.min(...s) < e * s[0] && Math.abs(d[0] - d[1]) < e * d[0]; };
/** The four corners in order around their middle. */
const around = (q) => [...q.p].sort((a, b) => Math.atan2(a[1] - q.c[1], a[0] - q.c[0]) - Math.atan2(b[1] - q.c[1], b[0] - q.c[0]));

test('from a point picked at random, the fourth point goes both inside and outside, and crosses the line', () => {
  for (let k = 1; k <= 8; k += 1) { const t = tour(dice(k)); assert.ok(!t.none, `loop ${k} has a full turn`); assert.ok(t.closed); assert.ok(t.cross > 0, `loop ${k}`); assert.ok(Math.min(...t.S) < 0 && Math.max(...t.S) > 0); }
});

test('a circle changes into a loop without crossing itself, and every step has a square no smaller than the one in the largest inner circle', () => {
  for (const k of [3, 4]) {
    const F = flow(worm(dice(k)));
    for (const i of [0, 0.3, 0.7].map((x) => Math.floor(x * (F.length - 1)))) {
      const P = F[i]; assert.ok(!crosses(P)); const q = squares(P, 1e-6); assert.ok(q.length > 0); for (const s of q) assert.ok(isSquare(around(s), 1e-6));
      const side = Math.max(...q.map((s) => { const p = around(s); return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); })); assert.ok(side >= inner(P)[0] * Math.SQRT2 * 0.999, `${side} ${inner(P)[0]}`);
    }
  }
});

test('squares of different sizes bring back a made-up surface from three lights', () => {
  const h = new Float32Array(W * H); const r = dice(9); const bumps = [...Array(60)].map(() => [r() * W, H * (0.1 + 0.8 * r()), 8 + 30 * r(), 6 * (r() - 0.5)]);
  for (let i = 0; i < H; i += 1) for (let j = 0; j < W; j += 1) for (const [x, y, s, a] of bumps) { let d = Math.abs(j - x); d = Math.min(d, W - d); const q = (d * d + (i - y) ** 2) / (s * s); if (q < 12) h[i * W + j] += a * Math.exp(-q); }
  const Q = tools(light3(h)); const b = build3(Q, adapt(Q, 40000)); assert.ok(alike(b, h) > 0.97, `${alike(b, h)}`); assert.ok(within(b, h) > 0.9, `${within(b, h)}`);
});

test('a dip that is put into made-up starlight comes back with its size, and other moments show none', () => {
  const r = dice(5); const noise = () => (r() + r() + r() + r() - 2) * 1e-4;
  const data = star.MID.map((m) => ({ pts: [...Array(3000)].map((_, i) => { const t = m - 30 + i * 0.0204; return [t, 5000 * (1 + 2e-4 * (t - m)) * (1 + noise() - (Math.abs(t - m) < star.DUR / 2 ? 2e-4 : 0))]; }) }));
  const d = star.depth(star.real(data)).ppm; assert.ok(d > 150 && d < 250, `${d}`); assert.ok(Math.abs(star.radius(d) - 1.71) < 0.25, `${star.radius(d)}`);
  for (let i = 0; i < 100; i += 1) assert.ok(star.depth(star.fake(data, r)).ppm < d);
  assert.deepEqual([349.16, 719.23], ['2009350155506', '2010355172524'].map((t) => Number(star.ends(`kplr008311864-${t}_llc.fits`).toFixed(2))));
});

test('the Moon, Mars and Earth methods are byte for byte the ones that were locked before the test', () => {
  const sha = (s) => createHash('sha256').update(s).digest('hex');
  assert.equal(sha(read('./moon.mjs')), '5ff384874dbbe87dd73613c90b9f3e9d6937172bbce5ff73016c8d74234fb3fe');
  assert.equal(sha(read('./moon-three-lights.mjs').replaceAll("'./moon.mjs'", "'./月球.mjs'")), '6181208b93587815675bbeb296fdff90c50ffc7547d52c3484c4982bfb244ee6');
  assert.equal(sha(read('./mars.mjs').replaceAll("'./moon.mjs'", "'./月球.mjs'").replaceAll("'./moon-three-lights.mjs'", "'./月球三光.mjs'")), 'db88b1e3dd8a77a86fefcf65fff10687cdca5bd8efdbae3d4de4ea65b0ada58d');
  assert.equal(sha(read('./earth.mjs').replaceAll("'./moon.mjs'", "'./月球.mjs'").replaceAll("'./moon-three-lights.mjs'", "'./月球三光.mjs'")), '62f6bded005260f27d515a899a6cdacb389e135a38381eb87f85cc3df65120e4');
});

test('the photo tool is the program that was tried, brings back a made-up surface, and carries its mark', () => {
  assert.equal(createHash('sha256').update(read('./photo.mjs')).digest('hex'), '51dd8e41443163e4d0c48e67e686c421257b1e615628042610990ae2010f26d1');
  const w = 128; const h = 100; const z = new Float64Array(w * h); const r = dice(3);
  for (let q = 0; q < 20; q += 1) { const [x, y, s, a] = [r() * w, r() * h, 5 + 9 * r(), 5 * (r() - 0.5)]; for (let i = 0; i < h; i += 1) for (let j = 0; j < w; j += 1) z[i * w + j] += a * Math.exp(-((i - y) ** 2 + (j - x) ** 2) / s / s); }
  const shot = (t, e) => { const [a, b] = [t, e].map((v) => v * Math.PI / 180); return Float64Array.from(z, (_, k) => { const i = Math.floor(k / w); const j = k % w; const p = (z[i * w + Math.min(w - 1, j + 1)] - z[i * w + Math.max(0, j - 1)]) / 2; const q = (z[Math.min(h - 1, i + 1) * w + j] - z[Math.max(0, i - 1) * w + j]) / 2; return 0.6 * Math.max(0, (-p * Math.cos(b) * Math.cos(a) + q * Math.cos(b) * Math.sin(a) + Math.sin(b)) / Math.sqrt(1 + p * p + q * q)); }); };
  assert.ok(photo.alike(photo.local(photo.one(shot(180, 35), w, h, 180, 4000).h, w, h), photo.local(z, w, h)) > 0.8);
  const L = [[90, 40], [210, 40], [330, 40]]; assert.ok(photo.alike(photo.three(L.map((l) => shot(...l)), w, h, L, 4000).h, z) > 0.98);
  assert.ok(read('./photo.html').includes('還沒及格') && read('./photo.html').includes('has not passed yet'));
  for (const s of ['None did. The best reached 0.48, the worst 0.01.', '一個都沒有，最好的 0.48，最差的 0.01', '放你的照片（試驗中）', 'Your own photo (on trial)']) assert.ok(read('./index.html').includes(s), s);
});

test('empty cells in the heights of the Earth are filled from around them, and too many are refused', () => {
  const n = earth.W * earth.H; const z = Float32Array.from({ length: n }, (_, k) => (k % earth.W) / 1000); for (const k of [0, 5, 200 * earth.W + 300, 200 * earth.W + 301]) z[k] = NaN;
  const f = earth.patch(z); assert.equal(earth.patch.empty, 4); assert.ok(f.every(Number.isFinite)); assert.ok(Math.abs(f[200 * earth.W + 300] - 0.3) < 0.003); assert.ok(Math.abs(f[300 * earth.W + 7] - 0.007) < 1e-6);
  assert.throws(() => earth.patch(new Float32Array(n).fill(NaN)));
});

test('the page says what is open, keeps the misses, and signs the ideas', () => {
  const p = read('./index.html');
  for (const s of ['nobody knows yet', '到今天還沒有人知道', 'nobody has said yet', 'Mount Fuji, Yushan and Mount Everest all missed', '富士山、玉山、珠穆朗瑪峰都沒有對上', '97.9%', '99.99%', 'not where sea level is', '說不出海平面在哪裡', 'not taken from a photo', '不是照片', 'is assumed', '是假設的', 'still debated', '還在討論', 'Alvin Lin, 2026', 'Alvin Lin，2026']) assert.ok(p.includes(s), s);
  assert.ok(!/we (have )?(solved|proved)|我們(解開|證明)了/i.test(p));
});

test('every scene exists, its files are here, and the observatory leads to the page and back', () => {
  const p = read('./index.html');
  for (const s of Object.keys(SCENES)) {
    assert.ok(p.includes(`data-scene="${s}"`) && p.includes(`data-about="${s}"`), s); const h = read(`./${s}.html`);
    for (const [, f] of h.matchAll(/(?:from|src=)\s*["']\.?\/?([\w.-]+\.m?js)["']/g)) assert.ok(existsSync(new URL(f, import.meta.url)), `${s} needs ${f}`);
  }
  for (const id of p.matchAll(/href="#(r\d)"/g)) assert.ok(p.includes(`id="${id[1]}"`));
  assert.ok(read('../../index.html').includes('href="./experimental/inscribed-square/"')); assert.ok(p.includes('href="../../"'));
});
