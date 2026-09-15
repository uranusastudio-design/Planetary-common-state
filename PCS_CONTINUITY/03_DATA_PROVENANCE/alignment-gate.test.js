import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DECISION, figureLinkDecision, gateAlignmentTable,
  limitationsPresent, supportStatusAcceptable,
} from "./alignment-gate.js";

const table = JSON.parse(await readFile(new URL("./millennium-v3-alignment-levels.json", import.meta.url), "utf8"));
const defs = table.level_definitions;

test("the ingested table is INFERRED, not EXPLICIT", () => {
  assert.ok(supportStatusAcceptable(table),
    "the author's own level assignments must never be ingested as EXPLICIT");
  assert.notEqual(table.support_status, "EXPLICIT");
  assert.notEqual(table.support_status, "DERIVED");
});

test("section 3.3 inference rule survives in the data, not only in prose", () => {
  assert.equal(defs.A.may_carry_inference, true);
  assert.equal(defs.B.may_carry_inference, true);
  assert.equal(defs.C.may_carry_inference, false);
  assert.equal(defs.D.may_carry_inference, false);
  assert.equal(defs.C.label_required, "CONJECTURAL");
  assert.equal(defs.D.figure_eligible, false,
    "Level D carries no argumentative weight and must not be drawable as a link");
});

test("Level D is refused as a figure link and Level C is allowed only with its label", () => {
  assert.equal(figureLinkDecision("A", defs).decision, DECISION.ALLOWED);
  assert.equal(figureLinkDecision("B", defs).decision, DECISION.ALLOWED);
  const c = figureLinkDecision("C", defs);
  assert.equal(c.decision, DECISION.ALLOWED_WITH_LABEL);
  assert.equal(c.label_required, "CONJECTURAL");
  const d = figureLinkDecision("D", defs);
  assert.equal(d.decision, DECISION.REFUSED);
  assert.equal(d.drawable, false);
});

test("an undeclared level fails closed instead of defaulting to drawable", () => {
  for (const bogus of ["E", "", null, undefined, "a", 0]) {
    const verdict = figureLinkDecision(bogus, defs);
    assert.equal(verdict.decision, DECISION.UNKNOWN_LEVEL, `level ${JSON.stringify(bogus)}`);
    assert.equal(verdict.drawable, false, "the table not saying must never read as permitted");
  }
});

test("the gate refuses exactly the six Level D correspondences", () => {
  const gated = gateAlignmentTable(table);
  assert.equal(gated.allowed.length + gated.allowed_with_label.length + gated.refused.length, table.alignments.length);
  assert.equal(gated.unknown_level.length, 0);

  assert.equal(gated.refused.length, 6);
  assert.deepEqual(gated.refused.map((row) => row.id).sort(),
    ["D-01", "D-02", "D-03", "D-04", "D-05", "D-06"]);
  for (const row of gated.refused) assert.equal(row.level, "D");
});

test("only half of the alignments may carry an inference", () => {
  const gated = gateAlignmentTable(table);
  assert.equal(gated.allowed.length, 10, "Level A and B only");
  assert.equal(gated.allowed_with_label.length, 4, "Level C, conjectural");
  assert.equal(table.alignments.length, 20);
});

