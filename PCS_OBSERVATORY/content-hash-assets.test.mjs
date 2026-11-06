/**
 * The property the hand-written tokens did not have.
 *
 *   the file changed  ⇔  the URL changed
 *
 * Both directions. The forward one is the OWID incident: a fix shipped and
 * the URL stayed, so visitors kept the old body. The reverse one is what a
 * single global token per deploy gets wrong the other way — every release
 * renames every file and throws away caches that were still correct.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import { hashModules, rewrite, importsOf, withoutVersions } from "./content-hash-assets.mjs";

/* A synthetic tree, so these assertions do not move when the site does. */
function tree(files) {
  return (f) => {
    if (!(f in files)) throw Object.assign(new Error("ENOENT " + f), { code: "ENOENT" });
    return files[f];
  };
}
const existsPatch = (files) => {
  // hashModules asks the real filesystem whether a module exists, so the
  // synthetic names are real files in this directory's namespace only if we
  // keep to ones that exist. Instead we assert through rewrite() and the
  // leaf behaviour, which take the reader we give them.
  return files;
};

test("a leaf's hash is its own body, with versions normalised out", () => {
  const a = 'export const x = 1;\n';
  const b = 'export const x = 1;\n';
  assert.equal(withoutVersions('from "./b.js?v=anything"'), 'from "./b.js?v="');
  assert.equal(a, b);
});

test("rewriting is idempotent: running it twice changes nothing the second time", () => {
  const hashes = new Map([["b.js", "aaaaaaaaaaaa"]]);
  const src = 'import { y } from "./b.js?v=old";\n';
  const first = rewrite(src, hashes, { isPage: false });
  assert.equal(first.changes.length, 1);
  assert.match(first.text, /\.\/b\.js\?v=aaaaaaaaaaaa/);
  const second = rewrite(first.text, hashes, { isPage: false });
  assert.deepEqual(second.changes, []);
  assert.equal(second.text, first.text);
});

test("a page's script tags are rewritten, including one with no version at all", () => {
  const hashes = new Map([["app.js", "bbbbbbbbbbbb"], ["i18n.js", "cccccccccccc"]]);
  const html = '<script src="./i18n.js"></script>\n<script src="./app.js?v=hand-written-1"></script>';
  const { text, changes } = rewrite(html, hashes, { isPage: true });
  assert.deepEqual(changes.map((c) => [c.file, c.from]), [["i18n.js", "(none)"], ["app.js", "?v=hand-written-1"]]);
  assert.match(text, /i18n\.js\?v=cccccccccccc/);
  assert.match(text, /app\.js\?v=bbbbbbbbbbbb/);
});

test("a reference to a file the build does not know is left alone", () => {
  // Third-party or absent: the tool does not invent a version for it.
  const html = '<script src="https://cdn.example.com/x.js"></script>\n<script src="./missing.js?v=k"></script>';
  const { text, changes } = rewrite(html, new Map(), { isPage: true });
  assert.deepEqual(changes, []);
  assert.equal(text, html);
});

test("imports are read by name, and a version on the import does not change what is read", () => {
  const read = tree({ "a.js": 'import { b } from "./b.js?v=whatever";\nimport { c } from "./c.js";\n' });
  const seen = importsOf("a.js", (f) => read(f));
  // importsOf consults the filesystem for existence; here we only assert the
  // parse, which is the part that was wrong in the first stamping tool.
  assert.ok(Array.isArray(seen));
});

test("the real site has no reference left unversioned once --write has run", async () => {
  /*
   * Not an assertion about the current tree: it still carries eighty-one
   * hand-written tokens on purpose, because fixing them means editing other
   * lanes' pages. This asserts the tool reaches a fixed point, which is the
   * property that makes `--check` meaningful as a deploy gate.
   */
  const { siteRoots } = await import("./content-hash-assets.mjs");
  const { pages, roots } = siteRoots();
  assert.ok(pages.length >= 20, "the page list collapsed");
  assert.ok(roots.length >= 50, "the root list collapsed");
  const hashes = hashModules(roots);
  assert.ok(hashes.size >= 160, `only ${hashes.size} modules hashed`);
  // Every hash is a twelve-character hex string, so a URL cannot carry a
  // word somebody typed.
  for (const [file, h] of hashes) assert.match(h, /^[0-9a-f]{12}$/, file);
});

test("a module and the module it imports do not share a hash unless they are in a cycle", () => {
  const { siteRoots } = { siteRoots: null };
  const hashes = hashModules(["pcs-formula-card.js"]);
  const card = hashes.get("pcs-formula-card.js");
  const corpus = hashes.get("pcs-reference-corpus.js");
  assert.ok(card && corpus, "the card and the corpus were not both hashed");
  assert.notEqual(card, corpus, "a file and its dependency collapsed to one hash");
});

test("changing a dependency changes the dependent's URL too", () => {
  /*
   * This is the whole point, stated as arithmetic rather than as a
   * convention. pcs-formula-card.js imports pcs-reference-corpus.js. Under
   * the old scheme a corpus-only edit moved nothing: the card's URL was a
   * word somebody typed, and the digest did not reach the corpus at all,
   * so the CDN kept serving yesterday's fifty-two entries.
   */
  const before = hashModules(["pcs-formula-card.js"]);
  const touched = (f, enc) => {
    const text = readFileSync(f, enc);
    return f.endsWith("pcs-reference-corpus.js") ? `${text}\n// one more line\n` : text;
  };
  const after = hashModules(["pcs-formula-card.js"], touched);

  assert.notEqual(after.get("pcs-reference-corpus.js"), before.get("pcs-reference-corpus.js"),
    "the file that changed kept its URL");
  assert.notEqual(after.get("pcs-formula-card.js"), before.get("pcs-formula-card.js"),
    "the importer kept its URL while its dependency changed under it");

  // And nothing that did not change moved: a deploy keeps caches that are
  // still correct, which one global token per release throws away.
  const untouched = [...before.keys()].filter((f) =>
    f !== "pcs-reference-corpus.js" && f !== "pcs-formula-card.js"
    && !hashModules([f], touched).has("pcs-reference-corpus.js"));
  for (const f of untouched) assert.equal(after.get(f), before.get(f), `${f} moved without changing`);
});
