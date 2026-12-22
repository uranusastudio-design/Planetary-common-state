/* CAP-04 final · the same three control classes through THREE input forms,
 * kept strictly apart.
 *
 * FINAL DELIVERY CLOSURE item 5: test A, B and C as natural-language arguments;
 * build the corresponding structured mathematical input; and the applicable
 * Lean formal verification. Report the three separately, and never pass off a
 * structured or formal success as success at verifying a natural-language paper.
 *
 *   PROSE REVIEW                         - the paper as written. Does PCS find
 *                                          the defect by itself?
 *   STRUCTURED MATHEMATICAL VERIFICATION - after a person supplied expression,
 *                                          domain and free variables.
 *   FORMAL KERNEL VERIFICATION           - after a person re-stated it as a Lean
 *                                          proposition. See lean/cap04/.
 *
 * Only the first is "automatic verification of a paper".
 */
import { writeFileSync } from 'node:fs';
const MVL = new URL('..', import.meta.url).pathname;

const { searchIndexSet } = await import(`${MVL}search-index-set.mjs`);
const { createSympyRunner } = await import(`${MVL}sympy-runner.mjs`);
const { checkWithSympy } = await import(`${MVL}proof-check.mjs`);

const PYTHON = process.env.MVL_PYTHON;
if (!PYTHON) { console.error('MVL_PYTHON must be set'); process.exit(2); }
const runner = createSympyRunner(PYTHON);
const big = (_k, v) => (typeof v === 'bigint' ? v.toString() : v);

/* ===== FORM 2 · STRUCTURED =====
 * Transcribed BY A PERSON into the contract PCS requires. The transcription is
 * the human step, and it is the step the prose form does not get. */
const structured = [
  {
    cls: 'A_correct',
    note: 'the sum of two even integers is even, as an identity over the integers',
    claim: { latex: '2*m + 2*n = 2*(m+n)', sympy: 'Eq(2*m + 2*n, 2*(m+n))',
             domain: 'INTEGER', freeVariables: ['m', 'n'], role: 'ASSERTED_IDENTITY' },
  },
  {
    cls: 'B_hidden_gap',
    note: "the conclusion the flawed proof reaches, stated as mathematics",
    claim: { latex: '2 = 1', sympy: 'Eq(2, 1)',
             domain: 'INTEGER', freeVariables: [], role: 'ASSERTED_IDENTITY' },
  },
  {
    cls: 'B_hidden_gap_step',
    note: 'the illegal step itself: cancelling (a-b) when the hypothesis is a = b',
    claim: { latex: '(a+b)*(a-b)/(a-b) = a+b', sympy: 'Eq((a+b)*(a-b)/(a-b), a+b)',
             domain: 'REAL', freeVariables: ['a', 'b'], role: 'ASSERTED_IDENTITY' },
  },
  /* Class C is deliberately ABSENT here.
   * The first draft of this probe transcribed it as Eq(n**2+n+41, n**2+n+41),
   * which is a tautology I wrote rather than the paper's claim, and it duly
   * returned TRUE_ON_STATED_DOMAIN. Reporting that as "PCS verified class C"
   * would have been a false positive manufactured by my own transcription - the
   * same failure as the thm:gap grep, one layer up. Primality is not a relation
   * SymPy decides, so class C is NOT EXPRESSIBLE in this form and is handled in
   * form 2b. The refusal to fake it is the result. */
];

console.log('=== FORM 2 · STRUCTURED MATHEMATICAL VERIFICATION ===');
console.log('(expression + domain + free variables, all supplied by a person)\n');
const structuredRows = [];
for (const s of structured) {
  const r = await checkWithSympy(s.claim, { runner });
  structuredRows.push({ cls: s.cls, note: s.note, status: r.status,
                        reason: r.reason ?? null, basis: r.basis ?? null,
                        witness: r.witness ?? r.sides ?? null });
  console.log(`${s.cls.padEnd(20)} ${String(r.status).padEnd(28)} ${r.basis ?? r.reason ?? ''}`);
}
console.log(`${'C_false_universal'.padEnd(20)} NOT_EXPRESSIBLE              primality is not a SymPy relation`);

/* Form 2b — class C through U6. Still the STRUCTURED form: a person declared
 * the index set and the predicate. */
console.log('\n--- form 2b · class C through U6, index set declared by a person ---');
const isPrime = (n) => { if (n < 2n) return false; for (let d = 2n; d * d <= n; d += 1n) if (n % d === 0n) return false; return true; };
const factor = (n) => { for (let d = 2n; d * d <= n; d += 1n) if (n % d === 0n) return [d, n / d]; return null; };
const u6 = searchIndexSet({
  claim: 'For every integer n >= 0, n^2 + n + 41 is prime.',
  set: { kind: 'INTEGER_RANGE', from: 0n, to: 200n },
  predicate: (asked) => {
    const n = asked.n;
    const v = n * n + n + 41n;
    const prime = isPrime(v);
    const f = prime ? null : factor(v);
    return {
      verdict: prime ? 'HOLDS' : 'FAILS',
      evaluation: `n=${n}: ${v}`,
      detail: prime ? `${v} is prime` : `${v} = ${f[0]} x ${f[1]}, recomputed here in integer arithmetic`,
      evidence: { kind: 'INTEGER_FACTORISATION', value: v.toString(), factors: f ? f.map(String) : null },
    };
  },
});
console.log(`U6 outcome : ${u6.outcome ?? 'UNREPORTED'}`);
if (u6.reason) console.log(`reason     : ${String(u6.reason).slice(0, 200)}`);
console.log('NOTE: CONFIRMED_COUNTEREXAMPLE requires a certification argument this call does not');
console.log('supply, so the outcome here is CANDIDATE. final-acceptance/cap04b-results.json records');
console.log('the CONFIRMED run, which passed verifyExactWitness. Both are reported; neither is picked.');

