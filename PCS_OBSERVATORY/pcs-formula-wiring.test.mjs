/**
 * The join between an uploaded paper and the canonical corpus.
 *
 * What these pin is the wiring, not the matcher: relations reach the aligner,
 * the corpus reaches it too, and the three ways of having no result stay
 * distinguishable. The matcher's own limit — signatures parsed one way in the
 * corpus and another way here — is recorded as a known limit rather than
 * hidden behind an empty result.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

import { loadCorpusBundle, CORPUS_STATUS, entryFromRecord, domainOf } from "./pcs-corpus-runtime.js";
import { alignArtifactWithCorpus, describeAlignment, WIRING_STATUS } from "./pcs-formula-wiring.js";
import { relationSignature } from "./pcs-formula-alignment.js";
import { extractStructures } from "./pcs-math-structure-bridge.js";

const BUNDLE = "data/canonical-formulas";
const haveBundle = existsSync(`${BUNDLE}/manifest.json`);
const withBundle = { skip: haveBundle ? false : "bundle not built on this machine" };
const read = async (path) => JSON.parse(readFileSync(path.replace("./data", "data"), "utf8"));
const load = () => loadCorpusBundle({ fetchJson: read });

const paper = (text) => ({ title: "test.pdf", text, pages: [{ page: 1, text }] });

test("the bundle reaches the browser side with both families and nothing merged", withBundle, async () => {
  const r = await load();
  assert.equal(r.status, CORPUS_STATUS.CORPUS_LOADED);
  // Both families travel. Sharding only canonical_v2 is what kept cf_family
  // records — the Millennium statements among them — out of every browser.
  assert.ok(r.families.canonical_v2 >= 9, "canonical_v2 records went missing");
  assert.ok(r.families.cf_family >= 25, "cf_family records went missing");
  assert.equal(r.records.length, r.families.canonical_v2 + r.families.cf_family);
  assert.equal(new Set(r.records.map((x) => x.id)).size, r.records.length, "an id appears twice");
});

test("entries keep the corpus's own provenance; PCS upgrades nothing", withBundle, async () => {
  const r = await load();
  for (const record of r.records) {
    const entry = entryFromRecord(record);
    const locator = (record.sources || [])[0]?.locator ?? null;
    assert.equal(entry.provenance_type, locator ? "REFERENCE_TEXT" : "MODEL_ASSERTED", record.id);
    assert.equal(entry.verification_status, record.verification_status ?? null, record.id);
  }
  // Only entries that carry a locator may license a figure.
  for (const e of r.corpus.licensing) assert.ok(e.locator, `${e.formula_id} licenses without a locator`);
});

test("a domain nobody classified stays unclassified, and the entry is refused for it", () => {
  assert.equal(domainOf({ domain: ["Mathematics"] }), null, "a bare 'Mathematics' was given a domain");
  assert.equal(domainOf({ domain: ["Classical Mechanics", "Newtonian mechanics"] }), "CLASSICAL_MECHANICS");
  assert.equal(domainOf({ domain: ["Mathematics", "Analytic number theory"] }), "NUMBER_THEORY");
  assert.equal(domainOf({ domain: null }), null);
});

test("the two records the corpus cannot fingerprint are refused by name, not dropped", withBundle, async () => {
  const r = await load();
  const refused = Object.fromEntries(r.corpus.rejected.map((x) => [x.formula_id, x.reasons]));
  assert.deepEqual(refused["CF-PDE-NAVIER-STOKES-INCOMPRESSIBILITY"], ["NO_SIGNATURE"]);
  assert.deepEqual(refused["CF-AG-HODGE-DECOMPOSITION"], ["NO_SIGNATURE"]);
  assert.equal(r.corpus.rejected.length, 2, "a new refusal appeared that nobody has looked at");
  assert.equal(r.corpus.size + r.corpus.rejected.length, r.records.length, "a record was dropped silently");
});

test("no corpus and no match are different answers", withBundle, async () => {
  const withCorpus = alignArtifactWithCorpus(paper("F = q(E + v × B)"), await load());
  assert.equal(withCorpus.status, WIRING_STATUS.ALIGNED);
  assert.ok(withCorpus.corpus.size > 0);

  const missing = alignArtifactWithCorpus(paper("F = q(E + v × B)"), { status: CORPUS_STATUS.CORPUS_UNAVAILABLE, detail: "bundle 404" });
  assert.equal(missing.status, WIRING_STATUS.CORPUS_UNAVAILABLE);
  assert.match(describeAlignment(missing), /nobody looked/);

  const empty = alignArtifactWithCorpus(paper("F = q(E + v × B)"), { status: CORPUS_STATUS.CORPUS_EMPTY, corpus: { size: 0, isEmpty: true, licensing: [] } });
  assert.equal(empty.status, WIRING_STATUS.CORPUS_EMPTY);

  const silent = alignArtifactWithCorpus(paper("This paper contains no mathematics."), await load());
  assert.equal(silent.status, WIRING_STATUS.NO_RELATIONS_EXTRACTED);
});

test("relations really do reach the aligner", withBundle, async () => {
  const r = alignArtifactWithCorpus(paper("The wave equation follows.\n∂²u/∂t² = c² ∇²u"), await load());
  assert.equal(r.status, WIRING_STATUS.ALIGNED);
  assert.ok(r.relations > 0, "the extractor produced nothing, so the wiring proves nothing");
  assert.equal(r.matched.length + r.unmatched.length + r.unreadable.length, r.relations, "a relation vanished between extractor and aligner");
});

// ── known limit, recorded rather than hidden ────────────────────────────────

test("KNOWN LIMIT: a bracketed right-hand side is parsed differently on each side", () => {
  // The corpus stores a precomputed signature for the Lorentz force:
  //   { predicate: EQUALS, lhs: {symbol: F}, rhs: {symbol: "q(E + v × B)", compound: true} }
  // The paper side computes its signature live, and rejects the same string as
  // PUNCTUATION_FRAGMENT — so the two never meet, and today's match rate on
  // bracketed laws is zero. The wiring is not what fails here; the signature
  // parser is. Recorded so the zero is not read as "the paper said nothing
  // familiar".
  const { relations } = extractStructures(paper("We recall the Lorentz force law.\nF = q(E + v × B)"));
  const lorentz = relations.find((x) => String(x.subject).trim() === "F");
  assert.ok(lorentz, "the extractor no longer produces the Lorentz relation — this test is stale");
  assert.deepEqual([lorentz.predicate, String(lorentz.object).trim()], ["EQUALS", "q(E + v × B)"]);
  const { rejected } = relationSignature(lorentz);
  assert.equal(rejected, "PUNCTUATION_FRAGMENT",
    "the parser now reads bracketed right-hand sides — if so, drop this test and check whether the Lorentz force matches");
});
