#!/usr/bin/env node
/* PCS-MVL · read papers by people and by AI, and compute steps they state.
 *
 *   node claimed-papers-02/run.mjs --fetch <directory>
 *   node claimed-papers-02/run.mjs <directory> [out.json]
 *
 * The papers are not in this repository. Each is fetched from arXiv in the
 * version named and must have the recorded SHA-256, or it is not read. The
 * output holds counts, labels and line numbers, and no sentence of any paper.
 *
 * Two of the ten were taken back by their authors. They are here on purpose: a
 * laboratory that only reads papers nobody doubts does not learn whether it can
 * see a mistake.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importSource } from '../import-paper.mjs';
import { analyse, announcements, buildFromTex } from '../build-paper-manifest.mjs';
import { locateProof } from '../audit-statements.mjs';
import { assertCheckable, extractFormulas, summarise } from '../formulas.mjs';
import { checkWithSympy } from '../proof-check.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

const paper = (id, member, sha256, date, title, authors, written, standing) => ({ id, member, sha256, date, title, authors, written, standing });
export const SOURCES = [
  paper('2601.07421v5', 'main.tex', 'f0066838f9a0a63a647c94f9eec9a15c10f3f526017b402c93891ecd0246700c', '2026-01-26', 'Resolution of Erdős Problem #728: a writeup of Aristotle\'s Lean proof', ['Nat Sothanaphan'], 'a proof found by AI, written up by a person', 'not withdrawn'),
  paper('2601.22401v3', 'main.tex', '540973d154a63470f8648ed2b84b75be04c2c56ee7bf0d4047640510573647bd', '2026-02-05', 'Semi-Autonomous Mathematics Discovery with Gemini: A Case Study on the Erdős Problems', ['Tony Feng', 'and others'], 'proofs found by AI, edited by people', 'not withdrawn'),
  paper('2603.22807v1', 'main.tex', '5e5ff5a3decc8a3af64ef16adc7f7331fad97922eeaebcdddde00f294c5613cb', '2026-03-24', 'Murmurations, Periods, and Local Factors', ['Dane Wachs'], 'by a person', 'its three theorems were withdrawn by the author in v2'),
  paper('2606.18119v1', 'main.tex', 'd78630370e7aace6ead9ad9753c753698ec3206027754d4d86c1531f3e317dbf', '2026-06-16', 'First Proof Second Batch', ['Mohammed Abouzaid', 'Nikhil Srivastava', 'Rachel Ward', 'Lauren Williams'], 'by people, about proofs by AI', 'not withdrawn'),
  paper('2607.20049v1', 'main.tex', '40b8c32a458443128a4943a63cda046af5b87d3b4fd1312ce3f1d8c121fdda8d', '2026-07-22', 'A Counterexample to the Global Injectivity of a Jacobian Mapping in C^5 and Its Analytical Roots', ['Sergey Sverchkov'], 'by a person', 'withdrawn by the author in v2, for a mistake in the proof'),
  paper('2608.14673v3', 'main.tex', '46cda436e0d5493662d398f37322e4c75655a523f9448d80f731803acdfd83d2', '2026-09-09', 'A Human Audit of OpenAI\'s AI-Generated Mathematical Proofs', ['Mikołaj Sienicki', 'Krzysztof Sienicki'], 'by people, about proofs by AI', 'not withdrawn'),
  paper('2609.32011v1', 'ErdosSos_arXiv.tex', '5eecb40f9a1afc9c188118d40a6cdc46a95bc7a97e39540d696dd0860ba10ce4', '2026-09-25', 'The Erdős–Sós Conjecture: A visual exposition of the proof discovered by GPT-6 Astra', ['Jay Cummings'], 'a proof found by AI, explained by a person', 'not withdrawn'),
  paper('2610.30797v1', 'Counter-example.tex', '1c93b02031ade93b3c0f967f38570a1c2ef853a5ba6e1560c46991a8b847b3a5', '2026-10-22', 'OpenAI partially disproves Littlewood\'s 1961 L^α-flat theorem', ['el Houcein el Abdalaoui'], 'by a person, about a proof by AI', 'not withdrawn'),
  paper('2611.37453v2', 'Beurling_final2.tex', '96961ba4e18b04171d32f174b131cfa23dd884da493b9cfc19962af0d9fbfd0d', '2026-12-23', 'Beurling\'s Uniqueness Conjecture: When It Fails and When It Holds', ['Volodymyr Pavlenkov', 'Evgeniy Zorin'], 'by people', 'not withdrawn'),
  paper('2612.01502v1', 'main.tex', 'd17b048182c0f93d7d90e12791fe77fd70c54933af24f01043b3deea0abdc0ec', '2026-12-01', 'Counterexamples to the inequality part of the DK conjecture in every dimension at least three', ['Nantao Zhang', 'Shizhuo Zhang'], 'by people', 'not withdrawn'),
];

/* The matrix of 2607.20049v1, section 2, block by block. */
const B = (u, v) => `(30*${u}**4-180*${u}**2*${v}**2+30*${v}**4)`;
const C = (u, v) => `(-120*${u}**3*${v}+120*${u}*${v}**3)`;
const b = [B('x1', 'x2'), B('x2', 'x3'), B('x3', 'x4'), B('x4', 'x5')];
const c = [C('x1', 'x2'), C('x2', 'x3'), C('x3', 'x4'), C('x4', 'x5')];
const diagonal = [b[0], `(-${b[0]}+I*${b[1]})`, `(-I*${b[1]}+${b[2]})`, `(-${b[2]}+I*${b[3]})`, `(-I*${b[3]})`];
const X = ['x1', 'x2', 'x3', 'x4', 'x5'];

