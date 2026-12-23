/* A verification report somebody can disagree with.
 *
 * The point of a report is not to say whether a paper is right. It is to say
 * exactly what was run, on what, with what result, so a reader can repeat it
 * and get a different answer if PCS was wrong. A report that cannot be
 * contradicted is not evidence, it is an advertisement.
 *
 * Two rules hold throughout, and both are enforced by tests:
 *   - there is no overall score, and no field that could become one
 *   - COMPLETE is an execution word; it never means PROVED
 *
 * Publication is the reader's act, never this module's. `toMarkdown` produces
 * text for a GitHub issue; nothing here posts it anywhere.
 */
import { VERIFICATION_STATUS, STATUS_MEANING } from './verification-status.mjs';
import { contractVerdict, evidenceProvenance, ATTRIBUTION, LAYER } from './source-contract.mjs';
import { reportStatusFor, resultText, executionRecordProblems, verifyExecutionAgainst, BINDING } from './execution-record.mjs';

export const REPORT_SCHEMA = 'pcs-mvl-verification-report-0.1.0';

const PUBLICATION = Object.freeze({
  default: 'PRIVATE',
  means:
    'Reports are private by default. Nothing is sent anywhere by producing one. Publishing means you export the file and post it yourself.',
});

/* CROSS-04. Working out sqrt(2) tests no claim, so it can neither pass nor
 * fail, and `NUMERICAL_PASS` said it had passed. This is a word for a report
 * row, not a thirteenth mathematical status: verification-status.mjs lists
 * what can be established, and a value on its own establishes no claim.
 */
export const VALUE_COMPUTED = 'VALUE_COMPUTED';
/** An execution record that this process cannot vouch for. */
export const NOT_PRODUCED_HERE = 'NOT_PRODUCED_HERE';
const ROW_MEANING = Object.freeze({
  ...STATUS_MEANING,
  [VALUE_COMPUTED]: {
    establishes: 'The expression evaluated to the recorded value at the stated precision.',
    doesNotEstablish: 'Any claim. No statement was tested here, so nothing passed and nothing failed.',
  },
});

function requireItems(items) {
  for (const item of items) {
    if (!item.check || typeof item.check !== 'string') throw new Error('ITEM_WITHOUT_CHECK');
    if (!Object.hasOwn(ROW_MEANING, item.status)) {
      throw new Error(`UNKNOWN_STATUS: ${item.status}`);
    }
    if (item.status === VERIFICATION_STATUS.CONFIRMED_COUNTEREXAMPLE && !item.certification) {
      throw new Error(
        'UNCERTIFIED_COUNTEREXAMPLE: a confirmed counterexample needs certification evidence, not a status word.',
      );
    }
  }
}

/* D-U4-06. An item's status used to be a word the caller chose, translated
 * from the engine's vocabulary by hand and checked by nobody. When an item
 * carries an execution record the status is DERIVED from the raw engine
 * result, and a caller-supplied status that disagrees is refused rather than
 * quietly corrected - an attempt to upgrade a verdict should be visible.
 */
function prepareItems(items, contract) {
  if (!Array.isArray(items) || !items.length) {
    throw new Error('EMPTY_REPORT: a report with no checks in it says nothing, and must not be produced.');
  }
  return items.map((item, index) => {
    // Each field is read once, here. Nothing below sees the caller's object.
    const { check, status, execution, binding, evidence, certification, reproduceWith } = item ?? {};
    const row = { check, status, execution, evidence, certification, reproduceWith };
    // CROSS-01. The word BOUND, written by the caller on an item with no
    // execution, used to be believed, and attributed a result nobody had
    // computed to the author. A binding is a finding of this module.
    if (binding !== undefined) {
      throw new Error(
        `ITEM_BINDING_NOT_ACCEPTED: item ${index} ("${check}") came with a binding of its own. `
        + 'Whether a result is bound to the reviewed proposition is worked out here from its execution record. Pass `execution`.',
      );
    }
    if (!execution) {
      row.binding = { binding: BINDING.NO_EXECUTION_RECORD, reasons: ['this item carries no execution record, so nothing shows what was computed for it'] };
      return row;
    }
    const raw = execution.rawEngineResult;
    row.status = reportStatusFor(raw);
    if (status !== undefined && status !== row.status) {
      throw new Error(
        `ITEM_STATUS_NOT_DERIVED: item ${index} ("${check}") was given status ${status}, `
        + `and the raw engine result licenses ${row.status}. A report status is derived from the engine result `
        + 'and the engine\u2019s own certification of the witness; it is not the caller\u2019s to choose.',
      );
    }
    // CROSS-02. The evidence and certification beside a computed result are the
    // engine's: a confirmed counterexample rests on the engine's own witness
    // legitimacy report, the same thing the status was derived from. A caller
    // may repeat them and may not replace them.
    row.evidence = raw?.evidence ?? null;
    row.certification = raw?.witnessLegitimacy ?? null;
    for (const [field, supplied] of Object.entries({ evidence, certification })) {
      if (supplied != null && resultText(supplied) !== resultText(row[field])) {
        throw new Error(
          `ITEM_EVIDENCE_NOT_DERIVED: item ${index} ("${check}") came with ${field} that is not what its execution record holds. `
          + 'What stands beside a computed result is read from the raw engine result. Say anything else in `notes`.',
        );
      }
    }
    row.recordProblems = executionRecordProblems(execution);
    row.binding = verifyExecutionAgainst(execution, {
      transcription: contract?.transcription ?? null,
      semantics: contract?.semantics ?? null,
    });
    return row;
  });
}

