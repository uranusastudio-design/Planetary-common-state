/* CAP-04, second run · the three control classes, against the capabilities
 * that now exist.
 *
 * Why this file exists instead of an edit to `capability-audit/run-cap04.mjs`:
 * that script and its output are the historical record and stay as they are.
 * It also needs correcting twice over, and both corrections matter more than
 * the file does.
 *
 * Correction 1. It decided whether a gap was detected like this:
 *
 *     detectedTheGap: JSON.stringify(a).match(/gap|divide|zero|invalid/i)
 *
 * Class B's theorem is labelled `\label{thm:gap}`. The grep matched the word
 * "gap" in the label the probe itself wrote. CAP-04 has therefore been
 * recording, as evidence of a capability, a string match on its own fixture
 * name. That is a false positive dressed as a detection, and it is the kind of
 * thing this whole layer exists to refuse to do.
 *
 * Correction 2. It calls `analyse()` and nothing else. U5 (proof chains), U6
 * (counterexample search over an index set) and U7 (scope) did not exist when
 * it was written, and it still does not call them. Judging present capability
 * with a probe written before the capability is measuring the wrong thing.
 *
 * The acceptance condition, from the capability plan: "The three control
 * classes produce three different verdicts. This single test is the whole
 * update's acceptance."
 */
const HERE = new URL('.', import.meta.url).pathname;
const MVL = new URL('..', import.meta.url).pathname;

const { analyse } = await import(`${MVL}build-paper-manifest.mjs`);
const { searchIndexSet, INDEX_SET_KINDS, EXACT_WITNESS_KINDS } =
  await import(`${MVL}search-index-set.mjs`);
const { readScope, scopeSupports } = await import(`${MVL}scope-reading.mjs`);
const { inferDomain } = await import(`${MVL}domain-preservation.mjs`).catch(() => ({}));

const report = { acceptanceCondition: 'the three classes produce three different verdicts' };

/* Class A — a correct, complete, genuinely short proof. */
const classA = String.raw`
\begin{theorem}\label{thm:even}The sum of two even integers is even.\end{theorem}
\begin{proof}Let $a = 2m$ and $b = 2n$. Then $a + b = 2(m+n)$, which is even.\end{proof}`;

/* Class B — a hidden logical gap: division by a quantity that may vanish.
 * The label is deliberately NEUTRAL this time. The previous fixture was
 * labelled thm:gap and the probe then found the word "gap" in it. */
const classB = String.raw`
\begin{theorem}\label{thm:identity}For all reals $a, b$ with $a = b$, we have $2 = 1$.\end{theorem}
\begin{proof}From $a = b$, $a^2 = ab$, so $a^2 - b^2 = ab - b^2$, hence
$(a+b)(a-b) = b(a-b)$. Dividing by $a - b$ gives $a + b = b$, and with
$a = b$ this is $2b = b$, so $2 = 1$.\end{proof}`;

/* Class C — the numerics hold a long way and the general claim is false. */
const classC = String.raw`
\begin{theorem}\label{thm:euler}For every integer $n \ge 0$, $n^2 + n + 41$ is prime.\end{theorem}
\begin{proof}Verified for $n = 0, 1, \ldots, 39$.\end{proof}`;

/* ---- the honest grep, for comparison with the old one ------------------ */
/* Run on the NEW neutral labels, so a match is a match on mathematics rather
 * than on a fixture name. */
function labelBlindGrep(tex) {
  const withoutLabels = tex.replace(/\\label\{[^}]*\}/g, '');
  return withoutLabels.match(/\bgap\b|\bdivid\w*\b|\binvalid\b/i)?.[0] ?? null;
}

/* ---- what each capability says about each class ------------------------ */