/* Transcribed by Claude from the places named, not by the authors and not by
 * PCS. `expect` is what Claude wrote down before PCS ran: PCS does not see it,
 * and the runner says where the two differ. */
export const STEPS = [
  ['JAC-1', '2607.20049v1, section 2: the trace of H is 0', `Eq(${diagonal.join('+')}, 0)`, X, 'REAL', 'TRUE'],
  ['JAC-2', 'the same place: the trace of H squared is 0', `Eq(${diagonal.map((d) => `${d}**2`).join('+')}+2*(${c[0]}**2-${c[1]}**2+${c[2]}**2-${c[3]}**2), 0)`, X, 'REAL', 'FALSE'],
  ['JAC-3', 'the same place: det(I - H) is 1, on the first axis, where H is diagonal', 'Eq((1-30*x1**4)*(1+30*x1**4), 1)', ['x1'], 'REAL', 'FALSE'],
  ['JAC-4', 'section 3: at the point c with c^4 = 1/6 the first component is c', 'Eq(6*Rational(1,6)*x1, x1)', ['x1'], 'REAL', 'TRUE'],
  ['BES-1', '2603.22807v1, Bessel barrier, step 3: the reduction to one inequality', 'Eq(z*(1-(R-2/z)**2)-4*(R-2/z), z+4/z-z*R**2)', ['z', 'R'], 'POSITIVE_REAL', 'TRUE'],
  ['BES-2', 'step 4(b): the derivative where the function is zero', 'Eq(2*z*(2/z)**2+2*z**2*R*(1-R**2+R/z), 2*z*(R**2+(2/z)**2)+2*z**2*R*(1-R**2))', ['z', 'R'], 'POSITIVE_REAL', 'TRUE'],
  ['BES-3', 'step 4(b): the perfect square', 'Eq(1+2*t**2-2*t*sqrt(1+t**2), (sqrt(1+t**2)-t)**2)', ['t'], 'POSITIVE_REAL', 'TRUE'],
  ['BES-4', 'step 4(a): the leading term is z^4/16', 'Eq(limit((z**2*((besseli(0,z)/besseli(1,z))**2-1)-4)/z**4, z, 0), Rational(1,16))', [], 'REAL', 'FALSE'],
  ['BES-5', 'step 4(a): with the next term of the ratio, -z^3/96, kept, the coefficient of z^4 is 1/48', 'Eq(z**2*((2/z+z/4-z**3/96)**2-1)-4, z**4/48-z**6/192+z**8/9216)', ['z'], 'POSITIVE_REAL', 'TRUE'],
  ['BES-6', 'step 4(a): the ratio cut after z/4, as the paper writes it, gives exactly z^4/16', 'Eq(z**2*((2/z+z/4)**2-1)-4, z**4/16)', ['z'], 'POSITIVE_REAL', 'TRUE'],
  ['BES-7', 'step 4(a): the next term is -z^3/96, by the paper\'s own equation R\' = 1 - R^2 + R/z, which then fails first at z^4', 'Eq((-2/z**2+Rational(1,4)-z**2/32)-(1-(2/z+z/4-z**3/96)**2+(2/z+z/4-z**3/96)/z), -z**4/192+z**6/9216)', ['z'], 'POSITIVE_REAL', 'TRUE'],
  ['ERD-1', '2601.22401v3, Erdős 397: the last factor', 'Eq(2*(16*k**2-16*k+3)/(8*k**2-8*k+2), 2*(4*k-1)*(4*k-3)/(2*(2*k-1)**2))', ['k'], 'NATURAL', 'TRUE'],
  ['ERD-2', 'the same place: the four factors multiply to 1', 'Eq((2*(2*k-1)/k)*(2*k/(2*(4*k-1)))*((2*k-1)/(2*(4*k-3)))*(2*(4*k-1)*(4*k-3)/(2*(2*k-1)**2)), 1)', ['k'], 'NATURAL', 'TRUE'],
  ['CONTROL-1', 'CONTROL, false on purpose: ERD-2 with 2', 'Eq((2*(2*k-1)/k)*(2*k/(2*(4*k-1)))*((2*k-1)/(2*(4*k-3)))*(2*(4*k-1)*(4*k-3)/(2*(2*k-1)**2)), 2)', ['k'], 'NATURAL', 'FALSE'],
  ['CONTROL-2', 'CONTROL, false on purpose: BES-3 with a plus', 'Eq(1+2*t**2+2*t*sqrt(1+t**2), (sqrt(1+t**2)-t)**2)', ['t'], 'POSITIVE_REAL', 'FALSE'],
];

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const tally = (values) => values.reduce((all, v) => ({ ...all, [v]: (all[v] ?? 0) + 1 }), {});
const fileOf = (s) => `${s.id}.tex`;

