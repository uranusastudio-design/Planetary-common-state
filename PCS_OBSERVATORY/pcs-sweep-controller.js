/**
 * pcs-sweep-controller.js — Level 1 · a parameter sweep, and what it is not.
 *
 * Alvin asked for playback sliders on these tools. GPT's answer was yes but
 * graded, and this is the first grade: a transport that walks one declared
 * specimen parameter from one end of its range to the other.
 *
 * It drives the viewer's own slider by setting its value and dispatching the
 * input event the page already listens for. The page's draw() runs unchanged,
 * and not a line of frozen geometry, renderer or equation is touched. That is
 * deliberate: a sweep that reimplemented the drawing would be a second
 * renderer for one entry, and then two pictures of the same thing could
 * disagree.
 *
 * Three things it refuses to be:
 *
 *   It is not offered where the capability manifest does not declare a
 *   sweepable parameter. A controller that scanned for range inputs would
 *   give a point cloud a transport bar and animate it by growing its dots.
 *
 *   It is not time. The label says SPECIMEN PARAMETER SWEEP, the readout
 *   shows the parameter's own value and name, and the rate is frames per
 *   second of display — never a speed.
 *
 *   Its RESET is a specimen reset. It returns the dial to where this visit
 *   found it. It is not the source reset of Phase B, which returns a paper's
 *   values, and the two are labelled apart so nobody reads one as the other.
 */

import { capability, playbackOffer, PLAYBACK_LEVEL, PARAM_ROLE } from "./pcs-viewer-capability.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const STYLE_ID = "pcs-sweep-controller-style";

const CSS = `
#pcs-sweep { margin: 8px 0 0; padding: 8px 10px; border: 1px solid rgba(34,211,238,.35); border-left-width: 3px; border-radius: 8px; background: rgba(5,25,38,.6); display: grid; gap: 6px; }
#pcs-sweep b { font: 700 .6rem/1.5 ui-monospace, monospace; letter-spacing: .1em; color: #22d3ee; }
#pcs-sweep small { font-size: .55rem; line-height: 1.6; color: #7f9db8; }
#pcs-sweep .sw-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
#pcs-sweep button { padding: 2px 9px; border: 1px solid rgba(34,211,238,.45); border-radius: 999px; background: transparent; font: 700 .55rem/1.6 ui-monospace, monospace; letter-spacing: .06em; color: #22d3ee; cursor: pointer; }
#pcs-sweep button:hover { background: rgba(34,211,238,.12); }
#pcs-sweep input[type=range] { flex: 1 1 120px; min-width: 100px; }
#pcs-sweep .sw-read { font: .58rem/1.6 ui-monospace, monospace; color: #cfe8ff; }
#pcs-sweep .sw-read b { color: #9fe8c8; }
#pcs-sweep .sw-inert { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; border-top: 1px solid rgba(34,211,238,.25); padding-top: 6px; }
#pcs-sweep .sw-inert[hidden] { display: none; }
#pcs-sweep .sw-inert small { color: #f0b45e; }
`;

/** Rates offered. Frames of display per second, which is not a speed. */
export const SWEEP_RATES = Object.freeze([0.25, 0.5, 1, 2, 4]);

/**
 * Which control a sweep may drive here, if any.
 *
 * Asks the manifest, never the page. The returned record says what the
 * sweep is and what it is not, so a caller cannot build a transport from a
 * bare boolean.
 */
export function sweepPlan(primitive, doc = globalThis.document) {
  const offer = playbackOffer(primitive);
  const cap = capability(primitive);
  if (!offer.offered || !cap || cap.level === PLAYBACK_LEVEL.LEVEL_0_NONE) {
    return Object.freeze({
      kind: "SWEEP_PLAN", available: false, primitive,
      reason: offer.reason ?? "NO_DECLARED_SWEEP",
      // A viewer with no sweep still has a camera, and that is the thing the
      // reader can move. Saying so is how they learn what moved.
      camera: offer.camera ?? null,
      line: `no parameter sweep here · ${offer.line ?? ""}`,
    });
  }
  const params = cap.sweepable
    .map((id) => {
      const declared = cap.params.find((p) => p.id === id);
      const el = doc?.getElementById?.(id) ?? null;
      return { id, declared, el };
    })
    // A sweep may only drive a declared specimen parameter. A display
    // setting that animates is a display setting that animates.
    .filter((p) => p.declared?.role === PARAM_ROLE.SPECIMEN_PARAMETER && p.el);

  if (params.length === 0) {
    return Object.freeze({
      kind: "SWEEP_PLAN", available: false, primitive,
      reason: "DECLARED_PARAMETER_NOT_ON_PAGE",
      camera: offer.camera ?? null,
      line: "the manifest declares a sweepable parameter and this page does not have its control",
    });
  }
  return Object.freeze({
    kind: "SWEEP_PLAN",
    available: true,
    primitive,
    label: offer.label,
    parameters: Object.freeze(params.map((p) => Object.freeze({
      id: p.id, note: p.declared.note,
      min: Number(p.el.min), max: Number(p.el.max), step: Number(p.el.step || 1),
      // Which display modes this dial actually reaches, null for all of them.
      liveInModes: p.declared.liveInModes ?? null,
    }))),
    camera: offer.camera,
    // The four things this sweep is not, carried rather than assumed.
    isTime: offer.timeAxis === true ? null : false,
    isPhysicalSpeed: false,
    isSourceEvolution: false,
    isDisplayPreview: false,
    line: `${offer.label} · ${params.map((p) => p.id).join(", ")}`,
  });
}

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement("style");
  el.id = STYLE_ID; el.textContent = CSS;
  doc.head?.append(el);
}

