/**
 * pcs-viewer-identity.js — which object is this, on a viewer that cannot tell.
 *
 * The twenty primitive viewers say `RENDERER PRIMITIVE, NO ARTIFACT`, which
 * is true and is about the renderer. It does not answer the question a
 * researcher arriving from their own paper actually has:
 *
 *     am I looking at PCS's dictionary specimen, or at my paper's object?
 *
 * Those two can be the same picture. A trajectory the dictionary ships and a
 * trajectory a paper states can render identically, so the difference cannot
 * live in the shape, the colour or the axes — it has to be written down.
 *
 * This module writes it down, and does nothing else. It adds no control, no
 * parameter, no renderer behaviour; it reads nothing from the page and
 * nothing from storage. Each viewer gains one script tag and keeps its frozen
 * equations, sliders, time controls and renderer untouched. That is the whole
 * of the change, deliberately, because an identity label is an interface
 * disclosure and not a revision of a frozen mathematical specification.
 *
 * The FROZEN status already on these pages stays, with one sentence added
 * that it belongs to the dictionary entry — a paper whose card led here has
 * not been accepted or verified by anything on this screen.
 */

export const VIEWER_MODE = Object.freeze({
  DICTIONARY_SPECIMEN: "DICTIONARY_SPECIMEN",
  SOURCE_BOUND: "SOURCE_BOUND",
});

/** The lines, as text, so they can be checked without a DOM. */
export function identityLines(mode = VIEWER_MODE.DICTIONARY_SPECIMEN) {
  if (mode === VIEWER_MODE.SOURCE_BOUND) {
    // Phase B builds this. Named here so the two modes are one vocabulary
    // from the start, and so nothing can reach source-bound wording by
    // accident before the records that justify it exist.
    throw new TypeError(
      "SOURCE_BOUND is not available: no viewer on this page carries a source "
      + "baseline, and a label is not a binding",
    );
  }
  return Object.freeze({
    mode,
    title: "DICTIONARY SPECIMEN",
    subtitle: "PCS 字典解析標本 · 非目前論文的物件或觀測資料",
    // Said plainly, because FROZEN · ACCEPTED is the line most likely to be
    // read as a verdict on the paper that led the reader here.
    statusNote: "本頁的 FROZEN / ACCEPTED 是字典條目與標本的驗收狀態,不是任何論文研究結論的驗證狀態。",
    parameters: "PARAMETERS · PCS example values",
    sourceLink: "SOURCE LINK · related research card only",
  });
}

/**
 * Put the lines at the top of the viewer.
 *
 * Inserted before the existing `.sync` strip rather than replacing it: that
 * strip says what the renderer is doing and keeps saying it.
 */
export function mountViewerIdentity(doc = globalThis.document, mode = VIEWER_MODE.DICTIONARY_SPECIMEN) {
  if (!doc || typeof doc.createElement !== "function") return null;
  if (doc.getElementById("pcs-viewer-identity")) return doc.getElementById("pcs-viewer-identity");
  const lines = identityLines(mode);

  const style = doc.createElement("style");
  style.textContent = `
#pcs-viewer-identity { margin: 0 0 8px; padding: 8px 12px; border: 1px solid rgba(251,191,36,.45); border-left-width: 4px; border-radius: 8px; background: rgba(251,191,36,.07); }
#pcs-viewer-identity b { display: block; font: 700 .72rem/1.5 ui-monospace, monospace; letter-spacing: .14em; color: #fbbf24; }
#pcs-viewer-identity span { display: block; font-size: .68rem; line-height: 1.6; color: #cfe8ff; }
#pcs-viewer-identity small { display: block; margin-top: 4px; font-size: .6rem; line-height: 1.6; color: #9fb7d5; }
#pcs-viewer-identity dl { display: grid; grid-template-columns: max-content 1fr; gap: 0 10px; margin: 5px 0 0; font: .58rem/1.6 ui-monospace, monospace; color: #7f9db8; }
#pcs-viewer-identity dt, #pcs-viewer-identity dd { margin: 0; }
`;
  doc.head?.append(style);

  const box = doc.createElement("section");
  box.id = "pcs-viewer-identity";
  box.setAttribute("aria-label", "Viewer identity");
  box.dataset.mode = lines.mode;

  const b = doc.createElement("b"); b.textContent = lines.title;
  const s = doc.createElement("span"); s.textContent = lines.subtitle;
  const n = doc.createElement("small"); n.textContent = lines.statusNote;
  const dl = doc.createElement("dl");
  for (const row of [lines.parameters, lines.sourceLink]) {
    const [label, value] = row.split(" · ");
    const dt = doc.createElement("dt"); dt.textContent = label;
    const dd = doc.createElement("dd"); dd.textContent = value;
    dl.append(dt, dd);
  }
  box.append(b, s, n, dl);

  const sync = doc.querySelector(".sync");
  if (sync && sync.parentNode) sync.parentNode.insertBefore(box, sync);
  else (doc.querySelector(".shell") ?? doc.body)?.prepend(box);
  return box;
}

