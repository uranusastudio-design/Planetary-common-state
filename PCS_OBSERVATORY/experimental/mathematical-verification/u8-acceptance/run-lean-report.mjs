/* PCS-MVL U8 · report a real Lean build through `interpretLeanReport`.
 *
 * `proof-check.mjs` is frozen and is imported, not changed. It already refuses
 * to produce a single "verified" field, which is the whole point: this script
 * feeds it what a real build actually said and prints the outcomes it returns,
 * one theorem at a time.
 *
 * The six layers the master directive requires be kept apart:
 *
 *   1. Lean environment available            -- `lean --version` succeeded
 *   2. Code compiles                         -- `lake build` exit 0
 *   3. Formal proposition passes the kernel  -- `#print axioms` named it
 *   4. Axioms within the stated standard     -- only the three ambient ones
 *   5. Formal statement means the paper's    -- NOT ESTABLISHED here
 *   6. The research problem is settled       -- NOT ESTABLISHED here
 *
 * Layers 1 to 4 are machine-checkable and this script checks them. Layers 5 and
 * 6 are not, and nothing here produces them. A pass at one layer is never
 * promoted to the next.
 */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { interpretLeanReport, LEAN_OUTCOME } from '../proof-check.mjs';

const LEAN_DIR = new URL('../../../lean/', import.meta.url).pathname;
const SOURCE = `${LEAN_DIR}PcsVerify/PauliB0.lean`;
const BUILD_LOG = new URL('./raw/lake-build.out', import.meta.url).pathname;

/* The five claims the file states, named exactly as Lean names them. Listed
 * here rather than scraped, so a theorem silently renamed or deleted shows up
 * as missing instead of quietly dropping out of the report. */
const CLAIMS = [
  'PcsVerify.X_mul_X',
  'PcsVerify.Z_mul_Z',
  'PcsVerify.Z_mul_X_eq_neg_X_mul_Z',
  'PcsVerify.Y_eq_I_smul_X_mul_Z',
  'PcsVerify.X_mul_Y_eq_I_smul_Z',
];

/* ---- layer 1 · is there a Lean at all ---------------------------------- */
let leanVersion = null;
try {
  leanVersion = execFileSync('lean', ['--version'], {
    encoding: 'utf8', env: { ...process.env, PATH: `${process.env.HOME}/.elan/bin:${process.env.PATH}` },
  }).trim();
} catch { leanVersion = null; }

const environmentAvailable = leanVersion !== null;

/* ---- layer 2 · did it compile ------------------------------------------ */
const buildLog = existsSync(BUILD_LOG) ? readFileSync(BUILD_LOG, 'utf8') : '';
const lakeExit = buildLog.match(/^LAKE_EXIT=(\d+)$/m)?.[1] ?? null;
const compiled = lakeExit === '0';

/* ---- the sorry check, read from the source, not from the build ---------- */
const source = existsSync(SOURCE) ? readFileSync(SOURCE, 'utf8') : '';
/* Comment lines are stripped first: this file's own header discusses what a
 * `sorry` would mean, and a scan that counted that would report a complete
 * proof as incomplete. Line comments and block comments both go. */
