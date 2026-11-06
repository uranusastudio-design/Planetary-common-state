/**
 * pcs-math-profile.js — Mathematical Representation Profile V1
 *
 * Identifies mathematical objects, spaces, dimensions, geometry,
 * transformations, topology, and renderer capability for a research artifact.
 *
 * Scientific integrity rules:
 *  - Dimensions must have source evidence; UNKNOWN is valid.
 *  - Coordinates must come from source data, canonical definitions,
 *    or explicit user mapping — never invented.
 *  - Canonical geometry is labeled CANONICAL, never as measurement data.
 *  - NOT_RENDERABLE_FROM_SOURCE beats fabricating a surface.
 */

// ── Vocabulary constants ─────────────────────────────────────────────────────

export const OBJECT_TYPE = Object.freeze({
  SPHERE: "SPHERE",
  BALL: "BALL",
  SURFACE: "SURFACE",
  MANIFOLD: "MANIFOLD",
  VOLUME: "VOLUME",
  COORDINATE_SPACE_3D: "3D_COORDINATE_SPACE",
  STATE_SPACE_3D: "3D_STATE_SPACE",
  PARAMETER_SPACE_3D: "3D_PARAMETER_SPACE",
  TRAJECTORY_3D: "3D_TRAJECTORY",
  VECTOR_FIELD_3D: "3D_VECTOR_FIELD",
  CURVE: "CURVE",
  POINT_SET: "POINT_SET",
  SCALAR_FIELD: "SCALAR_FIELD",
  FUNCTION: "FUNCTION",
  MATRIX: "MATRIX",
  MATHEMATICAL_PLANE: "MATHEMATICAL_PLANE",
  PHASE_SPACE: "PHASE_SPACE",
  ITERATION_SYSTEM: "ITERATION_SYSTEM",
});

export const SPACE_TYPE = Object.freeze({
  EUCLIDEAN: "EUCLIDEAN",
  PROJECTIVE: "PROJECTIVE",
  STATE_SPACE: "STATE_SPACE",
  PHASE_SPACE: "PHASE_SPACE",
  PARAMETER_SPACE: "PARAMETER_SPACE",
  PRODUCT_SPACE: "PRODUCT_SPACE",
  SPHERE_SURFACE: "SPHERE_SURFACE",
});

export const DIM_STATUS = Object.freeze({
  SOURCE_DEFINED: "SOURCE_DEFINED",
  CANONICAL: "CANONICAL",
  UNKNOWN: "UNKNOWN",
  NOT_RENDERABLE: "NOT_RENDERABLE",
});

export const RENDERER_CAPABILITY = Object.freeze({
  AVAILABLE: "AVAILABLE",
  PROTOTYPE: "PROTOTYPE",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
  NOT_RENDERABLE_FROM_SOURCE: "NOT_RENDERABLE_FROM_SOURCE",
});

export const ENCODING = Object.freeze({
  POSITION: "POSITION",
  SLICE: "SLICE",
  COLOR: "COLOR",
  OPACITY: "OPACITY",
  SIZE: "SIZE",
  LAYER: "LAYER",
  ANIMATION: "ANIMATION",
  PARAMETER_SLIDER: "PARAMETER_SLIDER",
});

export const D4_TYPE = Object.freeze({
  TIME: "TIME",
  PARAMETER: "PARAMETER",
  STATE_VARIABLE: "STATE_VARIABLE",
});

// ── Dimension descriptor factory ─────────────────────────────────────────────

/**
 * Create a Dimension descriptor.
 * All fields are required to be explicit; pass UNKNOWN strings where unknown.
 */
export function makeDimension({
  id,
  index,
  symbol,
  label,
  meaning,
  unit,
  domain,
  evidenceRef,
  sourceStatus,
  d4Type = null,
}) {
  return Object.freeze({
    id: String(id),
    index: Number(index),
    symbol: String(symbol),
    label: String(label),
    meaning: String(meaning),
    unit: String(unit),
    domain: String(domain),
    evidenceRef: String(evidenceRef),
    sourceStatus: sourceStatus in DIM_STATUS ? sourceStatus : DIM_STATUS.UNKNOWN,
    d4Type: d4Type !== null && d4Type in D4_TYPE ? d4Type : null,
  });
}

