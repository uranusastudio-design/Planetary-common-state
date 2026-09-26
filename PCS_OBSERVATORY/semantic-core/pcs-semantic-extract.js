/**
 * pcs-semantic-extract.js — deterministic extraction of mentions, referents and
 * claims from source text (human decision D10: rule-based, no NLP or LLM).
 *
 *   L1  MENTION   the whole noun phrase: pre-modifiers, head, compound, symbol, notation
 *   L2  REFERENT  the object a mention refers to; mentions are separate objects by
 *                 default (D2) and are merged only on referential evidence: a
 *                 shared symbol, a definition ("Let C be …"), a copula ("K is a …"),
 *                 or an appositive ("the three-sphere S^3")
 *       CLAIMS    TERM, DEFINITION, TYPE, PARAMETER, POSITION, EQUATION, RELATION,
 *                 REPRESENTATION_DIRECTIVE — each with origin, scope and polarity
 *
 * Nothing here decides what an object is. That is the gate's job, and the gate
 * reads only what this file records.
 *
 * Coverage is deliberately narrow: the shape vocabulary of primitives 01–05,
 * sphere notation, balls, manifolds and orbits (for the sketch rules), in English
 * and the Chinese forms the repository already uses. A phrase outside it simply
 * produces no referent, which cannot bind.
 */

import { makeClaim, CLAIM_KIND, ORIGIN, SCOPE, POLARITY, NEGATION_TARGET, deepFreeze } from "./pcs-semantic-schema.js";
import { REGISTRY, LENGTH_UNITS } from "./pcs-semantic-registry.js";

export const EXTRACTOR_VERSION = "pcs-semantic-extract-v2"; // 3A.2: negation targets, symbol anchors, explicit dimension

const HEAD_WORDS = {
  cone: "CONE", cones: "CONE", sphere: "SPHERE", spheres: "SPHERE", ball: "BALL", balls: "BALL",
  cube: "CUBE", cubes: "CUBE", cuboid: "CUBOID", cuboids: "CUBOID", cylinder: "CYLINDER", cylinders: "CYLINDER",
  ellipsoid: "ELLIPSOID", ellipsoids: "ELLIPSOID", spheroid: "ELLIPSOID", spheroids: "ELLIPSOID",
  box: "BOX", boxes: "BOX", manifold: "MANIFOLD", manifolds: "MANIFOLD", orbit: "ORBIT", orbits: "ORBIT",
};
const SINGULAR = { cones: "cone", spheres: "sphere", balls: "ball", cubes: "cube", cuboids: "cuboid", cylinders: "cylinder",
  ellipsoids: "ellipsoid", spheroids: "spheroid", boxes: "box", manifolds: "manifold", orbits: "orbit" };

/** Words that end a pre-modifier run (scanning left from the head) or are never a compound noun (scanning right). */
const FUNCTION_WORDS = new Set(("a an the this that these those each every any some all no our its their his her another " +
  "of in on at to for from by with as into onto over under between within and or but nor " +
  "is are was were be been being has have had let suppose assume assuming consider denote denotes we it there " +
  "which where whose then if also later not study studies concerns concern compare compares").split(" "));
const VERB_LIKE = new Set(("is are was were has have had represents represent bounds bound appears appear lies lie contains contain " +
  "equals equal denotes denote can cannot may must will would should does do centered centred located placed embedded used " +
  "shown drawn given defined called having rotates rotate moves move becomes become remains remain satisfies satisfy carries carry").split(" "));
const PARAM_WORDS = new Set("radius radii diameter side sides height length edge semi-axes semiaxes dimensions size".split(" "));
const NUMBER_WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };

