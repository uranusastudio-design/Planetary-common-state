/**
 * pcs-math-relation-extraction.js — Tier 1 structure extraction from paper text.
 *
 * The previous equation detector required an "=" and matched a single flat
 * regex, so every membership statement in every paper was invisible: "a in
 * Mat_n(A)" and "a_ij in A" could never become candidates at all. Those two
 * lines carry the entire dimension and entry domain of the matrix that the UI
 * was rendering as UNKNOWN.
 *
 * So relations are parsed by predicate, each with its own small rule, and each
 * carrying provenance and the scope it holds in. Nothing here infers: a claim
 * is emitted only when the source text states it.
 *
 * No rule may key on a document's title, author or identifier. The rules below
 * describe mathematical prose in general; this file has no knowledge of which
 * paper it is reading.
 */
import {
  DIMENSION_KIND, ENTRY_KIND, SUPPORT_STATUS, CONTEXT_SCOPE, PREDICATE, STRUCTURE_TYPE, CONFIDENCE,
  provenance, dimension, dimensionFromPair, entrySchema, relation, structure, entity,
} from "./pcs-math-structure-schema.js";

// ── normalisation ────────────────────────────────────────────────────────────
// PDF text extraction reliably mangles mathematical notation in a handful of
// general ways. These repairs describe the extractor's behaviour, not any
// particular document.
const SUPERSCRIPT = { "2": "²", "3": "³" };

export function normalizeMath(raw) {
  let value = String(raw || "");
  value = value.replace(/\s+/g, " ").trim();
  // "Mat n (A)" / "Matn (A)" -> "Mat_n(A)". Subscripted operator families lose
  // their subscript formatting and gain a stray space in extraction.
  value = value.replace(/\bMat\s*([A-Za-z0-9]+)\s*\(\s*([^)]+?)\s*\)/g, (_, sub, dom) => `Mat_${sub}(${dom})`);
  // "γ 2 = I" -> "γ² = I": an exponent that lost its formatting becomes a lone
  // digit after its base. The base must be a STANDALONE single symbol -- that
  // word-boundary guard is what keeps "Section 2" or "Figure 3" from being
  // rewritten, since their trailing letter is inside a word.
  value = value.replace(/(^|[\s(=])([A-Za-zΑ-Ωα-ω⟨⟩)\]])\s+([23])\b/g,
    (match, lead, sym, dig) => `${lead}${sym}${SUPERSCRIPT[dig] || dig}`);
  // "aij" / "a ij" -> "a_ij": a single letter followed by exactly two index
  // letters is a doubly-indexed entry.
  value = value.replace(/\b([a-z])\s*([ijkl])([ijkl])\b/g, "$1_$2$3");
  // "Q∗+" -> "Q₊*": adjoint star lands before the subscript in extraction.
  value = value.replace(/([A-Za-z])\s*∗\s*([+−-])/g, "$1$2*");
  value = value.replace(/\s*∗/g, "*");
  // Extraction leaves padding inside delimiters: "{aij }" -> "{a_ij}".
  value = value.replace(/\{\s*([^}]*?)\s*\}/g, "{$1}");
  return value.trim();
}

// ── document scope ───────────────────────────────────────────────────────────
const SCOPE_MARKERS = [
  [/^\s*Theorem\s+([\w.]+)/i, CONTEXT_SCOPE.THEOREM_HYPOTHESIS],
  [/^\s*Proposition\s+([\w.]+)/i, CONTEXT_SCOPE.PROPOSITION_HYPOTHESIS],
  [/^\s*Lemma\s+([\w.]+)/i, CONTEXT_SCOPE.PROPOSITION_HYPOTHESIS],
  [/^\s*Corollary\s+([\w.]+)/i, CONTEXT_SCOPE.DERIVED_RESULT],
  [/^\s*Definition\s+([\w.]+)/i, CONTEXT_SCOPE.GLOBAL_DEFINITION],
  [/^\s*Proof\b/i, CONTEXT_SCOPE.PROOF_LOCAL],
];
const SECTION_HEADING = /^\s*(\d{1,2})\.\s+(\S.*)$/;