// Mounted on load. A viewer that has to be asked to say what it is would not
// say it on the one visit that mattered.
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mountViewerIdentity());
  } else {
    mountViewerIdentity();
  }
}

/**
 * Mode B's header — the same six places on the screen as mode A, filled with
 * what a source-bound view actually knows.
 *
 * It takes the records rather than values: a header that could be written
 * from a primitive id and a hope is a label, and a label is not a binding.
 * Where the gate refused, this returns mode A's header plus the refusal, so
 * the reader is never left with a viewer that has stopped saying what it is.
 */
export function sourceBoundHeader({ gate = null, baseline = null, variant = null } = {}) {
  if (!gate || gate.kind !== "SOURCE_BOUND_GATE") {
    throw new TypeError("a source-bound header needs the gate result that allowed it");
  }
  if (!gate.allowed) {
    return Object.freeze({
      mode: VIEWER_MODE.DICTIONARY_SPECIMEN,
      refused: true,
      refusals: gate.refusals,
      ...identityLines(VIEWER_MODE.DICTIONARY_SPECIMEN),
    });
  }
  if (!baseline || baseline.kind !== "SOURCE_BASELINE" || !baseline.sufficient) {
    throw new TypeError("the gate allowed a source-bound view and no usable baseline came with it");
  }
  const moved = variant?.valueIdentity === "MOVED_FROM_SOURCE";
  const touched = variant?.sessionHistory === "MODIFIED_SESSION";
  return Object.freeze({
    mode: VIEWER_MODE.SOURCE_BOUND,
    refused: false,
    title: "SOURCE-BOUND VIEW",
    subtitle: "論文來源約束的數學表示",
    // The same clarification mode A makes, because the FROZEN badge is still
    // on the page and still belongs to the dictionary entry.
    statusNote: "本頁的 FROZEN / ACCEPTED 是字典條目的驗收狀態;本檢視器使用論文數值,並不表示論文結論已被驗證。",
    source: `${baseline.documentId}@${baseline.documentVersion} · ${baseline.sourceSpanIds.join(", ")}`,
    parameters: moved ? "PARAMETERS · USER-MODIFIED, NOT SOURCE VALUES" : "PARAMETERS · Source values",
    representation: "REPRESENTATION · PCS viewer, admitted scope only",
    validation: "VALIDATION · 顯示本次實際完成的檢查",
    // The two states, kept apart on the screen as they are in the record.
    currentValues: moved ? "MOVED FROM SOURCE" : "AT SOURCE VALUES",
    sessionHistory: !touched ? "UNMODIFIED" : moved ? "MODIFIED" : "MODIFIED · RETURNED TO SOURCE",
    // Using the paper's numbers does not make the picture an observation.
    observationDerived: false,
    paperVerified: false,
  });
}
