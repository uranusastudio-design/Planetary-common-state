/**
 * Import a Lean result the reader produced on their own machine.
 *
 * The one rule this module exists to enforce:
 *
 *   A PASS a reader reports is a PASS a reader reported.
 *
 * It does not become PCS-verified, and it does not become the original
 * mathematical claim proved. There is no code path from here to
 * LEAN_CHECKED, and promoting one throws.
 *
 * PCS does not execute anything that arrives here. Uploads are read as
 * text, checked for size and shape, and stored. Nothing is run.
 */

import { AUTHORIZED_AXIOMS, axiomsReported, VERIFICATION_STATUS } from "./pcs-lean-adapter.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { PINNED } from "./pcs-lean-export.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const LEAN_IMPORT_SPEC = freeze({
  id: "PCS_LEAN",
  stage: "LOCAL-2",
  name: "IMPORT_LEAN_RESULT",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  executesUpload: false,
  closure_condition:
    "a reported result is stored as reported, with its versions and its log, and no reported "
    + "pass can reach a PCS verification status",
  does_not_imply: freeze([
    "a reported pass is PCS-verified",
    "a reported pass is the original claim proved",
    "a clean log means the theorem is the claim",
  ]),
});

/** The four states a reported result can be in. Separate from PCS's own six. */
export const REPORTED_STATUS = freeze({
  USER_REPORTED_PASS: "USER_REPORTED_PASS",
  USER_REPORTED_FAIL: "USER_REPORTED_FAIL",
  RESULT_UNVERIFIED: "RESULT_UNVERIFIED",
  SOURCE_ALIGNMENT_PENDING: "SOURCE_ALIGNMENT_PENDING",
});

/** Why an upload was not accepted. */
export const UPLOAD_REFUSED = freeze({
  TOO_LARGE: "TOO_LARGE",
  EMPTY: "EMPTY",
  NOT_TEXT: "NOT_TEXT",
  WRONG_KIND: "WRONG_KIND",
  NO_VERSIONS: "NO_VERSIONS",
});

/** Limits. Generous for a build log, far short of anything that is not one. */
export const UPLOAD_LIMITS = freeze({
  maxBytes: 2 * 1024 * 1024,
  allowedExtensions: freeze([".log", ".txt", ".lean", ".json"]),
});

const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/;

/**
 * Is this upload something PCS will store?
 *
 * Size, extension and content shape. A build log is text; anything carrying
 * control bytes is not a log whatever it is named, and PCS stores neither
 * rather than guessing.
 */
export function checkUpload({ name = "", text = "", kind = "log" } = {}) {
  const bytes = new TextEncoder().encode(String(text)).length;
  if (bytes === 0) {
    return freeze({ ok: false, refused: UPLOAD_REFUSED.EMPTY,
      line: "這個檔案是空的 / the file is empty" });
  }
  if (bytes > UPLOAD_LIMITS.maxBytes) {
    return freeze({ ok: false, refused: UPLOAD_REFUSED.TOO_LARGE, bytes,
      line: `檔案超過 ${UPLOAD_LIMITS.maxBytes} 位元組 / larger than ${UPLOAD_LIMITS.maxBytes} bytes` });
  }
  const ext = String(name).toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  if (ext && !UPLOAD_LIMITS.allowedExtensions.includes(ext)) {
    return freeze({ ok: false, refused: UPLOAD_REFUSED.WRONG_KIND, extension: ext,
      line: `只收 ${UPLOAD_LIMITS.allowedExtensions.join("、")} / only those extensions are read` });
  }
  if (CONTROL_CHARS.test(String(text))) {
    return freeze({ ok: false, refused: UPLOAD_REFUSED.NOT_TEXT,
      line: "內容不是純文字 / this is not plain text" });
  }
  return freeze({ ok: true, refused: null, bytes, kind, extension: ext,
    // Said on every accepted upload, because it is the thing people assume.
    willBeExecuted: false,
    line: `${bytes} 位元組,存起來、不執行 / ${bytes} bytes, stored and never executed` });
}

