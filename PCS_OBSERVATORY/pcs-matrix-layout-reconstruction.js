/**
 * pcs-matrix-layout-reconstruction.js — Tier 2: recover matrix cells from geometry.
 *
 * A displayed matrix is two-dimensional on the page, and linear text extraction
 * destroys that. Reading the extracted text of a typical block matrix shows why
 * no line-based regex can work:
 *
 *                                   0 Q*+             I 0
 *                          Q=               and γ =           .        (2.1)
 *                                  Q+ 0                0 −I
 *
 * The first row of Q sits on the line ABOVE its own anchor, the second row
 * BELOW it, and gamma's cells are interleaved on the very same baselines. The
 * only thing that separates them is horizontal position.
 *
 * So this works from positioned tokens ({text, x, y, width, page}) rather than
 * from text. Production supplies pdf.js text items; tests supply synthetic
 * layouts. It reconstructs nothing it cannot justify: every result passes
 * confidence gates, and a layout that fails them yields EXTRACTION_INCOMPLETE
 * with a trace, never a guess.
 */
import {
  ENTRY_KIND, DIMENSION_KIND, STRUCTURE_TYPE, SUPPORT_STATUS, CONTEXT_SCOPE, CONFIDENCE,
  provenance, dimension, entrySchema, structure, failureTrace, FAILURE_STAGE,
} from "./pcs-math-structure-schema.js";

/** Tokens whose baselines differ by less than this are on the same row. */
const BASELINE_TOLERANCE = 3;
/** A matrix must have at least this many rows to be distinguishable from prose. */
const MIN_ROWS = 2;
/** Cells further apart than this many multiples of median gap start a new column. */
const COLUMN_SPLIT_FACTOR = 1.6;

const norm = (value) => String(value ?? "").trim();

/**
 * Typesetting furniture that shares a baseline with a displayed matrix but is
 * not part of it: the equation label in the margin, and the punctuation that
 * ends the sentence the equation sits in. General to numbered mathematical
 * writing, not to any one document.
 */
const EQUATION_LABEL = /^\(\s*\d+(?:\.\d+)*\s*\)$/;
const TRAILING_PUNCTUATION = /^[.,;:]$/;
const CONNECTIVE = /^(?:and|,|where|with)$/i;

// A lone bracket is the matrix's delimiter, not one of its entries. It is the
// evidence that a matrix is here; counting it as a cell corrupts both the
// column count and the mathematical-content ratio.
const LONE_DELIMITER = /^[([{)\]}⎛⎡⌈⎞⎤⌉|‖]$/;

function isCellCandidate(token) {
  const text = norm(token.text);
  if (!text) return false;
  return !EQUATION_LABEL.test(text) && !TRAILING_PUNCTUATION.test(text)
    && !CONNECTIVE.test(text) && !LONE_DELIMITER.test(text);
}

/**
 * Reattaches superscripts and subscripts to their base token.
 *
 * Real PDF text extraction puts each script on its own baseline: the single
 * cell "Q*+" arrives as three tokens at three different y values (base, star
 * raised, plus lowered). Baseline grouping alone therefore shatters one matrix
 * cell across three rows, which is why reconstruction that works on a
 * fixed-width text grid finds nothing in an actual PDF.
 *
 * Generic to mathematical typesetting: a token is a script when it sits within
 * roughly half a line of a baseline and is horizontally contiguous with the
 * token it follows. Merging is by x-adjacency, with the threshold derived from
 * the median character width of the cluster rather than any fixed point size,
 * so it holds across font sizes.
 */
