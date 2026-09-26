/**
 * cutover-census.mjs — what each production host would put on screen for one graph.
 *
 * Used to compare the pipeline before and after each Phase 3B cutover. For a graph with no
 * `representationAdmission` (the pre-cutover pipeline) it reports what the hosts drew then; for a
 * cutover graph it reports what the hosts draw now, applying exactly the host-side filters the
 * pages apply (admission tokens), so the census and the pages cannot disagree.
 */
import { figuresForProfile } from "../pcs-figure-pipeline.js";
import { canRender3D } from "../pcs-math-profile.js";

const admitted = (token) => token?.status === "ADMITTED";

/** Sketches the runtime host draws: every DRAWN trace, filtered by its admission entry when one exists. */
export function sketchesShown(graph) {
  const math = graph?.mathematicalRepresentation;
  if (!math) return [];
  const result = figuresForProfile(math, { limit: 6 });
  const gate = graph.representationAdmission?.sketches;
  if (!gate) return result.figures.map((f) => f.representation);
  return result.figures.filter((f) => admitted(gate[f.representation])).map((f) => f.representation);
}

export function census(graph) {
  const figs = graph?.primitiveFigures?.figures || [];
  const cut = Boolean(graph?.representationAdmission);
  const drawnPrim = figs.filter((f) => f.status !== "UNBOUND" && (!cut || admitted(f.admission)));
  const profile = graph?.mathematicalRendererProfile;
  const profile3d = Boolean(profile && canRender3D(profile) && (!cut || admitted(profile.admission)));
  const primitiveStage = drawnPrim.length > 0;
  const s5 = [...(graph?.structuralScientificFigures || []), ...(graph?.dataScientificFigures || [])].filter((f) => f.render_status !== "SUPPORT_REFUSED");
  return {
    P01: drawnPrim.filter((f) => !["POINT_CLOUD", "CURVE"].includes(f.primitive)).map((f) => `${f.primitive}${f.admission?.binding === "REPRESENTATION" ? "(REP)" : ""}`),
    P02: drawnPrim.filter((f) => ["POINT_CLOUD", "CURVE"].includes(f.primitive)).map((f) => f.primitive),
    // The profile renderer is reached only when no primitive takes the stage and no S5 figure exists.
    P03: profile3d && !primitiveStage && !s5.length ? (profile.objects || []).filter((o) => o.sourceStatus === "CANONICAL").map((o) => o.type) : [],
    P04: (graph?.structuralScientificFigures || []).filter((f) => f.render_status !== "SUPPORT_REFUSED").map((f) => f.figure_type),
    P05: (graph?.dataScientificFigures || []).map((f) => f.figure_type),
    P06: sketchesShown(graph),
    P08: (graph?.phenomena || []).map((p) => p.phenomenon_family?.value ?? "UNKNOWN"),
    P10: (graph?.behaviors || []).map((b) => b.behavior_family?.value ?? "UNKNOWN"),
    P11: (graph?.integratedVisualModel?.components || []).map((c) => c.type),
    P12: (graph?.phenomenonSignature?.phenomenon_families?.values || []).map((v) => v.value ?? v),
    P13: (graph?.findInPcs?.candidates || []).length,
  };
}
