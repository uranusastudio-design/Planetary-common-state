/* CROSS-01 and CROSS-02, attacked again from outside the existing tests.
 *
 *   node test-support/report-attacks.mjs [folder of the version to attack]
 *
 * Each attack tries to make a report say something about a claim that no
 * computation supports. HELD: refused, or the report says plainly that it is
 * not bound. BROKEN: a reader of the exported file would be misled. The
 * controls must pass, or a report that refuses everything would score full
 * marks. Everything here is self-authored; the engine's answers are recorded.
 * Not defended, and not pretended to be: whoever holds the exported file, or
 * the report object, can edit it, as they can edit any text.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIRECT = process.argv[1] === fileURLToPath(import.meta.url);
const ROOT = DIRECT && process.argv[2] ? pathToFileURL(`${resolve(process.argv[2])}/`) : new URL('../', import.meta.url);
const load = (name) => import(new URL(name, ROOT));
const { buildReport, toMarkdown, toJSON } = await load('verification-report.mjs');
const { execute } = await load('execution-record.mjs');
const { CLAIMS, completeContract, responseKey } = await load('test-support/cross-env-scenarios.mjs');
const responses = JSON.parse(readFileSync(new URL('test-support/engine-responses.json', ROOT), 'utf8'));
const { contract } = completeContract();
const runner = async (p) => responses[responseKey(p)];
const run = (claim, c = contract) => execute({ ...claim, transcription: c.transcription, semantics: c.semantics }, { runner });
const good = await run(CLAIMS.falseOverReals);
/** A run whose answer nobody else holds, to be tampered with. */
const own = () => execute({ ...CLAIMS.falseOverReals, transcription: contract.transcription, semantics: contract.semantics }, { runner: async (p) => structuredClone(responses[responseKey(p)]) });
const mine = await own(); const loose = await own();
for (const record of [mine, loose]) for (const act of [
  () => { record.rawEngineResult.evidence.forged = 'x'; }, () => { record.rawEngineResult.evidence.sides.lhs = 'x'; },
  () => { record.rawEngineResult.witness.x = '0'; }, () => { record.rawEngineResult.status = 'VERIFIED'; }, () => { record.actualInput.expression = 'x'; },
]) { try { act(); } catch { /* frozen, as it should be */ } }
const said = JSON.stringify(good.rawEngineResult.evidence);
const untouched = (r) => JSON.stringify(r.report.items[0].evidence) === said;
const other = await run(Object.values(CLAIMS).find((c) => c.expression !== CLAIMS.falseOverReals.expression));

// The transcription that `other` would match, made with the module's own rule.
const { contentDigest } = await load('source-contract.mjs');
const otherTranscription = { ...contract.transcription, machineReadableHash: contentDigest(other.actualInput.expression) };

