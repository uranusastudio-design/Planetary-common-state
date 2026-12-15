// PCS-SOURCE-LIFECYCLE (M6) — the shipping card's provider-shutdown notice.
//
// What these tests are for: a notice whose own date is wrong, or that keeps
// saying "16 days remaining" after the deadline, is worse than no notice. And
// above all they hold the line GPT drew in the M6 deployment authorization:
// a clock may never promote an announcement into an observation.

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

require("./pcs-source-lifecycle.js");
const L = globalThis.PCSSourceLifecycle;

const rowsFor = (id, now, obs) => new Map(L.lifecycleExplanationRows(id, now, obs));

test("the module is pure: no DOM, no network, no timer, no clock of its own", () => {
  const src = readFileSync(join(__dirname, "pcs-source-lifecycle.js"), "utf8");
  for (const forbidden of ["document.", "window.addEventListener", "fetch(", "XMLHttpRequest",
                           "setTimeout", "setInterval", "Date.now()", "new Date()"]) {
    assert.ok(!src.includes(forbidden), `${forbidden} appears; the caller must pass now`);
  }
});

test("a layer with no announced termination gets no rows at all", () => {
  // This is why every other card in the frozen panel is untouched.
  for (const id of ["co2", "ndvi", "sea-level", "aviation", "era5", "owid"]) {
    assert.equal(L.serviceLifecycle(id, "2026-12-15T00:00:00Z"), null);
    assert.deepEqual(L.lifecycleExplanationRows(id, "2026-12-15T00:00:00Z"), []);
  }
});

// ---------------------------------------------------------------------------
// The rule: an announcement is not an observation.
// ---------------------------------------------------------------------------

test("NO CLOCK VALUE EVER REACHES 'observed' — the whole point of this module", () => {
  // Sweep the deadline and five years past it. If any instant alone produces
  // SERVICE_TERMINATION_OBSERVED, PCS would be reporting a shutdown it never
  // saw, which is exactly what the deployment ruling forbids.
  for (let d = -400; d <= 1800; d += 1) {
    const t = new Date(Date.UTC(2026, 11, 31) + d * 86400000).toISOString();
    const state = L.serviceLifecycle("shipping", t).state;
    assert.notEqual(state, "SERVICE_TERMINATION_OBSERVED", `the clock alone claimed an observation at ${t}`);
  }
});

test("only a supplied observation reaches the observed state, and it must carry its evidence", () => {
  const seen = L.serviceLifecycle("shipping", "2027-01-02T00:00:00Z",
    { terminated: true, observed_at: "2027-01-02T03:00:00Z", evidence: "maritime endpoint refused the connection for 24 h" });
  assert.equal(seen.state, "SERVICE_TERMINATION_OBSERVED");
  assert.equal(seen.observed_at, "2027-01-02T03:00:00Z");
  assert.match(rowsFor("shipping", "2027-01-02T00:00:00Z", { terminated: true, evidence: "endpoint refused" }).get("Observed by"), /endpoint refused/);
  // An observation that is not an observation changes nothing.
  assert.equal(L.serviceLifecycle("shipping", "2027-01-02T00:00:00Z", { terminated: false }).state, "ANNOUNCED_DEADLINE_PASSED");
  assert.equal(L.serviceLifecycle("shipping", "2027-01-02T00:00:00Z", {}).state, "ANNOUNCED_DEADLINE_PASSED");
});

test("app.js supplies no observation, so production can only ever show an announcement", () => {
  const app = readFileSync(join(__dirname, "app.js"), "utf8");
  const call = app.match(/lifecycleExplanationRows\(([^)]*)\)/)[1];
  assert.equal(call.split(",").length, 2, `app.js passes a third argument: ${call}`);
});

