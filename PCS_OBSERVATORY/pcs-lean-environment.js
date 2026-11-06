/**
 * PCS × Lean 4 · the local environment, described rather than assumed.
 *
 * A1. This module's whole job is to say what toolchain is actually there,
 * and to refuse when it cannot tell. A verification result is worth nothing
 * without the exact versions that produced it, so an environment that cannot
 * be described is an environment PCS will not run against.
 *
 * It never installs, never upgrades, and never touches PATH outside the one
 * child process it describes. The installation sets ELAN_HOME, PATH and
 * MATHLIB_CACHE_DIR in a single shell via activate.sh; nothing here is
 * exported into the user's own shell, and `command -v lean` on a clean PATH
 * still finds nothing.
 */

const freeze = Object.freeze;

export const LEAN_ENV_SPEC = freeze({
  id: "PCS_LEAN",
  stage: "A1",
  name: "LEAN_ENVIRONMENT",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  installs: false,
  upgrades: false,
  modifiesGlobalPath: false,
  closure_condition:
    "the adapter can state the exact elan, Lean, Lake and Mathlib versions it ran against, "
    + "or it refuses to run at all",
  does_not_imply: freeze([
    "a described environment has verified anything",
    "matching versions make two results the same evidence",
  ]),
});

/** The isolated installation, as the README records it. */
export const LEAN_ENV_ROOT =
  "/Users/alvin/Documents/Codex/2026-10-17/referenced-chatgpt-conversation-this-is-an/outputs/lean-environment";

export const LEAN_PROJECT = `${LEAN_ENV_ROOT}/LeanSmoke`;
export const LEAN_ACTIVATE = `${LEAN_ENV_ROOT}/activate.sh`;

/** The environment variables activate.sh sets, applied to one child process only. */
export function childEnv(base = {}) {
  return freeze({
    ...base,
    ELAN_HOME: `${LEAN_ENV_ROOT}/elan`,
    MATHLIB_CACHE_DIR: `${LEAN_ENV_ROOT}/mathlib-cache`,
    PATH: `${LEAN_ENV_ROOT}/elan/bin:${base.PATH ?? "/usr/bin:/bin"}`,
  });
}

export const ENV_STATUS = freeze({
  DESCRIBED: "DESCRIBED",
  // Something is missing or unreadable. PCS does not guess a version.
  UNDESCRIBABLE: "UNDESCRIBABLE",
});

const VERSION_PATTERNS = freeze({
  elan: /^elan\s+(\d+\.\d+\.\d+)/m,
  lean: /^Lean\s+\(version\s+(\d+\.\d+\.\d+)[^)]*commit\s+([0-9a-f]+)/m,
  lake: /^Lake version\s+([^\s(]+)/m,
});

/**
 * Describe the environment.
 *
 * `run(cmd)` and `read(path)` are injected so this can be tested without
 * Lean, and so the production path is the same code the tests exercise.
 * Every field is parsed out of real output; nothing is defaulted.
 */
export function describeEnvironment({ run, read } = {}) {
  if (typeof run !== "function" || typeof read !== "function") {
    throw new TypeError("describeEnvironment needs a runner and a reader · it does not assume a shell");
  }
  const missing = [];
  const raw = {};
  for (const [tool, flagged] of [["elan", "elan --version"], ["lean", "lean --version"], ["lake", "lake --version"]]) {
    const out = run(flagged);
    if (typeof out !== "string" || out.trim() === "") { missing.push(tool); continue; }
    raw[tool] = out.trim();
  }

  const toolchain = read(`${LEAN_PROJECT}/lean-toolchain`);
  if (typeof toolchain !== "string" || toolchain.trim() === "") missing.push("lean-toolchain");

  let mathlibRev = null;
  const manifestText = read(`${LEAN_PROJECT}/lake-manifest.json`);
  if (typeof manifestText === "string" && manifestText.trim() !== "") {
    try {
      const manifest = JSON.parse(manifestText);
      const pkg = (manifest.packages || []).find((p) => p.name === "mathlib");
      mathlibRev = pkg?.rev ?? null;
    } catch { mathlibRev = null; }
  }
  if (!mathlibRev) missing.push("mathlib rev");

  if (missing.length > 0) {
    return freeze({
      kind: "LEAN_ENVIRONMENT",
      status: ENV_STATUS.UNDESCRIBABLE,
      missing: freeze(missing),
      line: `the Lean environment cannot be described · missing ${missing.join(", ")} · `
        + "PCS will not run a verification it cannot attribute to a toolchain",
    });
  }

  const elan = VERSION_PATTERNS.elan.exec(raw.elan)?.[1] ?? null;
  const leanMatch = VERSION_PATTERNS.lean.exec(raw.lean);
  const lake = VERSION_PATTERNS.lake.exec(raw.lake)?.[1] ?? null;

  if (!elan || !leanMatch || !lake) {
    return freeze({
      kind: "LEAN_ENVIRONMENT",
      status: ENV_STATUS.UNDESCRIBABLE,
      missing: freeze(["a version string did not parse"]),
      raw: freeze({ ...raw }),
      line: "a version string did not parse · a guessed version is not provenance",
    });
  }

  return freeze({
    kind: "LEAN_ENVIRONMENT",
    status: ENV_STATUS.DESCRIBED,
    root: LEAN_ENV_ROOT,
    project: LEAN_PROJECT,
    elan,
    lean: leanMatch[1],
    leanCommit: leanMatch[2],
    lake,
    toolchain: toolchain.trim(),
    mathlibRev,
    raw: freeze({ ...raw }),
    line: `elan ${elan} · Lean ${leanMatch[1]} (${leanMatch[2].slice(0, 8)}) · Lake ${lake} · `
      + `toolchain ${toolchain.trim()} · Mathlib ${mathlibRev.slice(0, 8)}`,
  });
}

/** The toolchain stamp that travels with every result. */
export function toolchainStamp(env) {
  if (!env || env.kind !== "LEAN_ENVIRONMENT" || env.status !== ENV_STATUS.DESCRIBED) {
    throw new TypeError("a result cannot be stamped with an environment that was never described");
  }
  return freeze({
    kind: "TOOLCHAIN_STAMP",
    elan: env.elan, lean: env.lean, leanCommit: env.leanCommit,
    lake: env.lake, toolchain: env.toolchain, mathlibRev: env.mathlibRev,
  });
}
