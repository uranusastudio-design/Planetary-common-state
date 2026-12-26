import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { SIDE, WAYS, covered, motion, number, say } from './kakeya.mjs';
import { FILLED, STEPS, THIN, direction, tell, word } from './ball.mjs';
import { FIELD, SEEN, thick, whirls } from './star.mjs';
import * as glow from './glow.mjs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const ALL = [...Object.values(WAYS).map(([w, c]) => [w, c]), ['point', 0.25], ['point', 0.8], ['point', 1]];
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} and ${b}`);
const N = 900;

/** Moves the needle in small steps. Returns the area swept with overlaps, and the area covered once, counted on a grid. */
function count(way, c) {
  const G = 700; const H = 1.3; const grid = new Uint8Array(G * G); let swept = 0; let q = motion(way, 0, c);
  const fill = (P) => {
    const ys = P.map((p) => p[1]); const lo = Math.max(0, Math.floor(((Math.min(...ys) + H) / (2 * H)) * G) - 1); const hi = Math.min(G - 1, Math.ceil(((Math.max(...ys) + H) / (2 * H)) * G) + 1);
    for (let j = lo; j <= hi; j += 1) { const y = ((j + 0.5) / G) * 2 * H - H; const xs = []; for (let i = 0; i < 3; i += 1) { const [p, r] = [P[i], P[(i + 1) % 3]]; if ((p[1] <= y) !== (r[1] <= y)) xs.push(p[0] + ((y - p[1]) / (r[1] - p[1])) * (r[0] - p[0])); }
      if (xs.length === 2) for (let i = Math.max(0, Math.ceil(((Math.min(...xs) + H) / (2 * H)) * G - 0.5)); i <= Math.min(G - 1, Math.floor(((Math.max(...xs) + H) / (2 * H)) * G - 0.5)); i += 1) grid[j * G + i] = 1; }
  };
  const tri = (p, r, s) => Math.abs((r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0])) / 2;
  for (let i = 1; i <= N; i += 1) {
    const n = motion(way, i / N, c); const K = 40; const on = (m, k) => [m.a[0] + (m.b[0] - m.a[0]) * (k / K), m.a[1] + (m.b[1] - m.a[1]) * (k / K)];
    for (let k = 0; k < K; k += 1) { const P = [on(q, k), on(q, k + 1), on(n, k + 1), on(n, k)]; swept += tri(P[0], P[1], P[2]) / 2 + tri(P[0], P[2], P[3]) / 2 + tri(P[0], P[1], P[3]) / 2 + tri(P[1], P[2], P[3]) / 2; }
    fill([q.a, q.b, n.b]); fill([q.a, n.b, n.a]); if (way === 'point') { fill([q.point, q.a, n.a]); fill([q.point, q.b, n.b]); } q = n;
  }
  return { swept, once: (grid.reduce((a, b) => a + b, 0) * (2 * H) ** 2) / G ** 2 };
}

test('the needle is always 1 long, turns by exactly half a turn, and never jumps', () => {
  for (const [w, c] of ALL) {
    let q = null; let angle = 0; let d = 0;
    for (let i = 0; i <= N; i += 1) {
      const m = motion(w, i / N, c); near(Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), 1, 1e-9, `${w} ${c} length`);
      const e = Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]); if (q) { d += Math.atan2(Math.sin(e - angle), Math.cos(e - angle)); near(Math.abs(d), m.turned, 1e-6, `${w} ${c} angle`); assert.ok(Math.hypot(m.a[0] - q.a[0], m.a[1] - q.a[1]) < 0.02, `${w} jumps at ${i}`); }
      angle = e; q = m;
    }
    near(q.turned, Math.PI, 1e-9, `${w} half turn`);
  }
});

test('the orange point lies on the needle and does not move sideways', () => {
  for (const [w, c] of ALL) for (let i = 1; i < 200; i += 1) {
    const u = i / 200 + 0.0007; const h = 1e-5; const m = motion(w, u, c); const n = motion(w, u + h, c); const s = [m.b[0] - m.a[0], m.b[1] - m.a[1]]; const k = (m.point[0] - m.a[0]) * s[0] + (m.point[1] - m.a[1]) * s[1];
    near((m.point[0] - m.a[0]) * s[1] - (m.point[1] - m.a[1]) * s[0], 0, 1e-9, `${w} on the line`); assert.ok(k > -1e-9 && k < 1 + 1e-9, `${w} between the ends`);
    const v = [n.a[0] + (n.b[0] - n.a[0]) * k - m.point[0], n.a[1] + (n.b[1] - n.a[1]) * k - m.point[1]]; near((v[0] * s[1] - v[1] * s[0]) / h, 0, 2e-3, `${w} ${c} sideways at ${u}`);
  }
});

test('both areas agree with a separate count', () => {
  for (const [w, c] of ALL) { const got = count(w, c); near(got.swept, motion(w, 1, c).swept, 0.01, `${w} ${c} swept`); near(got.once, covered(w, c), 0.012, `${w} ${c} covered`); }
});

test('the numbers written in the text are the numbers computed', () => {
  assert.deepEqual(Object.values(WAYS).map(([w, c]) => number(covered(w, c))), ['1.571', '0.785', '0.577', '0.393']);
  const page = read('./index.html'); assert.equal(page.match(/0\.577/g).length, 2); assert.equal(page.match(/0\.393/g).length, 2);
  near(motion('deltoid', 1).swept / covered('deltoid'), 3, 1e-9, 'three times'); near(SIDE * (Math.sqrt(3) / 2), 1, 1e-12, 'height');
  for (let c = 0; c <= 1; c += 0.01) assert.ok(covered('point', c) >= covered('point', 0.5) - 1e-12);
});

test('both proofs are credited to all their authors, in both languages', () => {
  const page = read('./index.html'); const part = (l) => page.slice(page.indexOf(`<article class="text" data-l="${l}"`)).split('</article>')[0];
  assert.match(part('en'), /Hong Wang and Joshua Zahl proved/); assert.match(part('zh'), /王虹（Hong Wang）與 Joshua Zahl 證明了/); assert.match(part('en'), /Larry Guth, Hong Wang and Joshua Zahl/); assert.match(part('zh'), /Larry Guth、王虹與 Joshua Zahl/);
  for (const id of ['2502.17655', '2601.14411', '2609.40161', '2210.09581', '2205.07720', '1706.05428']) assert.match(page, new RegExp(`https://arxiv.org/abs/${id}`));
  for (const l of ['en', 'zh']) { const used = [...part(l).matchAll(/href="#(r\d)"/g)].map((m) => m[1]); assert.deepEqual([...new Set(used)].sort(), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9']); }
  assert.doesNotMatch(part('en'), /[\p{Script=Han}，。：；]/u); assert.doesNotMatch(page, /假說|不宣稱|hypothes/i);
});

