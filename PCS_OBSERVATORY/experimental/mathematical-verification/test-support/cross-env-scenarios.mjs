/* One set of scenarios, run unchanged in Node and in a browser.
 *
 * Both sides must return the same JSON text, byte for byte. If the browser
 * reached a more generous verdict on any row - a tampered source accepted, a
 * missing execution excused - that would be a weaker standard for visitors than
 * for PCS, and the comparison would fail.
 *
 * Browser-safe: no Node import, no Buffer, no file access.
 */
import {
  contentDigest, semanticRecord, semanticSnapshotHash, transcriptionRecord, licenceTriple, eligibility,
  PERMISSION, QUANTIFIER, EQUIVALENCE_STATUS, EQUIVALENCE_BASIS, REVIEW_MARK,
} from '../source-contract.mjs';
import { execute, verifyExecutionAgainst, wasExecutedHere } from '../execution-record.mjs';
import { buildReport, toJSON, toMarkdown } from '../verification-report.mjs';
import { searchZeros, classifySearch } from '../counterexample.mjs';

export const CLAIMS = Object.freeze({
  falseOverReals: { expression: 'x**2 >= x', domain: 'REAL', freeVariables: ['x'] },
  trueOverIntegers: { expression: 'x**2 >= x', domain: 'INTEGER', freeVariables: ['x'] },
  anotherFormula: { expression: 'y**3 >= 7*y', domain: 'REAL', freeVariables: ['y'] },
  connective: { expression: 'x > 1 >> x > 0', domain: 'REAL', freeVariables: ['x'] },
});
export const responseKey = (payload) => `${payload.expression} | ${payload.domain}`;

const CONTENT = 'PCS-TEST-BODY-ZETA: a self-authored stand-in for a paper body.';
const ORIGINAL = 'x squared is at least x for every real x';
const MACHINE = 'x**2 >= x';

/** [label, value]. Block-boundary lengths, and text whose UTF-8 is not its UTF-16. */
export function hashCorpus() {
  const text = [
    ['empty', ''], ['abc', 'abc'], ['latex', '\\int_0^1 x^{12}\\,dx'], ['spaces matter', 'x + 1'], ['no spaces', 'x+1'],
    ['chinese', '黎曼猜想：非平凡零點的實部皆為二分之一'], ['emoji', '𝛇(½+it) 🧮'], ['combining', 'e\u0301 vs \u00e9'],
    ['nul', 'a\u0000b'], ['lone high surrogate', 'a\ud800b'], ['lone low surrogate', '\udfff'], ['bom', '\ufeffx'], ['crlf', 'a\r\nb'],
    ...[55, 56, 57, 63, 64, 65, 119, 120, 127, 128, 129, 1000].map((n) => [`length ${n}`, 'q'.repeat(n)]),
    ['one megabyte', 'PCS-TEST-BODY-ALPHA '.repeat(52_429)],
  ];
  const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) % 256);
  return [...text, ['bytes', bytes], ['a window into bytes', bytes.subarray(7, 201)], ['data view', new DataView(bytes.buffer, 3, 90)]];
}
/** Everything here must be refused, never coerced into a hash of its name. */
export const notHashable = () => [
  ['undefined', undefined], ['null', null], ['number', 41], ['object', {}], ['array', [1, 2]], ['bare ArrayBuffer', new ArrayBuffer(4)],
];

const attempt = (fn) => { try { return { ok: fn() }; } catch (error) { return { refused: error.code ?? error.name, message: String(error.message).split(':')[0] }; } };

function semanticsFor(domain, quantifiers = [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }]) {
  return semanticRecord({
    freeVariables: ['x'], boundVariables: ['x'], quantifiers,
    quantifierScope: 'the whole inequality', domain, assumptions: ['x is real'],
  });
}

export function completeContract() {
  const semantics = semanticsFor('REAL');
  const source = {
    id: 'p', version: 'v1', sha256: contentDigest(CONTENT),
    permissions: licenceTriple({ licenceName: 'self-authored test text', localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'written for this test' }),
  };
  const extraction = {
    id: 'e1', kind: 'THEOREM', latex: ORIGINAL, equationNumber: '1', status: 'EXTRACTION_VERIFIED',
    sourceId: source.id, sourceVersion: source.version, sourceSha256: source.sha256, latexHash: contentDigest(ORIGINAL),
  };
  const review = (extra = {}) => ({
    extractionId: 'e1',
    ...transcriptionRecord({
      id: 't1', originalRepresentation: ORIGINAL, machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
      equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE, equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
      reviewer: 'A. Reviewer (test fixture)', reviewScope: 'all of it', reviewMarks: { wholeStatement: REVIEW_MARK.REVIEWED },
      reviewedOriginalHash: contentDigest(ORIGINAL), reviewedMachineReadableHash: contentDigest(MACHINE),
      reviewedSemanticsHash: semanticSnapshotHash(semantics), evidence: ['side-by-side comparison'], ...extra,
    }),
  });
  return { contract: { source, content: CONTENT, licence: source.permissions, extraction, transcription: review(), semantics }, review };
}

/** Timestamps are part of what is hashed into an execution id, so both sides
 *  read the same clock. Restored afterwards. */
async function withFixedClock(body) {
  const RealDate = globalThis.Date;
  globalThis.Date = class extends RealDate { constructor() { super('2026-12-23T00:00:00.000Z'); } };
  try { return await body(); } finally { globalThis.Date = RealDate; }
}

