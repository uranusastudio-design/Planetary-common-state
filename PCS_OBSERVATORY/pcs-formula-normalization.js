/**
 * pcs-formula-normalization.js — PHASE 12.3A · TASK 1
 *
 * Why this module exists, in one number: comparing the Observatory's 52
 * reference entries against the 44-entry canonical bundle produced **zero**
 * expression-level matches. Not because the physics differs — because one
 * side writes `F = ma` and the other writes `F_net = dp/dt`, one in LaTeX and
 * one in plain text. The old comparison squashed a string and asked whether
 * two squashed strings were equal, which can only ever answer one of the six
 * questions below, and answers the other five by accident.
 *
 * So the six are separated, and each one has to be earned:
 *
 *   STRING_IDENTICAL            the same characters
 *   SYNTACTIC_STRUCTURE_MATCH   the same notation-normalised token structure
 *   MATHEMATICALLY_EQUIVALENT   the same statement, by a NAMED rewrite rule
 *   EQUIVALENT_UNDER_CONDITION  the same statement ONLY under a stated condition
 *   PHYSICAL_SEMANTICS_MATCH    the symbols denote the same quantities
 *   UNDECIDABLE                 PCS cannot tell — the default, and not a failure
 *
 * The rule that shapes everything here, from the directive:
 *
 *   不得把 F=ma 與 F=dp/dt 無條件合併
 *
 * They are related and they are not the same statement. `F = ma` holds when
 * mass is constant; `F = dp/dt` is the general one. A comparator that returns
 * MATHEMATICALLY_EQUIVALENT for that pair has thrown away the condition, and
 * the condition is the physics. It is reported as EQUIVALENT_UNDER_CONDITION
 * with the condition attached, or not at all.
 *
 * Three things this module may never do:
 *   - it never changes a canonical id or a verification status;
 *   - it never promotes a verdict because two names agree;
 *   - it never infers a conditional equivalence. Those are declared, by hand,
 *     each with the condition written out, and an undeclared pair is
 *     UNDECIDABLE no matter how similar it looks.
 */

const freeze = Object.freeze;

export const COMPARISON = freeze({
  STRING_IDENTICAL: "STRING_IDENTICAL",
  SYNTACTIC_STRUCTURE_MATCH: "SYNTACTIC_STRUCTURE_MATCH",
  MATHEMATICALLY_EQUIVALENT: "MATHEMATICALLY_EQUIVALENT",
  EQUIVALENT_UNDER_CONDITION: "EQUIVALENT_UNDER_CONDITION",
  PHYSICAL_SEMANTICS_MATCH: "PHYSICAL_SEMANTICS_MATCH",
  UNDECIDABLE: "UNDECIDABLE",
});

/** What each verdict is, and — the part that matters — what it is not. */
export const COMPARISON_MEANING = freeze({
  STRING_IDENTICAL: freeze({
    says: "兩邊是同一串字元",
    doesNotSay: "同一串字元不保證同一個意思 —— 符號可以在兩篇論文裡指不同的量",
  }),
  SYNTACTIC_STRUCTURE_MATCH: freeze({
    says: "把寫法差異正規化之後,兩邊的符號與運算結構相同",
    doesNotSay: "結構相同不是數學等價;它只說兩邊長得一樣",
  }),
  MATHEMATICALLY_EQUIVALENT: freeze({
    says: "兩邊是同一個陳述,差別只在一條具名的重寫規則",
    doesNotSay: "不含任何需要附帶條件才成立的改寫",
  }),
  EQUIVALENT_UNDER_CONDITION: freeze({
    says: "兩邊在一個明確寫出的條件下才是同一個陳述",
    doesNotSay: "條件不成立時它們不是同一回事;這個判定不得被簡化成『等價』",
  }),
  PHYSICAL_SEMANTICS_MATCH: freeze({
    says: "兩邊宣告的符號指向同一組物理量",
    doesNotSay: "量相同不代表式子相同,也不代表適用範圍相同",
  }),
  UNDECIDABLE: freeze({
    says: "PCS 判不出來",
    doesNotSay: "判不出來不等於不同,也不等於相同 —— 它是 PCS 的能力邊界,不是結論",
  }),
});

/**
 * Notation normalisation.
 *
 * One spelling per mark, nothing else. It does not reorder, does not cancel,
 * does not simplify: every one of those would be a mathematical step wearing a
 * formatting step's clothes.
 */