export function buildReport({ subject, source, items, engine, author = null, notes = [], contract = null, eligibility = undefined }) {
  if (!subject) throw new Error('MISSING_SUBJECT');
  // D-U4-01. A finished verdict used to be accepted here, which made every
  // rule in source-contract.mjs optional: a caller who never called that
  // module was never bound by it, and could hand this function an attribution
  // of their choosing with capability claims attached. The parameter is gone.
  if (eligibility !== undefined) {
    throw new Error(
      'ELIGIBILITY_VERDICT_NOT_ACCEPTED: pass `contract: { source, content, extraction, transcription, semantics, licence }` instead. '
      + 'The attribution is computed here from the records, not accepted as a conclusion.',
    );
  }
  if (!source || !source.identifier) {
    throw new Error('MISSING_SOURCE: a report must name the exact document it read, or it cannot be checked.');
  }
  items = prepareItems(items, contract);
  requireItems(items);

  // Computed, not received. `contractVerdict` refuses a finished verdict and
  // re-derives every layer from the primary records; see TRUST_BOUNDARY there
  // for what that does and does not buy.
  // Every item that carries an execution is checked against the contract, and
  // an item that carries NONE cannot be evidence about a paper either: an
  // unbound item is exactly how J01 attributed another formula's result.
  const itemBindings = items.map((item) => item.binding);
  const unboundItems = items
    .map((item, index) => ({ index, check: item.check, binding: itemBindings[index] }))
    .filter((entry) => entry.binding.binding !== BINDING.BOUND);

  const verdict = contract === null ? null : contractVerdict({
    ...contract,
    // The contract's own verdict is computed over the FIRST execution offered;
    // per-item bindings are reported individually below.
    execution: items.find((item) => item.execution)?.execution ?? contract.execution ?? null,
  });
  const provenance = contract === null ? null : evidenceProvenance(contract.transcription ?? null);

  const byStatus = {};
  for (const item of items) byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;

  return {
    schemaVersion: REPORT_SCHEMA,
    producedAtUtc: new Date().toISOString(),
    subject,
    author,
    source,
    engine,
    items: items.map((i) => ({
      check: i.check,
      status: i.status,
      establishes: ROW_MEANING[i.status].establishes,
      doesNotEstablish: ROW_MEANING[i.status].doesNotEstablish,
      evidence: i.evidence ?? null,
      certification: i.certification ?? null,
      reproduceWith: i.reproduceWith ?? null,
      // What was actually executed, named in the report itself. A reader
      // should not have to trust that the row is about the right formula.
      executedExpression: i.execution?.actualInput?.expression ?? null,
      executedDomain: i.execution?.actualInput?.domain ?? null,
      executionId: i.execution?.executionId ?? null,
      resultHash: i.execution?.resultHash ?? null,
      engineStatus: i.execution?.rawEngineResult?.status ?? null,
      // Present only when something is wrong, so that a report without a
      // contract, which binds nothing, still says it.
      ...(i.recordProblems?.length ? { executionRecord: { status: NOT_PRODUCED_HERE, reasons: i.recordProblems } } : {}),
    })),
    tally: {
      byStatus,
      total: items.length,
      score: null,
      scoreMeans:
        'There is no score. A single number would let a reader skip the only part that matters, which is which check produced which result.',
    },
    executionVersusProof: {
      COMPLETE: 'COMPLETE is an execution word. It means a computation finished, and nothing more.',
      warning:
        'An execution status describes a computation finishing. No arrangement of execution statuses establishes a theorem.',
    },
    // U4. What these results are ABOUT, kept apart from what they say.
    //
    // A report that names a paper and prints a verdict reads, to anyone, as a
    // verdict about that paper. When the source and semantic contract is
    // incomplete it is a verdict about the TRANSCRIPTION, and the difference
    // is the whole of U4. `items` above is untouched: the engines' findings
    // are not weakened by this, only addressed.
    attribution: verdict ? {
      verdict: unboundItems.length && verdict.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE
        ? ATTRIBUTION.HOLD : verdict.attribution,
      means: unboundItems.length && verdict.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE
        ? 'The source and semantic contract holds, but at least one result in this report is not bound to the proposition the contract is about. The computations stand; attributing them to the author does not.'
        : verdict.attributionMeans,
      unmetLayers: unboundItems.length && !verdict.unmetLayers.includes(LAYER.VERIFICATION)
        ? [...verdict.unmetLayers, LAYER.VERIFICATION] : verdict.unmetLayers,
      // D-U4-06. Which result came from computing what, item by item.
      resultBinding: items.map((item, index) => ({
        check: item.check,
        binding: itemBindings[index].binding,
        executedExpression: itemBindings[index].executedExpression ?? null,
        executedDomain: itemBindings[index].executedDomain ?? null,
        reasons: itemBindings[index].reasons ?? [],
      })),
      unboundItems: unboundItems.map((entry) => entry.check),
      aboutTheOriginalClaim: verdict.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE && unboundItems.length === 0,
      aboutTheInputAsGiven: true,
      analysisCapability: verdict.analysisCapability,
      computedBy: verdict.computedBy,
      trustBoundary: verdict.trustBoundary,
      // P1-A. Who made the evidence, by what method, within what scope, and
      // what PCS itself did not do. An attribution without this reads as PCS
      // having checked the paper, which it has not.
      evidence: provenance,
      // Both things can be wrong at once, and a reader needs to be told both:
      // an incomplete contract and an unbound result are different failures
      // and one must not silence the other.
      warning: [
        unboundItems.length
          ? `${unboundItems.length} of ${items.length} results are not bound to the reviewed proposition: ${unboundItems.map((e) => e.check).join('; ')}. A result computed from another expression, over another domain, or under other assumptions is not a result about this claim.`
          : null,
        verdict.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE
          ? `Attribution rests on ${provenance.kind}, recorded by ${provenance.createdBy ?? 'nobody named'}. PCS did not independently confirm that the machine-readable form means what the paper says.`
          : 'The checks below ran on the machine-readable form. Until every contract layer is met, they establish nothing about what the author wrote, however exact they are.',
      ].filter(Boolean).join(' '),
    } : {
      verdict: 'NOT_APPLICABLE',
      means: 'No source and semantic contract was supplied with this report, so no claim is made about an original paper. The results are about the inputs as given.',
      unmetLayers: [],
      aboutTheOriginalClaim: false,
      aboutTheInputAsGiven: true,
    },
    publication: PUBLICATION,
    howToDisagree: [
      'Every item names what to re-run. Run it.',
      'If you get a different number, that is a finding: open an Independent Reproduction issue with both numbers and your environment.',
      'If a check is wrong in principle rather than in arithmetic, open a Scientific Error Report. PCS applies the same standard to its own papers.',
    ],
    notes,
  };
}

