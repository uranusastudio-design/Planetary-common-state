/**
 * pcs-formula-wiring.js — an uploaded paper, against the canonical corpus.
 *
 * The extractor turns a document into relations and the aligner matches those
 * against the corpus; both have existed for a while with nothing joining them,
 * so a paper could be analysed while the corpus sat unread. This is the join,
 * and it is deliberately thin: it reads, it matches, it reports. It decides
 * nothing about figures, and it never writes into the corpus.
 *
 * The distinction it exists to preserve:
 *
 *   NO_CORPUS_MATCH   the corpus was there and nothing in it matched
 *   CORPUS_UNAVAILABLE the corpus was not there at all
 *
 * A system that reports the first when the second is true is telling you the
 * paper says nothing familiar, when in fact nobody looked.
 */

import { extractStructures } from "./pcs-math-structure-bridge.js";
import { alignRelations, ALIGNMENT } from "./pcs-formula-alignment.js";
import { CORPUS_STATUS } from "./pcs-corpus-runtime.js";

export const WIRING_STATUS = Object.freeze({
  ALIGNED: "ALIGNED",
  NO_RELATIONS_EXTRACTED: "NO_RELATIONS_EXTRACTED",
  CORPUS_UNAVAILABLE: "CORPUS_UNAVAILABLE",
  CORPUS_EMPTY: "CORPUS_EMPTY",
});

/**
 * Align one artifact against a loaded corpus. `corpusResult` is what
 * `loadCorpusBundle` returned — its status travels through, because "no
 * corpus" is not an alignment outcome.
 *
 * `licensingOnly` follows the aligner's own default: only entries that may
 * license a figure are matched against. Pass false to see what would match if
 * provenance were not required — useful for reporting, never for licensing.
 */
export function alignArtifactWithCorpus(artifact, corpusResult, { licensingOnly = true } = {}) {
  if (!corpusResult || corpusResult.status === CORPUS_STATUS.CORPUS_UNAVAILABLE) {
    return Object.freeze({
      status: WIRING_STATUS.CORPUS_UNAVAILABLE,
      detail: corpusResult?.detail || "no corpus was loaded",
      relations: 0, matched: Object.freeze([]), unmatched: Object.freeze([]), unreadable: Object.freeze([]),
      corpus: null,
    });
  }
  const { relations = [] } = extractStructures(artifact) || {};
  const corpusSummary = Object.freeze({
    size: corpusResult.corpus?.size ?? 0,
    licensing: corpusResult.corpus?.licensing?.length ?? 0,
    families: corpusResult.families || null,
    generated_at: corpusResult.generated_at || null,
  });
  if (corpusResult.status === CORPUS_STATUS.CORPUS_EMPTY || !corpusResult.corpus || corpusResult.corpus.isEmpty) {
    return Object.freeze({
      status: WIRING_STATUS.CORPUS_EMPTY,
      detail: "the corpus loaded but holds no admissible entry",
      relations: relations.length, matched: Object.freeze([]), unmatched: Object.freeze([]), unreadable: Object.freeze([]),
      corpus: corpusSummary,
    });
  }
  if (!relations.length) {
    return Object.freeze({
      status: WIRING_STATUS.NO_RELATIONS_EXTRACTED,
      detail: "the document yielded no readable relation",
      relations: 0, matched: Object.freeze([]), unmatched: Object.freeze([]), unreadable: Object.freeze([]),
      corpus: corpusSummary,
    });
  }
  const aligned = alignRelations(relations, corpusResult.corpus, { licensingOnly });
  const pick = (list, status) => Object.freeze((list || []).filter((x) => x.status === status));
  const all = [...(aligned.matched || []), ...(aligned.unmatched || []), ...(aligned.unreadable || [])];
  return Object.freeze({
    status: WIRING_STATUS.ALIGNED,
    detail: null,
    relations: relations.length,
    matched: Object.freeze(aligned.matched || pick(all, ALIGNMENT.STRUCTURAL_MATCH)),
    unmatched: Object.freeze(aligned.unmatched || pick(all, ALIGNMENT.NO_CORPUS_MATCH)),
    unreadable: Object.freeze(aligned.unreadable || pick(all, ALIGNMENT.UNREADABLE_RELATION)),
    corpus: corpusSummary,
  });
}

/** A one-line reading, for the analysis view. */
export function describeAlignment(result) {
  if (!result) return "—";
  switch (result.status) {
    case WIRING_STATUS.CORPUS_UNAVAILABLE: return `CORPUS_UNAVAILABLE · ${result.detail} — nobody looked, which is not the same as nothing matched`;
    case WIRING_STATUS.CORPUS_EMPTY: return "CORPUS_EMPTY · the corpus holds no admissible entry";
    case WIRING_STATUS.NO_RELATIONS_EXTRACTED: return `no readable relation in the document · corpus ${result.corpus.size} entries (${result.corpus.licensing} may license)`;
    default:
      return `${result.relations} relations · ${result.matched.length} matched · ${result.unmatched.length} no corpus match · ${result.unreadable.length} unreadable · corpus ${result.corpus.size} entries (${result.corpus.licensing} may license)`;
  }
}
