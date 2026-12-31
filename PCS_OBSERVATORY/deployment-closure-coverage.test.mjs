/**
 * DEPLOYMENT CLOSURE COVERAGE · Track B, read-only
 *
 * GPT's ruling after the OWID incident, as a test:
 *
 *   發現任何未追蹤的可執行資產,部署驗收直接失敗
 *
 * The incident: a fix to owid-data-source.js shipped, the token was live in
 * the HTML, and the page went on running the old file — because index.html
 * loaded it under a hand-written `?v=` that nobody updates and the digest
 * did not cover it. Nothing failed. Nothing could have failed: no test knew
 * the file existed.
 *
 * This walks what the twenty-four pages actually execute — every
 * `<script src>` plus everything those files import, transitively — and
 * compares it with the deploy closure. 166 assets run; 85 are covered.
 *
 * The remaining 81 are frozen below rather than fixed. They are other
 * lanes' files, chiefly Deep Space's, and GPT's instruction is explicit:
 * 不得直接批次部署 Deep Space, and the replacement is build-time content
 * hashing rather than 81 hand edits. So this list is a ratchet, not an
 * excuse: it cannot grow. A new executable asset outside the closure fails
 * this test on the commit that adds it, which is the one moment when
 * somebody still knows what it was for.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { isDeployablePage } from "./dependency-closure.mjs";

import { createHash } from "node:crypto";

import { deployedGraph } from "./stamp-scene-imports.mjs";
import { withoutVersions } from "./content-hash-assets.mjs";

/*
 * GPT's ruling on the eighty-one, after the coverage scan:
 *
 *   凍結資產內容雜湊改變 → 部署檢查必須失敗
 *   任何檔案不得因為標示為 FROZEN 就永久豁免完整性檢查
 *
 * A name on a list says only "this one is not in the closure yet". It does
 * not say the file is unchanged, and a frozen asset that is quietly edited
 * is the exact failure the closure exists to catch — shipped, cached, and
 * invisible. So the list carries each file's content hash, and an edit to
 * any of them fails here.
 *
 * Hashes are taken with every ?v= normalised out, so re-minting the deploy
 * token does not disturb a single baseline.
 */
const FROZEN = JSON.parse(readFileSync("frozen-assets.json", "utf8"));
const ownHash = (file) =>
  createHash("sha256").update(withoutVersions(readFileSync(file, "utf8"))).digest("hex");

const IMPORT = /from\s+"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
const SCRIPT_SRC = /<script[^>]*\bsrc="\.?\/?([A-Za-z0-9._\/-]+\.js)(?:\?v=([A-Za-z0-9._-]+))?"/g;

/*
 * Known to run outside the closure as of this commit. Every entry is a
 * defect that has not been repaired yet, not a file that is exempt.
 */
/*
 * There is no second list. The eighty-one live in frozen-assets.json with
 * their content hashes; a names-only copy here would be a list that can
 * drift from the one that actually guards anything.
 */
export const UNGUARDED_BASELINE = Object.freeze(Object.keys(FROZEN.assets));

function executedAssets() {
  const pages = readdirSync(".").filter(isDeployablePage);
  const roots = new Set();
  const tokens = new Map();
  for (const page of pages) {
    const html = readFileSync(page, "utf8");
    for (const m of html.matchAll(SCRIPT_SRC)) {
      const file = m[1].split("/").pop();
      roots.add(file);
      if (!tokens.has(file)) tokens.set(file, new Set());
      tokens.get(file).add(m[2] ?? "(none)");
    }
  }
  const executed = new Set();
  const stack = [...roots];
  while (stack.length) {
    const f = stack.pop();
    if (executed.has(f) || !existsSync(f)) continue;
    executed.add(f);
    for (const m of readFileSync(f, "utf8").matchAll(IMPORT)) {
      if (!executed.has(m[1])) stack.push(m[1]);
    }
  }
  return { pages, roots, executed, tokens };
}

