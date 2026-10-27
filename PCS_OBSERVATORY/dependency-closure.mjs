/**
 * dependency-closure.mjs — PHASE 12.3A · TASK 2
 *
 * One job: from a set of page entries, walk out the whole graph of local
 * JavaScript the browser will actually execute, and say for every edge how it
 * was found.
 *
 * It exists because the two guards already in place each see half the graph.
 * The closure follows `<script src>` and static `from "./x.js"`. The frozen
 * baseline covers a list of names someone wrote down. Neither follows
 * `import("./x.js")`, and `research-workspace-runtime.js` — itself a frozen
 * asset — reaches the entire production-corpus chain that way. Fifty modules
 * are reachable through those dynamic entries; eighteen of them were visible
 * to no guard at all, including `pcs-corpus-runtime.js`,
 * `pcs-formula-corpus.js` and `pcs-formula-alignment.js`, which are precisely
 * the files the next phase edits.
 *
 * The part that is not negotiable: `import(variable)` cannot be resolved by
 * reading the source, and this module does not pretend otherwise. Those edges
 * are returned as UNRESOLVABLE_DYNAMIC_IMPORT and counted. A guard that
 * silently ignored them would report full coverage over a graph it had not
 * finished walking, which is the failure it was written to prevent.
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

/**
 * 這個檔案會上線嗎?
 *
 * `*.local.html` 是**開發版頁面**:指向隔離 Worker,被 .gitignore 擋在版控外,
 * 永遠不會被部署。但守衛是用 readdirSync 盤點工作目錄的,所以只要本機存在
 * 一份,整套閉包守衛就會變紅 —— 頁面數對不上、它載入的模組被算成「閉包外的
 * 可執行資產」。
 *
 * 那種紅燈最糟的地方不是它是假的,是它**訓練人忽略守衛**。守衛要盤點的是
 * 會上線的東西,而這類檔案依定義不會。
 */
export const isDeployablePage = (f) => f.endsWith(".html") && !f.endsWith(".local.html");

export const EDGE = Object.freeze({
  SCRIPT_SRC: "SCRIPT_SRC",
  STATIC_IMPORT: "STATIC_IMPORT",
  DYNAMIC_IMPORT_LITERAL: "DYNAMIC_IMPORT_LITERAL",
  UNRESOLVABLE_DYNAMIC_IMPORT: "UNRESOLVABLE_DYNAMIC_IMPORT",
});

export const DEPENDENCY_STATE = Object.freeze({
  APPROVED_DEPENDENCY_CHANGE: "APPROVED_DEPENDENCY_CHANGE",
  UNAPPROVED_DEPENDENCY_CHANGE: "UNAPPROVED_DEPENDENCY_CHANGE",
  BASELINE_MISMATCH: "BASELINE_MISMATCH",
  MISSING_SOURCE_EVIDENCE: "MISSING_SOURCE_EVIDENCE",
});

