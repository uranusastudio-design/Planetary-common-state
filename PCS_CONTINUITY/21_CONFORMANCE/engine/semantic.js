// Evidence-state semantic conformance for derived artifacts.
// A norm without a verifier does not exist in front of a RAG pipeline.

const FORBIDDEN_DRIFT = {
  HYPOTHESIS: ["FACT", "ESTABLISHED", "ESTABLISHED MODEL", "PROVEN", "VALIDATED", "CONFIRMED"],
  SUPPORTED: ["PROVEN", "VALIDATED", "ESTABLISHED", "FACT", "CONFIRMED"],
  PARTIALLY_SUPPORTED: ["SUPPORTED", "VALIDATED", "PROVEN", "FACT"],
  UNRESOLVED: ["FACT", "FAILED", "REFUTED", "ESTABLISHED", "SETTLED"],
  NEEDS_VERIFICATION: ["VERIFIED", "VALIDATED", "FACT"],
  OBSERVATION: ["HYPOTHESIS", "MECHANISM", "CAUSE"],
  NOT_APPLICABLE: ["ZERO"],
  TESTED: ["VALIDATED", "PROVEN"],
};

const VALUE_DRIFT = [
  { from: /\bNOT[_ ]MEASURED\b/i, to: /\b(zero|0)\b/i, label: "NOT_MEASURED->ZERO" },
  { from: /\bUNKNOWN\b/i, to: /\b(zero|0)\b/i, label: "UNKNOWN->ZERO" },
  { from: /\bCORRELATION\b/i, to: /\b(mechanism|causes?|because)\b/i, label: "CORRELATION->MECHANISM" },
];

/**
 * Compare what a derived artifact asserts about each claim against the ledger.
 * @param {{claim_id:string, asserted_state?:string, text?:string}[]} citations
 * @param {Map<string,string>} ledger claim_id -> canonical state
 */
export function verifySemanticConformance(citations, ledger) {
  const violations = [];
  for (const c of citations) {
    const canonical = ledger.get(c.claim_id);
    if (!canonical) { violations.push({ claim_id: c.claim_id, kind: "UNKNOWN_CLAIM" }); continue; }

    if (c.asserted_state && c.asserted_state !== canonical) {
      violations.push({ claim_id: c.claim_id, kind: "STATE_MISMATCH", canonical, asserted: c.asserted_state });
      continue;
    }
    const text = (c.text ?? "").toUpperCase();
    for (const bad of FORBIDDEN_DRIFT[canonical] ?? []) {
      if (text.includes(bad)) {
        violations.push({ claim_id: c.claim_id, kind: "SEMANTIC_ESCALATION", canonical, drifted_to: bad });
        break;
      }
    }
    for (const rule of VALUE_DRIFT) {
      if (rule.from.test(canonical) && rule.to.test(c.text ?? "")) {
        violations.push({ claim_id: c.claim_id, kind: "VALUE_DRIFT", rule: rule.label });
      }
    }
  }
  return { conformant: violations.length === 0, violations, verdict: violations.length ? "FAIL" : "PASS" };
}

/** Derived work must never silently enter AUTHOR_ORIGINALS. */
export function checkDerivedWorkPlacement(artifact) {
  const intoOriginals = (artifact.path ?? "").includes("01_AUTHOR_ORIGINALS");
  const isDerived = artifact.is_derived === true || artifact.origin === "AI_GENERATED";
  if (intoOriginals && isDerived) {
    return { ok: false, reason: "DERIVED_WORK_INTO_AUTHOR_ORIGINALS" };
  }
  if (isDerived) {
    for (const f of ["origin", "author_attribution", "is_derived"]) {
      if (artifact[f] == null) return { ok: false, reason: `MISSING_DERIVED_METADATA:${f}` };
    }
    if (artifact.author_attribution !== "NONE") return { ok: false, reason: "DERIVED_WORK_ATTRIBUTED_TO_AUTHOR" };
    if (artifact.human_reviewed === true) return { ok: false, reason: "HUMAN_REVIEWED_BOOLEAN_FORBIDDEN" };
  }
  return { ok: true };
}
