/**
 * The step between a loaded record and a record the aligner can see.
 *
 * The loader has read both families for a while; nothing turned what it read
 * into the corpus `alignRelations` consumes, so every record stopped one layer
 * short of the only thing that would have used it. These pin that layer: both
 * families arrive, neither is merged or re-keyed, no status is raised on the
 * way through, and the corpus the aligner receives is not empty.
 *
 * Alignment itself is not asserted. A refusal for want of a match is the
 * correct outcome today and is checked as such — what must not happen is a
 * refusal for want of a corpus.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  loadCanonicalCorpus, productionCorpus, productionCorpusEntries, domainOf, FAMILY,
} from "./scripts/canonical-formula-loader.mjs";
import { AUTHORIZATION } from "./pcs-formula-corpus.js";
import { alignRelations } from "./pcs-formula-alignment.js";
import { decideFigures } from "./pcs-figure-decision.js";
import { SUPPORT } from "./pcs-figure-evidence-validator.js";

const CORPUS_ROOT = process.env.PCS_CORPUS_ROOT || "/Users/alvin/公式/physics-mathematics-corpus";
const haveCorpus = existsSync(`${CORPUS_ROOT}/canonical_v2/formulas/formulas.jsonl`);
const withCorpus = { skip: haveCorpus ? false : "corpus not on this machine" };

const LORENTZ = "CF-EM-LORENTZ-FORCE";
const load = () => loadCanonicalCorpus(CORPUS_ROOT);

/** A relation shaped like the extractor's output. Its content is irrelevant
 *  here: it exists so the aligner has something to be handed. */
const paperRelation = () => ({
  subject: "γ²", predicate: "EQUALS", object: "I", operands: null,
  provenance: {
    source_document: "paper.pdf", page: 2, section: "2. Somewhere",
    normalized_expression: "γ² = I", source_text: "γ² = I",
    support_status: SUPPORT.EXPLICIT, context_scope: "GLOBAL_DEFINITION",
  },
});

// ── both families arrive, intact ───────────────────────────────────────────

test("every loaded record of both families becomes a corpus entry", withCorpus, () => {
  const loaded = load();
  const entries = productionCorpusEntries(loaded);
  // The corpus is meant to grow, so what is checked is the invariant rather
  // than a snapshot count: the two families together account for every loaded
  // record, and every loaded record reaches the corpus.
  assert.equal(
    loaded.families[FAMILY.CANONICAL_V2] + loaded.families[FAMILY.CF],
    loaded.all_formulas.length,
    "the family counts do not account for every loaded record");
  assert.ok(loaded.families[FAMILY.CANONICAL_V2] >= 9, "canonical_v2 records went missing");
  assert.ok(loaded.families[FAMILY.CF] >= 15, "cf_family records went missing");
  assert.equal(entries.length, loaded.all_formulas.length, "records were dropped on the way to the corpus");
});

test("no record is merged with another and no id is rewritten", withCorpus, () => {
  const loaded = load();
  const corpus = productionCorpus(loaded);
  // A record may legitimately be refused, and the refusal must say why. What
  // must never happen is a silent drop, or a new refusal nobody looked at, so
  // the currently refused set is named here. Adding to it is a reviewed change.
  const KNOWN_REFUSALS = {
    // The source displays this as a chained equality, defining div u by the sum
    // and asserting it vanishes. The signature scheme fingerprints one relation,
    // not a chain, so it reports NO_SIGNATURE rather than picking a side. The
    // record keeps the source's form; the matcher is the thing that is limited.
    "CF-PDE-NAVIER-STOKES-INCOMPRESSIBILITY": ["NO_SIGNATURE"],
    // The source writes a natural map with an arrow and says in the prose that
    // it is an isomorphism. An arrow is not an equality, so the signature
    // scheme has nothing to fingerprint. Rewriting the arrow as an equals sign
    // to make it match would be changing the source, not reading it.
    "CF-AG-HODGE-DECOMPOSITION": ["NO_SIGNATURE"],
      // The AI-era batch, reviewed 2026-09-25. Each is refused because of the
    // shape the source prints, not because anything is wrong with the record:
    // a fingerprint is one relation, and these are not one relation.
    // Multi-head attention: a concatenation defined through a second formula.
    "PHY-F-A0002": ["NO_SIGNATURE"],
    // RMSNorm: the normalisation and the definition of RMS(a) travel together.
    "PHY-F-A0003": ["NO_SIGNATURE"],
    // Adam: five update lines of an algorithm, not an equation.
    "PHY-F-A0004": ["NO_SIGNATURE"],
    // The closed-form forward process: the law plus the definition of alphabar.
    "PHY-F-A0006": ["NO_SIGNATURE"],
    // Scaling laws: three power laws printed as one numbered group.
    "PHY-F-A0008": ["NO_SIGNATURE"],
    // RoPE: the map plus the definition of the rotation frequencies.
    "PHY-F-A0010": ["NO_SIGNATURE"],
};
  for (const row of corpus.rejected) {
    assert.deepEqual(row.reasons, KNOWN_REFUSALS[row.formula_id],
      `${row.formula_id} was refused for an unreviewed reason: ${JSON.stringify(row.reasons)}`);
  }
  assert.equal(corpus.size, loaded.all_formulas.length - corpus.rejected.length,
    "a record was dropped without being reported as refused");

  const refusedIds = new Set(corpus.rejected.map((r) => r.formula_id));
  const loadedIds = loaded.all_formulas.map((f) => f.id).filter((id) => !refusedIds.has(id));
  const corpusIds = corpus.entries.map((e) => e.formula_id);
  assert.deepEqual([...corpusIds].sort(), [...loadedIds].sort(), "the corpus ids are not the loaded ids");
  assert.equal(new Set(corpusIds).size, corpusIds.length, "an id appears twice");

  // The two families state Newton's second law each in their own record. They
  // must both survive, separately.
  for (const id of ["PHY-F-00001", "CF-CM-NEWTON-2-GENERAL"]) {
    assert.ok(corpus.get(id), `${id} did not reach the corpus`);
  }
});

