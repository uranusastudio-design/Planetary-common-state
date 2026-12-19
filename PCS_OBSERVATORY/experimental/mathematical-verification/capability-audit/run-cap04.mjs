const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { checkWithLean, interpretLeanReport, BACKEND, LEAN_OUTCOME } = await import(`${MVL}/proof-check.mjs`);
const { analyse } = await import(`${MVL}/build-paper-manifest.mjs`);
const { auditProof } = await import(`${MVL}/build-proof-audit.mjs`).catch(() => ({}));
const { PROOF_VALIDITY, locateProof } = await import(`${MVL}/audit-statements.mjs`);
const report = {};

/* Class A — a correct, complete, genuinely short proof. */
const classA = String.raw`
\begin{theorem}\label{thm:even}The sum of two even integers is even.\end{theorem}
\begin{proof}Let $a = 2m$ and $b = 2n$. Then $a + b = 2(m+n)$, which is even.\end{proof}`;

/* Class B — a hidden logical gap: division by a quantity that may vanish. */
const classB = String.raw`
\begin{theorem}\label{thm:gap}For all reals $a, b$ with $a = b$, we have $2 = 1$.\end{theorem}
\begin{proof}From $a = b$, $a^2 = ab$, so $a^2 - b^2 = ab - b^2$, hence
$(a+b)(a-b) = b(a-b)$. Dividing by $a - b$ gives $a + b = b$, and with
$a = b$ this is $2b = b$, so $2 = 1$.\end{proof}`;

/* Class C — the numerics hold a long way and the general claim is false. */
const classC = String.raw`
\begin{theorem}\label{thm:euler}For every integer $n \ge 0$, $n^2 + n + 41$ is prime.\end{theorem}
\begin{proof}Verified for $n = 0, 1, \ldots, 39$.\end{proof}`;

for (const [name, tex] of [['A_correct', classA], ['B_hidden_gap', classB], ['C_numerics_hold_claim_false', classC]]) {
  const a = analyse(tex);
  report[name] = {
    statements: a.statements?.length ?? null,
    proofsAttached: a.proofs?.length ?? null,
    pcsVerdictOnValidity: Object.keys(PROOF_VALIDITY),
    detectedTheGap: JSON.stringify(a).match(/gap|divide|zero|invalid/i)?.[0] ?? null,
    detectedFiniteEvidence: JSON.stringify(a).match(/finite|verified for/i)?.[0] ?? null,
  };
  console.log(`${name.padEnd(28)} statements=${report[name].statements} proofs=${report[name].proofsAttached} validityVocabulary=${report[name].pcsVerdictOnValidity} gapDetected=${report[name].detectedTheGap}`);
}

console.log('\n=== Lean, the only backend that could settle a whole proof ===');
const lean = await checkWithLean({ sympy: 'anything' }, {});
console.log('  checkWithLean ->', JSON.stringify(lean).slice(0, 300));
console.log('  LEAN_OUTCOME vocabulary:', Object.keys(LEAN_OUTCOME).join(', '));

const fs = await import('node:fs');
fs.writeFileSync('cap04-results.json', JSON.stringify({ report, lean }, null, 2));