test("the three mappings the grading corrected are all refused as figure links", () => {
  const corrected = table.alignments.filter((a) => a.corrected_in_v3);
  assert.equal(corrected.length, 3);
  for (const alignment of corrected) {
    assert.equal(alignment.level, "D");
    assert.equal(figureLinkDecision(alignment.level, defs).drawable, false,
      `${alignment.id} was corrected precisely because it cannot carry an inference`);
    assert.match(alignment.correction_ref, /^REF-0001 #[123]$/);
  }
});

test("the most drawable-looking correspondences are the refused ones", () => {
  // Not decoration. These are the links an ungated generator would reach for
  // first, and every one of them carries no argumentative weight.
  const refused = gateAlignmentTable(table).refused.map((row) => row.statement).join(" | ");
  for (const tempting of ["closed-loop systems", "plasma propulsion", "communication spectra", "orbital stability"]) {
    assert.match(refused, new RegExp(tempting));
  }
});

test("the author's stated limitations travel with the table", () => {
  assert.ok(limitationsPresent(table),
    "section 13.4 records that the levels are the author's judgement; a table shipped without it reads as measurement");
  const joined = table.author_stated_limitations.join(" ");
  assert.match(joined, /assigned by the author/);
  assert.match(joined, /may be disputed/);
});

test("extraction status is not overstated", () => {
  assert.equal(table.extraction.verification_status, "NEEDS_VERIFICATION");
  assert.equal(table.extraction.complete, false);
  assert.equal(table.extraction.method, "VISION_READ");
});

// ---------------------------------------------------------------------------
// The per-chapter tables (section x.8), which are authoritative where
// Table 13.1 is a selection.
// ---------------------------------------------------------------------------

const chapters = JSON.parse(await readFile(new URL("./millennium-v3-chapter-alignments.json", import.meta.url), "utf8"));
const allAlignments = chapters.chapters.flatMap((c) => c.alignments);

test("all seven chapters are extracted", () => {
  assert.equal(chapters.extraction.chapters_done, 7);
  assert.equal(chapters.extraction.complete, true);
  assert.deepEqual(chapters.chapters.map((c) => c.chapter), [4, 5, 6, 7, 8, 9, 10]);
  for (const c of chapters.chapters) assert.ok(c.mathematical_boundary, `chapter ${c.chapter} must state its boundary`);
});

test("the per-chapter tables hold more alignments than Table 13.1", () => {
  assert.equal(allAlignments.length, 29);
  assert.equal(table.alignments.length, 20);
  assert.ok(allAlignments.length > table.alignments.length,
    "Table 13.1 is a selection; treating its 20 as the total undercounts the document");
  assert.match(chapters.relationship_to_table_13_1.finding, /SELECTION/);
});

test("section 3.3 is satisfied: every alignment states an upgrade condition", () => {
  for (const a of allAlignments) {
    assert.ok(a.upgrade_condition && a.upgrade_condition.length > 0,
      `${a.id} has no upgrade condition; section 3.3 requires one of every alignment`);
  }
});

test("the chapter tables are INFERRED and never EXPLICIT", () => {
  assert.equal(chapters.support_status, "INFERRED");
});

test("only the Level A and B alignments are load-bearing", () => {
  for (const a of allAlignments) {
    const carries = a.level === "A" || a.level === "B";
    assert.equal(Boolean(a.load_bearing), carries,
      `${a.id} is level ${a.level}; load_bearing must agree with the section 3.3 rule`);
  }
  assert.equal(allAlignments.filter((a) => a.load_bearing).length, 15);
});

test("every Level D chapter alignment is refused as a figure link", () => {
  const levelD = allAlignments.filter((a) => a.level === "D");
  assert.equal(levelD.length, 7);
  for (const a of levelD) {
    assert.equal(figureLinkDecision(a.level, defs).drawable, false, a.id);
  }
});

test("the two kinds of null physical object stay distinguishable", () => {
  const nulls = allAlignments.filter((a) => a.physical_object === null);
  assert.equal(nulls.length, 3);
  const gap = nulls.filter((a) => a.null_reason === "NO_CORRESPONDENCE_AT_PRESENT");
  const internal = nulls.filter((a) => a.null_reason === "INTERNAL_TO_MATHEMATICS");
  assert.equal(gap.length, 1, "Hard Lefschetz / Hodge-Riemann: a recorded gap");
  assert.equal(gap[0].level, null, "a gap has no level either");
  assert.equal(internal.length, 2, "explicit formula and the BSD main formula: internal to mathematics");
  for (const a of internal) assert.equal(a.level, "A");
  for (const a of nulls) assert.ok(a.pipeline_rule, `${a.id} must say what a pipeline may do with its null`);
});

test("the three corrected mappings are Level D in their own chapters", () => {
  const corrected = allAlignments.filter((a) => a.corrected_in_v3);
  assert.deepEqual(corrected.map((a) => a.id), ["C4-04", "C6-04", "C7-04"]);
  for (const a of corrected) {
    assert.equal(a.level, "D");
    assert.match(a.correction_ref, /^REF-0001 #[123]$/);
  }
});

test("the fourth finding is recorded as an omission, not as one of the three corrections", () => {
  const added = allAlignments.filter((a) => a.newly_added_in_v3);
  assert.equal(added.length, 1);
  assert.equal(added[0].id, "C9-01");
  assert.equal(added[0].level, "A");
  assert.ok(!added[0].corrected_in_v3, "an omission found is not an error removed");
  const note = chapters.chapters.find((c) => c.chapter === 9).notes.map((n) => n.title).join(" | ");
  assert.match(note, /FOURTH item/);
});
