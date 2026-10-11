// A ?v= token is a cache key, and the cache is keyed by the whole URL. Serving
// a changed file under a token that has already been served hands every
// visitor the old body — the page stays on the previous version while the
// repository, the tests and a curl of the bare filename all say it shipped.
//
// That happened twice in one day: once by moving a file and leaving the token
// behind, once by changing a file twice under one token. Neither was visible
// to any test, because nothing here knew what had already been published.
// This file records what each token was minted for, so changing a file without
// minting a new token is a red test rather than a silent stale deploy.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const here = __dirname;
const manifest = JSON.parse(readFileSync(path.join(here, "deploy-cache-tokens.json"), "utf8"));
const PAGES = ["index.html", "generic-model-space.html", "pcs-generic-model-space.js"];

test("every cache token was minted for the file body it names", () => {
  for (const [file, record] of Object.entries(manifest)) {
    const sha = createHash("sha256").update(readFileSync(path.join(here, file))).digest("hex");
    assert.equal(sha, record.sha256, `${file} changed under token "${record.token}". Mint a new token, update every page that names the file, and record the new hash in deploy-cache-tokens.json.`);
  }
});

test("no page is left pointing at a token the manifest does not carry", () => {
  for (const page of PAGES) {
    const text = readFileSync(path.join(here, page), "utf8");
    for (const [file, record] of Object.entries(manifest)) {
      for (const found of text.matchAll(new RegExp(`${file.replace(/[.]/g, "\\.")}\\?v=([A-Za-z0-9._-]+)`, "g"))) {
        assert.equal(found[1], record.token, `${page} asks for ${file} under "${found[1]}" while the manifest mints "${record.token}"`);
      }
    }
  }
});

// A third gap, found on 2026-10-12: the manifest holds four files and the
// scene's import closure holds fifty-one.
//
// `pcs-primitive-animation-render.js` was repaired under an unchanged token —
// a false statement taken off a card — and every check here stayed green,
// because the file that changed was not one of the four.
//
// What did *not* happen, recorded because it was claimed at the time and was
// wrong: readers were not stranded on the old body. The header is
// `max-age=14400, must-revalidate`, and `must-revalidate` is the half that
// decides it — Cloudflare revalidated against the origin by etag and served
// the repaired file. `cf-cache-status: REVALIDATED` said so twice before
// anyone read it. A changed body under an unchanged token costs a round trip
// here, not four hours of a false statement.
//
// The gap this closes is the other one, the one the two tests above were
// written for and that this file's own history records twice: a file moved
// with its token left behind, and a mixed graph where part of the closure
// answers to one token and part to another.
//
//     VERSIONED ENTRY POINT ≠ VERSIONED MODULE GRAPH
//
// The project already had that sentence. It had been applied to the imports
// and not to the guard, and a guard that watches four of fifty-one files is a
// guard the next repair walks straight past.
test("every module in the scene's closure is covered by a minted token", async () => {
  const { sceneClosure } = await import("./stamp-scene-imports.mjs");
  const closure = await sceneClosure();
  const files = [...closure].map((f) => path.basename(f)).sort();

  // One token for the whole closure: a page loads the graph, not a file, so a
  // closure spanning two tokens is the mixed graph that blanks the stage.
  const tokens = new Set();
  for (const file of files) {
    const text = readFileSync(path.join(here, file), "utf8");
    for (const m of text.matchAll(/\?v=([a-z0-9-]+)/g)) tokens.add(m[1]);
  }
  assert.equal(tokens.size, 1, `the closure imports under ${tokens.size} tokens: ${[...tokens].join(", ")}`);
  const token = [...tokens][0];

  // And the body behind that token is recorded, for every file in the closure
  // rather than for the four the manifest started with.
  const closureManifest = JSON.parse(readFileSync(path.join(here, "deploy-closure-hashes.json"), "utf8"));
  assert.equal(closureManifest.token, token,
    `the closure is stamped "${token}" and the recorded hashes are for "${closureManifest.token}" · mint a token and re-record`);
  for (const file of files) {
    const sha = createHash("sha256").update(readFileSync(path.join(here, file))).digest("hex");
    assert.equal(sha, closureManifest.files[file],
      `${file} changed under token "${token}" · one token names one body, and the closure is served as a graph · mint a token and re-record`);
  }
  assert.equal(Object.keys(closureManifest.files).length, files.length,
    "the recorded closure and the real closure are the same set of files");
});
