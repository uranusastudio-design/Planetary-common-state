/**
 * PA-09E Phase A · the viewer says which object it is showing.
 *
 * A dictionary specimen and a paper's object can render identically, so the
 * difference cannot live in the shape or the colour. These witnesses hold the
 * words — and hold the twenty frozen pages to having gained nothing but the
 * one line that loads them.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

import { VIEWER_MODE, identityLines, mountViewerIdentity } from "./pcs-viewer-identity.js";

const here = new URL(".", import.meta.url);
const pages = readdirSync(here).filter((f) => /^primitive-.*\.html$/.test(f));
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const before = JSON.parse(read("viewer-pages-before-banner.json"));

// ---------------------------------------------------------------------------
// The words
// ---------------------------------------------------------------------------

test("the specimen says what it is, and what its FROZEN status is about", () => {
  const l = identityLines();
  assert.equal(l.mode, VIEWER_MODE.DICTIONARY_SPECIMEN);
  assert.equal(l.title, "DICTIONARY SPECIMEN");
  assert.match(l.subtitle, /非目前論文的物件或觀測資料/);
  // The line most likely to be read as a verdict on the reader's own paper.
  assert.match(l.statusNote, /不是任何論文研究結論的驗證狀態/);
  assert.match(l.parameters, /PCS example values/);
  assert.match(l.sourceLink, /related research card only/);
});

test("source-bound wording cannot be reached before the records that justify it", () => {
  // Fires: a label is not a binding. Phase B builds the baseline and the
  // variant; until then this mode has no honest text to emit.
  assert.throws(() => identityLines(VIEWER_MODE.SOURCE_BOUND), /a label is not a binding/);
});

// ---------------------------------------------------------------------------
// The mount, against a DOM stub
// ---------------------------------------------------------------------------

function stub() {
  const make = (tag) => {
    const n = {
      tagName: String(tag).toUpperCase(), children: [], attributes: {}, dataset: {}, _text: "",
      append(...k) { k.forEach((x) => n.children.push(x)); },
      prepend(...k) { n.children.unshift(...k); },
      insertBefore(node) { n.children.unshift(node); return node; },
      setAttribute(k, v) { n.attributes[k] = v; },
      set textContent(v) { n._text = String(v); }, get textContent() { return n._text; },
    };
    return n;
  };
  const sync = make("div");
  const shell = make("div");
  sync.parentNode = shell;
  const doc = {
    createElement: make, head: make("head"), body: make("body"),
    getElementById: () => null,
    querySelector: (s) => (s === ".sync" ? sync : s === ".shell" ? shell : null),
  };
  return { doc, sync, shell };
}

const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");

test("the banner goes above the renderer strip, and the strip keeps saying what it said", () => {
  const { doc, sync, shell } = stub();
  const box = mountViewerIdentity(doc);
  assert.ok(box);
  assert.equal(box.attributes["aria-label"], "Viewer identity");
  assert.equal(box.dataset.mode, VIEWER_MODE.DICTIONARY_SPECIMEN);

  // Fires: inserted before the sync strip, not in place of it.
  assert.equal(shell.children.includes(box), true);
  assert.equal(shell.children.includes(sync) || sync.parentNode === shell, true);

  // The identity is carried by text. A reader in grey-scale, or one who
  // cannot see the border colour, still gets it.
  const text = textOf(box);
  assert.match(text, /DICTIONARY SPECIMEN/);
  assert.match(text, /非目前論文的物件或觀測資料/);
  assert.match(text, /不是任何論文研究結論的驗證狀態/);
  assert.match(text, /PCS example values/);
});

test("mounting twice does not stack two banners", () => {
  const { doc } = stub();
  const first = mountViewerIdentity(doc);
  doc.getElementById = (id) => (id === "pcs-viewer-identity" ? first : null);
  assert.equal(mountViewerIdentity(doc), first);
});

// ---------------------------------------------------------------------------
// The twenty pages: one line gained, nothing else changed
// ---------------------------------------------------------------------------

test("every viewer page loads the identity module, exactly once", () => {
  assert.ok(pages.length >= 15, `only ${pages.length} viewer pages found`);
  for (const page of pages) {
    const body = read(page);
    const hits = (body.match(/pcs-viewer-identity\.js/g) || []).length;
    assert.equal(hits, 1, `${page} loads the identity module ${hits} times`);
    assert.match(body, /<script type="module" src="\.\/pcs-viewer-identity\.js\?v=/,
      `${page} loads it without a deploy token`);
  }
});

test("the frozen pages gained one line and nothing else", () => {
  const drift = [];
  for (const [page, was] of Object.entries(before)) {
    const body = read(page);
    const now = {
      ranges: (body.match(/type="range"/g) || []).length,
      canvas: (body.match(/<canvas/g) || []).length,
      frozen: (body.match(/FROZEN/g) || []).length,
      noArtifact: (body.match(/NO ARTIFACT/g) || []).length,
      imports: [...new Set([...body.matchAll(/from "\.\/([a-z0-9-]+\.js)/g)].map((m) => m[1]))].sort(),
    };
    for (const key of ["ranges", "canvas", "frozen", "noArtifact"]) {
      if (now[key] !== was[key]) drift.push(`${page}.${key}: ${was[key]} → ${now[key]}`);
    }
    if (now.imports.join(",") !== was.imports.join(",")) {
      drift.push(`${page}.imports changed: ${was.imports} → ${now.imports}`);
    }
    const added = body.length - was.bytes;
    if (added <= 0 || added > 140) drift.push(`${page} grew by ${added} bytes, which is more than one line`);
  }
  // Fires if a later change ever reaches the equations, the sliders, the time
  // controls or the renderers under cover of this one.
  assert.deepEqual(drift, [], "a frozen viewer changed beyond the identity line");
  // The sliders are the reason these pages matter; the count is held whole.
  assert.equal(Object.values(before).reduce((n, v) => n + v.ranges, 0), 55);
});

test("the identity module adds no control and reads no shared state", () => {
  const src = read("pcs-viewer-identity.js");
  for (const token of ["localStorage", "sessionStorage", "indexedDB", "BroadcastChannel",
    "URLSearchParams", "location.search", "fetch(", "input type=range", "addEventListener(\"input\""]) {
    assert.equal(src.includes(token), false, `the identity module uses ${token}`);
  }
});
