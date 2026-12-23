#!/usr/bin/env node
/* PCS-MVL · read the papers that currently claim a Millennium problem.
 *
 *   node claimed-papers-01/run.mjs <directory with the sources> [out.json]
 *   node claimed-papers-01/run.mjs --fetch <directory>
 *
 * The papers are not in this repository. Each is fetched from where its authors
 * put it and must have the recorded SHA-256, or it is not read. The output holds
 * counts, labels and line numbers, and no sentence of any paper.
 *
 * What comes out says how a paper is organised and whether a few transcribed
 * steps are arithmetic. It says nothing about whether a proof is correct.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importSource } from '../import-paper.mjs';
import { analyse, buildFromTex } from '../build-paper-manifest.mjs';
import { assertCheckable, extractFormulas, summarise } from '../formulas.mjs';
import { locateProof } from '../audit-statements.mjs';
import { checkWithSympy } from '../proof-check.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

const OPENAI = 'https://api.github.com/repos/openai/math/git/blobs/';
export const SOURCES = [
  { id: 'BSD-RANK', file: 'bsd.tex', title: 'On the Birch and Swinnerton-Dyer Conjecture for elliptic curves over Q', authors: ['OpenAI'],
    date: '2026-12-19', version: '25d68c07', licence: 'Apache-2.0', home: 'https://github.com/openai/math',
    get: `${OPENAI}04e0b4a41be2fdc88596c83f35bddeaec91e2a3f`, sha256: 'aa26ec0068ed70e5c10946955c071b14e724c1193859699f76f7aa595c60e756' },
  { id: 'ERH-DEDEKIND', file: 'erh.tex', title: 'The extended Riemann hypothesis for Dedekind zeta functions', authors: ['OpenAI'],
    date: '2026-12-11', version: '25d68c07', licence: 'Apache-2.0', home: 'https://github.com/openai/math',
    get: `${OPENAI}d2783a3cb8cda729d9eec750c3a06c4036ba12ce`, sha256: '7231eac3da04b6f8792231b635667fc9b011441e90845778a89990e4068f2916' },
  { id: 'GRH-DIRICHLET', file: 'grh.tex', member: 'RH_Dirichlet_short.tex', title: 'On a complete written proof of the Generalized Riemann Hypothesis for Dirichlet L-Functions', authors: ['Baiying Liu'],
    date: '2026-12-01', version: 'v2', licence: 'arXiv nonexclusive-distrib 1.0', home: 'https://arxiv.org/abs/2611.38136v2',
    get: 'https://export.arxiv.org/e-print/2611.38136v2', sha256: '8b109d67d37f1e22d9c20a624fb6080af75d964f201aa0a97f16d30edb9f9723' },
  { id: 'NAVIER-STOKES', file: 'ns.pdf', title: 'Finite time blowup for Navier-Stokes', authors: ['OpenAI'],
    date: '2026-09-08', version: 'pdf', licence: 'not stated in the file', home: 'https://github.com/openai/NavierStokesAndEuler',
    get: 'https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf', sha256: '0e779481c4da40bd28d1e642e1d8ca57447d129610df28dfa5a11e9af8ae228f' },
];

/* Transcribed by Claude from the places named, not by the authors and not by
 * PCS. The two marked CONTROL are false on purpose: a checker that passes them
 * is not checking. */
export const STEPS = [
  ['NS-1', 'Navier-Stokes, Lemma 8.6: (v.k) times its conjugate is q-p squared minus 2p squared', 'Eq(((sqrt(2)-1)*p+q)*((-sqrt(2)-1)*p+q), (q-p)**2-2*p**2)', ['p', 'q'], 'REAL'],
  ['NS-2', 'the same Lemma: the conjugate is at most (1+sqrt 2)(|p|+|q|)', 'Abs((-sqrt(2)-1)*p+q) <= (1+sqrt(2))*(Abs(p)+Abs(q))', ['p', 'q'], 'REAL'],
  ['NS-3', 'the same proof: four extra derivatives against one lost leave exponent -3', 'Eq(m+1-(m+4), -3)', ['m'], 'REAL'],
  ['NS-4', 'the same proof: 8n frequencies at distance n, so the series is bounded by 8/(1+n)^2', '8*n/(1+n)**3 <= 8/(1+n)**2', ['n'], 'POSITIVE_REAL'],
  ['BSD-1', 'BSD, discharge of the pool assumption: exponent 1.4 - 1.02 = .38', 'Eq(Rational(14,10)-Rational(102,100), Rational(38,100))', [], 'REAL'],
  ['BSD-2', 'the same place: exponent 2 - 1.02 = .98', 'Eq(2-Rational(102,100), Rational(98,100))', [], 'REAL'],
  ['BSD-3', 'Sato-Tate density without CM has total mass 1', 'Eq(Integral(2*sin(t)**2/pi, (t,0,pi)), 1)', [], 'REAL'],
  ['CONTROL-1', 'CONTROL, false on purpose: NS-3 with -4', 'Eq(m+1-(m+4), -4)', ['m'], 'REAL'],
  ['CONTROL-2', 'CONTROL, false on purpose: BSD-1 with .4', 'Eq(Rational(14,10)-Rational(102,100), Rational(4,10))', [], 'REAL'],
];

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function fetchAll(directory) {
  mkdirSync(directory, { recursive: true });
  for (const s of SOURCES) {
    const response = await fetch(s.get, { headers: { accept: 'application/vnd.github.raw, */*' } });
    if (!response.ok) throw new Error(`${s.id}: HTTP ${response.status}`);
    let bytes = Buffer.from(await response.arrayBuffer());
    if (s.member) {
      writeFileSync(join(directory, `${s.file}.tgz`), bytes);
      bytes = execFileSync('tar', ['-xzOf', join(directory, `${s.file}.tgz`), s.member], { maxBuffer: 1 << 28 });
    }
    writeFileSync(join(directory, s.file), bytes);
    console.log(s.id, bytes.length, sha256(bytes) === s.sha256 ? 'as recorded' : 'DIFFERENT FROM THE RECORDED FILE');
  }
}

