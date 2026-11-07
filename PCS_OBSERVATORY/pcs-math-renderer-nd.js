/**
 * pcs-math-renderer-nd.js — nD Dimension Mapping & Projection
 *
 * Handles the dimension-mapping layer for 4D, 5D, and higher-dimensional
 * mathematical visualization. Architecture is nD-ready (not hard-coded to 5).
 *
 * Dimension identity rules:
 *  - Every dimension retains: id, symbol, label, meaning, unit, domain,
 *    evidenceRef, sourceStatus.
 *  - If D4 = time, UI says "TIME" and enables play/pause.
 *  - If D4 = parameter, UI says "PARAMETER λ" (or the actual symbol).
 *  - "4D" is never displayed unless D4 is known.
 *  - "5D" is never displayed unless 5 explicit source dimensions exist.
 *
 * nD architecture:
 *   dimensions[]          — all N source dimensions
 *   visibleAxes[3]        — indices of X, Y, Z
 *   encodedDimensions[]   — [{dimIndex, encoding}] for D4..DN
 *
 * Encodings available (ENCODING from pcs-math-profile.js):
 *   POSITION, SLICE, COLOR, OPACITY, SIZE, LAYER, ANIMATION, PARAMETER_SLIDER
 */

import {
  DimensionMapping, ENCODING, D4_TYPE, DIM_STATUS, canRender4D, canRender5D, sourceSpaceLabel,
} from "./pcs-math-profile.js?v=knowledge-panel-v50-c4db0690";

export { DimensionMapping };

// ── Color encoding helpers ────────────────────────────────────────────────────

/** Map a normalized value [0,1] to a CSS color string (cool → warm). */
export function dimensionValueToColor(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(clamped * 230 + 22 * (1 - clamped));
  const g = Math.round(211 * (1 - clamped) * 0.7);
  const b = Math.round(238 * (1 - clamped) + 22 * clamped);
  return `rgb(${r},${g},${b})`;
}

/** Map normalized value [0,1] to opacity [0.1, 0.9]. */
export function dimensionValueToOpacity(t) {
  return 0.1 + Math.max(0, Math.min(1, t)) * 0.8;
}

// ── D4 state machine ──────────────────────────────────────────────────────────

/**
 * Create a D4 state controller for slice/animation/parameter.
 *
 * @param {object} d4Dimension — Dimension descriptor from profile
 * @param {object} opts
 * @param {number} opts.steps  — number of discrete steps
 * @param {number} opts.fps    — frames per second for animation
 * @returns {D4Controller}
 */
export function createD4Controller(d4Dimension, { steps = 60, fps = 30 } = {}) {
  const isTime = d4Dimension.d4Type === D4_TYPE.TIME;
  const state = {
    value: 0,         // current slice index [0, steps-1]
    playing: false,
    destroyed: false,
    interval: null,
  };

  function play() {
    if (state.destroyed || !isTime) return;
    state.playing = true;
    state.interval = setInterval(() => {
      if (!state.playing) { clearInterval(state.interval); return; }
      state.value = (state.value + 1) % steps;
      if (onStep) onStep(state.value / (steps - 1));
    }, 1000 / fps);
  }

  function pause() {
    state.playing = false;
    if (state.interval) { clearInterval(state.interval); state.interval = null; }
  }

  function step(delta = 1) {
    pause();
    state.value = Math.max(0, Math.min(steps - 1, state.value + delta));
    if (onStep) onStep(state.value / (steps - 1));
  }

  function reset() {
    pause();
    state.value = 0;
    if (onStep) onStep(0);
  }

  function seek(normalized) {
    state.value = Math.round(Math.max(0, Math.min(1, normalized)) * (steps - 1));
    if (onStep) onStep(state.value / (steps - 1));
  }

  function destroy() {
    state.destroyed = true;
    pause();
  }

  let onStep = null;

  return Object.freeze({
    get dimension() { return d4Dimension; },
    get isTime() { return isTime; },
    get isParameter() { return !isTime; },
    get playing() { return state.playing; },
    get normalizedValue() { return state.value / (steps - 1); },
    get steps() { return steps; },
    set onStep(fn) { onStep = typeof fn === "function" ? fn : null; },
    play, pause, step, reset, seek, destroy,
  });
}

