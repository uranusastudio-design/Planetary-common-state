// Manifest verification. Omission must be detectable.
/**
 * Verify a storage set against the ORIGINAL_BYTES manifest.
 * Detects three distinct failures; checking only hash mismatch misses omission entirely.
 */
export function verifyManifest(manifest, present) {
  const expected = new Map(manifest.objects.map((o) => [o.original_object_id, o]));
  const actual = new Map(present.map((o) => [o.original_object_id, o]));

  const missing = [];
  const mismatched = [];
  for (const [id, exp] of expected) {
    const got = actual.get(id);
    if (!got) { missing.push(id); continue; }
    if (got.hash !== exp.hash) mismatched.push(id);
  }
  const unexpected = [...actual.keys()].filter((id) => !expected.has(id));

  const ok = missing.length === 0 && mismatched.length === 0 && unexpected.length === 0;
  return {
    ok,
    missing,
    mismatched,
    unexpected,
    verdict: ok ? "PASS" : "FAIL",
    quarantine: !ok,
  };
}

/** ORIGINAL_BYTES may never be replaced by a derived archival copy. */
export function checkFormatMigration(record) {
  const problems = [];
  if (record.original_retained !== true) problems.push("ORIGINAL_BYTES_NOT_RETAINED");
  if (!record.executor || !record.independent_verifier) problems.push("MISSING_EXECUTOR_OR_VERIFIER");
  if (record.executor === record.independent_verifier) problems.push("EXECUTOR_EQUALS_VERIFIER");
  if (record.canonical_for_citation !== record.source_object_id) problems.push("CANONICAL_CITATION_NOT_ORIGINAL");
  if (record.transform_reproducible !== true) problems.push("TRANSFORM_NOT_REPRODUCIBLE_ASSURANCE_DOWNGRADED");
  if (!record.transform_tool_archive_ref) problems.push("TRANSFORM_TOOL_NOT_ARCHIVED");
  const blocking = problems.filter((p) => p !== "TRANSFORM_NOT_REPRODUCIBLE_ASSURANCE_DOWNGRADED");
  return { ok: blocking.length === 0, problems, blocking };
}
