/**
 * scripts/canonical-formula-loader.mjs — Schema V2 into a PCS artifact.
 *
 * The Physics–Mathematics Corpus is the source of truth. This is an adapter,
 * not a second knowledge base: it reads Schema V2 records, normalizes them to
 * the shape PCS consumes, and decides which of them may authorize a figure. It
 * adds no field the corpus did not supply. A missing locator stays missing, a
 * missing condition stays missing, and a verification status is never raised.
 *
 * Loading and authorizing are separate outcomes on purpose. A record with no
 * page number is still worth searching and displaying; it simply cannot put a
 * canonical-supported figure on screen.
 *
 *   node scripts/canonical-formula-loader.mjs --corpus <root> [--out <dir>] [--shard 200]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createCorpus, formulaEntry, CORPUS_PROVENANCE, FORMULA_DOMAIN } from "../pcs-formula-corpus.js";
import { corpusProvenance } from "../pcs-corpus-provenance.mjs";

/** Straight from SCHEMA_REGISTRY.json. The loader invents no classification. */
export const FORMULA_TYPE = Object.freeze([
  "FUNDAMENTAL_LAW", "CONSERVATION_LAW", "DEFINITION", "GOVERNING_EQUATION",
  "CONSTITUTIVE_RELATION", "EMPIRICAL_RELATION", "APPROXIMATION", "SPECIAL_CASE",
  "DERIVED_EQUATION", "IDENTITY", "TRANSFORMATION", "THEOREM",
  "STATISTICAL_RELATION", "PHENOMENOLOGICAL_MODEL", "RESEARCH_FORMULATION",
]);

export const VERIFICATION_STATUS = Object.freeze([
  "CANONICAL_VERIFIED", "SINGLE_SOURCE", "NEEDS_VERIFICATION", "SOURCE_CONFLICT", "RESEARCH_ONLY",
]);

export const RELATION_PREDICATE = Object.freeze([
  "DEPENDS_ON", "DERIVED_FROM", "GENERALIZES", "SPECIAL_CASE_OF", "APPROXIMATION_OF",
  "EQUIVALENT_TO", "LIMIT_OF", "USES_MATHEMATICS", "DESCRIBES", "APPLIES_TO",
  "GOVERNED_BY", "HAS_GOVERNING_EQUATION", "RELATED_TO", "POSSIBLE_EQUIVALENCE",
  "HISTORICALLY_PRECEDES", "HISTORICALLY_INFLUENCED",
]);

/**
 * The conservative policy gate. Only a status the corpus itself calls verified
 * may authorize; everything else is searchable. Widening this to raise the hit
 * rate is the one change that would make every figure below it untrustworthy.
 */
export const AUTHORIZING_VERIFICATION = new Set(["CANONICAL_VERIFIED"]);

export const BLOCKED_REASON = Object.freeze({
  SOURCE_LOCATOR_MISSING: "SOURCE_LOCATOR_MISSING",
  SOURCE_MISSING: "SOURCE_MISSING",
  VERIFICATION_NOT_ELIGIBLE: "VERIFICATION_NOT_ELIGIBLE",
  CONDITIONS_MISSING: "CONDITIONS_MISSING",
  CLASSIFICATION_MISSING: "CLASSIFICATION_MISSING",
  CANONICAL_NAME_MISSING: "CANONICAL_NAME_MISSING",
  EXPRESSION_MISSING: "EXPRESSION_MISSING",
  SYMBOL_SEMANTICS_INSUFFICIENT: "SYMBOL_SEMANTICS_INSUFFICIENT",
  SIGNATURE_NOT_DERIVABLE: "SIGNATURE_NOT_DERIVABLE",
});

const MISSING_SENTINELS = new Set(["MISSING", "UNKNOWN", "NEEDS_VERIFICATION", "NOT_APPLICABLE", "LOCATOR_MISSING", "PARTIAL"]);