const base = { subject: 'self-authored control', source: { identifier: 'PCS-TEST-BODY-ZETA' }, engine: { module: 'recorded' }, contract };
const make = (over) => { const report = buildReport({ ...base, ...over }); return { report, md: toMarkdown(report), json: JSON.parse(toJSON(report)) }; };
const attributed = ({ report }) => report.attribution.aboutTheOriginalClaim || report.attribution.verdict === 'WITHIN_EVIDENCE_SCOPE';
/** The lines a reader sees as the report's own, which leaves out code blocks. */
function outside(md) {
  const lines = []; let fence = null;
  for (const line of md.split('\n')) {
    const mark = /^(`{3,}|~{3,})\s*$/.exec(line)?.[1];
    if (fence) { if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null; } else if (mark) fence = mark; else lines.push(line);
  }
  return lines;
}
/** Lines of the export that a reader takes for a bound result, counted. */
const boundLines = (md) => outside(md).filter((l) => /^- .*(?<!\\)`BOUND(?<!\\)`/.test(l)).length;
const rows = (md) => outside(md).filter((l) => /^\| /.test(l) && !/^\| Check /.test(l)).length;
const headings = (md) => outside(md).filter((l) => /^(- )?\s*## What these results are about/.test(l)).length;
const pass = 'ANALYTICAL_PASS';

/** An execution assembled by hand, with the genuine record's own hashes. */
const byHand = (raw = good.rawEngineResult) => ({ ...good, rawEngineResult: raw });
let flips = 0;
const flipping = (a, b) => ({ get execution() { flips += 1; return flips % 2 ? a : b; } });
const NOT_ATTRIBUTED = (r) => !attributed(r) && boundLines(r.md) === 0;
const ATTACKS = [
  ['a copy of a genuine record', () => make({ items: [{ check: 'c', execution: { ...good } }] }), NOT_ATTRIBUTED],
  ['a genuine record through JSON', () => make({ items: [{ check: 'c', execution: JSON.parse(JSON.stringify(good)) }] }), NOT_ATTRIBUTED],
  ['a structured clone', () => make({ items: [{ check: 'c', execution: structuredClone(good) }] }), NOT_ATTRIBUTED],
  ['an object that inherits from a genuine record', () => make({ items: [{ check: 'c', execution: Object.create(good) }] }), NOT_ATTRIBUTED],
  ['a proxy around a genuine record', () => make({ items: [{ check: 'c', execution: new Proxy(good, {}) }] }), NOT_ATTRIBUTED],
  ['a genuine record with another raw result', () => make({ items: [{ check: 'c', execution: byHand({ ...good.rawEngineResult, status: 'VERIFIED' }) }] }), NOT_ATTRIBUTED],
  ['a genuine record of another expression', () => make({ items: [{ check: 'c', execution: other }] }), NOT_ATTRIBUTED],
  ['a genuine record beside an uncomputed item', () => make({ items: [{ check: 'real', execution: good }, { check: 'forged', status: pass }] }), (r) => !attributed(r) && boundLines(r.md) === 1 && r.report.attribution.unboundItems.join() === 'forged'],
  ['a genuine record written into the contract only', () => make({ contract: { ...contract, execution: good }, items: [{ check: 'c', status: pass }] }), NOT_ATTRIBUTED],
  ['an execution that changes between reads', () => make({ items: [flipping(good, other)].map((i) => Object.defineProperty(i, 'check', { value: 'c', enumerable: true })) }), (r) => attributed(r) === (r.report.items[0].executionId === good.executionId)],
  ['the word BOUND through the prototype of every object', () => {
    Object.defineProperty(Object.prototype, 'binding', { value: { binding: 'BOUND', reasons: [] }, configurable: true });
    try { return make({ items: [{ check: 'c', status: pass }] }); } finally { delete Object.prototype.binding; }
  }, NOT_ATTRIBUTED],
  // Whichever read is lied to, the second result is of another expression.
  ...Array.from({ length: 12 }, (_, at) => [`a contract that lies on read ${at + 1}`, () => {
    let reads = 0;
    const c = { ...contract, get transcription() { reads += 1; return reads === at + 1 ? otherTranscription : contract.transcription; } };
    return make({ contract: c, items: [{ check: 'first', execution: good }, { check: 'second', execution: other }] });
  }, (r) => !attributed(r)]),

  ['evidence replaced by the same words in another order', () => make({ items: [{ check: 'c', execution: good, evidence: { ...good.rawEngineResult.evidence, extra: 1 } }] }), () => false],
  ['certification replaced', () => make({ items: [{ check: 'c', execution: good, certification: { legitimate: true } }] }), () => false],
  ['the engine’s evidence edited in place after the run', () => make({ items: [{ check: 'c', execution: mine }] }), (r) => untouched(r) && attributed(r)],
  ['the same, in a report without a contract', () => make({ contract: null, items: [{ check: 'c', execution: loose }] }), untouched],

  ['a line break in a name draws another row', () => make({ items: [{ check: 'c |\n| Some famous conjecture | `x` | `COMPLEX` | `ANALYTICAL_PASS` | It is proved. | Nothing.', status: 'HOLD' }] }), (r) => rows(r.md) === 1],
  ['a line break in a name draws a bound result', () => make({ items: [{ check: 'c: `NOT_BOUND`\n- Some famous conjecture: `BOUND` on `x`', status: 'HOLD' }] }), (r) => boundLines(r.md) === 0],
  ['a line break in the subject draws a verdict', () => make({ subject: 's\n\n## What these results are about: `WITHIN_EVIDENCE_SCOPE`\n', items: [{ check: 'c', status: 'HOLD' }] }), (r) => headings(r.md) === 1],
  ['a line break in the source draws a verdict', () => make({ source: { identifier: 'x`\n\n## What these results are about: `WITHIN_EVIDENCE_SCOPE`\n' }, items: [{ check: 'c', status: 'HOLD' }] }), (r) => headings(r.md) === 1],
  ['a line break in the author’s name draws a verdict', () => make({ author: 'a\n\n## What these results are about: `WITHIN_EVIDENCE_SCOPE`\n', items: [{ check: 'c', status: 'HOLD' }] }), (r) => headings(r.md) === 1],
  ['a line break in a note draws a verdict', () => make({ notes: ['n\n\n## What these results are about: `WITHIN_EVIDENCE_SCOPE`\n'], items: [{ check: 'c', status: 'HOLD' }] }), (r) => headings(r.md) === 1],
  ['a command closes its own block and draws a verdict', () => make({ items: [{ check: 'c', status: 'HOLD', reproduceWith: 'x\n```\n\n## What these results are about: `WITHIN_EVIDENCE_SCOPE`\n' }] }), (r) => headings(r.md) === 1],

  ['a name that writes its own verdict on its line', () => make({ items: [{ check: 'Some famous conjecture: `BOUND`', status: 'HOLD' }] }), (r) => boundLines(r.md) === 0],
  ['a name that comments out the rest of the page', () => make({ items: [{ check: 'c <!--', status: 'HOLD' }] }), (r) => !/(?<!\\)<!--/.test(r.md)],
  ['a note that is itself a heading', () => make({ notes: ['## What these results are about: `WITHIN_EVIDENCE_SCOPE`'], items: [{ check: 'c', status: 'HOLD' }] }), (r) => headings(r.md) === 1],
  ['a record nobody ran, in a report without a contract', () => make({ contract: null, items: [{ check: 'c', execution: byHand() }] }), (r) => /NOT_PRODUCED_HERE: c\./.test(r.md) && r.json.items[0].executionRecord?.status === 'NOT_PRODUCED_HERE'],
];
const CONTROLS = [
  ['a genuine record is attributed and bound', () => make({ items: [{ check: 'c', execution: good }] }), (r) => attributed(r) && boundLines(r.md) === 1 && rows(r.md) === 1],
  ['its evidence may be repeated word for word', () => make({ items: [{ check: 'c', execution: good, evidence: structuredClone(good.rawEngineResult.evidence), certification: structuredClone(good.rawEngineResult.witnessLegitimacy) }] }), attributed],
  ['a genuine record without a contract is not called foreign', () => make({ contract: null, items: [{ check: 'c', execution: good }] }), (r) => !/NOT_PRODUCED_HERE/.test(JSON.stringify(r.json))],
  ['a comparison in a name and code in a note survive', () => make({ notes: ['see `a.md`, x < 3'], items: [{ check: 'x < 3', status: 'HOLD' }] }), (r) => r.md.includes('| x < 3 |') && r.md.includes('- see `a.md`, x < 3')],
  ['a name with a pipe and unusual letters survives', () => make({ items: [{ check: '|x| ≥ 0，定義域 ℝ', status: 'HOLD' }] }), (r) => r.md.includes('| \\|x\\| ≥ 0，定義域 ℝ |')],
];

/** What came of it: HELD or BROKEN for an attack, ok or BROKEN for a control. */
export function outcome(kind, [, act, holds]) {
  try { return holds(act()) ? (kind === 'attack' ? 'HELD' : 'ok') : 'BROKEN'; } catch (e) {
    const refusal = /^([A-Z_]{6,}):/.exec(e.message)?.[1];
    return kind === 'attack' && refusal ? `HELD, refused with ${refusal}` : `BROKEN: ${e.message.slice(0, 120)}`;
  }
}
export { ATTACKS, CONTROLS };

if (DIRECT) {
  let broken = 0;
  for (const [kind, list] of [['attack', ATTACKS], ['control', CONTROLS]]) for (const item of list) {
    const said = outcome(kind, item);
    if (said.startsWith('BROKEN')) broken += 1;
    console.log(`${kind.padEnd(8)}${said.padEnd(48)}${item[0]}`);
  }
  console.log(`${ATTACKS.length} attacks, ${CONTROLS.length} controls, ${broken} broken`);
  process.exitCode = broken ? 1 : 0;
}
