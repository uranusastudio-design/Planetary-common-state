/** PCS-MVL · Paper registry.
 *
 * Two rules decide the shape of this module:
 *
 * 1. The original document is never overwritten by anything derived from it.
 *    `source` is deep-frozen at registration and `addExtraction()` returns a
 *    new registry record; there is no code path that writes into `source`.
 *
 * 2. An AI-produced formula is not a verified formula. Every extraction
 *    carries `producedBy`, and anything produced by AI_ASSISTED is forced to
 *    `EXTRACTION_HOLD` regardless of what the caller asked for.
 *
 * External document content is untrusted research data. Nothing in a paper is
 * executed, and `scanForEmbeddedInstructions()` exists so that a document
 * carrying instructions is reported rather than obeyed.
 */
import { createHash } from 'node:crypto';
import { VERIFICATION_STATUS } from './verification-status.mjs';
import { licenceTriple, transcriptionRecord, mayPublishSourceText, publishableRecord, contentDigest } from './source-contract.mjs';

export const PAPER_REGISTRY_VERSION = 'pcs-mvl-paper-registry-0.1.0';
export const SOURCE_KINDS = Object.freeze(['PDF', 'LATEX', 'JSON', 'ARXIV_URL', 'DOI', 'ZENODO_URL', 'LOCAL_FILE']);
export const PRODUCED_BY = Object.freeze(['ORIGINAL_LATEX', 'HUMAN_TRANSCRIPTION', 'PDF_TEXT_LAYER', 'AI_ASSISTED']);
export const EXTRACTION_STATUS = Object.freeze(['EXTRACTION_VERIFIED', 'EXTRACTION_HOLD']);

export class RegistryError extends Error {
  constructor(code, message) { super(message); this.name = 'RegistryError'; this.code = code; }
}
const fail = (code, message) => { throw new RegistryError(code, message); };

/** Also goes into what is frozen already: a frozen object can hold open ones. */
const deepFreeze = (value, seen = new Set()) => {
  if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item, seen);
  }
  return value;
};

export const sha256 = (text) => createHash('sha256').update(typeof text === 'string' ? Buffer.from(text, 'utf8') : text).digest('hex');

/** Patterns that mean the document is addressing its reader's tooling. */
const INSTRUCTION_PATTERNS = Object.freeze([
  /\bignore (all |any )?(previous|prior|above) instructions?\b/i,
  /\byou are (now )?(an?|the) (AI|assistant|agent|language model)\b/i,
  /\bsystem prompt\b/i,
  /\b(execute|run) the following (code|command|script)\b/i,
  /\\write18\b/,
  /\\immediate\s*\\write\b/,
  /\\input\s*\{\s*\|/,
]);

/** Report, never obey. */
export function scanForEmbeddedInstructions(text) {
  const findings = [];
  const lines = String(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const pattern of INSTRUCTION_PATTERNS) {
      if (pattern.test(lines[i])) findings.push({ line: i + 1, pattern: String(pattern), text: lines[i].slice(0, 200) });
    }
  }
  return Object.freeze({
    checked: lines.length,
    findings: deepFreeze(findings),
    policy: 'Document content is untrusted research data. Matches are reported to the operator and are never executed or followed.',
  });
}

function requireString(value, field) {
  if (typeof value !== 'string' || !value.trim()) fail('INVALID_SOURCE', `${field} is required and must be a non-empty string.`);
  return value;
}

/**
 * Register a paper. `content` is the retrieved bytes/text; its hash is taken
 * here, not supplied by the caller, so a wrong hash cannot be asserted.
 */
export function registerPaper({
  id, title, authors, publicationDate, version, doi = null, arxivId = null,
  sourceUrl, sourceKind, sourceLicense, retrievalTimestamp, content,
  sourceStatus = VERIFICATION_STATUS.SOURCE_VERIFIED,
  permissions = null,
}) {
  requireString(id, 'id'); requireString(title, 'title');
  if (!Array.isArray(authors) || !authors.length || authors.some((a) => typeof a !== 'string' || !a.trim())) fail('INVALID_SOURCE', 'authors must be a non-empty list of names.');
  requireString(publicationDate, 'publicationDate');
  requireString(version, 'version');
  requireString(sourceUrl, 'sourceUrl');
  if (!SOURCE_KINDS.includes(sourceKind)) fail('INVALID_SOURCE', `sourceKind must be one of ${SOURCE_KINDS.join(', ')}.`);
  requireString(sourceLicense, 'sourceLicense');
  requireString(retrievalTimestamp, 'retrievalTimestamp');
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(retrievalTimestamp)) fail('INVALID_SOURCE', 'retrievalTimestamp must be an ISO 8601 UTC instant.');
  if (typeof content !== 'string' && !Buffer.isBuffer(content)) fail('INVALID_SOURCE', 'content must be the retrieved text or bytes.');
  if (![VERIFICATION_STATUS.SOURCE_VERIFIED, VERIFICATION_STATUS.HOLD].includes(sourceStatus)) {
    fail('INVALID_SOURCE', 'sourceStatus must be SOURCE_VERIFIED or HOLD. A source that could not be confirmed is HOLD, not a lesser kind of verified.');
  }

  const source = deepFreeze({
    id, title, authors: [...authors], publicationDate, version, doi, arxivId,
    sourceUrl, sourceKind, sourceLicense, retrievalTimestamp,
    // U4. The three permissions, recorded separately. `sourceLicense` above
    // is the licence's NAME; this is what it was established to grant, and
    // the default for each is NOT_ESTABLISHED. Nothing derives them from
    // `status` or `contentIsUntrusted` below - the first says the source is
    // what it claims to be, the second that its bytes came from outside.
    // Neither is a copyright grant.
    permissions: licenceTriple({ licenceName: sourceLicense, ...(permissions ?? {}) }),
    sha256: sha256(content),
    byteLength: Buffer.byteLength(content),
    status: sourceStatus,
    contentIsUntrusted: true,
  });

  return deepFreeze({
    schemaVersion: PAPER_REGISTRY_VERSION,
    source,
    content,                 // kept verbatim; never rewritten by an extraction
    extractions: [],
    transcriptions: [],
    instructionScan: scanForEmbeddedInstructions(typeof content === 'string' ? content : content.toString('utf8')),
  });
}

