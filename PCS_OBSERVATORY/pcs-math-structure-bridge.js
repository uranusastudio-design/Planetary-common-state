/**
 * pcs-math-structure-bridge.js — makes the ESM extraction modules reachable
 * from research-workspace.js, which is a UMD global rather than a module.
 *
 * The extraction runs at analysis time, not load time, so publishing the API on
 * globalThis from a module script is sufficient: by the time a user uploads a
 * paper the bridge is in place. buildResearchGraph calls it defensively, so if
 * this module ever fails to load the pipeline degrades to legacy classification
 * rather than breaking.
 */
import { extractTier1 } from "./pcs-math-relation-extraction.js";
import { reconstructMatrices, tokensFromLayoutText } from "./pcs-matrix-layout-reconstruction.js";
import { STRUCTURE_TYPE, SUPPORT_STATUS, CONTEXT_SCOPE, provenance, structure } from "./pcs-math-structure-schema.js";

/**
 * Runs both tiers over one artifact.
 *
 * Tier 1 reads the text: memberships, direct sums, matrix-space definitions.
 * Tier 2 reads geometry: displayed matrix cells, from pdf.js text items when
 * the upload carried them.
 *
 * Returns structure records only. It never mutates the artifact and never
 * removes anything the legacy classifier produced.
 */
export function extractStructures(artifact) {
  const text = String(artifact?.text || "");
  if (!text) return { structures: [], relations: [], entities: [], coverage: null };

  const tier1 = extractTier1(text.split("\n"), { sourceDocument: artifact?.title || artifact?.name || null });

  // Geometry is only available when the upload was a PDF parsed with
  // coordinates. Without it Tier 2 is skipped rather than guessed at.
  let tier2 = { structures: [], reconstructed: 0, failed: 0 };
  const tokens = artifact?.layoutTokens;
  if (Array.isArray(tokens) && tokens.length) {
    tier2 = reconstructMatrices(tokens, { sourceDocument: artifact?.title || null });
  }

  // Only reconstructions that actually produced cells are promoted. A gated
  // failure is kept separately so the UI can explain it, but it never competes
  // with a real structure for the same entity.
  const reconstructed = tier2.structures.filter((record) => record.entries?.cells);
  // A gated failure is only worth surfacing when there was real evidence of a
  // matrix: several baselines of mathematical cells that then disagreed on
  // width (COLUMN_COUNT_INCONSISTENT). ROW_CLUSTER_AMBIGUOUS means only one row
  // was ever found, i.e. an ordinary equation beside an equals sign -- reporting
  // those as failed matrix extractions produced dozens of phantom entities for
  // symbols that were never matrices at all.
  const incomplete = tier2.structures.filter((record) =>
    !record.entries?.cells && record.failure_trace?.reason === "COLUMN_COUNT_INCONSISTENT");

  const structures = [...tier1.structures, ...reconstructed];
  const symbols = new Set(structures.map((record) => record.entity));

  // A relation such as H = Q^2 is explicit in the text even when the block
  // layout could not be rebuilt. Keeping the relation and marking only the
  // representation incomplete is what stops the entity vanishing into UNKNOWN.
  // An entity that reconstructed successfully must never also appear as a
  // failed candidate: the same symbol can anchor several equations, and one
  // failed anchor elsewhere would otherwise contradict a good reconstruction.
  for (const record of incomplete) {
    if (!symbols.has(record.entity)) { structures.push(record); symbols.add(record.entity); }
  }

  return {
    structures,
    relations: tier1.relations,
    entities: tier1.entities,
    coverage: {
      ...tier1.coverage,
      layout_tokens: Array.isArray(tokens) ? tokens.length : 0,
      matrices_reconstructed: tier2.reconstructed,
      matrices_gated: tier2.failed,
    },
  };
}

const api = { extractStructures, extractTier1, reconstructMatrices, tokensFromLayoutText, STRUCTURE_TYPE, SUPPORT_STATUS, CONTEXT_SCOPE, provenance, structure };
if (typeof globalThis !== "undefined") globalThis.PCSMathStructure = api;
export default api;