/**
 * Walks the document once, tracking which section and which theorem/proof block
 * each line sits in. This is what keeps "Theorem 1. For a in Mat_n(A), assume
 * a^2 = I" from being promoted into a global property of a.
 */
export function decomposeDocument(lines, pageOfLine = null) {
  const records = [];
  let section = null, scope = CONTEXT_SCOPE.GLOBAL_DEFINITION, contextRef = null;

  lines.forEach((text, index) => {
    const heading = text.match(SECTION_HEADING);
    if (heading && heading[2].length < 60) {
      section = `${heading[1]}. ${heading[2].trim()}`;
      scope = CONTEXT_SCOPE.SECTION_ASSUMPTION; contextRef = null;
    }
    for (const [pattern, markerScope] of SCOPE_MARKERS) {
      const match = text.match(pattern);
      if (match) { scope = markerScope; contextRef = match[0].trim().replace(/[.:]$/, ""); break; }
    }
    // A blank line ends a theorem/proof block; statements after it are no
    // longer under that hypothesis.
    if (!text.trim() && scope !== CONTEXT_SCOPE.SECTION_ASSUMPTION) {
      scope = section ? CONTEXT_SCOPE.SECTION_ASSUMPTION : CONTEXT_SCOPE.GLOBAL_DEFINITION;
      contextRef = null;
    }
    records.push({
      line: index + 1, text, section, scope, context_ref: contextRef,
      // Page resolved from the line index, so every claim can name a page and
      // not only a section.
      page: pageOfLine ? pageOfLine(index) : null,
    });
  });
  return records;
}

// ── typed relation rules ─────────────────────────────────────────────────────
// One small rule per predicate. Deliberately not one large regex: a combined
// pattern is what made membership statements unreachable in the first place.
const RULES = [
  {
    predicate: PREDICATE.DIRECT_SUM,
    // "H = H+ ⊕ H−"
    pattern: /([A-Za-zΑ-Ωα-ω^̂̃]+)\s*=\s*([A-Za-zΑ-Ωα-ω][+−^*\w]*)\s*⊕\s*([A-Za-zΑ-Ωα-ω][+−^*\w]*)/,
    build: (m) => ({ subject: m[1], object: `${m[2]} ⊕ ${m[3]}`, operands: [m[2], m[3]] }),
  },
  {
    predicate: PREDICATE.MEMBER_OF,
    // "a ∈ Mat_n(A)" / "a_ij ∈ A" -- impossible under the old "=" requirement.
    pattern: /([A-Za-zΑ-Ωα-ω][\w_+−^*]*)\s*∈\s*([A-Za-zΑ-Ωα-ω][\w_]*(?:\s*\([^)]*\))?)/,
    build: (m) => ({ subject: m[1], object: m[2] }),
  },
  {
    predicate: PREDICATE.SUBSET_OF,
    pattern: /([A-Za-zΑ-Ωα-ω][\w_]*)\s*[⊂⊆]\s*([A-Za-zΑ-Ωα-ω][\w_]*(?:\s*\([^)]*\))?)/,
    build: (m) => ({ subject: m[1], object: m[2] }),
  },
  {
    predicate: PREDICATE.MAPS_TO,
    pattern: /([A-Za-zΑ-Ωα-ω][\w_^]*)\s*(?:→|↦)\s*([^\s,.]+)/,
    build: (m) => ({ subject: m[1], object: m[2] }),
  },
  {
    predicate: PREDICATE.ANTICOMMUTATOR,
    // "Qγ + γQ = 0" -- an anticommutator written out longhand.
    pattern: /([A-Za-zΑ-Ωα-ω])\s*([A-Za-zΑ-Ωα-ω])\s*\+\s*\2\s*\1\s*=\s*0/,
    build: (m) => ({ subject: m[1], object: m[2], operands: [m[1], m[2]] }),
  },
  {
    predicate: PREDICATE.COMMUTATOR,
    // "da = [Q, a]" or "[η, x] = 0"
    pattern: /\[\s*([A-Za-zΑ-Ωα-ω][\w_()λ]*)\s*,\s*([A-Za-zΑ-Ωα-ω][\w_()λ]*)\s*\]/,
    build: (m) => ({ subject: m[1], object: m[2], operands: [m[1], m[2]] }),
  },
  {
    predicate: PREDICATE.TENSOR_PRODUCT,
    pattern: /([A-Za-zΑ-Ωα-ω][\w_()]*)\s*⊗\s*([A-Za-zΑ-Ωα-ω][\w_()]*)/,
    build: (m) => ({ subject: m[1], object: m[2], operands: [m[1], m[2]] }),
  },
  {
    predicate: PREDICATE.EQUALS,
    // The generic equality rule sees a whole sentence, so its operands are
    // trimmed to the mathematics: the last token before "=", and the leading
    // expression after it, stopping at the first prose word.
    trim: true,
    // Last: only reached when no richer predicate matched, so "H = H+ ⊕ H−"
    // is a DIRECT_SUM rather than a plain equality.
    pattern: /([A-Za-zΑ-Ωα-ω][\w_²³^*+−(),λ ]{0,40}?)\s*=\s*([^=,;]{1,80}?)(?=\s*[.,;]|\s*$)/,
    build: (m) => ({ subject: m[1], object: m[2] }),
  },
];

