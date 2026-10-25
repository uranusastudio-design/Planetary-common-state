/**
 * Lean, run locally · export, run, import.
 *
 * Alvin's decision: no cloud worker, no paid container. PCS hands over a
 * project and the reader's own compiler answers. The tests that matter are
 * the ones keeping a reported pass from becoming PCS's own.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

import { writeZip, crc32, zipManifest, ZIP_SPEC } from "./pcs-zip.js";
import {
  LEAN_EXPORT_SPEC, PINNED, LEAN_INSTALL_URL, PLATFORM_STEPS, leanProjectFiles,
} from "./pcs-lean-export.js";
import {
  LEAN_IMPORT_SPEC, REPORTED_STATUS, UPLOAD_REFUSED, UPLOAD_LIMITS,
  checkUpload, readVersions, importResult, promoteReportedToVerified,
} from "./pcs-lean-import.js";
import { VERIFICATION_STATUS } from "./pcs-lean-adapter.js";
import { bilingual, hasWords } from "./pcs-human-words.js";
import { mountPaperAnalysis } from "./pcs-paper-analysis-view.js";

const theoremSource = () => fs.readFileSync("lean/PcsVerify/PauliB0.lean", "utf8");
const manifestJson = () => fs.readFileSync("lean/lake-manifest.json", "utf8");
const project = () => leanProjectFiles({
  expression: "ZX", theoremSource: theoremSource(), manifestJson: manifestJson(),
});

const GOOD_LOG = `elan 4.2.4 (227caca13 2026-08-25)
Lean (version 4.35.0, arm64-apple-darwin24.6.0, commit eb6cafb7290e8bd5f2937522d8d804f58f02bafc, Release)
Lake version 5.0.0-src+eb6cafb (Lean version 4.35.0)
info: leanprover/lean4:v4.35.0
'PcsVerify.X_mul_X' depends on axioms: [propext, Classical.choice, Quot.sound]
'PcsVerify.Z_mul_Z' depends on axioms: [propext, Classical.choice, Quot.sound]
Build completed successfully (828 jobs).`;

/* ---------------- nothing paid, nothing executed ---------------- */

test("no paid service, and nothing a reader uploads is ever run", () => {
  assert.equal(LEAN_EXPORT_SPEC.requiresPaidService, false);
  assert.equal(LEAN_EXPORT_SPEC.runsCodeOnServer, false);
  assert.equal(LEAN_IMPORT_SPEC.executesUpload, false);
  assert.equal(importResult({ log: GOOD_LOG }).executedByPcs, false);
});

/* ---------------- the exported project ---------------- */

test("the project carries the six files a build needs", () => {
  assert.deepEqual(Object.keys(project()), [
    "pcs-lean-verification/lakefile.toml",
    "pcs-lean-verification/lean-toolchain",
    "pcs-lean-verification/lake-manifest.json",
    "pcs-lean-verification/PcsVerify.lean",
    "pcs-lean-verification/PcsVerify/PauliB0.lean",
    "pcs-lean-verification/README.md",
  ]);
});

test("the lakefile names the tag and the manifest pins the commits", () => {
  /*
   * Both were wrong on the first attempt, and either would have given the
   * reader a different build: rev was the resolved commit instead of the tag
   * Lake writes, and lake-manifest.json was missing so nothing was pinned.
   */
  const f = project();
  const lake = f["pcs-lean-verification/lakefile.toml"];
  assert.match(lake, /rev = "v4\.35\.0"/);
  assert.ok(!lake.includes(PINNED.mathlibRev), "the lakefile names the tag, not the commit");
  const manifest = JSON.parse(f["pcs-lean-verification/lake-manifest.json"]);
  const mathlib = manifest.packages.find((p) => p.name === "mathlib");
  assert.equal(mathlib.rev, PINNED.mathlibRev);
  assert.equal(mathlib.inputRev, "v4.35.0");
  assert.ok(manifest.packages.length >= 9, "every package is pinned, not only Mathlib");
});

test("the lakefile carries the elaboration options the check actually ran under", () => {
  // Without them the reader's build is not the build the theorems passed in.
  const lake = project()["pcs-lean-verification/lakefile.toml"];
  assert.match(lake, /\[leanOptions\]/);
  assert.match(lake, /relaxedAutoImplicit = false/);
  assert.match(lake, /maxSynthPendingDepth = 3/);
});

