// The witnesses for the source metadata contract, written before the pipeline
// was wired to it and deliberately not written against Alvin's own paper: a
// contract proved only by the document that broke it is a contract shaped to
// that document.
const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

const { METADATA_STATUS: S, METADATA_PROVENANCE: P } = Core;
const build = (text, extra) => Core.buildSourceMetadata(Object.assign({ text }, extra || {}));

const COVER = (body) => `A STUDY OF SOMETHING\nSecond Line Of The Title\nThis line is a sentence and ends the title block.\n${body}`;

test("A — a DOI written on the cover page is read from it", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.001\nMarch 2025"));
  assert.equal(record.doi.value, "10.1234/example.001");
  assert.equal(record.doi.status, S.PRESENT);
  assert.equal(record.doi.provenance, P.SOURCE_TEXT);
  assert.match(record.doi.evidence, /DOI: 10\.1234/);
});

test("B — no DOI anywhere is ABSENT, which is not a failure to extract", () => {
  const record = build(COVER("R. Doe\nr.doe@example.org\nMarch 2025"));
  assert.equal(record.doi.status, S.ABSENT);
  assert.equal(record.doi.value, null);
  assert.notEqual(record.doi.status, S.EXTRACTION_UNCERTAIN);
});

test("C — the embedded metadata agreeing with the page corroborates it", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.001\n"), { embedded: { doi: "10.1234/example.001" } });
  assert.equal(record.doi.status, S.PRESENT);
  assert.equal(record.doi.provenance, P.SOURCE_TEXT);
  assert.equal(record.doi.corroboratedBy, P.PDF_EMBEDDED_METADATA);
});

test("D — the embedded metadata disagreeing is kept as a disagreement", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.001\n"), { embedded: { doi: "10.9999/other.002" } });
  assert.equal(record.doi.status, S.CONFLICTING);
  assert.equal(record.doi.value, null, "a conflict has no winner");
  assert.deepEqual(record.doi.candidates.map((c) => c.value).sort(), ["10.1234/example.001", "10.9999/other.002"]);
  assert.deepEqual(record.doi.candidates.map((c) => c.provenance).sort(), [P.PDF_EMBEDDED_METADATA, P.SOURCE_TEXT].sort());
});

test("E — a filename never overrides a title the page states", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\n"), { filename: "paper_v3_FINAL.pdf" });
  assert.equal(record.title.value, "A STUDY OF SOMETHING Second Line Of The Title");
  assert.equal(record.title.provenance, P.SOURCE_TEXT);

  // With nothing on the page to read, the filename may stand — and says so.
  const bare = Core.buildSourceMetadata({ text: "", filename: "paper_v3_FINAL.pdf" });
  assert.equal(bare.title.value, "paper_v3_FINAL");
  assert.equal(bare.title.provenance, P.FILENAME_FALLBACK);
});

test("F — authors, ORCID, version and year are read where the page vouches for them", () => {
  const record = build(COVER("JANE Q. PUBLIC / R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.001\nJune 2024 · Version 2.1"));
  assert.deepEqual(record.authors.value, ["JANE Q. PUBLIC / R. Doe"]);
  assert.equal(record.authors.status, S.PRESENT);
  assert.equal(record.orcid.value, "0000-0002-1825-0097");
  assert.equal(record.version.value, "2.1");
  assert.equal(record.year.value, "2024");
  assert.equal(record.year.status, S.PRESENT);

  // A page with no ORCID and no address does not let a capitalised line be
  // promoted to an author.
  const unanchored = build(COVER("SOME HEADING IN CAPITALS\nMore prose here."));
  assert.equal(unanchored.authors.status, S.EXTRACTION_UNCERTAIN);
  assert.equal(unanchored.authors.value, null);
});

test("G — a second DOI labelled as another version is related, not conflicting", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.003\n(Version 2.0 is DOI 10.1234/example.002)\nMay 2026"));
  assert.equal(record.doi.status, S.PRESENT, "citing an earlier release is not self-contradiction");
  assert.equal(record.doi.value, "10.1234/example.003");
  assert.deepEqual(record.relatedIdentifiers.map((r) => r.value), ["10.1234/example.002"]);
  assert.equal(record.relatedIdentifiers[0].relation, "OTHER_VERSION");
});

test("H — two unlabelled DOIs are a conflict, and neither is chosen", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nDOI: 10.1234/example.001\nDOI: 10.5678/example.004\n"));
  assert.equal(record.doi.status, S.CONFLICTING);
  assert.equal(record.doi.value, null);
  assert.deepEqual(record.doi.candidates, ["10.1234/example.001", "10.5678/example.004"]);
});

test("a year that is only a loose four-digit number is not asserted", () => {
  const record = build(COVER("R. Doe\nORCID: 0000-0002-1825-0097\nSee reference 1998 for the earlier treatment"));
  assert.equal(record.year.status, S.EXTRACTION_UNCERTAIN);
  assert.equal(record.year.value, "1998", "the reading is kept; only its confidence is withheld");
});
