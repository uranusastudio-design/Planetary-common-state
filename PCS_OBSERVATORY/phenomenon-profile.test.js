const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Core = require("./research-workspace.js");

async function parse(title, text, extra = {}) {
  const artifact = await Core.normalizeTextArtifact({ title, text, source: "PDF UPLOAD", provenance: { method: "PARSER", filename: `${title}.pdf` }, ...extra });
  // Historical V1 fixture coverage only. Production no longer calls this
  // classifier; production V2 coverage lives in pcs-production-unification.test.js.
  const evidence = [];
  const phenomena = Core.buildPhenomenonProfiles(artifact).map((profile, profileIndex) => {
    const mapped = { ...profile };
    const addEvidence = (sources, key) => (sources || []).map((source, sourceIndex) => {
      const id = `legacy-evidence-${profileIndex}-${key}-${sourceIndex}`;
      evidence.push({ id, artifactId: artifact.id, originalText: source.originalText || source.context || null });
      return id;
    });
    ["phenomenon_type", "carrier_type", "spatial_domain", "geometry", "field_type", "flow_type", "boundary_type", "dimensionality", "scale", "temporal_behavior", "state_transition", "observable_variables", "mapping_target", "representation", "data_availability"].forEach((field) => {
      if (profile[field]) mapped[field] = { ...profile[field], evidenceIds: addEvidence(profile[field].evidence, field) };
    });
    mapped.components = (profile.components || []).map((component, index) => ({ ...component, evidenceIds: addEvidence(component.evidence, `component-${index}`) }));
    mapped.evidenceIds = [...new Set(Object.values(mapped).flatMap((entry) => entry?.evidenceIds || []).concat(mapped.components.flatMap((entry) => entry.evidenceIds)))];
    return mapped;
  });
  const graph = { artifact: { id: artifact.id }, phenomena, evidence };
  return { artifact, graph, phenomena };
}

const millenniumExcerpt = `
### 3.2 Navier-Stokes: Claude-Louis Navier & George Stokes
The Navier-Stokes equation describes fluid flow. The problem asks whether these solutions always exist smoothly, or if they can develop singularities (discontinuities).
Navier-Stokes equation describes smooth, laminar flow of fluids.
Exactly what Navier-Stokes describes: the transition from smooth to turbulent flow.

### 3.3 Riemann Hypothesis: Bernhard Riemann
Paraphrased: Does randomness conceal hidden order?
The hypothesis concerns hidden order in apparent randomness.
The relationship between apparent randomness and hidden order is discussed as an interpretive mapping. The source also describes chaotic, disordered reproduction.

### 3.5 Hodge Conjecture
Paraphrased: Do global geometry and local geometry correspond?
The conjecture asks: Does local geometry correspond to global topology?

### 3.7 Poincaré Conjecture
Is the three-dimensional sphere the only simply connected three-dimensional closed manifold?
The conjecture asks: Does the global structure (topology) determine local properties (geometry)?
The source maps topology changes to identity changes as an interpretive claim.
`;

test("real manuscript excerpt produces multiple evidence-backed phenomenon grammars", async () => {
  const { phenomena } = await parse("The Millennium Problems as Coded Records of Creator Pathophysiology", millenniumExcerpt);
  const byLabel = new Map(phenomena.map((profile) => [profile.label, profile]));
  assert.equal(byLabel.get("Navier–Stokes").renderer_type, "FLOW");
  assert.equal(byLabel.get("Riemann").renderer_type, "STATE_SPACE");
  assert.equal(byLabel.get("Hodge").renderer_type, "SURFACE");
  assert.equal(byLabel.get("Poincaré").renderer_type, "SURFACE");
  assert.equal(new Set(phenomena.map((profile) => profile.renderer_type)).size, 3);
  assert.ok(phenomena.every((profile) => profile.evidenceIds.length > 0));
});

test("sphere and topology carrier detection require literal source terminology", async () => {
  const { phenomena } = await parse("Topology paper", "1. Poincaré Conjecture\nThe source studies a three-dimensional sphere as a simply connected closed space. Global topology and local geometry are compared.");
  assert.equal(phenomena[0].phenomenon_type.value, "LOCAL_GLOBAL_GEOMETRY");
  assert.equal(phenomena[0].carrier_type.value, "SPHERE");
  assert.equal(phenomena[0].renderer_type, "SURFACE");
});

test("flow and vector field selection distinguish scalar flow from directional quantities", async () => {
  const flow = await parse("Fluid smoothness", "1. Flow domain\nFluid flow remains smooth before an instability and singularity transition.");
  assert.equal(flow.phenomena[0].renderer_type, "FLOW");
  const vector = await parse("Velocity field", "1. Flow domain\nThe fluid flow is represented by an explicit velocity vector field and directional transport flux.");
  assert.equal(vector.phenomena[0].renderer_type, "VECTOR_FIELD");
  assert.equal(vector.phenomena[0].field_type.value, "VECTOR");
});