/** Schema V2 wraps unknowns as { status, value }. Reads through that wrapper. */
function settled(field) {
  if (field === null || field === undefined) return null;
  if (Array.isArray(field)) return field.length ? field : null;
  if (typeof field === "object") {
    if (field.status && MISSING_SENTINELS.has(field.status)) return null;
    return field.value ?? null;
  }
  return field;
}

const LOCATOR_KEYS = ["page", "section", "equation_number", "chapter", "paragraph", "table_number", "figure_number", "theorem_number", "definition_number"];

/** A locator is usable when at least one way of finding the passage survives. */
export function usableLocator(locator) {
  if (!locator || typeof locator !== "object") return null;
  const present = {};
  for (const key of LOCATOR_KEYS) {
    const value = locator[key];
    if (value !== null && value !== undefined && value !== "") present[key] = String(value);
  }
  return Object.keys(present).length ? present : null;
}

// ── signature derivation ───────────────────────────────────────────────────

const IDENTITY_TOKENS = new Set(["I", "Id", "𝟙"]);
const ZERO_TOKENS = new Set(["0", "O"]);
const LETTER = /\p{L}/u;

/**
 * A structural signature read off the corpus equation.
 *
 * Derived mechanically by the same reading the paper side uses, never composed
 * by hand. An equation the reader cannot express returns null, and the record
 * is then searchable but cannot authorize: an approximate signature would
 * match papers the corpus has nothing to say about.
 */
/**
 * Splits on the "=" signs that are relations, ignoring any that sit inside a
 * braced or parenthesised script group such as a summation limit.
 */
function splitOnRelations(text) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if (ch === "=" && depth === 0) { parts.push(current); current = ""; continue; }
    current += ch;
  }
  parts.push(current);
  return parts;
}

export function deriveSignature(equation) {
  const text = String(equation ?? "").trim();
  if (!text) return null;
  // An "=" inside a script group is not a relation: the j=1 in a summation
  // limit binds the index, it does not assert an equality. Splitting on it
  // reads one equation as three and loses the record.
  const parts = splitOnRelations(text);
  if (parts.length !== 2) return null;

  const side = (raw) => {
    const value = raw.trim();
    if (!value) return null;
    if (IDENTITY_TOKENS.has(value)) return { atom: "IDENTITY" };
    if (ZERO_TOKENS.has(value)) return { atom: "ZERO" };
    // A trailing exponent belongs to the token it sits on, not to the whole
    // expression. Reading "-G m1 m2 r_hat / r^2" as the square of everything
    // before the exponent is a structural misreading, and a wrong structure
    // matches papers the corpus has nothing to do with. So SQUARE is only
    // taken when the base is a single symbol-like token.
    const square = value.match(/^(.+?)(?:²|\^2|\^\{2\})$/u);
    if (square) {
      const base = square[1].trim();
      if (LETTER.test(base) && !/[\s+\-*/^]/.test(base)) return { op: "SQUARE", base };
      return { symbol: value, compound: true };
    }
    const sum = value.split(/\s*⊕\s*/).map((p) => p.trim());
    if (sum.length >= 2 && sum.every((p) => LETTER.test(p))) return { op: "DIRECT_SUM", parts: sum };
    if (!LETTER.test(value)) return null;
    // A compound expression is kept as a literal. It is safe, because it can
    // only ever unify with an identical string, but it carries no structure,
    // so the caller is told which kind of signature it received.
    return /[\s+*/^]/.test(value) ? { symbol: value, compound: true } : { symbol: value };
  };

  const lhs = side(parts[0]);
  const rhs = side(parts[1]);
  if (!lhs || !rhs) return null;
  return { predicate: "EQUALS", lhs, rhs };
}

// ── normalization ──────────────────────────────────────────────────────────

function normalizeSymbols(record) {
  return (record.symbols || []).map((s) => ({
    symbol: s.symbol ?? null,
    meaning: settled(s.meaning) ?? null,
    scope: s.scope ?? null,
    object_type: settled(s.object_type),
  })).filter((s) => s.symbol);
}