/** Pull the versions out of a build log, and refuse to invent them. */
export function readVersions(log) {
  const t = String(log ?? "");
  /*
   * Two patterns, not one with an optional group. The first attempt was
   *   /Lean \(version (\d+\.\d+\.\d+)[^)]*?(?:commit ([0-9a-f]{8,40}))?/
   * where the lazy [^)]*? stops immediately and the optional group matches
   * nothing, so the commit came back null even when it was right there. The
   * commit is provenance; losing it quietly is worse than not looking.
   */
  const lean = /Lean \(version (\d+\.\d+\.\d+)/.exec(t);
  const leanCommit = /Lean \([^)]*commit ([0-9a-f]{8,40})/.exec(t);
  const lake = /Lake version ([^\s(]+)/.exec(t);
  const toolchain = /leanprover\/lean4:(v\d+\.\d+\.\d+)/.exec(t);
  const found = freeze({
    lean: lean?.[1] ?? null,
    leanCommit: leanCommit?.[1] ?? null,
    lake: lake?.[1] ?? null,
    toolchain: toolchain ? `leanprover/lean4:${toolchain[1]}` : null,
  });
  const missing = Object.entries(found).filter(([k, v]) => v === null && k !== "leanCommit").map(([k]) => k);
  return freeze({
    kind: "REPORTED_VERSIONS",
    ...found,
    complete: missing.length === 0,
    missing: freeze(missing),
    // Does what they ran match what PCS pinned?
    matchesPinned: found.lean === PINNED.leanVersion && found.toolchain === PINNED.toolchain,
  });
}

const SUCCESS = /Build completed successfully/;
const ERROR_LINE = /^.*: error: /m;

/**
 * Read a reported result.
 *
 * The status is decided by what the log shows, and where the log does not
 * show it the answer is RESULT_UNVERIFIED rather than a guess. A reader
 * saying "it passed" is not evidence; the log is, and only of what it says.
 */
export function importResult({
  log = "", leanSource = null, name = "build.log", claim = null, expression = null,
  reportedBy = null, reportedAt = null,
} = {}) {
  const upload = checkUpload({ name, text: log, kind: "log" });
  if (!upload.ok) {
    return freeze({
      kind: "IMPORTED_LEAN_RESULT",
      accepted: false,
      refused: upload.refused,
      status: REPORTED_STATUS.RESULT_UNVERIFIED,
      line: upload.line,
      executedByPcs: false,
    });
  }

  const versions = readVersions(log);
  const axioms = axiomsReported(log);
  const theorems = Object.keys(axioms);
  const sorry = theorems.filter((t) => axioms[t].includes("sorryAx"));
  const unauthorised = theorems.flatMap((t) => axioms[t].filter((a) => !AUTHORIZED_AXIOMS.includes(a)));
  const built = SUCCESS.test(log);
  const errored = ERROR_LINE.test(log);

  /*
   * Four states, and the one that matters is the default. Without complete
   * versions PCS cannot say which toolchain produced this, so it is not a
   * reported pass — it is unverified, whatever the log says at the end.
   */
  let status;
  if (!versions.complete) status = REPORTED_STATUS.RESULT_UNVERIFIED;
  else if (sorry.length > 0 || unauthorised.length > 0) status = REPORTED_STATUS.USER_REPORTED_FAIL;
  else if (errored) status = REPORTED_STATUS.USER_REPORTED_FAIL;
  else if (built && theorems.length > 0) status = REPORTED_STATUS.USER_REPORTED_PASS;
  else status = REPORTED_STATUS.RESULT_UNVERIFIED;

  return freeze({
    kind: "IMPORTED_LEAN_RESULT",
    accepted: true,
    refused: null,
    status,
    /*
     * Even a reported pass leaves this pending: whether those theorems are
     * the claim somebody asked about is a separate question, and nobody has
     * answered it by running a compiler.
     */
    alignment: REPORTED_STATUS.SOURCE_ALIGNMENT_PENDING,
    claim,
    expression,
    versions,
    versionsMatchPinned: versions.matchesPinned,
    theorems: freeze(theorems),
    axioms: freeze({ ...axioms }),
    usedSorry: sorry.length > 0,
    unauthorizedAxioms: freeze([...new Set(unauthorised)]),
    buildLineFound: built,
    errorLineFound: errored,
    log,
    leanSource,
    reportedBy,
    reportedAt,
    bytes: upload.bytes,
    // The four sentences this module exists to keep true.
    executedByPcs: false,
    isPcsVerified: false,
    provesSourceMathematics: false,
    provesOpenProblem: false,
  });
}

/**
 * Asked to treat a reported pass as a PCS verification.
 *
 * Refuses. There is no argument that makes somebody else's log into this
 * system's own check, and the refusal is a type error so no caller can
 * decide otherwise.
 */
export function promoteReportedToVerified(result) {
  throw new TypeError(
    `a result reported by a reader stays reported · ${result?.status ?? "it"} is not `
    + `${VERIFICATION_STATUS.LEAN_CHECKED} · PCS did not run this compiler and cannot vouch for it`,
  );
}
