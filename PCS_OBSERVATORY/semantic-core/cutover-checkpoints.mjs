/**
 * cutover-checkpoints.mjs — the staged Phase 3B census. For each fixed input it builds the production graph at
 * checkpoint 0 (pre-cutover) through 7 (every cutover), and reports, per cutover, which producers' visible
 * candidates changed, what was suppressed and what was newly admitted.
 */
import { createRequire } from "node:module";
import "../pcs-math-structure-bridge.js";
import { buildUnifiedProductionGraph } from "../pcs-production-unification.js";
import { census } from "./cutover-census.mjs";
import { INPUTS } from "./cutover-inputs.mjs";

const require = createRequire(import.meta.url);
const Core = require("../research-workspace.js");

export const TARGETS = {
  1: ["P01"], 2: ["P03"], 3: ["P01", "P06"], 4: ["P04"], 5: ["P08", "P10", "P11", "P12"], 6: [], 7: ["P02", "P05", "P13"],
};
/**
 * Producers composed from a cutover's target, so a change there is expected, not unrelated. P03 depends on P01 through
 * the host's branch cascade: the profile renderer is reached only when no primitive takes the stage. That is why
 * checkpoint 1 alone lets refused identities fall through to it, and why CUTOVER-2 exists.
 */
export const DEPENDENTS = { 1: ["P03"], 3: ["P03"], 2: ["P08", "P10", "P11", "P12"], 4: ["P11"], 5: ["P13"], 7: ["P11"] };

const count = (c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Array.isArray(v) ? v.length : v]));
function diff(a, b) {
  if (!Array.isArray(a)) return a === b ? null : { before: a, after: b };
  const rest = [...b]; const gone = [];
  for (const x of a) { const i = rest.indexOf(x); if (i >= 0) rest.splice(i, 1); else gone.push(x); }
  return gone.length || rest.length ? { suppressed: gone, admitted: rest } : null;
}

export async function runCheckpoints(inputs = INPUTS) {
  const stages = {};
  for (let s = 0; s <= 7; s += 1) stages[s] = {};
  for (const [id, text] of inputs) {
    for (let s = 0; s <= 7; s += 1) {
      const artifact = await Core.normalizeTextArtifact({ id, title: id, text, pages: [{ page: 1, text }] });
      stages[s][id] = census(buildUnifiedProductionGraph(artifact, Core.buildResearchGraph, { cutoverCheckpoint: s }));
    }
  }
  const steps = [];
  for (let s = 1; s <= 7; s += 1) {
    const changes = {};
    for (const [id] of inputs) {
      for (const k of Object.keys(stages[s][id])) {
        const d = diff(stages[s - 1][id][k], stages[s][id][k]);
        if (d) (changes[k] ??= []).push({ input: id, ...d });
      }
    }
    const changed = Object.keys(changes);
    const unrelated = changed.filter((k) => !TARGETS[s].includes(k) && !(DEPENDENTS[s] || []).includes(k));
    steps.push({ cutover: s, targets: TARGETS[s], changed, unrelated, changes,
      totals_before: sum(stages[s - 1]), totals_after: sum(stages[s]) });
  }
  return { stages, steps };
}
function sum(stage) { const t = {}; for (const c of Object.values(stage)) for (const [k, v] of Object.entries(count(c))) t[k] = (t[k] || 0) + v; return t; }
