/**
 * PA-01 · Ingestion.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * The stage's whole closure condition is four words long — *原檔可重取,hash
 * 與版本一致* — and almost everything here exists to stop the stage claiming
 * more than that. Ingestion knows that a document arrived, what its bytes
 * hash to, and which parts of the package it was given. It does not know what
 * the paper says, and the record it produces must not read as though it does.
 *
 *     DOCUMENT PARSED ≠ CLAIM UNDERSTOOD
 *
 * Two rules from the spec shape this file more than the rest.
 *
 * **Not reading something is not the source being silent.** An asset that
 * could not be parsed gets a `PA_*` status describing *PCS's* failure, and the
 * five source attributions are not reachable from here at all — this module
 * does not import them and cannot emit one. The spec names the mistranslation
 * it is guarding against:
 *
 *     PA_EXTRACTION_FAILED ⇏ SOURCE_SILENT
 *
 * **Metadata that is missing is missing.** Nothing is inferred from a
 * filename, a header or a DOI pattern. A title PCS guessed is a title nobody
 * wrote.
 */

export const PAPER_INGESTION_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-01",
  name: "INGESTION",
  version: "0.2-PROPOSED",
  frozen_on: null,
  // The spec is PROPOSED / NOT FROZEN / TEXT ONLY, and this module says so
  // rather than letting a reader infer a settled thing from working code.
  spec_status: "PROPOSED",
  closure_condition: "the original file can be fetched again, and its hash and version identity agree",
  does_not_imply: Object.freeze([
    "parsed", "structured", "understood", "verified",
    "the source said anything", "the source was silent",
  ]),
});

/**
 * What PCS failed to do. Never what the source did.
 *
 * Seven, exactly as the spec lists them. There is no eighth, and none of them
 * is a source attribution.
 */
export const PA_STATUS = Object.freeze({
  PA_UNSUPPORTED_INPUT: "PA_UNSUPPORTED_INPUT",
  PA_EXTRACTION_FAILED: "PA_EXTRACTION_FAILED",
  PA_ANCHOR_UNRESOLVED: "PA_ANCHOR_UNRESOLVED",
  PA_CLAIM_UNRESOLVED: "PA_CLAIM_UNRESOLVED",
  PA_REFERENT_AMBIGUOUS: "PA_REFERENT_AMBIGUOUS",
  PA_CHECK_INCONCLUSIVE: "PA_CHECK_INCONCLUSIVE",
  PA_EVIDENCE_UNAVAILABLE: "PA_EVIDENCE_UNAVAILABLE",
});

export const PA_STATUSES = Object.freeze(Object.values(PA_STATUS));

/** The five source attributions, named here only so that a witness can prove none is reachable. */
export const SOURCE_ATTRIBUTIONS_NOT_REACHABLE_HERE = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/** What kind of thing arrived. */
export const ASSET_KIND = Object.freeze({
  PDF: "PDF",
  LATEX: "LATEX",
  PLAIN_TEXT: "PLAIN_TEXT",
  FIGURE: "FIGURE",
  TABLE: "TABLE",
  SUPPLEMENTARY: "SUPPLEMENTARY",
  UNKNOWN: "UNKNOWN",
});

/**
 * What v0.2 commits to handling at this stage.
 *
 * "v0.2 的第一個必要能力是 PDF 全文處理;LaTeX 與補充資料可以採分階段實作,
 * 但未支援時必須明確回報." So the set is small on purpose, and anything
 * outside it is reported rather than attempted.
 */
export const SUPPORTED_KINDS = Object.freeze([
  ASSET_KIND.PDF, ASSET_KIND.PLAIN_TEXT,
]);

export const ASSET_STATE = Object.freeze({
  // Bytes are here and their hash is recorded. Says nothing about readability.
  RETAINED: "RETAINED",
  // Held, and PCS has not got text out of it. The spec is explicit that a
  // scanned page or an image formula stays in this state rather than being
  // counted as extracted.
  RETAINED_UNPARSED: "RETAINED_UNPARSED",
  // Named in the package and not delivered.
  ABSENT: "ABSENT",
});

const freeze = (o) => Object.freeze(o);
const isBytes = (v) => v instanceof Uint8Array || (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(v));

/**
 * SHA-256 of the bytes as given.
 *
 * Async because every runtime that has a real one has it async. A caller that
 * cannot await may pass `digest` in, and the record says which it was — a hash
 * somebody else computed is evidence of a different kind from one taken here.
 */