/**
 * Build the transport and wire it to the page's own control.
 *
 * Returns the controller so a test can drive it without a browser: step(),
 * play(), pause(), reset() and the state they produce are the same ones the
 * buttons call.
 */
export function mountSweepController(primitive, doc = globalThis.document, { host = null } = {}) {
  if (!doc || typeof doc.getElementById !== "function") return null;
  const plan = sweepPlan(primitive, doc);
  if (!plan.available) return null;
  if (doc.getElementById("pcs-sweep")) return null;

  ensureStyle(doc);
  const param = plan.parameters[0];
  const slider = doc.getElementById(param.id);
  // Where this visit found the dial. RESET returns here — a specimen reset,
  // not Phase B's source reset.
  const specimenBaseline = Number(slider.value);
  let touched = false;
  let rate = 1;
  let timer = null;

  const box = doc.createElement("div");
  box.id = "pcs-sweep";
  box.dataset.mode = plan.label;

  const title = doc.createElement("b");
  title.textContent = plan.label;
  const why = doc.createElement("small");
  why.textContent = `掃描 ${param.id} · ${param.note} · 這是標本參數的掃描,不是時間軸,也不是來源演化`;

  const row = doc.createElement("div");
  row.className = "sw-row";
  const mk = (text) => { const b = doc.createElement("button"); b.type = "button"; b.textContent = text; row.append(b); return b; };
  const bPrev = mk("◀");
  const bPlay = mk("PLAY");
  const bNext = mk("▶");
  const bReset = mk("RESET");

  const timeline = doc.createElement("input");
  timeline.type = "range";
  timeline.min = String(param.min); timeline.max = String(param.max); timeline.step = String(param.step);
  timeline.value = String(specimenBaseline);
  row.append(timeline);

  const speed = doc.createElement("select");
  for (const r of SWEEP_RATES) {
    const o = doc.createElement("option"); o.value = String(r); o.textContent = `×${r}`;
    if (r === 1) o.selected = true;
    speed.append(o);
  }
  row.append(speed);

  const read = doc.createElement("div");
  read.className = "sw-read";

  /*
   * The page's own mode chips are the source of truth for which mode the
   * reader is standing in; the controller reads them and never sets them
   * behind the reader's back. Switching is a button they press.
   */
  const activeMode = () => doc.querySelector?.('[data-mode][aria-pressed="true"]')?.dataset?.mode ?? null;
  const dialIsLive = () => !param.liveInModes || param.liveInModes.includes(activeMode());

  const inert = doc.createElement("div");
  inert.className = "sw-inert";
  inert.hidden = true;
  const inertText = doc.createElement("small");
  const inertBtn = doc.createElement("button");
  inertBtn.type = "button";
  inert.append(inertText, inertBtn);

  const refreshInert = () => {
    if (dialIsLive()) { inert.hidden = true; return; }
    const names = (param.liveInModes || []).map((m) => {
      const el = doc.querySelector?.(`[data-mode="${m}"]`);
      return (el?.textContent || m).trim();
    });
    inertText.textContent = `這個顯示模式下,${param.id} 不會改變畫面 · 它要在「${names.join("」或「")}」才看得到`
      + ` / in this display mode the swept dial does not reach the picture`;
    inertBtn.textContent = `切到「${names[0]}」`;
    inert.hidden = false;
  };
  inertBtn.addEventListener("click", () => {
    const target = doc.querySelector?.(`[data-mode="${(param.liveInModes || [])[0]}"]`);
    target?.click();
    refreshInert();
  });
  doc.querySelectorAll?.("[data-mode]")?.forEach?.((b) => b.addEventListener("click", () => {
    // After the page has handled its own click.
    setTimeout(refreshInert, 0);
  }));

  const render = () => {
    const v = Number(slider.value);
    const at = Math.abs(v - specimenBaseline) < param.step / 2;
    const name = (m) => (doc.querySelector?.(`[data-mode="${m}"]`)?.textContent || m).trim();
    read.textContent = `${param.id} = ${v}   ·   ${at ? "AT SPECIMEN BASELINE" : "MOVED FROM BASELINE"}`
      + `   ·   ${touched ? "MODIFIED SESSION" : "UNMODIFIED SESSION"}   ·   ×${rate} 是畫面更新速率,不是物理速度`
      + (switched ? `   ·   PLAY 把顯示模式從「${name(switched.from)}」切到「${name(switched.to)}」,因為 ${param.id} 在那裡才看得到` : "");
  };

  /** Drive the page's own control, so the page's own draw() runs. */
  const setValue = (v, { user = true } = {}) => {
    const clamped = Math.min(param.max, Math.max(param.min, v));
    slider.value = String(clamped);
    timeline.value = String(clamped);
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    if (user && Math.abs(clamped - specimenBaseline) >= param.step / 2) touched = true;
    render();
    return clamped;
  };

  const step = (n = 1) => setValue(Number(slider.value) + n * param.step);
  const pause = () => { if (timer !== null) { clearInterval(timer); timer = null; } bPlay.textContent = "PLAY"; };
  /*
   * PLAY is the reader asking to see this move. Telling them why nothing
   * moves is better than silence and still not what they asked for, so
   * PLAY now puts the page in a mode where the dial reaches the picture,
   * by clicking the page's own chip, and says on the card that it did.
   *
   * This is not the silent switch the notice exists to avoid: it happens
   * only on an explicit press, it leaves a sentence behind, and the chips
   * are right there to go back with.
   */
  let switched = null;
  const ensureVisible = () => {
    if (dialIsLive()) return null;
    const target = (param.liveInModes || [])[0];
    const chip = doc.querySelector?.(`[data-mode="${target}"]`);
    if (!chip) return null;
    const from = activeMode();
    chip.click();
    switched = { from, to: target };
    return switched;
  };

  const play = () => {
    if (timer !== null) return pause();
    // Put the picture where the dial can reach it, then say so.
    ensureVisible();
    refreshInert();
    render();
    bPlay.textContent = "PAUSE";
    timer = setInterval(() => {
      const next = Number(slider.value) + param.step;
      if (next > param.max) { setValue(param.min); } else { setValue(next); }
    }, Math.max(16, 60 / rate));
  };
  const reset = () => {
    pause();
    setValue(specimenBaseline, { user: false });
    // The visit is kept. A reset that cleared it would be the one operation
    // here able to launder what the reader did.
    render();
  };

  bPrev.addEventListener("click", () => { pause(); step(-1); });
  bNext.addEventListener("click", () => { pause(); step(1); });
  bPlay.addEventListener("click", play);
  bReset.addEventListener("click", reset);
  timeline.addEventListener("input", () => { pause(); setValue(Number(timeline.value)); });
  speed.addEventListener("change", () => { rate = Number(speed.value); if (timer !== null) { pause(); play(); } render(); });

  box.append(title, why, row, read, inert);
  refreshInert();
  (host ?? slider.closest?.(".panel") ?? doc.querySelector(".shell") ?? doc.body)?.append(box);
  render();

  return {
    plan, element: box, specimenBaseline,
    get value() { return Number(slider.value); },
    get touched() { return touched; },
    get playing() { return timer !== null; },
    setValue, step, play, pause, reset,
    get activeMode() { return activeMode(); },
    get dialReachesPicture() { return dialIsLive(); },
    get switchedForPlayback() { return switched; },
    setRate(r) { rate = r; render(); },
    // Said out loud: this restores the specimen's dial, not a paper's values.
    resetKind: "SPECIMEN_BASELINE_RESET",
    isSourceReset: false,
  };
}

/** Which entry this page is, from the registry's own preview filename. */
export function primitiveOfPage(doc = globalThis.document) {
  const file = (doc?.location?.pathname ?? "").split("/").pop() ?? "";
  const name = file.replace(/\.html$/, "");
  const map = {
    "primitive-sphere": "SPHERE", "primitive-ellipsoid": "ELLIPSOID", "primitive-cuboid": "CUBOID",
    "primitive-cylinder": "CYLINDER", "primitive-cone": "CONE", "primitive-point-cloud": "POINT_CLOUD",
    "primitive-curve": "CURVE", "primitive-surface": "SURFACE", "primitive-mesh": "MESH",
    "primitive-volume": "SOLID", "primitive-vector": "VECTOR", "primitive-vector-field": "VECTOR_FIELD",
    "primitive-streamline": "STREAMLINE", "primitive-isosurface": "ISOSURFACE",
    "primitive-trajectory": "TRAJECTORY", "primitive-boundary-region": "REGION",
    "primitive-4d-point-state": "POINT_STATE_4D",
  };
  return map[name] ?? null;
}

if (typeof document !== "undefined") {
  const start = () => {
    const p = primitiveOfPage(document);
    if (p) mountSweepController(p, document);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