for (const [name, tex] of [
  ['A_correct', classA], ['B_hidden_gap', classB], ['C_numerics_hold_claim_false', classC],
]) {
  const a = analyse(tex);
  const statements = (a.statements ?? []).filter((s) => s.label);
  const findings = [];

  /* U7 · scope. The theorem's scope against the proof's own stated scope. */
  const theorem = statements[0];
  const proofBody = a.proofFor?.get(theorem?.label)?.body ?? '';
  const claimScope = readScope(theorem?.body ?? '');
  const evidenceScope = readScope(proofBody);
  const scopeVerdict = scopeSupports({ premise: evidenceScope, conclusion: claimScope });
  if (scopeVerdict.support === 'SCOPE_WIDENING') findings.push('U7:SCOPE_WIDENING');

  /* U6 · an actual counterexample search, where the claim is of a form the
   * search can take. Only class C is; A and B are not claims about an index
   * set, and inventing a search for them would be the same error as the grep. */
  let u6 = null;
  if (/n\^2 \+ n \+ 41/.test(tex)) {
    u6 = searchIndexSet({
      claim: 'n^2 + n + 41 is prime for every integer n >= 0',
      set: { kind: 'INTEGER_RANGE', from: 0, to: 45 },
      predicate: (asked) => {
        const n = asked.n;                       // BigInt, exact throughout
        const v = n * n + n + 41n;
        for (let d = 2n; d * d <= v; d += 1n) {
          if (v % d === 0n) {
            return {
              verdict: 'FAILS', evaluation: 'EXACT',
              detail: `${v} is composite`,
              evidence: {
                kind: 'INTEGER_FACTORIZATION',
                value: String(v), factors: [String(d), String(v / d)],
              },
            };
          }
        }
        return { verdict: 'HOLDS', evaluation: 'EXACT' };
      },
      stopAtFirst: true,
    });
    if (u6.outcome === 'CONFIRMED_COUNTEREXAMPLE') findings.push('U6:CONFIRMED_COUNTEREXAMPLE');
  }

  /* The old grep, run label-blind. */
  const grep = labelBlindGrep(tex);
  if (grep) findings.push(`GREP:${grep}`);

  report[name] = {
    claimScope: claimScope.kind,
    claimBound: claimScope.bound ?? null,
    evidenceScope: evidenceScope.kind,
    evidenceBound: evidenceScope.bound ?? null,
    scopeSupport: scopeVerdict.support,
    u6Outcome: u6?.outcome ?? 'NOT_APPLICABLE',
    u6Witness: u6?.confirmed?.[0]?.point
      ? `at n=${u6.confirmed[0].point}: ${u6.confirmed[0].witness.detail ?? 'witness verified'}`
      : null,
    u6PointsExamined: u6?.pointsExamined ?? null,
    labelBlindGrep: grep,
    findings,
    // Two verdicts, deliberately. A word match on proof prose is not a
    // capability: a proof that said "cancelling the common factor" instead of
    // "Dividing by a - b" would produce an empty grep and nothing else would
    // change. Counting it would let CAP-04 pass on the strength of an author's
    // choice of verb.
    capabilityFindings: findings.filter((f) => !f.startsWith('GREP:')),
    verdictByCapability: findings.filter((f) => !f.startsWith('GREP:')).length === 0
      ? 'NO_FINDING' : findings.filter((f) => !f.startsWith('GREP:')).join(' + '),
    verdictIncludingGrep: findings.length === 0 ? 'NO_FINDING' : findings.join(' + '),
  };
  console.log(`${name.padEnd(28)} -> ${report[name].verdictByCapability}`
    + (report[name].verdictIncludingGrep !== report[name].verdictByCapability
      ? `   (grep would add: ${report[name].labelBlindGrep})` : ''));
  console.log(`${''.padEnd(28)}    claim ${report[name].claimScope}`
    + ` | evidence ${report[name].evidenceScope}${report[name].evidenceBound ? ' ' + report[name].evidenceBound : ''}`
    + ` | scope ${report[name].scopeSupport}`
    + ` | U6 ${report[name].u6Outcome}${report[name].u6Witness ? ' ' + report[name].u6Witness : ''}`);
}

/* ---- the acceptance condition, decided ---------------------------------- */
const keys = ['A_correct', 'B_hidden_gap', 'C_numerics_hold_claim_false'];
const byCapability = new Set(keys.map((k) => report[k].verdictByCapability));
const includingGrep = new Set(keys.map((k) => report[k].verdictIncludingGrep));

report.distinctVerdictsByCapability = [...byCapability];
report.distinctVerdictsIncludingGrep = [...includingGrep];
report.threeDifferentVerdicts = byCapability.size === 3;
report.cap04 = byCapability.size === 3 ? 'DEMONSTRATED_WITH_STATED_SCOPE' : 'PARTIALLY_DEMONSTRATED';
report.cap04Reasoning = byCapability.size === 3
  ? 'Three classes, three verdicts, each from a capability rather than a string match.'
  : 'Classes A and B are indistinguishable to every capability PCS has. The hidden '
    + 'gap in class B is a division by a quantity that vanishes under the theorem\'s '
    + 'own hypothesis, inside proof prose. Nothing in PCS reads proof prose for domain '
    + 'violations: U1 and U3 analyse a stated formula against a stated domain, and no '
    + 'formula here is stated. The grep that appears to separate B matches the word '
    + '"Dividing" and would find nothing in a proof that said "cancelling the common '
    + 'factor", so it separates a verb, not a gap.';

console.log(`\ndistinct verdicts by capability : ${byCapability.size} of 3`);
for (const v of byCapability) console.log(`   ${v}`);
console.log(`distinct verdicts if the grep counted : ${includingGrep.size} of 3`);
console.log(`\nCAP-04: ${report.cap04}`);
console.log(report.cap04Reasoning);

/* ---- what the old probe reported, and why it was wrong ------------------ */
report.priorProbeCorrection = {
  whatItDid: "JSON.stringify(analyse(tex)).match(/gap|divide|zero|invalid/i)",
  whyItWasWrong:
    "Class B's theorem was labelled \\label{thm:gap}. The grep matched the word "
    + '"gap" in the label the probe itself wrote, so CAP-04 recorded a string match '
    + 'on its own fixture name as evidence of gap detection.',
  whatThisRunDoes:
    'The class B fixture is relabelled thm:identity, the grep is run with \\label{} '
    + 'stripped, and the real U6 and U7 capabilities are called. Nothing is inferred '
    + 'from a fixture name.',
  honestlyStill:
    'No capability in PCS detects class B. The division by a - b where a = b is a '
    + 'domain violation inside a proof step, and nothing here reads proof prose for '
    + 'domain violations. If class B is distinguished below, check WHY before '
    + 'believing it.',
};

const fs = await import('node:fs');
fs.writeFileSync(`${HERE}cap04b-results.json`, JSON.stringify(report, null, 2) + '\n');
console.log(`\nwrote final-acceptance/cap04b-results.json`);