export function mergeScriptTokens(tokens, lineSpacing) {
  if (!tokens.length) return tokens;
  const spacing = lineSpacing || medianLineSpacing(tokens);
  const tolerance = Math.max(spacing * 0.6, 1);

  // Cluster generously so a base and its scripts land together.
  const clusters = [];
  for (const token of [...tokens].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const cluster = clusters.find((c) => Math.abs(c.y - token.y) <= tolerance);
    if (cluster) { cluster.items.push(token); cluster.y = (c => c)((cluster.y * (cluster.items.length - 1) + token.y) / cluster.items.length); }
    else clusters.push({ y: token.y, items: [token] });
  }

  const merged = [];
  for (const cluster of clusters) {
    const items = cluster.items.sort((a, b) => a.x - b.x);
    const charWidths = items.map((t) => (t.width || 0) / Math.max(String(t.text).length, 1)).filter((w) => w > 0).sort((a, b) => a - b);
    const medianChar = charWidths.length ? charWidths[Math.floor(charWidths.length / 2)] : 1;
    const joinGap = medianChar * 0.5;
    const isProse = (value) => /[a-z]{2,}/.test(String(value));
    let current = null;
    for (const token of items) {
      // A word and the symbol after it are separate cells, however close they
      // sit; merging them destroyed the following matrix's anchor.
      const joinable = current && !isProse(current.text) && !isProse(token.text);
      if (joinable && token.x - (current.x + (current.width || 0)) < joinGap) {
        current.text += String(token.text);
        current.width = Math.max(current.x + (current.width || 0), token.x + (token.width || 0)) - current.x;
      } else {
        if (current) merged.push(current);
        current = { ...token, text: String(token.text), y: cluster.y };
      }
    }
    if (current) merged.push(current);
  }
  return merged;
}

/** Median gap between distinct baselines -- the document's line spacing. */
export function medianLineSpacing(tokens) {
  const ys = [...new Set(tokens.map((t) => Math.round(t.y * 10) / 10))].sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < ys.length; i += 1) { const g = ys[i] - ys[i - 1]; if (g > 0.5) gaps.push(g); }
  if (!gaps.length) return 10;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}

/** Groups tokens into baseline rows, top to bottom. */
export function groupBaselines(tokens, tolerance = BASELINE_TOLERANCE) {
  const rows = [];
  for (const token of [...tokens].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.find((candidate) => Math.abs(candidate.y - token.y) <= tolerance);
    if (row) { row.tokens.push(token); row.y = (row.y * (row.tokens.length - 1) + token.y) / row.tokens.length; }
    else rows.push({ y: token.y, tokens: [token] });
  }
  rows.forEach((row) => row.tokens.sort((a, b) => a.x - b.x));
  return rows;
}

/**
 * An anchor is "<symbol> =" introducing a displayed matrix. Several may share a
 * baseline; each owns the horizontal band from its own "=" up to the next
 * anchor, which is what keeps side-by-side matrices separate.
 */
export function findAnchors(rows) {
  const anchors = [];
  rows.forEach((row, rowIndex) => {
    row.tokens.forEach((token, index) => {
      const text = norm(token.text);
      // "Q=" as one token, or "Q" followed by "=".
      const inline = text.match(/^([A-Za-zΑ-Ωα-ω][\w^*+−]{0,6})\s*=$/);
      const next = row.tokens[index + 1];
      const split = !inline && /^[A-Za-zΑ-Ωα-ω][\w^*+−]{0,6}$/.test(text) && next && norm(next.text) === "=";
      if (!inline && !split) return;
      anchors.push({
        symbol: inline ? inline[1] : text,
        // Where this anchor's own symbol begins. A matrix to its left must end
        // here, otherwise the neighbour's symbol is read as one of its cells.
        symbolX: token.x,
        rowIndex, y: row.y,
        // Cells begin to the right of the equals sign.
        xStart: (split ? next.x + (next.width || 0) : token.x + (token.width || 0)),
        page: token.page ?? null,
      });
    });
  });
  return anchors;
}

/** One token per cell -- the usual case, since each cell is typeset separately. */
function columnsPerToken(tokens) {
  return tokens.map((token) => ({ text: norm(token.text), x: token.x }));
}

/**
 * Groups tokens into columns by horizontal gap, for cells that are themselves
 * several tokens (e.g. a product like "Q*+ Q+").
 */
function columnsByGap(tokens) {
  if (!tokens.length) return [];
  const gaps = [];
  for (let index = 1; index < tokens.length; index += 1) {
    gaps.push(tokens[index].x - (tokens[index - 1].x + (tokens[index - 1].width || 0)));
  }
  const positive = gaps.filter((gap) => gap > 0).sort((a, b) => a - b);
  const median = positive.length ? positive[Math.floor(positive.length / 2)] : 0;
  const threshold = Math.max(median * COLUMN_SPLIT_FACTOR, 2);
  const columns = [[tokens[0]]];
  for (let index = 1; index < tokens.length; index += 1) {
    const gap = tokens[index].x - (tokens[index - 1].x + (tokens[index - 1].width || 0));
    if (gap >= threshold) columns.push([tokens[index]]);
    else columns[columns.length - 1].push(tokens[index]);
  }
  return columns.map((group) => ({
    text: group.map((token) => norm(token.text)).join(" ").trim(),
    x: group[0].x,
  }));
}

