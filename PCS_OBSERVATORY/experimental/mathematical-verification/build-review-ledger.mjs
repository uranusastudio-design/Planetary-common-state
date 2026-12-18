#!/usr/bin/env node
/* The ledger for arXiv:2611.38136v2, from the reading recorded in
 * papers/arxiv-2611.38136v2.statement-review.md. Hand-entered, because the
 * readings were done by hand; nothing here is inferred from the text. */
import { readFileSync, writeFileSync } from 'node:fs';
import { recordReview, buildLedger } from './statement-review.mjs';

const REVIEWER = 'Claude (Opus 5), on behalf of PCS';
const DATE = '2026-12-18';

export const REVIEWS = [
  recordReview({
    label: 'lem:positive-mellin-criterion',
    outcome: 'READ_NO_DEFECT_FOUND',
    reviewer: REVIEWER,
    date: DATE,
    checked: [
      "Landau's positivity argument: h(x)=x^(beta-1)-R(x)>=0, Taylor about b=a+delta reaching b-3delta/2, Tonelli giving convergence at a+delta/2. Exponents consistent.",
      'The residue formula is used correctly for complex rho, not only the real case the text illustrates: inside the rectangle the twisted orders vanish, so the numerator is a non-negative integer multiplicity, nonzero exactly when a zero exists.',
      'Scope is tight: holomorphy on Re s > beta forces every residue there to vanish, but the lemma concludes only about untwisted zeros inside the box.',
      'R(x) = O(1 + log x) from sum Lambda(n) floor(N/n) = log(N!) and 0 <= lambda(n) <= 2 Lambda(n).',
    ],
  }),
  recordReview({
    label: 'prop:real-prime-remainder',
    outcome: 'READ_NO_DEFECT_FOUND',
    reviewer: REVIEWER,
    date: DATE,
    checked: [
      'The reduction R/(av) <= faB^5/(mav) = phi(q0) u B^5/(mv) <= phi(q0) B^6/m, using u/v <= B and f = phi(q0) u. Exact.',
      'B <= 2x^eps and m >= sqrt(x) give phi(q0)B^6/m <= 64 phi(q0) x^(-1/2+6eps); the stated constant 64 phi(q0) + 3 absorbs the two x_1 remainders.',
      'Integer-to-real passage: alpha = -1/2+6eps in (-1,0) and floor(y) >= y/2 give floor(y)^alpha <= 2^(-alpha) y^alpha; eps < 1/100 keeps alpha < 0.',
    ],
    questions: [
      'All substance is relocated into prop:cancel and into the existence, at each large integer x, of a datum with m >= sqrt(x). That existence was not checked here.',
    ],
  }),
  recordReview({
    label: 'prop:cancel',
    outcome: 'READ_QUESTION_RAISED',
    reviewer: REVIEWER,
    date: DATE,
    checked: [
      'The central inequality expands to exactly the claimed substitution: (n-D)(A+L) + D(4L+2I0) = (n-D)A + nL + 3DL + 2DI0, identical to what prop:marked-determinant yields.',
      'With L = faB^4 and I0 = 10 log(1+2b^2) faB^3 (L1819): I0 <= 30L reduces to 1+2b^2 <= b^3, which is exactly the hypothesis b >= 3 (19 <= 27).',
      '128L <= faB^5 reduces to 128 <= B, which is exactly the hypothesis B >= 128.',
      'n >= D/2 with nmR <= D(4L+2I0) gives mR <= 8L + 4I0 <= 128L. All four stated numbers correct and tight.',
    ],
    questions: [
      'Dropping (n-D)(A+L) requires A + L >= 0, since n <= D makes the factor non-positive. The proof does not state this, and A is reused in at least six unrelated senses across the document (L882, L1657, L3267, L3658, L7445, L10276), so a reader cannot resolve it locally. Almost certainly a non-negative covolume logarithm, in which case the step is fine.',
    ],
  }),
  recordReview({
    label: 'prop:marked-determinant',
    outcome: 'STATEMENT_READ_ONLY',
    reviewer: REVIEWER,
    date: DATE,
    checked: [
      'Hypothesis-to-conclusion shape read because prop:cancel consumes it: n >= (1-4/b^2)D, Cov(y) <= c, Ind(y) <= delta implies D(A-3L) <= c + 2delta. The substitution in prop:cancel is valid for that shape.',
    ],
  }),
];

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const layers = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.layers.json', import.meta.url), 'utf8'));
  const audit = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.proof-audit.json', import.meta.url), 'utf8'));
  const scope = audit.statements.filter((s) => s.reachableFromRoot).map((s) => s.label);
  const ledger = buildLedger({
    reviews: REVIEWS,
    scope,
    scopeMeans:
      'The statements reachable from thm:rh under L1 EXPLICIT_REFERENCE. A reference is not a dependency, so this denominator is a property of the parsing rules; it is not "the paper".',
  });
  const out = {
    schemaVersion: 'pcs-mvl-review-ledger-0.1.0',
    paper: { arxiv: '2611.38136v2', sha256: layers.source.sha256 },
    builtAtUtc: new Date().toISOString(),
    ledger,
    reviews: REVIEWS,
    readingRecord: 'papers/arxiv-2611.38136v2.statement-review.md',
    notEstablished: ['RH', 'GRH', 'PROPOSITION_47_1'],
  };
  writeFileSync(new URL('./papers/arxiv-2611.38136v2.review-ledger.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
  console.error(`read ${ledger.read} of ${ledger.scopeSize}; questions open ${ledger.questionsOpen}; defects ${ledger.defectsFound}`);
}