test("no time of day was published, so the deadline day is its own state", () => {
  const e = L.ANNOUNCED_TERMINATIONS.shipping;
  assert.equal(e.announced_termination_date, "2026-12-31");
  assert.equal(e.announced_time_of_day, null, "the provider gave no time of day; none may be invented");
  assert.equal(e.announced_timezone, "UTC");

  assert.equal(L.serviceLifecycle("shipping", "2026-12-30T23:59:59Z").state, "TERMINATION_ANNOUNCED");
  assert.equal(L.serviceLifecycle("shipping", "2026-12-31T00:00:00Z").state, "ANNOUNCED_DEADLINE_DAY");
  assert.equal(L.serviceLifecycle("shipping", "2026-12-31T23:59:59Z").state, "ANNOUNCED_DEADLINE_DAY");
  assert.equal(L.serviceLifecycle("shipping", "2027-01-01T00:00:00Z").state, "ANNOUNCED_DEADLINE_PASSED");
});

test("the deadline day says plainly that PCS has not seen the service stop", () => {
  const r = rowsFor("shipping", "2026-12-31T12:00:00Z");
  assert.match(r.get("Service termination"), /ANNOUNCED DEADLINE IS TODAY/);
  assert.match(r.get("Service termination"), /PCS has not observed/);
  assert.match(r.get("Announcement vs observation"), /may or may not have stopped yet/);
});

test("no headline uses another state's words", () => {
  const at = (t) => rowsFor("shipping", t).get("Service termination");
  const announced = at("2026-12-15T00:00:00Z");
  assert.match(announced, /TERMINATION ANNOUNCED .* \(16 d remaining\)/);
  for (const t of ["2026-12-31T12:00:00Z", "2027-01-05T00:00:00Z"]) {
    assert.ok(!/remaining/.test(at(t)), `a passed deadline still says "remaining": ${at(t)}`);
  }
  for (const t of ["2026-12-15T00:00:00Z", "2026-12-31T12:00:00Z", "2027-01-05T00:00:00Z"]) {
    assert.ok(!/\bTERMINATED\b/.test(at(t)), `the clock produced a bare TERMINATED: ${at(t)}`);
  }
});

test("days since the deadline count from the end of the published day, not its start", () => {
  // The day itself is day zero: it is not over while it is still running.
  assert.equal(L.serviceLifecycle("shipping", "2026-12-31T23:00:00Z").days_since_deadline, 0);
  assert.equal(L.serviceLifecycle("shipping", "2027-01-01T00:00:00Z").days_since_deadline, 1);
  assert.equal(L.serviceLifecycle("shipping", "2027-01-05T00:00:00Z").days_since_deadline, 5);
});

// ---------------------------------------------------------------------------
// What the card says.
// ---------------------------------------------------------------------------

test("the provider's sentence is quoted, not paraphrased, in every state", () => {
  for (const t of ["2026-12-15T00:00:00Z", "2026-12-31T12:00:00Z", "2027-01-05T00:00:00Z", "not a date"]) {
    assert.equal(rowsFor("shipping", t).get("Provider's words"),
      "aisstream.io will be deprecated and shut down on December 31, 2026 (UTC). The API will be inaccessible.");
  }
});

test("it records where the notice is, and where it is not", () => {
  const row = rowsFor("shipping", "2026-12-15T00:00:00Z").get("Notice read");
  assert.match(row, /first-hand browser read, verbatim/);
  assert.match(row, /home page carries no shutdown notice/,
    "a reader who checks the home page and sees nothing must not conclude the notice was invented");
});

test("no successor is claimed, because none was named", () => {
  assert.equal(L.ANNOUNCED_TERMINATIONS.shipping.named_successor, null);
  assert.match(rowsFor("shipping", "2026-12-15T00:00:00Z").get("Named successor"), /^NONE\./);
});

test("the archive is not offered as a fallback", () => {
  const row = rowsFor("shipping", "2026-12-15T00:00:00Z").get("Archive is not a fallback");
  assert.match(row, /does not have access to live AIS data feeds/);
  assert.match(row, /archive, not a replacement live source/);
});

test("the consequence is attributed to code, not presented as observed", () => {
  const future = rowsFor("shipping", "2026-12-15T00:00:00Z").get("What will change");
  assert.match(future, /PARTIAL/);
  assert.match(future, /no vessels/);
  assert.match(future, /Read from the backend code, not observed/,
    "a derived consequence must not read as a measurement");
  assert.ok(rowsFor("shipping", "2027-01-05T00:00:00Z").has("What this changes"));
});