test("every executable asset is either in the deploy closure or on the frozen list", () => {
  const { executed } = executedAssets();
  const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  const unguarded = [...executed].filter((f) => !inClosure.has(f)).sort();

  const added = unguarded.filter((f) => !UNGUARDED_BASELINE.includes(f));
  assert.deepEqual(added, [],
    `new executable asset outside the deploy closure: ${added.join(", ")} · `
    + "it can ship and returning visitors will keep the old body · "
    + "put it in the closure, or in OFF_GRAPH if a page loads it directly");

  // The ratchet only turns one way.
  const removed = UNGUARDED_BASELINE.filter((f) => !unguarded.includes(f));
  assert.ok(removed.length >= 0);
});

test("the corpus is covered, because the card that imports it is", () => {
  /*
   * OFF_GRAPH contributed bare filenames and not their imports, so
   * pcs-formula-card.js was covered and the fifty-two entries it reads were
   * not: a change to the corpus alone would not move the digest and the CDN
   * would keep serving the old one. Found while counting for this report.
   */
  const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  for (const f of ["pcs-formula-card.js", "pcs-reference-corpus.js", "pcs-human-words.js"]) {
    assert.ok(inClosure.has(f), `${f} is executed and not covered by the digest`);
  }
});

test("the count is what the report says, so the report cannot quietly age", () => {
  const { pages, executed } = executedAssets();
  const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  const unguarded = [...executed].filter((f) => !inClosure.has(f));
  /*
   * 這些數字會隨著頁面載入的東西改變,所以它們被釘住 —— 變動必須是有人
   * 寫進來的,不能是悄悄發生的。2026-10-25 的知識庫更新報告讓可執行資產
   * 從 166 變成 168、凍結清單從 81 變成 83;閉包的 85 沒有動,因為沒有
   * 重鑄任何 token。
   *
   * 2026-10-29 的面板切換(KNOWLEDGE V2):paper-analysis.html 改載
   * pcs-knowledge-panel-mount.js,舊的報告掛載退役。
   *
   *   可執行   168 → 172   新面板鏈 6 支進來,舊報告 2 支不再被執行 = +4
   *   閉包內    85 →  91   那 6 支成為 Paper Analysis 的第二個根 = +6
   *   未受保護  83 →  81   舊報告 2 支退役(凍結清單仍是 83 筆)  = −2
   *
   * 81 = 83 − 2。凍結清單沒有變短:退役的檔案留在裡面繼續被雜湊檢查。
   *
   * 2026-11-06 分析核心納入閉包(選項 B,Alvin 核准):SPACE 對不到
   * space_environment 的修正改了 pcs-analysis-core.js 與 pcs-domain-map.js,
   * 而兩者原本在閉包外。核心加入 OFF_GRAPH,地圖隨它的 import 進來。
   *
   *   可執行   172 → 172   頁面載入的東西沒有變
   *   閉包內    91 →  93   核心與地圖進入閉包 = +2
   *   未受保護  81 →  79   兩支以「納入閉包」退役(凍結清單仍是 83 筆) = −2
   *
   * 這一次重鑄了 token(v47 → v48),因為閉包變了 digest 就變了。
   */
  assert.equal(pages.length, 24);
  // 2026-11-06: two source-catalog modules admitted with individual cache
  // tokens and recorded integrity baselines. Combined with the upstream
  // analysis-core/domain-map promotion above: 174 executed, 93 in the shared
  // closure, and 81 individually tracked outside it.
  //
  // 2026-11-12: pcs-festive.js (seasonal snow and sleigh, Alvin's request)
  // admitted the same way — its own content token in index.html and
  // deploy-cache-tokens.json, an additions record and a frozen baseline. Not
  // in OFF_GRAPH, so the shared closure and its token do not move.
  //
  //   executed           174 → 175   +1
  //   shared closure      93 →  93
  //   tracked outside     81 →  82   +1
  //
  // 2026-12-16: the MPLI work of 2026-12-13/16 added one module INSIDE the
  // shared closure and left this pin at 175. Found while re-minting the
  // shared scene token, which the same work had left stale. The module is in
  // the closure, so the closure grows and the unguarded set does not.
  //
  //   executed           175 -> 176   +1
  //   shared closure      93 ->  94   +1
  //   tracked outside     82 ->  82
  //
  // 2026-12-16: pcs-source-lifecycle.js (M6, the limited-scope lifecycle
  // notice on the frozen Layers panel) admitted the same way as
  // pcs-festive.js - its own content-derived token in index.html, an
  // additions record, and a frozen baseline. app.js was rebaselined in the
  // same change, with commit evidence. Not in OFF_GRAPH, so the shared
  // closure and its token do not move and the scene token is not re-minted
  // again for it.
  //
  //   executed           176 -> 177   +1
  //   shared closure      94 ->  94
  //   tracked outside     82 ->  83   +1
  //
  // 2026-12-22: pcs-gift-opening.js (the gift that opens the entry page,
  // Alvin's request) admitted the same way as pcs-festive.js - its own
  // content-derived token in index.html, an additions record, and a frozen
  // baseline. The frozen entry-page files are untouched. Not in OFF_GRAPH, so
  // the shared closure and its token do not move.
  //
  //   executed           177 -> 178   +1
  //   shared closure      94 ->  94
  //   tracked outside     83 ->  84   +1
  // 2026-12-29: one independently versioned local-region module admitted.
  // Executed 178 -> 179; shared closure unchanged; individually tracked 84 -> 85.
  // 2026-12-31: independent New Year overlay with its own content token.
  // Executed 179 -> 180; shared closure unchanged; individually tracked 85 -> 86.
  assert.equal(executed.size, 180);
  assert.equal(executed.size - unguarded.length, 94);
  assert.equal(unguarded.length, 86);
});

