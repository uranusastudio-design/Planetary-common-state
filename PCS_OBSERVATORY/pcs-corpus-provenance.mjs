/**
 * pcs-corpus-provenance.mjs — PHASE 12.3B · bundle 的來源紀錄
 *
 * 現況:`data/canonical-formulas/manifest.json` 記了 `corpus_root`(只有資料夾
 * 名字)與 `generated_at`,所以「這份 bundle 是哪一版語料庫產生的」答不出來。
 *
 * 一個 commit id 本身不夠,而且可能說謊:
 *
 *   - 它必須取自**語料庫那個 repo**,不是執行腳本的工作區。拿 Observatory 的
 *     HEAD 去填,會得到一個看起來精確、卻跟輸入毫無關係的字串;
 *   - 如果語料庫的工作區是髒的,HEAD 並不描述實際被讀到的檔案。那時候
 *     commit 只能當線索,不能當來源,所以這裡會把它標成不具權威。
 *
 * 因此來源紀錄有三層,缺一不可:commit(可能為 null)、工作區是否乾淨、
 * 以及**實際讀到的每一個輸入檔的 sha256** 與它們的合併雜湊。最後一層是唯一
 * 一個不靠信任的 —— 它可以被重算。
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { resolve, relative } from "node:path";

export const COMMIT_AUTHORITY = Object.freeze({
  AUTHORITATIVE: "AUTHORITATIVE",
  NOT_AUTHORITATIVE_DIRTY_TREE: "NOT_AUTHORITATIVE_DIRTY_TREE",
  UNAVAILABLE_NOT_A_REPOSITORY: "UNAVAILABLE_NOT_A_REPOSITORY",
});

const git = (root, args) => {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/**
 * 讀出一份可驗證的來源紀錄。
 *
 * `inputs` 必須是實際被讀取的檔案清單,由呼叫端傳入 —— 這個模組不猜測
 * 哪些檔案算輸入,因為猜錯就等於記錄了一個沒人讀過的來源。
 */
export function corpusProvenance(corpusRoot, inputs) {
  const root = resolve(corpusRoot);
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new TypeError("來源紀錄需要實際讀到的輸入檔清單;空清單會記錄一個沒有來源的來源");
  }

  const isRepo = git(root, ["rev-parse", "--is-inside-work-tree"]) === "true";
  const commit = isRepo ? git(root, ["rev-parse", "HEAD"]) : null;
  const status = isRepo ? git(root, ["status", "--porcelain"]) : null;
  const dirty = isRepo ? Boolean(status && status.length > 0) : null;

  const authority = !isRepo
    ? COMMIT_AUTHORITY.UNAVAILABLE_NOT_A_REPOSITORY
    : dirty ? COMMIT_AUTHORITY.NOT_AUTHORITATIVE_DIRTY_TREE
      : COMMIT_AUTHORITY.AUTHORITATIVE;

  const files = inputs.map((p) => {
    const abs = resolve(p);
    if (!existsSync(abs)) throw new Error(`來源檔不存在,不能記錄為輸入:${p}`);
    const body = readFileSync(abs);
    return Object.freeze({
      path: relative(root, abs) || abs,
      bytes: statSync(abs).size,
      sha256: sha256(body),
    });
  }).sort((a, b) => (a.path < b.path ? -1 : 1));

  return Object.freeze({
    kind: "CORPUS_PROVENANCE",
    schema: "pcs-corpus-provenance/1",
    corpus_root: root,
    corpus_commit: commit,
    commit_authority: authority,
    working_tree_dirty: dirty,
    // 唯一不靠信任的一層:可以重算。
    inputs: Object.freeze(files),
    inputs_hash: sha256(files.map((f) => `${f.path}\n${f.sha256}`).join("\n")),
    recorded_at: new Date().toISOString(),
    note: authority === COMMIT_AUTHORITY.AUTHORITATIVE
      ? "commit 與輸入雜湊一致可用"
      : "commit 不具權威,請以 inputs_hash 為準",
  });
}

/** 重算一次,看 manifest 說的來源是不是現在這些檔案。 */
export function verifyProvenance(provenance, { root = provenance.corpus_root } = {}) {
  const problems = [];
  for (const f of provenance.inputs) {
    const abs = resolve(root, f.path);
    if (!existsSync(abs)) { problems.push({ path: f.path, problem: "MISSING" }); continue; }
    const now = sha256(readFileSync(abs));
    if (now !== f.sha256) problems.push({ path: f.path, problem: "CHANGED", was: f.sha256, now });
  }
  const recomputed = sha256(provenance.inputs.map((f) => `${f.path}\n${f.sha256}`).join("\n"));
  if (recomputed !== provenance.inputs_hash) {
    problems.push({ path: "(manifest)", problem: "INPUTS_HASH_MISMATCH" });
  }
  return Object.freeze({
    kind: "CORPUS_PROVENANCE_VERIFICATION",
    ok: problems.length === 0,
    problems: Object.freeze(problems),
    checked: provenance.inputs.length,
  });
}