test("the service stopping is kept separate from the observation stopping", () => {
  const row = rowsFor("shipping", "2026-12-15T00:00:00Z").get("Observation vs service");
  assert.match(row, /transponders keep transmitting/);
  assert.match(row, /service stops, not the observation/);
});

test("'already in effect' is shown only while there is still time for it to matter", () => {
  assert.ok(rowsFor("shipping", "2026-12-15T00:00:00Z").has("Already in effect"));
  assert.ok(!rowsFor("shipping", "2026-12-31T12:00:00Z").has("Already in effect"));
  assert.ok(!rowsFor("shipping", "2027-01-05T00:00:00Z").has("Already in effect"));
});

test("an unreadable clock does not erase the date the provider published", () => {
  const broken = L.serviceLifecycle("shipping", "not a date");
  assert.equal(broken.state, "CLOCK_UNREADABLE");
  assert.equal(broken.announced_termination_date, "2026-12-31");
  assert.equal(broken.days_remaining, null, "no number is invented");
  assert.equal(broken.deadline_reached, null, "an unreadable clock decides nothing");
  assert.match(rowsFor("shipping", "not a date").get("Service termination"), /2026-12-31 UTC/);
});

test("the record cannot be mutated by a caller", () => {
  // Asserted by value, not by TypeError: a sloppy-mode caller fails silently
  // instead of throwing, and the date still must not move.
  assert.ok(Object.isFrozen(L.ANNOUNCED_TERMINATIONS));
  assert.ok(Object.isFrozen(L.ANNOUNCED_TERMINATIONS.shipping));
  try { L.ANNOUNCED_TERMINATIONS.shipping.announced_termination_date = "2099-01-01"; } catch { /* strict callers throw */ }
  try { L.ANNOUNCED_TERMINATIONS.newLayer = {}; } catch { /* strict callers throw */ }
  assert.equal(L.ANNOUNCED_TERMINATIONS.shipping.announced_termination_date, "2026-12-31");
  assert.equal(L.ANNOUNCED_TERMINATIONS.newLayer, undefined);
  assert.equal(L.serviceLifecycle("shipping", "2026-12-15T00:00:00Z").days_remaining, 16);
});

// ---------------------------------------------------------------------------
// The amendment's blast radius.
// ---------------------------------------------------------------------------

test("app.js appends these rows and changes nothing else on the card", () => {
  const app = readFileSync(join(__dirname, "app.js"), "utf8");
  const calls = app.match(/\.\.\.sourceLifecycleRows\("shipping"\)/g) || [];
  assert.equal(calls.length, 2, "both shipping branches - the renderable one and the blocked one");
  // Guarded, so a missing module leaves the frozen rows exactly as they were.
  assert.match(app, /globalThis\.PCSSourceLifecycle\?\.lifecycleExplanationRows/);
  assert.match(app, /return \[\];\n {2}}\n}/, "the helper falls back to no rows");
  // The amendment must not have reached the status fields of the frozen panel.
  const shippingBlock = app.slice(app.indexOf('if (layer.id === "shipping" && latestMaritimeSnapshot)'),
                                  app.indexOf("function alignCurrentAviationCapability"));
  assert.ok(!shippingBlock.includes("SourceLifecycle"),
    "the lifecycle notice must not touch alignCurrentTransportCapabilities");
});

test("index.html loads the module with a token derived from its own bytes", () => {
  const indexHtml = readFileSync(join(__dirname, "index.html"), "utf8");
  const src = readFileSync(join(__dirname, "pcs-source-lifecycle.js"), "utf8");
  const { createHash } = require("node:crypto");
  const expected = createHash("sha256").update(src.replace(/\?v=[A-Za-z0-9._-]+/g, "?v=")).digest("hex").slice(0, 12);
  const token = indexHtml.match(/\.\/pcs-source-lifecycle\.js\?v=([A-Za-z0-9._-]+)/)?.[1];
  assert.equal(token, `source-lifecycle-${expected}`,
    "the body changed without the token: returning visitors would keep the old notice");
  assert.ok(indexHtml.indexOf("pcs-source-lifecycle.js") < indexHtml.indexOf("./app.js?v="),
    "it must load before app.js, which calls it");
});