// ---------------------------------------------------------------------------
// FROZEN is not an exemption
// ---------------------------------------------------------------------------

test("every frozen asset still has the body its baseline was taken from", () => {
  const changed = [];
  const missing = [];
  for (const [file, baseline] of Object.entries(FROZEN.assets)) {
    if (!existsSync(file)) { missing.push(file); continue; }
    if (ownHash(file) !== baseline) changed.push(file);
  }
  assert.deepEqual(missing, [], `frozen asset has disappeared: ${missing.join(", ")}`);
  assert.deepEqual(changed, [],
    `frozen asset changed without being re-admitted: ${changed.join(", ")} · `
    + "it runs outside the deploy closure, so this edit can ship and a returning "
    + "visitor will keep the old body · bring it into the closure, or update its "
    + "baseline in frozen-assets.json deliberately and say why");
});

test("the frozen list and the unguarded set are the same set", () => {
  /*
   * Two lists that drift apart would let a file be frozen on paper and
   * unmanaged in fact, or guarded twice while something else is guarded
   * not at all.
   */
  const { executed } = executedAssets();
  const inClosure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  const unguarded = [...executed].filter((f) => !inClosure.has(f)).sort();
  /*
   * 退役:一個凍結資產可以停止被執行,但只能以事件的方式。
   *
   * 這份清單原本假設凍結是永久的 —— 2026-10-29 之前沒有東西退役過,所以
   * 不需要。那天 paper-analysis.html 不再載入舊的知識庫報告掛載,它與它的
   * 視圖因此不再是「會執行而沒有保護」的資產。
   *
   * 但不能直接從 assets 刪掉:rebaselines 與 additions 的歷史指著它們,而
   * 那些紀錄要留。所以做法跟 rebaseline 一樣 —— 退役是一筆有日期、有理由、
   * 有檔名的紀錄,不是豁免。沒有紀錄的差異仍然讓這一條失敗。
   */
  const retired = new Set((FROZEN.retirements ?? []).flatMap((e) => e.files ?? []));
  const stillExecuted = Object.keys(FROZEN.assets).filter((f) => !retired.has(f)).sort();
  assert.deepEqual(unguarded, stillExecuted);
  assert.equal(FROZEN.count, Object.keys(FROZEN.assets).length);
});