/**
 * Narrows a prose-embedded operand to its mathematical part.
 * "We therefore have H" -> "H";  "Q² as an operator identity" -> "Q²".
 */
const PROSE_TOKEN = /^(?:[a-z]{2,}|and|the|for|with|where|then|that|assume|denote)$/i;
function trimMathOperand(value, { fromEnd = false } = {}) {
  const tokens = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return "";
  if (fromEnd) return tokens[tokens.length - 1];
  const kept = [];
  for (const token of tokens) {
    if (PROSE_TOKEN.test(token) && !/[=+\-−^*_²³()]/.test(token)) break;
    kept.push(token);
  }
  return (kept.length ? kept : [tokens[0]]).join(" ");
}

export function extractRelations(records, { sourceDocument = null } = {}) {
  const relations = [];
  const seen = new Set();
  for (const record of records) {
    const normalized = normalizeMath(record.text);
    if (!normalized) continue;
    for (const rule of RULES) {
      const match = normalized.match(rule.pattern);
      if (!match) continue;
      const parts = rule.build(match);
      let subject = normalizeMath(parts.subject), object = normalizeMath(parts.object);
      if (rule.trim) {
        subject = trimMathOperand(subject, { fromEnd: true });
        object = trimMathOperand(object);
      }
      if (!subject || !object) continue;
      const key = `${rule.predicate}|${subject}|${object}`;
      if (seen.has(key)) continue;
      seen.add(key);
      relations.push(relation({
        subject, predicate: rule.predicate, object,
        operands: parts.operands?.map(normalizeMath),
        prov: provenance({
          sourceDocument, page: record.page ?? null, section: record.section,
          sourceText: record.text.trim(), normalizedExpression: normalizeMath(match[0]),
          extractionMethod: "TYPED_RELATION_RULE", confidence: 0.9,
          supportStatus: SUPPORT_STATUS.EXPLICIT,
          contextScope: record.scope, contextRef: record.context_ref,
        }),
      }));
      // A single line often states more than one relation -- "For a in
      // Mat_n(A), assume a^2 = I" carries both a membership and a hypothesis.
      // Stopping at the first match dropped the second silently.
    }
  }
  return relations;
}

// ── matrix-space structure ───────────────────────────────────────────────────
// "Mat_n(A), the set of n × n matrices with matrix elements in A" states the
// dimension and the entry domain outright. This is the sentence whose contents
// the UI was reporting as UNKNOWN.
const MATRIX_SPACE_DEFINITION =
  /Mat_([A-Za-z0-9]+)\s*\(\s*([A-Za-zΑ-Ωα-ω][\w]*)\s*\)[^.]{0,60}?set of\s+([A-Za-z0-9]+)\s*×\s*([A-Za-z0-9]+)\s+matri[cx][^.]{0,60}?elements? in\s+([A-Za-zΑ-Ωα-ω][\w]*)/i;