test("the toolchain file pins the same version the project was checked with", () => {
  assert.equal(project()["pcs-lean-verification/lean-toolchain"].trim(), PINNED.toolchain);
});

test("the theorem file is the one committed here, not a snippet assembled at export", () => {
  assert.equal(project()["pcs-lean-verification/PcsVerify/PauliB0.lean"], theoremSource());
  assert.throws(() => leanProjectFiles({ manifestJson: manifestJson() }), /not a snippet assembled here/);
  assert.throws(() => leanProjectFiles({ theoremSource: theoremSource() }), /not a pin/);
});

test("the README gives the official install link and all three platforms", () => {
  const r = project()["pcs-lean-verification/README.md"];
  assert.equal(LEAN_INSTALL_URL, "https://lean-lang.org/");
  assert.match(r, /https:\/\/lean-lang\.org\//);
  for (const os of ["macOS", "Windows", "Linux"]) {
    assert.match(r, new RegExp(`### ${os}`), `${os} has no section`);
    assert.ok(PLATFORM_STEPS[os].length >= 3, `${os} has too few steps`);
  }
  assert.match(r, /lake exe cache get/);
});

test("plain `lake build` has a root module to build: the default target is not empty", () => {
  // Without PcsVerify.lean, `lake build` stopped at "some modules have bad imports or
  // could not be read" before reaching a single theorem (seen 2026-10-22).
  const files = project();
  assert.match(files["pcs-lean-verification/lakefile.toml"], /defaultTargets = \["PcsVerify"\]/);
  assert.equal(files["pcs-lean-verification/PcsVerify.lean"], "import PcsVerify.PauliB0\n");
});

test("the build step records what the importer needs, and the README says why", () => {
  for (const os of ["macOS", "Windows", "Linux"]) {
    const build = PLATFORM_STEPS[os].find((line) => /lake build/.test(line));
    assert.ok(build, `${os} has no build step`);
    for (const piece of [/lean-toolchain/, /lean --version/, /lake --version/, /pcs-lean-report\.txt/]) {
      assert.match(build, piece, `${os} build step misses ${piece}`);
    }
  }
  const r = project()["pcs-lean-verification/README.md"];
  assert.match(r, /pcs-lean-report\.txt/);
  // What `lake build` prints on its own carries no versions, so it cannot be read.
  const buildOnly = GOOD_LOG.split("\n").filter((l) => !/^(elan|Lean \(|Lake version|info: leanprover)/.test(l)).join("\n");
  assert.equal(readVersions(buildOnly).complete, false);
  assert.equal(readVersions(GOOD_LOG).complete, true);
});

test("the README says PCS did not run this, and what a reported pass is not", () => {
  const r = project()["pcs-lean-verification/README.md"];
  assert.match(r, /PCS 沒有執行過它/);
  assert.match(r, /PCS did not run it/);
  assert.match(r, /不會變成 PCS 已驗證/);
  // Markdown wraps, so the phrase is matched across the line break.
  assert.match(r.replace(/\s+/g, " "), /does not become PCS-verified/);
});

/* ---------------- the archive ---------------- */

test("the archive is readable by an ordinary unzip, with the bytes unchanged", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pcs-zip-"));
  const zipPath = path.join(dir, "p.zip");
  fs.writeFileSync(zipPath, Buffer.from(writeZip(project())));
  execFileSync("unzip", ["-q", zipPath, "-d", dir]);
  const out = fs.readFileSync(path.join(dir, "pcs-lean-verification/PcsVerify/PauliB0.lean"), "utf8");
  assert.equal(out, theoremSource(), "what comes out is what went in");
  const toolchain = fs.readFileSync(path.join(dir, "pcs-lean-verification/lean-toolchain"), "utf8");
  assert.equal(toolchain.trim(), PINNED.toolchain);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the writer refuses a path that would escape the folder", () => {
  assert.throws(() => writeZip({ "../escape.txt": "x" }), /not a path this writer will emit/);
  assert.throws(() => writeZip({ "/abs.txt": "x" }), /not a path this writer will emit/);
  assert.throws(() => writeZip({}), /not a download/);
});

test("the manifest reports a checksum a reader can compare", () => {
  const m = zipManifest({ "a.txt": "hello" });
  assert.equal(m[0].bytes, 5);
  assert.equal(m[0].crc32, crc32(new TextEncoder().encode("hello")).toString(16).padStart(8, "0"));
  assert.equal(ZIP_SPEC.method, "store (no compression)");
});

/* ---------------- what comes back ---------------- */

test("a clean log with versions is a pass the reader reported, and says so", () => {
  const r = importResult({ log: GOOD_LOG, name: "build.log" });
  assert.equal(r.status, REPORTED_STATUS.USER_REPORTED_PASS);
  assert.equal(r.versionsMatchPinned, true);
  assert.deepEqual([...r.theorems], ["PcsVerify.X_mul_X", "PcsVerify.Z_mul_Z"]);
  // and the three sentences that keep it what it is
  assert.equal(r.isPcsVerified, false);
  assert.equal(r.provesSourceMathematics, false);
  assert.equal(r.provesOpenProblem, false);
});

test("a reported pass still leaves the alignment unanswered", () => {
  const r = importResult({ log: GOOD_LOG });
  assert.equal(r.alignment, REPORTED_STATUS.SOURCE_ALIGNMENT_PENDING);
  assert.match(bilingual(r.alignment).zh, /還沒有人確認這個定理就是那個問題/);
});

test("sorryAx in the log is a reported failure however the log ends", () => {
  const r = importResult({ log: GOOD_LOG.replace("propext, Classical.choice, Quot.sound", "sorryAx") });
  assert.equal(r.status, REPORTED_STATUS.USER_REPORTED_FAIL);
  assert.equal(r.usedSorry, true);
  assert.equal(r.buildLineFound, true, "the build line is still there, and does not save it");
});

test("an axiom outside the authorized set is a reported failure and is named", () => {
  const r = importResult({ log: GOOD_LOG.replace("Quot.sound", "myOwnAxiom") });
  assert.equal(r.status, REPORTED_STATUS.USER_REPORTED_FAIL);
  assert.deepEqual([...r.unauthorizedAxioms], ["myOwnAxiom"]);
});

test("a log with a compiler error is a reported failure", () => {
  const r = importResult({ log: `${GOOD_LOG}\nPcsVerify/PauliB0.lean:5:2: error: unknown identifier` });
  assert.equal(r.status, REPORTED_STATUS.USER_REPORTED_FAIL);
  assert.equal(r.errorLineFound, true);
});

test("a log without versions cannot be read, whatever its last line says", () => {
  const r = importResult({ log: "Build completed successfully (1 jobs)." });
  assert.equal(r.status, REPORTED_STATUS.RESULT_UNVERIFIED);
  assert.deepEqual([...r.versions.missing], ["lean", "lake", "toolchain"]);
  assert.notEqual(r.status, REPORTED_STATUS.USER_REPORTED_PASS);
});

test("versions are read from the log and never invented", () => {
  const v = readVersions(GOOD_LOG);
  assert.equal(v.lean, "4.35.0");
  assert.equal(v.leanCommit, "eb6cafb7290e8bd5f2937522d8d804f58f02bafc");
  assert.equal(v.toolchain, PINNED.toolchain);
  assert.equal(v.complete, true);
  // the commit is read from a log that has only the Lean line
  const partial = readVersions(
    "Lean (version 4.35.0, arm64-apple-darwin24.6.0, commit eb6cafb7290e8bd5f2937522d8d804f58f02bafc, Release)");
  assert.equal(partial.leanCommit, "eb6cafb7290e8bd5f2937522d8d804f58f02bafc",
    "the commit was being dropped by a lazy match with an optional group");
  assert.equal(partial.complete, false, "and a lone Lean line is still not complete versions");

  const none = readVersions("nothing here");
  assert.equal(none.complete, false);
  assert.equal(none.lean, null);
  assert.equal(none.matchesPinned, false);
});

test("a different toolchain is accepted and reported as different, not as matching", () => {
  const r = importResult({ log: GOOD_LOG.replace(/4\.35\.0/g, "4.34.0").replace("v4.34.0", "v4.34.0") });
  assert.equal(r.versionsMatchPinned, false);
  assert.equal(r.versions.lean, "4.34.0");
});

/* ---------------- uploads ---------------- */

test("an upload is checked for size, kind and shape, and never run", () => {
  assert.equal(checkUpload({ name: "a.log", text: "ok" }).ok, true);
  assert.equal(checkUpload({ name: "a.log", text: "ok" }).willBeExecuted, false);
  assert.equal(checkUpload({ name: "a.log", text: "" }).refused, UPLOAD_REFUSED.EMPTY);
  assert.equal(checkUpload({ name: "a.exe", text: "ok" }).refused, UPLOAD_REFUSED.WRONG_KIND);
  assert.equal(checkUpload({ name: "a.log", text: "a\u0000b" }).refused, UPLOAD_REFUSED.NOT_TEXT);
  const big = "x".repeat(UPLOAD_LIMITS.maxBytes + 1);
  assert.equal(checkUpload({ name: "a.log", text: big }).refused, UPLOAD_REFUSED.TOO_LARGE);
});

test("a refused upload yields an unreadable result, not a failure of the mathematics", () => {
  const r = importResult({ log: "", name: "a.log" });
  assert.equal(r.accepted, false);
  assert.equal(r.status, REPORTED_STATUS.RESULT_UNVERIFIED);
  assert.notEqual(r.status, REPORTED_STATUS.USER_REPORTED_FAIL);
});

/* ---------------- the line that must not be crossed ---------------- */

test("a reported pass cannot be promoted to a PCS verification", () => {
  const r = importResult({ log: GOOD_LOG });
  assert.throws(() => promoteReportedToVerified(r), /stays reported/);
  assert.throws(() => promoteReportedToVerified(r),
    new RegExp(VERIFICATION_STATUS.LEAN_CHECKED));
});

test("the four reported states are disjoint from PCS's own six", () => {
  for (const s of Object.keys(REPORTED_STATUS)) {
    assert.equal(Object.hasOwn(VERIFICATION_STATUS, s), false, `${s} appears in both sets`);
  }
  assert.equal(Object.keys(REPORTED_STATUS).length, 4);
  assert.equal(Object.keys(VERIFICATION_STATUS).length, 6);
});

test("every reported state has a sentence in both languages", () => {
  for (const s of Object.keys(REPORTED_STATUS)) {
    assert.ok(hasWords(s), `${s} has no human sentence`);
    const w = bilingual(s);
    assert.ok(w.zh.length > 4 && w.en.length > 6, s);
    assert.notEqual(w.zh, s);
  }
  assert.match(bilingual("USER_REPORTED_PASS").noteZh, /不是 PCS 驗過/);
  assert.match(bilingual("USER_REPORTED_PASS").noteEn, /not PCS-verified/);
});

/* ---------------- the page ---------------- */

function stubPage() {
  const nodes = {};
  const make = () => {
    const n = {
      children: [], attributes: {}, _text: "", _html: "", value: "", hidden: false, _on: {},
      append(...k) { k.forEach((x) => n.children.push(x)); },
      appendChild(x) { n.children.push(x); return x; },
      addEventListener(t, f) { n._on[t] = f; },
      click() { n._on.click?.({ type: "click" }); },
      setAttribute(k, v) { n.attributes[k] = v; },
      getAttribute(k) { return n.attributes[k] ?? null; },
      set textContent(v) { n._text = String(v); n.children = []; },
      get textContent() { return n._text; },
      set innerHTML(v) { n._html = String(v); n.children = []; },
      get innerHTML() { return n._html; },
    };
    return n;
  };
  for (const id of ["pa-doc", "pa-page", "pa-passage", "pa-formula", "pa-number",
    "pa-analyse", "pa-reset", "pa-line", "pa-rows", "pa-axes", "pa-caps",
    "pa-lean-export", "pa-lean-export-line", "pa-lean-log", "pa-lean-import", "pa-lean-result"]) {
    nodes[id] = make();
  }
  const head = make();
  return { nodes, doc: { createElement: make, head, body: make(), getElementById: (id) => nodes[id] ?? null, readyState: "complete", addEventListener() {} } };
}
const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");

test("the page exports a real archive without any server", async () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-doc"].value = "V3.0";
  const taken = [];
  const fetchImpl = async (p) => ({
    ok: true, status: 200,
    text: async () => (p.includes("PauliB0.lean") ? theoremSource() : manifestJson()),
  });
  const out = await ctl.exportLean({ fetchImpl, download: (name, bytes) => taken.push({ name, bytes }) });
  assert.equal(out.ok, true, out.error);
  assert.equal(taken.length, 1);
  assert.equal(taken[0].name, "pcs-lean-verification.zip");
  assert.ok(taken[0].bytes.length > 1000);
  assert.match(textOf(nodes["pa-lean-export-line"]), /PCS 沒有執行它/);
  assert.match(textOf(nodes["pa-lean-export-line"]), /PCS did not run it/);
});