// ── D5 state machine ──────────────────────────────────────────────────────────

/**
 * D5 controller for second-slider, color, or opacity encoding.
 */
export function createD5Controller(d5Dimension, { steps = 60 } = {}) {
  let value = 0;
  let onChange = null;
  let destroyed = false;

  function seek(normalized) {
    if (destroyed) return;
    value = Math.max(0, Math.min(1, normalized));
    if (onChange) onChange(value);
  }

  function destroy() { destroyed = true; }

  return Object.freeze({
    get dimension() { return d5Dimension; },
    get normalizedValue() { return value; },
    get steps() { return steps; },
    set onChange(fn) { onChange = typeof fn === "function" ? fn : null; },
    seek, destroy,
  });
}

// ── Dimension mapping UI builder (browser-only) ───────────────────────────────

/**
 * Build the dimension mapping control panel DOM.
 * Returns the root element and a dispose function.
 *
 * @param {DimensionMapping} mapping
 * @param {object} opts
 * @param {function} opts.onAxisChange   — (axis, dimIndex) called when axis reassigned
 * @param {function} opts.onEncodingChange — (dimIndex, encoding) called when encoding changes
 */
export function buildDimensionMappingUI(mapping, { onAxisChange, onEncodingChange } = {}) {
  if (typeof document === "undefined") return { el: null, dispose: () => {} };

  const root = document.createElement("div");
  root.className = "pcs-dim-mapping";
  root.setAttribute("aria-label", "Dimension mapping controls");

  const title = document.createElement("div");
  title.className = "pcs-dim-mapping__title";
  title.textContent = "DIMENSION MAPPING";
  root.append(title);

  const listeners = [];

  // ── Visible axes X/Y/Z ─────────────────────────────────────────────────────
  const axisLabels = ["X AXIS", "Y AXIS", "Z AXIS"];
  axisLabels.forEach((axLabel, axis) => {
    const row = document.createElement("div");
    row.className = "pcs-dim-mapping__row";
    const label = document.createElement("span");
    label.className = "pcs-dim-mapping__axis-label";
    label.textContent = axLabel;
    const select = document.createElement("select");
    select.className = "pcs-dim-mapping__select";
    select.setAttribute("aria-label", `${axLabel} dimension`);
    mapping.dimensions.forEach((dim, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = `${dim.symbol} — ${dim.label}`;
      if (idx === mapping.visibleAxes[axis]) opt.selected = true;
      select.append(opt);
    });
    const handler = () => {
      const idx = Number(select.value);
      mapping.setAxisDimension(axis, idx);
      if (onAxisChange) onAxisChange(axis, idx);
    };
    select.addEventListener("change", handler);
    listeners.push([select, "change", handler]);
    row.append(label, select);
    root.append(row);
  });

  // ── Encoded dimensions ─────────────────────────────────────────────────────
  const ENCODINGS_SELECTABLE = [
    ENCODING.SLICE, ENCODING.ANIMATION, ENCODING.COLOR,
    ENCODING.OPACITY, ENCODING.SIZE, ENCODING.PARAMETER_SLIDER,
  ];

  mapping.encodedDimensions.forEach((enc, i) => {
    const dim = mapping.dimensions[enc.dimIndex];
    if (!dim) return;
    const row = document.createElement("div");
    row.className = "pcs-dim-mapping__row pcs-dim-mapping__row--encoded";
    const dimLabel = document.createElement("span");
    dimLabel.className = "pcs-dim-mapping__dim-label";
    dimLabel.textContent = `D${enc.dimIndex + 1} — ${dim.symbol}`;
    const encSelect = document.createElement("select");
    encSelect.className = "pcs-dim-mapping__select";
    encSelect.setAttribute("aria-label", `D${enc.dimIndex + 1} encoding`);
    ENCODINGS_SELECTABLE.forEach((encVal) => {
      const opt = document.createElement("option");
      opt.value = encVal;
      opt.textContent = encVal;
      if (encVal === enc.encoding) opt.selected = true;
      encSelect.append(opt);
    });
    const handler = () => {
      try {
        mapping.setEncoding(enc.dimIndex, encSelect.value);
        if (onEncodingChange) onEncodingChange(enc.dimIndex, encSelect.value);
      } catch {}
    };
    encSelect.addEventListener("change", handler);
    listeners.push([encSelect, "change", handler]);
    const dimDetail = document.createElement("span");
    dimDetail.className = "pcs-dim-mapping__dim-detail";
    dimDetail.textContent = `${dim.meaning} [${dim.unit}]`;
    row.append(dimLabel, encSelect, dimDetail);
    root.append(row);
  });

  function dispose() {
    listeners.forEach(([el, ev, fn]) => el.removeEventListener(ev, fn));
    listeners.length = 0;
  }

  return { el: root, dispose };
}

