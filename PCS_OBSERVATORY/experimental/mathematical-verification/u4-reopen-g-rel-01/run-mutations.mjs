/* G-REL-01 mutation round over the reopened U4 modules and the shared hash.
 *
 *   node u4-reopen-g-rel-01/run-mutations.mjs
 *
 * Each mutation is applied to a private copy of the tree and the tests that
 * need no Python are run on it. A mutation whose text is not found exactly once
 * is reported NOT_APPLIED and fails the round; it is never counted as caught.
 */
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url));
const EXPERIMENTAL = dirname(HERE.replace(/\/$/, ''));
const NODE_TESTS = ['browser-graph.test.mjs', 'source-contract.test.mjs', 'contract-integrity.test.mjs', 'contract-closure.test.mjs'];
const S = 'sha256.mjs'; const C = 'source-contract.mjs'; const E = 'execution-record.mjs'; const R = 'verification-report.mjs';

const MUTATIONS = [
  ['h1 one round constant wrong', S, '0xc67178f2', '0xc67178f3'],
  ['h2 padding boundary off by one', S, 'total - whole < 56', 'total - whole < 57'],
  ['h3 a view ignores its offset', S, 'new Uint8Array(data.buffer, data.byteOffset, data.byteLength)', 'new Uint8Array(data.buffer)'],
  ['h4 anything is coerced to text and hashed', S, "if (typeof data === 'string') return encoder.encode(data);", 'if (!ArrayBuffer.isView(data)) return encoder.encode(String(data));'],
  ['h5 text is normalised before hashing', S, 'return encoder.encode(data);', "return encoder.encode(data.normalize('NFC'));"],
  ['c1 whitespace is ignored when hashing', C, '=> sha256Hex(text);', "=> sha256Hex(typeof text === 'string' ? text.replace(/ /g, '') : text);"],
  ['c2 bytes of any kind accepted as content', C, "typeof Buffer !== 'undefined' && Buffer.isBuffer(value)", 'ArrayBuffer.isView(value)'],
  ['c3 Buffer named without a guard', C, "typeof Buffer !== 'undefined' && Buffer.isBuffer(value)", 'Buffer.isBuffer(value)'],
  ['c4 a tampered source matches', C, "=== source.sha256 ? 'MATCHES' : 'MISMATCH'", "=== source.sha256 ? 'MATCHES' : 'MATCHES'"],
  ['c5 an unchecked source counts as checked', C, "let hashVerification = 'NOT_PERFORMED';", "let hashVerification = 'MATCHES';"],
  ['c6 swapped semantics still match the review', C, 'snapshotNow && reviewedSnapshot && snapshotNow === reviewedSnapshot', 'snapshotNow && reviewedSnapshot'],
  ['c7 node:crypto comes back', C, "import { sha256Hex } from './sha256.mjs';", "import { sha256Hex } from './sha256.mjs';\nimport 'node:crypto';"],
  ['e1 a copied record passes as executed here', E, 'EXECUTED_HERE.has(record);', 'Boolean(record);'],
  ['e2 an edited result is not noticed', E, 'if (contentDigest(resultText(execution.rawEngineResult)) !== execution.resultHash)', 'if (false)'],
  ['e3 an edited input is not noticed', E, 'if (contentDigest(inputText(execution.actualInput)) !== execution.inputHash)', 'if (false)'],
  ['e4 another domain is accepted', E, 'if (statedDomain && usedDomain && statedDomain !== usedDomain)', 'if (false)'],
  ['e5 another formula is accepted', E, 'if (expected !== actual)', 'if (false)'],
  ['e6 the execution id forgets the input', E, 'sha256Hex(`${startedAtUtc}|${inputText(actualInput)}`)', 'sha256Hex(startedAtUtc)'],
  ['e7 node:crypto comes back', E, "import { sha256Hex } from './sha256.mjs';", "import { sha256Hex } from './sha256.mjs';\nimport 'node:crypto';"],
  ['r1 a caller may upgrade a verdict', R, 'if (item.status !== undefined && item.status !== derived)', 'if (false)'],
];

const run = (args, cwd) => new Promise((resolve) => {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, MVL_PYTHON: '' } });
  let out = ''; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => resolve({ code, out }));
});

async function trial([label, file, from, to]) {
  const tmp = mkdtempSync(join(tmpdir(), 'pcs-mvl-mut-'));
  try {
    const layer = join(tmp, 'PCS_OBSERVATORY/experimental/mathematical-verification');
    cpSync(HERE, layer, { recursive: true, filter: (p) => !/\/(papers|raw|experiments)(\/|$)/.test(p.slice(HERE.length - 1)) || p.length < HERE.length });
    cpSync(join(EXPERIMENTAL, 'pcs-4d-layered-viewer/geometric-evolution'), join(tmp, 'PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution'), { recursive: true });
    if (file) {
      const source = readFileSync(join(layer, file), 'utf8');
      if (source.split(from).length !== 2) return { label, verdict: 'NOT_APPLIED' };
      writeFileSync(join(layer, file), source.replace(from, () => to));
    }
    const { code, out } = await run(['--test', ...NODE_TESTS], layer);
    const failing = [...new Set([...out.matchAll(/^✖ (.+?) \([\d.]+ms\)/gm)].map((m) => m[1]))];
    return { label, verdict: code === 0 ? 'SURVIVED' : 'CAUGHT', failing, out };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const control = await trial(['control: nothing changed', null]);
if (control.verdict !== 'SURVIVED') { console.log(control.out.slice(-3000)); throw new Error('CONTROL_FAILED: the unmutated copy does not pass, so nothing below would mean anything.'); }
console.log('control  the unmutated copy passes');
const queue = [...MUTATIONS]; const rows = [];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const m = queue.shift(); rows.push([MUTATIONS.indexOf(m), await trial(m)]); } }));
for (const [, r] of rows.sort((a, b) => a[0] - b[0])) console.log(`${r.verdict.padEnd(11)} ${r.label}${r.failing?.length ? `  <- ${r.failing[0]}${r.failing.length > 1 ? ` (+${r.failing.length - 1})` : ''}` : ''}`);
const caught = rows.filter(([, r]) => r.verdict === 'CAUGHT').length;
console.log(`\n${caught} of ${MUTATIONS.length} caught`);
process.exitCode = caught === MUTATIONS.length ? 0 : 1;