/**
 * Conditions, kept as the corpus states them.
 *
 * Schema V2 carries `validity_conditions` and, separately, `assumptions`.
 * Both are conditions in the sense that matters here, and both are recorded
 * with the status the corpus gave them. Nothing is written in when neither is
 * present: an unconditional formula is a formula nobody checked, and the gate
 * below refuses it rather than supplying a condition for it.
 */
function normalizeConditions(record) {
  const out = [];
  const validity = settled(record.validity_conditions);
  if (Array.isArray(validity)) for (const c of validity) out.push({ statement: String(c), status: "SOURCE_SUPPORTED", origin: "validity_conditions" });
  else if (validity) out.push({ statement: String(validity), status: "SOURCE_SUPPORTED", origin: "validity_conditions" });

  for (const a of record.assumptions || []) out.push({ statement: String(a), status: "SOURCE_SUPPORTED", origin: "assumptions" });

  const domain = settled(record.domain_of_validity);
  if (domain) out.push({ statement: `valid within ${domain}`, status: "SOURCE_SUPPORTED", origin: "domain_of_validity" });
  return out;
}

function normalizeSources(record, sourceIndex) {
  return (record.source_refs || []).map((ref) => {
    const source = sourceIndex.get(ref.source_id) || null;
    return {
      source_id: ref.source_id ?? null,
      source_quality: source?.source_quality ?? null,
      title: source?.title ?? null,
      edition: settled(source?.edition) ?? null,
      locator: usableLocator(ref.locator),
      locator_status: (ref.locator || {}).status ?? null,
    };
  });
}

/**
 * Relations, read from wherever Schema V2 kept them.
 *
 * The migration left the graph in `notes.legacy_related_formula_ids` rather
 * than a relations file, so it is read from there and mapped onto the
 * registry's predicates. A legacy edge whose predicate has no registry
 * equivalent is kept as RELATED_TO rather than guessed at, and records are
 * never merged: F = ma and F = dp/dt stay two records joined by an edge.
 */
const LEGACY_PREDICATE = { GENERAL_FORM: "GENERALIZES", SPECIAL_CASE: "SPECIAL_CASE_OF", DERIVED: "DERIVED_FROM", APPROXIMATION: "APPROXIMATION_OF" };

function normalizeRelations(record, legacyToId) {
  const legacy = record?.notes?.legacy_related_formula_ids || [];
  return legacy.map((edge) => {
    const target = legacyToId.get(edge.id) || edge.id;
    const mapped = LEGACY_PREDICATE[edge.relation];
    return {
      source: record.formula_id,
      relation: mapped && RELATION_PREDICATE.includes(mapped) ? mapped : "RELATED_TO",
      target,
      original_predicate: edge.relation ?? null,
      predicate_mapped: Boolean(mapped),
      conditions: [],
      target_resolved: legacyToId.has(edge.id),
    };
  });
}

// ── the authorization gate ─────────────────────────────────────────────────

/** Every reason a record cannot authorize a figure, not the first. */
export function authorizationBlocks(normalized) {
  const blocked = [];
  if (!normalized.canonical_name) blocked.push(BLOCKED_REASON.CANONICAL_NAME_MISSING);
  if (!normalized.expression) blocked.push(BLOCKED_REASON.EXPRESSION_MISSING);
  if (!normalized.classification) blocked.push(BLOCKED_REASON.CLASSIFICATION_MISSING);
  if (!normalized.conditions.length) blocked.push(BLOCKED_REASON.CONDITIONS_MISSING);
  if (!AUTHORIZING_VERIFICATION.has(normalized.verification_status)) blocked.push(BLOCKED_REASON.VERIFICATION_NOT_ELIGIBLE);
  if (!normalized.sources.length) blocked.push(BLOCKED_REASON.SOURCE_MISSING);
  else if (!normalized.sources.some((s) => s.locator)) blocked.push(BLOCKED_REASON.SOURCE_LOCATOR_MISSING);
  if (!normalized.signature) blocked.push(BLOCKED_REASON.SIGNATURE_NOT_DERIVABLE);
  // Matching needs to know what a symbol denotes, not merely that it exists.
  else if (!normalized.symbols.some((s) => s.meaning)) blocked.push(BLOCKED_REASON.SYMBOL_SEMANTICS_INSUFFICIENT);
  return blocked;
}

