/* Two pictures to operate. "thin": a ball full of leads, made half as thick again and again until only lines are left. "light": the point where the leads cross, lit until it is a star.
   The balls do not turn by themselves; only the small circle at each end spins. Nothing is sent anywhere. */
const { PI, sin, cos, asin, acos, atan2, sqrt, exp, min, max, round, floor, hypot, abs } = Math;
export const LONG = 60;                                       // mm, length of a lead
export const THICK = [8, 4, 2, 1, 0.5, 0.25, 0.125, 0];       // mm; 0 is a line
const TWIST = 2.399963;                                       // each ring starts a little further round than the one before
/** Leads set ring by ring through the center, end circles not overlapping: the angle between rings, how many rings, and how many circles ring k holds. One half of the ball is enough: the other half is the other ends. */
export function rings(d) { const w = 2 * asin(d / LONG); const m = floor((PI / 2 - w / 2) / w); const a = PI / 2 / (m + 0.5); return { a, m, holds: (k) => (k ? floor(PI / asin(min(1, d / LONG / sin(k * a)))) : 1) }; }
export function count(d) { if (!d) return Infinity; const r = rings(d); let n = 0; for (let k = 0; k <= r.m; k += 1) n += r.holds(k); return n; }
export const center = (r, k, j) => { const f = k * TWIST + (2 * PI * j) / r.holds(k); return [sin(k * r.a) * cos(f), sin(k * r.a) * sin(f), cos(k * r.a)]; };
const apart = (p, q) => 2 * asin(min(1, hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 2));
/** The lead nearest to a direction, and how many degrees away it is. */
export function nearest(direction, d) {
  if (!d) return { angle: 0, at: direction }; const s = direction[2] < 0 ? -1 : 1; const e = direction.map((v) => v * s); const r = rings(d); const near = round(acos(min(1, e[2])) / r.a); let best = { angle: 9 };
  for (const flip of [1, -1]) { const u = e.map((v) => v * flip); if (flip < 0 && near < r.m - 1) break; const f = atan2(u[1], u[0]);
    for (let k = max(0, near - 2); k <= min(r.m, near + 2); k += 1) { const n = r.holds(k); const j = round(((f - k * TWIST) * n) / (2 * PI)); for (let i = -1; i <= 1; i += 1) { const c = center(r, k, j + i); const g = apart(c, u); if (g < best.angle) best = { angle: g, at: c.map((v) => v * s * flip) }; } } }
  return { angle: (best.angle * 180) / PI, at: best.at };
}
const say = (lang, en, zh) => (lang === 'zh' ? zh : en);
export const tellThin = (i, lang) => (THICK[i] ? say(lang, `${THICK[i]} mm thick: ${count(THICK[i]).toLocaleString('en-US')} directions`, `${THICK[i]} 公釐粗：${count(THICK[i]).toLocaleString('en-US')} 個方向`) : say(lang, 'Only a line: directions without end', '只剩一條線：方向數不完'));
export const tellNear = (i, direction, lang) => { if (!THICK[i]) return say(lang, 'There is a line in the very direction you picked', '你選的方向，剛好就有一條線'); const g = nearest(direction, THICK[i]).angle; const t = g.toFixed(g < 1 ? 2 : 1); return say(lang, `The direction you picked is ${t}° from the nearest lead`, `你選的方向，離最近的一根 ${t} 度`); };
export const tellLight = (v, lang) => (v <= 0 ? say(lang, 'All leads cross in one point', '所有筆芯，交叉在同一個點') : v < 100 ? say(lang, 'The center point lights up', '中心點亮起來') : say(lang, 'A star: its light goes in every direction', '一顆恆星：光往每一個方向走'));
const WORDS = { half: ['Half as thick', '再細一半'], line: ['Down to a line', '變成一條線'], back: ['Start again', '從頭來'], light: ['Light the center point', '點亮中心點'], stop: ['Stop', '停'] };
export const word = (key, lang) => WORDS[key][lang === 'zh' ? 1 : 0];

