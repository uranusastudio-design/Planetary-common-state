/* G-REL-01, the part Node can see. The part only a browser can see is in
 * browser-e2e.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { sha256Hex } from './sha256.mjs';
import { contentDigest } from './source-contract.mjs';
import { inputText } from './execution-record.mjs';
import { runScenarios, hashCorpus, notHashable } from './test-support/cross-env-scenarios.mjs';
import { codeOnly, importsOf, pageGraph, unguardedNodeGlobals } from './test-support/page-graph.mjs';

const oracle = (data) => createHash('sha256').update(typeof data === 'string' ? Buffer.from(data, 'utf8') : data).digest('hex');
const responses = JSON.parse(readFileSync(new URL('./test-support/engine-responses.json', import.meta.url), 'utf8'));

test('every import the page can reach is one a browser can resolve', () => {
  const { modules, unresolvable } = pageGraph();
  assert.deepEqual(unresolvable, []);
  const names = [...modules.keys()].map((href) => href.split('/').pop());
  for (const expected of ['mvl.mjs', 'verification-report.mjs', 'source-contract.mjs', 'execution-record.mjs', 'sha256.mjs', 'proof-check.mjs', 'formulas.mjs', 'expression.mjs', 'decimal.mjs']) {
    assert.ok(names.includes(expected), `${expected} was not reached; the walk is not following the graph`);
  }
});

test('no page module uses a Node global without asking whether it exists', () => {
  for (const [href, source] of pageGraph().modules) assert.deepEqual(unguardedNodeGlobals(source), [], href);
});

test('no page module, at any depth, can reach the network', () => {
  for (const [href, source] of pageGraph().modules) {
    assert.doesNotMatch(codeOnly(source), /\bfetch\s*\(|\bnew\s+(XMLHttpRequest|WebSocket|EventSource|Image)\b|\bsendBeacon\s*\(|\bimportScripts\s*\(/, href);
  }
});

test('NEGATIVE CONTROL: the graph as U4 left it is refused', () => {
  const asItWas = (url) => {
    const source = readFileSync(url, 'utf8');
    return /source-contract|execution-record/.test(url.href)
      ? source.replace("import { sha256Hex } from './sha256.mjs';", "import { createHash } from 'node:crypto';") : source;
  };
  const { unresolvable } = pageGraph(undefined, asItWas);
  assert.deepEqual(unresolvable.map((u) => `${u.from} ${u.specifier}`).sort(), ['execution-record.mjs node:crypto', 'source-contract.mjs node:crypto']);
  assert.equal(unguardedNodeGlobals("  .update(typeof text === 'string' ? Buffer.from(text, 'utf8') : text)").length, 1);
  assert.deepEqual(importsOf("import {\n  a,\n  b,\n} from 'node:fs';\nimport 'left-pad';"), ['node:fs', 'left-pad']);
});

test('SHA-256 agrees with node:crypto on every length through three blocks', () => {
  for (let length = 0; length <= 200; length += 1) {
    const bytes = randomBytes(length);
    assert.equal(sha256Hex(bytes), oracle(bytes), `length ${length}: ${bytes.toString('hex')}`);
  }
});

test('SHA-256 agrees with node:crypto on random text, lone surrogates included', () => {
  for (let i = 0; i < 1500; i += 1) {
    const text = Array.from({ length: i % 90 }, () => String.fromCharCode(Math.floor(Math.random() * 65_536))).join('');
    assert.equal(contentDigest(text), oracle(text), JSON.stringify(text));
  }
  for (const [label, value] of hashCorpus()) assert.equal(contentDigest(value), oracle(value), label);
});

test('the published FIPS 180-4 vectors', () => {
  assert.equal(sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
  assert.equal(sha256Hex('a'.repeat(1_000_000)), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0');
});

test('what node:crypto refused to hash is still refused, with the same code', () => {
  for (const [label, value] of notHashable()) {
    assert.throws(() => createHash('sha256').update(value), { code: 'ERR_INVALID_ARG_TYPE' }, `oracle: ${label}`);
    assert.throws(() => contentDigest(value), { name: 'TypeError', code: 'ERR_INVALID_ARG_TYPE' }, label);
  }
});

test('the cross-environment scenarios reach the verdicts U4 requires', async () => {
  // browser-e2e compares the browser with this output. If this output were
  // wrong, two wrong environments would agree, so the verdicts are pinned here.
  const s = await runScenarios(responses);
  const attribution = Object.fromEntries(Object.entries(s.eligibility).map(([k, v]) => [k, `${v.attribution} ${v.layers.SOURCE.hashVerification}`]));
  assert.deepEqual(attribution, {
    complete: 'WITHIN_EVIDENCE_SCOPE MATCHES', completeAndComputed: 'WITHIN_EVIDENCE_SCOPE MATCHES',
    tamperedContent: 'HOLD MISMATCH', contentMissing: 'HOLD NOT_PERFORMED', contentIsBytes: 'HOLD NOT_PERFORMED',
    hashMissing: 'HOLD NOT_PERFORMED', semanticsSwapped: 'HOLD MATCHES', anotherSource: 'HOLD MATCHES',
    reviewOfOtherText: 'HOLD MATCHES', nothing: 'NOT_APPLICABLE NOT_PERFORMED',
  });
  const { identity, ...bindings } = s.bindings;
  assert.deepEqual(identity, [true, false]);
  assert.deepEqual(Object.fromEntries(Object.entries(bindings).map(([k, v]) => [k, v.binding])), {
    good: 'BOUND', otherDomain: 'NOT_BOUND', otherFormula: 'NOT_BOUND', copied: 'NOT_BOUND',
    resultUpgraded: 'NOT_BOUND', inputEdited: 'NOT_BOUND', missing: 'NO_EXECUTION_RECORD',
  });
  // Refused for the right reason. An edited record is refused anyway, because it
  // is a copy, so without these two the hash checks could be removed unseen.
  const reasons = (name) => bindings[name].reasons.join('\n');
  assert.match(reasons('resultUpgraded'), /raw engine result does not hash to the result hash/);
  assert.match(reasons('inputEdited'), /recorded input does not hash to the input hash/);
  assert.doesNotMatch(reasons('copied'), /does not hash/);
  assert.equal(new Set(Object.values(s.snapshots)).size, 7);
  // Recomputed with node:crypto, so the id is still a hash of the instant and the input.
  for (const e of Object.values(s.executions)) {
    assert.equal(e.executionId, oracle(`${e.startedAtUtc}|${inputText(e.actualInput)}`).slice(0, 32));
  }
  const refused = Object.fromEntries(Object.entries(s.reports).filter(([, v]) => v.refused).map(([k, v]) => [k, v.message]));
  assert.deepEqual(refused, {
    statusUpgradedByCaller: 'ITEM_STATUS_NOT_DERIVED', uncertifiedCounterexample: 'UNCERTIFIED_COUNTEREXAMPLE',
    verdictHandedIn: 'ELIGIBILITY_VERDICT_NOT_ACCEPTED', emptyReport: 'EMPTY_REPORT',
  });
  assert.equal(s.withoutAnEngine.rawEngineResult.status, 'BACKEND_NOT_AVAILABLE');
  assert.equal(s.withoutAnEngine.reportStatus, 'HOLD');
  assert.equal(s.counterexampleSearch.uncertified, 'CANDIDATE_COUNTEREXAMPLE');
});