export function normalizeFormula(record, sourceIndex, legacyToId) {
  const normalized = {
    id: record.formula_id ?? null,
    family: FAMILY.CANONICAL_V2,
    canonical_name: record.canonical_name ?? record.display_name ?? null,
    expression: record.equation ?? null,
    classification: FORMULA_TYPE.includes(record.formula_type) ? record.formula_type : null,
    canonical_status: record.canonical_status ?? null,
    domain: [record.field, record.subfield].filter(Boolean),
    symbols: normalizeSymbols(record),
    conditions: normalizeConditions(record),
    scope: "CANONICAL",
    // Carried through untouched. The loader never raises this.
    verification_status: VERIFICATION_STATUS.includes(record.verification_status) ? record.verification_status : null,
    dimension_status: record.dimension_status ?? null,
    mathematical_structures: settled(record.mathematical_structures) ?? "MISSING",
    sources: normalizeSources(record, sourceIndex),
    signature: deriveSignature(record.equation),
    signature_power: null,
    schema_version: record.schema_version ?? null,
  };
  // A structural signature can match a paper that writes the same relation
  // differently. A literal one only matches the identical string, which is
  // honest but nearly powerless, and the report says which was obtained.
  const sig = normalized.signature;
  normalized.signature_power = !sig ? "NOT_DERIVABLE"
    : (sig.lhs?.compound || sig.rhs?.compound) ? "LITERAL_EXPRESSION" : "EXACT_STRUCTURE";

  const blocked = authorizationBlocks(normalized);
  return Object.freeze({
    ...normalized,
    relations: normalizeRelations(record, legacyToId),
    authorize_figure: blocked.length === 0,
    blocked_reasons: blocked,
  });
}

/**
 * The corpus holds two record families with different schemas and different id
 * namespaces. They are loaded side by side and never merged: the ids do not
 * collide, the field names differ, and the two answer different questions. A
 * record carries the family it came from so nothing downstream has to guess.
 */
/**
 * Where an alternative written form of a formula came from.
 *
 * SOURCE_DISPLAYED   the cited source itself prints this form
 * AUTHOR_RENDERING   a later author wrote it this way; the source did not
 *
 * The distinction is the whole point of the field. A form whose origin is not
 * one of these two is dropped rather than admitted, because an undeclared
 * variant is indistinguishable from the source's own wording once it is in
 * the corpus, and that is exactly the confusion this field exists to prevent.
 */
export const FORM_ORIGIN = Object.freeze({
  SOURCE_DISPLAYED: "SOURCE_DISPLAYED",
  AUTHOR_RENDERING: "AUTHOR_RENDERING",
});

export const FAMILY = Object.freeze({
  CANONICAL_V2: "canonical_v2",
  CF: "cf_family",
});

const CF_FORMULA_PATH = "13_FORMULAS/canonical_formulas.jsonl";

/**
 * A CF locator, read from the evidence the corpus attached to it.
 *
 * The corpus classifies locator quality itself, and UNLOCATED means the
 * citation names a topic rather than a place. That is refused here rather than
 * being accepted because the string is non-empty, which is the mistake the
 * corpus gate was corrected for.
 */
function cfLocator(source) {
  const evidence = source?.locator_evidence || {};
  const type = evidence.locator_type;
  if (!type || type === "UNLOCATED") return null;
  const present = {};
  for (const [key, value] of Object.entries({
    page: evidence.printed_page ?? evidence.page,
    pdf_page: evidence.pdf_page,
    chapter: evidence.chapter,
    section: evidence.section,
    equation_number: evidence.equation_number === "MISSING" ? null : evidence.equation_number,
  })) {
    if (value !== null && value !== undefined && value !== "") present[key] = String(value);
  }
  return Object.keys(present).length ? present : null;
}