const VERTEX = 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}';
const FRAGMENT = `precision highp float;uniform vec2 C;uniform float R,A,S,angle,glow;uniform vec3 X,Y,F,P,N;const float PI=3.141592653589793;
void main(){vec2 v=(gl_FragCoord.xy-C)/R;float r=length(v);float halo=glow*.62*exp(-max(0.,r-1.)*4.)*smoothstep(1.24,1.02,r);vec4 around=vec4(vec3(1.,.8,.42)*halo,halo);
if(r>=1.+1./R){gl_FragColor=around;return;}
vec3 p=vec3(v,sqrt(max(0.,1.-r*r)));vec3 d=normalize(p.x*X+p.y*Y+p.z*F);float side=d.z<0.?-1.:1.;vec3 e=d*side;float px=1./(R*max(p.z,.12));
vec3 light=vec3(.953,.804,.608),dark=vec3(.227,.141,.031),gap=vec3(.294,.192,.082);vec3 col=mix(gap,light,.8);
if(S>0.){float k=floor(acos(min(1.,e.z))/A+.5);float n=k<.5?1.:floor(PI/asin(min(1.,S/sin(k*A)))+.0005);float o=k*2.399963;float f=o+floor((atan(e.y,e.x)-o)*n/(2.*PI)+.5)*2.*PI/n;
vec3 c=vec3(sin(k*A)*cos(f),sin(k*A)*sin(f),cos(k*A));float g=length(e-c);vec3 a1=k<.5?vec3(1.,0.,0.):normalize(vec3(-c.y,c.x,0.));vec3 a2=cross(c,a1);vec2 w=vec2(dot(e-c,a1),dot(e-c,a2));
w=vec2(w.x*cos(angle)+w.y*sin(angle),w.y*cos(angle)-w.x*sin(angle));vec3 face=light;if(length(c*side-N)<S*.3)face=vec3(.42,.86,.82);
float mark=smoothstep(.06*S+px,.06*S,abs(w.y))*step(0.,w.x)*step(w.x,.82*S);vec3 one=mix(face,dark,mark);one=mix(one,dark,smoothstep(S-min(2.2*px,.3*S),S-min(px,.14*S),g));one=mix(one,gap,smoothstep(S-min(px,.14*S),S,g));
col=mix(col,one,smoothstep(2.5,9.,2.*S*R*max(p.z,.3)));}
col*=.34+.66*p.z;vec3 lit=mix(vec3(.93,.62,.2),vec3(1.,.93,.68),pow(p.z,.7));col=mix(col,lit,glow);
float q=length(d-P)*R*max(p.z,.12)/ (R*.028+2.);float ring=smoothstep(.45,.6,q)*smoothstep(1.1,.95,q);col=mix(col,vec3(.05,.3,.33),smoothstep(1.35,1.,q)*.55*step(q,1.35));col=mix(col,vec3(.62,1.,.95),ring);
float cover=clamp((1.-r)*R+.5,0.,1.);gl_FragColor=mix(around,vec4(col,1.),cover);}`;

const soon = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Runs draw(ms since the last time) about 30 times a second, only while the picture is on the screen. */
function whileSeen(canvas, draw, calm) {
  let seen = false; let last = 0; const frame = (now) => { if (!seen) return; if (now - last > 32) { const dt = last ? min(60, now - last) : 0; last = now; draw(dt); } requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { last = 0; draw(0); if (!calm) requestAnimationFrame(frame); } }).observe(canvas); addEventListener('resize', () => draw(0)); draw(0);
}
function fit(canvas) { const w = canvas.clientWidth; const h = canvas.clientHeight; if (!w) return null; const k = min(2, devicePixelRatio || 1); const [a, b] = [round(w * k), round(h * k)]; if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } return { w, h, k }; }

