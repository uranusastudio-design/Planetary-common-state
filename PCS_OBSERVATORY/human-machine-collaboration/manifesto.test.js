const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const page = read("human-machine-collaboration/index.html");
const runtime = read("human-machine-collaboration/manifesto.js");
const styles = read("human-machine-collaboration/manifesto.css");
const home = read("index.html");
const homeStyles = read("style.css");

test("dedicated route is a real semantic document with no heavy renderer", () => {
  assert.match(page, /<h1 data-copy="title">PCS 人機合作宣言<\/h1>/);
  assert.match(page, /<article class="manifesto-body"/);
  assert.match(page, /<ol class="responsibility-chain">/);
  assert.doesNotMatch(page + runtime, /Cesium|WebGL|canvas|iframe|video|three\.js/i);
});

test("approved Chinese manifesto and reviewed English equivalent remain complete", () => {
  for (const phrase of [
    "人工智慧不是憑空誕生的知識來源",
    "不是 Human vs. AI",
    "PCS 不要求人類相信人工智慧",
    "不知道的，保持不知道",
    "可追溯的知識",
    "Artificial intelligence is not a source of knowledge that arose from nothing",
    "not Human vs. AI",
    "PCS does not ask humans to trust artificial intelligence",
    "What is unknown remains unknown",
    "traceable knowledge"
  ]) assert.match(runtime, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(page, /人工智慧不是憑空誕生的知識來源/);
  assert.match(page, /PCS 不要求人類相信人工智慧/);
  assert.match(page, /可追溯的知識/);
});

test("responsibility chain and epistemic distinctions preserve approved semantics", () => {
  for (const term of ["來源", "轉換", "AI 輔助分析", "自動驗證", "人類審查", "發布"]) assert.match(runtime, new RegExp(term));
  assert.match(runtime, /automated validation guarantees scientific truth/);
  assert.match(runtime, /What is reconstructed/);
  assert.match(runtime, /Where humans decide/);
});

test("homepage reuses the existing release hero left column and preserves the YouTube playlist card", () => {
  const infoStart = home.indexOf('<div class="pcs-release-banner__info">');
  const actions = home.indexOf('class="pcs-release-banner__actions"', infoStart);
  const principle = home.indexOf('class="human-machine-principle"', actions);
  const infoEnd = home.indexOf('<div class="pcs-release-video"', principle);
  assert.ok(infoStart >= 0 && actions > infoStart && principle > actions && infoEnd > principle);
  assert.match(home, /class="pcs-release-video__facade pcs-release-channel" href="https:\/\/youtube\.com\/playlist\?list=PLXxgm3DIGLN4&amp;si=WqOpKvm61H4ZrZCU"/);
  assert.match(home, /<strong>Merry X'mas and Happy New Year! 🎁<\/strong>/);
  assert.match(home, /class="pcs-publications__site" href="https:\/\/alvin-lin-pcs\.uranusastudio\.chatgpt\.site\/" target="_blank" rel="noopener"/);
  assert.equal((home.match(/class="human-machine-principle"/g) || []).length, 1);
});

test("homepage and navigation link to the direct manifesto route", () => {
  assert.equal((home.match(/href="\.\/human-machine-collaboration\/"/g) || []).length, 2);
  assert.match(home, /class="principle-nav-link"/);
  assert.match(home, /data-i18n="human_machine_principle_cta"/);
});

test("language policy provides reviewed zh-TW and English with explicit existing fallback", () => {
  assert.match(runtime, /language === "zh-TW" \? zh : en/);
  assert.match(page, /日本語（English fallback）/);
  assert.match(page, /한국어（English fallback）/);
  for (const dictionary of ["i18n/en.json", "i18n/zh-TW.json"]) {
    const content = JSON.parse(read(dictionary));
    for (const key of ["human_machine_navigation", "human_machine_principle_statement", "human_machine_principle_cta"]) assert.ok(content[key]);
  }
});

test("responsive and accessibility contracts are explicit", () => {
  assert.match(page, /<main>/);
  assert.match(page, /aria-labelledby="responsibility-title"/);
  assert.match(styles, /font-size:\s*16px/);
  assert.match(styles, /max-width:\s*68ch/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /@media \(max-width: 720px\)/);
  assert.match(homeStyles, /\.human-machine-principle/);
});
