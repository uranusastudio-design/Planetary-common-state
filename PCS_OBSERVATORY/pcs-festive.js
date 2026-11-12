/*
 * pcs-festive.js — seasonal decoration for the observatory.
 *
 * Three things, each with its own switch in the top navigation, all on by
 * default and remembered per visitor:
 *
 *   Snow    a light snowfall over the observatory page.
 *   Sleigh  Santa and two reindeer circling the Earth globe.
 *   Music   "Jingle Bells", synthesised in the browser (see below).
 *
 * This file only reads the page. It does not touch app.js state, the Cesium
 * scene, its entities, data sources, imagery, lighting or camera: the sleigh
 * is drawn on its own canvas above the globe, at a point on an orbit
 * projected through the current camera, and hidden when the Earth is behind
 * it or when the globe is showing another body. Neither layer receives
 * pointer events. The entry page is frozen, so nothing starts until ENTER
 * has removed it.
 *
 * Decoration, not data: the orbit is not an observation and nothing here
 * feeds PCS.
 */
(function initializePcsFestive(global) {
  "use strict";

  const doc = global.document;
  if (!doc || global.PCSFestive) return;

  // The season ends after Christmas Day, at midnight in the visitor's own
  // time zone (Alvin, 2026-11-12: 「聖誕節後自動關掉」). From then on nothing
  // starts and no switch is shown; a page left open across that midnight
  // turns everything off at the next frame or music tick.
  const SEASON_END = new Date(2026, 11, 26).getTime();
  const seasonOver = () => Date.now() >= SEASON_END;
  if (seasonOver()) return;

  const STORAGE = { snow: "pcs-festive-snow", sleigh: "pcs-festive-sleigh", music: "pcs-festive-music" };
  const KEYS = ["snow", "sleigh", "music"];
  const ICONS = { snow: "❄", sleigh: "🛷", music: "🔔" };
  const COPY = {
    en: { group: "Seasonal", snow: "Snow", sleigh: "Sleigh", music: "Music", on: "on", off: "off" },
    "zh-TW": { group: "節慶", snow: "飄雪", sleigh: "雪橇", music: "音樂", on: "開", off: "關" },
    ja: { group: "季節", snow: "雪", sleigh: "そり", music: "音楽", on: "オン", off: "オフ" },
    ko: { group: "계절", snow: "눈", sleigh: "썰매", music: "음악", on: "켜짐", off: "꺼짐" },
  };

  const reducedMotion = global.matchMedia?.("(prefers-reduced-motion: reduce)");

  function readSetting(key) {
    try {
      const stored = global.localStorage.getItem(STORAGE[key]);
      if (stored === "on") return true;
      if (stored === "off") return false;
    } catch (error) {
      // Storage may be unavailable; fall through to the default.
    }
    // Motion respects the system's reduced-motion setting; sound is not motion.
    return key === "music" ? true : !reducedMotion?.matches;
  }

  function writeSetting(key, value) {
    try {
      global.localStorage.setItem(STORAGE[key], value ? "on" : "off");
    } catch (error) {
      // The switch still works for this visit.
    }
  }

  const state = { snow: readSetting("snow"), sleigh: readSetting("sleigh"), music: readSetting("music") };

  function language() {
    const lang = global.PCSI18n?.getLanguage?.() || doc.documentElement.lang || "en";
    return COPY[lang] ? lang : "en";
  }

  /* ---------- switches ---------- */

  const style = doc.createElement("style");
  style.textContent = `
    .pcs-festive-controls { display: grid; gap: 4px; min-width: 0; }
    .pcs-festive-controls__row { display: flex; gap: 6px; min-width: 0; }
    .pcs-festive-toggle {
      flex: 1 1 0; min-width: 0; min-height: 36px;
      border: 1px solid var(--border, #1e293b); border-radius: 8px;
      padding: 6px 8px; color: var(--muted, #94a3b8); background: #07111f;
      font: inherit; font-size: 0.78rem; white-space: nowrap; cursor: pointer;
    }
    .pcs-festive-toggle[aria-pressed="true"] { color: var(--text, #e2e8f0); border-color: rgba(226, 232, 240, 0.45); }
    .pcs-festive-toggle:focus-visible { outline: none; border-color: var(--cyan, #22d3ee); box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.16); }
    .pcs-festive-layer { position: fixed; pointer-events: none; }
  `;
  doc.head.appendChild(style);

  const controls = doc.createElement("div");
  controls.className = "pcs-festive-controls";
  controls.setAttribute("role", "group");
  const groupLabel = doc.createElement("span");
  groupLabel.id = "pcs-festive-label";
  controls.setAttribute("aria-labelledby", groupLabel.id);
  const row = doc.createElement("div");
  row.className = "pcs-festive-controls__row";
  const buttons = {};
  KEYS.forEach((key) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "pcs-festive-toggle";
    button.dataset.festive = key;
    button.addEventListener("click", () => setEnabled(key, !state[key]));
    buttons[key] = button;
    row.appendChild(button);
  });
  controls.append(groupLabel, row);

  function renderControls() {
    const copy = COPY[language()];
    groupLabel.textContent = copy.group;
    KEYS.forEach((key) => {
      const button = buttons[key];
      button.textContent = `${ICONS[key]} ${copy[key]}`;
      button.setAttribute("aria-pressed", String(state[key]));
      button.title = `${copy[key]}: ${state[key] ? copy.on : copy.off}`;
    });
  }

  function mountControls() {
    const nav = doc.querySelector(".global-nav .nav-controls");
    if (nav && !controls.isConnected) nav.appendChild(controls);
    renderControls();
  }

  global.addEventListener("pcs:languagechange", renderControls);

  /* ---------- canvases ---------- */

  function makeLayer(zIndex) {
    const canvas = doc.createElement("canvas");
    canvas.className = "pcs-festive-layer";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.zIndex = String(zIndex);
    canvas.style.display = "none";
    return canvas;
  }

  const snowCanvas = makeLayer(9990);
  const sleighCanvas = makeLayer(5);
  const ratio = () => Math.min(global.devicePixelRatio || 1, 2);

  function sizeCanvas(canvas, left, top, width, height) {
    const r = ratio();
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const w = Math.max(1, Math.round(width * r));
    const h = Math.max(1, Math.round(height * r));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return ctx;
  }

  /* ---------- snow ---------- */

  let flakes = [];

  function seedFlakes(width, height) {
    const target = Math.round(Math.min(160, Math.max(40, (width * height) / 11000)));
    while (flakes.length < target) flakes.push(newFlake(width, height, true));
    if (flakes.length > target) flakes.length = target;
  }

  function newFlake(width, height, anywhere) {
    const radius = 0.8 + Math.random() * 2.2;
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -radius * 2,
      radius,
      fall: 18 + radius * 14 + Math.random() * 12,
      sway: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5,
    };
  }

  function drawSnow(dt, time) {
    const width = global.innerWidth;
    const height = global.innerHeight;
    const ctx = sizeCanvas(snowCanvas, 0, 0, width, height);
    seedFlakes(width, height);
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < flakes.length; i += 1) {
      const f = flakes[i];
      f.y += f.fall * dt;
      const x = f.x + Math.sin(time * 0.6 + f.phase) * f.sway;
      if (f.y - f.radius > height) flakes[i] = newFlake(width, height, false);
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(((x % width) + width) % width, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- sleigh ---------- */

  const ORBIT = {
    altitude: 1800000, // metres above the mean radius
    radius: 6371000,
    period: 48, // seconds per lap
    inclination: (32 * Math.PI) / 180,
    node: (-40 * Math.PI) / 180,
  };
  const trail = [];
  let earthCheck = { at: -Infinity, ok: false };

  function earthIsShowing(time) {
    if (time - earthCheck.at < 0.5) return earthCheck.ok;
    let ok = false;
    try {
      const ownership = global.PCSEarthRenderOwnership;
      ok = Boolean(ownership?.isActive?.()) && ownership.debug?.().activeCelestialTargetId === "earth";
    } catch (error) {
      ok = false;
    }
    earthCheck = { at: time, ok };
    return ok;
  }

  function orbitPoint(Cesium, theta) {
    const r = ORBIT.radius + ORBIT.altitude;
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta) * Math.cos(ORBIT.inclination);
    const z = r * Math.sin(theta) * Math.sin(ORBIT.inclination);
    const c = Math.cos(ORBIT.node);
    const s = Math.sin(ORBIT.node);
    return new Cesium.Cartesian3(x * c - y * s, x * s + y * c, z);
  }

  function toWindow(Cesium, scene, point) {
    const transform = Cesium.SceneTransforms;
    const fn = transform.worldToWindowCoordinates || transform.wgs84ToWindowCoordinates;
    return fn.call(transform, scene, point);
  }

  function drawSleigh(time) {
    const Cesium = global.Cesium;
    const viewer = global.PCSEarthLayerRuntime?.viewerProvider?.();
    const host = doc.querySelector("#cesium-globe");
    if (!Cesium || !viewer || viewer.isDestroyed?.() || !host || !earthIsShowing(time)) return false;
    const rect = host.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40 || rect.bottom < 0 || rect.top > global.innerHeight) return false;

    const ctx = sizeCanvas(sleighCanvas, rect.left, rect.top, rect.width, rect.height);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const scene = viewer.scene;
    const theta = ((time % ORBIT.period) / ORBIT.period) * Math.PI * 2;
    const here = orbitPoint(Cesium, theta);
    const ahead = orbitPoint(Cesium, theta + 0.015);
    const occluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84, scene.camera.positionWC);
    const visible = occluder.isPointVisible(here);
    const p = visible ? toWindow(Cesium, scene, here) : undefined;
    const q = visible ? toWindow(Cesium, scene, ahead) : undefined;

    // Window coordinates are in the Cesium canvas's CSS pixels.
    const canvas = scene.canvas;
    const sx = rect.width / (canvas.clientWidth || rect.width);
    const sy = rect.height / (canvas.clientHeight || rect.height);

    if (p && q) trail.push({ x: p.x * sx, y: p.y * sy, t: time });
    while (trail.length && time - trail[0].t > 1.6) trail.shift();
    if (!p || !q) trail.length = 0;
    trail.forEach((dot) => {
      const age = (time - dot.t) / 1.6;
      ctx.globalAlpha = Math.max(0, 0.7 * (1 - age));
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 1.6 + 1.2 * (1 - age), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (!p || !q) return true;

    // Sized like an object about 5,000 km long at the sleigh's distance, so it
    // keeps roughly 40 % of the Earth's apparent diameter as the camera moves.
    const distance = Cesium.Cartesian3.distance(scene.camera.positionWC, here);
    const fovy = scene.camera.frustum?.fovy || Math.PI / 3;
    const metresToPixels = rect.height / (2 * distance * Math.tan(fovy / 2));
    const size = Math.max(34, Math.min(120, 5.0e6 * metresToPixels));
    let angle = Math.atan2(q.y - p.y, q.x - p.x);
    const mirrored = Math.abs(angle) > Math.PI / 2;
    if (mirrored) angle += Math.PI;

    ctx.save();
    ctx.translate(p.x * sx, p.y * sy);
    ctx.rotate(angle);
    if (mirrored) ctx.scale(-1, 1);
    paintSleigh(ctx, size / 40, time);
    ctx.restore();
    return true;
  }

  // Drawn facing +x, one unit = size / 40 pixels, centred on the sleigh.
  function paintSleigh(ctx, u, time) {
    const gallop = Math.sin(time * 9);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Harness.
    ctx.strokeStyle = "#d4a017";
    ctx.lineWidth = 0.6 * u;
    ctx.beginPath();
    ctx.moveTo(7 * u, -2 * u);
    ctx.lineTo(16 * u, -3 * u);
    ctx.lineTo(28 * u, -3.4 * u);
    ctx.stroke();

    [[16, 0], [28, 1]].forEach(([x, index]) => paintReindeer(ctx, u, x, index === 1, gallop * (index ? -1 : 1)));

    // Runner.
    ctx.strokeStyle = "#e8c35a";
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    ctx.moveTo(-11 * u, 4.2 * u);
    ctx.lineTo(7 * u, 4.2 * u);
    ctx.quadraticCurveTo(10 * u, 4.2 * u, 9.5 * u, 1.5 * u);
    ctx.stroke();

    // Gifts, wrapped with ribbon and a bow, tallest at the back so every bow
    // shows. Each stands on the sleigh body (bottom edge at -1.5).
    paintGift(ctx, u, -12.6, -7.1, 3.4, 5.6, "#f5f5f5", "#d32f2f");
    paintGift(ctx, u, -9.4, -5.3, 3, 3.8, "#2e7d32", "#ffd54f");
    paintGift(ctx, u, -6.6, -4.5, 2.8, 3, "#1565c0", "#f48fb1");

    // Santa, sitting forward of the gifts.
    ctx.save();
    ctx.translate(1.6 * u, 0);
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.ellipse(-2 * u, -4 * u, 3.2 * u, 3.6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f2c9a0";
    ctx.beginPath();
    ctx.arc(-1.4 * u, -8.6 * u, 1.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-0.9 * u, -7 * u, 1.9 * u, 1.6 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.moveTo(-3.4 * u, -9.6 * u);
    ctx.lineTo(0.6 * u, -9.6 * u);
    ctx.lineTo(-3.8 * u, -13.4 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-3.9 * u, -13.4 * u, 0.8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3.6 * u, -10.2 * u, 4.4 * u, 0.9 * u);

    ctx.restore();

    // Sleigh body.
    ctx.fillStyle = "#b71c1c";
    ctx.beginPath();
    ctx.moveTo(-12 * u, -1.5 * u);
    ctx.lineTo(4 * u, -1.5 * u);
    ctx.quadraticCurveTo(9 * u, -2 * u, 8 * u, -5 * u);
    ctx.lineTo(9.5 * u, -5 * u);
    ctx.quadraticCurveTo(11 * u, 2.6 * u, 4 * u, 2.6 * u);
    ctx.lineTo(-10 * u, 2.6 * u);
    ctx.quadraticCurveTo(-12.5 * u, 2.6 * u, -12 * u, -1.5 * u);
    ctx.fill();
    ctx.strokeStyle = "#e8c35a";
    ctx.lineWidth = 0.5 * u;
    ctx.beginPath();
    ctx.moveTo(-11 * u, 0.6 * u);
    ctx.lineTo(5 * u, 0.6 * u);
    ctx.stroke();
  }

  // A box from (x, y) to (x + w, y + h) in units, ribbon crossing it and a
  // two-loop bow on the lid.
  function paintGift(ctx, u, x, y, w, h, paper, ribbon) {
    ctx.fillStyle = paper;
    ctx.fillRect(x * u, y * u, w * u, h * u);
    ctx.fillStyle = ribbon;
    const band = Math.max(0.55, w * 0.16);
    ctx.fillRect((x + w / 2 - band / 2) * u, y * u, band * u, h * u);
    ctx.fillRect(x * u, (y + h / 2 - band / 2) * u, w * u, band * u);
    const cx = (x + w / 2) * u;
    const cy = y * u;
    const loop = Math.max(0.9, w * 0.26) * u;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(cx + side * loop * 0.75, cy - loop * 0.45, loop * 0.8, loop * 0.5, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(cx, cy - loop * 0.2, loop * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  function paintReindeer(ctx, u, x, leader, gallop) {
    ctx.save();
    ctx.translate(x * u, -2 * u);
    ctx.strokeStyle = "#6d4424";
    ctx.lineWidth = 0.7 * u;
    // Legs.
    ctx.beginPath();
    ctx.moveTo(-3 * u, 1 * u);
    ctx.lineTo((-4.2 + gallop) * u, 4 * u);
    ctx.moveTo(-1.8 * u, 1 * u);
    ctx.lineTo((-1 - gallop) * u, 4 * u);
    ctx.moveTo(2 * u, 1 * u);
    ctx.lineTo((3 + gallop) * u, 4 * u);
    ctx.moveTo(3 * u, 1 * u);
    ctx.lineTo((4.2 - gallop) * u, 3.6 * u);
    ctx.stroke();
    // Body, neck, head.
    ctx.fillStyle = "#8d5a2b";
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4 * u, 1.9 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3 * u, -1 * u);
    ctx.lineTo(5 * u, -3.6 * u);
    ctx.lineTo(6.2 * u, -3 * u);
    ctx.lineTo(4.4 * u, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6.2 * u, -3.8 * u, 1.6 * u, 1 * u, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Antlers.
    ctx.strokeStyle = "#c9a26b";
    ctx.lineWidth = 0.45 * u;
    ctx.beginPath();
    ctx.moveTo(5.6 * u, -4.6 * u);
    ctx.lineTo(4.6 * u, -7.2 * u);
    ctx.moveTo(5 * u, -6 * u);
    ctx.lineTo(3.8 * u, -6.4 * u);
    ctx.moveTo(6.2 * u, -4.6 * u);
    ctx.lineTo(6.6 * u, -7.4 * u);
    ctx.moveTo(6.5 * u, -6.4 * u);
    ctx.lineTo(7.6 * u, -6.9 * u);
    ctx.stroke();
    // Nose.
    ctx.fillStyle = leader ? "#ff3b30" : "#3b2414";
    if (leader) {
      ctx.shadowColor = "rgba(255, 70, 50, 0.9)";
      ctx.shadowBlur = 3 * u;
    }
    ctx.beginPath();
    ctx.arc(7.7 * u, -3.5 * u, (leader ? 0.75 : 0.5) * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- music ---------- */

  /*
   * "Jingle Bells" (James Lord Pierpont, 1857; public domain), the chorus,
   * synthesised with Web Audio from a note list — MIDI note numbers and
   * lengths in beats — so no audio file is fetched. Browsers allow sound only
   * after the visitor has interacted with the page; the ENTER click is that
   * interaction, so with the switch on the music starts as the observatory
   * opens.
   */
  const E = 64, F = 65, G = 67, D = 62, C = 60;
  const LINE_A = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4]];
  const MELODY = [
    ...LINE_A,
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
    [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
    ...LINE_A,
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
    [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
  ];
  // One chord root per bar (C major): C C C C | F C D G | C C C C | F C G C.
  const BASS = [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48];
  const BEAT = 60 / 176;
  const LOOP_BEATS = 64 + 4; // sixteen bars and a bar of rest

  const music = { ctx: null, master: null, unlocked: false, playing: false, timer: 0, loopStart: 0 };
  const hz = (note) => 440 * 2 ** ((note - 69) / 12);

  function tone(time, note, length, type, volume) {
    const ctx = music.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz(note), time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(gain).connect(music.master);
    osc.start(time);
    osc.stop(time + length + 0.05);
  }

  function scheduleLoop(start) {
    let beat = 0;
    MELODY.forEach(([note, beats]) => {
      const t = start + beat * BEAT;
      const len = Math.max(0.18, beats * BEAT * 0.92);
      tone(t, note, len, "triangle", 0.5);
      tone(t, note + 24, Math.min(len, 0.5), "sine", 0.12); // bell-like overtone
      beat += beats;
    });
    BASS.forEach((root, bar) => {
      const t = start + bar * 4 * BEAT;
      tone(t, root, 2 * BEAT * 0.9, "sine", 0.32);
      tone(t + 2 * BEAT, root + 7, 2 * BEAT * 0.9, "sine", 0.26);
      for (let k = 0; k < 4; k += 1) tone(t + (k + 0.5) * BEAT, 96, 0.07, "square", 0.05); // sleigh bells
    });
  }

  function musicTick() {
    if (!music.playing || endSeasonIfOver()) return;
    const now = music.ctx.currentTime;
    if (now + 0.5 > music.loopStart) {
      scheduleLoop(music.loopStart);
      music.loopStart += LOOP_BEATS * BEAT;
    }
  }

  function updateMusic() {
    const wanted = state.music && music.unlocked && !doc.hidden && !doc.querySelector("#pcs-intro");
    if (wanted && !music.playing) {
      if (!music.ctx) {
        const AudioContextClass = global.AudioContext || global.webkitAudioContext;
        if (!AudioContextClass) return;
        music.ctx = new AudioContextClass();
        music.master = music.ctx.createGain();
        music.master.connect(music.ctx.destination);
      }
      music.ctx.resume?.();
      music.master.gain.cancelScheduledValues(music.ctx.currentTime);
      music.master.gain.setValueAtTime(0.0001, music.ctx.currentTime);
      // 0.18 = three times the first release's 0.06 (Alvin: too quiet).
      music.master.gain.exponentialRampToValueAtTime(0.18, music.ctx.currentTime + 1.2);
      music.loopStart = music.ctx.currentTime + 0.3;
      music.playing = true;
      musicTick();
      music.timer = global.setInterval(musicTick, 250);
    } else if (!wanted && music.playing) {
      music.playing = false;
      global.clearInterval(music.timer);
      const ctx = music.ctx;
      music.master.gain.cancelScheduledValues(ctx.currentTime);
      music.master.gain.setValueAtTime(music.master.gain.value, ctx.currentTime);
      music.master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      // Notes already scheduled are cut off when the context suspends.
      global.setTimeout(() => { if (!music.playing) ctx.suspend?.(); }, 350);
    }
  }

  function unlockAudio() {
    if (music.unlocked) return;
    music.unlocked = true;
    // Create and resume inside the gesture so the browser allows playback.
    const AudioContextClass = global.AudioContext || global.webkitAudioContext;
    if (AudioContextClass && !music.ctx) {
      music.ctx = new AudioContextClass();
      music.master = music.ctx.createGain();
      music.master.gain.value = 0.0001;
      music.master.connect(music.ctx.destination);
    }
    music.ctx?.resume?.();
    // The ENTER click removes the intro a moment later; start then.
    [0, 400, 900].forEach((delay) => global.setTimeout(updateMusic, delay));
  }

  ["pointerdown", "keydown", "touchend"].forEach((type) => global.addEventListener(type, unlockAudio, { capture: true, passive: true }));

  /* ---------- loop ---------- */

  let last = 0;
  let running = false;
  let introGone = !doc.querySelector("#pcs-intro");

  function frame(now) {
    running = false;
    if (endSeasonIfOver()) return;
    const time = now / 1000;
    const dt = last ? Math.min(0.1, time - last) : 0;
    last = time;
    if (!introGone) introGone = !doc.querySelector("#pcs-intro");

    const snowOn = state.snow && introGone && !doc.hidden;
    if (snowOn) {
      if (!snowCanvas.isConnected) doc.body.appendChild(snowCanvas);
      snowCanvas.style.display = "block";
      drawSnow(dt, time);
    } else {
      snowCanvas.style.display = "none";
    }

    let sleighShown = false;
    if (state.sleigh && introGone && !doc.hidden) {
      if (!sleighCanvas.isConnected) doc.body.appendChild(sleighCanvas);
      sleighShown = drawSleigh(time);
    }
    sleighCanvas.style.display = sleighShown ? "block" : "none";
    if (!sleighShown) trail.length = 0;

    schedule();
  }

  function schedule() {
    if (running || doc.hidden) return;
    if (!state.snow && !state.sleigh) return;
    running = true;
    global.requestAnimationFrame(frame);
  }

  doc.addEventListener("visibilitychange", () => {
    last = 0;
    schedule();
    updateMusic();
  });

  function setEnabled(key, value) {
    if (!(key in state) || ended) return;
    state[key] = Boolean(value);
    writeSetting(key, state[key]);
    renderControls();
    if (key === "music") updateMusic();
    if (!state.snow) snowCanvas.style.display = "none";
    if (!state.sleigh) sleighCanvas.style.display = "none";
    schedule();
  }

  // Season over while the page is open: switch everything off for this visit
  // (the visitor's saved choices are left alone) and take the switches away.
  let ended = false;
  function endSeasonIfOver() {
    if (ended || !seasonOver()) return ended;
    ended = true;
    KEYS.forEach((key) => { state[key] = false; });
    updateMusic();
    snowCanvas.remove();
    sleighCanvas.remove();
    controls.remove();
    global.clearInterval(seasonTimer);
    return true;
  }
  const seasonTimer = global.setInterval(endSeasonIfOver, 60000);

  global.PCSFestive = Object.freeze({
    isEnabled: (key) => Boolean(state[key]),
    isMusicPlaying: () => music.playing && music.ctx?.state === "running",
    setEnabled,
  });

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", () => { mountControls(); schedule(); }, { once: true });
  } else {
    mountControls();
    schedule();
  }
})(window);