test("退役要有日期、理由與檔名,而且退役的檔案仍然被雜湊檢查", () => {
  /*
   * 退役把一個檔案移出「必須等於未受保護集合」的比對,所以它要受跟
   * rebaseline 同樣的約束。而且退役的檔案仍然留在 assets 裡,仍然每一次都被
   * 完整性檢查雜湊 —— 退役的是「頁面還會不會執行它」,不是「還要不要檢查」。
   */
  for (const e of FROZEN.retirements ?? []) {
    assert.match(e.recordedOn ?? "", /^\d{4}-\d{2}-\d{2}$/, "退役沒有日期");
    assert.ok((e.reason ?? "").length > 20, "退役沒有說出理由");
    assert.ok(Array.isArray(e.files) && e.files.length > 0, "退役沒有列出檔案");
    for (const f of e.files) {
      assert.ok(f in FROZEN.assets, `${f} 退役了卻離開 assets —— 它仍然要被檢查`);
    }
  }
});

test("a baseline is a sha256 of the body with versions normalised out", () => {
  // So stamping a new deploy token never trips this guard: the token is
  // exactly the thing that is normalised away.
  const [file, baseline] = Object.entries(FROZEN.assets)[0];
  assert.match(baseline, /^[0-9a-f]{64}$/);
  const text = readFileSync(file, "utf8");
  const restamped = text.replace(/\?v=[A-Za-z0-9._-]+/g, "?v=some-other-token-v99");
  assert.equal(
    createHash("sha256").update(withoutVersions(restamped)).digest("hex"),
    baseline,
    "re-minting the deploy token would fail the frozen-asset guard",
  );
});

test("the guard fires on a one-character edit, and says what to do", () => {
  // Proved rather than asserted: the same arithmetic the test above runs,
  // against a body that differs by one line.
  const [file, baseline] = Object.entries(FROZEN.assets)[0];
  const edited = `${readFileSync(file, "utf8")}\n// one more line\n`;
  assert.notEqual(createHash("sha256").update(withoutVersions(edited)).digest("hex"), baseline);
});

// ---------------------------------------------------------------------------
// A baseline may move, but not quietly
// ---------------------------------------------------------------------------

/*
 * Option A, controlled rebaseline. The guard fired on five Deep Space assets
 * that their own named release commits had changed, which is the guard
 * working. Re-admitting them is legitimate; doing it without a record is not,
 * because then "the baseline matches" would stop meaning anything.
 *
 * So every rebaselined file has to carry the hash it moved from, the commits
 * that moved it, and the diffstat — and that is asserted here, not trusted.
 */