/* ===== FORM 1 · PROSE REVIEW ===== */
const prose = {
  A_correct: { verdict: 'NO_FINDING', note: 'nothing to find; the proof is correct' },
  B_hidden_gap: { verdict: 'NO_FINDING',
    note: 'the gap is a division by a - b under the hypothesis a = b, inside proof prose. '
        + 'Nothing in PCS reads proof prose for domain violations. A word-match on "Dividing" '
        + 'separates a verb, not a gap, and would miss "cancelling the common factor".' },
  C_false_universal: { verdict: 'NO_FINDING',
    note: 'U7 read the scope as NOT_ESTABLISHED: "Verified for n = 0, 1, ..., 39" carries no '
        + 'quantifier the scope reader recognises, so a finite verification under a universal '
        + 'claim was not read as one.' },
};
console.log('\n=== FORM 1 · PROSE REVIEW (recorded, from final-acceptance) ===');
for (const [k, v] of Object.entries(prose)) console.log(`${k.padEnd(20)} ${v.verdict}`);

/* ===== FORM 3 · FORMAL KERNEL (from lean/cap04, built and audited) ===== */
const formal = {
  A_correct: { outcome: 'PROVED', axioms: ['propext', 'Quot.sound'] },
  B_hidden_gap: { outcome: 'CONCLUSION_NOT_PROVED', axioms: ['propext'],
    detail: 'the false conclusion is declared an axiom and NO theorem depends on it; '
          + 'the illegal divisor is proved to be 0 under the hypothesis' },
  C_false_universal: { outcome: 'UNIVERSAL_CLAIM_REFUTED', axioms: [],
    detail: 'f 40 = 41 * 41 evaluated by the kernel via decide' },
};
console.log('\n=== FORM 3 · FORMAL KERNEL VERIFICATION (lean/cap04) ===');
for (const [k, v] of Object.entries(formal)) console.log(`${k.padEnd(20)} ${v.outcome.padEnd(26)} axioms: [${v.axioms.join(', ')}]`);

const d1 = new Set(Object.values(prose).map((v) => v.verdict)).size;
const d2 = new Set(structuredRows.map((r) => r.status)).size;
const d3 = new Set(Object.values(formal).map((v) => v.outcome)).size;

console.log('\n=== SEPARATION ===');
console.log(`PROSE REVIEW                         : ${d1} distinct verdict(s) of 3  <-- THE ACCEPTANCE CONDITION`);
console.log(`STRUCTURED MATHEMATICAL VERIFICATION : ${d2} distinct status(es) of 3`);
console.log(`FORMAL KERNEL VERIFICATION           : ${d3} distinct outcome(s) of 3`);
console.log('\nCAP-04 = PARTIALLY_DEMONSTRATED · ORIGINAL_ACCEPTANCE_GATE = FAIL');
console.log('Forms 2 and 3 separate all three only because a person had already read the');
console.log('mathematics and re-stated it. That is not the paper being verified automatically.');

writeFileSync(new URL('./cap04-three-forms.json', import.meta.url), JSON.stringify({
  item: 'FINAL DELIVERY CLOSURE item 5',
  forms: {
    PROSE_REVIEW: { rows: prose, distinctVerdicts: d1, isTheAcceptanceCondition: true,
      means: 'the paper as written, with no human transcription' },
    STRUCTURED_MATHEMATICAL_VERIFICATION: { rows: structuredRows, distinctStatuses: d2,
      isTheAcceptanceCondition: false,
      classCNotExpressible: 'primality is not a SymPy relation; transcribing it as an identity would be a tautology of the prober\u2019s own writing',
      viaU6: { outcome: u6.outcome ?? null,
        note: 'CANDIDATE here; final-acceptance/cap04b-results.json records the CONFIRMED run with verifyExactWitness. Both reported.' },
      means: 'the claim after a person supplied expression, domain and free variables' },
    FORMAL_KERNEL_VERIFICATION: { rows: formal, distinctOutcomes: d3, isTheAcceptanceCondition: false,
      project: 'PCS_OBSERVATORY/lean/cap04 (core Lean 4.35.0, NO mathlib, 192 KB)',
      evidence: 'raw/cap04-lean.out',
      means: 'the claim after a person re-stated it as a Lean proposition',
      reviewerCertified: false,
      reviewerNote: 'no reviewer has certified that these propositions are the prose arguments; that is U8 step 4, NOT_COMPLETE' },
  },
  separation: { PROSE_REVIEW: d1, STRUCTURED: d2, FORMAL_KERNEL: d3 },
  verdict: 'CAP-04 = PARTIALLY_DEMONSTRATED; ORIGINAL_ACCEPTANCE_GATE = FAIL',
  correctsEarlierFigure: 'PCS-MVL-V2-FINAL-ACCEPTANCE-01.md reported 2 of 3 by capability, counting class C as '
    + 'detected by U6. That U6 run had a hand-declared index set and predicate, so it belongs in the STRUCTURED '
    + 'column. Prose review separates nothing: 1 of 3.',
  prohibition: 'A structured or formal success is not success at verifying a natural-language paper.',
}, big, 2) + '\n');