const code = source
  .replace(/\/-[\s\S]*?-\//g, ' ')
  .replace(/--[^\n]*/g, ' ');
const sorries = [];
for (const token of ['sorry', 'admit', 'sorryAx', 'native_decide']) {
  const hits = (code.match(new RegExp(`\\b${token}\\b`, 'g')) ?? []).length;
  if (hits) sorries.push(`${token} x${hits}`);
}
/* `lake build` prints a warning for a sorry; catch it from the log too, in case
 * one arrives by a route the source scan misses (a tactic that emits one). */
if (/declaration uses 'sorry'/.test(buildLog)) sorries.push('build log: declaration uses sorry');

/* ---- layers 3 and 4 · axioms, per theorem ------------------------------ */
/* `#print axioms X` prints either "X depends on axioms: [a, b]" or
 * "X does not depend on any axioms". Both forms are read; anything else leaves
 * the theorem unchecked rather than assumed fine. */
function axiomsFor(name) {
  const depends = buildLog.match(
    new RegExp(`'?${name.replace(/\./g, '\\.')}'? depends on axioms:\\s*\\[([^\\]]*)\\]`));
  if (depends) {
    return {
      found: true,
      axioms: depends[1].split(',').map((a) => a.trim()).filter(Boolean),
    };
  }
  if (new RegExp(`'?${name.replace(/\./g, '\\.')}'? does not depend on any axioms`).test(buildLog)) {
    return { found: true, axioms: [] };
  }
  return { found: false, axioms: [] };
}

/* ---- the report -------------------------------------------------------- */
const report = {
  layer1_environmentAvailable: environmentAvailable,
  leanVersion,
  layer2_compiled: compiled,
  lakeExit,
  sorriesFound: sorries,
  claims: {},
};

for (const name of CLAIMS) {
  const { found, axioms } = axiomsFor(name);
  const stated = new RegExp(`theorem\\s+${name.replace(/^PcsVerify\./, '')}\\b`).test(code);
  report.claims[name] = {
    statedInSource: stated,
    axiomsPrinted: found,
    axioms,
    // The frozen interpreter decides what these facts amount to.
    interpretation: interpretLeanReport({
      compiled,
      // Layer 3 is "the kernel accepted THIS theorem". `#print axioms` only
      // answers for a declaration the kernel has already accepted, so its
      // presence is the evidence. A theorem that is in the source but whose
      // axioms were never printed is NOT reported as kernel-checked.
      theoremChecked: compiled && found,
      sorries,
      axioms,
    }),
  };
}

/* What the whole run does and does not establish, stated in the artifact so a
 * reader of the JSON alone cannot mistake it. */
report.layerSeparation = {
  '1_environment': environmentAvailable ? 'AVAILABLE' : 'NOT_AVAILABLE',
  '2_compiles': compiled ? 'YES' : 'NO',
  '3_kernelChecked': 'per claim, above',
  '4_axiomsWithinStandard': 'per claim, above — the standard is propext, Classical.choice, Quot.sound',
  '5_formalStatementMatchesResearchStatement': 'NOT_ESTABLISHED',
  '6_researchProblemSettled': 'NOT_ESTABLISHED',
  rule:
    'A pass at one layer is never promoted to the next. In particular, these five '
    + 'theorems being kernel-checked establishes that the Pauli identities as written '
    + 'in this file are true in mathlib\'s complex 2x2 matrices. It establishes nothing '
    + 'about any submitted paper, and nothing whatsoever about any Millennium Prize '
    + 'problem.',
  whatThisIsFor:
    'These five relations are also checked by the exact Gaussian-integer engine in '
    + 'pcs-mpli-algebra.js. Checking them here is a second witness with a different '
    + 'trust identity. The two are compared, not merged.',
};

const out = JSON.stringify(report, null, 2) + '\n';
const fs = await import('node:fs');
fs.writeFileSync(new URL('./lean-report.json', import.meta.url), out);

/* console summary */
console.log(`layer 1 environment : ${environmentAvailable ? leanVersion : 'NOT AVAILABLE'}`);
console.log(`layer 2 compiled    : ${compiled} (lake exit ${lakeExit})`);
console.log(`sorries             : ${sorries.length ? sorries.join(', ') : 'none'}`);
for (const [name, c] of Object.entries(report.claims)) {
  console.log(`  ${name}`);
  console.log(`      in source ${c.statedInSource} | axioms printed ${c.axiomsPrinted}`
    + ` | axioms [${c.axioms.join(', ')}]`);
  console.log(`      outcomes  ${c.interpretation.outcomes.join(' + ') || '(none)'}`
    + ` | extra axioms [${c.interpretation.extraAxioms.join(', ')}]`);
  console.log(`      paper correspondence ${c.interpretation.paperCorrespondence}`);
}
console.log(`\nlayer 5 statement matches research statement : NOT_ESTABLISHED`);
console.log(`layer 6 research problem settled             : NOT_ESTABLISHED`);
console.log(`\n${LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.doesNotEstablish}`);
console.log('wrote u8-acceptance/lean-report.json');
