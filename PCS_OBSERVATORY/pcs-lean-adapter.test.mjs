/**
 * PCS × Lean 4 · the adapter, and the six things it refuses to conclude.
 *
 * The witness that matters most is the one proving a clean compile stops at
 * FORMALIZATION_UNCONFIRMED: a tool that promotes on exit code 0 has
 * answered a question nobody asked it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import {
  LEAN_ENV_SPEC, LEAN_ENV_ROOT, LEAN_PROJECT, ENV_STATUS,
  describeEnvironment, toolchainStamp, childEnv,
} from "./pcs-lean-environment.js";
import {
  LEAN_ADAPTER_SPEC, VERIFICATION_STATUS, CORRESPONDENCE, AUTHORIZED_AXIOMS, REJECTION,
  TEMPLATES, templateById, templateForClaim, verificationRequest,
  axiomsReported, axiomVerdict, verify, confirmFormalization, compareWitnesses,
  reproduceCommand,
} from "./pcs-lean-adapter.js";
import { ORIGIN } from "./pcs-mpli-diagram.js";
import { verifyB0 } from "./pcs-mpli-algebra.js";

/* ---------------- a described environment, without Lean ---------------- */

const REAL_OUTPUT = {
  "elan --version": "elan 4.2.4 (227caca13 2026-08-25)",
  "lean --version": "Lean (version 4.35.0, arm64-apple-darwin24.6.0, "
    + "commit eb6cafb7290e8bd5f2937522d8d804f58f02bafc, Release)",
  "lake --version": "Lake version 5.0.0-src+eb6cafb (Lean version 4.35.0)",
};
const goodEnv = () => describeEnvironment({
  run: (c) => REAL_OUTPUT[c] ?? "",
  read: (p) => (p.endsWith("lean-toolchain")
    ? "leanprover/lean4:v4.35.0\n"
    : JSON.stringify({ packages: [{ name: "mathlib", rev: "56a005855ea17e0b0958f73ec801ae140b0a1679" }] })),
});

const CLEAN_AXIOMS = (thm) => `'${thm}' depends on axioms: [propext, Classical.choice, Quot.sound]`;
const okExec = (thm) => () => ({ code: 0, output: CLEAN_AXIOMS(thm) });

/* ---------------- A1 · the environment ---------------- */

test("the adapter never installs, upgrades or touches the global PATH", () => {
  assert.equal(LEAN_ENV_SPEC.installs, false);
  assert.equal(LEAN_ENV_SPEC.upgrades, false);
  assert.equal(LEAN_ENV_SPEC.modifiesGlobalPath, false);
  assert.equal(LEAN_ADAPTER_SPEC.executesArbitraryCode, false);
});

test("the environment is described from real output, with every version parsed", () => {
  const env = goodEnv();
  assert.equal(env.status, ENV_STATUS.DESCRIBED);
  assert.equal(env.elan, "4.2.4");
  assert.equal(env.lean, "4.35.0");
  assert.equal(env.leanCommit, "eb6cafb7290e8bd5f2937522d8d804f58f02bafc");
  assert.equal(env.lake, "5.0.0-src+eb6cafb");
  assert.equal(env.toolchain, "leanprover/lean4:v4.35.0");
  assert.equal(env.mathlibRev, "56a005855ea17e0b0958f73ec801ae140b0a1679");
});

test("an environment that cannot be described is refused, not guessed", () => {
  const env = describeEnvironment({ run: () => "", read: () => "" });
  assert.equal(env.status, ENV_STATUS.UNDESCRIBABLE);
  assert.match(env.line, /will not run a verification it cannot attribute to a toolchain/);
  assert.throws(() => toolchainStamp(env), /never described/);
});

test("a version string that does not parse is undescribable, not a default", () => {
  const env = describeEnvironment({
    run: (c) => (c === "lean --version" ? "something else entirely" : REAL_OUTPUT[c] ?? ""),
    read: (p) => (p.endsWith("lean-toolchain") ? "x" : JSON.stringify({ packages: [{ name: "mathlib", rev: "r" }] })),
  });
  assert.equal(env.status, ENV_STATUS.UNDESCRIBABLE);
  assert.match(env.line, /a guessed version is not provenance/);
});

