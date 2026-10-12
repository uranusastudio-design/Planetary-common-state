/**
 * PA-01 · Ingestion.
 *
 * Rule 8 throughout: every rule gets a witness that fires and one that does
 * not. The two the spec cares most about are the two this stage is most
 * likely to break, so they come first:
 *
 *     PA_EXTRACTION_FAILED ⇏ SOURCE_SILENT
 *     missing metadata is missing, not inferred
 */
import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

import {
  PAPER_INGESTION_SPEC, PA_STATUS, PA_STATUSES, ASSET_KIND, ASSET_STATE,
  SUPPORTED_KINDS, SOURCE_ATTRIBUTIONS_NOT_REACHABLE_HERE,
  hashBytes, assetId, assetRecord, metadataRecord, publicationIdentity, ingest, mayProceed,
  asSourceAttribution,
} from "./pcs-paper-ingestion.js";

const bytes = (s) => new TextEncoder().encode(s);
const digestOf = (s) => hashBytes(bytes(s), { subtle: webcrypto.subtle });

// ---------------------------------------------------------------------------
// 1 · Not having read something is not the source being silent
// ---------------------------------------------------------------------------

test("a page PCS could not read gets a PCS status, never a source attribution", async () => {
  // The spec names this mistranslation directly: a formula that will not come
  // out of a scanned page is PA_EXTRACTION_FAILED, and until someone has
  // looked at the original page nobody may say the source lacks a formula.
  const scanned = assetRecord({
    kind: ASSET_KIND.PDF, declaredPath: "paper.pdf",
    bytes: bytes("%PDF-1.7 scanned"), digest: await digestOf("%PDF-1.7 scanned"),
    pages: 12,
  });
  assert.equal(scanned.state, ASSET_STATE.RETAINED_UNPARSED);
  assert.equal(scanned.extracted, false, "held is not read");
  assert.equal(scanned.textRetained, false);

  // Fires: the module cannot produce a source attribution at all.
  for (const a of SOURCE_ATTRIBUTIONS_NOT_REACHABLE_HERE) {
    assert.ok(!PA_STATUSES.includes(a), `${a} is not one of this layer's statuses`);
  }
  assert.throws(() => asSourceAttribution(PA_STATUS.PA_EXTRACTION_FAILED), /not a source attribution/);
  assert.throws(() => asSourceAttribution(PA_STATUS.PA_EXTRACTION_FAILED), /not the page being silent/);

  // Does not fire: a document record never claims to know what the source said.
  const doc = ingest({ assets: [scanned] });
  assert.equal(doc.sourceSaidAnything, null);
  assert.equal(doc.sourceWasSilent, null);
  assert.equal(doc.parsed, false);
});

test("an unsupported format is reported, never guessed at", async () => {
  const supplementary = assetRecord({
    kind: ASSET_KIND.SUPPLEMENTARY, declaredPath: "supp.zip",
    bytes: bytes("PK\u0003\u0004"), digest: await digestOf("PK\u0003\u0004"),
  });
  assert.equal(supplementary.paStatus, PA_STATUS.PA_UNSUPPORTED_INPUT);
  assert.equal(supplementary.supported, false);
  // Still retained: an unsupported asset is kept, not dropped.
  assert.equal(supplementary.state, ASSET_STATE.RETAINED_UNPARSED);
  assert.equal(supplementary.digest.length, 64);

  // Does not fire: PDF and plain text are what v0.2 commits to.
  assert.deepEqual([...SUPPORTED_KINDS], [ASSET_KIND.PDF, ASSET_KIND.PLAIN_TEXT]);
  const pdf = assetRecord({ kind: ASSET_KIND.PDF, bytes: bytes("x"), digest: await digestOf("x") });
  assert.equal(pdf.paStatus, null);
  assert.equal(pdf.supported, true);
});

// ---------------------------------------------------------------------------
// 2 · Missing metadata is missing
// ---------------------------------------------------------------------------