// ── D4 UI builder (browser-only) ──────────────────────────────────────────────

/**
 * Build the D4 controls (slider + optional play/pause/step/reset for TIME).
 *
 * @param {D4Controller} d4ctrl
 * @param {function}     onChange — called with normalizedValue when slider or step changes
 */
export function buildD4UI(d4ctrl, onChange) {
  if (typeof document === "undefined") return { el: null, dispose: () => {} };

  const root = document.createElement("div");
  root.className = "pcs-d4-control";
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", `D4 ${d4ctrl.dimension.symbol} control`);

  const dim = d4ctrl.dimension;
  const isTime = d4ctrl.isTime;

  // Label row
  const labelRow = document.createElement("div");
  labelRow.className = "pcs-d4-control__header";
  const typeTag = document.createElement("span");
  typeTag.className = "pcs-d4-control__type";
  typeTag.textContent = isTime ? "D4 = TIME" : `D4 = ${dim.symbol} (PARAMETER)`;
  const symbolLabel = document.createElement("span");
  symbolLabel.className = "pcs-d4-control__symbol";
  symbolLabel.textContent = `${dim.symbol} — ${dim.label} [${dim.unit}]`;
  labelRow.append(typeTag, symbolLabel);

  // Evidence reference (clickable)
  const evidenceRow = document.createElement("div");
  evidenceRow.className = "pcs-d4-control__evidence";
  evidenceRow.setAttribute("role", "button");
  evidenceRow.setAttribute("tabindex", "0");
  evidenceRow.setAttribute("aria-label", `Show evidence for ${dim.symbol}`);
  evidenceRow.textContent = `↗ ${dim.evidenceRef}`;
  evidenceRow.title = "Click to view evidence source";

  // Slider
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = d4ctrl.steps - 1;
  slider.value = "0";
  slider.className = "pcs-d4-control__slider";
  slider.setAttribute("aria-label", `${dim.symbol} slider`);

  const sliderHandler = () => {
    const val = slider.value / (d4ctrl.steps - 1);
    d4ctrl.seek(val);
    if (onChange) onChange(val);
  };
  slider.addEventListener("input", sliderHandler);

  d4ctrl.onStep = (val) => {
    slider.value = Math.round(val * (d4ctrl.steps - 1));
    if (onChange) onChange(val);
  };

  // Controls (TIME only: play/pause/step/reset)
  const controls = document.createElement("div");
  controls.className = "pcs-d4-control__buttons";
  const listeners = [[slider, "input", sliderHandler]];

  if (isTime) {
    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "pcs-d4-control__btn";
    playBtn.textContent = "▶ PLAY";
    playBtn.setAttribute("aria-label", "Play time animation");

    const pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "pcs-d4-control__btn";
    pauseBtn.textContent = "⏸ PAUSE";
    pauseBtn.setAttribute("aria-label", "Pause time animation");
    pauseBtn.hidden = true;

    const stepBtn = document.createElement("button");
    stepBtn.type = "button";
    stepBtn.className = "pcs-d4-control__btn";
    stepBtn.textContent = "▶| STEP";
    stepBtn.setAttribute("aria-label", "Step time forward");

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "pcs-d4-control__btn";
    resetBtn.textContent = "⏮ RESET";
    resetBtn.setAttribute("aria-label", "Reset to start");

    const playH = () => { d4ctrl.play(); playBtn.hidden = true; pauseBtn.hidden = false; };
    const pauseH = () => { d4ctrl.pause(); playBtn.hidden = false; pauseBtn.hidden = true; };
    const stepH = () => { d4ctrl.step(1); };
    const resetH = () => { d4ctrl.reset(); playBtn.hidden = false; pauseBtn.hidden = true; };

    playBtn.addEventListener("click", playH);
    pauseBtn.addEventListener("click", pauseH);
    stepBtn.addEventListener("click", stepH);
    resetBtn.addEventListener("click", resetH);

    listeners.push(
      [playBtn, "click", playH],
      [pauseBtn, "click", pauseH],
      [stepBtn, "click", stepH],
      [resetBtn, "click", resetH],
    );

    controls.append(playBtn, pauseBtn, stepBtn, resetBtn);
  }

  root.append(labelRow, evidenceRow, slider, controls);

  function dispose() {
    listeners.forEach(([el, ev, fn]) => el.removeEventListener(ev, fn));
    listeners.length = 0;
    d4ctrl.onStep = null;
  }

  return { el: root, dispose };
}