/* A report is lines, and each line is read as the report's own word. Text that
 * came from outside must therefore stay on its line and look like text: a line
 * break in the name of a check used to be enough to add a row, or a whole
 * `BOUND` verdict, that no computation stood behind. */
const oneLine = (s) => String(s).replace(/\s*[\r\n\u2028\u2029\u0085\v\f]+\s*/g, ' ');
const inert = (s) => oneLine(s).replace(/<(?=[A-Za-z/!?])/g, '\\<');
const text = (s) => inert(s).replace(/`/g, '\\`');
const escapePipes = (s) => text(s).replace(/\|/g, '\\|');
/** Free prose: may use Markdown inside its line, may not start a block. */
const prose = (s) => inert(s).replace(/^\s*(?=[#>]|```|~~~)/, '\\');
/** Longer than any run of backticks inside, so the content cannot close it. */
const ticks = (s, least) => '`'.repeat(Math.max(least, ...[...s.matchAll(/`+/g)].map((m) => m[0].length + 1)));
const code = (s) => { const line = oneLine(s); const t = ticks(line, 1); return t.length > 1 ? `${t} ${line} ${t}` : `\`${line}\``; };
const codeCell = (s) => code(s).replace(/\|/g, '\\|');

export function toMarkdown(report) {
  const lines = [];
  lines.push(`# PCS verification report: ${text(report.subject)}`);
  lines.push('');
  lines.push(`- Produced: ${report.producedAtUtc}`);
  lines.push(`- Source: ${code(report.source.identifier)}`);
  if (report.source.sha256) lines.push(`- Source SHA-256: ${code(report.source.sha256)}`);
  if (report.engine) lines.push(text(`- Engine: ${report.engine.module ?? 'PCS'} ${report.engine.modelVersion ?? ''}`.trim()));
  if (report.author) lines.push(`- Reported by: ${text(report.author)}`);
  lines.push('');
  lines.push('| Check | Executed | Domain | Status | Establishes | Does NOT establish |');
  lines.push('|---|---|---|---|---|---|');
  for (const item of report.items) {
    lines.push(
      `| ${escapePipes(item.check)} `
      + `| ${item.executedExpression ? codeCell(item.executedExpression) : '_not recorded_'}${item.executionRecord ? ' (**not run here**)' : ''} `
      + `| ${item.executedDomain ? codeCell(item.executedDomain) : '_not recorded_'} `
      + `| \`${item.status}\` | ${escapePipes(item.establishes)} | ${escapePipes(item.doesNotEstablish)} |`,
    );
  }
  for (const item of report.items.filter((i) => i.executionRecord)) {
    lines.push('');
    lines.push(`**${NOT_PRODUCED_HERE}: ${text(item.check)}.** The status in this row was not computed by this run, because ${item.executionRecord.reasons.join('; and ')}.`);
  }
  lines.push('');
  const attribution = report.attribution;
  lines.push(`## What these results are about: \`${attribution.verdict}\``);
  lines.push('');
  lines.push(attribution.means);
  if (attribution.evidence) {
    lines.push('');
    lines.push(`- Evidence: **${attribution.evidence.kind}** - ${attribution.evidence.kindMeans}`);
    lines.push(`- Recorded by: ${text(attribution.evidence.createdBy ?? '_nobody named_')}`);
    lines.push(`- Method: ${text(attribution.evidence.method ?? '_not stated_')}`);
    lines.push(`- Review coverage: \`${attribution.evidence.coverage}\``);
    if (attribution.evidence.scopeAsWritten) lines.push(`- Scope as written: ${escapePipes(attribution.evidence.scopeAsWritten)}`);
    lines.push(`- Bound to the reviewed text: ${attribution.evidence.locator.boundToContent ? 'yes' : '**no**'}`);
    // Worded so that no fragment of this line reads as the claim it denies.
    // "PCS independently confirmed the equivalence: no" contains, verbatim,
    // the sentence a reader skimming - or a grep - is looking for.
    lines.push('- Independent confirmation by PCS: **none**');
    lines.push('');
    lines.push('PCS did not:');
    for (const item of attribution.evidence.pcsDidNot) lines.push(`- ${item}`);
  }
  if (attribution.resultBinding?.length) {
    lines.push('');
    lines.push('Each result, and what it was computed from:');
    for (const row of attribution.resultBinding) {
      lines.push(`- ${escapePipes(row.check)}: \`${row.binding}\``
        + (row.executedExpression ? ` on ${codeCell(row.executedExpression)}` : '')
        + (row.executedDomain ? ` over ${codeCell(row.executedDomain)}` : ''));
      for (const reason of row.reasons) lines.push(`  - ${escapePipes(reason)}`);
    }
  }
  if (attribution.unmetLayers?.length) {
    lines.push('');
    lines.push(`Unmet contract layers: ${attribution.unmetLayers.map((l) => `\`${l}\``).join(', ')}.`);
  }
  if (attribution.warning) {
    lines.push('');
    lines.push(prose(attribution.warning));
  }
  lines.push('');
  lines.push('## This report does not say the paper is correct');
  lines.push('');
  lines.push('There is no overall score, deliberately. Read the rows.');
  lines.push('');
  lines.push(report.executionVersusProof.warning);
  lines.push('');
  lines.push('## How to contradict it');
  lines.push('');
  for (const line of report.howToDisagree) lines.push(`- ${line}`);
  const reproducible = report.items.filter((i) => i.reproduceWith);
  if (reproducible.length) {
    lines.push('');
    lines.push('### Commands');
    lines.push('');
    const fence = ticks(reproducible.map((item) => String(item.reproduceWith)).join('\n'), 3);
    lines.push(fence);
    for (const item of reproducible) lines.push(item.reproduceWith);
    lines.push(fence);
  }
  if (report.notes.length) {
    lines.push('');
    lines.push('## Notes');
    lines.push('');
    for (const note of report.notes) lines.push(`- ${prose(note)}`);
  }
  lines.push('');
  lines.push(`_${report.publication.means}_`);
  return lines.join('\n') + '\n';
}

export function toJSON(report) {
  return JSON.stringify(report, null, 2) + '\n';
}