async function fetchAll(directory) {
  mkdirSync(directory, { recursive: true });
  for (const s of SOURCES) {
    const response = await fetch(`https://export.arxiv.org/e-print/${s.id}`);
    if (!response.ok) throw new Error(`${s.id}: HTTP ${response.status}`);
    const archive = join(directory, `${s.id}.tgz`);
    writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
    const bytes = execFileSync('tar', ['-xzOf', archive, s.member], { maxBuffer: 1 << 28 });
    writeFileSync(join(directory, fileOf(s)), bytes);
    console.log(s.id, bytes.length, sha256(bytes) === s.sha256 ? 'as recorded' : 'DIFFERENT FROM THE RECORDED FILE');
    await new Promise((done) => { setTimeout(done, 3000); });
  }
}

export function read(source, bytes) {
  const { id, title, authors, date, written, standing } = source;
  const head = { id, title, authors, date, written, standing, home: `https://arxiv.org/abs/${id}`, sha256: sha256(bytes) };
  if (head.sha256 !== source.sha256) return { ...head, status: 'NOT_READ', why: 'the file is not the one recorded' };
  const text = bytes.toString('utf8');
  const imported = importSource(text);
  if (imported.status !== 'EXTRACTION_VERIFIED') return { ...head, status: imported.status, why: imported.why, embeddedInstructions: imported.embeddedInstructionScan.count };
  const built = buildFromTex({ tex: text, registration: { id, title, authors, publicationDate: date, version: id.slice(-2), sourceUrl: head.home,
    sourceKind: 'LATEX', sourceLicense: 'see the arXiv page', retrievalTimestamp: '2026-12-25T00:00:00Z' } });
  const a = analyse(text);
  const said = announcements(a);
  const allLabels = new Set(a.allLabels.keys());
  const claims = a.statements.filter((s) => s.label && s.type !== 'DEFINITION').map((s) => ({ label: s.label, line: s.line,
    ...locateProof({ tex: a.tex, label: s.label, statement: s, attachedProof: a.proofFor.get(s.label), allLabels, announcements: said }) }));
  const formulas = extractFormulas(text, { limit: 1e6 });
  const refused = formulas.map((f) => { try { assertCheckable(f); return 'CHECKABLE'; } catch (e) { return e.code; } });
  const { statementsByType, statements, labelledStatements, repeatedLabels, statementEnvironmentsNotRead, proofEnvironments, statementsWithAttachedProof, dependencyEdges, unresolvedReferences } = built.structure;
  return { ...head, status: imported.status,
    structure: { statements, statementsByType, labelledStatements, repeatedLabels, environmentsNotRead: statementEnvironmentsNotRead.map((x) => x.name), proofEnvironments, statementsWithAttachedProof, dependencyEdges, unresolvedReferences },
    proofLocationOfClaims: tally(claims.map((x) => x.proofLocation)),
    announcedElsewhere: claims.filter((x) => x.proofLocation === 'ANNOUNCED_ELSEWHERE').map((x) => `${x.label} (line ${x.line}): line ${x.evidence.announcedAt.map((y) => y.line).join(', ')}`),
    notLocated: claims.filter((x) => x.proofLocation === 'PROOF_NOT_LOCATED').map((x) => `${x.label} (line ${x.line})`),
    referenceCycles: built.audit.cycles.map((x) => x.join(' -> ')),
    embeddedInstructions: built.record.instructionScan.findings.length,
    formulas: { total: summarise(formulas).total, withoutHelp: tally(refused) } };
}