/** CF symbols are an object of symbol to meaning, not a list. */
function cfSymbols(record) {
  const meanings = record.symbols && typeof record.symbols === "object" && !Array.isArray(record.symbols)
    ? record.symbols : {};
  const definitions = record.symbol_definitions || {};
  return Object.entries(meanings).map(([symbol, meaning]) => ({
    symbol,
    meaning: typeof meaning === "string" ? meaning : null,
    scope: "FORMULA_LOCAL",
    object_type: definitions[symbol]?.type ?? null,
  }));
}

function cfConditions(record) {
  const out = [];
  for (const c of record.validity_conditions || []) out.push({ statement: String(c), status: "SOURCE_SUPPORTED", origin: "validity_conditions" });
  for (const a of record.assumptions || []) out.push({ statement: String(a), status: "SOURCE_SUPPORTED", origin: "assumptions" });
  const domain = record.domain_of_validity;
  if (domain) out.push({ statement: `valid within ${domain}`, status: "SOURCE_SUPPORTED", origin: "domain_of_validity" });
  return out;
}

function cfSources(record, sourceIndex) {
  const rows = [];
  for (const [field, role] of [["canonical_sources", "CANONICAL"], ["secondary_sources", "SECONDARY"]]) {
    for (const source of record[field] || []) {
      const meta = sourceIndex.get(source.source_id) || null;
      rows.push({
        source_id: source.source_id ?? null,
        source_role: role,
        source_quality: meta?.source_quality ?? null,
        title: meta?.title ?? null,
        edition: settled(meta?.edition) ?? null,
        locator: cfLocator(source),
        locator_status: source?.locator_evidence?.locator_type ?? null,
        locator_text: source.locator ?? null,
      });
    }
  }
  return rows;
}

/** Relations the CF record states about other CF records. */
function cfRelations(record) {
  const edges = [];
  for (const [field, predicate] of [["special_cases", "GENERALIZES"], ["derived_children", "GENERALIZES"],
    ["derivation_parents", "DERIVED_FROM"], ["limiting_cases", "LIMIT_OF"]]) {
    for (const target of record[field] || []) {
      edges.push({ source: record.formula_id, relation: predicate, target: String(target), family: FAMILY.CF });
    }
  }
  return edges;
}

/**
 * One CF record in the shape the runtime consumes.
 *
 * The field names differ from Schema V2 throughout, so this is a separate
 * reader rather than a coaxing of one shape into the other. Nothing is
 * renamed across families and no id is rewritten.
 */
/**
 * Declared alternative forms, each carrying where it came from and how it
 * differs. A bare string is not accepted: without an origin, a variant cannot
 * be told apart from the source's own form.
 */
function equivalentForms(record) {
  const raw = record.equivalent_forms;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f) => f && typeof f === "object"
      && typeof f.expression === "string" && f.expression.trim()
      && Object.values(FORM_ORIGIN).includes(f.form_origin))
    .map((f) => Object.freeze({
      expression: f.expression,
      form_origin: f.form_origin,
      origin_document: f.origin_document ?? null,
      origin_locator: f.origin_locator ?? null,
      difference_from_canonical: f.difference_from_canonical ?? null,
    }));
}

export function normalizeCfFormula(record, sourceIndex) {
  const normalized = {
    id: record.formula_id ?? null,
    family: FAMILY.CF,
    canonical_name: record.canonical_name ?? null,
    expression: record.equation ?? null,
    equivalent_forms: equivalentForms(record),
    classification: FORMULA_TYPE.includes(record.classification) ? record.classification : null,
    canonical_status: null,
    domain: [record.field, record.subfield].filter(Boolean),
    symbols: cfSymbols(record),
    conditions: cfConditions(record),
    scope: "CANONICAL",
    // Carried through untouched, exactly as for Schema V2.
    verification_status: VERIFICATION_STATUS.includes(record.verification_status) ? record.verification_status : null,
    dimension_status: record.dimension_audit?.status ?? null,
    mathematical_structures: record.mathematical_structure?.length ? record.mathematical_structure : "MISSING",
    sources: cfSources(record, sourceIndex),
    signature: deriveSignature(record.equation),
    signature_power: null,
    schema_version: null,
    historical_origin: record.historical_origin ?? null,
  };
  const sig = normalized.signature;
  normalized.signature_power = !sig ? "NOT_DERIVABLE"
    : (sig.lhs?.compound || sig.rhs?.compound) ? "LITERAL_EXPRESSION" : "EXACT_STRUCTURE";

  const blocked = authorizationBlocks(normalized);
  return Object.freeze({
    ...normalized,
    relations: cfRelations(record),
    authorize_figure: blocked.length === 0,
    blocked_reasons: blocked,
  });
}

