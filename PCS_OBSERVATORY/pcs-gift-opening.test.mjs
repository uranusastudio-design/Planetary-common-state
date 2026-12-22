import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const source = read("./pcs-gift-opening.js");
const html = read("./index.html");

// 00:00 on 25 December in Taiwan, wherever the visitor is.
const MIDNIGHT = Date.UTC(2026, 11, 24, 16);
// Three months later, 00:00 on 25 March in Taiwan.
const CLOSES = Date.UTC(2027, 2, 24, 16);

/** Date as the page sees it: `clock.now` can be moved by the test. */
function dateAt(clock) {
  return class extends Date { static now() { return clock.now; } };
}

/** The module on a page with neither the card nor the entry screen: it must load and do nothing. */
function load() {
  const asked = [];
  const window = {
    URL,
    document: {
      querySelector: (selector) => { asked.push(selector); return null; },
      createElement: () => { throw new Error("drew something without an entry page"); },
    },
  };
  vm.runInNewContext(source, { window, URL, Date: dateAt({ now: MIDNIGHT }) });
  return { api: window.PCSGiftOpening, asked };
}

test("the gift carries Alvin's sentence in the four languages of the site", () => {
  const { api } = load();
  assert.deepEqual(Object.keys(api.COPY).sort(), ["en", "ja", "ko", "zh-TW"]);
  assert.equal(api.COPY["zh-TW"].headline, "千禧年題目完攻");
  for (const copy of Object.values(api.COPY)) {
    assert.ok(copy.headline && copy.meaning && copy.close);
    assert.match(copy.meaning, /^PCS/, "the line under it says what PCS is");
  }
});

test("without the entry page nothing is drawn", () => {
  assert.deepEqual(load().asked, [".pcs-release-channel", "#pcs-intro"]);
});

test("it plays when the site is opened or reloaded, not on the way back to the entry page", () => {
  const { api } = load();
  const location = "https://planetarycommonstate.org/PCS_OBSERVATORY/";
  const play = (navigationType, referrer) => api.shouldPlay({ navigationType, referrer, location });
  assert.equal(play("navigate", ""), true);
  assert.equal(play("navigate", "https://www.youtube.com/"), true);
  // The site root redirects here by script, so it is the referrer of a first visit.
  assert.equal(play("navigate", "https://planetarycommonstate.org/"), true);
  assert.equal(play("reload", `${location}research-journal/`), true);
  assert.equal(play("navigate", `${location}tribute/clay-mathematics-institute/`), false);
  assert.equal(play("back_forward", ""), false);
});

const CHANNEL = "https://www.youtube.com/@URANUSASTUDIO0217";

/** The page at a given moment: what is drawn, what is waited for, where the card leads. */
function visit(now, { entered = false } = {}) {
  const seen = { drawn: 0, waits: [] };
  const clock = { now };
  const intro = { isConnected: true, classList: { contains: () => false } };
  const title = { textContent: "URANUS A STUDIO", style: {} };
  const line = { textContent: "youtube.com/@URANUSASTUDIO0217", style: {}, append: (...parts) => { line.textContent += parts.map((part) => part.textContent ?? part).join(""); } };
  const card = {
    href: CHANNEL, title, line, label: "",
    querySelector: () => ({ style: {} }),
    cloneNode: (deep) => { assert.equal(deep, true); return { href: card.href, title: title.textContent }; },
    replaceWith: (other) => { card.replacedBy = other; },
    querySelectorAll: () => [title, line],
    setAttribute: (name, value) => { assert.equal(name, "aria-label"); card.label = value; },
  };
  const page = { "#pcs-intro": entered ? null : intro, ".pcs-release-channel": card };
  const window = {
    URL,
    Element: { prototype: { animate() {} } },
    location: { href: "https://planetarycommonstate.org/PCS_OBSERVATORY/" },
    document: { querySelector: (selector) => page[selector], createElement: (tag) => ({ style: {}, textContent: tag === "br" ? "\n" : "" }), referrer: "", visibilityState: "visible" },
    // Two frames are asked for before the first drawing; the first is enough to know.
    requestAnimationFrame: () => { seen.drawn += 1; },
    setTimeout: (again, delay) => { seen.waits.push({ again, delay }); },
  };
  vm.runInNewContext(source, { window, URL, Date: dateAt(clock) });
  return { seen, clock, card };
}

