/**
 * pcs-corpus-runtime.js — the canonical formula corpus, in the browser.
 *
 * The corpus lives in another repository and is read there by a Node script
 * that writes a sharded bundle into `data/canonical-formulas/`. This module is
 * the other half: it fetches that bundle and turns it into the corpus object
 * the aligner consumes. Until it existed, every record stopped one layer short
 * of the only thing that would have used it.
 *
 * Two things it must not do, because both would quietly manufacture authority:
 *
 *   - it never authors or repairs a record. A bundle entry missing a locator
 *     stays missing one, and `pcs-formula-corpus.js` decides what that means;
 *   - it never merges the two families or rewrites an id. They are separate
 *     collections that happen to travel together, and a collision is an error
 *     to report, not a thing to resolve.
 *
 * A corpus that cannot be fetched is reported as CORPUS_UNAVAILABLE. That is
 * not the same as an empty corpus, and the difference matters downstream: one
 * means "nothing matched", the other means "nothing was there to match".
 */

import { createCorpus, formulaEntry, CORPUS_PROVENANCE, FORMULA_DOMAIN } from "./pcs-formula-corpus.js";

export const CORPUS_STATUS = Object.freeze({
  CORPUS_LOADED: "CORPUS_LOADED",
  CORPUS_UNAVAILABLE: "CORPUS_UNAVAILABLE",
  CORPUS_EMPTY: "CORPUS_EMPTY",
});

const BUNDLE_DIR = "./data/canonical-formulas";

/**
 * The corpus names domains for people ("Classical Mechanics", "Newtonian
 * mechanics"); the contract names them as an enum. This is the only mapping
 * between the two, written out rather than guessed: an unrecognised name maps
 * to null, and `pcs-formula-corpus.js` refuses the entry for UNKNOWN_DOMAIN —
 * which is the correct outcome, because an entry nobody classified should not
 * quietly land in a domain that licenses figures.
 */
const DOMAIN_NAMES = Object.freeze({
  "classical mechanics": FORMULA_DOMAIN.CLASSICAL_MECHANICS,
  "electromagnetism": FORMULA_DOMAIN.ELECTROMAGNETISM,
  "thermodynamics": FORMULA_DOMAIN.THERMODYNAMICS,
  "waves and optics": FORMULA_DOMAIN.WAVES,
  "calculus": FORMULA_DOMAIN.CALCULUS,
  "linear algebra": FORMULA_DOMAIN.LINEAR_ALGEBRA,
  "vector calculus": FORMULA_DOMAIN.VECTOR_CALCULUS,
  "ordinary differential equations": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "partial differential equations": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "partial differential equations, fluid dynamics": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "analytic number theory": FORMULA_DOMAIN.NUMBER_THEORY,
  "algebraic geometry": FORMULA_DOMAIN.ALGEBRAIC_GEOMETRY,
  "arithmetic geometry, elliptic curves": FORMULA_DOMAIN.ARITHMETIC_GEOMETRY,
  "quantum field theory, gauge theory": FORMULA_DOMAIN.QUANTUM_FIELD_THEORY,
  "machine learning": FORMULA_DOMAIN.MACHINE_LEARNING,
});

/**
 * A record's domain: the most specific of its labels that the contract knows,
 * or null. Never a guess — "Mathematics" alone stays null, because it names no
 * domain the contract has.
 */
export function domainOf(record) {
  const labels = (Array.isArray(record.domain) ? record.domain : [record.domain])
    .filter(Boolean).map((x) => String(x).trim().toLowerCase());
  for (const label of [...labels].reverse()) {                 // most specific first
    if (DOMAIN_NAMES[label]) return DOMAIN_NAMES[label];
    if (FORMULA_DOMAIN[label.toUpperCase().replace(/[ ,]+/g, "_")]) return FORMULA_DOMAIN[label.toUpperCase().replace(/[ ,]+/g, "_")];
  }
  return null;
}

/**
 * A bundle record becomes a corpus entry without gaining anything. Provenance
 * comes from whether the record carries a usable locator, which the loader
 * already decided; PCS does not upgrade it here.
 */
export function entryFromRecord(record) {
  const source = (record.sources || [])[0] || null;
  const locator = source ? (source.locator || source.page || source.equation || null) : null;
  return formulaEntry({
    formulaId: record.id,
    name: record.canonical_name || record.id,
    domain: domainOf(record),
    statement: record.expression || record.canonical_name || null,
    signature: record.signature || null,
    variables: record.symbols || [],
    conditions: record.conditions || [],
    // A locator is what the corpus decided; PCS neither adds nor upgrades one.
    provenanceType: locator ? CORPUS_PROVENANCE.REFERENCE_TEXT : CORPUS_PROVENANCE.MODEL_ASSERTED,
    source: source ? (source.source_id || source.id || source.title || null) : null,
    locator: locator || null,
    verificationStatus: record.verification_status || null,
    sourceQuality: source ? (source.source_quality || null) : null,
    note: record.family ? `family: ${record.family}` : null,
  });
}

/**
 * Fetch the bundle and build the corpus. `fetchJson` is injected so tests can
 * hand it fixtures; in the browser it defaults to `fetch`.
 */
export async function loadCorpusBundle({ dir = BUNDLE_DIR, fetchJson = null, version = "" } = {}) {
  const get = fetchJson || (async (path) => {
    const res = await fetch(`${path}${version ? `?v=${version}` : ""}`);
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return res.json();
  });
  let manifest;
  try {
    manifest = await get(`${dir}/manifest.json`);
  } catch (error) {
    return Object.freeze({ status: CORPUS_STATUS.CORPUS_UNAVAILABLE, detail: String(error.message || error), corpus: null, records: Object.freeze([]), manifest: null });
  }
  const records = [];
  for (const shard of manifest.shards || []) {
    try {
      const part = await get(`${dir}/${shard.file}`);
      records.push(...(part.records || []));
    } catch (error) {
      return Object.freeze({ status: CORPUS_STATUS.CORPUS_UNAVAILABLE, detail: `shard ${shard.file}: ${error.message || error}`, corpus: null, records: Object.freeze([]), manifest });
    }
  }
  const ids = new Set(), collisions = [];
  for (const r of records) { if (ids.has(r.id)) collisions.push(r.id); ids.add(r.id); }
  if (collisions.length) {
    return Object.freeze({ status: CORPUS_STATUS.CORPUS_UNAVAILABLE, detail: `two records claim the same id: ${collisions.join(", ")}`, corpus: null, records: Object.freeze([]), manifest });
  }
  if (!records.length) {
    return Object.freeze({ status: CORPUS_STATUS.CORPUS_EMPTY, detail: "the bundle carries no records", corpus: createCorpus([]), records: Object.freeze([]), manifest });
  }
  return Object.freeze({
    status: CORPUS_STATUS.CORPUS_LOADED,
    detail: null,
    corpus: createCorpus(records.map(entryFromRecord)),
    records: Object.freeze(records),
    manifest,
    families: Object.freeze({ ...(manifest.families || {}) }),
    generated_at: manifest.generated_at || null,
  });
}
