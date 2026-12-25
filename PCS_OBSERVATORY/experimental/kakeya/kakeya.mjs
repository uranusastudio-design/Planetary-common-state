/* The needle and the point: a needle of length 1 turns half a turn, in one of several ways. Nothing is sent anywhere.
 * "swept" counts a place again each time the needle passes over it; "covered" counts it once. */
const { PI, sin, cos, sqrt, min, max } = Math;
export const SIDE = 2 / sqrt(3);                       // side of the equilateral triangle of height 1
const add = (p, r, a) => [p[0] + r * cos(a), p[1] + r * sin(a)];
const CORNERS = [[0, 0], [SIDE / 2, 1], [SIDE, 0]];     // in the order the needle visits them
const TURN = 0.28; const SLIDE = 0.08;                  // share of the animation: three turns, two slides
const R = 0.25; const curve = (t) => [R * (2 * cos(t) + cos(2 * t)), R * (2 * sin(t) - sin(2 * t))];

/** Where the needle is after the part u (0 to 1) of its half turn: ends a and b, the point that does not move sideways, angle turned, area swept.
 *  way: 'point' (c = place of the point on the needle, 0 to 1), 'corners' or 'deltoid'. */
export function motion(way, u, c = 0) {
  u = min(1, max(0, u));
  if (way === 'point') { const t = PI * u; const o = [0, c - 0.5]; return { a: add(o, -c, t), b: add(o, 1 - c, t), point: o, turned: t, swept: (t * (c * c + (1 - c) ** 2)) / 2 }; }
  if (way === 'corners') {
    let k = 0; let s = u; while (k < 2 && s > TURN + SLIDE) { s -= TURN + SLIDE; k += 1; }
    const t = (min(1, s / TURN) * PI) / 3; const slide = max(0, s - TURN) / SLIDE; const angle = (k * PI) / 3 + t;   // direction from a to b
    const v = [CORNERS[k][0] - SIDE / 2, CORNERS[k][1] - 0.5]; const back = k === 1 ? -1 : 1; const at = add(v, back * slide * (SIDE - 1), angle);
    const a = k === 1 ? add(at, -1, angle) : at; return { a, b: add(a, 1, angle), point: at, turned: angle, swept: angle / 2 };
  }
  const t = 2 * PI * u; const m = (p) => [p[1], p[0] - 0.1875]; const turned = PI * u;
  return { a: m(curve(-t / 2)), b: m(curve(-t / 2 + PI)), point: m(curve(t)), turned, swept: (1.5 * turned + sin(6 * turned) / 12) / 4 };
}
/** The room the whole half turn takes, each place counted once. */
export const covered = (way, c = 0) => (way === 'point' ? (PI * (c * c + (1 - c) ** 2)) / 2 : way === 'corners' ? 1 / sqrt(3) : PI / 8);

export const WAYS = {
  end: ['point', 0, ['About one end', '繞著端點轉'], ['The point is at one end. The whole needle sweeps along behind it.', '點停在端點，整根針跟著它掃。']],
  middle: ['point', 0.5, ['About the middle', '繞著正中間轉'], ['The point is in the middle. Both halves turn together and take half the room.', '點停在正中間，兩半一起轉，只要一半的地方。']],
  corners: ['corners', 0, ['About the ends, at three corners', '在三個角，輪流繞端點轉'], ['An end turns by 60° in a corner, the needle slides along the side, then the other end turns. Sliding along itself takes no room.', '端點在角落自旋 60°，針沿著邊滑過去，換另一個端點自旋。沿著自己滑，不佔地方。']],
  deltoid: ['deltoid', 0, ['The point slides along the needle', '轉動的點沿著針滑'], ['The point keeps sliding from end to end. Every place is swept exactly three times.', '轉動的點在針上來回滑。每個地方剛好被掃過三次。']],
};
const WORDS = {
  play: ['Turn the needle', '讓針轉半圈'], pause: ['Pause', '暫停'], turn: ['How far it has turned', '轉到哪裡'], place: ['Move the turning point along the needle', '把轉動的點移到針上別的地方'],
  ways: ['Four ways to turn', '四種轉法'], room: ['room taken', '佔的地方'], turned: ['Turned', '已經轉了'], swept: ['Swept, overlaps counted again', '掃過的地方，重疊的重複算'],
  whole: ['Room taken by the half turn', '轉完半圈佔的地方'], times: ['Each place is swept, on average', '同一個地方平均掃過'], timesUnit: ['times', '次'],
  own: ['The point is somewhere else on the needle.', '點停在針上別的地方。'], picture: ['A needle turning, with the area it has swept', '一根正在轉的針，和它掃過的地方'],
};
export const say = (key, lang) => WORDS[key][lang === 'zh' ? 1 : 0];
export const number = (x) => x.toFixed(3);

