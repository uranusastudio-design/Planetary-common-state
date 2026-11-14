#!/usr/bin/env node
/**
 * Stamp the primitive scene's import closure with the deploy token.
 *
 * The `?v=` chain used to cover only the entry points: index.html names the
 * token on pcs-primitive-scene.js, and the scene then imported its forty-six
 * siblings by bare path. Cloudflare serves these with
 * `cache-control: public, max-age=14400`, so inside four hours a returning
 * visitor fetches the new scene and keeps the old modules — and a scene that
 * imports a name its cached sibling does not export throws at load and draws
 * nothing at all.
 *
 * That is not a stale picture, it is a blank stage with a clean console
 * nowhere a test can see it. So the token goes on every import inside the
 * closure, and `scene-import-tokens.test.mjs` fails if one is missing or
 * carries a different token from the manifest.
 *
 *     node stamp-scene-imports.mjs <token>
 *
 * Run it whenever the token is minted, before the hashes are recorded.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

const IMPORT = /from\s+"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
export const ROOT_MODULE = "pcs-primitive-scene.js";

/**
 * MPLI is its own import tree, rooted at the page's one script.
 *
 * It is not reachable from the scene, so the scene's closure would not
 * notice it changing — and MPLI is the one screen where a stale module
 * would be worst: a cached renderer that still clips the sentence saying
 * the picture is not a verified charged-string diagram.
 *
 * That is not hypothetical. It happened on this machine while the tool was
 * being walked: the fix was correct, the tests passed, and the browser kept
 * the old module.
 */
export const MPLI_ROOT = "pcs-mpli-workspace-view.js";

/**
 * Paper Analysis is a third tree, rooted at its own page script.
 *
 * Its eight modules were tested and unreachable for a long time; now that a
 * page loads them, a stale one would show a reader an analysis of their
 * paper that PCS never performed. That is the failure this token exists to
 * prevent, so the tree joins the chain the day it becomes reachable.
 */
export const PAPER_ROOT = "pcs-paper-analysis-view.js";

/*
 * 第二個根:知識庫面板。
 *
 * paper-analysis.html 用自己的 <script> 標籤直接載入它,不是由上面那支
 * view 匯入的。所以從單一根走訪不會碰到它,而它那一支鏈(面板視圖、
 * 工作階段、探索性預覽、提交控制器)也都不在閉包裡。
 *
 * 結果會是上面那段註解描述的同一種失敗,只是換一個檔案:面板改了,URL 沒
 * 改,回訪的讀者看到舊的面板 —— 而面板說的是「這條公式有沒有被驗證過」。
 *
 * 一頁載入幾個根就宣告幾個。頁面是事實,這份清單只是把事實寫下來。
 */
export const PAPER_PANEL_ROOT = "pcs-knowledge-panel-mount.js";

/** Every module the scene reaches, by static relative import. */
export function sceneClosure(root = ROOT_MODULE, read = (f) => readFileSync(f, "utf8")) {
  const seen = new Set();
  const queue = [root];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    const body = read(file);
    for (const m of body.matchAll(IMPORT)) if (!seen.has(m[1])) queue.push(m[1]);
  }
  return [...seen].sort();
}

/** Import sites inside the closure that do not carry `token`. */
export function unstamped(token, closure = sceneClosure()) {
  const bad = [];
  const inside = new Set(closure);
  for (const file of closure) {
    const body = readFileSync(file, "utf8");
    for (const m of body.matchAll(/from\s+"\.\/([A-Za-z0-9._-]+\.js)(\?v=[A-Za-z0-9._-]+)?"/g)) {
      if (!inside.has(m[1])) continue;
      if (m[2] !== `?v=${token}`) bad.push(`${file} → ${m[1]}${m[2] ?? ""}`);
    }
  }
  return bad;
}

export function stamp(token, closure = sceneClosure()) {
  const inside = new Set(closure);
  let changed = 0;
  for (const file of closure) {
    const before = readFileSync(file, "utf8");
    const after = before.replace(
      /from(\s+)"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g,
      (whole, gap, target) => (inside.has(target) ? `from${gap}"./${target}?v=${token}"` : whole),
    );
    if (after !== before) { writeFileSync(file, after); changed += 1; }
  }
  return changed;
}

