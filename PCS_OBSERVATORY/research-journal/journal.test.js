const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const entries = require("./journal-data.js");
const journal = require("./journal.js");
const home = read("index.html");
const homeStyles = read("style.css");
const page = read("research-journal/index.html");
const runtime = read("research-journal/journal.js");

const FIELDS = ["id", "date", "category", "title_zh", "title_en", "content_zh", "content_en", "quote_zh", "quote_en", "author"];

test("every entry carries the full record structure in both languages", () => {
  assert.ok(entries.length >= 1);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  for (const entry of entries) {
    assert.deepEqual(Object.keys(entry).sort(), [...FIELDS].sort());
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.content_zh.length > 0 && entry.content_zh.length === entry.content_en.length);
    assert.equal(entry.quote_zh.length, entry.quote_en.length);
    assert.ok(Object.isFrozen(entry));
  }
});

test("the 2026-12-08 record is kept as the author wrote it", () => {
  const entry = entries.find((item) => item.id === "2026-12-08-study-pause");
  assert.ok(entry, "earlier entries are never removed");
  assert.equal(entry.date, "2026-12-08");
  assert.equal(entry.author, "LIN, CHUN HUNG");
  assert.equal(entry.content_zh[0], "礙於現實經濟條件，目前已無法兼顧工作與學業，因此決定暫停補校學業，將現階段的時間投入工作，以及自己始終熱愛的科學研究。");
  assert.equal(entry.content_zh[1], "預計於 2027 年參加高中同等學力鑑定考試，取得資格證明後，再次挑戰大學入學。");
  assert.equal(entry.content_zh[2], "求學的道路暫時改變，但對知識的追求與科學研究並未停止。PCS 也將持續在現有資源與能力範圍內發展。");
  assert.deepEqual([...entry.quote_zh], ["教育可以暫緩，學習不必停止。", "研究不因身分而開始，也不因身分而結束。"]);
  assert.match(entry.content_en[0], /^Due to financial constraints, I can no longer balance employment and formal education\./);
  assert.match(entry.content_en[1], /senior high school equivalency examination/);
  assert.match(entry.content_en[2], /within the limits of my available resources and capabilities\.$/);
  assert.deepEqual([...entry.quote_en], ["Formal education may be postponed, but learning need not stop.", "Research neither begins nor ends with academic status."]);
});

test("entries read newest first and dates follow the page language", () => {
  const sorted = journal.sortedEntries([{ date: "2026-12-08" }, { date: "2027-03-01" }, { date: "2026-12-31" }]);
  assert.deepEqual(sorted.map((entry) => entry.date), ["2027-03-01", "2026-12-31", "2026-12-08"]);
  assert.equal(journal.formatDate("2026-12-08", "zh-TW"), "2026.12.08");
  assert.equal(journal.formatDate("2026-12-08", "en"), "December 8, 2026");
  assert.equal(journal.variant("ja"), "en");
  assert.equal(journal.variant("ko"), "en");
});

test("homepage places the journal directly under the human-machine principle", () => {
  const principle = home.indexOf('class="human-machine-principle"');
  const journalBlock = home.indexOf('class="research-journal"', principle);
  const papers = home.indexOf('<div class="pcs-release-banner__papers">', journalBlock);
  assert.ok(principle >= 0 && journalBlock > principle && papers > journalBlock);
  assert.equal((home.match(/class="research-journal"/g) || []).length, 1);
  assert.match(home, /<aside class="research-journal" data-research-journal hidden/);
  assert.match(home, /href="\.\/research-journal\/" data-research-journal-archive-link hidden/);
  assert.match(home, /research-journal\/journal-data\.js\?v=/);
  assert.match(home, /research-journal\/journal\.js\?v=/);
});

test("homepage keeps the papers list and the NTNU admission record", () => {
  assert.equal((home.match(/class="pcs-publication"/g) || []).length, 5);
  assert.match(home, /Result: Second-stage selection not passed\./);
  assert.match(home, /ntnu-physics-special-selection-2026\.pdf/);
});

test("the block uses the existing tokens and carries no status colours or effects", () => {
  const start = homeStyles.indexOf(".research-journal {");
  const end = homeStyles.indexOf("/*\n * Deposited papers.");
  assert.ok(start >= 0 && end > start);
  const block = homeStyles.slice(start, end);
  assert.match(block, /border-left: 2px solid var\(--cyan\)/);
  assert.match(block, /color: var\(--muted\)/);
  assert.doesNotMatch(block, /--red|--amber|--green|animation|transition|#[0-9a-f]{3,6}/i);
  assert.doesNotMatch(runtime + page, /Cesium|WebGL|canvas|iframe|video|fetch\(|XMLHttpRequest/i);
});

test("archive appears only once there is more than one entry, and lists them all", () => {
  assert.match(runtime, /archive\.hidden = entries\.length < 2/);
  assert.match(page, /data-research-journal-archive/);
  assert.match(page, /日本語（English fallback）/);
  assert.match(page, /한국어（English fallback）/);
});