// ── build ──────────────────────────────────────────────────────────────────

const readJsonl = (path) => readFileSync(path, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));

/**
 * Batch-2 source metadata lives beside the sources file as one JSON per source.
 * The CF records cite those ids, so a loader that reads only the Schema V2
 * source list reports every CF citation as having no known publisher.
 */
function sidecarSources(corpusRoot) {
  const dir = resolve(corpusRoot, "01_SOURCES/metadata");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      try { return JSON.parse(readFileSync(resolve(dir, name), "utf8")); } catch { return null; }
    })
    .filter(Boolean);
}

export function loadCanonicalCorpus(corpusRoot) {
  const base = resolve(corpusRoot, "canonical_v2");
  const formulaPath = resolve(base, "formulas/formulas.jsonl");
  const sourcePath = resolve(base, "sources/sources.jsonl");
  if (!existsSync(formulaPath)) throw new Error(`No Schema V2 formulas at ${formulaPath}`);

  const rawFormulas = readJsonl(formulaPath);
  const rawSources = existsSync(sourcePath) ? readJsonl(sourcePath) : [];
  const allSources = [...rawSources, ...sidecarSources(corpusRoot)];
  const sourceIndex = new Map(allSources.map((s) => [s.source_id, s]));
  const legacyToId = new Map();
  for (const record of rawFormulas) for (const legacy of record.legacy_ids || []) legacyToId.set(legacy, record.formula_id);

  const formulas = rawFormulas.map((r) => normalizeFormula(r, sourceIndex, legacyToId));

  // The second family, read with its own field names and kept separate. The id
  // namespaces do not overlap, so nothing is re-keyed to avoid a collision that
  // does not exist.
  const cfPath = resolve(corpusRoot, CF_FORMULA_PATH);
  const cfFormulas = existsSync(cfPath) ? readJsonl(cfPath).map((r) => normalizeCfFormula(r, sourceIndex)) : [];

  const collisions = formulas.map((f) => f.id).filter((id) => cfFormulas.some((c) => c.id === id));
  if (collisions.length) {
    throw new Error(`Two families claim the same id, which the loader must not silently resolve: ${collisions.join(", ")}`);
  }

  const relations = [...formulas.flatMap((f) => f.relations), ...cfFormulas.flatMap((f) => f.relations)];

  return {
    // Kept apart by family, and offered together for callers that want every
    // record. `formulas` stays what it always was so nothing downstream shifts
    // meaning underneath it.
    formulas,
    cf_formulas: cfFormulas,
    all_formulas: [...formulas, ...cfFormulas],
    families: {
      [FAMILY.CANONICAL_V2]: formulas.length,
      [FAMILY.CF]: cfFormulas.length,
    },
    relations,
    sources: allSources.map((s) => ({ source_id: s.source_id, source_quality: s.source_quality, title: s.title })),
    schema_version: rawFormulas[0]?.schema_version ?? null,
    corpus_root: corpusRoot,
    source_paths: {
      [FAMILY.CANONICAL_V2]: "canonical_v2/formulas/formulas.jsonl",
      [FAMILY.CF]: CF_FORMULA_PATH,
      sources: "canonical_v2/sources/sources.jsonl + 01_SOURCES/metadata/*.json",
    },
  };
}

/** Writes the sharded artifact. Sharding is deliberate: a single large asset
 * is what broke the production build once already. */
