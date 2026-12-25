/* Leads crossing in one middle point until their ends fill a ball. The ball and the leads stay still; only the small circle at each end spins. Nothing is sent anywhere. */
const { PI, sin, cos, sqrt, min, round, floor, hypot } = Math;
export const THIN = 1 / 40;                            // how thick a lead is, compared with its length
export const STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 80, 120, 200, 300, 500, 800, 1200, 2000, 3000, 5000, 10000];
export const FILLED = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 7, 10, 15, 21, 32, 48, 63, 79, 92, 98, 100]; // per cent of the ball, counted with random points; the test counts again
/** Direction of lead number i (0 is upright), evenly spread over all directions. */
export function direction(i) { const f = i * 0.5698402909980532 * 2 * PI; const z = 1 - ((i * 0.7548776662466927) % 1); const s = sqrt(1 - z * z); return [s * cos(f), s * sin(f), z]; }
const WORDS = { stop: ['Stop', '停'], more: ['Keep adding', '繼續加'], again: ['Start again', '從頭加'], next: ['Add more', '再加一些'] };
export const word = (key, lang) => WORDS[key][lang === 'zh' ? 1 : 0];
export const tell = (k, lang) => {
  const n = STEPS[k].toLocaleString('en-US'); const f = FILLED[k] < 1 ? (lang === 'zh' ? '不到 1%' : 'less than 1%') : `${lang === 'zh' ? ' ' : ''}${FILLED[k]}%`;
  return lang === 'zh' ? `${n} 根，球填滿${f}` : `${n} ${STEPS[k] === 1 ? 'lead' : 'leads'}, ${f} of the ball filled`;
};

function setUp(figure) {
  const lang = figure.closest('[data-l]').dataset.l; const canvas = figure.querySelector('canvas'); const range = figure.querySelector('input'); const button = figure.querySelector('button'); const line = figure.querySelector('.count');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const back = document.createElement('canvas'); const LAST = STEPS.length - 1;
  let adding = !calm; let seen = false; let marks = []; let angle = 0.6; let before = 0; let since = 0; let drawn = 0;
  range.max = String(LAST); range.value = String(calm ? LAST : 0); const at = () => Number(range.value);

  function build(n) {
    const w = canvas.clientWidth; const h = canvas.clientHeight; const k = min(2, devicePixelRatio || 1); back.width = canvas.width = round(w * k); back.height = canvas.height = round(h * k);
    const g = back.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round'; g.lineWidth = 0.5; g.strokeStyle = '#3a2408';
    const R = min(w, h) * 0.47; const q = R * THIN; const [ct, st] = [cos(0.5), sin(0.5)]; const see = (x, y, z) => [x, y * ct - z * st, y * st + z * ct]; const X = (v) => w / 2 + v; const Y = (v) => h / 2 - v; const parts = [];
    for (let i = 0; i < n; i += 1) {
      const [x, y, z] = direction(i); const s = hypot(x, y); const [c, d] = s > 1e-9 ? [x / s, y / s] : [1, 0]; const u = see(x, y, z); const p = see(z * c, z * d, -s); const r = see(-d, c, 0);
      for (const m of [1, -1]) if (n < 1000 || m * u[1] < 0.15) parts.push([u.map((v) => v * m), p, r]);
    }
    parts.sort((a, b) => b[0][1] - a[0][1]);
    for (const [u, p, r] of parts) {
      const l = hypot(u[0], u[2]) || 1; const a = (-u[2] / l) * q; const b = (u[0] / l) * q; const x = u[0] * R; const y = u[2] * R;
      g.fillStyle = '#b9803f'; g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(x + a), Y(y + b)); g.lineTo(X(x - a), Y(y - b)); g.lineTo(X(-a), Y(-b)); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = u[1] < 0 ? '#f3cd9b' : '#b9803f'; g.beginPath(); for (let j = 0; j < 14; j += 1) { const t = (j * PI) / 7; g.lineTo(X(x + q * (cos(t) * p[0] + sin(t) * r[0])), Y(y + q * (cos(t) * p[2] + sin(t) * r[2]))); } g.closePath(); g.fill(); g.stroke();
    }
    // a mark on each end circle that is not covered by another one in front of it
    marks = []; const near = new Map(); const gap = 1.7 * THIN; const m = q * 0.85;
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const [u, p, r] = parts[i]; if (u[1] >= 0) break; const [bx, by, bz] = u.map((v) => floor(v / gap)); let free = true;
      for (let x = bx - 1; x < bx + 2 && free; x += 1) for (let y = by - 1; y < by + 2 && free; y += 1) for (let z = bz - 1; z < bz + 2 && free; z += 1) for (const o of near.get(`${x},${y},${z}`) ?? []) if (hypot(o[0] - u[0], o[1] - u[1], o[2] - u[2]) < gap) { free = false; break; }
      if (!free) continue; const key = `${bx},${by},${bz}`; if (!near.has(key)) near.set(key, []); near.get(key).push(u); marks.push([X(u[0] * R), Y(u[2] * R), m * p[0], -m * p[2], m * r[0], -m * r[2]]);
    }
  }
  function spin() {
    const k = min(2, devicePixelRatio || 1); const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(back, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    g.strokeStyle = '#3a2408'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); const c = cos(angle); const s = sin(angle); for (const m of marks) { g.moveTo(m[0], m[1]); g.lineTo(m[0] + c * m[2] + s * m[4], m[1] + c * m[3] + s * m[5]); } g.stroke();
  }
  function show() {
    const text = tell(at(), lang); line.textContent = text; range.setAttribute('aria-valuetext', text); canvas.setAttribute('aria-label', text); button.textContent = word(calm ? (at() === LAST ? 'again' : 'next') : adding ? 'stop' : at() === LAST ? 'again' : 'more', lang);
    if (canvas.clientWidth > 0) { build(STEPS[at()]); spin(); }
  }
  function frame(now) {
    if (!seen) return; const dt = before ? min(60, now - before) : 0; before = now; angle += dt * 0.0016; drawn += dt; if (adding) since += dt;
    if (adding && since > 900) { since = 0; if (at() < LAST) range.value = String(at() + 1); if (at() === LAST) adding = false; show(); } else if (drawn > 33) { drawn = 0; spin(); }
    requestAnimationFrame(frame);
  }
  range.addEventListener('input', () => { adding = false; show(); });
  button.addEventListener('click', () => { if (calm) range.value = String((at() + 1) % STEPS.length); else { if (!adding && at() === LAST) range.value = '0'; adding = !adding; since = 0; } show(); });
  addEventListener('resize', () => { if (seen) show(); });
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { before = 0; show(); if (!calm) requestAnimationFrame(frame); } }).observe(canvas); show();
}
if (typeof document !== 'undefined') for (const figure of document.querySelectorAll('figure.ball')) setUp(figure);