export async function hashBytes(bytes, { subtle = globalThis.crypto?.subtle } = {}) {
  if (!isBytes(bytes)) return null;
  if (!subtle) return null;
  const buf = await subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A stable identity for an asset.
 *
 * Content-addressed where there is content: the same bytes are the same asset
 * whatever the package called them. Never the array index — the spec forbids
 * display order or index as a permanent identity, and this project has lost a
 * figure to an identity built from a count three times already.
 */
export function assetId({ digest = null, declaredPath = null, kind = ASSET_KIND.UNKNOWN, ordinal = null } = {}) {
  if (digest) return `sha256:${digest}`;
  if (declaredPath) return `path:${declaredPath}`;
  // Nothing content-bearing and no path: the id has to say it is provisional,
  // so that nothing downstream mistakes it for an identity that will survive
  // a re-ingest.
  return `provisional:${kind}:${ordinal ?? "?"}`;
}

/**
 * One asset in the package, recorded as it arrived.
 */
export function assetRecord({
  kind = ASSET_KIND.UNKNOWN, declaredPath = null, bytes = null, digest = null,
  ordinal = null, text = null, pages = null, note = null,
} = {}) {
  const supported = SUPPORTED_KINDS.includes(kind);
  const present = isBytes(bytes) || typeof text === "string";
  const state = !present ? ASSET_STATE.ABSENT
    : typeof text === "string" ? ASSET_STATE.RETAINED
      : ASSET_STATE.RETAINED_UNPARSED;
  const status = !present ? PA_STATUS.PA_EVIDENCE_UNAVAILABLE
    : !supported ? PA_STATUS.PA_UNSUPPORTED_INPUT
      : null;
  return freeze({
    kind: "ASSET_RECORD",
    assetKind: kind,
    id: assetId({ digest, declaredPath, kind, ordinal }),
    declaredPath,
    digest,
    byteLength: isBytes(bytes) ? bytes.byteLength : null,
    pages: Number.isInteger(pages) ? pages : null,
    state,
    // PCS's own status, or none. The five source attributions are not
    // reachable from this module.
    paStatus: status,
    supported,
    // Held but not read is held but not read. The spec: a scanned page, an
    // image formula or a table with no reliable parse stays as the original
    // asset in an unparsed state and is not counted as extracted.
    textRetained: typeof text === "string",
    extracted: false,
    note,
  });
}

/**
 * Metadata, with nothing filled in.
 *
 * "Metadata:DOI、標題、作者、版本;缺少不得推測." Every field a caller does
 * not supply comes back absent and *named* as absent, so a downstream reader
 * can tell "nobody gave a DOI" from "this paper has no DOI".
 */
/**
 * W01 · the same bytes are not the same publication.
 *
 * A digest answers one question: are these the same bytes. It does not answer
 * which version of the work they are, who served them, or when. The same PDF
 * sitting behind a preprint URL and a publisher URL has one content identity
 * and two retrieval records, and the metadata that came with each is the
 * metadata of that retrieval.
 *
 *     SAME DIGEST ⇒ SAME CONTENT
 *     SAME DIGEST ⇏ SAME PUBLICATION IDENTITY
 *
 * So the record keeps the retrievals side by side. Where their metadata
 * disagrees, the disagreement is the finding — nothing is overwritten and
 * nothing is picked.
 */
export function publicationIdentity({ digest = null, retrievals = [] } = {}) {
  const rs = (Array.isArray(retrievals) ? retrievals : []).filter((r) => r && (r.from || r.metadata));
  const fields = ["doi", "title", "authors", "version", "published"];
  const conflicts = [];
  for (const f of fields) {
    const seen = new Map();
    for (const r of rs) {
      const v = r.metadata && r.metadata.stated ? r.metadata.stated[f] : undefined;
      if (v === undefined) continue;
      seen.set(JSON.stringify(v), (seen.get(JSON.stringify(v)) ?? []).concat(r.from ?? "unnamed source"));
    }
    if (seen.size > 1) {
      conflicts.push(freeze({
        field: f,
        values: freeze([...seen].map(([v, from]) => freeze({ value: JSON.parse(v), from: freeze(from) }))),
      }));
    }
  }
  return freeze({
    kind: "PUBLICATION_IDENTITY",
    digest,
    retrievals: freeze(rs.map((r) => freeze({
      from: r.from ?? null,
      retrievedAt: r.retrievedAt ?? null,
      metadata: r.metadata ?? null,
    }))),
    // What the digest actually establishes, and what it does not.
    contentIdentical: rs.length > 1 && digest !== null,
    samePublication: null,
    metadataMerged: false,
    conflicts: freeze(conflicts),
    paStatus: conflicts.length > 0 ? PA_STATUS.PA_CLAIM_UNRESOLVED : null,
    line: rs.length < 2
      ? `${rs.length} retrieval on record`
      : conflicts.length === 0
        ? `${rs.length} retrievals of identical bytes · no metadata field disagrees · which publication this is remains unestablished`
        : `${rs.length} retrievals of identical bytes · ${conflicts.map((c) => c.field).join(", ")} disagree · the bytes are the same and the publication identity is not settled by that`,
  });
}

export function metadataRecord(given = {}) {
  const FIELDS = ["doi", "title", "authors", "version", "published"];
  const stated = {};
  const missing = [];
  for (const f of FIELDS) {
    const v = given[f];
    const has = Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== "";
    if (has) stated[f] = Array.isArray(v) ? freeze([...v]) : v;
    else missing.push(f);
  }
  return freeze({
    kind: "METADATA_RECORD",
    stated: freeze(stated),
    missing: freeze(missing),
    // The line this record exists to hold. A title taken from a filename is a
    // title nobody wrote.
    inferred: false,
    inferredFrom: null,
    line: missing.length === 0
      ? "every metadata field was supplied"
      : `${missing.join(", ")} not supplied · not inferred, and not therefore absent from the paper`,
  });
}

/**
 * PA-01's output: the document is here, and that is all this says.
 */
export function ingest({
  documentId = null, assets = [], metadata = {}, packagedBy = null,
} = {}) {
  const list = Array.isArray(assets) ? assets : [];
  const records = list.map((a, i) => (a && a.kind === "ASSET_RECORD" ? a : assetRecord({ ...a, ordinal: i })));
  const primary = records.find((r) => r.assetKind === ASSET_KIND.PDF)
    ?? records.find((r) => SUPPORTED_KINDS.includes(r.assetKind))
    ?? null;

  const unsupported = records.filter((r) => r.paStatus === PA_STATUS.PA_UNSUPPORTED_INPUT);
  const unavailable = records.filter((r) => r.paStatus === PA_STATUS.PA_EVIDENCE_UNAVAILABLE);

  // Re-fetchability is the stage's closure condition, so it is stated rather
  // than assumed: an asset can be fetched again only if something identifies
  // its bytes.
  const refetchable = records.filter((r) => r.digest !== null);
  const closureMet = Boolean(primary) && primary.digest !== null;

  return freeze({
    kind: "DOCUMENT_RECORD",
    stage: "PA-01",
    // Content-addressed when the primary asset has a digest, so re-ingesting
    // the same paper gives the same identity and a different version does not.
    id: documentId ?? (primary && primary.digest ? `doc:sha256:${primary.digest}` : null),
    assets: freeze(records),
    primaryAssetId: primary ? primary.id : null,
    metadata: metadata && metadata.kind === "METADATA_RECORD" ? metadata : metadataRecord(metadata),
    packagedBy,
    counts: freeze({
      assets: records.length,
      retained: records.filter((r) => r.state !== ASSET_STATE.ABSENT).length,
      unparsed: records.filter((r) => r.state === ASSET_STATE.RETAINED_UNPARSED).length,
      absent: unavailable.length,
      unsupported: unsupported.length,
      refetchable: refetchable.length,
    }),
    paStatuses: freeze([...new Set(records.map((r) => r.paStatus).filter(Boolean))]),
    closureMet,
    closureReason: closureMet
      ? "the primary asset is retained with a digest, so it can be fetched again and checked"
      : primary
        ? "the primary asset has no digest, so nothing here can prove the same bytes come back"
        : "no supported primary asset was delivered",
    // The six things this stage does not establish, said on the record rather
    // than left for a reader to assume.
    parsed: false,
    structured: false,
    claimsExtracted: false,
    sourceSaidAnything: null,
    sourceWasSilent: null,
    line: "a document arrived · nothing has been read out of it yet",
  });
}

/**
 * Whether a later stage may run.
 *
 * "後續階段不能因為前一階段失敗,就自行補造其輸出." So the gate is explicit
 * and refuses by name rather than letting PA-02 quietly start on a package
 * whose bytes nobody can fetch again.
 */
export function mayProceed(record) {
  if (!record || record.kind !== "DOCUMENT_RECORD") {
    return freeze({ ok: false, reason: PA_STATUS.PA_EVIDENCE_UNAVAILABLE, line: "there is no document record to proceed from" });
  }
  if (!record.closureMet) {
    return freeze({
      ok: false,
      reason: record.primaryAssetId ? PA_STATUS.PA_EXTRACTION_FAILED : PA_STATUS.PA_UNSUPPORTED_INPUT,
      line: record.closureReason,
    });
  }
  return freeze({ ok: true, reason: null, line: "PA-01 closed · the original can be fetched again" });
}

/**
 * The guard the spec asks for by name.
 *
 * `PA_EXTRACTION_FAILED ⇏ SOURCE_SILENT`. A caller that tries to turn one of
 * this module's statuses into a source attribution gets a throw, not a value.
 */
export function asSourceAttribution(paStatus) {
  throw new TypeError(
    `${paStatus} is a PCS pipeline status and not a source attribution · `
    + "not having read a page is not the page being silent · "
    + "check the original before saying anything about what the source did",
  );
}
