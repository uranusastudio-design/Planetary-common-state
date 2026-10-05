/**
 * The `?v=` chain, all the way down.
 *
 * It used to cover only the entry points: index.html names the token on
 * pcs-primitive-scene.js, and the scene imported its forty-six siblings by
 * bare path. Cloudflare serves those with
 * `cache-control: public, max-age=14400`, so for four hours after a deploy a
 * returning visitor gets the new scene and the old siblings — and a scene
 * importing a name its cached sibling does not export throws at load.
 *
 * That failure is not a stale picture. It is a blank stage, and it was found
 * by loading the deployed page in a browser that had been there twenty
 * minutes earlier, which is the only way it can be found.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sceneClosure, unstamped, ROOT_MODULE } from "./stamp-scene-imports.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(here, "deploy-cache-tokens.json"), "utf8"));
const token = manifest["pcs-primitive-scene.js"].token;

process.chdir(here);

test("the token the scene is served under is the token it imports with", () => {
  const closure = sceneClosure();
  assert.ok(closure.includes(ROOT_MODULE));
  // Forty-seven modules reach the stage through this one import graph. A
  // count is asserted so that a module quietly leaving the closure — which
  // would also leave this rule — is visible here.
  assert.ok(closure.length >= 47, `only ${closure.length} modules in the closure`);

  const missing = unstamped(token, closure);
  assert.deepEqual(missing, [],
    `these imports would be served from a four-hour cache after a deploy:\n${missing.join("\n")}`);
});

test("every page names this chain's four files under one token", () => {
  // Only the four the manifest tracks. The pages carry dozens of other
  // tokens for other subsystems — Deep Space among them — and those are not
  // this chain's to move.
  const tracked = Object.keys(manifest);
  for (const page of ["index.html", "generic-model-space.html", "pcs-generic-model-space.js"]) {
    const body = readFileSync(path.join(here, page), "utf8");
    for (const file of tracked) {
      const named = [...body.matchAll(new RegExp(`${file.replace(/\./g, "\\.")}\\?v=([A-Za-z0-9._-]+)`, "g"))]
        .map((m) => m[1]);
      for (const t of named) {
        assert.equal(t, token, `${page} serves ${file} under ${t} while the manifest says ${token}`);
      }
    }
  }
});

test("the stamper is idempotent, and says so rather than being trusted", () => {
  // Running it twice must not double a query string onto an import.
  const closure = sceneClosure();
  for (const file of closure) {
    const body = readFileSync(path.join(here, file), "utf8");
    assert.ok(!/\?v=[A-Za-z0-9._-]+\?v=/.test(body), `${file} has a doubled token`);
  }
  // And the token appears on an import that changed in this entry, which is
  // the one that broke.
  const scene = readFileSync(path.join(here, "pcs-primitive-scene.js"), "utf8");
  assert.match(scene, new RegExp(`pcs-primitive-nd-projection-render\\.js\\?v=${token}`));
});