test('both languages say everything; there is a way in and a way back; the page sends nothing', () => {
  for (const k of ['play', 'pause', 'turn', 'place', 'ways', 'room', 'turned', 'swept', 'whole', 'times', 'own', 'picture']) assert.ok(say(k, 'en') && say(k, 'zh') && say(k, 'en') !== say(k, 'zh'), k);
  assert.match(read('../../index.html'), /data-kakeya-entry href="\.\/experimental\/kakeya\/"/); const page = read('./index.html'); assert.match(page, /href="\.\.\/\.\.\/"/);
  const code = read('./kakeya.mjs') + read('./ball.mjs') + read('./star.mjs') + read('./glow.mjs'); assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|eval\(|innerHTML/); assert.doesNotMatch(page, /src="https?:|<link[^>]+https?:/); assert.doesNotMatch(read('./kakeya.css'), /url\(/);
  const v = [...page.matchAll(/\?v=([\w-]+)"/g)].map((m) => m[1]); assert.equal(v.length, 5); assert.equal(new Set(v).size, 1);
});

test('the pencil lead is drawn in both languages, and stands still for a visitor who asks for less motion', () => {
  const page = read('./index.html'); const drawn = [...page.matchAll(/<figure class="lead">.*?<\/figure>/gs)].map((m) => m[0]); assert.equal(drawn.length, 2);
  const pictures = drawn.map((f) => f.match(/<svg.*?<\/svg>/gs)); assert.equal(pictures[0].length, 3); assert.deepEqual(pictures[0], pictures[1]);
  assert.match(drawn[0], /upright/); assert.match(drawn[1], /垂直立著/);
  const css = read('./kakeya.css'); assert.doesNotMatch(css.replace(/@media \(prefers-reduced-motion: no-preference\) \{.*\}\n/, ''), /animation:/);
});

test('the ball fills up as the page says, counted again with other points', () => {
  assert.equal(STEPS.length, FILLED.length); assert.deepEqual(direction(0).map((v) => Math.abs(Math.round(v))), [0, 0, 1]); const D = Array.from({ length: STEPS.at(-1) }, (_, i) => direction(i));
  for (const d of D) near(Math.hypot(...d), 1, 1e-9, 'length'); for (const s of [0, 1, 2]) near(D.reduce((a, d) => a + d[s] * d[s], 0) / D.length, 1 / 3, 1e-3, 'spread evenly');
  let k = 5; const next = () => { k = (k * 48271) % 2147483647; return (2 * k) / 2147483647 - 1; }; const T = 30000; const first = [];
  while (first.length < T) { const p = [next(), next(), next()]; const m = p[0] ** 2 + p[1] ** 2 + p[2] ** 2; if (m <= 1) { const i = D.findIndex((d) => m - (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) ** 2 <= THIN * THIN); first.push(i < 0 ? Infinity : i); } }
  STEPS.forEach((n, i) => near((100 * first.filter((f) => f < n).length) / T, FILLED[i], 1.4, `${n} leads`));
});

test('the crossing leads are told in both languages, and Kakeya is not said to be solved by them', () => {
  const page = read('./index.html'); assert.equal(page.match(/<figure class="ball">/g).length, 2); assert.equal(page.match(new RegExp(`max="${STEPS.length - 1}" step="1" value="0"`, 'g')).length, 2);
  for (const k of ['stop', 'more', 'again', 'next']) assert.notEqual(word(k, 'en'), word(k, 'zh')); assert.equal(tell(0, 'en'), '1 lead, less than 1% of the ball filled'); assert.equal(tell(STEPS.length - 1, 'zh'), '10,000 根，球填滿 100%'); assert.equal(tell(0, 'zh'), '1 根，球填滿不到 1%'); assert.equal(tell(STEPS.length - 1, 'en'), '10,000 leads, 100% of the ball filled'); assert.match(page, /粗細是長度的 1\/40/); assert.equal(THIN, 1 / 40);
  assert.match(page, /對原地轉來說，這就是最小的範圍。不過它只指著一個方向。/); assert.match(page, /for spinning in place that is the least it can take\. But it points in only one direction\./);
  assert.match(page, /換成別的排法，還會是三維嗎？王虹與 Joshua Zahl 證明了，會/); assert.match(page, /with any other arrangement, is it still 3\? Hong Wang and Joshua Zahl proved that it is/); assert.match(read('./ball.mjs'), /prefers-reduced-motion: reduce/);
});

test('directions and places are kept apart, and a bundle in one direction counts once, in both languages', () => {
  const page = read('./index.html');
  assert.match(page, /球面上的每一個點，就是一個方向/); assert.match(page, /Every point on the surface of the ball is a direction/); assert.match(page, /只規定方向，位置可以自由移動/); assert.match(page, /only fixes the directions; each lead may be moved anywhere/);
  assert.match(page, /同一個方向，再多根也只算一個/); assert.match(page, /any number of leads in the same direction count as one/);
  // ten times thinner, a hundred times as many: directions at least as far apart as the lead is thick, on rings around one half of the sphere
  const many = (thin) => { let n = 1; for (let a = thin; a < Math.PI / 2; a += thin) n += Math.floor((2 * Math.PI * Math.sin(a)) / thin); return n; }; near(many(THIN / 100) / many(THIN / 10), 100, 1, 'ten times thinner');
});

test('the bundled case is said to have dimension 3, and the way of explaining is signed, in both languages', () => {
  const page = read('./index.html');
  assert.match(page, /這種排法也還是三維，是王虹與 Joshua Zahl 先證明的 <a class="c" href="#r6">/); assert.match(page, /still has dimension 3; Hong Wang and Joshua Zahl proved this case first <a class="c" href="#r6">/);
  assert.match(page, /筆芯與球的講法：Alvin Lin，2026/); assert.match(page, /The leads and the ball as a way to explain Kakeya: Alvin Lin, 2026/);
});

test('the film is linked in both languages, with its question and the time it becomes public', () => {
  const page = read('./index.html'); const part = (l) => page.slice(page.indexOf(`<article class="text" data-l="${l}"`)).split('</article>')[0];
  for (const l of ['en', 'zh']) assert.equal(part(l).match(/href="https:\/\/youtu\.be\/10eNNrk7V3A" rel="noopener"/g).length, 1, l);
  assert.match(part('zh'), /地方就這麼大，可以有多少方向？/); assert.match(part('en'), /the room is this big, so how many directions can there be\?/);
  assert.match(part('zh'), /台灣時間 2026 年 12 月 27 日晚上 8 點公開/); assert.match(part('en'), /Public from December 27, 2026, 8 pm in Taiwan/); assert.doesNotMatch(page, /<iframe|<video/);
});

test('the paper is linked once in both languages, right after the film, and is called a preprint', () => {
  const page = read('./index.html'); const part = (l) => page.slice(page.indexOf(`<article class="text" data-l="${l}"`)).split('</article>')[0];
  for (const [l, word] of [['en', 'preprint on Zenodo'], ['zh', 'Zenodo 預印本']]) {
    const t = part(l);
    assert.equal(t.match(/href="https:\/\/doi\.org\/10\.5281\/zenodo\.25664193" rel="noopener"/g).length, 1, l);
    assert.ok(t.includes(word), l);
    assert.ok(t.indexOf('zenodo.25664193') > t.indexOf('10eNNrk7V3A'), l);
  }
});

test('the whirls are drawn as they were counted on the Sun: sizes, density, both senses, none overlapping', () => {
  const all = whirls(); const n = (SEEN.number / SEEN.area) * FIELD * FIELD; near(all.length, n, 0.5, 'how many'); assert.deepEqual(whirls(), all);
  const r = all.map((o) => o.r); near(Math.min(...r), SEEN.least, 1e-9, 'smallest'); near(Math.max(...r), SEEN.most, 1e-9, 'largest'); near(r.reduce((a, b) => a + b, 0) / r.length, SEEN.mean, 0.06, 'average');
  near(all.filter((o) => o.sense === 1).length, all.length / 2, 0.5, 'both ways'); all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r)));
});