test("the child environment is scoped to one process and names the isolated install", () => {
  const e = childEnv({ PATH: "/usr/bin" });
  assert.match(e.ELAN_HOME, new RegExp(`^${LEAN_ENV_ROOT}/elan$`));
  assert.ok(e.PATH.startsWith(`${LEAN_ENV_ROOT}/elan/bin:`));
  assert.ok(e.PATH.endsWith("/usr/bin"));
});

test("describeEnvironment refuses to assume a shell", () => {
  assert.throws(() => describeEnvironment({}), /does not assume a shell/);
});

/* ---------------- templates are reviewable files ---------------- */

test("every template points at a theorem that really is in the committed Lean file", () => {
  const src = fs.readFileSync("lean/PcsVerify/PauliB0.lean", "utf8");
  assert.equal(TEMPLATES.length, 5);
  for (const t of TEMPLATES) {
    assert.equal(t.file, "lean/PcsVerify/PauliB0.lean");
    const bare = t.theorem.replace(/^PcsVerify\./, "");
    assert.match(src, new RegExp(`theorem ${bare}\\b`), `${t.id}: ${t.theorem} not in the file`);
    assert.match(src, new RegExp(`#print axioms ${t.theorem.replace(/\./g, "\\.")}`),
      `${t.id}: the file must print its axioms`);
  }
});

test("the five templates are the five B0 relations the algebra engine checks", () => {
  const algebra = verifyB0().map((c) => c.claim);
  const templates = TEMPLATES.map((t) => t.claim);
  for (const c of ["X² = I", "Z² = I", "ZX = -XZ", "Y = iXZ", "XY = iZ"]) {
    assert.ok(algebra.includes(c), `algebra engine missing ${c}`);
    assert.ok(templates.includes(c), `template missing ${c}`);
  }
});

test("arbitrary Lean source is refused outright rather than sandboxed on a promise", () => {
  assert.throws(
    () => verificationRequest({ expression: "X*X", leanSource: "theorem evil : False := by sorry" }),
    /needs Alvin's explicit approval and a reviewed isolation design/,
  );
});

test("a request keeps MPLI's own origin and invents no documentId", () => {
  const r = verificationRequest({ expression: "ZX", origin: ORIGIN.DICTIONARY_SPECIMEN, claim: "ZX = -XZ" });
  assert.equal(r.origin, ORIGIN.DICTIONARY_SPECIMEN);
  assert.equal(r.templateId, "B0.ZX_ANTI");
  assert.throws(() => verificationRequest({ expression: "X", origin: "MADE_UP" }), /unknown origin/);
  assert.throws(() => verificationRequest({}), /as it was written/);
});

/* ---------------- axioms ---------------- */

test("sorryAx is refused, because a file with sorry in it compiles and proves nothing", () => {
  const v = axiomVerdict("T", "'T' depends on axioms: [sorryAx]");
  assert.equal(v.ok, false);
  assert.equal(v.reason, REJECTION.SORRY_PRESENT);
  assert.match(v.line, /compiles and proves nothing/);
});

test("a run that reports no axioms at all is refused", () => {
  const v = axiomVerdict("T", "Build completed successfully.");
  assert.equal(v.ok, false);
  assert.equal(v.reason, REJECTION.AXIOMS_NOT_REPORTED);
});

test("an axiom outside the authorized set is refused and named", () => {
  const v = axiomVerdict("T", "'T' depends on axioms: [propext, myOwnAxiom]");
  assert.equal(v.reason, REJECTION.UNAUTHORIZED_AXIOM);
  assert.deepEqual([...v.unauthorized], ["myOwnAxiom"]);
  assert.deepEqual([...AUTHORIZED_AXIOMS], ["propext", "Classical.choice", "Quot.sound"]);
});

test("the three standard axioms are accepted", () => {
  const v = axiomVerdict("T", CLEAN_AXIOMS("T"));
  assert.equal(v.ok, true);
  assert.deepEqual([...v.axioms], ["propext", "Classical.choice", "Quot.sound"]);
});