if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id); const root = document.documentElement; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('needle'); const ctx = canvas.getContext('2d'); const VIEW = [2.36, 1.46]; const state = { way: 'point', c: 0, u: calm ? 1 : 0, playing: !calm };
  let lang = /[?&]lang=(zh|en)/.exec(location.search)?.[1] ?? (/^zh/i.test(navigator.language) ? 'zh' : 'en'); const L = () => (lang === 'zh' ? 1 : 0);
  const chosen = () => Object.keys(WAYS).find((k) => WAYS[k][0] === state.way && Math.abs(WAYS[k][1] - state.c) < 1e-9);

  function draw() {
    const scale = min(2, devicePixelRatio || 1); const w = canvas.clientWidth; const h = (w * VIEW[1]) / VIEW[0];
    if (canvas.width !== Math.round(w * scale)) { canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); }
    const k = canvas.width / VIEW[0]; const X = (p) => canvas.width / 2 + p[0] * k; const Y = (p) => canvas.height / 2 - p[1] * k; const px = k / 260;
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = 'rgba(90, 209, 200, .27)';
    const steps = Math.ceil(240 * state.u); let q = motion(state.way, 0, state.c);
    for (let i = 1; i <= steps; i += 1) { const n = motion(state.way, (state.u * i) / steps, state.c); ctx.beginPath(); ctx.moveTo(X(q.a), Y(q.a)); ctx.lineTo(X(q.b), Y(q.b)); ctx.lineTo(X(n.b), Y(n.b)); ctx.lineTo(X(n.a), Y(n.a)); ctx.fill(); q = n; }
    ctx.lineCap = 'round'; ctx.strokeStyle = '#eef3f8'; ctx.lineWidth = 3.4 * px; ctx.beginPath(); ctx.moveTo(X(q.a), Y(q.a)); ctx.lineTo(X(q.b), Y(q.b)); ctx.stroke();
    const x = X(q.point); const y = Y(q.point); ctx.strokeStyle = 'rgba(230, 168, 97, .35)'; ctx.lineWidth = 3 * px; ctx.beginPath(); ctx.arc(x, y, 0.062 * k, 0, 2 * PI); ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle = '#e6a861'; ctx.beginPath(); ctx.arc(x, y, 0.062 * k, 0, -2 * q.turned, true); if (q.turned > 0.002) ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 0.021 * k, 0, 2 * PI); ctx.fill();
    const all = covered(state.way, state.c); $('deg').textContent = `${Math.round((q.turned * 180) / PI)}°`; $('swept').textContent = number(q.swept); $('whole').textContent = number(all); $('times').textContent = `${(motion(state.way, 1, state.c).swept / all).toFixed(2)} ${say('timesUnit', lang)}`;
    $('turn').value = String(state.u);
  }
  function controls() {
    const now = chosen(); for (const r of document.querySelectorAll('input[name=way]')) r.checked = r.value === now;
    $('placeRow').classList.toggle('off', state.way !== 'point'); $('place').disabled = state.way !== 'point'; $('place').value = String(state.c); $('about').textContent = now ? WAYS[now][3][L()] : say('own', lang); $('play').textContent = say(state.playing ? 'pause' : 'play', lang);
  }
  function words() {
    root.lang = lang === 'zh' ? 'zh-Hant' : 'en'; for (const b of document.querySelectorAll('[data-lang]')) { b.classList.toggle('is-active', b.dataset.lang === lang); b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); }
    for (const e of document.querySelectorAll('[data-say]')) e.textContent = say(e.dataset.say, lang);
    for (const [k, v] of Object.entries(WAYS)) $(`name-${k}`).textContent = v[2][L()];
    canvas.setAttribute('aria-label', say('picture', lang)); document.title = lang === 'zh' ? '掛谷：針與點 | PCS' : 'Kakeya: the needle and the point | PCS'; controls(); draw();
  }
  let before = 0; function frame(now) { if (!state.playing) return; const dt = before ? min(60, now - before) : 0; before = now; state.u = min(1, state.u + dt / 6000); if (state.u >= 1) { state.playing = false; controls(); } draw(); if (state.playing) requestAnimationFrame(frame); }
  const play = (on) => { state.playing = on; before = 0; if (on && state.u >= 1) state.u = 0; controls(); draw(); if (on) requestAnimationFrame(frame); };
  const widest = covered('point', 0);
  for (const [k, [way, c]] of Object.entries(WAYS)) {
    const row = document.createElement('label'); row.className = 'way'; const r = Object.assign(document.createElement('input'), { type: 'radio', name: 'way', value: k }); const name = Object.assign(document.createElement('span'), { id: `name-${k}`, className: 'name' });
    const bar = Object.assign(document.createElement('span'), { className: 'bar' }); const fill = document.createElement('i'); fill.style.width = `${(100 * covered(way, c)) / widest}%`; bar.append(fill); row.append(r, name, bar, Object.assign(document.createElement('span'), { className: 'num', textContent: number(covered(way, c)) })); $('ways').append(row);
    r.addEventListener('change', () => { state.way = way; state.c = c; state.u = calm ? 1 : 0; play(!calm); });
  }
  $('play').addEventListener('click', () => play(!state.playing)); $('turn').addEventListener('input', (e) => { state.playing = false; state.u = Number(e.target.value); controls(); draw(); });
  $('place').addEventListener('input', (e) => { state.c = Number(e.target.value); state.playing = false; state.u = 1; controls(); draw(); });
  for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => { lang = b.dataset.lang; words(); });
  addEventListener('resize', draw); words(); if (state.playing) requestAnimationFrame(frame);
}