test("trajectory, wave, and layered shell select different deterministic renderers", async () => {
  const trajectory = await parse("Orbit study", "1. Orbital trajectory\nThe measured object follows an explicit orbital path and trajectory through the domain.");
  const wave = await parse("Wave study", "1. Oscillation\nThe source describes a periodic wave oscillation with wavelength and frequency.");
  const shell = await parse("Atmospheric layers", "1. Layered atmosphere\nThe layered atmosphere contains the troposphere and stratosphere as explicit atmospheric layers around Earth.");
  assert.equal(trajectory.phenomena[0].renderer_type, "TRAJECTORY");
  assert.equal(wave.phenomena[0].renderer_type, "WAVE");
  assert.equal(shell.phenomena[0].renderer_type, "LAYERED_SHELL");
});

test("Earth eligibility and empirical representation remain evidence-backed", async () => {
  const result = await parse("Atmospheric observations", "1. Observations\nSatellite observations of Earth provide observational data for the atmospheric temperature field and pressure distribution.");
  const profile = result.phenomena[0];
  assert.equal(profile.renderer_type, "EARTH");
  assert.equal(profile.carrier_type.value, "EARTH");
  assert.equal(profile.representation.value, "EMPIRICAL");
  assert.equal(Core.isEarthMappingEligible(profile), true);
  assert.ok(profile.mapping_target.evidenceIds.length);
  const userEligible = await parse("Mapped flow", "1. Flow domain\nThe source describes fluid flow in a neutral volume that may be mapped to Earth for comparison.");
  const neutralProfile = userEligible.phenomena[0];
  assert.equal(neutralProfile.carrier_type.value, "VOLUME");
  assert.equal(Core.isEarthMappingEligible(neutralProfile), true);
  assert.equal(Core.selectPhenomenonRenderer(neutralProfile, { userEarthMapping: true }), "EARTH");
});

test("conceptual source descriptions never fabricate spatial data", async () => {
  const result = await parse("Conceptual climate statement", "1. Climate concept\nThe paper says Earth atmospheric temperature increased, but it provides no spatial dataset or numerical field.");
  const profile = result.phenomena[0];
  assert.equal(profile.representation.value, "SOURCE-DESCRIBED / CONCEPTUAL");
  assert.equal(profile.data_availability.value, "NO RENDERABLE SPATIAL DATA");
  assert.doesNotMatch(JSON.stringify(profile), /fabricated value|synthetic measurement/i);
});

test("insufficient phenomenon structure truthfully returns no profile", async () => {
  const result = await parse("Abstract theorem", "Theorem 1. Every finite group in this statement has the stated abstract property.\nProof. The result follows from the definition.");
  assert.deepEqual(result.phenomena, []);
  assert.equal(Core.selectPhenomenonRenderer(null), "UNAVAILABLE");
});

test("all phenomenon fields and components preserve graph evidence identity", async () => {
  const { graph } = await parse("Fluid evidence", "1. Flow domain\nFluid flow changes from smooth flow to turbulent flow near an explicit singularity boundary.");
  const profile = graph.phenomena[0];
  const evidenceIds = new Set(graph.evidence.map((item) => item.id));
  assert.ok(profile.evidenceIds.length > 0);
  assert.ok(profile.evidenceIds.every((id) => evidenceIds.has(id)));
  assert.ok(profile.components.length >= 3);
  assert.ok(profile.components.every((component) => component.evidenceIds.length && component.evidenceIds.every((id) => evidenceIds.has(id))));
  const artifactIds = new Set(profile.evidenceIds.map((id) => graph.evidence.find((item) => item.id === id).artifactId));
  assert.deepEqual([...artifactIds], [graph.artifact.id]);
});

test("Phenomenon UI exposes only implemented views and scientific state labels", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
  assert.match(html, /value="Structure"/);
  assert.match(html, /value="Phenomenon"/);
  assert.match(html, /value="Comparison"/);
  assert.match(html, /mapping-phenomenon-carrier/);
  assert.match(html, /CONCEPTUAL EARTH VIEW/);
  ["FLOW", "VECTOR_FIELD", "SURFACE", "STATE_SPACE", "EARTH", "LAYERED_SHELL", "FIELD", "WAVE", "TRAJECTORY"].forEach((renderer) => assert.match(runtime, new RegExp(`renderer === "${renderer}"`)));
  assert.match(runtime, /NO PHYSICAL REPRESENTATION WAS INVENTED/);
  assert.match(runtime, /NO FABRICATED VALUES/);
  assert.match(runtime, /CONCEPTUAL SCHEMATIC/);
  assert.match(runtime, /NOT GEOGRAPHIC MAPPING/);
  assert.match(runtime, /NOT SOURCE COORDINATES/);
});

test("Structure and Phenomenon views coordinate only through matching evidence", () => {
  const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
  assert.match(runtime, /linkedEvidenceKeys/);
  assert.match(runtime, /phenomenonEvidenceKeys/);
  assert.match(runtime, /is-cross-linked/);
  assert.match(runtime, /renderEvidence\(\{ label: component\.label/);
});