/**
 * Builds a consistent grid, or null.
 *
 * Two models are tried, strictest first: one token per cell, then gap-grouped
 * cells. A grid is only accepted when every row yields the same width -- that
 * agreement across independent rows is the evidence that the layout really was
 * a matrix, rather than prose that happened to sit near an equals sign.
 */
/**
 * A displayed matrix cell is a short mathematical token. Running the gates over
 * a whole document showed why this test is needed: ordinary prose lines that
 * happen to sit above and below an equals sign can split into equal token
 * counts and pass a purely geometric check, producing invented matrices such as
 * "2 x 5" from a sentence. Requiring every cell to look like mathematics rather
 * than a word removes that whole class of false positive.
 */
const PROSE_WORD = /[a-z]{3,}/;
function isMathCell(text) {
  const value = norm(text);
  if (!value || value.length > 8) return false;
  if (PROSE_WORD.test(value)) return false;
  // A cell is a self-contained expression: it does not trail a comma into the
  // next word, and its brackets balance. Fragments like "a)" or "ηa," are prose
  // sliced at a space, not matrix entries.
  if (/[,;]$/.test(value)) return false;
  const open = (value.match(/[([{]/g) || []).length;
  const close = (value.match(/[)\]}]/g) || []).length;
  if (open !== close) return false;
  return /^[0-9A-Za-zΑ-Ωα-ω+−^*_∗/(){}.'-]+$/.test(value);
}

function buildGrid(band) {
  for (const model of [columnsPerToken, columnsByGap]) {
    const grid = band.map(model);
    const widths = [...new Set(grid.map((row) => row.length))];
    if (widths.length !== 1 || widths[0] < 2) continue;
    if (!grid.every((row) => row.every((cell) => isMathCell(cell.text)))) continue;
    return { grid, model: model.name };
  }
  return null;
}

/**
 * Structural evidence that a displayed matrix exists at all.
 *
 * This is the gate that separates "a symbol sits above some math-looking
 * tokens" from "the source typeset a matrix here". Without it, any equation
 * with a couple of stacked lines became a BLOCK_MATRIX candidate, and a failed
 * reconstruction of a thing that was never a matrix was then reported as
 * EXTRACTION_FAILED -- asserting the source contains a matrix we could not
 * read, when the source contains no matrix at all.
 *
 * The evidence is the delimiter pair a matrix is always typeset inside:
 * matching brackets that flank the cell block on the anchor's baseline band.
 * Generic to mathematical typesetting; it keys on geometry, never on which
 * symbol or which document.
 */
const OPEN_DELIMITER = /^[([{⎛⎡⌈|‖]$/;
const CLOSE_DELIMITER = /^[)\]}⎞⎤⌉|‖]$/;

export function matrixDelimiterEvidence(rows, anchor, xEnd) {
  const limit = xEnd === null ? Infinity : xEnd;
  // The pair must sit on ONE baseline with cells between them. Taking the
  // leftmost open and rightmost close across the whole band let a bracket from
  // one line pair with a bracket from another, which is how a plain scalar
  // equation such as "P = Q1^2 - Q2^2" acquired fake matrix evidence.
  for (let index = 0; index < rows.length; index += 1) {
    if (Math.abs(index - anchor.rowIndex) > 2) continue;
    const inBand = rows[index].tokens.filter((token) => token.x >= anchor.xStart - 24 && token.x <= limit);
    const open = inBand.find((token) => OPEN_DELIMITER.test(norm(token.text)));
    if (!open) continue;
    const close = inBand.filter((token) => CLOSE_DELIMITER.test(norm(token.text)) && token.x > open.x).pop();
    if (!close) continue;
    const between = inBand.filter((token) => token.x > open.x && token.x < close.x && isCellCandidate(token));
    if (between.length < 2) continue;
    return {
      hasEvidence: true, kind: "DELIMITER_PAIR",
      detail: `Matrix delimiters enclose ${between.length} entries on one baseline (x=${open.x.toFixed(0)}..${close.x.toFixed(0)}).`,
    };
  }
  return {
    hasEvidence: false, kind: null,
    detail: "No delimiter pair enclosing entries on a single baseline was found, so the source does not evidence a matrix here.",
  };
}

/** Classifies a reconstructed cell. Never numeric-only. */
export function classifyCell(text) {
  const value = norm(text);
  if (!value) return { kind: ENTRY_KIND.UNSPECIFIED, expression: "" };
  if (/^0$/.test(value)) return { kind: ENTRY_KIND.ZERO, expression: "0" };
  if (/^[−-]?I$/.test(value)) return { kind: ENTRY_KIND.IDENTITY, expression: value };
  if (/^[−-]?\d+(?:\.\d+)?$/.test(value)) return { kind: ENTRY_KIND.NUMERIC, expression: value };
  if (/[*∗]/.test(value)) return { kind: ENTRY_KIND.ADJOINT_OPERATOR, expression: value };
  if (/^[A-Za-zΑ-Ωα-ω][\w^+−]*$/.test(value)) return { kind: ENTRY_KIND.OPERATOR, expression: value };
  return { kind: ENTRY_KIND.EXPRESSION, expression: value };
}

/**
 * Reconstructs one matrix for one anchor.
 *
 * Confidence gates, all of which must hold before a result is called EXPLICIT:
 *   - the anchor is unambiguous
 *   - at least MIN_ROWS baselines carry cells in the anchor's band
 *   - every row splits into the same number of columns
 *   - the grid is not degenerate (1x1)
 * Failing any of these yields EXTRACTION_INCOMPLETE plus a trace, never a guess.
 */
export function reconstructMatrixAt(rows, anchor, xEnd, options = {}) {
  const { sourceDocument = null, section = null, equation = null, contextScope = CONTEXT_SCOPE.SECTION_ASSUMPTION } = options;
  const trace = (reason, detail) => failureTrace({
    entity: anchor.symbol, stage: FAILURE_STAGE.MATRIX_LAYOUT_RECONSTRUCTION,
    reason, page: anchor.page, equation, detail,
  });
  const prov = (support, expression) => provenance({
    sourceDocument, page: anchor.page, section, equation,
    normalizedExpression: expression, extractionMethod: "LAYOUT_RECONSTRUCTION",
    confidence: support === SUPPORT_STATUS.EXPLICIT ? 0.85 : 0.4,
    supportStatus: support, contextScope,
  });

  // Evidence first: a candidate must be shown to be a matrix by the source
  // before any reconstruction is attempted. Order matters -- deciding
  // "is this a matrix?" from whether reconstruction succeeded is what
  // manufactured matrices out of ordinary stacked equations.
  //
  // Two kinds of evidence are admissible, and they license different claims:
  //
  //   delimiters  the source bracketed a cell block here. Strong enough to say
  //               "a matrix exists and we failed to read it".
  //   coherent grid  several independent baselines agreeing on column count
  //               and containing only mathematical tokens. Strong enough to
  //               present the cells we read, since the agreement is the proof.
  //
  // Neither present means no matrix is evidenced, and nothing is emitted --
  // not a figure, and not a failure. Reporting EXTRACTION_FAILED there would
  // assert the source holds a matrix we could not read, when it holds none.
  const evidence = matrixDelimiterEvidence(rows, anchor, xEnd);

  // Displayed matrix rows sit on the baselines immediately around the anchor.
  const band = rows
    .map((row, index) => ({ row, index }))
    .filter(({ index }) => Math.abs(index - anchor.rowIndex) <= 1)
    .map(({ row }) => row.tokens.filter((token) => token.x >= anchor.xStart && (xEnd === null || token.x < xEnd) && isCellCandidate(token)))
    .filter((tokens) => tokens.length > 0);

  if (band.length < MIN_ROWS) {
    return { ok: false, silent: true, structure: null, _unused: structure({
      structureType: STRUCTURE_TYPE.BLOCK_MATRIX, entitySymbol: anchor.symbol,
      dimension: dimension({ kind: DIMENSION_KIND.EXTRACTION_INCOMPLETE, failureReason: "ROW_CLUSTER_AMBIGUOUS" }),
      entries: entrySchema({ kind: ENTRY_KIND.EXTRACTION_FAILED, failureReason: "ROW_CLUSTER_AMBIGUOUS" }),
      prov: prov(SUPPORT_STATUS.INFERRED, `${anchor.symbol} = (matrix)`),
      failureTrace: trace("ROW_CLUSTER_AMBIGUOUS", `Only ${band.length} baseline(s) carried cells in this anchor's band; at least ${MIN_ROWS} are required.`),
    }) };
  }

  // Only regions that genuinely look like a matrix may be reported as a failed
  // matrix extraction. Ordinary prose sitting near an equals sign is not a
  // broken matrix -- it was never one, and reporting it as EXTRACTION_FAILED
  // manufactured dozens of phantom entities.
  const bandTokens = band.flat();
  const mathRatio = bandTokens.length
    ? bandTokens.filter((token) => isMathCell(token.text)).length / bandTokens.length : 0;
  const looksLikeMatrix = mathRatio >= 0.8 && bandTokens.length >= 4;

  const built = buildGrid(band);
  if (!built) {
    // A failure may only be reported when delimiters evidence a real matrix.
    if (!evidence.hasEvidence || !looksLikeMatrix) return { ok: false, silent: true, structure: null, evidence };
    const widths = [...new Set(band.map((tokens) => columnsPerToken(tokens).length))];
    return { ok: false, structure: structure({
      structureType: STRUCTURE_TYPE.BLOCK_MATRIX, entitySymbol: anchor.symbol,
      dimension: dimension({ kind: DIMENSION_KIND.EXTRACTION_INCOMPLETE, failureReason: "COLUMN_COUNT_INCONSISTENT" }),
      entries: entrySchema({ kind: ENTRY_KIND.EXTRACTION_FAILED, failureReason: "COLUMN_COUNT_INCONSISTENT" }),
      prov: prov(SUPPORT_STATUS.INFERRED, `${anchor.symbol} = (matrix)`),
      failureTrace: trace("COLUMN_COUNT_INCONSISTENT", `${evidence.detail} Rows split into ${widths.join("/")} columns under both the per-token and gap-grouped models; a matrix requires a consistent width of at least 2.`),
    }), evidence };
  }

  const cells = built.grid.map((row) => row.map((cell) => classifyCell(cell.text)));
  const flat = cells.flat();

  // Identity of the exact token region the cells came from, so a figure traces
  // back past the page number to the glyphs themselves.
  const xs = bandTokens.map((t) => t.x), ys = bandTokens.map((t) => t.y);
  const tokenRegion = {
    page: anchor.page,
    x_min: Math.min(...xs), x_max: Math.max(...bandTokens.map((t) => t.x + (t.width || 0))),
    y_min: Math.min(...ys), y_max: Math.max(...ys),
    token_count: bandTokens.length, anchor_x: anchor.xStart,
  };

  // An adjoint star is typeset on the delimiter baseline rather than the cell's,
  // so it can merge with the bracket instead of its operator. Where the region
  // holds a star that no cell carries, entries are reported as partial -- the
  // alternative is asserting a reconstruction known to be incomplete.
  // The star is searched over the matrix REGION, not just the rows that
  // yielded cells: a superscript is typeset above its base, so it routinely
  // sits a row outside the cell band -- which is exactly how it goes missing.
  // Bounded by the cell block's own horizontal extent, not by the anchor's
  // leftward tolerance. That tolerance exists for delimiters, and using it here
  // let a matrix printed alongside another one see its neighbour's star.
  const cellXLo = Math.min(...bandTokens.map((t) => t.x));
  const cellXHi = Math.max(...bandTokens.map((t) => t.x + (t.width || 0)));
  const regionTokens = rows
    .filter((_, index) => Math.abs(index - anchor.rowIndex) <= 2)
    .flatMap((row) => row.tokens.filter((token) => token.x >= cellXLo && token.x <= cellXHi));
  const adjointLost = regionTokens.some((t) => /[*∗]/.test(String(t.text)))
    && !flat.some((cell) => /[*∗]/.test(cell.expression));
  const diagonalOffZero = cells.length === cells[0].length
    && cells.every((row, r) => row.every((cell, c) => (r === c ? true : cell.kind === ENTRY_KIND.ZERO)));

  return { ok: true, structure: structure({
    structureType: diagonalOffZero ? STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX : STRUCTURE_TYPE.BLOCK_MATRIX,
    entitySymbol: anchor.symbol,
    dimension: dimension({ kind: DIMENSION_KIND.NUMERIC, rows: cells.length, columns: cells[0].length }),
    entries: entrySchema({
      kind: flat.some((cell) => cell.kind === ENTRY_KIND.ADJOINT_OPERATOR) ? ENTRY_KIND.ADJOINT_OPERATOR
        : flat.some((cell) => cell.kind === ENTRY_KIND.OPERATOR) ? ENTRY_KIND.OPERATOR : ENTRY_KIND.EXPRESSION,
      cells,
    }),
    prov: prov(SUPPORT_STATUS.EXPLICIT, `${anchor.symbol} = [${cells.map((row) => row.map((cell) => cell.expression).join(" ")).join(" ; ")}]`),
    confidence: {
      structure: CONFIDENCE.HIGH, dimension: CONFIDENCE.HIGH,
      entry: adjointLost ? CONFIDENCE.PARTIAL : CONFIDENCE.HIGH,
      relation: CONFIDENCE.HIGH, provenance: CONFIDENCE.HIGH,
    },
    limitation: adjointLost
      ? "An adjoint superscript is present in the source region but was not recovered into any cell; entries are partial, not exact."
      : null,
    tokenRegion,
    sourceClaims: [
      { claim: `${anchor.symbol} = [${cells.map((r) => r.map((c) => c.expression).join(" ")).join(" ; ")}]`,
        support: SUPPORT_STATUS.EXPLICIT, page: anchor.page, section, equation,
        source_text: `layout region x=${tokenRegion.x_min.toFixed(0)}..${tokenRegion.x_max.toFixed(0)} y=${tokenRegion.y_min.toFixed(0)}..${tokenRegion.y_max.toFixed(0)}` },
      ...(adjointLost ? [{ claim: `${anchor.symbol} adjoint superscript`, support: SUPPORT_STATUS.UNSUPPORTED,
        page: anchor.page, section, equation, source_text: "star present in region, not resolved into a cell" }] : []),
    ],
    evidenceKind: evidence.hasEvidence ? evidence.kind : "COHERENT_GRID",
  }), evidence };
}

/**
 * Reconstructs every displayed matrix on a page.
 * Anchors sharing a baseline partition the horizontal space between them, so
 * two matrices printed side by side never borrow each other's cells.
 */
export function reconstructMatrices(tokens, options = {}) {
  // Pages are reconstructed independently: y coordinates restart on every page,
  // so mixing them merges unrelated baselines, and line spacing is only
  // meaningful within a single page.
  const byPage = new Map();
  for (const token of tokens) {
    const key = token.page ?? 0;
    if (!byPage.has(key)) byPage.set(key, []);
    byPage.get(key).push(token);
  }
  const results = [];
  for (const pageTokens of byPage.values()) results.push(...reconstructPage(pageTokens, options));
  const reported = results.filter((result) => result.structure);
  return {
    structures: reported.map((result) => result.structure),
    reconstructed: results.filter((result) => result.ok).length,
    failed: reported.filter((result) => !result.ok).length,
    discarded: results.filter((result) => result.silent).length,
  };
}

function reconstructPage(tokens, options) {
  const spacing = medianLineSpacing(tokens);
  // Scripts must be reattached before rows are formed, or one cell becomes three.
  const rows = groupBaselines(mergeScriptTokens(tokens, spacing), Math.max(spacing * 0.4, BASELINE_TOLERANCE));
  const anchors = findAnchors(rows);
  const results = [];
  anchors.forEach((anchor, index) => {
    const sameBand = anchors
      .filter((other, otherIndex) => otherIndex !== index && Math.abs(other.rowIndex - anchor.rowIndex) <= 1 && other.xStart > anchor.xStart)
      .sort((a, b) => a.xStart - b.xStart);
    // Stop this matrix where the next anchor's symbol begins.
    const xEnd = sameBand.length ? sameBand[0].symbolX : null;
    results.push(reconstructMatrixAt(rows, anchor, xEnd, options));
  });
  return results;
}

/**
 * Adapter for text extracted with fixed-width layout preservation, where a
 * character column stands in for an x coordinate. Lets the same reconstruction
 * run without a live pdf.js instance.
 */
export function tokensFromLayoutText(lines, { page = null, charWidth = 1, lineHeight = 10 } = {}) {
  const tokens = [];
  lines.forEach((line, lineIndex) => {
    const pattern = /\S+/g;
    let match;
    while ((match = pattern.exec(line))) {
      tokens.push({
        text: match[0], x: match.index * charWidth, y: lineIndex * lineHeight,
        width: match[0].length * charWidth, page,
      });
    }
  });
  return tokens;
}