test('the ball and the star are compared in both languages, as a direction of thought, with the computed thickness', () => {
  const page = read('./index.html'); const part = (l) => page.slice(page.indexOf(`<article class="text" data-l="${l}"`)).split('</article>')[0];
  assert.deepEqual([SEEN.least, SEEN.mean, SEEN.most].map((r) => thick(r).toFixed(2)), ['0.04', '0.11', '0.22']);
  assert.match(part('zh'), /0\.04 到 0\.22 公釐粗的筆芯，平均 0\.11 公釐/); assert.match(part('en'), /0\.04 to 0\.22 mm thick, 0\.11 mm on average/); assert.match(part('zh'), /半徑 500 到 2,500 公里/); assert.match(part('en'), /Radius from 500 to 2,500 km/);
  for (const l of ['en', 'zh']) { assert.equal(part(l).match(/data-star="(ball|sun)"/g).length, 2, l); assert.equal(part(l).match(/<tr>/g).length, 6, l); assert.equal(part(l).match(/<b>(plasma|電漿)<\/b>/g).length, 1, l); }
  assert.match(part('zh'), /漩渦一轉，磁場的管子也跟著轉，把能量從底下往上送 <a class="c" href="#r9">/); assert.match(part('en'), /the magnetic tube turns with it and sends energy from below upward <a class="c" href="#r9">/);
  assert.match(part('zh'), /到這裡，是數學。接下來，我們提出一個思考的方向/); assert.match(part('en'), /Up to here it is mathematics\. Now we offer a direction of thought/); assert.match(part('zh'), /這是圖，不是照片。球與恆星的比對：Alvin Lin，2026/); assert.match(part('en'), /a drawing, not a photograph\. The comparison of the ball with a star: Alvin Lin, 2026/);
  assert.match(read('./star.mjs'), /prefers-reduced-motion: reduce/);
});