export function runScenarios(responses) {
  return withFixedClock(async () => {
    const runner = async (payload) => {
      const found = responses[responseKey(payload)];
      if (!found) throw new Error(`NO_RECORDED_RESPONSE ${responseKey(payload)}`);
      return found;
    };
    const { contract, review } = completeContract();
    const run = (claim) => execute({ ...claim, transcription: contract.transcription, semantics: contract.semantics }, { runner });
    const runs = Object.fromEntries(await Promise.all(Object.entries(CLAIMS).map(async ([name, claim]) => [name, await run(claim)])));
    const good = runs.falseOverReals;
    const report = (overrides = {}, item = { check: 'x squared is at least x', execution: good }) => buildReport({
      subject: 'cross-environment control', source: { identifier: 'PCS-TEST-BODY-ZETA' },
      engine: { module: 'recorded engine response' }, items: [item], contract: { ...contract, ...overrides },
    });
    const evaluate = (c, s) => c.mul(c.sub(s, c.C('0.3', '5')), c.sub(s, c.C('0.5', '9')));
    const search = searchZeros({ evaluate, sigmaRange: [0.1, 0.9], sigmaSteps: 9, tRange: [3, 11], tSteps: 21, precision: 30, refinePrecision: 50, label: 'control' });

    return {
      hashes: Object.fromEntries(hashCorpus().map(([label, value]) => [label, contentDigest(value)])),
      notHashable: Object.fromEntries(notHashable().map(([label, value]) => [label, attempt(() => contentDigest(value))])),
      snapshots: {
        real: semanticsFor('REAL').snapshotHash,
        complex: semanticsFor('COMPLEX').snapshotHash,
        forallExists: semanticsFor('REAL', [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }, { kind: QUANTIFIER.EXISTENTIAL, variable: 'y' }]).snapshotHash,
        existsForall: semanticsFor('REAL', [{ kind: QUANTIFIER.EXISTENTIAL, variable: 'y' }, { kind: QUANTIFIER.UNIVERSAL, variable: 'x' }]).snapshotHash,
        absent: semanticSnapshotHash({}), nullDomain: semanticSnapshotHash({ domain: null }), emptyList: semanticSnapshotHash({ assumptions: [] }),
      },
      eligibility: {
        complete: eligibility(contract),
        completeAndComputed: eligibility({ ...contract, execution: good }),
        tamperedContent: eligibility({ ...contract, content: `${CONTENT} ` }),
        contentMissing: eligibility({ ...contract, content: null }),
        contentIsBytes: eligibility({ ...contract, content: new TextEncoder().encode(CONTENT) }),
        hashMissing: eligibility({ ...contract, source: { ...contract.source, sha256: null } }),
        semanticsSwapped: eligibility({ ...contract, semantics: semanticsFor('COMPLEX') }),
        anotherSource: eligibility({ ...contract, extraction: { ...contract.extraction, sourceVersion: 'v2' } }),
        reviewOfOtherText: eligibility({ ...contract, transcription: review({ reviewedMachineReadableHash: contentDigest('x**2 > x') }) }),
        nothing: eligibility({}),
      },
      executions: runs,
      bindings: {
        good: verifyExecutionAgainst(good, contract),
        otherDomain: verifyExecutionAgainst(runs.trueOverIntegers, contract),
        otherFormula: verifyExecutionAgainst(runs.anotherFormula, contract),
        copied: verifyExecutionAgainst(structuredClone(good), contract),
        resultUpgraded: verifyExecutionAgainst({ ...good, rawEngineResult: { ...good.rawEngineResult, status: 'TRUE_ON_STATED_DOMAIN' } }, contract),
        inputEdited: verifyExecutionAgainst({ ...good, actualInput: { ...good.actualInput, domain: 'INTEGER' } }, contract),
        missing: verifyExecutionAgainst(null, contract),
        identity: [wasExecutedHere(good), wasExecutedHere(structuredClone(good))],
      },
      withoutAnEngine: await execute(CLAIMS.falseOverReals),
      reports: {
        good: attempt(() => toJSON(report())),
        goodMarkdown: attempt(() => toMarkdown(report())),
        tamperedContent: attempt(() => toJSON(report({ content: 'something else' }))),
        noExecution: attempt(() => toJSON(report({}, { check: 'claimed by hand', status: 'ANALYTICAL_PASS' }))),
        statusUpgradedByCaller: attempt(() => toJSON(report({}, { check: 'upgraded', status: 'ANALYTICAL_PASS', execution: good }))),
        uncertifiedCounterexample: attempt(() => toJSON(report({}, { check: 'bare word', status: 'CONFIRMED_COUNTEREXAMPLE' }))),
        verdictHandedIn: attempt(() => buildReport({ subject: 's', source: { identifier: 'i' }, engine: {}, items: [{ check: 'c', status: 'HOLD' }], eligibility: {} })),
        emptyReport: attempt(() => buildReport({ subject: 's', source: { identifier: 'i' }, engine: {}, items: [] })),
      },
      counterexampleSearch: {
        zeros: search.zeros,
        uncertified: classifySearch({ search, claim: 'every zero has real part 1/2', predicate: (z) => Math.abs(z.sigma - 0.5) <= Math.max(1e-30, z.uncertainty * 10), deviation: (z) => z.sigma - 0.5 }).outcome,
      },
    };
  });
}

/** The text both environments are compared on. */
export const scenarioText = async (responses) => JSON.stringify(await runScenarios(responses), null, 1);