test("axiom lines are parsed per theorem, not globally", () => {
  const out = [CLEAN_AXIOMS("A"), "'B' depends on axioms: [sorryAx]"].join("\n");
  assert.equal(axiomVerdict("A", out).ok, true);
  assert.equal(axiomVerdict("B", out).reason, REJECTION.SORRY_PRESENT);
  assert.deepEqual(Object.keys(axiomsReported(out)), ["A", "B"]);
});

/* ---------------- the load-bearing refusal ---------------- */

test("a clean compile stops at FORMALIZATION_UNCONFIRMED, never LEAN_CHECKED", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") });
  assert.equal(r.status, VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED);
  assert.notEqual(r.status, VERIFICATION_STATUS.LEAN_CHECKED);
  assert.equal(r.correspondence, CORRESPONDENCE.UNCONFIRMED);
  assert.equal(r.compilerExit, 0);
  // The line a person reads, in both languages; the enum stays in `status`.
  assert.match(r.line, /編譯通過/);
  assert.match(r.line, /Lean compiled it, but nobody has confirmed the theorem is the claim/);
  assert.ok(!r.line.includes("FORMALIZATION_UNCONFIRMED"), "the enum is not the sentence");
  assert.equal(r.humanStatus.code, VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED);
});

test("a compiled result keeps everything LEAN_CHECKED has to preserve", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") });
  for (const f of ["expression", "theorem", "statement", "assumptions", "imports",
    "proofSourceFile", "toolchain", "compilerExit", "correspondence", "axioms", "reproduce"]) {
    assert.ok(r[f] !== undefined && r[f] !== null, `missing ${f}`);
  }
  assert.equal(r.toolchain.lean, "4.35.0");
  assert.equal(r.toolchain.mathlibRev, "56a005855ea17e0b0958f73ec801ae140b0a1679");
  assert.match(r.reproduce, /lake env lean/);
});

test("LEAN_CHECKED needs a person's own sentence, and a compiler cannot reach it", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") });
  assert.throws(() => confirmFormalization(r, { checkedBy: "AUTOMATED", checkedAt: "2026-10-20", note: "ok" }),
    /an automated check cannot confirm that a theorem is the claim/);
  assert.throws(() => confirmFormalization(r, { checkedBy: "HUMAN", checkedAt: "2026-10-20" }),
    /the reader's own sentence/);
  const ok = confirmFormalization(r, {
    checkedBy: "HUMAN", checkedAt: "2026-10-20",
    note: "read both: the theorem states X * X = 1 for the X written out in the file",
  });
  assert.equal(ok.status, VERIFICATION_STATUS.LEAN_CHECKED);
  assert.equal(ok.correspondence, CORRESPONDENCE.CONFIRMED_BY_HUMAN);
  // and it still refuses the larger claims
  assert.equal(ok.provesSourceMathematics, false);
  assert.equal(ok.provesOpenProblem, false);
  // and it cannot be confirmed twice
  assert.throws(() => confirmFormalization(ok, { checkedBy: "HUMAN", checkedAt: "x", note: "y" }),
    /only FORMALIZATION_UNCONFIRMED can be confirmed/);
});

/* ---------------- negative witnesses ---------------- */

test("a nonzero exit is LEAN_REJECTED and keeps the compiler's own output", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: () => ({ code: 1, output: "error: unknown identifier 'Blah'" }) });
  assert.equal(r.status, VERIFICATION_STATUS.LEAN_REJECTED);
  assert.equal(r.reason, REJECTION.COMPILER_ERROR);
  assert.match(r.output, /unknown identifier/);
});

test("a compile whose proof used sorry is LEAN_REJECTED, not a pass", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: () => ({ code: 0, output: "'PcsVerify.X_mul_X' depends on axioms: [sorryAx]" }) });
  assert.equal(r.status, VERIFICATION_STATUS.LEAN_REJECTED);
  assert.equal(r.reason, REJECTION.SORRY_PRESENT);
});

