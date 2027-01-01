/**
 * PHASE 12.3B · bundle 的來源紀錄必須可以被重算,而不是被相信。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

import { corpusProvenance, verifyProvenance, COMMIT_AUTHORITY } from "./pcs-corpus-provenance.mjs";

// Use the same configurable corpus root as canonical-formula-loader.mjs.
const CORPUS = resolve(process.env.PCS_CORPUS_ROOT || join(process.env.HOME, "公式/physics-mathematics-corpus"));
const INPUTS = [
  join(CORPUS, "canonical_v2/formulas/formulas.jsonl"),
  join(CORPUS, "13_FORMULAS/canonical_formulas.jsonl"),
];

test("來源 commit 取自語料庫,不是執行腳本的工作區", (t) => {
  // Two real, deliberately different Git repos. The subprocess actually runs
  // from the caller repo; the external-corpus integration gate below is retained.
  const temp = mkdtempSync(join(tmpdir(), "pcs-commit-authority-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const createRepo = (name, contents) => {
    const root = join(temp, name);
    mkdirSync(root);
    const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
    git("init", "-q");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "PCS test fixture");
    const file = join(root, "input.jsonl");
    writeFileSync(file, contents);
    git("add", "input.jsonl");
    git("commit", "-qm", name);
    return { root, file, commit: git("rev-parse", "HEAD") };
  };
  const corpus = createRepo("corpus-fixture", '{"corpus":1}\n');
  const caller = createRepo("caller-fixture", '{"caller":1}\n');
  const script = `import { corpusProvenance } from ${JSON.stringify(new URL("./pcs-corpus-provenance.mjs", import.meta.url).href)};
    console.log(JSON.stringify(corpusProvenance(process.argv[1], [process.argv[2]])));`;
  const p = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script, corpus.root, corpus.file], { cwd: caller.root, encoding: "utf8" }));
  assert.match(p.corpus_commit, /^[0-9a-f]{40}$/);
  assert.notEqual(p.corpus_commit, caller.commit, "記了 Observatory 的 HEAD,那跟輸入沒有關係");
  assert.equal(p.corpus_commit, corpus.commit);
  assert.equal(p.commit_authority, COMMIT_AUTHORITY.AUTHORITATIVE);
  assert.equal(p.working_tree_dirty, false);
  assert.equal(p.inputs[0].sha256, createHash("sha256").update(readFileSync(corpus.file)).digest("hex"));
});

test("髒的工作區讓 commit 失去權威,而不是被默默採用", () => {
  const root = mkdtempSync(join(tmpdir(), "pcs-prov-"));
  execFileSync("git", ["-C", root, "init", "-q"]);
  execFileSync("git", ["-C", root, "config", "user.email", "t@example.com"]);
  execFileSync("git", ["-C", root, "config", "user.name", "t"]);
  const f = join(root, "a.jsonl");
  writeFileSync(f, "{}\n");
  execFileSync("git", ["-C", root, "add", "a.jsonl"]);
  execFileSync("git", ["-C", root, "commit", "-q", "-m", "x"]);

  const clean = corpusProvenance(root, [f]);
  assert.equal(clean.commit_authority, COMMIT_AUTHORITY.AUTHORITATIVE);
  assert.equal(clean.working_tree_dirty, false);

  writeFileSync(f, "{}\n{}\n");
  const dirty = corpusProvenance(root, [f]);
  assert.equal(dirty.commit_authority, COMMIT_AUTHORITY.NOT_AUTHORITATIVE_DIRTY_TREE);
  assert.equal(dirty.working_tree_dirty, true);
  assert.equal(dirty.corpus_commit, clean.corpus_commit, "commit 一樣");
  assert.notEqual(dirty.inputs_hash, clean.inputs_hash, "但輸入雜湊不一樣 —— 這就是為什麼不能只靠 commit");
  assert.match(dirty.note, /inputs_hash/);
});

test("不是 git repo 時,說它不是,而不是留白", () => {
  const root = mkdtempSync(join(tmpdir(), "pcs-noprov-"));
  const f = join(root, "a.jsonl");
  writeFileSync(f, "{}\n");
  const p = corpusProvenance(root, [f]);
  assert.equal(p.commit_authority, COMMIT_AUTHORITY.UNAVAILABLE_NOT_A_REPOSITORY);
  assert.equal(p.corpus_commit, null);
  assert.match(p.inputs_hash, /^[0-9a-f]{64}$/, "就算沒有 commit,輸入雜湊仍然可算");
});

test("空的輸入清單是錯誤,因為那會記錄一個沒有來源的來源", () => {
  assert.throws(() => corpusProvenance(CORPUS, []), /需要實際讀到的輸入檔/);
  assert.throws(() => corpusProvenance(CORPUS, [join(CORPUS, "nope.jsonl")]), /不存在/);
});

test("來源紀錄可以被重算驗證,改一個位元組就抓得到", () => {
  const root = mkdtempSync(join(tmpdir(), "pcs-verify-"));
  const f = join(root, "a.jsonl");
  writeFileSync(f, "{\"x\":1}\n");
  const p = corpusProvenance(root, [f]);
  assert.equal(verifyProvenance(p).ok, true);

  writeFileSync(f, "{\"x\":2}\n");
  const after = verifyProvenance(p);
  assert.equal(after.ok, false);
  assert.equal(after.problems[0].problem, "CHANGED");
});

test("真實語料庫的來源紀錄現在就驗得過", () => {
  const p = corpusProvenance(CORPUS, INPUTS);
  const v = verifyProvenance(p);
  assert.equal(v.ok, true, JSON.stringify(v.problems));
  assert.equal(v.checked, 2);
  assert.equal(p.inputs.length, 2);
  for (const i of p.inputs) {
    assert.match(i.sha256, /^[0-9a-f]{64}$/);
    const bytes = readFileSync(join(CORPUS, i.path));
    assert.ok(bytes.length > 0, `empty external corpus input: ${i.path}`);
    assert.equal(i.bytes, bytes.length);
    assert.equal(i.sha256, createHash("sha256").update(bytes).digest("hex"));
    for (const line of bytes.toString("utf8").split(/\r?\n/).filter(line => line.trim())) assert.doesNotThrow(() => JSON.parse(line));
  }
  // A verified download without .git is a source snapshot, not an authoritative
  // local Git checkout. Never manufacture a commit to make this test pass.
  if (p.corpus_commit === null) {
    assert.equal(p.commit_authority, COMMIT_AUTHORITY.UNAVAILABLE_NOT_A_REPOSITORY);
    assert.equal(p.working_tree_dirty, null);
  } else {
    assert.equal(p.corpus_commit, execFileSync("git", ["-C", CORPUS, "rev-parse", "HEAD"], { encoding: "utf8" }).trim());
  }
});

test("產生器會把來源紀錄寫進 manifest", () => {
  const src = readFileSync("scripts/canonical-formula-loader.mjs", "utf8");
  assert.match(src, /corpus_commit: provenance\.corpus_commit/);
  assert.match(src, /corpus_inputs_hash: provenance\.inputs_hash/);
  assert.match(src, /commit_authority: provenance\.commit_authority/);
  // 不得改用執行腳本的工作區
  assert.ok(!/corpusProvenance\(\s*process\.cwd\(\)/.test(src));
});
