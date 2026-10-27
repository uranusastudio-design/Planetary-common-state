#!/usr/bin/env node
/**
 * CONTENT-HASHED ASSET VERSIONS · Track B
 *
 * The replacement for hand-written `?v=` tokens, and for minting one global
 * token by hand on every deploy.
 *
 * Both of today's failures were the same failure. owid-data-source.js was
 * loaded under `?v=owid-grapher-v1`, written once and never touched again,
 * so a fix to it shipped and returning visitors kept the old body.
 * pcs-reference-corpus.js was reached only through an off-graph file, so
 * the digest never covered it and a change to the fifty-two entries would
 * not have moved the token at all. In both cases the file changed and its
 * URL did not.
 *
 * A content hash cannot have that failure, because the URL is derived from
 * the body rather than remembered alongside it:
 *
 *   the file changed  ⇔  the URL changed
 *
 * Both directions matter. A file that did not change keeps its URL and
 * stays in the visitor's cache, which one global token per deploy throws
 * away on every release.
 *
 * TRANSITIVE INVALIDATION. If a.js imports b.js, a's text contains b's
 * hash, so changing b changes a's body and therefore a's hash. That is the
 * correct behaviour and it is why hashes are computed leaves first. Import
 * cycles have no leaves, so every file in a cycle is hashed over the whole
 * cycle's combined body and they move together.
 *
 * NOT A DEPLOY STEP YET. `--check` is the acceptance gate and is safe to
 * run anywhere. `--write` rewrites references, and most of the files it
 * would touch belong to other lanes, so it is not wired into a deploy and
 * is not run on Deep Space's pages without their say-so.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { isDeployablePage } from "./dependency-closure.mjs";
import { createHash } from "node:crypto";

const IMPORT_SITE = /(from\s+")\.\/([A-Za-z0-9._-]+\.js)(\?v=[A-Za-z0-9._-]+)?(")/g;
const SCRIPT_SITE = /(<script[^>]*\bsrc=")(\.?\/?)([A-Za-z0-9._/-]+\.js)(\?v=[A-Za-z0-9._-]+)?(")/g;

/** Every `?v=` removed, so a body hashes the same before and after stamping. */
export const withoutVersions = (text) => text.replace(/\?v=[A-Za-z0-9._-]+/g, "?v=");

const short = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12);

/** Which local modules a file imports, by name. */
export function importsOf(file, read = readFileSync) {
  if (!existsSync(file)) return [];
  const out = new Set();
  for (const m of String(read(file, "utf8")).matchAll(IMPORT_SITE)) out.add(m[2]);
  return [...out];
}

/** Which local scripts a page loads directly. */
export function scriptsOf(page, read = readFileSync) {
  const out = new Set();
  for (const m of String(read(page, "utf8")).matchAll(SCRIPT_SITE)) out.add(m[3].split("/").pop());
  return [...out];
}

/**
 * Hash every reachable module, leaves first.
 *
 * Returns a map file -> hash. Files in an import cycle share one hash over
 * their combined bodies: a cycle has no leaf to start from, and giving them
 * one hash is both correct and the only answer that terminates.
 */
export function hashModules(roots, read = readFileSync) {
  const graph = new Map();
  const stack = [...roots];
  while (stack.length) {
    const f = stack.pop();
    if (graph.has(f) || !existsSync(f)) continue;
    const deps = importsOf(f, read);
    graph.set(f, deps);
    for (const d of deps) if (!graph.has(d)) stack.push(d);
  }

  const hashes = new Map();
  const state = new Map();          // file -> "VISITING" | "DONE"
  const bodyOf = (f) => withoutVersions(String(read(f, "utf8")));

  const visit = (f, path) => {
    if (hashes.has(f)) return hashes.get(f);
    if (state.get(f) === "VISITING") {
      // A cycle. Everything on it from here hashes together.
      const start = path.indexOf(f);
      const members = path.slice(start).sort();
      const combined = short(members.map((m) => `${m}\n${bodyOf(m)}`).join("\n"));
      for (const m of members) hashes.set(m, combined);
      return combined;
    }
    state.set(f, "VISITING");
    path.push(f);
    const parts = [bodyOf(f)];
    for (const d of (graph.get(f) || [])) {
      if (!existsSync(d)) continue;
      parts.push(`${d}=${visit(d, path)}`);
    }
    path.pop();
    state.set(f, "DONE");
    if (!hashes.has(f)) hashes.set(f, short(parts.join("\n")));
    return hashes.get(f);
  };

  for (const f of graph.keys()) visit(f, []);
  return hashes;
}

/** Rewrite one file's references. Returns the new text and what changed. */
export function rewrite(text, hashes, { isPage }) {
  const changes = [];
  const site = isPage ? SCRIPT_SITE : IMPORT_SITE;
  const next = text.replace(site, (whole, ...groups) => {
    if (isPage) {
      const [open, dot, path, version, close] = groups;
      const file = path.split("/").pop();
      const want = hashes.get(file);
      if (!want) return whole;
      if (version === `?v=${want}`) return whole;
      changes.push({ file, from: version ?? "(none)", to: `?v=${want}` });
      return `${open}${dot}${path}?v=${want}${close}`;
    }
    const [from, file, version, close] = groups;
    const want = hashes.get(file);
    if (!want) return whole;
    if (version === `?v=${want}`) return whole;
    changes.push({ file, from: version ?? "(none)", to: `?v=${want}` });
    return `${from}./${file}?v=${want}${close}`;
  });
  return { text: next, changes };
}

/** Everything the site executes, from its pages. */
export function siteRoots(dir = ".", list = readdirSync) {
  // 開發版頁面不上線,所以不盤點 —— 理由寫在 isDeployablePage 旁邊。
  const pages = list(dir).filter(isDeployablePage);
  const roots = new Set();
  for (const p of pages) for (const s of scriptsOf(p)) roots.add(s);
  return { pages, roots: [...roots].sort() };
}

function main(argv) {
  const mode = argv.includes("--write") ? "write" : "check";
  const { pages, roots } = siteRoots();
  const hashes = hashModules(roots);
  let pending = 0;
  const report = [];
  for (const file of [...pages, ...hashes.keys()]) {
    const isPage = file.endsWith(".html");
    const text = readFileSync(file, "utf8");
    const { text: next, changes } = rewrite(text, hashes, { isPage });
    if (!changes.length) continue;
    pending += changes.length;
    report.push(`${file}: ${changes.length} reference${changes.length > 1 ? "s" : ""}`);
    for (const c of changes.slice(0, 4)) report.push(`    ${c.file}  ${c.from} → ${c.to}`);
    if (changes.length > 4) report.push(`    … ${changes.length - 4} more`);
    if (mode === "write") writeFileSync(file, next);
  }
  console.log(`${pages.length} pages · ${hashes.size} modules hashed`);
  console.log(report.join("\n"));
  if (mode === "write") {
    console.log(`rewrote ${pending} references`);
    return 0;
  }
  if (pending) {
    console.error(`\n${pending} references do not carry their file's content hash.`);
    console.error("A file can change here without its URL changing, which is how a fix ships and");
    console.error("a returning visitor keeps the old body. Run with --write.");
    return 1;
  }
  console.log("every reference carries its file's content hash");
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)));