function thin(figure) {
  const lang = figure.closest('[data-l]').dataset.l; const canvas = figure.querySelector('canvas'); const range = figure.querySelector('input'); const button = figure.querySelector('button'); const [many, near] = figure.querySelectorAll('.count, .near'); const calm = soon();
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); const LAST = THICK.length - 1; let yaw = 0.35; let tilt = 0.55; let angle = 0.6; let glow = 0; let pick = [0.62, 0.48, 0.62]; { const l = hypot(...pick); pick = pick.map((v) => v / l); }
  let hold = null; let U; const at = () => Number(range.value);
  if (gl) {
    const program = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.bindAttribLocation(program, 0, 'v'); gl.linkProgram(program); if (gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); U = (name) => gl.getUniformLocation(program, name); }
  }
  if (!U) canvas.hidden = true; // no WebGL: the numbers still work
  const basis = () => { const [cy, sy, ct, st] = [cos(yaw), sin(yaw), cos(tilt), sin(tilt)]; return { F: [ct * cy, ct * sy, st], X: [-sy, cy, 0], Y: [-st * cy, -st * sy, ct] }; };
  const radius = () => min(canvas.clientHeight * 0.4, canvas.clientWidth * 0.4);
  function draw(dt) {
    const target = at() === LAST ? 1 : 0; glow = calm || !dt ? (calm ? target : glow) : glow + (target - glow) * (1 - exp(-dt / 420)); if (abs(glow - target) < 0.004) glow = target; angle += dt * 0.0016;
    if (!U) return; const s = fit(canvas); if (!s) return; const d = THICK[at()]; const b = basis(); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U('C'), canvas.width / 2, canvas.height / 2); gl.uniform1f(U('R'), radius() * s.k);
    gl.uniform1f(U('A'), d ? rings(d).a : 1); gl.uniform1f(U('S'), d / LONG); gl.uniform1f(U('angle'), angle); gl.uniform1f(U('glow'), glow); for (const n of ['X', 'Y', 'F']) gl.uniform3f(U(n), ...b[n]); gl.uniform3f(U('P'), ...pick); gl.uniform3f(U('N'), ...nearest(pick, d).at); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function show() { const i = at(); many.textContent = tellThin(i, lang); near.textContent = tellNear(i, pick, lang); range.setAttribute('aria-valuetext', many.textContent); button.textContent = word(i === LAST ? 'back' : i === LAST - 1 ? 'line' : 'half', lang); draw(0); }
  range.max = String(LAST); range.value = '0'; range.addEventListener('input', show); button.addEventListener('click', () => { range.value = String(at() === LAST ? 0 : at() + 1); show(); });
  canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!hold) return; const [dx, dy] = [e.clientX - hold.x, e.clientY - hold.y]; hold.far += hypot(dx, dy); hold.x = e.clientX; hold.y = e.clientY; if (hold.far < 5) return; yaw -= dx / radius(); tilt = max(-1.5, min(1.5, tilt + dy / radius())); draw(0); });
  canvas.addEventListener('pointercancel', () => { hold = null; });
  canvas.addEventListener('pointerup', (e) => {
    const tap = hold && hold.far < 5; hold = null; if (!tap) return; const box = canvas.getBoundingClientRect(); const x = (e.clientX - box.left - box.width / 2) / radius(); const y = -(e.clientY - box.top - box.height / 2) / radius(); if (hypot(x, y) > 0.98) return;
    const z = sqrt(1 - x * x - y * y); const b = basis(); pick = [0, 1, 2].map((i) => x * b.X[i] + y * b.Y[i] + z * b.F[i]); show();
  });
  whileSeen(canvas, draw, calm); show();
}

