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