test("no verification status is promoted between the loader and the corpus", withCorpus, () => {
  const loaded = load();
  const corpus = productionCorpus(loaded);
  const byId = new Map(loaded.all_formulas.map((f) => [f.id, f]));
  for (const entry of corpus.entries) {
    assert.equal(entry.verification_status, byId.get(entry.formula_id).verification_status,
      `${entry.formula_id} changed status crossing into the corpus`);
  }
  const eligible = loaded.all_formulas.filter((f) => f.authorize_figure);
  assert.equal(eligible.length, 3, `authorization-eligible count moved to ${eligible.length}`);
  assert.equal(corpus.licensing.length, 3, "the licensing set does not match the eligible records");
  assert.deepEqual(corpus.licensing.map((e) => e.formula_id).sort(),
    eligible.map((f) => f.id).sort());
});

// ── the record this was blocking ───────────────────────────────────────────

test("CF-EM-LORENTZ-FORCE is visible in the production corpus, with its provenance", withCorpus, () => {
  const loaded = load();
  const record = loaded.all_formulas.find((f) => f.id === LORENTZ);
  const entry = productionCorpus(loaded).get(LORENTZ);

  assert.ok(entry, "the record does not reach the corpus");
  assert.equal(record.family, FAMILY.CF, "the record lost the family it came from");
  assert.equal(entry.verification_status, "CANONICAL_VERIFIED");
  assert.equal(entry.statement, record.expression, "the corpus states a different equation");
  assert.ok(entry.locator, "the entry carries no locator, so it could license nothing");
  assert.deepEqual(entry.authorization_blocks, []);
  assert.equal(entry.licenses_figures, true);
});

// ── and reaches the aligner, unmodified ────────────────────────────────────

test("the unmodified aligner receives a corpus rather than an empty one", withCorpus, () => {
  const loaded = load();
  const corpus = productionCorpus(loaded);
  const aligned = alignRelations([paperRelation()], corpus);

  assert.equal(aligned.corpus_empty, false, "the aligner was handed an empty corpus");
  assert.ok(aligned.corpus_size > 0, "the aligner saw no licensing records");
  assert.equal(aligned.corpus_size, corpus.licensing.length);
});

test("a refusal is now for want of a match, not for want of a corpus", withCorpus, () => {
  const loaded = load();
  const corpus = productionCorpus(loaded);
  const decided = decideFigures(alignRelations([paperRelation()], corpus), corpus);

  assert.equal(decided.corpus_empty, false);
  assert.equal(decided.licensed.length, 0, "a figure was licensed; this test asserts nothing about alignment");
  const reasons = decided.refused.map((r) => r.reason);
  assert.ok(!reasons.includes(AUTHORIZATION.REJECTED_EMPTY_CORPUS), "still refusing for an empty corpus");
  assert.ok(!reasons.includes(AUTHORIZATION.REJECTED_VERIFICATION_STATUS),
    "still refusing because no record is eligible");
});

// ── the mapping itself ─────────────────────────────────────────────────────

test("every loaded record resolves to a domain the aligner knows", withCorpus, () => {
  const unmapped = load().all_formulas.filter((f) => !domainOf(f))
    .map((f) => `${f.id} (${(f.domain || []).join(" / ")})`);
  assert.deepEqual(unmapped, [], `records with no domain would be refused admission: ${unmapped.join(", ")}`);
});

test("subfield decides where the field is ambiguous", () => {
  assert.equal(domainOf({ domain: ["Mathematics", "Linear Algebra"] }), "LINEAR_ALGEBRA");
  assert.equal(domainOf({ domain: ["Mathematics", "Calculus"] }), "CALCULUS");
  assert.equal(domainOf({ domain: ["Electromagnetism", "Force on charges"] }), "ELECTROMAGNETISM");
  assert.equal(domainOf({ domain: ["Astrology", "Houses"] }), null, "an unknown field was given a domain");
  assert.equal(domainOf({}), null);
});