// "a = {a_ij}" -- the entry schema.
const ENTRY_SCHEMA_PATTERN = /([A-Za-z])\s*=\s*\{\s*([A-Za-z]_[a-z]{2})\s*\}/;
// "(ab)_ij = Σ ... a_ik b_kj"
const MATRIX_PRODUCT = /\(\s*([a-z])\s*([a-z])\s*\)\s*_?([a-z]{2})\s*=\s*(?:Σ|sum)?[^.]{0,60}?([a-z]_[a-z]{2})\s*([a-z]_[a-z]{2})/i;

export function extractMatrixStructures(records, relations, { sourceDocument = null } = {}) {
  const structures = [];
  const spaces = new Map();   // Mat_n(A) -> { rows, columns, domain, provenance }

  for (const record of records) {
    const normalized = normalizeMath(record.text);
    const prov = (extra = {}) => provenance({
      sourceDocument, page: record.page ?? null, section: record.section,
      sourceText: record.text.trim(), extractionMethod: "MATRIX_SPACE_RULE",
      confidence: 0.95, supportStatus: SUPPORT_STATUS.EXPLICIT,
      contextScope: record.scope, contextRef: record.context_ref, ...extra,
    });

    const space = normalized.match(MATRIX_SPACE_DEFINITION);
    if (space) {
      const [, sub, arg, rows, columns, domain] = space;
      const name = `Mat_${sub}(${arg})`;
      spaces.set(name, { rows, columns, domain, record });
      structures.push(structure({
        structureType: STRUCTURE_TYPE.MATRIX_SPACE, entitySymbol: name,
        dimension: dimensionFromPair(rows, columns),
        entries: entrySchema({ kind: ENTRY_KIND.ALGEBRA_ELEMENT, domain }),
        prov: prov({ normalizedExpression: `${name}: ${rows} × ${columns}, entries in ${domain}` }),
        confidence: { structure: CONFIDENCE.HIGH, dimension: CONFIDENCE.HIGH, entry: CONFIDENCE.HIGH, relation: CONFIDENCE.HIGH, provenance: CONFIDENCE.HIGH },
        sourceClaims: [
          { claim: `${name} is the set of ${rows} × ${columns} matrices`, support: SUPPORT_STATUS.EXPLICIT,
            page: record.page ?? null, section: record.section, source_text: record.text.trim() },
          { claim: `entries of ${name} lie in ${domain}`, support: SUPPORT_STATUS.EXPLICIT,
            page: record.page ?? null, section: record.section, source_text: record.text.trim() },
        ],
      }));
    }

    const product = normalized.match(MATRIX_PRODUCT);
    if (product) {
      structures.push(structure({
        structureType: STRUCTURE_TYPE.MATRIX_MULTIPLICATION,
        entitySymbol: `(${product[1]}${product[2]})_${product[3]}`,
        prov: prov({ normalizedExpression: normalizeMath(product[0]), extractionMethod: "MATRIX_PRODUCT_RULE" }),
        confidence: { structure: CONFIDENCE.HIGH, dimension: CONFIDENCE.NONE, entry: CONFIDENCE.NONE, relation: CONFIDENCE.HIGH, provenance: CONFIDENCE.HIGH },
        sourceClaims: [{ claim: normalizeMath(product[0]), support: SUPPORT_STATUS.EXPLICIT,
          page: record.page ?? null, section: record.section, source_text: record.text.trim() }],
      }));
    }
  }

  // Bind each member of a matrix space to that space's dimension and domain.
  for (const membership of relations.filter((item) => item.predicate === PREDICATE.MEMBER_OF)) {
    const space = spaces.get(membership.object);
    if (!space) continue;
    const symbol = membership.subject;
    const schemaRecord = records.map((r) => normalizeMath(r.text).match(ENTRY_SCHEMA_PATTERN))
      .find((match) => match && match[1] === symbol);
    structures.push(structure({
      structureType: STRUCTURE_TYPE.SYMBOLIC_MATRIX, entitySymbol: symbol,
      dimension: dimensionFromPair(space.rows, space.columns),
      entries: entrySchema({
        kind: ENTRY_KIND.ALGEBRA_ELEMENT,
        schema: schemaRecord ? schemaRecord[2] : null,
        domain: space.domain,
      }),
      relations: [membership],
      confidence: { structure: CONFIDENCE.HIGH, dimension: CONFIDENCE.HIGH, entry: CONFIDENCE.HIGH, relation: CONFIDENCE.HIGH, provenance: CONFIDENCE.HIGH },
      // "a ∈ Mat_n(A)" is written in the source, so the record is EXPLICIT.
      // Only the visual claim -- draw it as a symbolic grid -- is DERIVED, and
      // that is held as its own claim rather than downgrading the whole record.
      prov: provenance({
        sourceDocument, page: membership.provenance.page, section: membership.provenance.section,
        sourceText: membership.provenance.source_text,
        normalizedExpression: `${symbol} ∈ ${membership.object}`,
        extractionMethod: "MEMBERSHIP_BINDING",
        confidence: 0.95, supportStatus: SUPPORT_STATUS.EXPLICIT,
        contextScope: membership.provenance.context_scope,
        contextRef: membership.provenance.context_ref,
      }),
      sourceClaims: [
        { claim: `${symbol} ∈ ${membership.object}`, support: SUPPORT_STATUS.EXPLICIT,
          page: membership.provenance.page, section: membership.provenance.section,
          source_text: membership.provenance.source_text },
        ...(schemaRecord ? [{ claim: `${symbol} = {${schemaRecord[2]}}`, support: SUPPORT_STATUS.EXPLICIT,
          page: space.record.page ?? null, section: space.record.section, source_text: space.record.text.trim() }] : []),
        { claim: `${schemaRecord ? schemaRecord[2] : "entries"} ∈ ${space.domain}`, support: SUPPORT_STATUS.EXPLICIT,
          page: space.record.page ?? null, section: space.record.section, source_text: space.record.text.trim() },
        { claim: `drawn as a symbolic ${space.rows} × ${space.columns} grid`, support: SUPPORT_STATUS.DERIVED,
          page: space.record.page ?? null, section: space.record.section,
          source_text: `dimension inherited from ${membership.object}` },
      ],
    }));
  }
  return structures;
}