test("until 00:00 on 25 December 2026 in Taiwan, anywhere in the world, there is no gift and the card is the channel", () => {
  assert.equal(load().api.OPENS, MIDNIGHT);
  for (const early of [MIDNIGHT - 2 * 86400000, MIDNIGHT - 1]) {
    const { seen, card } = visit(early);
    assert.equal(seen.drawn, 0);
    assert.equal(card.href, CHANNEL);
    assert.equal(card.title.textContent, "URANUS A STUDIO");
  }
  for (const open of [MIDNIGHT, MIDNIGHT + 20 * 3600000, MIDNIGHT + 60 * 86400000, CLOSES - 1]) {
    const { seen, card } = visit(open);
    assert.equal(seen.drawn, 1);
    assert.equal(card.replacedBy, undefined);
    assert.equal(card.href, "https://youtube.com/playlist?list=PLXxgm3DIGLN4&si=WqOpKvm61H4ZrZCU");
    assert.equal(card.title.textContent, "Merry X'mas and Happy New Year! 🎁");
    assert.equal(card.line.textContent, "12/25 給地球的禮物 · A Gift to Earth\n地球への贈り物 · 지구에게 보내는 선물");
    assert.match(card.label, /12\/25, a gift to Earth.*playlist on YouTube/);
  }
});

test("a page left open turns at midnight: gift and card on the entry page, only the card after entering", () => {
  const { seen, clock, card } = visit(MIDNIGHT - 90000);
  assert.equal(seen.waits[0].delay, 60000);
  clock.now += 60000;
  seen.waits[0].again();
  assert.equal(seen.waits[1].delay, 30000);
  assert.equal(seen.drawn, 0);
  assert.equal(card.href, CHANNEL);
  clock.now += 30000;
  seen.waits[1].again();
  assert.equal(seen.drawn, 1);
  assert.match(card.href, /playlist/);

  const inside = visit(MIDNIGHT - 1000, { entered: true });
  inside.clock.now += 1000;
  inside.seen.waits[0].again();
  assert.equal(inside.seen.drawn, 0);
  assert.match(inside.card.href, /playlist/);
});

test("after three months there is no gift and the card is the channel again", () => {
  assert.equal(load().api.CLOSES, CLOSES);
  for (const late of [CLOSES, CLOSES + 86400000, Date.UTC(2027, 11, 25)]) {
    const { seen, card } = visit(late);
    assert.equal(seen.drawn, 0);
    assert.equal(seen.waits.length, 0);
    assert.equal(card.href, CHANNEL);
    assert.equal(card.title.textContent, "URANUS A STUDIO");
  }
  // A page still open at that moment gets the original card back.
  const { seen, clock, card } = visit(CLOSES - 30000);
  assert.match(card.href, /playlist/);
  assert.equal(seen.waits[0].delay, 30000);
  clock.now += 30000;
  seen.waits[0].again();
  assert.deepEqual(card.replacedBy, { href: CHANNEL, title: "URANUS A STUDIO" });
  assert.equal(seen.drawn, 1);
  assert.equal(seen.waits.length, 1);
});

test("index.html itself carries the channel card, with the parts the switch writes to", () => {
  const card = html.slice(html.indexOf('class="pcs-release-video__facade pcs-release-channel"')).split("</a>")[0];
  assert.ok(card.includes(`href="${CHANNEL}"`));
  assert.ok(card.includes('class="pcs-release-video__play"'));
  assert.ok(card.includes('<span class="pcs-release-channel__label"><strong>URANUS A STUDIO</strong><span>youtube.com/@URANUSASTUDIO0217</span></span>'));
  assert.doesNotMatch(html, /PLXxgm3DIGLN4/);
  assert.ok(html.indexOf("pcs-release-channel") < html.indexOf("./pcs-gift-opening.js"), "the card is on the page before the switch runs");
});

test("the clock runs in order and leaves time to read", () => {
  const { TIME } = load().api;
  const order = [TIME.land, TIME.settled, TIME.open, TIME.text, TIME.read, TIME.leave, TIME.end];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(TIME.leave - TIME.read >= 5000);
});

test("it only reads the frozen entry page", () => {
  assert.doesNotMatch(source, /intro\.(classList\.(add|remove|toggle)|style|remove\(|append|innerHTML|textContent|setAttribute)/);
  assert.match(source, /prefers-reduced-motion/);
});

test("index.html loads it by its own content, after the entry page and before the globe", () => {
  const token = `gift-${createHash("sha256").update(readFileSync(new URL("./pcs-gift-opening.js", import.meta.url))).digest("hex").slice(0, 12)}`;
  const tag = `<script src="./pcs-gift-opening.js?v=${token}"></script>`;
  assert.ok(html.includes(tag), `index.html must carry ${tag}`);
  assert.ok(html.indexOf("./intro-screen.js") < html.indexOf(tag));
  assert.ok(html.indexOf(tag) < html.indexOf("/Build/Cesium/Cesium.js"));
});