// ── Mathematical object descriptor factory ────────────────────────────────────

export function makeMathObject({
  type,
  label,
  evidenceRef,
  representationType,
  sourceStatus,
  geometry = null,
}) {
  // `geometry` is the artifact's own data for this object — waypoints for a
  // trajectory, for example. The renderer draws what the artifact supplies
  // and invents nothing: before this field existed, the generic 3D renderer
  // carried one paper's example waypoints and gave them to every trajectory.
  const frozenGeometry = geometry
    ? Object.freeze(Object.fromEntries(Object.entries(geometry).map(([k, v]) => [
      k, Array.isArray(v) ? Object.freeze(v.map((row) => (Array.isArray(row) ? Object.freeze([...row]) : row))) : v,
    ])))
    : null;
  return Object.freeze({
    type: String(type),
    label: String(label),
    evidenceRef: String(evidenceRef),
    representationType: String(representationType),
    sourceStatus: sourceStatus in DIM_STATUS ? sourceStatus : DIM_STATUS.UNKNOWN,
    geometry: frozenGeometry,
  });
}

/**
 * The source-space line a projection shows, derived from what the artifact
 * declares. The renderer does not decide how many dimensions an artifact has.
 *
 * A declared dimensionality that disagrees with the axes the artifact defines
 * is reported as a mismatch rather than resolved either way. Before this, a
 * profile declaring 5 with four axes matched neither of the renderer's two
 * hard-coded cases and the line was silently omitted.
 */
export function sourceSpaceLabel(profile) {
  const declared = Number(profile?.geometry?.dimensionality ?? 0);
  const defined = profile?.dimensions?.length ?? 0;
  if (declared && defined && declared !== defined) {
    return `DIMENSIONALITY MISMATCH — declared ${declared}D, ${defined} axes defined`;
  }
  const n = defined || declared;
  if (n > 3) return `${n}D SOURCE SPACE — 3D PROJECTION`;
  if (n === 3) return "3D SOURCE SPACE";
  return null;
}

// ── MathematicalRepresentationProfile factory ────────────────────────────────

/**
 * A complete profile for one research artifact.
 *
 * @param {object} p
 * @param {string}   p.id            — artifact identifier
 * @param {string}   p.label         — human label
 * @param {object}   p.geometry      — { dimensionality, spaces[], topology }
 * @param {object[]} p.dimensions    — makeDimension() descriptors (ordered)
 * @param {object[]} p.objects       — makeMathObject() descriptors
 * @param {object}   p.quantities    — { symbols: { name: { symbol, unit, meaning } } }
 * @param {object}   p.dynamics      — { hasTrajectories, hasVectorField, hasTimeEvolution }
 * @param {object[]} p.transformations
 * @param {object}   p.rendererCapability — { [OBJECT_TYPE]: RENDERER_CAPABILITY }
 * @param {string[]} p.evidenceRefs
 * @param {string}   p.insufficientDataMessage — filled when data prevents rendering
 */
export function makeProfile(p) {
  const dim = p.geometry?.dimensionality ?? 0;
  return Object.freeze({
    id: String(p.id),
    label: String(p.label),
    geometry: Object.freeze({
      dimensionality: Number(dim),
      spaces: Object.freeze([...(p.geometry?.spaces ?? [])]),
      topology: String(p.geometry?.topology ?? "UNKNOWN"),
    }),
    dimensions: Object.freeze([...(p.dimensions ?? [])]),
    objects: Object.freeze([...(p.objects ?? [])]),
    quantities: Object.freeze(p.quantities ?? {}),
    dynamics: Object.freeze(p.dynamics ?? {}),
    transformations: Object.freeze([...(p.transformations ?? [])]),
    rendererCapability: Object.freeze({ ...(p.rendererCapability ?? {}) }),
    evidenceRefs: Object.freeze([...(p.evidenceRefs ?? [])]),
    insufficientDataMessage: p.insufficientDataMessage
      ? String(p.insufficientDataMessage)
      : null,
  });
}

// ── nD-ready dimension mapping ───────────────────────────────────────────────

