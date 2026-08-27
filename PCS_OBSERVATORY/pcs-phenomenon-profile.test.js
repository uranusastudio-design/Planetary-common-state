/**
 * pcs-phenomenon-profile.test.js — Phenomenon Profile V2 tests
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  SCHEMA_VERSION,
  PHENOMENON_FAMILY,
  CARRIER_TYPE,
  SOURCE_STATUS,
  SPATIAL_DOMAIN,
  TEMPORAL_REQUIREMENT,
  RENDERER_REQUIREMENT,
  makePhenomenonField,
  makeQuantity,
  makeObservableVariable,
  makeRendererRequirement,
  makePhenomenonProfileV2,
  detectPhenomenonFamilies,
  detectCarrier,
  buildPhenomenonProfilesV2,
  insufficientPhenomenonSummary,
  KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES,
  ABSTRACT_MATH_PHENOMENON_PROFILE,
  BUILT_IN_PHENOMENON_PROFILES,
} from "./pcs-phenomenon-profile.js";

const src = await readFile(new URL("./pcs-phenomenon-profile.js", import.meta.url), "utf8");
const gms = await readFile(new URL("./pcs-generic-model-space.js", import.meta.url), "utf8");
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");

// ── Schema version & constants ────────────────────────────────────────────────

test("SCHEMA_VERSION is pcs-phenomenon-profile-v2", () => {
  assert.equal(SCHEMA_VERSION, "pcs-phenomenon-profile-v2");
});

test("All required PHENOMENON_FAMILY values exist", () => {
  const required = ["FIELD","FLOW","WAVE","OSCILLATION","TRAJECTORY","ORBIT","ROTATION",
    "DIFFUSION","TRANSPORT","FLUX","DEFORMATION","INSTABILITY","TRANSITION","EQUILIBRIUM",
    "ACCUMULATION","DISSIPATION","LAYERED_SYSTEM","BOUNDARY_INTERACTION",
    "LOCAL_GLOBAL_STRUCTURE","UNKNOWN","PHENOMENON_UNAVAILABLE"];
  required.forEach((f) => assert.ok(f in PHENOMENON_FAMILY, `missing family: ${f}`));
});

test("All CARRIER_TYPE values exist including PARTICLE_SYSTEM and ABSTRACT_DOMAIN", () => {
  ["EARTH","PLANET","ATMOSPHERE","OCEAN","SURFACE","SPHERE","SHELL","VOLUME",
   "MATERIAL","CELL","PARTICLE_SYSTEM","MANIFOLD","STATE_SPACE","ABSTRACT_DOMAIN","UNKNOWN"]
    .forEach((c) => assert.ok(c in CARRIER_TYPE, `missing carrier: ${c}`));
});

test("SOURCE_STATUS distinguishes EMPIRICAL, MODEL_DERIVED, SOURCE_DESCRIBED, CONCEPTUAL, USER_MAPPED, UNKNOWN", () => {
  ["EMPIRICAL","MODEL_DERIVED","SOURCE_DESCRIBED","CONCEPTUAL","USER_MAPPED","UNKNOWN"]
    .forEach((s) => assert.ok(s in SOURCE_STATUS, `missing status: ${s}`));
});

test("TEMPORAL_REQUIREMENT covers all 7 values", () => {
  ["STATIC","TIME_DEPENDENT","PARAMETER_DEPENDENT","SEQUENTIAL","ITERATIVE","TRANSITIONAL","UNKNOWN"]
    .forEach((t) => assert.ok(t in TEMPORAL_REQUIREMENT, `missing temporal: ${t}`));
});

test("RENDERER_REQUIREMENT covers all families", () => {
  ["SPHERE","FIELD","VECTOR_FIELD","FLOW","SURFACE_MANIFOLD","TRAJECTORY_ORBIT",
   "LAYER_CROSS_SECTION","WAVE_OSCILLATION","STATE_SPACE","PARTICLE_SYSTEM",
   "TRANSITION","DIFFUSION","UNKNOWN","NOT_APPLICABLE"]
    .forEach((r) => assert.ok(r in RENDERER_REQUIREMENT, `missing renderer: ${r}`));
});

// ── Factory functions ─────────────────────────────────────────────────────────

test("makePhenomenonField preserves value, evidenceRef, sourceStatus", () => {
  const f = makePhenomenonField({ value: "FLOW", evidenceRef: "Ch.1", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED });
  assert.equal(f.value, "FLOW");
  assert.equal(f.evidenceRef, "Ch.1");
  assert.equal(f.sourceStatus, SOURCE_STATUS.SOURCE_DESCRIBED);
});

test("makePhenomenonField defaults evidenceRef to null and sourceStatus to UNKNOWN", () => {
  const f = makePhenomenonField({ value: "UNKNOWN" });
  assert.equal(f.evidenceRef, null);
  assert.equal(f.sourceStatus, SOURCE_STATUS.UNKNOWN);
});

test("makeQuantity preserves symbol, meaning, unit, evidenceRef", () => {
  const q = makeQuantity({ symbol: "v", meaning: "velocity", unit: "m/s", evidenceRef: "Ch.2" });
  assert.equal(q.symbol, "v");
  assert.equal(q.meaning, "velocity");
  assert.equal(q.unit, "m/s");
  assert.equal(q.evidenceRef, "Ch.2");
});

test("makeObservableVariable flags required vs optional", () => {
  const req = makeObservableVariable({ name: "x", description: "position", required: true });
  const opt = makeObservableVariable({ name: "y", description: "optional coord", required: false });
  assert.equal(req.required, true);
  assert.equal(opt.required, false);
});

test("makeRendererRequirement stores requiredInputs and optionalInputs as frozen arrays", () => {
  const r = makeRendererRequirement({
    renderer: RENDERER_REQUIREMENT.FLOW,
    requiredInputs: ["velocity", "grid"],
    optionalInputs: ["time"],
  });
  assert.equal(r.renderer, RENDERER_REQUIREMENT.FLOW);
  assert.ok(Array.isArray(r.requiredInputs));
  assert.deepEqual([...r.requiredInputs], ["velocity","grid"]);
});

test("makePhenomenonProfileV2 schema_version is correct", () => {
  const p = makePhenomenonProfileV2({
    artifact_id: "test", phenomenon_id: "t1", label: "Test",
    phenomenon_family: "FLOW", phenomenon_type: "FLOW",
    carrier_type: "VOLUME", spatial_domain: "VOLUME",
    temporal_requirement: "TIME_DEPENDENT",
    representation_status: "SOURCE-DESCRIBED", source_status: "SOURCE_DESCRIBED",
    evidence_refs: [], confidence_status: "TEST",
  });
  assert.equal(p.schema_version, SCHEMA_VERSION);
  assert.equal(p.phenomenon_family.value, "FLOW");
});

// ── Phenomenon family detection ───────────────────────────────────────────────

test("FLOW detected from 'fluid flow' text", () => {
  const hits = detectPhenomenonFamilies("The Navier-Stokes equation describes fluid flow dynamics.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.FLOW), "FLOW must be detected");
});

test("WAVE detected from 'wave equation'", () => {
  const hits = detectPhenomenonFamilies("The wave equation governs propagation of seismic waves.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.WAVE), "WAVE must be detected");
});

test("OSCILLATION detected from 'oscillatory motion'", () => {
  const hits = detectPhenomenonFamilies("The pendulum undergoes oscillatory motion with periodic frequency.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.OSCILLATION));
});

test("TRAJECTORY detected from 'raindrop path'", () => {
  const hits = detectPhenomenonFamilies("Each raindrop path γᵢ : [0,Tᵢ] → Ω defines a trajectory.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.TRAJECTORY));
});

test("ORBIT detected from 'orbital trajectory'", () => {
  const hits = detectPhenomenonFamilies("The planetary orbit follows a Keplerian orbital path.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.ORBIT));
});

test("ROTATION detected from 'angular velocity'", () => {
  const hits = detectPhenomenonFamilies("The rotating fluid has angular velocity ω and vorticity.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.ROTATION));
});

test("DIFFUSION detected from 'concentration gradient'", () => {
  const hits = detectPhenomenonFamilies("Diffusion occurs along a concentration gradient (Fick's law).");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.DIFFUSION));
});

test("TRANSPORT detected from 'advection' terminology", () => {
  const hits = detectPhenomenonFamilies("Heat transport by advection and convective transport process.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.TRANSPORT));
});

test("FLUX detected from 'radiative flux'", () => {
  const hits = detectPhenomenonFamilies("The net radiative flux density is measured at the boundary.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.FLUX));
});

test("DEFORMATION detected from 'strain tensor'", () => {
  const hits = detectPhenomenonFamilies("The elastic deformation is described by the strain tensor field.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.DEFORMATION));
});

test("INSTABILITY detected from 'singularities' and 'blow-up'", () => {
  const hits = detectPhenomenonFamilies("The flow develops singularities and blow-up in finite time.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.INSTABILITY));
});

test("TRANSITION detected from 'laminar-to-turbulent'", () => {
  const hits = detectPhenomenonFamilies("The laminar-to-turbulent transition occurs near the onset of turbulence.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.TRANSITION));
});

test("EQUILIBRIUM detected from 'hydrostatic balance'", () => {
  const hits = detectPhenomenonFamilies("The atmosphere is in hydrostatic balance — a steady-state solution.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.EQUILIBRIUM));
});

test("ACCUMULATION detected from 'rain collection'", () => {
  const hits = detectPhenomenonFamilies("Collection of rain in every direction: accumulation in the bounded domain.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.ACCUMULATION));
});

test("DISSIPATION detected from 'viscous dissipation'", () => {
  const hits = detectPhenomenonFamilies("Energy loss through viscous dissipation and damping.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.DISSIPATION));
});

test("LAYERED_SYSTEM detected from 'troposphere stratosphere'", () => {
  const hits = detectPhenomenonFamilies("The atmosphere contains the troposphere and stratosphere as distinct atmospheric layers.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.LAYERED_SYSTEM));
});

test("BOUNDARY_INTERACTION detected from 'boundary layer'", () => {
  const hits = detectPhenomenonFamilies("The boundary layer interaction between fluid and solid surface causes drag.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.BOUNDARY_INTERACTION));
});

test("LOCAL_GLOBAL_STRUCTURE detected from 'local geometry … global'", () => {
  const hits = detectPhenomenonFamilies("The conjecture asks: does local geometry correspond to global topology?");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.LOCAL_GLOBAL_STRUCTURE));
});

test("FIELD detected from 'temperature field'", () => {
  const hits = detectPhenomenonFamilies("The temperature field is defined over the domain.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.FIELD));
});

test("Empty text returns no families (UNKNOWN handled by buildPhenomenonProfilesV2)", () => {
  const hits = detectPhenomenonFamilies("Theorem 1. The following abstract algebraic structure has property P.");
  assert.equal(hits.length, 0);
});

// ── Carrier detection ─────────────────────────────────────────────────────────

test("EARTH carrier detected from 'planet Earth'", () => {
  const r = detectCarrier("Satellite observations of planet Earth provide temperature field data.");
  assert.equal(r.carrier, CARRIER_TYPE.EARTH);
  assert.ok(r.evidenceRef, "evidence snippet required");
});

test("ATMOSPHERE carrier detected from 'atmospheric layer'", () => {
  const r = detectCarrier("The atmospheric layer contains temperature and pressure gradients.");
  assert.equal(r.carrier, CARRIER_TYPE.ATMOSPHERE);
});

test("SPHERE carrier detected from 'unit sphere'", () => {
  const r = detectCarrier("Directions on the unit sphere S² define the classical line directions.");
  assert.equal(r.carrier, CARRIER_TYPE.SPHERE);
});

test("STATE_SPACE carrier detected from 'phase space'", () => {
  const r = detectCarrier("The system evolves in phase space defined by its state variables.");
  assert.equal(r.carrier, CARRIER_TYPE.STATE_SPACE);
});

test("ABSTRACT_DOMAIN carrier detected from 'Hilbert space'", () => {
  const r = detectCarrier("The operator acts on a Hilbert space of square-integrable functions.");
  assert.equal(r.carrier, CARRIER_TYPE.ABSTRACT_DOMAIN);
});

test("MANIFOLD carrier detected from 'Riemannian manifold'", () => {
  const r = detectCarrier("The curvature of a Riemannian manifold M is computed locally.");
  assert.equal(r.carrier, CARRIER_TYPE.MANIFOLD);
});

test("VOLUME carrier detected from 'domain Ω ⊂ ℝ³'", () => {
  const r = detectCarrier("The fluid occupies a bounded domain Ω ⊂ ℝ³ with smooth boundary.");
  assert.equal(r.carrier, CARRIER_TYPE.VOLUME);
});

test("UNKNOWN carrier returned for abstract algebra text without carrier terms", () => {
  const r = detectCarrier("Let G be a finite group and H a normal subgroup with index k.");
  assert.equal(r.carrier, CARRIER_TYPE.UNKNOWN);
  assert.equal(r.evidenceRef, null);
});

// ── SPHERE ≠ EARTH safety ─────────────────────────────────────────────────────

test("'sphere' alone does not map to EARTH carrier", () => {
  const r = detectCarrier("The three-dimensional sphere S³ is the only simply connected closed manifold.");
  // Must be SPHERE or MANIFOLD, never EARTH
  assert.notEqual(r.carrier, CARRIER_TYPE.EARTH);
});

// ── STATE_SPACE ≠ physical XYZ ────────────────────────────────────────────────

test("Hilbert space carrier is ABSTRACT_DOMAIN, not VOLUME", () => {
  const r = detectCarrier("The wavefunction lives in a Hilbert space — not a physical volume.");
  assert.equal(r.carrier, CARRIER_TYPE.ABSTRACT_DOMAIN);
  assert.notEqual(r.carrier, CARRIER_TYPE.VOLUME);
});

// ── PARTICLE_SYSTEM not inferred from quantum text alone ──────────────────────

test("Quantum mechanics text with Hilbert space does NOT yield PARTICLE_SYSTEM carrier", () => {
  const text = "The quantum state is described by the Schrödinger equation in Hilbert space. The Hamiltonian acts on wavefunctions.";
  const r = detectCarrier(text);
  assert.notEqual(r.carrier, CARRIER_TYPE.PARTICLE_SYSTEM,
    "Hilbert/quantum text must not become PARTICLE_SYSTEM");
});

test("Explicit 'particle system' text does yield PARTICLE_SYSTEM", () => {
  const r = detectCarrier("The N-body system is modeled as a particle system in 3D space.");
  assert.equal(r.carrier, CARRIER_TYPE.PARTICLE_SYSTEM);
});

// ── MANIFOLD ≠ physical object ────────────────────────────────────────────────

test("Riemannian manifold carrier is MANIFOLD, not EARTH or PLANET", () => {
  const r = detectCarrier("A smooth Riemannian manifold M has locally flat structure.");
  assert.equal(r.carrier, CARRIER_TYPE.MANIFOLD);
  assert.notEqual(r.carrier, CARRIER_TYPE.EARTH);
});

// ── Field vs physical-field distinction ──────────────────────────────────────

test("'field' in abstract algebra does NOT detect FIELD phenomenon family", () => {
  const hits = detectPhenomenonFamilies("Let F be a field extension of Q with Galois group G.");
  assert.ok(!hits.some((h) => h.family === PHENOMENON_FAMILY.FIELD),
    "abstract algebraic 'field' must not trigger FIELD phenomenon");
});

test("'temperature field' detects FIELD phenomenon (physical field)", () => {
  const hits = detectPhenomenonFamilies("The temperature field T(x,y,z) is defined over the domain.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.FIELD));
});

// ── Trajectory vs Orbit distinction ──────────────────────────────────────────

test("'trajectory γᵢ(t)' detects TRAJECTORY not ORBIT", () => {
  const hits = detectPhenomenonFamilies("Each raindrop trajectory γᵢ(t) through domain Ω.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.TRAJECTORY));
  assert.ok(!hits.some((h) => h.family === PHENOMENON_FAMILY.ORBIT),
    "raindrop path must not become ORBIT");
});

test("'planetary orbit' detects ORBIT not TRAJECTORY", () => {
  const hits = detectPhenomenonFamilies("The planetary orbit follows a Keplerian orbital path around the star.");
  assert.ok(hits.some((h) => h.family === PHENOMENON_FAMILY.ORBIT));
});

// ── Multiple phenomena per artifact ──────────────────────────────────────────

test("Navier-Stokes text detects multiple families (FLOW + INSTABILITY + TRANSITION)", () => {
  const text = `The Navier-Stokes equation describes smooth laminar flow of fluids.
The problem asks whether fluid flow solutions always exist, or if they develop singularities.
The laminar-to-turbulent transition is the key question.`;
  const hits = detectPhenomenonFamilies(text);
  const families = hits.map((h) => h.family);
  assert.ok(families.includes(PHENOMENON_FAMILY.FLOW), "FLOW must be detected");
  assert.ok(families.includes(PHENOMENON_FAMILY.INSTABILITY) || families.includes(PHENOMENON_FAMILY.TRANSITION),
    "INSTABILITY or TRANSITION must be detected");
  assert.ok(hits.length >= 2, "multiple phenomena must be detected");
});

test("Atmospheric research text detects FIELD + LAYERED_SYSTEM", () => {
  const text = `The temperature field and pressure field are measured globally.
The troposphere, stratosphere — layered atmospheric layers — are analyzed.`;
  const hits = detectPhenomenonFamilies(text);
  const families = hits.map((h) => h.family);
  assert.ok(families.includes(PHENOMENON_FAMILY.FIELD), "FIELD detected");
  assert.ok(families.includes(PHENOMENON_FAMILY.LAYERED_SYSTEM), "LAYERED_SYSTEM detected");
});

// ── UNKNOWN / PHENOMENON_UNAVAILABLE fallback ─────────────────────────────────

test("buildPhenomenonProfilesV2 returns UNKNOWN for abstract theorem text", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "abstract-theorem",
    title: "Abstract Theorem",
    text: "Theorem 1. Every finite group G satisfies the following algebraic property P.",
  });
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].phenomenon_family.value, PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE);
});

test("insufficientPhenomenonSummary returns message for UNKNOWN profiles", () => {
  const profiles = buildPhenomenonProfilesV2({ id: "x", title: "Abstract", text: "Let X be a set." });
  const msg = insufficientPhenomenonSummary(profiles);
  assert.ok(msg, "must return non-empty message for unavailable");
  assert.match(msg, /UNAVAILABLE/);
});

test("insufficientPhenomenonSummary returns null for real phenomenon profiles", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "flow-test",
    title: "Fluid Study",
    text: "The velocity field drives fluid flow in the bounded domain Ω ⊂ ℝ³.",
  });
  const msg = insufficientPhenomenonSummary(profiles);
  assert.equal(msg, null, "should return null when phenomena are detected");
});

// ── Source status separation ──────────────────────────────────────────────────

test("Empirical source status detected from 'satellite observations'", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "sat-obs",
    title: "Atmospheric obs",
    text: "Satellite observations of Earth provide temperature field measurements via remote sensing data.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value !== PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE);
  assert.ok(p, "must detect a phenomenon");
  assert.equal(p.source_status.value, SOURCE_STATUS.EMPIRICAL);
});

test("Model-derived source status detected from 'numerical simulation'", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "sim-test",
    title: "Simulation",
    text: "The temperature field is computed via numerical simulation model output.",
  });
  const p = profiles.find((ph) => ph.source_status.value !== SOURCE_STATUS.UNKNOWN);
  assert.ok(p);
  assert.equal(p.source_status.value, SOURCE_STATUS.MODEL_DERIVED);
});

test("Conceptual not labelled empirical when no data present", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "concept",
    title: "Concept",
    text: "The paper describes a conceptual temperature field qualitatively with no spatial data.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value !== PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE);
  if (p) {
    assert.notEqual(p.source_status.value, SOURCE_STATUS.EMPIRICAL,
      "conceptual description must not be marked EMPIRICAL");
  }
});

// ── Temporal requirement ──────────────────────────────────────────────────────

test("TIME_DEPENDENT detected from 'time evolution'", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "tdep",
    title: "Dynamics",
    text: "The fluid flow evolves in time. Trajectory γ : [0,T] parameterized by time t.",
  });
  const p = profiles.find((ph) => ph.temporal_requirement.value === TEMPORAL_REQUIREMENT.TIME_DEPENDENT);
  assert.ok(p, "TIME_DEPENDENT must be detected");
});

test("STATIC detected from 'steady-state'", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "static-test",
    title: "Static field",
    text: "The temperature field is time-independent, in a stationary steady-state condition.",
  });
  const p = profiles.find((ph) => ph.temporal_requirement.value === TEMPORAL_REQUIREMENT.STATIC);
  assert.ok(p, "STATIC must be detected");
});

// ── Observable variables ──────────────────────────────────────────────────────

test("FLOW phenomenon has observable variables including velocity vectors", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "flow-obs",
    title: "Fluid",
    text: "The fluid flow dynamics are governed by laminar flow velocity in the domain.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.FLOW);
  assert.ok(p, "FLOW profile must exist");
  assert.ok(p.observable_variables.length > 0, "observable variables must be defined");
  const names = p.observable_variables.map((v) => v.name);
  assert.ok(names.some((n) => /velocity/i.test(n)), "velocity must be listed");
});

test("TRAJECTORY phenomenon has position and time in observable variables", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "traj-obs",
    title: "Path",
    text: "The raindrop trajectory γᵢ is parameterized by time t through the domain.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.TRAJECTORY);
  assert.ok(p);
  const names = p.observable_variables.map((v) => v.name).join(" ");
  assert.match(names, /position|path/i, "position must be listed");
  assert.match(names, /time/i, "time must be listed");
});

test("UNKNOWN phenomenon has no observable variables fabricated", () => {
  const profiles = buildPhenomenonProfilesV2({ id: "unk", title: "Abstract", text: "Let X be a set with property P." });
  const p = profiles[0];
  assert.equal(p.phenomenon_family.value, PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE);
  assert.equal(p.observable_variables.length, 0, "no observable variables for UNKNOWN");
});

// ── Renderer requirements ─────────────────────────────────────────────────────

test("FLOW phenomenon has FLOW renderer requirement", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "flow-rr",
    title: "NS",
    text: "Navier-Stokes describes fluid flow dynamics in a bounded volume.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.FLOW);
  assert.ok(p);
  assert.ok(p.renderer_requirements.length > 0);
  assert.equal(p.renderer_requirements[0].renderer, RENDERER_REQUIREMENT.FLOW);
});

test("TRAJECTORY phenomenon has TRAJECTORY_ORBIT renderer requirement", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "traj-rr",
    title: "Path",
    text: "The raindrop path is a trajectory γᵢ : [0,T] → Ω through space.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.TRAJECTORY);
  assert.ok(p);
  assert.equal(p.renderer_requirements[0].renderer, RENDERER_REQUIREMENT.TRAJECTORY_ORBIT);
});

test("DIFFUSION phenomenon has DIFFUSION renderer requirement", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "diff-rr",
    title: "Diffusion",
    text: "Diffusion of concentration along a gradient (Fick's law) in 3D space.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.DIFFUSION);
  assert.ok(p);
  assert.equal(p.renderer_requirements[0].renderer, RENDERER_REQUIREMENT.DIFFUSION);
});

test("LAYERED_SYSTEM has LAYER_CROSS_SECTION renderer requirement", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "layer-rr",
    title: "Atmosphere",
    text: "The troposphere and stratosphere form stratified atmospheric layers.",
  });
  const p = profiles.find((ph) => ph.phenomenon_family.value === PHENOMENON_FAMILY.LAYERED_SYSTEM);
  assert.ok(p);
  assert.equal(p.renderer_requirements[0].renderer, RENDERER_REQUIREMENT.LAYER_CROSS_SECTION);
});

test("PHENOMENON_UNAVAILABLE profile has NOT_APPLICABLE renderer", () => {
  const profiles = buildPhenomenonProfilesV2({ id: "u", title: "T", text: "Theorem. Q.E.D." });
  assert.equal(profiles[0].renderer_requirements[0].renderer, RENDERER_REQUIREMENT.NOT_APPLICABLE);
});

// ── No renderer AVAILABLE just from structure graph code ──────────────────────

test("Renderer requirements are never marked AVAILABLE — only stated as requirements", () => {
  // Renderer requirements are categories of future work, not availability flags
  // \bAVAILABLE\b so the substring inside PHENOMENON_UNAVAILABLE does not false-positive.
  assert.doesNotMatch(src, /renderer_requirements.*\bAVAILABLE\b|\bAVAILABLE\b.*renderer_requirements/s);
  assert.doesNotMatch(src, /rendererCapability.*AVAILABLE.*pcs-phenomenon/s);
});

// ── Domain hints do not override evidence ─────────────────────────────────────

test("Pure math paper with 'flow' in title but no flow evidence returns UNKNOWN", () => {
  const profiles = buildPhenomenonProfilesV2({
    id: "math-flow",
    title: "On the Flow of Algebraic Structures",
    text: "Let G be a group. We study homomorphisms and algebraic properties.",
  });
  // Must not detect FLOW from title word alone — no physical flow evidence in text
  assert.equal(profiles[0].phenomenon_family.value, PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE,
    "algebraic 'flow' should not trigger FLOW phenomenon");
});

// ── Artifact isolation ────────────────────────────────────────────────────────

test("BUILT_IN_PHENOMENON_PROFILES entries are isolated per artifact", () => {
  const krf = BUILT_IN_PHENOMENON_PROFILES["kakeya-rain-field-v1"];
  const abs = BUILT_IN_PHENOMENON_PROFILES["abstract-math-test"];
  assert.ok(krf !== abs, "different artifacts must return different profile arrays");
  krf.forEach((p) => assert.equal(p.artifact_id, "kakeya-rain-field-v1"));
  abs.forEach((p) => assert.equal(p.artifact_id, "abstract-math-test"));
});

// ── Evidence identity ─────────────────────────────────────────────────────────

test("Every non-UNKNOWN Kakeya phenomenon has non-empty evidence_refs", () => {
  KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.forEach((p) => {
    if (p.phenomenon_family.value !== PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE) {
      assert.ok(p.evidence_refs.length > 0, `${p.label} must have evidence_refs`);
    }
  });
});

test("Kakeya trajectory phenomenon carries explicit source reference in field evidenceRef", () => {
  const traj = KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.find((p) => p.phenomenon_id === "krf-trajectory");
  assert.ok(traj, "krf-trajectory must exist");
  assert.ok(traj.phenomenon_family.evidenceRef, "trajectory must have evidenceRef");
  assert.match(traj.phenomenon_family.evidenceRef, /γᵢ/, "must cite trajectory formula");
});

test("Kakeya residual field 5 quantities are source-defined", () => {
  const res = KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.find((p) => p.phenomenon_id === "krf-residual-field");
  assert.ok(res, "krf-residual-field must exist");
  assert.equal(res.quantities.length, 5, "must have exactly 5 residual quantities");
  const syms = res.quantities.map((q) => q.symbol);
  ["L_dir","L_flow","L_coll","L_struct","L_info"].forEach((s) => {
    assert.ok(syms.includes(s), `missing quantity ${s}`);
  });
});

// ── Kakeya real artifact (3 phenomena) ───────────────────────────────────────

test("Kakeya Rain Field has exactly 3 built-in phenomenon profiles", () => {
  assert.equal(KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.length, 3);
});

test("Kakeya 3 phenomena are TRAJECTORY, ACCUMULATION, FIELD", () => {
  const families = KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.map((p) => p.phenomenon_family.value);
  assert.ok(families.includes(PHENOMENON_FAMILY.TRAJECTORY), "TRAJECTORY must be present");
  assert.ok(families.includes(PHENOMENON_FAMILY.ACCUMULATION), "ACCUMULATION must be present");
  assert.ok(families.includes(PHENOMENON_FAMILY.FIELD), "FIELD must be present");
});

test("Kakeya residual field carrier is STATE_SPACE (not physical XYZ)", () => {
  const res = KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES.find((p) => p.phenomenon_id === "krf-residual-field");
  assert.equal(res.carrier_type.value, CARRIER_TYPE.STATE_SPACE,
    "5D residuals are abstract state space, not physical volume");
  assert.equal(res.spatial_domain.value, SPATIAL_DOMAIN.ABSTRACT_SPACE,
    "spatial domain must be ABSTRACT_SPACE, not VOLUME or SPHERE");
});

// ── Abstract math negative test ───────────────────────────────────────────────

test("Abstract math built-in profile has PHENOMENON_UNAVAILABLE family", () => {
  assert.equal(ABSTRACT_MATH_PHENOMENON_PROFILE.phenomenon_family.value, PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE);
});

test("Abstract math profile has NOT_APPLICABLE renderer", () => {
  assert.equal(ABSTRACT_MATH_PHENOMENON_PROFILE.renderer_requirements[0].renderer, RENDERER_REQUIREMENT.NOT_APPLICABLE);
});

// ── Mathematical → Phenomenon bridge rules ────────────────────────────────────

test("pcs-phenomenon-profile.js does not auto-convert HILBERT_SPACE to particle trajectory", () => {
  assert.doesNotMatch(src, /HILBERT_SPACE.*TRAJECTORY|TRAJECTORY.*HILBERT_SPACE/i);
  assert.doesNotMatch(src, /hilbert.*particle\s+motion|particle\s+motion.*hilbert/i);
});

test("pcs-phenomenon-profile.js does not invent fake Earth coordinates", () => {
  assert.doesNotMatch(src, /fake_lat|fakeLatitude|synthetic_coord|invented_geo/i);
});

test("pcs-phenomenon-profile.js does not invent fake XYZ for network graphs", () => {
  assert.doesNotMatch(src, /network.*fake.*XYZ|XYZ.*invented.*network/i);
});

test("pcs-phenomenon-profile.js does not invent fake time animations", () => {
  assert.doesNotMatch(src, /fake_time|fakeTimeEvolution|synthetic_animation/i);
});

// ── GMS integration: phenomenon view uses V2 imports ─────────────────────────

test("pcs-generic-model-space.js imports from pcs-phenomenon-profile.js", () => {
  assert.match(gms, /from\s+["']\.\/pcs-phenomenon-profile\.js["']/);
  assert.match(gms, /BUILT_IN_PHENOMENON_PROFILES/);
  assert.match(gms, /buildPhenomenonProfilesV2/);
});

test("pcs-generic-model-space.js calls renderPhenomenonView() for PHENOMENON tab", () => {
  assert.match(gms, /renderPhenomenonView\(\)/);
  assert.match(gms, /VIEW\.PHENOMENON/);
});

test("pcs-generic-model-space.js destroys nD controllers on view switch", () => {
  assert.match(gms, /destroyNdControllers\(\)/);
});

test("pcs-generic-model-space.js renders phenomenon inspector with evidence refs section", () => {
  assert.match(gms, /pcs-phen-evidence/);
  assert.match(gms, /EVIDENCE/);
});

test("pcs-generic-model-space.js shows OBSERVABLE VARIABLES section heading", () => {
  assert.match(gms, /OBSERVABLE VARIABLES/);
});

test("pcs-generic-model-space.js shows RENDERER REQUIREMENTS section heading", () => {
  assert.match(gms, /RENDERER REQUIREMENTS/);
});

test("pcs-generic-model-space.js renders multi-phenomenon tab bar when >1 detected", () => {
  assert.match(gms, /pcs-phen-tabs/);
  assert.match(gms, /pcs-phen-tab/);
  assert.match(gms, /activePhenomenonIdx/);
});

// ── CSS linked in HTML ────────────────────────────────────────────────────────

test("pcs-phenomenon-inspector.css is linked in index.html", () => {
  assert.match(html, /pcs-phenomenon-inspector\.css/);
});

// ── Inspector CSS completeness ────────────────────────────────────────────────

test("inspector CSS defines pcs-phen-inspector class", async () => {
  const css = await readFile(new URL("./pcs-phenomenon-inspector.css", import.meta.url), "utf8");
  assert.match(css, /\.pcs-phen-inspector/);
  assert.match(css, /\.pcs-phen-family-badge/);
  assert.match(css, /\.pcs-phen-fields/);
  assert.match(css, /\.pcs-phen-qty-list/);
  assert.match(css, /\.pcs-phen-obs-list/);
  assert.match(css, /\.pcs-phen-unavailable/);
  assert.match(css, /max-width:\s*768px/);
});

// ── Layer separation checks ───────────────────────────────────────────────────

test("pcs-phenomenon-profile.js does not import from pcs-math-renderer-3d.js", () => {
  assert.doesNotMatch(src, /from\s+["']\.\/pcs-math-renderer-3d\.js["']/);
});

test("pcs-phenomenon-profile.js does not import from app.js", () => {
  assert.doesNotMatch(src, /from\s+["']\.\/app\.js["']/);
});

test("pcs-phenomenon-profile.js does not create Cesium Viewer", () => {
  assert.doesNotMatch(src, /new Cesium\.Viewer\(/);
});

test("phenomenon profiles are separate from mathematical profiles (no shared state)", () => {
  // V2 schema must not import dimension mapping or rendering from math profile
  assert.doesNotMatch(src, /DimensionMapping|createRenderer/);
});