export function writeArtifact(loaded, outDir, shardSize = 200) {
  mkdirSync(outDir, { recursive: true });
  const shards = [];
  // Both families ship. Sharding only `formulas` left the cf_family records —
  // the Millennium statements among them — loaded on this machine and absent
  // from every browser, which is the kind of gap that looks like an empty
  // corpus rather than a missing step.
  const all = loaded.all_formulas;
  for (let i = 0; i < all.length; i += shardSize) {
    const index = String(shards.length + 1).padStart(4, "0");
    const file = `formulas-${index}.json`;
    const records = all.slice(i, i + shardSize);
    writeFileSync(resolve(outDir, file), `${JSON.stringify({ shard: index, count: records.length, records }, null, 2)}\n`);
    shards.push({ file, count: records.length });
  }
  writeFileSync(resolve(outDir, "relations.json"), `${JSON.stringify({ count: loaded.relations.length, relations: loaded.relations }, null, 2)}\n`);

  /*
   * The manifest used to say which folder the corpus came from and when the
   * bundle was written, which cannot answer "which version of the corpus is
   * this". The provenance record is read from the corpus repository itself —
   * never from the working tree running this script — and carries the sha256
   * of every file actually read, so the answer can be recomputed rather than
   * trusted.
   */
  const provenance = corpusProvenance(loaded.corpus_root, [
    resolve(loaded.corpus_root, loaded.source_paths[FAMILY.CANONICAL_V2]),
    resolve(loaded.corpus_root, loaded.source_paths[FAMILY.CF]),
  ].filter((p) => existsSync(p)));

  const manifest = {
    schema_source: "Physics–Mathematics Corpus, canonical_v2",
    schema_version: loaded.schema_version,
    corpus_root: basename(loaded.corpus_root),
    corpus_commit: provenance.corpus_commit,
    commit_authority: provenance.commit_authority,
    corpus_working_tree_dirty: provenance.working_tree_dirty,
    corpus_inputs: provenance.inputs,
    corpus_inputs_hash: provenance.inputs_hash,
    generated_at: new Date().toISOString(),
    formula_count: all.length,
    families: { ...loaded.families },
    authorization_eligible: all.filter((f) => f.authorize_figure).length,
    relation_count: loaded.relations.length,
    dangling_relations: loaded.relations.filter((r) => !r.target_resolved).length,
    shards,
    relations_file: "relations.json",
    note: "Adapter output. No locator, condition, source or verification status was added by PCS.",
  };
  writeFileSync(resolve(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

// ── into the corpus the aligner reads ──────────────────────────────────────

/**
 * Loading a record and putting it where the aligner can see it are two
 * different things, and only the first was ever wired up. `loadCanonicalCorpus`
 * returns normalized records; the aligner reads a corpus built by
 * `createCorpus` out of `formulaEntry` values. The mapping between them existed
 * only inside the test files, so in production every record stopped at the
 * loader: a CANONICAL_VERIFIED Lorentz force law with two located sources was
 * loaded, eligible, and still invisible to the thing that would have used it.
 *
 * Nothing below decides anything the corpus did not. Statuses are carried,
 * locators are carried, and no record is merged with another.
 */

/**
 * The corpus's field vocabulary, mapped onto the aligner's.
 *
 * Subfield first, because "Mathematics" does not say which mathematics. A field
 * this table does not cover resolves to null, and the record is then refused
 * admission by name rather than quietly given a domain it does not have.
 */
const DOMAIN_BY_SUBFIELD = new Map(Object.entries({
  "linear algebra": FORMULA_DOMAIN.LINEAR_ALGEBRA,
  "calculus": FORMULA_DOMAIN.CALCULUS,
  "vector calculus": FORMULA_DOMAIN.VECTOR_CALCULUS,
  "ordinary differential equations": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "partial differential equations": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "partial differential equations, fluid dynamics": FORMULA_DOMAIN.DIFFERENTIAL_EQUATIONS,
  "analytic number theory": FORMULA_DOMAIN.NUMBER_THEORY,
  "algebraic geometry": FORMULA_DOMAIN.ALGEBRAIC_GEOMETRY,
  "arithmetic geometry, elliptic curves": FORMULA_DOMAIN.ARITHMETIC_GEOMETRY,
  "quantum field theory, gauge theory": FORMULA_DOMAIN.QUANTUM_FIELD_THEORY,
}));
const DOMAIN_BY_FIELD = new Map(Object.entries({
  "classical mechanics": FORMULA_DOMAIN.CLASSICAL_MECHANICS,
  "electromagnetism": FORMULA_DOMAIN.ELECTROMAGNETISM,
  "thermodynamics": FORMULA_DOMAIN.THERMODYNAMICS,
  "waves and optics": FORMULA_DOMAIN.WAVES,
  "waves": FORMULA_DOMAIN.WAVES,
  // The formulas model companies actually compute. Naming the domain lets the
  // records be named; every one of them is SINGLE_SOURCE and stays blocked
  // from licensing a figure.
  "machine learning": FORMULA_DOMAIN.MACHINE_LEARNING,
}));

/** Both families state their domain as [field, subfield]. */
export function domainOf(record) {
  const [field = null, subfield = null] = record?.domain || [];
  const bySubfield = subfield ? DOMAIN_BY_SUBFIELD.get(String(subfield).toLowerCase()) : null;
  if (bySubfield) return bySubfield;
  return (field ? DOMAIN_BY_FIELD.get(String(field).toLowerCase()) : null) || null;
}

/** The source a figure would cite: the best-quality one that carries a locator. */
const QUALITY_ORDER = { SOURCE_A: 0, SOURCE_B: 1, SOURCE_C: 2, SOURCE_D: 3 };
function citableSource(record) {
  const located = (record?.sources || []).filter((s) => s.locator);
  if (!located.length) return null;
  return [...located].sort((a, b) =>
    (QUALITY_ORDER[a.source_quality] ?? 9) - (QUALITY_ORDER[b.source_quality] ?? 9))[0];
}

/**
 * Normalized records as corpus entries, in the shape `pcs-formula-corpus`
 * defines.
 *
 * Both families go through unchanged and keep their own ids: two records
 * stating the same law remain two entries, which is what `createCorpus` needs
 * in order to report a duplicate id rather than silently resolve one.
 *
 * Figure affordances stay empty. An affordance is its own governed corpus
 * entity, and an adapter that invented one would be handing out permission the
 * corpus never granted.
 */
export function productionCorpusEntries(loaded) {
  const records = loaded?.all_formulas || loaded?.formulas || [];
  return records.map((record) => {
    const source = citableSource(record);
    return formulaEntry({
      formulaId: record.id,
      name: record.canonical_name,
      domain: domainOf(record),
      statement: record.expression,
      signature: record.signature,
      variables: record.symbols.map((s) => ({ name: s.symbol, role: s.meaning })),
      conditions: record.conditions.map((c) => c.statement),
      figureAffordances: [],
      provenanceType: source ? CORPUS_PROVENANCE.REFERENCE_TEXT : CORPUS_PROVENANCE.MODEL_ASSERTED,
      source: source?.title ?? record.sources[0]?.title ?? null,
      locator: source ? (source.locator_text || JSON.stringify(source.locator)) : null,
      verificationStatus: record.verification_status,
      sourceQuality: source?.source_quality ?? null,
    });
  });
}

/** The aligner-facing corpus, built from every loaded record of both families. */
export function productionCorpus(loaded) {
  return createCorpus(productionCorpusEntries(loaded));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n, d = null) => { const i = process.argv.indexOf(`--${n}`); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : d; };
  const corpusRoot = arg("corpus", process.env.PCS_CORPUS_ROOT);
  if (!corpusRoot) { console.error("--corpus <root> or PCS_CORPUS_ROOT is required"); process.exit(2); }
  const loaded = loadCanonicalCorpus(corpusRoot);
  const manifest = writeArtifact(loaded, arg("out", "data/canonical-formulas"), Number(arg("shard", "200")));
  console.log(JSON.stringify(manifest, null, 2));
}