test("a field nobody supplied is named as not supplied, and never inferred", () => {
  const m = metadataRecord({ title: "A paper about something" });
  assert.deepEqual([...m.missing].sort(), ["authors", "doi", "published", "version"]);
  assert.equal(m.inferred, false);
  assert.equal(m.inferredFrom, null);
  assert.match(m.line, /not inferred, and not therefore absent from the paper/);
  assert.equal(m.stated.doi, undefined, "nothing was filled in");

  // Does not fire: a complete package reports nothing missing.
  const full = metadataRecord({ doi: "10.0/x", title: "T", authors: ["A"], version: "v2", published: "2026" });
  assert.deepEqual([...full.missing], []);
  assert.match(full.line, /every metadata field was supplied/);

  // An empty string is not a title.
  assert.ok(metadataRecord({ title: "" }).missing.includes("title"));
  assert.ok(metadataRecord({ authors: [] }).missing.includes("authors"));
});

// ---------------------------------------------------------------------------
// 3 · The closure condition, stated rather than assumed
// ---------------------------------------------------------------------------

test("PA-01 closes only when the original can be fetched again", async () => {
  const withDigest = ingest({
    assets: [{ kind: ASSET_KIND.PDF, declaredPath: "p.pdf", bytes: bytes("%PDF"), digest: await digestOf("%PDF"), pages: 9 }],
  });
  assert.equal(withDigest.closureMet, true);
  assert.match(withDigest.closureReason, /can be fetched again/);
  assert.equal(mayProceed(withDigest).ok, true);

  // Fires: bytes with no digest cannot prove the same bytes come back.
  const noDigest = ingest({ assets: [{ kind: ASSET_KIND.PDF, bytes: bytes("%PDF") }] });
  assert.equal(noDigest.closureMet, false);
  assert.match(noDigest.closureReason, /no digest/);
  const blocked = mayProceed(noDigest);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, PA_STATUS.PA_EXTRACTION_FAILED);

  // Fires: nothing supported was delivered at all.
  const nothing = ingest({ assets: [{ kind: ASSET_KIND.FIGURE, bytes: bytes("png") }] });
  assert.equal(nothing.closureMet, false);
  assert.equal(mayProceed(nothing).reason, PA_STATUS.PA_UNSUPPORTED_INPUT);
  assert.equal(mayProceed(null).ok, false);
});

test("the same bytes are the same document, and different bytes are not", async () => {
  // Stable IDs, and not from position: the spec forbids display order or an
  // array index as a permanent identity, and this project has lost figures to
  // exactly that three times.
  const a = ingest({ assets: [{ kind: ASSET_KIND.PDF, bytes: bytes("one"), digest: await digestOf("one") }] });
  const b = ingest({ assets: [
    { kind: ASSET_KIND.FIGURE, bytes: bytes("fig"), digest: await digestOf("fig") },
    { kind: ASSET_KIND.PDF, bytes: bytes("one"), digest: await digestOf("one") },
  ] });
  assert.equal(a.id, b.id, "the same paper in a different package position is the same document");
  assert.equal(a.primaryAssetId, b.primaryAssetId);

  const c = ingest({ assets: [{ kind: ASSET_KIND.PDF, bytes: bytes("two"), digest: await digestOf("two") }] });
  assert.notEqual(a.id, c.id, "a different version is a different document");

  // And an id with no content behind it says it is provisional.
  assert.match(assetId({ kind: ASSET_KIND.PDF, ordinal: 0 }), /^provisional:/);
  assert.match(assetId({ declaredPath: "x.pdf" }), /^path:/);
  assert.match(assetId({ digest: "abc" }), /^sha256:abc$/);
});

// ---------------------------------------------------------------------------
// 4 · The stage does not claim the stages after it
// ---------------------------------------------------------------------------

test("ingestion says a document arrived and nothing more", async () => {
  const doc = ingest({
    assets: [{ kind: ASSET_KIND.PDF, declaredPath: "p.pdf", bytes: bytes("%PDF"), digest: await digestOf("%PDF"), pages: 20 }],
    metadata: { title: "T" },
  });
  assert.equal(doc.parsed, false);
  assert.equal(doc.structured, false);
  assert.equal(doc.claimsExtracted, false);
  assert.match(doc.line, /nothing has been read out of it yet/);

  for (const claim of PAPER_INGESTION_SPEC.does_not_imply) {
    assert.ok(typeof claim === "string" && claim.length > 0);
  }
  assert.ok(PAPER_INGESTION_SPEC.does_not_imply.includes("the source was silent"));
  assert.equal(PAPER_INGESTION_SPEC.frozen_on, null, "the spec is PROPOSED, and this says so");
  assert.equal(PAPER_INGESTION_SPEC.spec_status, "PROPOSED");
});