test("downloading after ANALYSE works and carries the pasted formula", async () => {
  // Every download made after ANALYSE used to throw "Cannot read properties of
  // undefined (reading 'origin')": the analysis result has no prov object.
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-doc"].value = "v3.0";
  nodes["pa-passage"].value = "The Pauli operators satisfy X X = I.";
  nodes["pa-formula"].value = "X X = I";
  assert.equal(ctl.read().ready, true);
  ctl.analyse();
  const taken = [];
  const fetchImpl = async (p) => ({
    ok: true, status: 200,
    text: async () => (p.includes("PauliB0.lean") ? theoremSource() : manifestJson()),
  });
  const out = await ctl.exportLean({ fetchImpl, download: (name, bytes) => taken.push({ name, bytes }) });
  assert.equal(out.ok, true, out.error);
  assert.equal(taken.length, 1);
  const readme = out.files["pcs-lean-verification/README.md"];
  assert.match(readme, /Original input: `X X = I`/);
  assert.match(readme, /USER_PROVIDED_EXPRESSION/);
  nodes["pa-lean-log"].value = GOOD_LOG;
  const back = ctl.importLean();
  assert.equal(back.expression, "X X = I");
  assert.equal(back.versionsMatchPinned, true);
});

test("a fetch that fails says so instead of handing over a broken archive", async () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  const out = await ctl.exportLean({
    fetchImpl: async () => ({ ok: false, status: 404, text: async () => "" }),
    download: () => { throw new Error("must not be called"); },
  });
  assert.equal(out.ok, false);
  assert.match(textOf(nodes["pa-lean-export-line"]), /下載失敗/);
});