async function main([first, second]) {
  if (first === '--fetch') return fetchAll(second);
  if (!first) { console.error('usage: run.mjs [--fetch] <directory> [out.json]'); process.exit(2); }
  const python = process.env.MVL_PYTHON;
  const runner = python && existsSync(python) ? createSympyRunner(python) : null;
  const papers = SOURCES.map((s) => (existsSync(join(first, fileOf(s))) ? read(s, readFileSync(join(first, fileOf(s)))) : { id: s.id, status: 'NOT_READ', why: 'the file is not there' }));
  const steps = [];
  for (const [id, what, expression, freeVariables, domain, expect] of STEPS) {
    let r;
    try { r = await checkWithSympy({ latex: expression, sympy: expression, role: 'ASSERTED_IDENTITY', domain, freeVariables }, { runner }); }
    catch (e) { r = { status: `REFUSED:${e.code ?? e.name}`, why: e.message }; }
    steps.push({ id, what, expression, domain, status: r.status, witness: r.witness ?? null, expected: expect, asExpected: r.status.startsWith(expect) });
  }
  const out = { means: 'How each paper is organised, and whether a few steps transcribed by Claude hold. A step that holds does not make a proof right. A step that fails is a mistake in the step, and what it does to the paper is said in the record.', papers, steps };
  if (second) writeFileSync(second, `${JSON.stringify(out, null, 1)}\n`);
  console.log(JSON.stringify(out, null, 1));
  if (papers.some((p) => p.status === 'NOT_READ') || (runner && !steps.filter((s) => s.id.startsWith('CONTROL')).every((s) => s.asExpected))) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('claimed-papers-02/run.mjs')) await main(process.argv.slice(2));