// ── D5 UI builder (browser-only) ──────────────────────────────────────────────

/**
 * Build D5 controls (second slider + color/opacity preview).
 */
export function buildD5UI(d5ctrl, onChange) {
  if (typeof document === "undefined") return { el: null, dispose: () => {} };

  const root = document.createElement("div");
  root.className = "pcs-d5-control";
  root.setAttribute("role", "group");

  const dim = d5ctrl.dimension;
  const header = document.createElement("div");
  header.className = "pcs-d5-control__header";
  header.textContent = `D5 = ${dim.symbol} — ${dim.label} [${dim.unit}]`;

  const encodingTag = document.createElement("span");
  encodingTag.className = "pcs-d5-control__encoding";
  encodingTag.textContent = "ENCODING: COLOR";

  const evidenceRow = document.createElement("div");
  evidenceRow.className = "pcs-d5-control__evidence";
  evidenceRow.setAttribute("role", "button");
  evidenceRow.setAttribute("tabindex", "0");
  evidenceRow.setAttribute("aria-label", `Show evidence for ${dim.symbol}`);
  evidenceRow.textContent = `↗ ${dim.evidenceRef}`;

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = d5ctrl.steps - 1;
  slider.value = "0";
  slider.className = "pcs-d5-control__slider";
  slider.setAttribute("aria-label", `${dim.symbol} D5 slider`);

  const colorSwatch = document.createElement("div");
  colorSwatch.className = "pcs-d5-control__swatch";
  colorSwatch.style.background = dimensionValueToColor(0);
  colorSwatch.setAttribute("aria-hidden", "true");

  const handler = () => {
    const val = slider.value / (d5ctrl.steps - 1);
    d5ctrl.seek(val);
    colorSwatch.style.background = dimensionValueToColor(val);
    if (onChange) onChange(val);
  };
  slider.addEventListener("input", handler);

  d5ctrl.onChange = (val) => {
    slider.value = Math.round(val * (d5ctrl.steps - 1));
    colorSwatch.style.background = dimensionValueToColor(val);
    if (onChange) onChange(val);
  };

  root.append(header, encodingTag, evidenceRow, slider, colorSwatch);

  function dispose() {
    slider.removeEventListener("input", handler);
    d5ctrl.onChange = null;
  }

  return { el: root, dispose };
}

// ── Render-mode label helpers ─────────────────────────────────────────────────

/** Return a human display string for the dimensionality of a profile. */
export function renderModeLabel(profile) {
  // One answer for both renderers. The 3D HUD used to carry its own copy of
  // this decision, narrower than this one, and the two disagreed.
  const label = sourceSpaceLabel(profile);
  if (label === "3D SOURCE SPACE") return "3D MATHEMATICAL SPACE";
  return label ?? "MATHEMATICAL REPRESENTATION";
}

/** Return D4 UI label. Never display raw "4D" without identity. */
export function d4Label(mapping) {
  const d4 = mapping.d4;
  if (!d4) return null;
  const dim = d4.dimension;
  if (dim.d4Type === D4_TYPE.TIME) return `D4 = TIME (${dim.symbol})`;
  if (dim.d4Type === D4_TYPE.STATE_VARIABLE) return `D4 = ${dim.symbol} (STATE VARIABLE)`;
  return `D4 = ${dim.symbol} (PARAMETER)`;
}

/** Return D5 UI label. Never display raw "5D" without identity. */
export function d5Label(mapping) {
  const d5 = mapping.d5;
  if (!d5) return null;
  const dim = d5.dimension;
  return `D5 = ${dim.symbol} — ${dim.label}`;
}