const SCRIPT_SRC = /<script[^>]*\bsrc="\.?\/?([A-Za-z0-9._/-]+\.js)(?:\?v=([A-Za-z0-9._-]+))?"/g;
const STATIC_IMPORT = /from\s+"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=([A-Za-z0-9._-]+))?"/g;
const DYNAMIC_LITERAL = /import\(\s*"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=([A-Za-z0-9._-]+))?"/g;
/*
 * Unresolvable means the first argument is not a string literal at all —
 * `import(join(here, "x.js"))`. A quoted bare specifier such as
 * `import("node:fs")` is literal and resolvable; it is simply not a local
 * asset, and reporting it as a coverage gap would be noise that teaches
 * people to ignore the list.
 */
const DYNAMIC_OTHER = /import\(\s*(?!["'])([A-Za-z_$][^)]{0,70})\)/g;

export const withoutVersions = (text) => text.replace(/\?v=[A-Za-z0-9._-]+/g, "?v=");

/** Walk the graph. Returns nodes, edges and the edges that cannot be resolved. */
export function dependencyClosure({ dir = ".", read = readFileSync, list = readdirSync } = {}) {
  const pages = list(dir).filter(isDeployablePage);
  const edges = [];
  const unresolvable = [];
  const nodes = new Set();
  const stack = [];

  const addEdge = (from, to, kind, token) => {
    edges.push({ from, to, kind, token: token ?? null });
    if (!nodes.has(to)) stack.push(to);
  };

  for (const page of pages) {
    const html = String(read(page, "utf8"));
    for (const m of html.matchAll(SCRIPT_SRC)) addEdge(page, m[1].split("/").pop(), EDGE.SCRIPT_SRC, m[2]);
  }

  while (stack.length) {
    const f = stack.pop();
    if (nodes.has(f)) continue;
    nodes.add(f);
    if (!existsSync(f)) continue;
    const src = String(read(f, "utf8"));
    for (const m of src.matchAll(STATIC_IMPORT)) addEdge(f, m[1], EDGE.STATIC_IMPORT, m[2]);
    for (const m of src.matchAll(DYNAMIC_LITERAL)) addEdge(f, m[1], EDGE.DYNAMIC_IMPORT_LITERAL, m[2]);
    for (const m of src.matchAll(DYNAMIC_OTHER)) {
      const arg = m[1].trim();
      // import.meta and similar are not module specifiers.
      if (!arg || /^meta\b/.test(arg)) continue;
      unresolvable.push({ from: f, argument: arg.slice(0, 60), kind: EDGE.UNRESOLVABLE_DYNAMIC_IMPORT });
    }
  }

  return Object.freeze({
    pages: Object.freeze(pages),
    nodes: Object.freeze([...nodes].filter((n) => existsSync(n)).sort()),
    edges: Object.freeze(edges),
    unresolvable: Object.freeze(unresolvable),
    // Said out loud, every time, so a caller cannot read this as full coverage.
    coverageClaim: unresolvable.length === 0
      ? "every edge in this graph was resolved from source"
      : `${unresolvable.length} dynamic import(s) could not be resolved from source · coverage is partial and these are listed in \`unresolvable\``,
  });
}

/**
 * Dynamic imports anywhere in the tree that cannot be resolved from source.
 *
 * The page graph above does not reach build scripts, so without this they
 * would be absent rather than acknowledged — and "absent" is how an
 * unresolved edge turns into a coverage claim nobody checked. These are not
 * browser assets and they are not a deploy risk; they are listed because the
 * directive says an unresolvable import must be reported, not omitted.
 */
export function scanUnresolvable({ dir = ".", list = readdirSync, read = readFileSync } = {}) {
  const found = [];
  const walk = (d) => {
    for (const entry of list(d, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const p = d === "." ? entry.name : `${d}/${entry.name}`;
      if (entry.isDirectory()) { walk(p); continue; }
      if (!/\.(mjs|js)$/.test(entry.name)) continue;
      // This file's own regexes would otherwise match themselves.
      if (entry.name === "dependency-closure.mjs") continue;
      const src = String(read(p, "utf8"));
      for (const m of src.matchAll(DYNAMIC_OTHER)) {
        const arg = m[1].trim();
        if (!arg || /^meta\b/.test(arg)) continue;
        found.push({ file: p, argument: arg.slice(0, 60) });
      }
    }
  };
  walk(dir);
  return Object.freeze(found);
}

/** The token each file is referenced under, and whether they agree. */
export function tokensByTarget(graph) {
  const by = new Map();
  for (const e of graph.edges) {
    if (!by.has(e.to)) by.set(e.to, new Set());
    by.get(e.to).add(e.token ?? "(none)");
  }
  return by;
}

const ownHash = (file, read) =>
  createHash("sha256").update(withoutVersions(String(read(file, "utf8")))).digest("hex");

/**
 * Classify every executed asset against the closure and the frozen record.
 *
 * Four states, and a file lands in exactly one of them. BASELINE_MISMATCH is
 * the one the earlier guard could not express: it is not about a file
 * changing, it is about the baseline itself having moved without the
 * rebaseline record moving with it.
 */
export function classify({ graph, inClosure, frozen, read = readFileSync }) {
  const rebaselined = new Map();
  for (const ev of frozen.rebaselines ?? []) {
    for (const a of ev.assets) rebaselined.set(a.file, a);
  }
  const out = [];
  for (const file of graph.nodes) {
    if (file.endsWith(".html")) continue;
    if (inClosure.has(file)) continue;
    const baseline = frozen.assets?.[file];
    if (!baseline) {
      out.push({ file, state: DEPENDENCY_STATE.MISSING_SOURCE_EVIDENCE,
        why: "可執行、但既不在部署閉包,也不在凍結基準裡" });
      continue;
    }
    const record = rebaselined.get(file);
    if (record && record.rebaselinedHash !== baseline) {
      out.push({ file, state: DEPENDENCY_STATE.BASELINE_MISMATCH,
        why: "凍結基準與重新納管紀錄裡的雜湊不一致 —— 基準被改過而沒有留下紀錄" });
      continue;
    }
    const now = existsSync(file) ? ownHash(file, read) : null;
    if (now === baseline) continue;
    out.push({
      file,
      state: record ? DEPENDENCY_STATE.APPROVED_DEPENDENCY_CHANGE : DEPENDENCY_STATE.UNAPPROVED_DEPENDENCY_CHANGE,
      why: record
        ? `內容已變更,且有重新納管紀錄(${record.releaseCommits?.length ?? 0} 個 commit)`
        : "內容已變更,沒有任何證據說明是誰改的、為什麼",
    });
  }
  return out;
}

/**
 * Validate the dynamic-asset record: every baseline recomputes, every entry
 * still has something that reaches it, and a changed body is caught.
 *
 * It takes its reader by argument so a test can simulate an edit without
 * touching a real file — and so the detection being tested is the same code
 * that runs for real, not a copy of it.
 */
export function validateDynamicAssets({ frozen, graph, read = readFileSync }) {
  const record = frozen.dynamicAssets;
  if (!record || !record.assets) {
    return Object.freeze({ ok: false, problems: Object.freeze([{ problem: "NO_DYNAMIC_RECORD" }]), checked: 0 });
  }
  const reachable = new Set(graph.edges.map((e) => e.to));
  const problems = [];
  for (const [file, a] of Object.entries(record.assets)) {
    if (!existsSync(file)) { problems.push({ file, problem: "MISSING_FILE" }); continue; }
    const now = createHash("sha256").update(withoutVersions(String(read(file, "utf8")))).digest("hex");
    if (now !== a.sha256) problems.push({ file, problem: "UNAPPROVED_DEPENDENCY_CHANGE", was: a.sha256, now });
    if (!reachable.has(file)) problems.push({ file, problem: "NO_LONGER_REACHED" });
    if (!a.reachedBy || a.reachedBy.length === 0) problems.push({ file, problem: "NO_DEPENDENCY_PATH" });
    if (!a.lastCommit || a.lastCommit === "(no commit on record)") {
      problems.push({ file, problem: "MISSING_SOURCE_COMMIT" });
    }
  }
  return Object.freeze({
    ok: problems.length === 0,
    problems: Object.freeze(problems),
    checked: Object.keys(record.assets).length,
    // 說在結果裡:雜湊相符只證明內容與紀錄一致,不證明來源可信或內容正確。
    hashProves: "內容與已記錄的內容一致",
    hashDoesNotProve: "來源可信、內容科學正確,或整份紀錄未被一起替換",
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const graph = dependencyClosure();
  const { deployedGraph } = await import("./stamp-scene-imports.mjs");
  const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  const frozen = JSON.parse(readFileSync("frozen-assets.json", "utf8"));
  const rows = classify({ graph, inClosure, frozen });
  const byKind = {};
  for (const e of graph.edges) byKind[e.kind] = (byKind[e.kind] || 0) + 1;
  console.log(`pages ${graph.pages.length} · nodes ${graph.nodes.length} · edges ${graph.edges.length}`);
  console.log("edges by kind:", JSON.stringify(byKind));
  console.log(graph.coverageClaim);
  const un = scanUnresolvable();
  console.log(`unresolvable dynamic imports anywhere in the tree: ${un.length}` + (un.length ? " (build scripts, not browser assets)" : ""));
  for (const u of un.slice(0, 6)) console.log(`    ${u.file}  import(${u.argument})`);
  const tally = {};
  for (const r of rows) tally[r.state] = (tally[r.state] || 0) + 1;
  console.log("states:", JSON.stringify(tally));
  for (const r of rows.slice(0, 40)) console.log(`  ${r.state}  ${r.file}`);
}