export function normaliseNotation(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/\\mathbf\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\vec\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\left|\\right/g, "")
    .replace(/\\partial/g, "∂").replace(/\\nabla/g, "∇").replace(/\\hbar/g, "ℏ")
    .replace(/\\mu/g, "μ").replace(/\\nu/g, "ν").replace(/\\rho/g, "ρ")
    .replace(/\\psi/g, "ψ").replace(/\\gamma/g, "γ").replace(/\\Lambda/g, "Λ")
    .replace(/\\alpha/g, "α").replace(/\\beta/g, "β").replace(/\\epsilon/g, "ε")
    .replace(/\\kappa/g, "κ").replace(/\\sigma/g, "σ").replace(/\\omega/g, "ω")
    .replace(/\\pi/g, "π").replace(/\\theta/g, "θ").replace(/\\phi/g, "φ")
    /*
     * 向量算子:每一族映到自己的字元,不要全部倒進 `*`。
     *
     * 原本這裡是 `.replace(/\\cdot|\\times/g, "*")`,一行裡有兩個錯:
     *
     *   一、LaTeX 與 Unicode 不一致。`\cdot` 變成 `*`,而 Unicode 的 `·`
     *       原樣留著。於是 `\nabla \cdot \mathbf{u} = 0` 正規化成 `∇*u=0`,
     *       語料裡的 `∇ · u = 0` 正規化成 `∇·u=0` —— 同一條式子,兩種輸出,
     *       永遠對不上。去重因此會把已知的公式當成新的。
     *
     *   二、點積與叉積被折成同一個符號。`∇·B`(散度)與 `∇×E`(旋度)
     *       正規化後都是 `∇*…`,那是**假的相同**。先前做表示層時,法拉第
     *       定律的旋度就是這樣被畫成了散度。
     *
     * 第一個錯讓系統多收,第二個錯讓系統錯認。後者嚴重得多:多收的東西會
     * 進待審區被人看到,錯認的東西從此沒有人再看一眼。
     */
    .replace(/\\cdot|⋅/g, "·")
    .replace(/\\times/g, "×")
    .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/[‐-―−–—]/g, "-")
    .replace(/[_^]\{([^{}]+)\}/g, "_$1")
    .replace(/\{|\}/g, "")
    .replace(/\\/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * A token structure: the shape of the statement, with symbol names kept.
 *
 * Names are kept on purpose. Dropping them would make `E = mc^2` and
 * `F = ma^2` the same shape, and "same shape" would stop meaning anything.
 */
export function tokenStructure(text) {
  const n = normaliseNotation(text);
  if (!n) return null;
  const sides = n.split("=");
  if (sides.length !== 2) return freeze({ relation: null, sides: freeze([n]), operators: freeze(operatorsOf(n)) });
  return freeze({
    relation: "EQUALITY",
    sides: freeze(sides.map((s) => s)),
    operators: freeze(operatorsOf(n)),
  });
}

const operatorsOf = (n) => {
  const ops = [];
  for (const [re, name] of [[/\+/, "SUM"], [/-/, "DIFFERENCE"], [/\*/, "PRODUCT"],
    [/\//, "QUOTIENT"], [/∂/, "PARTIAL_DERIVATIVE"], [/∇/, "DEL"], [/\^/, "POWER"]]) {
    if (re.test(n)) ops.push(name);
  }
  return ops.sort();
};

/**
 * Named rewrite rules for MATHEMATICALLY_EQUIVALENT.
 *
 * Each one is unconditional: it holds for every reading of the symbols. Any
 * rule that needs a premise belongs in CONDITIONAL_EQUIVALENCE instead, and
 * the separation between those two tables is the whole point of this module.
 */
export const REWRITE_RULES = freeze([
  freeze({
    id: "EQUALITY_SYMMETRY",
    says: "a = b 與 b = a 是同一個陳述",
    apply: (s) => (s.relation === "EQUALITY" ? [s.sides[1], s.sides[0]].join("=") : null),
  }),
]);

/**
 * Declared conditional equivalences.
 *
 * Hand-written, one at a time, each carrying the condition in words. Nothing
 * is inferred into this table — an undeclared pair stays UNDECIDABLE however
 * similar it looks, because guessing here is exactly how a condition gets
 * lost.
 */
export const CONDITIONAL_EQUIVALENCE = freeze([
  freeze({
    id: "NEWTON_SECOND_CONSTANT_MASS",
    a: "f=ma",
    b: "f=dp/dt",
    condition: "質量固定 · mass is constant",
    generalSide: "b",
    note: "F = dp/dt 是一般式;F = ma 是它在質量固定時的形式。兩者不得無條件合併。",
    declaredBy: "PCS directive 12.3A, 由人寫入",
  }),
]);

const sameSet = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Compare two expressions and return exactly one verdict, with its evidence.
 *
 * `semantics` is optional and must be supplied, never guessed: a map from
 * symbol to the quantity it denotes, for each side. Without it the physical
 * question is not asked at all, which is why most real comparisons stop at
 * UNDECIDABLE.
 */
export function compare(aRaw, bRaw, { semanticsA = null, semanticsB = null } = {}) {
  const evidence = [];
  const verdict = (v, extra = {}) => freeze({
    kind: "FORMULA_COMPARISON",
    verdict: v,
    says: COMPARISON_MEANING[v].says,
    doesNotSay: COMPARISON_MEANING[v].doesNotSay,
    evidence: freeze([...evidence]),
    a: aRaw, b: bRaw,
    ...extra,
  });

  if (typeof aRaw !== "string" || typeof bRaw !== "string" || !aRaw.trim() || !bRaw.trim()) {
    evidence.push("一邊或兩邊沒有可比對的字串");
    return verdict(COMPARISON.UNDECIDABLE);
  }

  if (aRaw.trim() === bRaw.trim()) {
    evidence.push("字元逐一相同");
    return verdict(COMPARISON.STRING_IDENTICAL);
  }

  const na = normaliseNotation(aRaw);
  const nb = normaliseNotation(bRaw);
  const sa = tokenStructure(aRaw);
  const sb = tokenStructure(bRaw);

  if (na === nb) {
    evidence.push("寫法正規化之後字串相同(只統一了符號的拼法,沒有做任何數學步驟)");
    return verdict(COMPARISON.SYNTACTIC_STRUCTURE_MATCH);
  }

  for (const rule of REWRITE_RULES) {
    const rewritten = rule.apply(sa);
    if (rewritten && rewritten === nb) {
      evidence.push(`套用具名規則 ${rule.id}:${rule.says}`);
      return verdict(COMPARISON.MATHEMATICALLY_EQUIVALENT, { rule: rule.id });
    }
  }

  for (const c of CONDITIONAL_EQUIVALENCE) {
    const pair = [na, nb].sort();
    if (sameSet(pair, [c.a, c.b].sort())) {
      evidence.push(`對上已宣告的條件式等價 ${c.id}`);
      evidence.push(`條件:${c.condition}`);
      return verdict(COMPARISON.EQUIVALENT_UNDER_CONDITION, {
        condition: c.condition,
        conditionalRule: c.id,
        note: c.note,
      });
    }
  }

  if (semanticsA && semanticsB) {
    const qa = [...new Set(Object.values(semanticsA))].sort();
    const qb = [...new Set(Object.values(semanticsB))].sort();
    if (qa.length && sameSet(qa, qb)) {
      evidence.push(`兩邊宣告的物理量相同:${qa.join("、")}`);
      evidence.push("但式子本身不同 —— 這不是數學等價");
      return verdict(COMPARISON.PHYSICAL_SEMANTICS_MATCH, { quantities: freeze(qa) });
    }
  }

  if (sa && sb && sa.relation === sb.relation && sameSet(sa.operators, sb.operators)) {
    evidence.push(`關係與運算子集合相同(${sa.operators.join(", ") || "無運算子"}),但符號不同`);
  }
  if (!semanticsA || !semanticsB) {
    evidence.push("沒有宣告符號語意,所以物理層級的問題沒有被問");
  }
  evidence.push("沒有具名規則或已宣告的條件可以把一邊變成另一邊");
  return verdict(COMPARISON.UNDECIDABLE);
}

/** The ordering, so a caller cannot invent a stronger verdict than it earned. */
export const VERDICT_STRENGTH = freeze({
  UNDECIDABLE: 0,
  PHYSICAL_SEMANTICS_MATCH: 1,
  EQUIVALENT_UNDER_CONDITION: 2,
  SYNTACTIC_STRUCTURE_MATCH: 3,
  MATHEMATICALLY_EQUIVALENT: 4,
  STRING_IDENTICAL: 5,
});

/** Merging is refused here rather than left to the caller's judgement. */
export function mayMerge(comparison) {
  return comparison.verdict === COMPARISON.STRING_IDENTICAL
    || comparison.verdict === COMPARISON.MATHEMATICALLY_EQUIVALENT;
}