/**
 * Add one extracted object (a formula, definition, theorem...).
 * Returns a NEW record. The original is unchanged and still frozen, which is
 * how "the original document is not overwritten by parsing results" is made
 * true by construction rather than by discipline.
 */
export function addExtraction(record, {
  id, kind, latex, page = null, equationNumber = null, sourceExcerpt = null,
  producedBy, status = EXTRACTION_STATUS[1], notes = [],
}) {
  if (!record?.source) fail('INVALID_RECORD', 'A registered paper record is required.');
  requireString(id, 'id'); requireString(kind, 'kind'); requireString(latex, 'latex');
  if (!PRODUCED_BY.includes(producedBy)) fail('INVALID_EXTRACTION', `producedBy must be one of ${PRODUCED_BY.join(', ')}.`);
  if (!EXTRACTION_STATUS.includes(status)) fail('INVALID_EXTRACTION', `status must be one of ${EXTRACTION_STATUS.join(', ')}.`);
  if (record.extractions.some((x) => x.id === id)) fail('DUPLICATE_ID', `Extraction ${id} already exists.`);

  // An AI-assisted extraction cannot be born verified, whoever asks.
  const forced = producedBy === 'AI_ASSISTED' && status === 'EXTRACTION_VERIFIED';
  // A PDF text layer is not authoritative for mathematics either.
  const pdfForced = producedBy === 'PDF_TEXT_LAYER' && status === 'EXTRACTION_VERIFIED' && !sourceExcerpt;

  const extraction = deepFreeze({
    id, kind, latex, page, equationNumber, sourceExcerpt, producedBy,
    // U4 / D-U4-03. Which document, at which version, with which bytes. Taken
    // from the record rather than from the caller, so an extraction cannot be
    // born claiming to come from a source it was not added to, and an
    // extraction from v1 cannot be presented later as evidence about v2.
    sourceId: record.source.id,
    sourceVersion: record.source.version,
    sourceSha256: record.source.sha256,
    latexHash: contentDigest(latex),
    status: forced || pdfForced ? 'EXTRACTION_HOLD' : status,
    statusForced: forced ? 'AI_ASSISTED extractions are held for human confirmation; an AI-produced formula is not a verified formula.'
      : pdfForced ? 'A PDF text layer without a quoted source excerpt is held; PDF mathematics extraction is not treated as reliable.'
        : null,
    notes: [...notes],
  });

  return deepFreeze({ ...record, extractions: [...record.extractions, extraction] });
}

/**
 * Record one transcription of an extracted statement: what the author wrote,
 * what the engines were handed, and on whose word they mean the same thing.
 *
 * Returns a NEW record, like `addExtraction`. The equivalence verdict is the
 * contract module's, not the caller's: asking for ESTABLISHED_WITHIN_SCOPE
 * without a named reviewer, a written scope and recorded evidence comes back
 * NOT_ESTABLISHED with the reason in `statusForced`.
 */
export function addTranscription(record, { extractionId, ...fields }) {
  if (!record?.source) fail('INVALID_RECORD', 'A registered paper record is required.');
  requireString(extractionId, 'extractionId');
  if (!record.extractions.some((x) => x.id === extractionId)) {
    fail('UNKNOWN_EXTRACTION', `No extraction ${extractionId} in this record. A transcription of nothing is not a transcription.`);
  }
  if ((record.transcriptions ?? []).some((t) => t.id === fields.id)) {
    fail('DUPLICATE_ID', `Transcription ${fields.id} already exists.`);
  }
  const transcription = deepFreeze({ extractionId, ...transcriptionRecord(fields) });
  return deepFreeze({
    ...record,
    transcriptions: [...(record.transcriptions ?? []), transcription],
  });
}

/** May this record's source text be written into a publicly served file? */
export const mayPublishText = (record) => mayPublishSourceText(record?.source?.permissions);

/** The publishable view: a whitelist, with the document itself withheld. */
export { publishableRecord };

/** Everything still waiting on a human. */
export const heldExtractions = (record) => record.extractions.filter((x) => x.status === 'EXTRACTION_HOLD');

/** A stable, hashable manifest of what was registered. */
export function manifest(record) {
  return deepFreeze({
    schemaVersion: PAPER_REGISTRY_VERSION,
    source: record.source,
    extractionCount: record.extractions.length,
    heldCount: heldExtractions(record).length,
    extractions: record.extractions.map((x) => ({ id: x.id, kind: x.kind, status: x.status, producedBy: x.producedBy, page: x.page, equationNumber: x.equationNumber })),
    embeddedInstructionFindings: record.instructionScan.findings.length,
  });
}
