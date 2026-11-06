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

/*
 * Every road into the closure carries the closure's token — not only the
 * roads that start inside it.
 *
 * The stamper rewrites import sites inside the closure, and the tests above
 * check those. Nothing checked a file *outside* the closure that imports a
 * closure member, or the inline module scripts on the viewer pages. On
 * 2026-11-06, after re-minting v48 → v49, production loaded
 * pcs-math-renderer-3d.js by its bare URL from pcs-generic-model-space.js:
 * the browser served the cached v48 body, which imported its siblings at
 * v48 — a mixed graph, behind a clean chain and a green suite. There were
 * fifty-five such roads: seven from JS files outside the closure and
 * forty-eight from inline scripts on eighteen pages.
 *
 * Harmless while two bodies differ only by token. The first real change to a
 * closure member would reach those visitors up to four hours late.
 */
test("every import of a closure member, from anywhere a page runs, carries the closure's token", async () => {
  const { deployedGraph } = await import("./stamp-scene-imports.mjs");
  const { isDeployablePage } = await import("./dependency-closure.mjs");
  const { readdirSync, existsSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("./deploy-closure-hashes.json", import.meta.url), "utf8"));
  const closure = new Set(deployedGraph());
  const IMPORT = /(?:from\s+|import\s*\(\s*)"\.\/([A-Za-z0-9._-]+\.js)(\?v=([A-Za-z0-9._-]+))?"/g;
  const SRC = /<script[^>]*\bsrc="\.?\/?([A-Za-z0-9._\/-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
  const INLINE = /<script[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/g;
  const pages = readdirSync(".").filter(isDeployablePage);

  // Everything the pages execute, by <script src> and static/dynamic import.
  const executed = new Set();
  const stack = [];
  for (const page of pages) for (const m of readFileSync(page, "utf8").matchAll(SRC)) stack.push(m[1].split("/").pop());
  while (stack.length) {
    const f = stack.pop();
    if (executed.has(f) || !existsSync(f)) continue;
    executed.add(f);
    for (const m of readFileSync(f, "utf8").matchAll(IMPORT)) stack.push(m[1]);
  }

  const wrong = [];
  const check = (where, body) => {
    for (const m of body.matchAll(IMPORT)) {
      if (closure.has(m[1]) && m[3] !== manifest.token) wrong.push(`${where} → ${m[1]}${m[2] ?? " (no token)"}`);
    }
  };
  for (const f of executed) if (!closure.has(f)) check(f, readFileSync(f, "utf8"));
  for (const page of pages) {
    for (const block of readFileSync(page, "utf8").matchAll(INLINE)) check(`${page} <script type=module>`, block[1]);
  }
  assert.deepEqual(wrong, [],
    `${wrong.length} imports reach the closure without "${manifest.token}" · a returning visitor gets the cached body behind that URL\n${wrong.join("\n")}`);
});