test("pasting a clean log shows it as a pass the reader reported, in words", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-doc"].value = "V3.0";
  nodes["pa-lean-log"].value = GOOD_LOG;
  const r = ctl.importLean();
  assert.equal(r.status, REPORTED_STATUS.USER_REPORTED_PASS);
  const text = textOf(nodes["pa-lean-result"]);
  assert.match(text, /你回報:在你的機器上通過了/);
  assert.match(text, /You reported: it passed on your machine/);
  assert.match(text, /不是 PCS 驗過/);
  assert.match(text, /還沒有人確認這個定理就是那個問題/);
  // the identifier is not the label
  assert.ok(!text.includes("USER_REPORTED_PASS"));
  // and it is in the data
  const states = [];
  const walk = (n) => { const c = n.attributes?.["data-state"]; if (c) states.push(c); (n.children || []).forEach(walk); };
  walk(nodes["pa-lean-result"]);
  assert.ok(states.includes("USER_REPORTED_PASS"));
  assert.ok(states.includes("SOURCE_ALIGNMENT_PENDING"));
});

test("a log from a different toolchain is shown as different, not as matching", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-lean-log"].value = GOOD_LOG.replace(/4\.35\.0/g, "4.34.0");
  ctl.importLean();
  assert.match(textOf(nodes["pa-lean-result"]), /跟 PCS 釘住的不同/);
});

test("the page tells the reader PCS does not run Lean, and links the official install", () => {
  const html = fs.readFileSync("paper-analysis.html", "utf8");
  assert.match(html, /PCS 不會替你跑 Lean/);
  assert.match(html, /there is no cloud compiler/);
  assert.match(html, /https:\/\/lean-lang\.org\//);
});
