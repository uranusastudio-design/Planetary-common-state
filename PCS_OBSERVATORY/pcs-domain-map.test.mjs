import test from "node:test";
import assert from "node:assert/strict";
import { PCS_DOMAINS, UNMAPPED_API_DOMAINS, apiDomainStatus, resolveReadinessStatuses } from "./pcs-domain-map.js";

// The twelve domain ids /api/domain-readiness returned on 2026-11-06, in order.
// The tests that existed before this file matched strings in the source and
// never ran the mapping, which is how SPACE stayed UNAVAILABLE for two months
// while noaa-swpc was live.
const LIVE_API_DOMAIN_IDS = [
  "atmosphere", "ocean", "cryosphere", "biosphere", "hydrology", "geosphere",
  "human_system", "energy", "food", "infrastructure", "space_environment", "planetary_common_state",
];

const domain = (id, ...statuses) => ({ id, connected: statuses.length, datasets: statuses.map((status) => ({ status })) });

test("every domain the readiness API reports is either a sphere node or deliberately left off", () => {
  const { unmapped } = resolveReadinessStatuses(LIVE_API_DOMAIN_IDS.map((id) => domain(id, "live")));
  assert.deepEqual(unmapped, []);
});

test("SPACE receives space_environment — the match that never happened", () => {
  const { status } = resolveReadinessStatuses([domain("space_environment", "live")]);
  assert.equal(status.space, "LIVE");
});

test("human_system and food reach their nodes instead of being dropped", () => {
  const humanOnly = resolveReadinessStatuses([domain("human_system", "delayed")]).status;
  assert.equal(humanOnly.human_activity, "DELAYED");
  const foodOnly = resolveReadinessStatuses([domain("food", "delayed")]).status;
  assert.equal(foodOnly.biosphere, "DELAYED");
});

test("a node fed by several domains reflects all of them, not whichever came last", () => {
  // Before: LAND took geosphere because it followed hydrology in the payload.
  const forward = resolveReadinessStatuses([domain("hydrology", "delayed"), domain("geosphere", "live")]).status;
  const reverse = resolveReadinessStatuses([domain("geosphere", "live"), domain("hydrology", "delayed")]).status;
  assert.equal(forward.land, "PARTIAL");
  assert.equal(reverse.land, "PARTIAL", "order of the payload must not decide the node");
});

test("a node is LIVE only when every domain feeding it is", () => {
  const all = resolveReadinessStatuses([domain("geosphere", "live"), domain("hydrology", "live")]).status;
  assert.equal(all.land, "LIVE");
  const none = resolveReadinessStatuses([domain("geosphere"), domain("hydrology")]).status;
  assert.equal(none.land, "UNAVAILABLE");
});

test("a single-domain node reads exactly as the inline rule it replaces", () => {
  for (const [statuses, expected] of [[["live"], "LIVE"], [["delayed"], "DELAYED"], [[], "UNAVAILABLE"]]) {
    assert.equal(resolveReadinessStatuses([domain("ocean", ...statuses)]).status.ocean, expected);
    assert.equal(apiDomainStatus(domain("ocean", ...statuses)), expected);
  }
  assert.equal(apiDomainStatus({ id: "ocean", connected: 1, datasets: [{ status: "unknown" }] }), "PARTIAL");
});

test("a domain the API adds later is reported, not silently swallowed", () => {
  const { unmapped } = resolveReadinessStatuses([domain("magnetosphere", "live")]);
  assert.deepEqual(unmapped, ["magnetosphere"]);
});

test("no readiness id is claimed by two nodes, and every node has one", () => {
  const seen = new Map();
  for (const node of PCS_DOMAINS) {
    assert.ok(node.apiIds?.length, `${node.id} has no apiIds`);
    for (const id of node.apiIds) {
      assert.ok(!seen.has(id), `${id} is claimed by both ${seen.get(id)} and ${node.id}`);
      assert.ok(!Object.hasOwn(UNMAPPED_API_DOMAINS, id), `${id} is both mapped and listed as unmapped`);
      seen.set(id, node.id);
    }
  }
});

test("apiIds follow the grouping engineIds already declared", () => {
  // The fix adds the API's names for the groups the engine file already drew;
  // it does not regroup anything.
  const snake = (name) => name.toLowerCase().replace(/\s+/g, "_");
  const alias = { food_system: "food" };
  for (const node of PCS_DOMAINS) {
    const fromEngine = node.engineIds.map(snake).map((id) => alias[id] || id).sort();
    assert.deepEqual([...node.apiIds].sort(), fromEngine, node.id);
  }
});

// ---------------------------------------------------------------------------
// Arrival order. On 2026-11-06 production fetched /api/domain-readiness at
// 6.9 s and the engine file at 17.8 s. The engine file replaced the whole
// status object, so whichever source landed second decided the sphere.
// ---------------------------------------------------------------------------
import { createDomainStatusStore, resolveDomainStatus } from "./pcs-domain-map.js";

// What the committed engine file says today, and what live readiness says.
const ENGINE = Object.fromEntries(PCS_DOMAINS.map((d) => [d.id, resolveDomainStatus({
  Atmosphere: { status: "Connected" }, Ocean: { status: "Waiting" }, Cryosphere: { status: "Waiting" },
  Biosphere: { status: "Waiting" }, Hydrology: { status: "Waiting" }, Geosphere: { status: "Planned" },
  "Human System": { status: "Planned" }, Energy: { status: "Planned" }, "Food System": { status: "Planned" },
  Infrastructure: { status: "Planned" }, "Space Environment": { status: "Planned" },
}, d)]));
const READINESS = resolveReadinessStatuses(LIVE_API_DOMAIN_IDS.map((id) => domain(id, "live"))).status;

test("the engine file arriving after live readiness does not erase it", () => {
  const store = createDomainStatusStore();
  store.setReadiness(READINESS);
  store.setEngine(ENGINE);
  assert.equal(store.current().space, "LIVE");
  assert.deepEqual(store.current(), READINESS);
});

test("either arrival order produces the same sphere", () => {
  const a = createDomainStatusStore(); a.setEngine(ENGINE); a.setReadiness(READINESS);
  const b = createDomainStatusStore(); b.setReadiness(READINESS); b.setEngine(ENGINE);
  assert.deepEqual(a.current(), b.current());
});

test("before readiness arrives the engine file is still shown, as the fallback it is", () => {
  const store = createDomainStatusStore();
  store.setEngine(ENGINE);
  assert.equal(store.current().space, "UNAVAILABLE");
  assert.equal(store.current().atmosphere, "LIVE");
});

test("a node readiness does not report keeps its engine-file status", () => {
  const store = createDomainStatusStore();
  store.setEngine(ENGINE);
  store.setReadiness({ space: "LIVE" });
  assert.equal(store.current().space, "LIVE");
  assert.equal(store.current().ocean, ENGINE.ocean);
});

test("each source replaces only its own layer", () => {
  const store = createDomainStatusStore();
  store.setReadiness({ space: "LIVE", ocean: "LIVE" });
  store.setReadiness({ space: "DELAYED" });          // a later snapshot without ocean
  store.setEngine(ENGINE);
  assert.equal(store.current().space, "DELAYED");
  assert.equal(store.current().ocean, ENGINE.ocean, "a stale readiness value must not survive a newer snapshot");
});

test("every write is reported, so the view can redraw", () => {
  const seen = [];
  const store = createDomainStatusStore((s) => seen.push(s.space));
  store.setEngine(ENGINE);
  store.setReadiness(READINESS);
  assert.deepEqual(seen, ["UNAVAILABLE", "LIVE"]);
});
