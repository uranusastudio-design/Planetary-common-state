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

test("every page uses the recorded token for each tracked subsystem", () => {
  // The manifest also tracks Deep Space's individual content-derived tokens.
  // The shared scene closure still has one token, enforced above and by the
  // closure digest tests; separate subsystems keep their recorded tokens.
  const tracked = Object.keys(manifest);
  for (const page of ["index.html", "generic-model-space.html", "pcs-generic-model-space.js"]) {
    const body = readFileSync(path.join(here, page), "utf8");
    for (const file of tracked) {
      const named = [...body.matchAll(new RegExp(`${file.replace(/\./g, "\\.")}\\?v=([A-Za-z0-9._-]+)`, "g"))]
        .map((m) => m[1]);
      for (const t of named) {
        assert.equal(t, manifest[file].token, `${page} serves ${file} under ${t} while the manifest says ${manifest[file].token}`);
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
/*
 * The roads into the closure that another freeze forbids this tool to fix.
 *
 * The seventeen viewer pages may gain two named lines and nothing else
 * (pcs-viewer-identity.test.mjs), and the dynamic assets have baselines with
 * no approval path whose record asks for separate authorization. Stamping
 * them would break a freeze to fix a cache, so they are named here instead
 * of skipped in silence. The list is exact: a road that gets fixed must be
 * removed from it, and a new one fails the test. Recorded 2026-11-06.
 */
const KNOWN_UNSTAMPABLE_ROADS = Object.freeze([
  "pcs-point-cloud-binding.js → pcs-primitive-curve.js",
  "pcs-point-cloud-binding.js → pcs-primitive-point-cloud.js",
  "pcs-point-cloud-binding.js → pcs-primitive-source-binding.js",
  "pcs-production-unification.js → pcs-math-profile.js",
  "pcs-production-unification.js → pcs-primitive-source-binding.js",
  "primitive-4d-point-state.html → pcs-math-renderer-3d.js",
  "primitive-4d-point-state.html → pcs-primitive-4d-point-state-render.js",
  "primitive-4d-point-state.html → pcs-primitive-4d-point-state.js",
  "primitive-boundary-region.html → pcs-math-renderer-3d.js",
  "primitive-boundary-region.html → pcs-primitive-boundary-region-render.js",
  "primitive-boundary-region.html → pcs-primitive-boundary-region.js",
  "primitive-boundary-region.html → pcs-primitive-mesh.js",
  "primitive-cone.html → pcs-math-renderer-3d.js",
  "primitive-cone.html → pcs-primitive-cone-render.js",
  "primitive-cone.html → pcs-primitive-cone.js",
  "primitive-cone.html → pcs-primitive-ellipsoid-render.js",
  "primitive-cuboid.html → pcs-math-renderer-3d.js",
  "primitive-cuboid.html → pcs-primitive-cuboid-render.js",
  "primitive-cuboid.html → pcs-primitive-cuboid.js",
  "primitive-cuboid.html → pcs-primitive-ellipsoid-render.js",
  "primitive-curve.html → pcs-math-renderer-3d.js",
  "primitive-curve.html → pcs-primitive-curve-render.js",
  "primitive-curve.html → pcs-primitive-curve.js",
  "primitive-cylinder.html → pcs-math-renderer-3d.js",
  "primitive-cylinder.html → pcs-primitive-cylinder-render.js",
  "primitive-cylinder.html → pcs-primitive-cylinder.js",
  "primitive-cylinder.html → pcs-primitive-ellipsoid-render.js",
  "primitive-ellipsoid.html → pcs-math-renderer-3d.js",
  "primitive-ellipsoid.html → pcs-primitive-ellipsoid-render.js",
  "primitive-ellipsoid.html → pcs-primitive-ellipsoid.js",
  "primitive-isosurface.html → pcs-math-renderer-3d.js",
  "primitive-isosurface.html → pcs-primitive-isosurface-render.js",
  "primitive-isosurface.html → pcs-primitive-isosurface.js",
  "primitive-isosurface.html → pcs-primitive-mesh.js",
  "primitive-isosurface.html → pcs-primitive-vector-field.js",
  "primitive-mesh.html → pcs-math-renderer-3d.js",
  "primitive-mesh.html → pcs-primitive-mesh-render.js",
  "primitive-mesh.html → pcs-primitive-mesh.js",
  "primitive-point-cloud.html → pcs-math-renderer-3d.js",
  "primitive-point-cloud.html → pcs-primitive-point-cloud-render.js",
  "primitive-point-cloud.html → pcs-primitive-point-cloud.js",
  "primitive-sphere.html → pcs-math-renderer-3d.js",
  "primitive-sphere.html → pcs-primitive-sphere-render.js",
  "primitive-sphere.html → pcs-primitive-sphere.js",
  "primitive-streamline.html → pcs-math-renderer-3d.js",
  "primitive-streamline.html → pcs-primitive-streamline-render.js",
  "primitive-streamline.html → pcs-primitive-streamline.js",
  "primitive-streamline.html → pcs-primitive-vector-field.js",
  "primitive-streamline.html → pcs-primitive-vector.js",
  "primitive-surface.html → pcs-math-renderer-3d.js",
  "primitive-surface.html → pcs-primitive-surface-render.js",
  "primitive-surface.html → pcs-primitive-surface.js",
  "primitive-trajectory.html → pcs-math-renderer-3d.js",
  "primitive-trajectory.html → pcs-primitive-trajectory-render.js",
  "primitive-trajectory.html → pcs-primitive-trajectory.js",
  "primitive-trajectory.html → pcs-primitive-vector-field.js",
  "primitive-trajectory.html → pcs-primitive-vector.js",
  "primitive-vector-field.html → pcs-math-renderer-3d.js",
  "primitive-vector-field.html → pcs-primitive-vector-field-render.js",
  "primitive-vector-field.html → pcs-primitive-vector-field.js",
  "primitive-vector-field.html → pcs-primitive-vector.js",
  "primitive-vector.html → pcs-math-renderer-3d.js",
  "primitive-vector.html → pcs-primitive-vector-render.js",
  "primitive-vector.html → pcs-primitive-vector.js",
  "primitive-volume.html → pcs-math-renderer-3d.js",
  "primitive-volume.html → pcs-primitive-mesh.js",
  "primitive-volume.html → pcs-primitive-volume-render.js",
  "primitive-volume.html → pcs-primitive-volume.js",
]);

test("every import of a closure member, from anywhere a page runs, carries the closure's token", async () => {
  const { deployedGraph, notMineToStamp } = await import("./stamp-scene-imports.mjs");
  const { isDeployablePage } = await import("./dependency-closure.mjs");
  const { readdirSync, existsSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("./deploy-closure-hashes.json", import.meta.url), "utf8"));
  const closure = new Set(deployedGraph());
  // from "…", import("…"), and the side-effect form import "…" — none of the
  // last exists today, which is exactly when it is cheapest to cover.
  const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+)"\.\/([A-Za-z0-9._-]+\.js)(\?v=([A-Za-z0-9._-]+))?"/g;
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
  const skip = notMineToStamp();
  const unexplained = [...new Set(wrong)].filter((road) => !skip.has(road.split(" ")[0])).sort();
  assert.deepEqual(unexplained, [],
    `${unexplained.length} imports reach the closure without "${manifest.token}" · a returning visitor gets the cached body behind that URL · run node stamp-scene-imports.mjs ${manifest.token}\n${unexplained.join("\n")}`);

  const known = [...new Set(wrong.map((road) => road.replace(" <script type=module>", "").replace(/\?v=.*| \(no token\)$/, "")))]
    .filter((road) => skip.has(road.split(" ")[0])).sort();
  assert.deepEqual(known, [...KNOWN_UNSTAMPABLE_ROADS],
    "the roads a freeze keeps unstamped changed · a fixed one leaves this list, and a new one is not allowed in");
});