/**
 * DimensionMapping assigns source dimensions to visible channels.
 *
 * dimensions[]:        all N dimensions from profile
 * visibleAxes[3]:      indices into dimensions[] for X, Y, Z
 * encodedDimensions[]: [{dimIndex, encoding}] for remaining dims
 */
export class DimensionMapping {
  constructor(profile) {
    const n = profile.dimensions.length;
    this.profile = profile;
    this.dimensions = profile.dimensions;
    this.visibleAxes = [0, Math.min(1, n - 1), Math.min(2, n - 1)].map(Number);
    this.encodedDimensions = [];
    for (let i = 3; i < n; i++) {
      const dim = profile.dimensions[i];
      let enc = ENCODING.SLICE;
      if (i === 3) enc = dim.d4Type === D4_TYPE.TIME ? ENCODING.ANIMATION : ENCODING.PARAMETER_SLIDER;
      if (i === 4) enc = ENCODING.COLOR;
      if (i >= 5) enc = ENCODING.OPACITY;
      this.encodedDimensions.push({ dimIndex: i, encoding: enc });
    }
  }

  /** Swap which source dimension is on the X/Y/Z axis. */
  setAxisDimension(axis, dimIndex) {
    if (axis < 0 || axis > 2) throw new RangeError("axis must be 0, 1, or 2");
    if (dimIndex < 0 || dimIndex >= this.dimensions.length)
      throw new RangeError("dimIndex out of range");
    this.visibleAxes[axis] = dimIndex;
  }

  /** Change encoding for a non-axis dimension. */
  setEncoding(dimIndex, encoding) {
    const entry = this.encodedDimensions.find((e) => e.dimIndex === dimIndex);
    if (!entry) throw new RangeError("dimension is not encoded (may be a visible axis)");
    if (!(Object.values(ENCODING).includes(encoding)))
      throw new TypeError("unknown encoding");
    entry.encoding = encoding;
  }

  /** True when the profile has enough dimensions for genuine nD rendering. */
  canRender3D() { return this.dimensions.length >= 3; }
  canRender4D() { return this.dimensions.length >= 4; }
  canRender5D() { return this.dimensions.length >= 5; }

  /** Return D4 info, or null. */
  get d4() {
    if (this.dimensions.length < 4) return null;
    const dim = this.dimensions[this.encodedDimensions[0]?.dimIndex ?? 3];
    return dim ? { dimension: dim, encoding: this.encodedDimensions[0]?.encoding } : null;
  }

  /** Return D5 info, or null. */
  get d5() {
    if (this.dimensions.length < 5) return null;
    const dim = this.dimensions[this.encodedDimensions[1]?.dimIndex ?? 4];
    return dim ? { dimension: dim, encoding: this.encodedDimensions[1]?.encoding } : null;
  }

  toJSON() {
    return {
      dimensions: this.dimensions.map((d) => ({ id: d.id, symbol: d.symbol, label: d.label })),
      visibleAxes: this.visibleAxes.map((i) => this.dimensions[i]?.id ?? null),
      encodedDimensions: this.encodedDimensions.map((e) => ({
        id: this.dimensions[e.dimIndex]?.id,
        encoding: e.encoding,
      })),
    };
  }
}

// ── Built-in artifact profiles ───────────────────────────────────────────────

/**
 * KAKEYA RAIN FIELD V1
 * Source: "Kakeya and the Rain-Field Analogy" — Alvin Lin (August 2026)
 *
 * 3D (AVAILABLE):  Ω ⊂ ℝ³ spatial domain with trajectories; S² unit sphere.
 * 4D (AVAILABLE):  Ω × [0, T] — spacetime rain field. D4 = t (time) is
 *                  explicitly defined in Sec. 1 and Ch. 4.
 *
 * The paper also defines a five-component residual state (L_dir, L_flow,
 * L_coll, L_struct, L_info; abstract and Ch. 8). That is a separate space, not
 * a fifth coordinate of this one, and it lives in KAKEYA_5D_RESIDUAL_PROFILE.
 *
 * This profile used to declare dimensionality 5 while defining four axes and
 * no five-dimensional space — a leftover from before the residual state was
 * split out. The viewer showed "DIMENSIONALITY 5D" beside "D5: not defined",
 * and because the HUD draws its source-space header only for exactly four or
 * for five-with-five-axes, it drew no header at all.
 */