const LEADS = 90;
/** Direction of lead number i, evenly spread over all directions. */
export function direction(i) { const f = i * 0.5698402909980532 * 2 * PI; const z = 1 - ((i * 0.7548776662466927) % 1); const s = sqrt(1 - z * z); return [s * cos(f), s * sin(f), z]; }
function light(figure) {
  const lang = figure.closest('[data-l]').dataset.l; const canvas = figure.querySelector('canvas'); const range = figure.querySelector('input'); const button = figure.querySelector('button'); const line = figure.querySelector('.count'); const calm = soon(); let going = false; let value = 0; let angle = 0.6;
  const [ct, st] = [cos(0.5), sin(0.5)]; const see = ([x, y, z]) => [x, z * ct + y * st, z * st - y * ct]; const ends = []; // x to the right, y up, z toward the reader
  for (let i = 0; i < LEADS; i += 1) { const u = see(direction(i)); for (const m of [1, -1]) ends.push(u.map((v) => v * m)); } ends.sort((a, b) => a[2] - b[2]);
  function draw(dt) {
    angle += dt * 0.0016; if (going) { value = min(100, value + dt / 55); range.value = String(round(value)); if (value >= 100) going = false; tell(); }
    const s = fit(canvas); if (!s) return; const g = canvas.getContext('2d'); g.setTransform(s.k, 0, 0, s.k, 0, 0); g.clearRect(0, 0, s.w, s.h); const R = min(s.h * 0.36, s.w * 0.36); const q = R * 0.022; const t = value / 100; const star = t <= 0 ? 0 : (0.05 + 0.95 * t * t * (3 - 2 * t)); const late = max(0, (star - 0.55) / 0.45);
    g.translate(s.w / 2, s.h / 2); g.scale(1, -1);
    const reach = R * star * 1.36; if (star) { const h = g.createRadialGradient(0, 0, R * star * 0.8, 0, 0, max(reach, R * star + 14)); h.addColorStop(0, 'rgba(255,196,92,.55)'); h.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, max(reach, R * star + 14), 0, 7); g.fill(); }
    if (late) { g.lineCap = 'round'; for (const u of ends) { const l = hypot(u[0], u[1]); if (l < 0.72) continue; const to = 1.04 + 0.34 * late; g.strokeStyle = `rgba(255,214,132,${0.5 * late * l})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(u[0] * R, u[1] * R); g.lineTo(u[0] * R * to, u[1] * R * to); g.stroke(); } }
    const rod = (u) => { // the part of the lead outside the star
      const l = hypot(u[0], u[1]) || 1; const [a, b] = [(-u[1] / l) * q, (u[0] / l) * q]; const [x, y, i, j] = [u[0] * R, u[1] * R, u[0] * R * star, u[1] * R * star]; const bright = 0.55 + 0.45 * max(0, u[2]);
      g.fillStyle = `rgb(${round(196 * bright)},${round(138 * bright)},${round(70 * bright)})`; g.strokeStyle = '#3a2408'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(i + a, j + b); g.lineTo(x + a, y + b); g.lineTo(x - a, y - b); g.lineTo(i - a, j - b); g.closePath(); g.fill(); g.stroke();
      if (u[2] <= 0) return; g.save(); g.translate(x, y); g.rotate(atan2(u[1], u[0])); g.scale(max(0.08, u[2]), 1); g.fillStyle = '#f3cd9b'; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.stroke(); g.rotate(angle); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(q * 0.85, 0); g.stroke(); g.restore();
    };
    if (star < 1) for (const u of ends) if (u[2] <= 0) rod(u);
    if (star) { const r = R * star; const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, '#fff6d8'); f.addColorStop(0.45, '#ffdf86'); f.addColorStop(0.85, '#f7b13c'); f.addColorStop(1, '#e08a1c'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }
    if (star < 1) for (const u of ends) if (u[2] > 0) rod(u);
    { const r = R * (star + 0.2); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, 'rgba(255,240,196,.95)'); f.addColorStop(0.35, 'rgba(255,205,110,.55)'); f.addColorStop(1, 'rgba(255,180,70,0)'); g.globalAlpha = max(0, 0.55 + min(0.45, t * 6) - star * 1.6); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  function tell() { const text = tellLight(value, lang); if (line.textContent !== text) line.textContent = text; range.setAttribute('aria-valuetext', text); button.textContent = word(going ? 'stop' : value >= 100 ? 'back' : 'light', lang); }
  range.addEventListener('input', () => { going = false; value = Number(range.value); tell(); draw(0); });
  button.addEventListener('click', () => { if (going) going = false; else if (value >= 100) value = 0; else if (calm) value = 100; else going = true; range.value = String(round(value)); tell(); draw(0); });
  range.value = '0'; tell(); whileSeen(canvas, draw, calm);
}
if (typeof document !== 'undefined') { for (const f of document.querySelectorAll('figure[data-try="thin"]')) thin(f); for (const f of document.querySelectorAll('figure[data-try="light"]')) light(f); }