/** Entities with the scope of each property preserved. */
export function extractEntities(relations, { sourceDocument = null } = {}) {
  const bySymbol = new Map();
  for (const item of relations) {
    const symbol = item.subject;
    if (!symbol || symbol.length > 12) continue;
    if (!bySymbol.has(symbol)) bySymbol.set(symbol, { properties: [], prov: item.provenance });
    bySymbol.get(symbol).properties.push({
      predicate: item.predicate, object: item.object,
      // Carried through so a theorem hypothesis is never read as a global fact.
      context_scope: item.provenance.context_scope,
      context_ref: item.provenance.context_ref,
      support_status: item.provenance.support_status,
    });
  }
  return [...bySymbol.entries()].map(([symbol, data]) => entity({
    symbol, type: "MATHEMATICAL_ENTITY",
    properties: { statements: data.properties },
    prov: provenance({ sourceDocument, ...data.prov, extractionMethod: "ENTITY_AGGREGATION" }),
  }));
}

/** Full Tier 1 pass over a document's lines. */
export function extractTier1(lines, options = {}) {
  const records = decomposeDocument(lines, options.pageOfLine || null);
  const relations = extractRelations(records, options);
  const structures = extractMatrixStructures(records, relations, options);
  return {
    records, relations, structures,
    entities: extractEntities(relations, options),
    coverage: {
      lines: records.length,
      sections: [...new Set(records.map((r) => r.section).filter(Boolean))].length,
      relations: relations.length,
      structures: structures.length,
    },
  };
}