export const KAKEYA_RAIN_FIELD_PROFILE = makeProfile({
  id: "kakeya-rain-field-v1",
  label: "Kakeya and the Rain-Field Analogy",

  geometry: {
    dimensionality: 4,
    spaces: [
      { type: SPACE_TYPE.EUCLIDEAN, label: "Atmospheric domain Ω ⊂ ℝ³", dim: 3 },
      { type: SPACE_TYPE.SPHERE_SURFACE, label: "Direction sphere S²", dim: 2 },
      { type: SPACE_TYPE.PRODUCT_SPACE, label: "Spacetime Ω × [0,T]", dim: 4 },
    ],
    topology: "BOUNDED_DOMAIN_PLUS_SPHERE",
  },

  dimensions: [
    makeDimension({
      id: "krf-x", index: 0,
      symbol: "x", label: "Spatial x",
      meaning: "Horizontal spatial coordinate in atmospheric domain Ω",
      unit: "m", domain: "Ω ⊂ ℝ",
      evidenceRef: "Ch.1 Definition: Ω ⊂ ℝ³",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "krf-y", index: 1,
      symbol: "y", label: "Spatial y",
      meaning: "Horizontal spatial coordinate in atmospheric domain Ω",
      unit: "m", domain: "Ω ⊂ ℝ",
      evidenceRef: "Ch.1 Definition: Ω ⊂ ℝ³",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "krf-z", index: 2,
      symbol: "z", label: "Spatial z (vertical)",
      meaning: "Vertical spatial coordinate in atmospheric domain Ω",
      unit: "m", domain: "Ω ⊂ ℝ",
      evidenceRef: "Ch.1 Illustrative Example: (0,0,10) m and (0.03,0,9.70) m",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "krf-t", index: 3,
      symbol: "t", label: "Time",
      meaning: "Time coordinate in the rain event interval [0, T]",
      unit: "s", domain: "[0, T]",
      evidenceRef: "Ch.1 Definition: γ_i : [0, T_i] → Ω; Ch.4 dynamic system",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
      d4Type: D4_TYPE.TIME,
    }),
  ],

  objects: [
    makeMathObject({
      type: OBJECT_TYPE.COORDINATE_SPACE_3D,
      label: "Atmospheric domain Ω ⊂ ℝ³",
      evidenceRef: "Ch.1 Definition: 'a finite collection of observed trajectories inside a bounded domain Ω ⊂ ℝ³'",
      representationType: "CANONICAL MATHEMATICAL REPRESENTATION",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeMathObject({
      type: OBJECT_TYPE.SPHERE,
      label: "Direction sphere S²",
      evidenceRef: "Ch.2: 'classical line directions belong naturally to the projective sphere ℝP² = S²/(u ~ −u)'",
      representationType: "CANONICAL MATHEMATICAL REPRESENTATION",
      sourceStatus: DIM_STATUS.CANONICAL,
    }),
    makeMathObject({
      type: OBJECT_TYPE.TRAJECTORY_3D,
      label: "Raindrop trajectory γᵢ : [0,Tᵢ] → Ω",
      evidenceRef: "Ch.1 Formula: γᵢ(t), vᵢ(t) = γ̇ᵢ(t); hypothetical example (0,0,10)→(0.03,0,9.70)",
      representationType: "HYPOTHETICAL SOURCE EXAMPLE — NOT EMPIRICAL MEASUREMENT",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
      // This paper's own example, moved here from the renderer. Normalised by
      // the 10 m starting height, so (0,0,10) → (0,0,1).
      geometry: {
        waypoints: [[0, 0, 1.0], [0.03, 0, 0.97]],
        normalisation: "divided by the 10 m starting height in Ch.1",
      },
    }),
    makeMathObject({
      type: OBJECT_TYPE.STATE_SPACE_3D,
      label: "5-component PCS residual state",
      evidenceRef: "Abstract: '(L_direction, L_flow, L_collection, L_structure, L_information)'",
      representationType: "SOURCE-DEFINED STATE SPACE — COMPONENT VALUES ILLUSTRATIVE ONLY",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
  ],

  quantities: {
    symbols: {
      "C_B": { symbol: "C_B", unit: "[0,1]", meaning: "Collection efficiency of basin B" },
      "L_B": { symbol: "L_B", unit: "[0,1]", meaning: "Uncollected fraction: 1 − C_B" },
      "u_i": { symbol: "uᵢ(t)", unit: "unit vector", meaning: "Oriented trajectory direction: vᵢ/‖vᵢ‖" },
      "T": { symbol: "T", unit: "s", meaning: "Finite time interval of rain event" },
    },
  },

  dynamics: {
    hasTrajectories: true,
    hasVectorField: true,
    hasTimeEvolution: true,
    timeSymbol: "t",
    timeUnit: "s",
    timeDomain: "[0, T]",
  },

  transformations: [
    {
      id: "krf-direction-map",
      label: "Direction mapping: segment [u] ↝ trajectory direction uᵢ(t)",
      evidenceRef: "Ch.2 Mathematical Mapping: 'segment direction [u] ↝ oriented trajectory direction uᵢ(t)'",
      type: "PHENOMENOLOGICAL_ANALOGY",
    },
  ],

  rendererCapability: {
    [OBJECT_TYPE.COORDINATE_SPACE_3D]: RENDERER_CAPABILITY.AVAILABLE,
    [OBJECT_TYPE.SPHERE]: RENDERER_CAPABILITY.AVAILABLE,
    [OBJECT_TYPE.TRAJECTORY_3D]: RENDERER_CAPABILITY.AVAILABLE,
    [OBJECT_TYPE.STATE_SPACE_3D]: RENDERER_CAPABILITY.AVAILABLE,
    [OBJECT_TYPE.VECTOR_FIELD_3D]: RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE,
    [OBJECT_TYPE.MANIFOLD]: RENDERER_CAPABILITY.NOT_IMPLEMENTED,
  },

  evidenceRefs: [
    "Ch.1 Definition: domain Ω ⊂ ℝ³, trajectory γᵢ : [0,Tᵢ] → Ω",
    "Ch.2 Definition: Kakeya set E ⊂ ℝ³, directions on S²/(u~−u)",
    "Ch.4 Event tuple: Xε(t) = (D(t), V(t), Q(t), G, B, O(t))",
    "Abstract: five residual components",
    "Ch.8: PCS Residuals (direction, flow, collection, structure, information)",
  ],

  insufficientDataMessage: null,
});

/**
 * Supplementary Kakeya profile focused on the 5D residual state space.
 * Separate profile so the 5D view can be isolated cleanly.
 */
export const KAKEYA_5D_RESIDUAL_PROFILE = makeProfile({
  id: "kakeya-5d-residual",
  label: "Kakeya — 5D PCS Residual State Space",

  geometry: {
    dimensionality: 5,
    spaces: [
      { type: SPACE_TYPE.STATE_SPACE, label: "5-component residual state [0,1]⁵", dim: 5 },
    ],
    topology: "UNIT_HYPERCUBE",
  },

  dimensions: [
    makeDimension({
      id: "k5-l-dir", index: 0, symbol: "L_dir", label: "Direction residual",
      meaning: "Normalized fraction unresolved in direction component",
      unit: "[0,1]", domain: "[0,1]",
      evidenceRef: "Abstract: five residual components — direction",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "k5-l-flow", index: 1, symbol: "L_flow", label: "Flow residual",
      meaning: "Normalized fraction unresolved in flow/velocity component",
      unit: "[0,1]", domain: "[0,1]",
      evidenceRef: "Abstract: five residual components — flow",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "k5-l-coll", index: 2, symbol: "L_coll", label: "Collection residual",
      meaning: "Normalized uncollected fraction: L_B = 1 − C_B",
      unit: "[0,1]", domain: "[0,1]",
      evidenceRef: "Abstract: five residual components — collection; L_B = 1 − C_B",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
    makeDimension({
      id: "k5-l-struct", index: 3, symbol: "L_struct", label: "Structure residual",
      meaning: "Normalized fraction unresolved in structural descriptors",
      unit: "[0,1]", domain: "[0,1]",
      evidenceRef: "Abstract: five residual components — structure",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
      d4Type: D4_TYPE.STATE_VARIABLE,
    }),
    makeDimension({
      id: "k5-l-info", index: 4, symbol: "L_info", label: "Information residual",
      meaning: "Normalized fraction unresolved in observation quality / information",
      unit: "[0,1]", domain: "[0,1]",
      evidenceRef: "Abstract: five residual components — information",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
  ],

  objects: [
    makeMathObject({
      type: OBJECT_TYPE.STATE_SPACE_3D,
      label: "3D projection of 5D residual state space",
      evidenceRef: "Abstract: five normalized residual components (direction, flow, collection, structure, information)",
      representationType: "5D SOURCE SPACE — 3D PROJECTION",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    }),
  ],

  quantities: {
    symbols: {
      "L_B": { symbol: "L_B", unit: "[0,1]", meaning: "Aggregate uncollected residual" },
    },
  },

  dynamics: { hasTrajectories: false, hasVectorField: false, hasTimeEvolution: false },
  transformations: [],

  rendererCapability: {
    [OBJECT_TYPE.STATE_SPACE_3D]: RENDERER_CAPABILITY.AVAILABLE,
    [OBJECT_TYPE.SPHERE]: RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE,
    [OBJECT_TYPE.TRAJECTORY_3D]: RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE,
  },

  evidenceRefs: [
    "Abstract: 'Five normalized residual components: direction, flow, collection, structure, and information'",
    "Ch.8: PCS Residuals",
  ],

  insufficientDataMessage: null,
});

/** Registry of built-in profiles keyed by id. */
export const BUILT_IN_PROFILES = Object.freeze({
  [KAKEYA_RAIN_FIELD_PROFILE.id]: KAKEYA_RAIN_FIELD_PROFILE,
  [KAKEYA_5D_RESIDUAL_PROFILE.id]: KAKEYA_5D_RESIDUAL_PROFILE,
});

// ── Validation helpers ────────────────────────────────────────────────────────

/** True when profile has enough geometric data to attempt 3D rendering. */
export function canRender3D(profile) {
  const hasCanonicalSphere = profile.objects.some((object) =>
    object.type === OBJECT_TYPE.SPHERE &&
    object.sourceStatus === DIM_STATUS.CANONICAL &&
    profile.rendererCapability[object.type] !== RENDERER_CAPABILITY.NOT_IMPLEMENTED &&
    profile.rendererCapability[object.type] !== RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE
  );
  return profile.dimensions.length >= 3 &&
    !profile.insufficientDataMessage &&
    (profile.geometry.dimensionality >= 3 || hasCanonicalSphere);
}

/** True when profile has an explicit D4 with known identity. */
export function canRender4D(profile) {
  if (profile.dimensions.length < 4) return false;
  const d4 = profile.dimensions[3];
  return d4 && d4.sourceStatus !== DIM_STATUS.NOT_RENDERABLE;
}

/** True when profile has five explicit, source-defined dimensions. */
export function canRender5D(profile) {
  if (profile.dimensions.length < 5) return false;
  return profile.dimensions.slice(0, 5).every(
    (d) => d.sourceStatus !== DIM_STATUS.NOT_RENDERABLE
  );
}

/** Describe what data gap prevents rendering, or null if data is sufficient. */
export function insufficientDataSummary(profile) {
  if (profile.insufficientDataMessage) return profile.insufficientDataMessage;
  const n = profile.dimensions.length;
  if (n === 0) return `${profile.geometry.dimensionality}D MATHEMATICAL STRUCTURE DETECTED\nINSUFFICIENT DATA FOR GEOMETRIC PROJECTION\nNo source dimensions defined.`;
  if (n < 3) return `${profile.geometry.dimensionality}D MATHEMATICAL STRUCTURE DETECTED\nINSUFFICIENT DATA FOR GEOMETRIC PROJECTION\nOnly ${n} dimension(s) defined; 3 required.`;
  return null;
}