test('thinner leads: the count is of circles that do not overlap, half as thick gives about four times as many, and it agrees with the film', () => {
  assert.deepEqual(glow.THICK.map(glow.count), [80, 339, 1395, 5555, 22390, 89900, 361256, Infinity]);
  for (let i = 1; i < 7; i += 1) near(glow.count(glow.THICK[i]) / glow.count(glow.THICK[i - 1]), 4, 0.25, `${glow.THICK[i]} mm`);
  for (const d of [8, 4]) { const r = glow.rings(d); const all = []; for (let k = 0; k <= r.m; k += 1) for (let j = 0; j < r.holds(k); j += 1) { const c = glow.center(r, k, j); all.push(c, c.map((v) => -v)); }
    assert.equal(all.length, 2 * glow.count(d)); let least = 9; all.forEach((a, i) => all.slice(i + 1).forEach((b) => { least = Math.min(least, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); })); assert.ok(least * (glow.LONG / 2) > d - 1e-6, `${d} mm: ${least * 30}`);
    // the nearest lead, looked for again among all of them
    let far = 0; for (let i = 0; i < 1500; i += 1) { const u = glow.direction(i * 7 + 3).map((v) => (i % 2 ? -v : v)); const found = glow.nearest(u, d); const g = Math.min(...all.map((c) => 2 * Math.asin(Math.min(1, Math.hypot(c[0] - u[0], c[1] - u[1], c[2] - u[2]) / 2)))) * (180 / Math.PI); near(found.angle, g, 1e-6, 'nearest'); far = Math.max(far, g); } near(far * d ** -1, 1.45, 0.25, 'widest gap'); }
});

