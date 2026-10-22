#!/usr/bin/env node
/**
 * PCS × Lean 4 · the restricted local runner.
 *
 * The one place a child process is actually started. Everything above it is
 * pure and tested without Lean; this file is where the isolation decisions
 * are made and where they can be read in one screen.
 *
 *     node pcs-lean-run.mjs                 # verify every B0 template
 *     node pcs-lean-run.mjs B0.ZX_ANTI      # one of them
 *
 * What is restricted, and what is not — stated plainly rather than implied:
 *
 *   the command is fixed: `lake env lean <a file committed in this repo>`
 *   the working directory is fixed to the isolated Lean project
 *   the environment is built from scratch, not inherited
 *   there is a wall-clock timeout and the child is killed on it
 *   stdin is closed
 *
 *   NOT restricted: this is an ordinary user process with the user's own
 *   file permissions. It is not a container and it is not a sandbox, so it
 *   is only ever pointed at theorem files committed here. Arbitrary source
 *   is refused by the adapter, not contained by this runner, and calling
 *   this a sandbox would be the kind of claim the rest of PCS exists to
 *   refuse.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describeEnvironment, LEAN_PROJECT, childEnv, ENV_STATUS } from "./pcs-lean-environment.js";
import {
  TEMPLATES, verificationRequest, verify, compareWitnesses, VERIFICATION_STATUS,
} from "./pcs-lean-adapter.js";
import { verifyB0 } from "./pcs-mpli-algebra.js";

const TIMEOUT_MS = Number(process.env.PCS_LEAN_TIMEOUT_MS ?? 900000);

/** Run one fixed command in the isolated project. Never shells out to a string. */
function runFixed(argv, { cwd, env, timeoutMs }) {
  const r = spawnSync(argv[0], argv.slice(1), {
    cwd,
    env: { ...env },
    timeout: timeoutMs,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    killSignal: "SIGKILL",
  });
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  return { code: r.status, timedOut: r.error?.code === "ETIMEDOUT" || r.signal === "SIGKILL", output, signal: r.signal };
}

const versionRunner = (command) => {
  const argv = command.split(" ");
  const r = runFixed(argv, { cwd: LEAN_PROJECT, env: childEnv({}), timeoutMs: 120000 });
  return r.code === 0 ? r.output : "";
};

const reader = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };

export function main(only = null) {
  const env = describeEnvironment({ run: versionRunner, read: reader });
  if (env.status !== ENV_STATUS.DESCRIBED) {
    console.error(env.line);
    return 2;
  }
  console.log(env.line);

  const algebra = Object.fromEntries(verifyB0().map((c) => [c.claim, c]));
  const wanted = only ? TEMPLATES.filter((t) => t.id === only) : TEMPLATES;
  if (wanted.length === 0) {
    console.error(`no such template ${only} · have ${TEMPLATES.map((t) => t.id).join(", ")}`);
    return 2;
  }

  let worst = 0;
  for (const t of wanted) {
    const result = verify(verificationRequest({ expression: t.claim, claim: t.claim }), {
      env,
      timeoutMs: TIMEOUT_MS,
      exec: ({ cwd, env: childE, timeoutMs }) =>
        runFixed(["lake", "env", "lean", `${process.cwd()}/${t.file}`], { cwd, env: childE, timeoutMs }),
    });
    const cmp = compareWitnesses({ algebra: algebra[t.claim], lean: result });
    const ok = result.status === VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED;
    if (!ok) worst = 1;
    console.log([
      `${t.id.padEnd(12)} ${result.status}`,
      `  theorem   ${t.theorem}`,
      `  axioms    ${result.axioms ? result.axioms.join(", ") : "(none reported)"}`,
      `  witnesses ${cmp.agree ? "agree" : "DISAGREE"} · evidence merged: ${cmp.evidenceMerged}`,
      result.reason ? `  reason    ${result.reason} · ${result.detail ?? ""}` : "",
    ].filter(Boolean).join("\n"));
  }
  console.log(
    "\nFORMALIZATION_UNCONFIRMED is the ceiling a compiler can reach. "
    + "LEAN_CHECKED needs a person to read both statements and say they are the same claim.",
  );
  return worst;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(main(process.argv[2] ?? null));
}
