/**
 * PA-09E Phase A · the card's line to the dictionary's own inspector.
 *
 * PV-01 and PV-02 of the integration contract. The link is one href; what it
 * must not become is a claim.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  SPECIMEN_LINK_SPEC, ENTRY_OF, NO_SPECIMEN_YET,
  entryFor, specimenLink, specimenCoverage,
} from "./pcs-specimen-link.js";
import { PRIMITIVES_3D, REPRESENTATION_LAYER_4D } from "./pcs-primitive-registry.js";
import { bindSourcePrimitives } from "./pcs-primitive-source-binding.js";

// ---------------------------------------------------------------------------
// PV-01 · the right viewer, including the four where the names disagree
// ---------------------------------------------------------------------------

test("PV-01 · every mapping resolves to a registry entry that exists and has a page", () => {
  for (const [primitive, id] of Object.entries(ENTRY_OF)) {
    const e = entryFor(primitive);
    assert.ok(e, `${primitive} maps to ${id}, which the registry does not carry`);
    assert.equal(e.id, id);
    assert.ok(e.preview, `${id} names no preview page`);
    // And the page is really in the repository, not only in the registry.
    assert.doesNotThrow(() => readFileSync(new URL(e.preview, import.meta.url)),
      `${e.preview} is named by the registry and is not on disk`);
  }
});

test("PV-01 negative · a guess at the page name opens the wrong viewer, or none", () => {
  // Three primitives whose page name cannot be derived from their own name.
  // Fires: the naive page-name guess is wrong for each.
  const differentPage = {
    SOLID: "primitive-volume.html",
    REGION: "primitive-boundary-region.html",
    POINT_STATE_4D: "primitive-4d-point-state.html",
  };
  for (const [primitive, page] of Object.entries(differentPage)) {
    const link = specimenLink({ primitive });
    assert.equal(link.available, true, `${primitive} lost its specimen`);
    assert.equal(link.href, page, `${primitive} opened ${link.href}`);
    const guess = `primitive-${primitive.toLowerCase().replace(/_/g, "-")}.html`;
    assert.notEqual(link.href, guess, `${primitive} happened to match the guess`);
  }

  // STREAMLINE is the quieter one: its page name is guessable and its registry
  // id is not. A lookup keyed on the entry id — which is how the preview is
  // found — fails on it while every page-name test passes.
  const streamline = specimenLink({ primitive: "STREAMLINE" });
  assert.equal(streamline.entryId, "3D.PRIMITIVE.STREAMLINE_TUBE");
  assert.notEqual(streamline.entryId, "3D.PRIMITIVE.STREAMLINE");
  assert.equal(streamline.href, "primitive-streamline.html");
  assert.equal(entryFor("STREAMLINE").preview, streamline.href);

  // And a primitive this dictionary does not carry is named as such rather
  // than silently producing a plausible href.
  const invented = specimenLink({ primitive: "HYPERTORUS" });
  assert.equal(invented.available, false);
  assert.equal(invented.reason, "NOT_IN_REGISTRY");
  assert.equal(invented.href, null);
});

test("an entry the dictionary defines without an inspector says so, and does not blame the paper", () => {
  for (const primitive of NO_SPECIMEN_YET) {
    const link = specimenLink({ primitive });
    assert.equal(link.available, false);
    assert.equal(link.reason, "NO_SPECIMEN_PAGE");
    // PCS's own gap. Not DICTIONARY_LIMIT — the dictionary carries the entry,
    // it is the inspector that has not been built.
    assert.equal(link.aboutTheSource, false);
    assert.match(link.line, /PCS has not built an inspector for it yet/);
  }
  // Does not fire: an entry that has one.
  assert.equal(specimenLink({ primitive: "TRAJECTORY" }).available, true);
});

// ---------------------------------------------------------------------------
// PV-02 · the specimen is the dictionary's object, never the paper's
// ---------------------------------------------------------------------------

test("PV-02 · the link carries no source value, and says whose numbers these are", () => {
  const link = specimenLink({
    primitive: "TRAJECTORY",
    // A figure with real source parameters. None of this may reach the href.
    object: { points: [[0, 0, 0], [1, 2, 3]], timeScale: "s" },
    detail: "a trajectory with 40 samples over t = 0 … 4",
  });

  assert.equal(link.available, true);
  assert.equal(link.href, "primitive-trajectory.html");
  // Fires: no query string, no fragment, no values of any kind.
  assert.equal(link.carriesSourceParameters, false);
  assert.equal(link.href.includes("?"), false, "the link carries a query string");
  assert.equal(link.href.includes("#"), false);
  assert.doesNotMatch(link.href, /40|samples|\d\s*\.\.\./);

  assert.equal(link.mode, "DICTIONARY_SPECIMEN");
  assert.equal(link.label, "Open dictionary specimen");
  assert.match(link.note, /標本數值不取自這篇論文/);

  // The five things the link does not establish, carried rather than inferred.
  assert.equal(link.paperSuppliedParameters, false);
  assert.equal(link.shapeCameFromPaper, false);
  assert.equal(link.mathematicallyEqualToSource, false);
  assert.equal(link.paperVerified, false);
  assert.equal(link.motionFromObservation, false);
});

// ---------------------------------------------------------------------------
// Closure · nothing a paper bound is left without an answer
// ---------------------------------------------------------------------------

test("every kind the test paper binds either reaches a viewer or says why not", () => {
  const binding = bindSourcePrimitives(readFileSync(new URL("./primitive-binding-test-paper-v3.md", import.meta.url), "utf8"));
  const cov = specimenCoverage(binding.figures);

  // Fires if the mapping and the dictionary ever drift apart: a kind nobody
  // can explain is the one failure this guards.
  assert.deepEqual([...cov.unmapped], [], "the mapping and the dictionary have drifted apart");
  assert.equal(cov.closureMet, true);
  assert.ok(cov.reachable.length >= 15, `only ${cov.reachable.length} kinds reach a specimen`);
  // The nD entries are explained, not dropped.
  assert.ok(cov.withoutSpecimen.length > 0);
  assert.ok(cov.withoutSpecimen.every((r) => r.reason === "NO_SPECIMEN_PAGE"));
  assert.match(cov.line, /a specimen is the dictionary's object, never the paper's/);
});

test("the registry's own preview list and this mapping cover each other", () => {
  const all = [...PRIMITIVES_3D, ...REPRESENTATION_LAYER_4D].filter((e) => e.preview);
  const mapped = new Set(Object.values(ENTRY_OF));
  const unreachable = all.filter((e) => !mapped.has(e.id)).map((e) => e.id);
  // Fires: a viewer exists and no card can ever open it — which is the state
  // this whole phase exists to end.
  assert.deepEqual(unreachable, [], "these viewers are deployed and no card reaches them");
  assert.equal(SPECIMEN_LINK_SPEC.spec_status, "PROPOSED");
  assert.equal(SPECIMEN_LINK_SPEC.frozen_on, null);
});

// ---------------------------------------------------------------------------
// Source isolation · a URL with no parameters is not by itself isolation
//
// GPT's point, and it is the one the href test cannot make: a viewer could
// carry nothing in its address and still reach into the workspace through
// localStorage, a BroadcastChannel or a shared module. Then every link test
// passes and the specimen quietly becomes the paper's object.
// ---------------------------------------------------------------------------

import { readdirSync } from "node:fs";

const SHARED_STATE = [
  "localStorage", "sessionStorage", "indexedDB", "BroadcastChannel",
  "postMessage", "pcs-research-workspace", "SharedWorker", "document.cookie",
];

// Modules that would give a viewer a path to this paper's analysis.
const PAPER_SIDE = [
  "pcs-primitive-source-binding.js", "pcs-primitive-scene.js",
  "pcs-papers-models-registry.js", "pcs-generic-model-space.js",
  "pcs-figure-verdict.js", "research-workspace",
];

const here = new URL(".", import.meta.url);
const viewerPages = readdirSync(here).filter((f) => /^primitive-.*\.html$/.test(f));

test("no viewer page can reach this paper's data, by address or by any other route", () => {
  assert.ok(viewerPages.length >= 15, `only ${viewerPages.length} viewer pages found`);

  const leaks = [];
  for (const page of viewerPages) {
    const body = readFileSync(new URL(page, import.meta.url), "utf8");
    for (const token of SHARED_STATE) {
      if (body.includes(token)) leaks.push(`${page} reads ${token}`);
    }
    for (const mod of PAPER_SIDE) {
      if (body.includes(mod)) leaks.push(`${page} imports ${mod}`);
    }
    // And it must not read its own address for values either, which would be
    // the same Phase B behaviour arriving by a different door.
    for (const token of ["location.search", "URLSearchParams", "location.hash"]) {
      if (body.includes(token)) leaks.push(`${page} reads ${token}`);
    }
  }
  assert.deepEqual(leaks, [], "a dictionary specimen has a path to the paper's data");
});

test("the specimen link is the only thing the card hands the viewer", () => {
  // Fires: anything beyond the bare page name is a channel. Phase A has none.
  for (const primitive of Object.keys(ENTRY_OF)) {
    const link = specimenLink({ primitive, object: { radius: 2 }, detail: "radius 2" });
    if (!link.available) continue;
    assert.match(link.href, /^primitive-[a-z0-9-]+\.html$/,
      `${primitive} hands the viewer more than a page name: ${link.href}`);
  }
});
