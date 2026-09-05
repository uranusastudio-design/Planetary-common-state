/**
 * Phase L §9: the adjoint-superscript rule, exercised generically.
 *
 * The rule is: if the source region contains a star but no reconstructed cell
 * carries one, the entries are partial and the figure says so. It must fire on
 * the geometry, never on which symbol is involved.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { reconstructMatrices, tokensFromLayoutText } from "./pcs-matrix-layout-reconstruction.js";
import { CONFIDENCE } from "./pcs-math-structure-schema.js";

const rebuild = (lines) => {
  const out = reconstructMatrices(tokensFromLayoutText(lines, { page: 1 }), {});
  return out.structures.find((s) => s.entries?.cells);
};

test("Case A — a star that lands inside a cell is recovered, entries stay HIGH", () => {
  const record = rebuild([
    "        (   0 B∗+   )",
    "   A =                 ",
    "        (   B+  0   )",
  ]);
  assert.ok(record, "fixture did not reconstruct");
  const cells = record.entries.cells.map((r) => r.map((c) => c.expression));
  assert.ok(cells.flat().some((v) => /[*∗]/.test(v)), "the star was not carried into a cell");
  assert.equal(record.confidence.entry, CONFIDENCE.HIGH);
  assert.equal(record.limitation, null);
});

test("Case B — a star present in the region but lost in reconstruction downgrades entries", () => {
  // The star is typeset on its own baseline, as happens when it sits on the
  // delimiter line rather than the cell's, so it never joins a cell.
  const record = rebuild([
    "                ∗      ",
    "        (   0 B+   )",
    "   A =                 ",
    "        (   B+  0  )",
  ]);
  assert.ok(record, "fixture did not reconstruct");
  const cells = record.entries.cells.map((r) => r.map((c) => c.expression)).flat();
  assert.ok(!cells.some((v) => /[*∗]/.test(v)), "fixture is invalid: a cell did capture the star");
  assert.equal(record.confidence.entry, CONFIDENCE.PARTIAL,
    "a star lost in reconstruction must downgrade the entry axis");
  assert.ok(record.limitation, "a partial entry must state its limitation");
  assert.match(record.limitation, /adjoint/i);
  // The other axes must be untouched.
  assert.equal(record.confidence.structure, CONFIDENCE.HIGH);
  assert.equal(record.confidence.dimension, CONFIDENCE.HIGH);
});

test("Case C — a source with no star is never downgraded", () => {
  const record = rebuild([
    "        (   0 B   )",
    "   A =                 ",
    "        (   C  0  )",
  ]);
  assert.ok(record, "fixture did not reconstruct");
  assert.equal(record.confidence.entry, CONFIDENCE.HIGH);
  assert.equal(record.limitation, null, "a matrix with no adjoint must not claim a missing one");
});

test("the rule is geometric and fires regardless of which symbol is involved", () => {
  // Same layout, different symbols: the outcome must be identical.
  const withStarLost = (symbol, cell) => rebuild([
    "                ∗      ",
    `        (   0 ${cell}   )`,
    `   ${symbol} =                 `,
    `        (   ${cell}  0  )`,
  ]);
  for (const [symbol, cell] of [["A", "B+"], ["M", "N+"], ["Z", "W+"]]) {
    const record = withStarLost(symbol, cell);
    assert.ok(record, `${symbol} did not reconstruct`);
    assert.equal(record.confidence.entry, CONFIDENCE.PARTIAL, `${symbol} was not downgraded`);
    assert.ok(record.limitation, `${symbol} has no limitation recorded`);
  }
});

test("a lost star is recorded as an unsupported claim, not silently dropped", () => {
  const record = rebuild([
    "                ∗      ",
    "        (   0 B+   )",
    "   A =                 ",
    "        (   B+  0  )",
  ]);
  const unsupported = (record.source_claims || []).filter((c) => c.support === "UNSUPPORTED");
  assert.equal(unsupported.length, 1, "the unresolved adjoint must be recorded as a claim");
  assert.match(unsupported[0].claim, /adjoint/i);
});