const tally = (values) => values.reduce((all, v) => ({ ...all, [v]: (all[v] ?? 0) + 1 }), {});

export function read(source, bytes) {
  const head = { id: source.id, title: source.title, authors: source.authors, date: source.date, home: source.home, licence: source.licence, sha256: sha256(bytes) };
  if (head.sha256 !== source.sha256) return { ...head, status: 'NOT_READ', why: 'the file is not the one recorded' };
  const text = source.file.endsWith('.pdf') ? bytes.toString('latin1') : bytes.toString('utf8');
  const imported = importSource(text);
  if (imported.status !== 'EXTRACTION_VERIFIED') return { ...head, status: imported.status, why: imported.why };
  const built = buildFromTex({ tex: text, registration: { id: source.id, title: source.title, authors: source.authors, publicationDate: source.date,
    version: source.version, sourceUrl: source.home, sourceKind: 'LATEX', sourceLicense: source.licence, retrievalTimestamp: '2026-12-24T00:00:00Z' } });
  const a = analyse(text);
  const allLabels = new Set(a.allLabels.keys());
  const located = a.statements.filter((s) => s.label).map((s) => ({ label: s.label, kind: s.environment, line: s.line,
    where: locateProof({ tex: text, label: s.label, statement: s, attachedProof: a.proofFor.get(s.label), allLabels }).proofLocation }));
  const claims = located.filter((x) => x.kind !== 'definition');
  const formulas = extractFormulas(text, { limit: 1e6 });
  const refused = formulas.map((f) => { try { assertCheckable(f); return 'CHECKABLE'; } catch (e) { return e.code; } });
  const { statementsByType, statements, proofEnvironments, statementsWithAttachedProof, numberedEquations, dependencyEdges, unresolvedReferences } = built.structure;
  return { ...head, status: imported.status,
    structure: { statements, statementsByType, proofEnvironments, statementsWithAttachedProof, numberedEquations, dependencyEdges, unresolvedReferences },
    proofLocationOfClaims: tally(claims.map((x) => x.where)),
    notLocated: claims.filter((x) => x.where === 'PROOF_NOT_LOCATED').map((x) => `${x.label} (line ${x.line})`),
    referenceCycles: built.audit.cycles.map((c) => c.join(' -> ')),
    embeddedInstructions: built.record.instructionScan.findings.length,
    formulas: { total: summarise(formulas).total, withoutHelp: tally(refused) } };
}

async function main([first, second]) {
  if (first === '--fetch') return fetchAll(second);
  if (!first) { console.error('usage: run.mjs [--fetch] <directory> [out.json]'); process.exit(2); }
  const python = process.env.MVL_PYTHON;
  const runner = python && existsSync(python) ? createSympyRunner(python) : null;
  const papers = SOURCES.map((s) => (existsSync(join(first, s.file)) ? read(s, readFileSync(join(first, s.file))) : { id: s.id, status: 'NOT_READ', why: 'the file is not there' }));
  const steps = [];
  for (const [id, what, expression, freeVariables, domain] of STEPS) {
    const r = await checkWithSympy({ latex: expression, sympy: expression, role: 'ASSERTED_IDENTITY', domain, freeVariables }, { runner });
    steps.push({ id, what, expression, domain, status: r.status, witness: r.witness });
  }
  const out = { means: 'How each paper is organised, and whether a few steps transcribed by Claude are arithmetic. Not whether any proof is correct.', papers, steps };
  if (second) writeFileSync(second, `${JSON.stringify(out, null, 1)}\n`);
  console.log(JSON.stringify(out, null, 1));
  const controls = steps.filter((s) => s.id.startsWith('CONTROL'));
  if (papers.some((p) => p.status === 'NOT_READ') || (runner && !controls.every((s) => s.status.startsWith('FALSE')))) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('claimed-papers-01/run.mjs')) await main(process.argv.slice(2));