test("a timeout is NOT_FORMALIZED, which is not the same as rejected", () => {
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: () => ({ timedOut: true, output: "" }) });
  assert.equal(r.status, VERIFICATION_STATUS.NOT_FORMALIZED);
  assert.equal(r.reason, REJECTION.TIMED_OUT);
  assert.notEqual(r.status, VERIFICATION_STATUS.LEAN_REJECTED);
});

test("a claim with no template is UNSUPPORTED and lists what there is", () => {
  const r = verify(verificationRequest({ expression: "H", claim: "the Riemann hypothesis" }),
    { env: goodEnv(), exec: okExec("x") });
  assert.equal(r.status, VERIFICATION_STATUS.UNSUPPORTED);
  assert.equal(r.reason, REJECTION.NO_TEMPLATE);
  assert.match(r.detail, /B0\.X2/);
});

test("an undescribable environment stops the run before Lean is touched", () => {
  let called = false;
  const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }), {
    env: describeEnvironment({ run: () => "", read: () => "" }),
    exec: () => { called = true; return { code: 0, output: "" }; },
  });
  assert.equal(r.status, VERIFICATION_STATUS.NOT_FORMALIZED);
  assert.equal(r.reason, REJECTION.ENVIRONMENT_UNDESCRIBABLE);
  assert.equal(called, false, "Lean must not be run without a described toolchain");
  assert.equal(r.toolchain, null);
});

test("every result, including every failure, says its status in words", () => {
  const cases = [
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") },
    { env: goodEnv(), exec: () => ({ code: 1, output: "error" }) },
    { env: goodEnv(), exec: () => ({ timedOut: true }) },
  ];
  for (const opts of cases) {
    const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }), opts);
    assert.ok(r.humanStatus, r.status);
    assert.equal(r.humanStatus.code, r.status);
    assert.ok(r.humanStatus.zh.length > 3, r.status);
    assert.ok(r.humanStatus.en.length > 5, r.status);
    assert.notEqual(r.humanStatus.zh, r.status);
  }
});

test("no result of any kind claims an open problem", () => {
  const cases = [
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") },
    { env: goodEnv(), exec: () => ({ code: 1, output: "error" }) },
    { env: goodEnv(), exec: () => ({ timedOut: true }) },
  ];
  for (const opts of cases) {
    const r = verify(verificationRequest({ expression: "XX", claim: "X² = I" }), opts);
    assert.equal(r.provesOpenProblem, false, r.status);
    assert.equal(r.provesSourceMathematics, false, r.status);
  }
});

/* ---------------- two witnesses, not one ---------------- */

test("agreement between the two engines is reported without merging their evidence", () => {
  const algebra = verifyB0().find((c) => c.id === "X2");
  const lean = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: okExec("PcsVerify.X_mul_X") });
  const c = compareWitnesses({ algebra, lean });
  assert.equal(c.agree, true);
  assert.equal(c.evidenceMerged, false);
  assert.match(c.line, /two independent checks, not one stronger one/);
  assert.equal(c.algebra.held, true);
  assert.equal(c.lean.status, VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED);
});

test("disagreement is a finding, not a tie-break in anybody's favour", () => {
  const algebra = verifyB0().find((c) => c.id === "X2");
  const lean = verify(verificationRequest({ expression: "XX", claim: "X² = I" }),
    { env: goodEnv(), exec: () => ({ code: 1, output: "error" }) });
  const c = compareWitnesses({ algebra, lean });
  assert.equal(c.agree, false);
  assert.match(c.line, /neither is assumed right/);
});

test("the reproduce command names the activate script and the project", () => {
  const cmd = reproduceCommand("lean/PcsVerify/PauliB0.lean");
  assert.match(cmd, /activate\.sh/);
  assert.match(cmd, new RegExp(LEAN_PROJECT.replace(/[/]/g, "\\/")));
});

test("the six statuses are exactly the brief's six", () => {
  assert.deepEqual(Object.keys(VERIFICATION_STATUS).sort(), [
    "ALGEBRAICALLY_VERIFIED", "FORMALIZATION_UNCONFIRMED", "LEAN_CHECKED",
    "LEAN_REJECTED", "NOT_FORMALIZED", "UNSUPPORTED",
  ]);
});