test('the two pictures to operate are in both languages, with what is computed and what is only drawn', () => {
  const page = read('./index.html'); const part = (l) => page.slice(page.indexOf(`<article class="text" data-l="${l}"`)).split('</article>')[0]; const code = read('./glow.mjs');
  for (const l of ['en', 'zh']) { assert.equal(part(l).match(/<figure class="try" data-try="(thin|light)">/g).length, 2, l); assert.ok(part(l).includes(`min="0" max="${glow.THICK.length - 1}" step="1" value="0"`)); }
  assert.equal(glow.tellThin(4, 'zh'), '0.5 公釐粗：22,390 個方向'); assert.equal(glow.tellThin(4, 'en'), '0.5 mm thick: 22,390 directions'); assert.equal(glow.tellThin(7, 'zh'), '只剩一條線：方向數不完'); assert.equal(glow.tellThin(7, 'en'), 'Only a line: directions without end');
  assert.match(glow.tellNear(0, [0.6, 0, 0.8], 'zh'), /^你選的方向，離最近的一根 \d+\.\d+ 度$/); assert.equal(glow.tellNear(7, [0, 0, 1], 'en'), 'There is a line in the very direction you picked'); for (const v of [0, 50, 100]) assert.notEqual(glow.tellLight(v, 'zh'), glow.tellLight(v, 'en')); for (const k of ['half', 'line', 'back', 'light', 'stop']) assert.notEqual(glow.word(k, 'en'), glow.word(k, 'zh'));
  assert.match(part('zh'), /不管指著哪裡，那裡都要有一根/); assert.match(part('en'), /wherever you point, there should be a lead/); assert.match(part('zh'), /發亮是我們畫的/); assert.match(part('en'), /The light is our drawing/); assert.match(part('zh'), /這是示意圖。/); assert.match(part('en'), /This is a sketch\./);
  assert.match(part('zh'), /<b>相等的幾何<\/b>/); assert.match(part('zh'), /<b>不相等的幾何<\/b>/); assert.match(part('en'), /<b>Equal geometry<\/b>/); assert.match(part('en'), /<b>Unequal geometry<\/b>/);
  assert.match(code, /prefers-reduced-motion: reduce/); assert.match(code, /canvas\.hidden = true/);
});