/**
 * The roads into the closure that start outside it.
 *
 * `stamp()` rewrites import sites inside a closure. A file outside the
 * closure that imports a closure member, and the inline module scripts on
 * the viewer pages, were never rewritten: on 2026-11-06 there were
 * seventy-five such sites, fifty-five with no token and twenty with a
 * hand-written one (`field-v7`, `vector-v3`, `binding-17-switcher-v2`, …).
 * After a re-mint each of those served a returning visitor the cached body
 * of a closure member, which then imported its siblings under the old token.
 *
 * Only the specifier of an import whose target is a closure member is
 * touched, and only its `?v=`. What the file imports from outside the
 * closure keeps whatever it had: those are other lanes' tokens.
 */
const INBOUND_IMPORT = /((?:from\s+|import\s*\(\s*|import\s+)")\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?(")/g;
const PAGE_SCRIPT_SRC = /<script[^>]*\bsrc="\.?\/?([A-Za-z0-9._\/-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
const INLINE_MODULE = /(<script[^>]*type="module"[^>]*>)([\s\S]*?)(<\/script>)/g;

function pageFiles() {
  return readdirSync(".").filter((f) => f.endsWith(".html") && !f.endsWith(".local.html"));
}

/** Files the pages execute that are not in the closure. */
function executedOutside(closure) {
  const inside = new Set(closure);
  const seen = new Set();
  const stack = [];
  for (const page of pageFiles()) {
    for (const m of readFileSync(page, "utf8").matchAll(PAGE_SCRIPT_SRC)) stack.push(m[1].split("/").pop());
  }
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    for (const m of readFileSync(f, "utf8").matchAll(INBOUND_IMPORT)) stack.push(m[2]);
  }
  return [...seen].filter((f) => !inside.has(f)).sort();
}

/**
 * Files this tool must not rewrite, because another guard already owns them.
 *
 * The seventeen viewer pages are frozen: pcs-viewer-identity.test.mjs allows
 * them two named lines and nothing else, and a re-pointed import is a line it
 * did not name. The dynamic assets carry baselines with no approval path, and
 * their record says admission needs separate authorization. Stamping either
 * set would break a freeze to fix a cache, so both are left alone and
 * reported by name in scene-import-tokens.test.mjs instead.
 */
export function notMineToStamp(read = (f) => readFileSync(f, "utf8")) {
  const pages = existsSync("viewer-pages-before-banner.json")
    ? Object.keys(JSON.parse(read("viewer-pages-before-banner.json"))) : [];
  const dynamic = existsSync("frozen-assets.json")
    ? Object.keys(JSON.parse(read("frozen-assets.json")).dynamicAssets?.assets ?? {}) : [];
  return new Set([...pages, ...dynamic]);
}

export function stampInbound(token, closure = deployedGraph()) {
  const inside = new Set(closure);
  const skip = notMineToStamp();
  const rewrite = (body) => body.replace(INBOUND_IMPORT, (whole, head, target, tail) =>
    (inside.has(target) ? `${head}./${target}?v=${token}${tail}` : whole));
  let changed = 0;
  for (const file of executedOutside(closure)) {
    if (skip.has(file)) continue;
    const before = readFileSync(file, "utf8");
    const after = rewrite(before);
    if (after !== before) { writeFileSync(file, after); changed += 1; }
  }
  for (const page of pageFiles()) {
    if (skip.has(page)) continue;
    const before = readFileSync(page, "utf8");
    const after = before.replace(INLINE_MODULE, (whole, open, body, close) => `${open}${rewrite(body)}${close}`);
    if (after !== before) { writeFileSync(page, after); changed += 1; }
  }
  return changed;
}


/**
 * A digest of what the closure actually is, independent of the token on it.
 *
 * The token exists so that one name serves one body. I defeated that by
 * reusing a token across two different bodies and re-recording the hashes
 * under it: the manifest test compares a file's current hash with the hash
 * recorded for its token, and updating both together satisfies it. The CDN
 * then served the old body under the live name, the page imported a module
 * that did not have what the scene asked for, and the feature was simply
 * absent with a clean console.
 *
 * So the rule stops being a convention. The token must carry this digest, and
 * the digest is computed with every `?v=` stripped — otherwise stamping would
 * change the thing the token is derived from.
 */
/**
 * Files that are served to the same visitors and are not reachable from the
 * scene's import graph. The viewer pages load the identity module directly,
 * so nothing in the closure would notice it changing — and a stale identity
 * banner is the one failure that would say "dictionary specimen" over a
 * screen that had become something else.
 */