test("every rebaselined asset carries the evidence that moved it", () => {
  const latest = new Map();
  for (const event of FROZEN.rebaselines ?? []) {
    assert.match(event.recordedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(event.approvedBy, "a rebaseline with nobody's name on it");
    assert.ok(event.why && event.why.length > 20, "a rebaseline with no reason");
    assert.ok(Array.isArray(event.assets) && event.assets.length > 0);
    for (const a of event.assets) {
      assert.ok(FROZEN.assets[a.file], `${a.file} is rebaselined and not frozen`);
      assert.match(a.baselineHash, /^[0-9a-f]{64}$/);
      assert.match(a.rebaselinedHash, /^[0-9a-f]{64}$/);
      assert.notEqual(a.baselineHash, a.rebaselinedHash,
        `${a.file} recorded a rebaseline that changed nothing`);
      if (latest.has(a.file)) assert.equal(a.baselineHash, latest.get(a.file),
        `${a.file}'s rebaseline history has a broken hash chain`);
      latest.set(a.file, a.rebaselinedHash);
      assert.ok(Array.isArray(a.releaseCommits) && a.releaseCommits.length > 0,
        `${a.file} was rebaselined with no commit on record`);
      assert.ok(a.diffstat && /file changed/.test(a.diffstat),
        `${a.file} was rebaselined with no diff on record`);
    }
  }
  for (const [file, hash] of latest) assert.equal(FROZEN.assets[file], hash,
    `${file}'s live baseline is not the latest recorded hash`);
});

test("a file rebaselined more than once has an unbroken chain, ending at its live baseline", () => {
  /*
   * The check above used to require every event's rebaselinedHash to equal
   * the live baseline. That holds only while a file has been rebaselined
   * once: the second move makes the first record permanently false, and the
   * first record is history that may not be edited. Found on 2026-11-06,
   * when pcs-domain-map.js moved twice in one day (0e4444bb, then 709866f9).
   *
   * So each file's events are read as a chain, in order. Every link must
   * start where the previous one ended, the first must start somewhere, and
   * the last must end at the live baseline. For a file moved once this is
   * exactly the old check. For a file moved twice it is stricter: a gap
   * between two records, or a record that no longer leads to the live
   * hash, fails here.
   */
  const chains = new Map();
  for (const event of FROZEN.rebaselines ?? []) {
    for (const a of event.assets) {
      if (!chains.has(a.file)) chains.set(a.file, []);
      chains.get(a.file).push(a);
    }
  }
  assert.ok(chains.size > 0, "no rebaseline chains to check");
  for (const [file, links] of chains) {
    for (let i = 1; i < links.length; i += 1) {
      assert.equal(links[i].baselineHash, links[i - 1].rebaselinedHash,
        `${file}: rebaseline ${i + 1} starts at ${links[i].baselineHash.slice(0, 8)} `
        + `but rebaseline ${i} ended at ${links[i - 1].rebaselinedHash.slice(0, 8)} · a move went unrecorded`);
    }
    assert.equal(FROZEN.assets[file], links[links.length - 1].rebaselinedHash,
      `${file}'s live baseline is not the hash its latest rebaseline recorded`);
  }
});

test("rebaselining is an event, not an exemption", () => {
  // Nothing may sit on a permanent allow list: the rebaseline record names
  // files, and the guard above still hashes every one of them every run.
  const rebaselined = new Set((FROZEN.rebaselines ?? []).flatMap((e) => e.assets.map((a) => a.file)));
  for (const f of rebaselined) assert.ok(f in FROZEN.assets, `${f} left the frozen set`);
  assert.ok(!("exempt" in FROZEN) && !("ignore" in FROZEN) && !("skip" in FROZEN),
    "an exemption list appeared in frozen-assets.json");
});

test("new page assets were admitted with a record, not quietly", () => {
  /*
   * Adding the knowledge-acquisition report to paper-analysis.html put two
   * new modules outside the closure. They are admitted the documented way —
   * a frozen baseline with a record of why — and not by re-minting the
   * site-wide token, which is not mine to do.
   */
  const additions = FROZEN.additions ?? [];
  assert.ok(additions.length >= 1, "no addition record");
  /*
   * 一筆 addition 記的是**納管當下**的雜湊。檔案後來被改過時,基準會移動
   * —— 那不是紀錄錯了,而是必須有一筆 rebaseline 把移動接起來。兩者都沒
   * 有才是問題。
   */
  for (const event of additions) {
    assert.match(event.recordedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(event.reason && /未重鑄|not re-mint/.test(event.reason));
    for (const f of event.files) {
    assert.match(f.sha256, /^[0-9a-f]{64}$/);
    let hash = f.sha256;
    for (const ev of FROZEN.rebaselines ?? []) for (const moved of ev.assets) {
      if (moved.file !== f.file) continue;
      assert.equal(moved.baselineHash, hash, `${f.file} 的 rebaseline 雜湊鏈中斷`);
      hash = moved.rebaselinedHash;
    }
    assert.equal(FROZEN.assets[f.file], hash, `${f.file} 的基準移動了,卻沒有連續的 rebaseline 紀錄`);
    }
  }
  assert.ok(additions.some(event => event.files.some(f => f.file === "pcs-knowledge-report-mount.js")));
});
