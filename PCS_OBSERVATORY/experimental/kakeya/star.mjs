/* The end circles of the leads beside the whirls near the surface of the Sun, drawn at one scale. Every circle spins in place. Nothing is sent anywhere. */
const { PI, sin, cos, sqrt, log, hypot, min, max, round, floor, ceil, atan2 } = Math;
export const SPAN = 20;                                // width of each picture, in thousands of km on the Sun
/** Whirls counted on the quiet Sun (Dakanalis et al. 2022): how many in how many million square km; radii in thousands of km. */
export const SEEN = { number: 146, area: 1927, mean: 1.3, spread: 0.3, least: 0.5, most: 2.5 };
/** Thickness in mm of a lead whose end is as large as a whirl of this radius, once the Sun (radius 695,700 km) is a ball 60 mm across. */
export const thick = (radius) => (60 * radius) / 695.7;
const EDGE = 3; export const FIELD = SPAN + 2 * EDGE;   // drawn a little beyond the picture, so that whirls are cut by its border
const chance = (k) => () => { k = (k * 48271) % 2147483647; return k / 2147483647; };
/** Sizes and density follow the count; the places are random and the two senses alternate. */
export function whirls() {
  const next = chance(11); const n = round((SEEN.number / SEEN.area) * FIELD * FIELD); const radii = []; const out = [{ x: 17.6, y: 10.4, r: SEEN.most }, { x: 9.4, y: 15.6, r: SEEN.least }];
  while (radii.length < n - 2) { const r = SEEN.mean + SEEN.spread * sqrt(-2 * log(next())) * cos(2 * PI * next()); if (r > SEEN.least && r < SEEN.most) radii.push(r); }
  for (const r of radii.sort((a, b) => b - a)) for (let i = 0; i < 9000; i += 1) { const x = next() * FIELD; const y = next() * FIELD; if (out.every((o) => hypot(o.x - x, o.y - y) > o.r + r + 0.06)) { out.push({ x, y, r }); break; } }
  return out.map((o, i) => ({ ...o, sense: i % 2 ? 1 : -1, start: next() * 2 * PI, pace: 0.7 + 0.6 * next() }));
}

function sprite(size) { // one whirl, turning one way; the other way is its mirror image
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size / 2, size / 2); const R = size / 2 - 2; const f = g.createRadialGradient(0, 0, 0, 0, 0, R);
  f.addColorStop(0, '#ffe9b0'); f.addColorStop(0.35, '#f59a2e'); f.addColorStop(1, '#8f3a08'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.lineCap = 'round';
  for (let a = 0; a < 3; a += 1) for (let i = 0; i < 20; i += 1) {
    const at = (j) => { const u = 0.12 + (0.8 * j) / 20; const t = 1.9 * log(1 / u) + a * 2.0944; return [cos(t) * R * u, sin(t) * R * u]; };
    g.strokeStyle = `rgba(255,238,190,${0.85 - (0.5 * i) / 20})`; g.lineWidth = R * (0.04 + 0.13 * sin((PI * (i + 1)) / 21)); g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(i + 1)); g.stroke();
  }
  g.strokeStyle = '#ffe3a6'; g.lineWidth = max(1.5, R * 0.045); g.beginPath(); g.arc(0, 0, R - 1, 0, 7); g.stroke(); return c;
}
function grains() { // the ground: grains about 1,000 km across
  const N = 220; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const im = g.createImageData(N, N); const s = (N / SPAN) * 1.15; const m = ceil(N / s) + 3; const next = chance(29);
  const p = Array.from({ length: m * m }, (_, i) => [((i % m) - 1 + next()) * s, (floor(i / m) - 1 + next()) * s, 0.75 + 0.35 * next()]);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    let a = 1e9; let b = 1e9; let l = 1; const cx = floor(x / s) + 1; const cy = floor(y / s) + 1;
    for (let j = max(0, cy - 2); j <= min(m - 1, cy + 2); j += 1) for (let i = max(0, cx - 2); i <= min(m - 1, cx + 2); i += 1) { const q = p[j * m + i]; const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < a) { b = a; a = d; l = q[2]; } else if (d < b) b = d; }
    const v = l * (0.5 + 0.5 * min(1, (sqrt(b) - sqrt(a)) / 4)); const k = (y * N + x) * 4; im.data[k] = 150 * v; im.data[k + 1] = 62 * v; im.data[k + 2] = 16 * v; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function leads(g, u, angle) { // a piece of the ball: equal circles, as large as the mean whirl
  const B = 23; const r = SEEN.mean; const d = (2 * r * 1.1) / B; g.fillStyle = '#4b3115'; g.fillRect(0, 0, SPAN * u, SPAN * u);
  for (let j = -6; j <= 6; j += 1) { const t = j * d; const e = d / cos(t); for (let i = -7; i <= 7; i += 1) {
    const f = (i + (j % 2 ? 0.5 : 0)) * e; const x = cos(t) * sin(f) * B; const y = sin(t) * B; const z = cos(t) * cos(f); const a = atan2(y, x);
    g.save(); g.translate((SPAN / 2 + x) * u, (SPAN / 2 + y) * u); g.rotate(a); g.scale(z, 1); g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.fillStyle = `rgb(${round(243 * z)},${round(205 * z)},${round(155 * z)})`; g.fill(); g.strokeStyle = '#3a2408'; g.lineWidth = 1; g.stroke();
    g.rotate(angle - a); g.lineWidth = max(1.5, r * u * 0.13); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * u * 0.8, 0); g.stroke(); g.restore();
  } }
}
let ground; let whirl; const field = whirls();
function setUp(canvas) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const sun = canvas.dataset.star === 'sun'; let seen = false; let last = 0; let time = 0;
  function draw() {
    const w = canvas.clientWidth; if (!w) return; const k = min(2, devicePixelRatio || 1); const n = round(w * k); if (canvas.width !== n || canvas.height !== n) canvas.width = canvas.height = n; const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); const u = w / SPAN;
    if (!sun) { leads(g, u, time); return; }
    ground ??= grains(); whirl ??= sprite(200); g.drawImage(ground, 0, 0, w, w);
    for (const o of field) { g.save(); g.translate((o.x - EDGE) * u, (o.y - EDGE) * u); g.scale(o.sense, 1); g.rotate(o.start + time * o.pace); g.drawImage(whirl, -o.r * u, -o.r * u, 2 * o.r * u, 2 * o.r * u); g.restore(); }
  }
  function frame(now) { if (!seen) return; if (now - last > 33) { time += min(60, last ? now - last : 0) * 0.0016; last = now; draw(); } requestAnimationFrame(frame); }
  addEventListener('resize', draw);
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { last = 0; draw(); if (!calm) requestAnimationFrame(frame); } }).observe(canvas); draw();
}
if (typeof document !== 'undefined') for (const canvas of document.querySelectorAll('canvas[data-star]')) setUp(canvas);
