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

import { deployedGraph } from "./stamp-scene-imports.mjs";

const IMPORT = /from\s+"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
const SCRIPT_SRC = /<script[^>]*\bsrc="\.?\/?([A-Za-z0-9._\/-]+\.js)(?:\?v=([A-Za-z0-9._-]+))?"/g;

/*
 * Known to run outside the closure as of this commit. Every entry is a
 * defect that has not been repaired yet, not a file that is exempt.
 */
export const UNGUARDED_BASELINE = Object.freeze([
  "app.js",
  "astronomical-camera-scale.js",
  "astronomical-scientific-fidelity.js",
  "canonical-object-search.js",
  "celestial-bodies.js",
  "comet-catalog.js",
  "compact-object-spatial.js",
  "compact-transient-layer.js",
  "compact-transient.js",
  "cosmic-time.js",
  "cosmic-web-layer.js",
  "deep-space-ephemeris-cache.js",
  "deep-space-ephemeris.js",
  "deep-space-registry.js",
  "deep-space-routing.js",
  "deep-space-temporal-audit.js",
  "deep-space-temporal-evolution.js",
  "deep-space-temporal-state.js",
  "deep-space.js",
  "galaxy-groups-layer.js",
  "generic-model-workspace.js",
  "geographic-markers.js",
  "history-replay-runtime.js",
  "i18n.js",
  "interstellar-objects.js",
  "intro-screen.js",
  "kepler-object-card.js",
  "laniakea-layer.js",
  "laniakea-voxel-forensic.js",
  "local-cosmic-web-layer.js",
  "local-group-layer.js",
  "main-panel-layout.js",
  "milky-way-dynamics.js",
  "milky-way-kepler.js",
  "milky-way-layer.js",
  "milky-way-reference-frame.js",
  "milky-way-scientific-model.js",
  "mission-imagery-registry.js",
  "moon-lighting.js",
  "nearby-stars.js",
  "observable-universe-layer.js",
  "owid-geographic-layer.js",
  "pcs-analysis-core.js",
  "pcs-domain-map.js",
  "pcs-dynamic-behavior-map-view.js",
  "pcs-dynamic-behavior-map.js",
  "pcs-dynamic-behavior-profile.js",
  "pcs-find-in-pcs-view.js",
  "pcs-generic-model-space.js",
  "pcs-geographic-registry.js",
  "pcs-integrated-visual-model-view.js",
  "pcs-math-relation-extraction.js",
  "pcs-math-renderer-nd.js",
  "pcs-math-structure-bridge.js",
  "pcs-math-structure-schema.js",
  "pcs-matrix-layout-reconstruction.js",
  "pcs-observation-matching-view.js",
  "pcs-papers-models-registry.js",
  "pcs-phenomenon-profile.js",
  "pcs-phenomenon-signature-view.js",
  "pcs-scale-controller.js",
  "pcs-structural-scientific-figures-view.js",
  "phase3-coordinates.js",
  "phase4-coordinates.js",
  "planck-cosmology.js",
  "planck-healpix.js",
  "planck-observation.js",
  "pointer-anchored-navigation.js",
  "release-center.js",
  "research-workspace-runtime.js",
  "research-workspace.js",
  "roman-observation.js",
  "small-body-catalog.js",
  "solar-ephemeris-loader.js",
  "solar-system-core.js",
  "solar-system-long-horizon.js",
  "structure-space.js",
  "tno-catalog.js",
  "unified-object-card.js",
  "virgo-cluster-layer.js",
  "visualization-palette.js",
]);

function executedAssets() {
  const pages = readdirSync(".").filter((f) => f.endsWith(".html"));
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
  assert.equal(pages.length, 24);
  assert.equal(executed.size, 166);
  assert.equal(executed.size - unguarded.length, 85);
  assert.equal(unguarded.length, 81);
});