test("an asset named in the package but not delivered is absent, not empty", async () => {
  const doc = ingest({ assets: [
    { kind: ASSET_KIND.PDF, bytes: bytes("%PDF"), digest: await digestOf("%PDF") },
    { kind: ASSET_KIND.SUPPLEMENTARY, declaredPath: "supp.pdf" },
  ] });
  const supp = doc.assets.find((a) => a.declaredPath === "supp.pdf");
  assert.equal(supp.state, ASSET_STATE.ABSENT);
  assert.equal(supp.paStatus, PA_STATUS.PA_EVIDENCE_UNAVAILABLE);
  assert.equal(supp.byteLength, null, "absent is not zero bytes");
  assert.equal(doc.counts.absent, 1);
  // The document still closes: the primary asset is what PA-01 turns on.
  assert.equal(doc.closureMet, true);
});

test("the hash is the bytes', and a hash from elsewhere is recorded as given", async () => {
  const d = await digestOf("hello");
  assert.equal(d.length, 64);
  assert.match(d, /^[0-9a-f]+$/);
  assert.equal(await digestOf("hello"), d, "the same bytes hash the same");
  assert.notEqual(await digestOf("hell0"), d);
  // No subtle available, no invented hash.
  assert.equal(await hashBytes(bytes("x"), { subtle: null }), null);
  assert.equal(await hashBytes("not bytes", { subtle: webcrypto.subtle }), null);
});

// ---------------------------------------------------------------------------
// W01 · the same bytes are not the same publication
// ---------------------------------------------------------------------------

test("one digest, two retrievals, and neither metadata record overwrites the other", () => {
  const preprint = metadataRecord({ title: "On the Observables", authors: ["L. Ng"], version: "v2", published: "2024-03-01" });
  const publisher = metadataRecord({ title: "On the Observables", authors: ["L. Ng"], version: "accepted", published: "2024-09-14", doi: "10.1000/xyz" });

  const id = publicationIdentity({
    digest: "sha256:abc",
    retrievals: [
      { from: "https://arxiv.example/abs/1234", retrievedAt: "2026-10-01", metadata: preprint },
      { from: "https://publisher.example/doi/10.1000/xyz", retrievedAt: "2026-10-02", metadata: publisher },
    ],
  });

  // Fires: identical bytes, and the version and date still disagree. The
  // disagreement is kept as the finding rather than resolved by picking one.
  assert.equal(id.contentIdentical, true);
  assert.equal(id.samePublication, null);
  assert.equal(id.metadataMerged, false);
  assert.deepEqual(id.conflicts.map((c) => c.field).sort(), ["published", "version"]);
  assert.equal(id.retrievals.length, 2);
  assert.match(id.line, /the publication identity is not settled by that/);

  // Both source records survive intact, each still naming where it came from.
  assert.equal(id.retrievals[0].metadata.stated.version, "v2");
  assert.equal(id.retrievals[1].metadata.stated.version, "accepted");

  // Does not fire: two retrievals that agree on everything stated. Still no
  // claim that they are the same publication — agreement is not evidence of
  // identity either.
  const agreeing = publicationIdentity({
    digest: "sha256:abc",
    retrievals: [
      { from: "mirror-a", metadata: metadataRecord({ title: "T", authors: ["A"] }) },
      { from: "mirror-b", metadata: metadataRecord({ title: "T", authors: ["A"] }) },
    ],
  });
  assert.equal(agreeing.conflicts.length, 0);
  assert.equal(agreeing.samePublication, null);
  assert.equal(agreeing.paStatus, null);
  assert.match(agreeing.line, /remains unestablished/);
});