const NUM = String.raw`[-−+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?`;
const TRIPLE = String.raw`\(\s*(${NUM})\s*,\s*(${NUM})\s*,\s*(${NUM})\s*\)`;
const num = (s) => Number(String(s).replace("−", "-"));
const SYMBOL = /^(?:[A-Z](?:_?\d+)?['′]?|[α-ωΑ-Ω])$/u;
const UNIT_STOP = new Set(("and or is are was were with has have had centered centred the cannot can in at appear appears bounded by of " +
  "which that its it then so to for from as on under over we our a an height radius diameter side if when").split(" "));

/** Clauses, with absolute offsets. A decimal point does not end one. */
export function clauses(text) {
  const out = [];
  const re = /[^.;。；!?！？\n]+(?:\.(?=\d)[^.;。；!?！？\n]*)*[.;。；!?！？]?/g;
  for (const m of String(text || "").matchAll(re)) if (m[0].trim()) out.push({ text: m[0], offset: m.index });
  return out;
}

function tokens(s) {
  const out = [];
  for (const m of s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*|\S/gu)) out.push({ t: m[0], lower: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
  return out;
}

const SUPPOSITION_START = /^\s*(?:suppose|assume|assuming|if|let\s+us\s+suppose|假設|假定|設若)\b/i;
const SUPPOSITION_INNER = /\b(?:suppose|assume)\s+that\b/i;

function clauseScope(c) {
  return SUPPOSITION_START.test(c.text) || SUPPOSITION_INNER.test(c.text) ? SCOPE.SUPPOSITION : SCOPE.ASSERTED;
}

/** Notation right after a head or symbol: S^k, S^{k}, S³, and the PDF-split "S 3". */
const NOTATION_AFTER = /^\s*S\s*(?:\^\s*\{?\s*([0-9]+|[a-z])\s*\}?|([²³⁴⁵ⁿ])|\s+([0-9])(?=\s*(?:[.,;:)]|$)))/;
const NOTATION_ANY = /\bS\s*\^\s*\{?\s*([0-9]+|[a-z])\s*\}?|\bS([²³⁴⁵ⁿ])/g;
const SUPER = { "²": "2", "³": "3", "⁴": "4", "⁵": "5", "ⁿ": "n" };
const HYPHEN_SPHERE = /\b(?:([0-9]+|[nkm]|zero|one|two|three|four|five|six|seven)-spheres?|(hyperspheres?))\b/gi;
const ZH_HEAD = /(圓錐體?|錐|球體|球面|圓柱體?|立方體|正方體|長方體|橢球(?:體|面)?)/g;
const ZH_DETERMINER = /一個|這個|每個|一|個|這|該|此|其|每|的/g;
/**
 * Phase 3A.2: Chinese dimension-marked spheres. 球面 is a surface, 球 alone a solid ball:
 *   二維球面 = S² (intrinsic 2)   三維球面 = S³ (intrinsic 3)   n維球面 = Sⁿ
 *   三維球 = a solid 3-ball       二維球 = a 2-ball (a disk)
 * The number is the object's own (intrinsic) dimension. It is never read as an ambient space,
 * and never turned into SPHERE: 球面 goes to the k-sphere family, 球 to the ball.
 */
const ZH_K_SPHERE = /([一二兩三四五六七八九十]|\d+|[nkmNKM])\s*[維维]\s*(球面|球(?![體体面]))/gu;
const ZH_NUMERAL = { 一: "1", 二: "2", 兩: "2", 三: "3", 四: "4", 五: "5", 六: "6", 七: "7", 八: "8", 九: "9", 十: "10" };

function kOf(raw) {
  if (raw == null) return null;
  const s = String(raw).toLowerCase();
  if (s in NUMBER_WORDS) return String(NUMBER_WORDS[s]);
  return SUPER[s] ?? s;
}

/** Mentions in one clause. */
function clauseMentions(c, ci, off = new Set()) {
  const found = [];
  const taken = [];
  const overlaps = (a, b) => taken.some(([s, e]) => a < e && s < b);
  const toks = tokens(c.text);

  // Hyphenated sphere notation first: "three-sphere" must not be read as "sphere".
  for (const m of c.text.matchAll(HYPHEN_SPHERE)) {
    const k = m[2] ? "n" : kOf(m[1]);
    // "the three-sphere S^3" is one object named twice: the notation is apposed, not a second referent.
    const apposed = NOTATION_AFTER.exec(c.text.slice(m.index + m[0].length));
    const end = m.index + m[0].length + (apposed ? apposed[0].length : 0);
    found.push({ lang: "en", head: "SPHERE", headText: m[0], modifiers: [], compound: null, notation: k, notationKind: "HYPHEN",
      term: m[0].toLowerCase().replace(/s$/, ""), start: m.index, headStart: m.index, end });
    taken.push([m.index, end]);
  }

  for (let i = 0; i < toks.length; i += 1) {
    const tk = toks[i];
    const head = HEAD_WORDS[tk.lower];
    if (!head || overlaps(tk.start, tk.end)) continue;
    // pre-modifiers
    const modifiers = [];
    let start = tk.start;
    for (let j = i - 1; j >= 0 && modifiers.length < 4; j -= 1) {
      const w = toks[j];
      if (!/^[\p{L}][\p{L}\p{N}'’\-]*$/u.test(w.t) || FUNCTION_WORDS.has(w.lower) || HEAD_WORDS[w.lower]) break;
      if (SYMBOL.test(w.t) && w.t.length === 1) break;
      modifiers.unshift(w.lower); start = w.start;
    }
    let end = tk.end;
    let compound = null, symbol = null, notation = null, notationKind = null;
    const next = toks[i + 1], after = toks[i + 2];
    const singular = SINGULAR[tk.lower] ?? tk.lower;
    // notation apposed to the head: "sphere S^2"
    const rest = c.text.slice(end);
    const nm = NOTATION_AFTER.exec(rest);
    if (nm && head === "SPHERE") {
      notation = kOf(nm[1] ?? nm[2] ?? nm[3]); notationKind = "APPOSITIVE"; end += nm[0].length;
    } else if (next && SYMBOL.test(next.t) && !(after && after.t === "^")) {
      symbol = next.t; end = next.end;
    } else if (next && next.lower === "of" && after) {
      if (!PARAM_WORDS.has(after.lower) && !FUNCTION_WORDS.has(after.lower) && !/^\d/.test(after.t)) {
        compound = `of ${after.lower}`; end = after.end;
      }
    } else if (next && /^[a-z][a-z\-]*$/.test(next.t) && !FUNCTION_WORDS.has(next.lower) && !VERB_LIKE.has(next.lower) && !PARAM_WORDS.has(next.lower)) {
      // A noun after the head makes a different term ("cylinder set"). Registered or not, it is not the bare head.
      compound = next.lower; end = next.end;
    }
    const term = [...modifiers, singular, ...(compound ? [compound] : [])].join(" ");
    found.push({ lang: "en", head, headText: tk.t, modifiers, compound, symbol, notation, notationKind, term,
      plural: singular !== tk.lower, start, headStart: tk.start, end });
    taken.push([start, end]);
  }

  // Standalone notation: "homeomorphic to S^2".
  for (const m of c.text.matchAll(NOTATION_ANY)) {
    if (overlaps(m.index, m.index + m[0].length)) continue;
    const k = kOf(m[1] ?? m[2]);
    found.push({ lang: "en", head: "SPHERE", headText: m[0], modifiers: [], compound: null, notation: k, notationKind: "STANDALONE",
      term: `S^${k}`, start: m.index, headStart: m.index, end: m.index + m[0].length });
    taken.push([m.index, m.index + m[0].length]);
  }

  // Chinese dimension-marked spheres before the bare Chinese heads: "三維球面" is not "球面".
  if (!off.has("ZH_DIMENSION")) {
    for (const m of c.text.matchAll(ZH_K_SPHERE)) {
      if (overlaps(m.index, m.index + m[0].length)) continue;
      const k = ZH_NUMERAL[m[1]] ?? m[1].toLowerCase();
      const surface = m[2] === "球面";
      found.push({ lang: "zh", head: surface ? "SPHERE" : "BALL", headText: m[2], modifiers: [], compound: null,
        notation: surface ? k : null, notationKind: surface ? "ZH_DIMENSION" : null, dimension_k: k, carrier: surface ? "SURFACE" : "SOLID",
        term: m[0].replace(/\s+/g, "").replace("维", "維"), start: m.index, headStart: m.index, end: m.index + m[0].length });
      taken.push([m.index, m.index + m[0].length]);
    }
  }

  // Chinese heads; the modifier is the run of Han characters before the head, after the last determiner.
  for (const m of c.text.matchAll(ZH_HEAD)) {
    if (overlaps(m.index, m.index + m[0].length)) continue;
    let s = m.index;
    while (s > 0 && /\p{Script=Han}/u.test(c.text[s - 1]) && m.index - s < 4) s -= 1;
    let pre = c.text.slice(s, m.index);
    const cut = [...pre.matchAll(ZH_DETERMINER)].pop();
    if (cut) pre = pre.slice(cut.index + cut[0].length);
    const headOf = m[0].includes("錐") ? "CONE" : m[0].includes("柱") ? "CYLINDER" : m[0].startsWith("橢") ? "ELLIPSOID"
      : m[0] === "立方體" || m[0] === "正方體" ? "CUBE" : m[0] === "長方體" ? "CUBOID" : m[0] === "球體" ? "BALL" : "SPHERE"; // 3B decision E: 球體 is a solid
    const startAt = m.index - pre.length;
    found.push({ lang: "zh", head: headOf, headText: m[0], modifiers: pre ? [pre] : [], compound: null, term: `${pre}${m[0]}`,
      start: startAt, headStart: m.index, end: m.index + m[0].length });
    taken.push([startAt, m.index + m[0].length]);
  }

  return found.sort((a, b) => a.start - b.start).map((f, k) => ({ ...f, clause: ci, index: k,
    absStart: c.offset + f.start, absHeadStart: c.offset + f.headStart, absEnd: c.offset + f.end }));
}

/** "K is a", "Let C be the", "K is not a", "C denotes the" immediately before a mention. */
const COPULA_BEFORE = /(?:^|[\s,(])(let\s+|suppose\s+|assume\s+|if\s+)?([A-Z](?:_?\d+)?|[α-ωΑ-Ω])\s+(be|is|denotes?)\s+(not\s+)?(?:a\s+|an\s+|the\s+)?$/iu;

const ATTACHED = /^\s*(?:,|，|的|of\b|with\b|having\b|has\b|have\b|whose\b|is\s+(?:centered|centred|located)\b|centered\b|centred\b|located\b|embedded\b|in\s+(?:R|ℝ|three|3)|中心|半徑|直徑|高|頂點|底|尺寸|半軸|邊長)/i;

function unitAfter(s) {
  const m = /^\s*([A-Za-zµμÅ][A-Za-z\-]*)/.exec(s);
  if (!m || UNIT_STOP.has(m[1].toLowerCase())) return null;
  return m[1];
}

function unitRecord(text) {
  if (!text) return { unit_text: null, unit: "NOT_STATED" };
  return { unit_text: text, unit: LENGTH_UNITS[text] ?? LENGTH_UNITS[text.toLowerCase()] ?? "UNRECOGNIZED" };
}

/**
 * What "is not a <predicate>" denies (3A.2 §2). Validity words target buildability; a shape or body
 * word targets the type; anything else is recorded with no effect.
 */
const VALIDITY_WORDS = /\b(?:valid|well[- ]defined|admissible|legitimate|realizable|realisable|constructible|possible|allowed|proper)\b/i;
const TYPE_WORDS = /\b(?:solid|sphere|cone|cube|cuboid|cylinder|ellipsoid|ball|spheroid|box|shape|body|manifold|orbit)s?\b/i;
function negationTarget(predicate) {
  if (VALIDITY_WORDS.test(predicate)) return { negation_target: NEGATION_TARGET.VALIDITY };
  const head = /\b(sphere|cone|cube|cuboid|cylinder|ellipsoid|ball|spheroid|box|manifold|orbit)s?\b/i.exec(predicate);
  // 3B decision A: "is not a solid" negates the property SOLID (the gate compares it with the primitive's own dimension).
  const solid = /\bsolids?\b/i.test(predicate) ? "SOLID" : null;
  if (TYPE_WORDS.test(predicate)) return { negation_target: NEGATION_TARGET.TYPE, predicate_head: head ? HEAD_WORDS[head[1].toLowerCase()] : solid };
  return { negation_target: NEGATION_TARGET.OTHER };
}

/** Parameters, positions, ambient-space statements and properties in an attached region. */
function readRegion(region, regionOffset, context) {
  const found = [];
  const consumed = [];
  const free = (a, b) => !consumed.some(([s, e]) => a < e && s < b);
  const named = [
    ["radius", String.raw`\b(?:base\s+)?radius\b(?:\s+(?:of|is|equal\s+to))?(?:\s+[a-zA-Z](?=\s*=))?\s*(?:=|:)?\s*(${NUM})`],
    ["diameter", String.raw`\bdiameter\b(?:\s+(?:of|is|equal\s+to))?(?:\s+[a-zA-Z](?=\s*=))?\s*(?:=|:)?\s*(${NUM})`],
    ["height", String.raw`\bheight\b(?:\s+(?:of|is|equal\s+to))?(?:\s+[a-zA-Z](?=\s*=))?\s*(?:=|:)?\s*(${NUM})`],
    ["side", String.raw`\b(?:side|edge)(?:\s+length)?\b(?:\s+(?:of|is|equal\s+to))?(?:\s+[a-zA-Z](?=\s*=))?\s*(?:=|:)?\s*(${NUM})`],
    // "半徑 r = 4" names the parameter and gives its symbol, like "radius r = 4".
    ["radius", String.raw`半徑(?:\s*[a-zA-Z](?=\s*=))?\s*(?:為|是|=|:)?\s*(${NUM})`],
    ["diameter", String.raw`直徑(?:\s*[a-zA-Z](?=\s*=))?\s*(?:為|是|=|:)?\s*(${NUM})`],
    ["height", String.raw`高(?:度)?(?:\s*[a-zA-Z](?=\s*=))?\s*(?:為|是|=|:)?\s*(${NUM})`],
    ["side", String.raw`邊長(?:\s*[a-zA-Z](?=\s*=))?\s*(?:為|是|=|:)?\s*(${NUM})`],
  ];
  for (const [name, pattern] of named) {
    for (const m of region.matchAll(new RegExp(pattern, "gi"))) {
      const at = m.index, stop = m.index + m[0].length;
      if (!free(at, stop)) continue;
      consumed.push([at, stop]);
      const u = unitAfter(region.slice(stop));
      found.push({ kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.STATED, name, value: num(m[1]), ...unitRecord(u),
        text: m[0] + (u ? ` ${u}` : ""), start: regionOffset + at, end: regionOffset + stop + (u ? u.length + 1 : 0) });
    }
  }
  // "radius r" (no value): the source states the relation and names its symbol (3A.2 LOCAL_DEFINITION anchor).
  for (const m of region.matchAll(/\b(?:base\s+)?(radius|diameter|height|side(?:\s+length)?|edge)\s+([a-z])\b(?!\s*=)/gi)) {
    const name = /^side|^edge/i.test(m[1]) ? "side" : m[1].toLowerCase();
    found.push({ kind: CLAIM_KIND.DEFINITION, origin: ORIGIN.STATED, defines_symbol: m[2], as_parameter: name, as: m[1].toLowerCase(),
      text: m[0], start: regionOffset + m.index, end: regionOffset + m.index + m[0].length });
  }
  // Symbol assignments, including chains ("a = b = 2"). An assignment is a STATED equation; what the symbol
  // MEANS is not decided here (3A.2: symbol meaning is local, and needs a referent, a definition or a schema).
  // The old convention record (r → radius, a PCS_ASSUMPTION that is never evidence) is kept for r, h, d, s.
  const SYMBOL_PARAM = { r: "radius", h: "height", d: "diameter", s: "side" };
  // 3B decision B: a tuple assignment "(a, b, c) = (3, 2, 1)" is three STATED symbol assignments, and nothing more.
  for (const m of region.matchAll(new RegExp(String.raw`\(\s*([a-z])\s*,\s*([a-z])\s*,\s*([a-z])\s*\)\s*=\s*${TRIPLE}`, "g"))) {
    const at = m.index, stop = m.index + m[0].length;
    if (!free(at, stop)) continue;
    consumed.push([at, stop]);
    for (let i = 0; i < 3; i += 1) {
      found.push({ kind: CLAIM_KIND.EQUATION, origin: ORIGIN.STATED, text: m[0], symbol: m[1 + i], symbols: [m[1 + i]], value: num(m[4 + i]), unit_text: null, unit: "NOT_STATED",
        tuple: true, start: regionOffset + at, end: regionOffset + stop });
    }
  }
  for (const m of region.matchAll(new RegExp(String.raw`(?:^|[^\w])((?:[a-z]\s*=\s*)+)(${NUM})`, "g"))) {
    const symbols = [...m[1].matchAll(/[a-z]/g)].map((x) => x[0]);
    const at = m.index + m[0].indexOf(m[1]), stop = m.index + m[0].length;
    if (!free(at, stop)) continue;
    consumed.push([at, stop]);
    const u = unitAfter(region.slice(stop));
    if (symbols.length === 1 && SYMBOL_PARAM[symbols[0]]) {
      found.push({ kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.PCS_ASSUMPTION, method: "SYMBOL_CONVENTION", name: SYMBOL_PARAM[symbols[0]], symbol: symbols[0],
        value: num(m[2]), ...unitRecord(u), text: m[0].trim(), start: regionOffset + at, end: regionOffset + stop });
    }
    found.push({ kind: CLAIM_KIND.EQUATION, origin: ORIGIN.STATED, text: m[0].trim(), symbol: symbols[0], symbols, value: num(m[2]), ...unitRecord(u),
      start: regionOffset + at, end: regionOffset + stop });
  }
  const tuple = new RegExp(String.raw`(\bsemi-?axes\b|\bdimensions\b|\bsize\b|\bside\s+lengths\b|半軸|尺寸|邊長)[^()\d]{0,12}${TRIPLE}`, "i").exec(region);
  if (tuple) {
    const name = /semi|半軸/i.test(tuple[1]) ? "semi_axes" : "sides";
    found.push({ kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.STATED, name, value: [num(tuple[2]), num(tuple[3]), num(tuple[4])],
      ...unitRecord(null), text: tuple[0], start: regionOffset + tuple.index, end: regionOffset + tuple.index + tuple[0].length });
  }
  const times = new RegExp(String.raw`(${NUM})\s*[×xX*]\s*(${NUM})\s*[×xX*]\s*(${NUM})`).exec(region);
  if (times && !tuple) {
    const u = unitAfter(region.slice(times.index + times[0].length));
    found.push({ kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.STATED, name: "sides", value: [num(times[1]), num(times[2]), num(times[3])],
      ...unitRecord(u), text: times[0], start: regionOffset + times.index, end: regionOffset + times.index + times[0].length });
  }
  const positions = [
    ["BASE_CENTER", String.raw`\bbase\s+(?:is\s+)?cent(?:er|re)(?:ed|d)?(?:\s+(?:at|on))?\s*${TRIPLE}`],
    ["APEX", String.raw`\b(?:apex|vertex|tip)\b(?:\s+(?:is|at|located))*\s*(?:at\s*)?${TRIPLE}`],
    ["CENTER", String.raw`(?<!base\s)(?<!base\s+is\s)\bcent(?:er|re)(?:ed|d)?(?:\s+(?:at|on))?\s*(?:=|:)?\s*${TRIPLE}`],
    ["BASE_CENTER", String.raw`底面?中心(?:在|於|位於)?\s*${TRIPLE}`],
    ["APEX", String.raw`(?:頂點|錐頂)(?:在|於|位於)?\s*${TRIPLE}`],
    ["CENTER", String.raw`(?<!底面?)中心(?:在|於|位於)?\s*${TRIPLE}`],
  ];
  for (const [role, pattern] of positions) {
    const m = new RegExp(pattern, "i").exec(region);
    if (m) found.push({ kind: CLAIM_KIND.POSITION, origin: ORIGIN.STATED, role, value: [num(m[1]), num(m[2]), num(m[3])], text: m[0], start: regionOffset + m.index, end: regionOffset + m.index + m[0].length });
  }
  const origin = /\b(?:cent(?:er|re)d?\s+)?at\s+the\s+origin\b|(?:中心(?:在|於|位於)?|位於)原點/i.exec(region);
  if (origin && !found.some((f) => f.kind === CLAIM_KIND.POSITION && f.role === "CENTER")) {
    found.push({ kind: CLAIM_KIND.POSITION, origin: ORIGIN.STATED, role: "CENTER", value: [0, 0, 0], text: origin[0], start: regionOffset + origin.index, end: regionOffset + origin.index + origin[0].length });
  }
  const ambient = /\bin\s+(?:R\s*\^\s*3\b|ℝ\s*\^?\s*3|ℝ³|three-dimensional\s+(?:Euclidean\s+)?space|3D\s+space|Euclidean\s+3-space)/i.exec(region);
  if (ambient) found.push({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, property: "AMBIENT_R3", text: ambient[0], start: regionOffset + ambient.index, end: regionOffset + ambient.index + ambient[0].length });
  // 3A.2: the ambient dimension as a number, for any k ("embedded in R^4"). A renderer's dimension is never read here.
  const ambientK = /\b(?:in|into)\s+(?:R|ℝ)\s*(?:\^\s*\{?\s*(\d+|[nk])\s*\}?|([²³⁴⁵ⁿ]))/i.exec(region);
  if (ambientK) {
    found.push({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, property: "AMBIENT_DIMENSION", value: kOf(ambientK[1] ?? ambientK[2]),
      text: ambientK[0], start: regionOffset + ambientK.index, end: regionOffset + ambientK.index + ambientK[0].length });
  } else if (ambient) {
    found.push({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, property: "AMBIENT_DIMENSION", value: "3", text: ambient[0], start: regionOffset + ambient.index, end: regionOffset + ambient.index + ambient[0].length });
  }
  return found;
}

/**
 * Extract mentions, referents and claims.
 * `ablate` is for tests only: it switches off one extraction rule so that a
 * test can show the rule is what produces a result. Production never passes it.
 */
export function extractSemantics(text, { ablate = [] } = {}) {
  const off = new Set(ablate);
  const source = typeof text === "string" ? text : "";
  const cs = clauses(source);
  const claims = [];
  const referents = [];
  const bySymbol = new Map();
  let claimSeq = 0;
  const addClaim = (spec) => { const c = makeClaim({ id: `claim-${++claimSeq}`, ...spec }); claims.push(c); return c; };
  const span = (start, end) => ({ start, end, text: source.slice(start, end) });
  const newReferent = (fields) => { const r = { id: `referent-${referents.length + 1}`, symbol: null, mentions: [], claim_ids: [], ...fields }; referents.push(r); return r; };
  const allMentions = [];

  cs.forEach((c, ci) => {
    const scope = clauseScope(c);
    const cannot = /\b(?:cannot|can\s*not|impossible)\b/i.test(c.text);
    const mentions = clauseMentions(c, ci, off);
    const directive = /\b(?:represents?|is\s+represented\s+(?:by|as)|we\s+represent)\b/i;

    mentions.forEach((m, mi) => {
      const before = c.text.slice(mi === 0 ? 0 : mentions[mi - 1].end, m.start);
      const cop = COPULA_BEFORE.exec(before);
      const copSymbol = cop ? cop[2] : null;
      const negated = Boolean(cop && cop[4]);
      const definitional = Boolean(cop && (/^let/i.test(cop[1] || "") || /^(be|denotes?)$/i.test(cop[3])) && !/^suppose|^assume|^if/i.test(cop[1] || ""));
      const symbol = m.symbol ?? copSymbol;

      let referent = symbol && bySymbol.get(symbol);
      if (!referent) {
        referent = newReferent({ symbol: symbol ?? null, scope, intro_clause: ci });
        if (symbol) bySymbol.set(symbol, referent);
      }
      const mention = { ...m, referent: referent.id, via: m.symbol ? "SYMBOL" : cop ? (definitional ? "DEFINITION" : "COPULA") : "INTRODUCTION",
        polarity: negated ? POLARITY.NEGATED : POLARITY.AFFIRMED, scope };
      referent.mentions.push(mention);
      allMentions.push(mention);
      const term = addClaim({ kind: CLAIM_KIND.TERM, origin: ORIGIN.STATED, subject: referent.id, scope,
        payload: { term: m.term, head: m.head, modifiers: m.modifiers, compound: m.compound, notation: m.notation, lang: m.lang },
        span: span(m.absStart, m.absEnd) });
      referent.claim_ids.push(term.id);
      if (cop) {
        const t = addClaim({ kind: definitional ? CLAIM_KIND.DEFINITION : CLAIM_KIND.TYPE, origin: ORIGIN.STATED, subject: referent.id,
          scope, polarity: negated ? POLARITY.NEGATED : POLARITY.AFFIRMED,
          payload: { term: m.term, symbol: copSymbol, ...(negated ? { negation_target: NEGATION_TARGET.TYPE, predicate: m.term, predicate_head: m.head } : {}) },
          span: span(c.offset + m.start - cop[0].length, m.absEnd) });
        referent.claim_ids.push(t.id);
      }
      // "unit" fixes a size by definition of the word.
      if (m.modifiers.includes("unit")) {
        const name = m.head === "CUBE" ? "side" : "radius";
        const d = addClaim({ kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.DERIVED, method: "UNIT_MODIFIER", inputs: [term.id], subject: referent.id,
          scope, payload: { name, value: 1, unit_text: null, unit: "NOT_STATED" }, span: null });
        referent.claim_ids.push(d.id);
      }
      // "closed three-dimensional manifold": the dimension belongs to this object, not to the document.
      for (const mod of m.modifiers) {
        const dm = /^(\d+|n|k|one|two|three|four|five)-dimensional$/.exec(mod);
        if (dm) {
          const r = addClaim({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, subject: referent.id, scope,
            payload: { property: "INTRINSIC_DIMENSION", value: kOf(dm[1]) }, span: span(m.absStart, m.absEnd) });
          referent.claim_ids.push(r.id);
        }
      }
      if (m.head === "MANIFOLD") {
        const mods = m.modifiers.join(" ");
        for (const [phrase, prop] of Object.entries(REGISTRY.manifold.properties)) {
          if (new RegExp(`\\b${phrase}\\b`).test(mods) && !(prop === "CONNECTED" && /\bsimply connected\b/.test(mods))) {
            const r = addClaim({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, subject: referent.id, scope,
              payload: { property: prop }, span: span(m.absStart, m.absEnd) });
            referent.claim_ids.push(r.id);
          }
        }
      }

      const regionEnd = mi + 1 < mentions.length ? mentions[mi + 1].start : c.text.length;
      const region = c.text.slice(m.end, regionEnd);
      const attached = off.has("PARAMETER_ATTACHMENT") || ATTACHED.test(region);
      if (attached) {
        for (const f of readRegion(region, c.offset + m.end, m)) {
          // Inside "K is not a … with radius 2" or "… cannot both be true" the parameters are not asserted either.
          const polarity = (negated || cannot) && f.kind === CLAIM_KIND.PARAMETER ? POLARITY.NEGATED : POLARITY.AFFIRMED;
          const target = polarity === POLARITY.NEGATED ? { negation_target: negated ? NEGATION_TARGET.TYPE : NEGATION_TARGET.PARAMETER } : {};
          const claim = addClaim({ kind: f.kind, origin: f.origin, method: f.method ?? null, subject: f.kind === CLAIM_KIND.EQUATION ? null : referent.id,
            scope, polarity, payload: { ...f, kind: undefined, origin: undefined, method: undefined, start: undefined, end: undefined, text: undefined, ...target,
              ...(f.kind === CLAIM_KIND.EQUATION ? { attached_to: referent.id, clause: ci } : {}) },
            span: f.origin === ORIGIN.STATED || f.kind === CLAIM_KIND.PARAMETER ? span(f.start, f.end) : null });
          // An equation is not ABOUT the referent (subject stays null); it is attached to it by locality only.
          if (claim.subject || f.kind === CLAIM_KIND.EQUATION) referent.claim_ids.push(claim.id);
        }
      }
      if (directive.test(region.slice(0, 40))) {
        const r = addClaim({ kind: CLAIM_KIND.REPRESENTATION_DIRECTIVE, origin: ORIGIN.STATED, subject: referent.id, scope,
          payload: { text: region.trim().slice(0, 80) }, span: span(c.offset + m.end, c.offset + regionEnd) });
        referent.claim_ids.push(r.id);
      }
      // "A cylinder … is not a valid solid": a negated predicate about this referent, with its target (3A.2).
      const neg = /^\s*[^.;]*?\bis\s+not\s+(?:a|an)\s+([\p{L}\s\-]+?)\s*[.;。]?\s*$/iu.exec(region);
      if (neg && !mentions.slice(mi + 1).length) {
        const predicate = neg[1].trim();
        const r = addClaim({ kind: CLAIM_KIND.TYPE, origin: ORIGIN.STATED, subject: referent.id, scope, polarity: POLARITY.NEGATED,
          payload: { predicate, ...negationTarget(predicate) }, span: span(c.offset + m.end, c.offset + regionEnd) });
        referent.claim_ids.push(r.id);
      }
    });

    // Free-standing symbol definitions ("where r is the radial coordinate"). Their scope is this clause only (3A.2 §5).
    for (const dm of c.text.matchAll(/(?:^|[\s,(])([a-z])\s+(?:is|denotes|stands\s+for)\s+(?:the\s+|a\s+|an\s+)?([\p{L}][\p{L}\s\-]*?)(?=\s*(?:[,.;)]|$|\s+of\b))/gu)) {
      const as = dm[2].trim().toLowerCase();
      const param = /^(?:base\s+)?radius$/.test(as) ? "radius" : /^diameter$/.test(as) ? "diameter" : /^height$/.test(as) ? "height" : /^(?:side|edge)(?:\s+length)?$/.test(as) ? "side" : null;
      const at = dm.index + dm[0].indexOf(dm[1]);
      addClaim({ kind: CLAIM_KIND.DEFINITION, origin: ORIGIN.STATED, subject: null, scope,
        payload: { defines_symbol: dm[1], as, as_parameter: param, clause: ci }, span: span(c.offset + at, c.offset + dm.index + dm[0].length) });
    }

    // Bare symbols as subjects: "S has radius 2.", "M is not simply connected."
    for (const [symbol, referent] of bySymbol) {
      const re = new RegExp(String.raw`(?:^|[\s,(])${symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\s+(?=(?:has|have|is|with)\b)`, "gu");
      for (const sm of c.text.matchAll(re)) {
        const at = sm.index + sm[0].length;
        if (mentions.some((m) => at >= m.start && at <= m.end + 1)) continue;
        if (mentions.some((m) => m.start >= at && COPULA_BEFORE.test(c.text.slice(sm.index, m.start)))) continue;
        const nextM = mentions.find((m) => m.start > at);
        const region = c.text.slice(at, nextM ? nextM.start : c.text.length);
        referent.mentions.push({ lang: "en", head: null, term: symbol, symbol, via: "SYMBOL_SUBJECT", clause: ci, absStart: c.offset + sm.index, absEnd: c.offset + at, scope, polarity: POLARITY.AFFIRMED });
        for (const f of readRegion(region, c.offset + at, null)) {
          const negatedParam = cannot && f.kind === CLAIM_KIND.PARAMETER;
          const claim = addClaim({ kind: f.kind, origin: f.origin, method: f.method ?? null, subject: f.kind === CLAIM_KIND.EQUATION ? null : referent.id, scope,
            polarity: negatedParam ? POLARITY.NEGATED : POLARITY.AFFIRMED,
            payload: { ...f, kind: undefined, origin: undefined, method: undefined, start: undefined, end: undefined, text: undefined,
              ...(negatedParam ? { negation_target: NEGATION_TARGET.PARAMETER } : {}),
              ...(f.kind === CLAIM_KIND.EQUATION ? { attached_to: referent.id, clause: ci } : {}) },
            span: f.origin === ORIGIN.STATED || f.kind === CLAIM_KIND.PARAMETER ? span(f.start, f.end) : null });
          if (claim.subject || f.kind === CLAIM_KIND.EQUATION) referent.claim_ids.push(claim.id);
        }
        const prop = /^\s*is\s+(not\s+)?simply[- ]connected\b/i.exec(region);
        if (prop) {
          const claim = addClaim({ kind: CLAIM_KIND.RELATION, origin: ORIGIN.STATED, subject: referent.id, scope,
            polarity: prop[1] ? POLARITY.NEGATED : POLARITY.AFFIRMED, payload: { property: "SIMPLY_CONNECTED" }, span: span(c.offset + at, c.offset + at + prop[0].length) });
          referent.claim_ids.push(claim.id);
        }
      }
    }
  });

  // Test-only ablation: the old binder's value-based deduplication (same term, same numbers, units ignored).
  let finalReferents = referents;
  if (off.has("MENTION_IS_OBJECT")) {
    const seen = new Map();
    finalReferents = [];
    for (const r of referents) {
      const params = r.claim_ids.map((id) => claims.find((c) => c.id === id)).filter((c) => c.kind === CLAIM_KIND.PARAMETER).map((c) => c.payload.value);
      const key = JSON.stringify([r.mentions[0]?.term, params]);
      if (!r.symbol && seen.has(key)) { const keep = seen.get(key); keep.mentions.push(...r.mentions); keep.claim_ids.push(...r.claim_ids); continue; }
      seen.set(key, r); finalReferents.push(r);
    }
  }

  return deepFreeze({ extractor_version: EXTRACTOR_VERSION, clauses: cs.length, mentions: allMentions, referents: finalReferents, claims });
}