export const OFF_GRAPH = Object.freeze([
  "pcs-viewer-identity.js",
  // The explorer is loaded by index.html directly, like the identity module,
  // so the scene's closure would not notice it changing either.
  "pcs-formula-explorer-view.js",
  "pcs-formula-input.js",
  "pcs-formula-card.js",
  // Loaded by the seventeen viewer pages directly, like the identity module.
  "pcs-sweep-controller.js",
  "pcs-viewer-capability.js",
  /*
   * index.html loaded this one under a hand-written token that had not
   * changed since it was first written, so a fix to it shipped and the CDN
   * went on serving the old body under the same name — which is exactly the
   * failure the digest rule exists to prevent. Found by fixing the OWID
   * clock, deploying, and watching the live panel print the old text.
   *
   * It is not alone: index.html loads about sixty scripts this way. The rest
   * are other lanes' files and are reported, not moved.
   */
  "owid-data-source.js",
  /*
   * The same shape as the OWID module, found the same way. index.html loaded
   * the analysis core under `?v=phase-l-acceptance-1`, a hand-written token,
   * and the core imported pcs-domain-map.js with no token at all. A fix that
   * makes SPACE hear space_environment would have shipped and a returning
   * visitor would have kept the map that cannot. Its closure — the domain
   * map — comes with it. Admitted 2026-11-06 on Alvin's choice of option B.
   */
  "pcs-analysis-core.js",
]);

/** The MPLI tree, served to the same visitors from mpli.html. */
export function mpliClosure(read = (f) => readFileSync(f, "utf8")) {
  return existsSync(MPLI_ROOT) ? sceneClosure(MPLI_ROOT, read) : [];
}

/** The Paper Analysis tree, served from paper-analysis.html. */
export function paperClosure(read = (f) => readFileSync(f, "utf8")) {
  return [...new Set(
    [PAPER_ROOT, PAPER_PANEL_ROOT]
      .filter((r) => existsSync(r))
      .flatMap((r) => sceneClosure(r, read)),
  )];
}

/** The scene's closure plus the files served beside it under the same token. */
export function deployedGraph(root = ROOT_MODULE) {
  /*
   * OFF_GRAPH used to contribute its bare filenames, not their imports. So
   * pcs-formula-card.js was covered and pcs-reference-corpus.js — the
   * fifty-two entries it imports — was not: a change to the corpus alone
   * would not move the digest, the token would stay the same, and the CDN
   * would keep serving the old corpus under it. The same shape as the
   * owid-data-source.js failure, one level further in.
   *
   * Each off-graph file is a root, and its closure comes with it.
   */
  const offGraph = OFF_GRAPH.filter((f) => existsSync(f))
    .flatMap((f) => sceneClosure(f));
  return [...new Set([
    ...sceneClosure(root),
    ...offGraph,
    ...mpliClosure(),
    ...paperClosure(),
  ])].sort();
}

export function closureDigest(closure = deployedGraph(), read = (f) => readFileSync(f, "utf8")) {
  const body = closure.slice().sort()
    .map((f) => `${f}\n${read(f).replace(/\?v=[A-Za-z0-9._-]+/g, "?v=")}`)
    .join("\n");
  return createHash("sha256").update(body).digest("hex").slice(0, 8);
}

// Run last: the routine reaches OFF_GRAPH through deployedGraph(), and a
// module-level block above that declaration would hit its temporal dead zone.
if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.argv[2];
  if (!token) { console.error("usage: node stamp-scene-imports.mjs <token>"); process.exit(2); }
  // Both trees, under one token. Stamping each against its own membership so
  // an import that leaves the tree keeps its own subsystem's token.
  let changed = 0;
  const left = [];
  for (const closure of [sceneClosure(), mpliClosure(), paperClosure()]) {
    if (closure.length === 0) continue;
    changed += stamp(token, closure);
    left.push(...unstamped(token, closure));
    console.log(`${closure.length} modules rooted at ${closure[0]}`);
  }
  // OFF_GRAPH roots are part of the deployed graph but belong to none of the
  // three trees above, so their own imports were never stamped by this tool —
  // pcs-analysis-core.js → pcs-domain-map.js was set by hand on 2026-11-06.
  // Every subsystem shares one token, so stamping the whole graph is safe.
  changed += stamp(token, deployedGraph());
  left.push(...unstamped(token, deployedGraph()));
  const inbound = stampInbound(token);
  console.log(`${inbound} files outside the closure re-pointed at ${token}`);
  console.log(`${changed} import sites rewritten for ${token}`);
  if (left.length > 0) { console.error("still unstamped:\n" + left.join("\n")); process.exit(1); }
}
