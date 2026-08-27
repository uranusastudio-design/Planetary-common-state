/**
 * pcs-dynamic-behavior-profile.test.js — S4 Dynamic Behavior Profile V1 tests
 *
 * Coverage: schema, every behavior family, temporal modes, dynamic domains,
 * directionality, iteration/convergence, and the scientific-safety guards
 * (Hilbert/state ≠ physical motion, vector field ≠ flow, curve ≠ trajectory,
 * parameter/iteration ≠ physical time, mathematical rotation ≠ physical rotation,
 * periodic ≠ physical wave, decrease ≠ dissipation, correlation ≠ causation,
 * S1 layout ≠ direction), plus S3→S4 integration and evidence identity.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  buildPhenomenonProfilesV2,
  BUILT_IN_PHENOMENON_PROFILES,
} from "./pcs-phenomenon-profile.js";

import {
  SCHEMA_VERSION,
  BEHAVIOR_FAMILY,
  TEMPORAL_MODE,
  DYNAMIC_DOMAIN,
  DIRECTIONALITY,
  TRAJECTORY_KIND,
  ROTATION_KIND,
  DRIVER_RELATION,
  MOTION_REQUIREMENT,
  SOURCE_STATUS,
  makeDynamicBehaviorProfileV1,
  makeStateTransition,
  makeDriverResponse,
  buildDynamicBehaviorProfilesV1,
  insufficientBehaviorSummary,
  hasNonPhysicalMotionViolation,
  BUILT_IN_BEHAVIOR_PROFILES,
  QUANTUM_ENTROPY_BEHAVIOR_PROFILES,
} from "./pcs-dynamic-behavior-profile.js";

const src = await readFile(new URL("./pcs-dynamic-behavior-profile.js", import.meta.url), "utf8");

// Helper: build behaviors directly from a text artifact via the real S3→S4 path.
function behaviorsFromText(text, id = "t") {
  const phen = buildPhenomenonProfilesV2({ id, title: "T", text });
  return buildDynamicBehaviorProfilesV1({ id, title: "T", text }, phen);
}
function families(profiles) {
  return profiles.map((p) => p.behavior_family.value);
}

// ── Schema / vocabulary ───────────────────────────────────────────────────────

test("SCHEMA_VERSION is pcs-dynamic-behavior-profile-v1", () => {
  assert.equal(SCHEMA_VERSION, "pcs-dynamic-behavior-profile-v1");
});

test("BEHAVIOR_FAMILY covers all required families", () => {
  for (const f of ["STATIC", "TRANSLATION", "TRAJECTORY", "ROTATION", "OSCILLATION",
    "PROPAGATION", "ADVECTION", "CIRCULATION", "DIFFUSION", "DEFORMATION",
    "ACCUMULATION", "DISSIPATION", "TRANSITION", "ITERATION", "CONVERGENCE",
    "DIVERGENCE", "EQUILIBRATION", "GROWTH", "DECAY", "FLUCTUATION",
    "COUPLED_EVOLUTION", "UNKNOWN"]) {
    assert.equal(BEHAVIOR_FAMILY[f], f, `missing family ${f}`);
  }
});

test("TEMPORAL_MODE and DYNAMIC_DOMAIN cover required values", () => {
  for (const m of ["STATIC", "TIME_DEPENDENT", "DISCRETE_TIME", "CONTINUOUS_TIME",
    "ITERATIVE", "PARAMETER_DEPENDENT", "SEQUENTIAL", "EVENT_DRIVEN",
    "TRANSITIONAL", "PERIODIC", "STOCHASTIC", "UNKNOWN"])
    assert.equal(TEMPORAL_MODE[m], m);
  for (const d of ["PHYSICAL_SPACE", "STATE_SPACE", "PHASE_SPACE", "HILBERT_SPACE",
    "PARAMETER_SPACE", "CONFIGURATION_SPACE", "STATISTICAL_SPACE",
    "ABSTRACT_DOMAIN", "UNKNOWN"])
    assert.equal(DYNAMIC_DOMAIN[d], d);
});

test("makeDynamicBehaviorProfileV1 freezes and normalizes fields", () => {
  const p = makeDynamicBehaviorProfileV1({
    artifact_id: "a", behavior_id: "b",
    behavior_family: BEHAVIOR_FAMILY.STATIC,
    dynamic_domain: DYNAMIC_DOMAIN.UNKNOWN,
    directionality: DIRECTIONALITY.UNDIRECTED,
    source_status: SOURCE_STATUS.UNKNOWN,
    confidence_status: "x",
  });
  assert.equal(p.schema_version, SCHEMA_VERSION);
  assert.equal(p.behavior_family.value, "STATIC");
  assert.equal(Object.isFrozen(p), true);
  assert.equal(Object.isFrozen(p.temporal_mode), true);
});

test("makeStateTransition and makeDriverResponse retain evidence", () => {
  const st = makeStateTransition({ from_state: "A", to_state: "B", evidenceRef: "e" });
  assert.equal(st.from_state, "A");
  assert.equal(st.to_state, "B");
  const dr = makeDriverResponse({ driver: "grad", response: "flow", relation: DRIVER_RELATION.CAUSAL });
  assert.equal(dr.relation, "CAUSAL");
});

// ── Behavior-family detection ─────────────────────────────────────────────────

test("STATIC detected from steady-state text with no dynamics", () => {
  const p = behaviorsFromText("We study the steady-state temperature field. It is time-independent and stationary.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.STATIC), JSON.stringify(families(p)));
});

test("TRAJECTORY detected from raindrop path", () => {
  const p = behaviorsFromText("Each raindrop follows a path through the physical three-dimensional space with velocity v(t).");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.TRAJECTORY));
});

test("ROTATION detected from angular velocity", () => {
  const p = behaviorsFromText("The rigid body rotates with angular velocity ω about a physical axis; spinning is observed.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.ROTATION));
});

test("OSCILLATION detected from oscillatory motion", () => {
  const p = behaviorsFromText("The system exhibits oscillatory motion, a harmonic oscillator with period T.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.OSCILLATION));
});

test("PROPAGATION detected from travelling wave", () => {
  const p = behaviorsFromText("A travelling wave propagates; the dispersion relation is derived. Wave propagation in space.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.PROPAGATION));
});

test("ADVECTION and CIRCULATION detected", () => {
  const a = behaviorsFromText("Heat is transported by advection in the fluid flow with velocity field over coordinates.");
  assert.ok(families(a).includes(BEHAVIOR_FAMILY.ADVECTION));
  const c = behaviorsFromText("The ocean circulation forms an overturning convective cell (fluid flow).");
  assert.ok(families(c).includes(BEHAVIOR_FAMILY.CIRCULATION));
});

test("DIFFUSION detected", () => {
  const p = behaviorsFromText("Concentration gradient drives diffusion; the tracer diffuses over space and time.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.DIFFUSION));
});

test("DEFORMATION detected from strain and bending", () => {
  const p = behaviorsFromText("The wing undergoes deformation: bending and stretching under strain (wing deformation).");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.DEFORMATION));
});

test("ACCUMULATION and DISSIPATION detected", () => {
  const a = behaviorsFromText("Rain collection leads to accumulation and build-up of water over time.");
  assert.ok(families(a).includes(BEHAVIOR_FAMILY.ACCUMULATION));
  const d = behaviorsFromText("Energy is lost through viscous dissipation; the flow shows energy dissipation.");
  assert.ok(families(d).includes(BEHAVIOR_FAMILY.DISSIPATION));
});

test("TRANSITION detected from phase transition", () => {
  const p = behaviorsFromText("The flow transitions from laminar-to-turbulent at the onset of instability (phase transition).");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.TRANSITION));
});

test("ITERATION and CONVERGENCE detected from mathematical text", () => {
  const p = behaviorsFromText("By iteration ρ₀ → ρ₁ → ρ₂ the sequence converges to a limit via the central limit theorem in Hilbert space.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.ITERATION));
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.CONVERGENCE));
});

test("DIVERGENCE detected from blow-up", () => {
  const p = behaviorsFromText("A finite-time singularity forms; the solution exhibits blow-up and grows without bound (singularities).");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.DIVERGENCE));
});

test("EQUILIBRATION detected from relaxation to equilibrium", () => {
  const p = behaviorsFromText("The gas thermalizes; relaxation to equilibrium (hydrostatic balance) is observed.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.EQUILIBRATION));
});

test("GROWTH and DECAY detected separately", () => {
  const g = behaviorsFromText("The instability shows exponential growth with a growth rate; amplification over time (singularities).");
  assert.ok(families(g).includes(BEHAVIOR_FAMILY.GROWTH));
  const d = behaviorsFromText("The perturbation shows exponential decay; damped oscillation with a decay rate.");
  assert.ok(families(d).includes(BEHAVIOR_FAMILY.DECAY));
});

test("FLUCTUATION detected from stochastic forcing", () => {
  const p = behaviorsFromText("Random fluctuations arise from stochastic forcing; noise-driven variance in the diffusion process.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.FLUCTUATION));
});

test("COUPLED_EVOLUTION detected from feedback loop", () => {
  const p = behaviorsFromText("Temperature field and wind flow form a coupled evolution through a feedback loop of interacting fields.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.COUPLED_EVOLUTION));
});

// ── UNKNOWN / STATIC fallbacks ────────────────────────────────────────────────

test("No phenomenon signal yields UNKNOWN behavior (never fabricated)", () => {
  const p = behaviorsFromText("Let G be a finite group and H a normal subgroup with index k.");
  assert.equal(p.length, 1);
  assert.equal(p[0].behavior_family.value, BEHAVIOR_FAMILY.UNKNOWN);
  assert.equal(insufficientBehaviorSummary(p).startsWith("DYNAMIC BEHAVIOR UNAVAILABLE"), true);
});

// ── Temporal modes ────────────────────────────────────────────────────────────

test("Temporal modes are multi-valued and not collapsed to TIME_DEPENDENT", () => {
  const p = behaviorsFromText("By iteration the sequence x_n converges; discrete-time step n successive approximation in Hilbert space.");
  const modes = p[0].temporal_mode;
  assert.ok(modes.includes(TEMPORAL_MODE.ITERATIVE));
  assert.ok(modes.includes(TEMPORAL_MODE.DISCRETE_TIME) || modes.includes(TEMPORAL_MODE.SEQUENTIAL));
  assert.ok(!modes.includes(TEMPORAL_MODE.TIME_DEPENDENT) || modes.length > 1);
});

// ── Dynamic domain safety ─────────────────────────────────────────────────────

test("Hilbert-space evolution has HILBERT_SPACE domain, never PHYSICAL_SPACE", () => {
  const p = behaviorsFromText("The quantum state evolves in a Hilbert space by iteration; entropy converges to a limit.");
  for (const b of p) assert.notEqual(b.dynamic_domain.value, DYNAMIC_DOMAIN.PHYSICAL_SPACE);
  assert.ok(p.some((b) => b.dynamic_domain.value === DYNAMIC_DOMAIN.HILBERT_SPACE));
});

// ── SAFETY: Hilbert evolution ≠ physical trajectory ───────────────────────────

test("Hilbert-space iteration never yields a PHYSICAL_TRAJECTORY", () => {
  const p = behaviorsFromText("In Hilbert space the wavefunction trajectory follows a path by iteration ρ₀ → ρ₁ → ρ₂.");
  for (const b of p) {
    assert.notEqual(b.trajectory_kind, TRAJECTORY_KIND.PHYSICAL_TRAJECTORY);
  }
  assert.equal(hasNonPhysicalMotionViolation(p), false);
});

// ── SAFETY: vector field ≠ automatically flow ─────────────────────────────────

test("A vector field alone does not produce ADVECTION/CIRCULATION physical flow", () => {
  const p = behaviorsFromText("We consider a vector field F defined on the domain. Its curl and divergence are computed.");
  assert.ok(!families(p).includes(BEHAVIOR_FAMILY.ADVECTION));
  assert.ok(!families(p).includes(BEHAVIOR_FAMILY.CIRCULATION));
});

// ── SAFETY: curve ≠ automatically physical trajectory ─────────────────────────

test("A geometric curve in physical space without motion evidence is GEOMETRIC_CURVE", () => {
  const p = behaviorsFromText("The raindrop path is a smooth curve in the spatial domain ℝ³; its geometry is analysed. path of the drop.");
  const traj = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.TRAJECTORY);
  assert.ok(traj, "expected a trajectory behavior");
  assert.notEqual(traj.trajectory_kind, TRAJECTORY_KIND.PHYSICAL_TRAJECTORY);
});

// ── SAFETY: parameter change ≠ physical time ──────────────────────────────────

test("Parameter dependence is PARAMETER_DEPENDENT, not blindly TIME_DEPENDENT", () => {
  const p = behaviorsFromText("The steady solution varies with the parameter λ ∈ [0,1]; a parameter sweep is performed. Bifurcation at onset.");
  const modes = p[0].temporal_mode;
  assert.ok(modes.includes(TEMPORAL_MODE.PARAMETER_DEPENDENT) || modes.includes(TEMPORAL_MODE.TRANSITIONAL));
});

// ── SAFETY: iteration ≠ physical time ─────────────────────────────────────────

test("Iteration index is ITERATIVE/DISCRETE, not continuous physical time", () => {
  const p = behaviorsFromText("Successive approximation by iteration; the nth iterate x_n in state space converges to a fixed point.");
  const it = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.ITERATION);
  assert.ok(it);
  assert.ok(it.temporal_mode.includes(TEMPORAL_MODE.ITERATIVE));
  assert.notEqual(it.dynamic_domain.value, DYNAMIC_DOMAIN.PHYSICAL_SPACE);
});

// ── SAFETY: mathematical rotation ≠ physical rotation ─────────────────────────

test("State-space rotation is not PHYSICAL_ROTATION", () => {
  const p = behaviorsFromText("A rotation acts on the quantum state in Hilbert space; the state rotates under the unitary.");
  const rot = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.ROTATION);
  assert.ok(rot);
  assert.notEqual(rot.rotation_kind, ROTATION_KIND.PHYSICAL_ROTATION);
});

// ── SAFETY: periodic equation ≠ physical wave ─────────────────────────────────

test("A periodic equation without physical wave evidence does not assert PROPAGATION physical space", () => {
  const p = behaviorsFromText("The solution is periodic with period T (oscillatory) in an abstract function space.");
  const prop = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.PROPAGATION);
  // No propagation should be asserted from periodicity alone
  assert.ok(!prop || prop.dynamic_domain.value !== DYNAMIC_DOMAIN.PHYSICAL_SPACE);
});

// ── SAFETY: decrease ≠ energy dissipation (needs explicit dissipation evidence) ─

test("A plain mathematical decay is DECAY, not automatically physical DISSIPATION", () => {
  const p = behaviorsFromText("The metric shows exponential decay of the residual with a decay rate in state space.");
  assert.ok(families(p).includes(BEHAVIOR_FAMILY.DECAY));
  assert.ok(!families(p).includes(BEHAVIOR_FAMILY.DISSIPATION));
});

// ── SAFETY: correlation ≠ causation ───────────────────────────────────────────

test("Association is preserved as ASSOCIATION, not upgraded to CAUSAL", () => {
  const dr = makeDriverResponse({ driver: "x", response: "y", relation: DRIVER_RELATION.ASSOCIATION });
  assert.equal(dr.relation, DRIVER_RELATION.ASSOCIATION);
  assert.notEqual(dr.relation, DRIVER_RELATION.CAUSAL);
});

// ── SAFETY: S1 layout ≠ dynamic direction ─────────────────────────────────────

test("Directionality is never derived from graph node ordering", () => {
  // Direction comes only from behavior semantics + domain; source code must not
  // read graph node/edge layout to decide direction.
  assert.doesNotMatch(src, /directionality[\s\S]{0,80}(?:node|edge)\.(x|y|position|layout)/i);
});

// ── Iteration / convergence detail ────────────────────────────────────────────

test("CONVERGENCE stores a convergence target when the source supports it", () => {
  const p = behaviorsFromText("The iteration converges to a Gaussian limiting distribution via the central limit theorem in Hilbert space.");
  const conv = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.CONVERGENCE);
  assert.ok(conv);
  assert.ok(conv.convergence_target && conv.convergence_target.length > 0);
});

// ── Multiple behaviors + evidence identity ────────────────────────────────────

test("A multi-behavior paper keeps separate behaviors each with evidence", () => {
  const text = "The temperature field is advected by the wind flow; a coupled evolution with diffusion and radiative dissipation over time.";
  const p = behaviorsFromText(text);
  const fams = families(p);
  assert.ok(fams.length >= 2, JSON.stringify(fams));
  for (const b of p) {
    if (b.behavior_family.value !== BEHAVIOR_FAMILY.UNKNOWN &&
        b.behavior_family.value !== BEHAVIOR_FAMILY.STATIC) {
      assert.ok(b.evidence_refs.length > 0, `no evidence for ${b.behavior_family.value}`);
    }
  }
});

test("Behavior chain is captured from an arrow sequence", () => {
  const p = behaviorsFromText("The state evolves by iteration ρ₀ → ρ₁ → ρ₂ → ρ₃ and converges in Hilbert space.");
  assert.ok(p.some((b) => b.behavior_chain.length >= 3));
});

// ── Observable + motion requirements ──────────────────────────────────────────

test("Observable and motion requirements are attached per family", () => {
  const p = behaviorsFromText("The tracer diffuses over space and time via a concentration gradient (diffusion).");
  const diff = p.find((b) => b.behavior_family.value === BEHAVIOR_FAMILY.DIFFUSION);
  assert.ok(diff);
  assert.ok(diff.observable_requirements.length > 0);
  assert.ok(diff.renderer_motion_requirements.includes(MOTION_REQUIREMENT.FIELD_EVOLUTION));
});

test("Motion requirements are only requirement tokens, never AVAILABLE flags", () => {
  assert.doesNotMatch(src, /renderer_motion_requirements[\s\S]{0,60}\bAVAILABLE\b/);
});

// ── S3 → S4 production integration + identity ─────────────────────────────────

test("S4 consumes S3 phenomenon identity (source_phenomenon_id linked)", () => {
  const phen = BUILT_IN_PHENOMENON_PROFILES["kakeya-rain-field-v1"];
  const behaviors = buildDynamicBehaviorProfilesV1(
    { id: "kakeya-rain-field-v1", title: "Kakeya Rain Field", text: "raindrops follow a path and are advected by the directional flow field over time" },
    phen
  );
  const linked = behaviors.filter((b) => b.source_phenomenon_id);
  assert.ok(linked.length > 0, "at least one behavior links to a phenomenon id");
  const phenIds = new Set(phen.map((p) => p.phenomenon_id));
  for (const b of linked) assert.ok(phenIds.has(b.source_phenomenon_id), `unlinked id ${b.source_phenomenon_id}`);
});

test("Artifact isolation: built-in behavior arrays differ per artifact", () => {
  assert.notEqual(
    BUILT_IN_BEHAVIOR_PROFILES["kakeya-rain-field-v1"],
    BUILT_IN_BEHAVIOR_PROFILES["quantum-entropy-clt"]
  );
  for (const b of BUILT_IN_BEHAVIOR_PROFILES["kakeya-rain-field-v1"])
    assert.equal(b.artifact_id, "kakeya-rain-field-v1");
});

// ── Quantum no-fake-motion acceptance (curated real-artifact reference) ────────

test("Quantum entropy artifact expresses iteration/convergence, no physical motion", () => {
  const p = QUANTUM_ENTROPY_BEHAVIOR_PROFILES;
  const fams = p.map((b) => b.behavior_family.value);
  assert.ok(fams.includes(BEHAVIOR_FAMILY.ITERATION));
  assert.ok(fams.includes(BEHAVIOR_FAMILY.CONVERGENCE));
  assert.equal(hasNonPhysicalMotionViolation(p), false);
  for (const b of p) {
    assert.notEqual(b.trajectory_kind, TRAJECTORY_KIND.PHYSICAL_TRAJECTORY);
    assert.notEqual(b.rotation_kind, ROTATION_KIND.PHYSICAL_ROTATION);
  }
});

// ── 3D/4D/5D semantic dimension safety ────────────────────────────────────────

test("dimension_roles are source-defined and default to empty (no assumed XYZ+t)", () => {
  const p = makeDynamicBehaviorProfileV1({
    artifact_id: "a", behavior_id: "b",
    behavior_family: BEHAVIOR_FAMILY.STATIC,
    dynamic_domain: DYNAMIC_DOMAIN.UNKNOWN,
    directionality: DIRECTIONALITY.UNDIRECTED,
    source_status: SOURCE_STATUS.UNKNOWN,
    confidence_status: "x",
  });
  assert.deepEqual(p.dimension_roles, []);
  // Source must not hardcode "4D = XYZ + time"
  assert.doesNotMatch(src, /4D\s*=\s*XYZ\s*\+\s*time/i);
});

// ── No visual guessing ────────────────────────────────────────────────────────

test("S4 source contains no fake animation / particle rendering primitives", () => {
  assert.doesNotMatch(src, /requestAnimationFrame|new\s+Particle|drawArrow|animate\s*\(/);
});
