/**
 * pcs-geometry-verbs.js — the second layer: what a shape is doing.
 *
 * The first layer answers "what shape is it": point, line, direction, vector,
 * trajectory, region, boundary, field. This one answers "what is that shape
 * doing", in twelve verbs. A phenomenon is a composition of verbs over the
 * nouns, and that is what makes two phenomena comparable in a way a picture
 * never is.
 *
 * Two rules decide what this layer is allowed to conclude, and both exist
 * because the obvious conclusion is wrong.
 *
 * A shared verb composition is a sharper similarity than a shared noun, and it
 * is still not a shared mechanism. Lightning, a river network and a fracture
 * surface all BRANCH; the first is electrical breakdown, the second erosion,
 * the third stress release. `compare` reports the overlap and refuses the
 * inference, in a field the caller cannot lose.
 *
 * And a composition belongs to a frame. A meteor shower is parallel
 * trajectories from outside and a radiant from the ground, and those are
 * different geometries of one event. A phenomenon that has more than one
 * frame carries them all, and comparing it without naming a frame fails
 * rather than silently picking one.
 */

/**
 * The first layer, named here so a composition can cite it.
 *
 * BOUNDARY appears both as an element and as a verb: a boundary is a thing,
 * and forming or moving one is an action. They are kept in separate fields of
 * a composition, so the same word in two layers cannot be counted as one
 * shared term.
 */
export const ELEMENT = Object.freeze({
  POINT: "POINT", LINE: "LINE", DIRECTION: "DIRECTION", VECTOR: "VECTOR",
  TRAJECTORY: "TRAJECTORY", REGION: "REGION", BOUNDARY: "BOUNDARY", FIELD: "FIELD",
});

export const ELEMENTS = Object.freeze({
  [ELEMENT.POINT]: Object.freeze({ zh: "點", order: 1 }),
  [ELEMENT.LINE]: Object.freeze({ zh: "線", order: 2 }),
  [ELEMENT.DIRECTION]: Object.freeze({ zh: "方向", order: 3 }),
  [ELEMENT.VECTOR]: Object.freeze({ zh: "向量", order: 4 }),
  [ELEMENT.TRAJECTORY]: Object.freeze({ zh: "軌跡", order: 5 }),
  [ELEMENT.REGION]: Object.freeze({ zh: "區域", order: 6 }),
  [ELEMENT.BOUNDARY]: Object.freeze({ zh: "邊界", order: 7 }),
  [ELEMENT.FIELD]: Object.freeze({ zh: "場", order: 8 }),
});

/**
 * Twelve core verbs and twenty-two extended ones. The extended verbs are more
 * specific, and several of them are closer to physics than geometry can
 * carry — ATTRACT names a force, ERODE a process — so those declare the core
 * verbs that are their only visible witness in a figure.
 */
export const TIER = Object.freeze({ CORE: "CORE", EXTENDED: "EXTENDED" });

/**
 * The twelve verbs, with the symbol each was first drawn as.
 *
 * `asserts` is what using the verb commits the figure to. `does_not_assert` is
 * the reading it most invites and does not support — the pair is the whole
 * reason the vocabulary is written down instead of used informally.
 */
export const VERB = Object.freeze({
  GENERATE: "GENERATE",
  TRANSLATE: "TRANSLATE",
  ROTATE: "ROTATE",
  CONVERGE: "CONVERGE",
  DIVERGE: "DIVERGE",
  BRANCH: "BRANCH",
  PERIODIC: "PERIODIC",
  OSCILLATE: "OSCILLATE",
  DIFFUSE: "DIFFUSE",
  INTERSECT: "INTERSECT",
  BOUNDARY: "BOUNDARY",
  SCALE: "SCALE",
  // extended
  CURVATURE: "CURVATURE", DISTORTION: "DISTORTION", STRETCH: "STRETCH",
  COMPRESS: "COMPRESS", SHEAR: "SHEAR", FRACTURE: "FRACTURE",
  MERGE: "MERGE", SPLIT: "SPLIT", ENCLOSE: "ENCLOSE", PENETRATE: "PENETRATE",
  REFLECT: "REFLECT", REFRACT: "REFRACT", DIFFRACT: "DIFFRACT",
  ATTRACT: "ATTRACT", REPEL: "REPEL", SETTLE: "SETTLE", ACCUMULATE: "ACCUMULATE",
  ERODE: "ERODE", GROW: "GROW", DECAY: "DECAY", NUCLEATE: "NUCLEATE",
  PHASE_CHANGE: "PHASE_CHANGE",
});

const CORE_VERBS = Object.freeze([
  "GENERATE", "TRANSLATE", "ROTATE", "CONVERGE", "DIVERGE", "BRANCH",
  "PERIODIC", "OSCILLATE", "DIFFUSE", "INTERSECT", "BOUNDARY", "SCALE",
]);

/** The tier a verb belongs to. */
export function tierOf(verb) {
  if (!Object.prototype.hasOwnProperty.call(VERB, verb)) return null;
  return CORE_VERBS.includes(verb) ? TIER.CORE : TIER.EXTENDED;
}

/** Verbs in a tier, in declaration order. */
export function verbsOfTier(tier) {
  return Object.freeze(Object.values(VERB).filter((v) => tierOf(v) === tier));
}

export const VERBS = Object.freeze({
  [VERB.GENERATE]: Object.freeze({
    zh: "生成", symbol: "· → •",
    asserts: "something comes into existence at a place",
    does_not_assert: "what caused it, or that the cause is located where the mark is",
  }),
  [VERB.TRANSLATE]: Object.freeze({
    zh: "移動", symbol: "• ──→ •",
    asserts: "position changes along a direction",
    does_not_assert: "a rate; a sketch in a unit box carries no speed",
  }),
  [VERB.ROTATE]: Object.freeze({
    zh: "旋轉", symbol: "↻",
    asserts: "motion about a centre, with a handedness",
    does_not_assert: "angular momentum, or that the centre is a physical object",
  }),
  [VERB.CONVERGE]: Object.freeze({
    zh: "匯聚", symbol: "→ ● ←",
    asserts: "paths approach a common place",
    does_not_assert: "that they merge, or that anything accumulates there",
  }),
  [VERB.DIVERGE]: Object.freeze({
    zh: "發散", symbol: "← ● →",
    asserts: "paths separate from a common place",
    does_not_assert: "a source; divergence and a source are different claims",
  }),
  [VERB.BRANCH]: Object.freeze({
    zh: "分岔", symbol: "─<",
    asserts: "one path becomes more than one",
    does_not_assert: "why it splits — the branching of lightning, a river and a fracture is one shape over three mechanisms",
  }),
  [VERB.PERIODIC]: Object.freeze({
    zh: "週期", symbol: "∿∿∿",
    asserts: "the configuration repeats",
    does_not_assert: "that the period is constant, or that it will repeat again",
  }),
  [VERB.OSCILLATE]: Object.freeze({
    zh: "振盪", symbol: "↔",
    asserts: "displacement reverses about a rest state",
    does_not_assert: "a restoring force; the reversal is observed, the cause is not",
  }),
  [VERB.DIFFUSE]: Object.freeze({
    zh: "擴散", symbol: "• → · · ·",
    asserts: "a concentration spreads out",
    does_not_assert: "a diffusion law, a coefficient, or that the spread is random",
  }),
  [VERB.INTERSECT]: Object.freeze({
    zh: "交會", symbol: "→ × ←",
    asserts: "two things meet at a place",
    does_not_assert: "an interaction; meeting in a projection is not meeting",
  }),
  [VERB.BOUNDARY]: Object.freeze({
    zh: "邊界", symbol: "A │ B →",
    asserts: "two regions are separated, and the separation may move",
    does_not_assert: "that the boundary is sharp, or that either side is uniform",
  }),
  [VERB.SCALE]: Object.freeze({
    zh: "尺度變化", symbol: "• → ○ → ◯",
    asserts: "size changes while form is kept",
    does_not_assert: "self-similarity, or that the same law holds at both sizes",
  }),

  // ── extended ──────────────────────────────────────────────────────────────
  // `mechanism_laden` marks a verb whose name is a physical claim. Each of
  // those names the core verbs that are its only witness in a drawing: a
  // picture can show paths converging on a body, and cannot show that a force
  // made them.
  [VERB.CURVATURE]: Object.freeze({
    zh: "彎曲", symbol: "──── → ⌒",
    asserts: "a path's direction changes continuously along it",
    does_not_assert: "what bent it — a lens, a field and a riverbank all curve a path",
  }),
  [VERB.DISTORTION]: Object.freeze({
    zh: "扭曲", symbol: "□ → ◇",
    asserts: "a shape's angles change while it stays connected",
    does_not_assert: "a stress, a strain rate, or that the deformation is elastic",
  }),
  [VERB.STRETCH]: Object.freeze({
    zh: "拉伸", symbol: "●—● → ●———●",
    asserts: "the distance between two marked points increases",
    does_not_assert: "a tension, or that the material between them is continuous",
  }),
  [VERB.COMPRESS]: Object.freeze({
    zh: "壓縮", symbol: "●——● → ●●",
    asserts: "marked points move closer, so their density rises",
    does_not_assert: "a pressure, or a shock; a density change is drawable, the equation of state is not",
  }),
  [VERB.SHEAR]: Object.freeze({
    zh: "剪切", symbol: "▭ → ▱",
    asserts: "neighbouring layers move at different rates, so velocity varies with position",
    does_not_assert: "a viscosity or a stress; the gradient is drawn, its cause is not",
  }),
  [VERB.FRACTURE]: Object.freeze({
    zh: "破裂", symbol: "──── → ──╱──",
    asserts: "a connected line or region becomes disconnected along a path",
    does_not_assert: "the failure mechanism; a rock, an ice sheet and dried mud fracture alike and for different reasons",
  }),
  [VERB.MERGE]: Object.freeze({
    zh: "合併", symbol: "○ ○ → ◎",
    asserts: "separate bodies become one",
    does_not_assert: "that mass or identity is conserved through the merge",
  }),
  [VERB.SPLIT]: Object.freeze({
    zh: "分離", symbol: "● → ● ●",
    asserts: "one body becomes more than one",
    does_not_assert: "a fission process; SPLIT is geometry, the word fission is physics",
  }),
  [VERB.ENCLOSE]: Object.freeze({
    zh: "包覆", symbol: "• → (•)",
    asserts: "a boundary closes around something",
    does_not_assert: "that the boundary is a membrane, or that it is impermeable",
  }),
  [VERB.PENETRATE]: Object.freeze({
    zh: "穿越", symbol: "→ │ →",
    asserts: "a path crosses a boundary and continues",
    does_not_assert: "an interaction with the medium crossed",
  }),
  [VERB.REFLECT]: Object.freeze({
    zh: "反射", symbol: "↘│↗",
    asserts: "a path meets a boundary and returns to the side it came from",
    does_not_assert: "that the angles are equal; equal angles is a law, and the figure only shows a return",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["INTERSECT", "BOUNDARY"]),
  }),
  [VERB.REFRACT]: Object.freeze({
    zh: "折射", symbol: "↘│↓",
    asserts: "a path crosses a boundary and continues in a changed direction",
    does_not_assert: "a change of wave speed, or Snell's law; both are physics the drawing cannot contain",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["INTERSECT", "BOUNDARY"]),
  }),
  [VERB.DIFFRACT]: Object.freeze({
    zh: "繞射", symbol: "→│ )))",
    asserts: "fronts pass an opening or edge and spread beyond it",
    does_not_assert: "wave behaviour; a spreading front is drawable, interference is not",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["DIVERGE", "BOUNDARY"]),
  }),
  [VERB.ATTRACT]: Object.freeze({
    zh: "吸引", symbol: "• → ● ← •",
    asserts: "paths converge on a drawn body",
    does_not_assert: "a force; convergence on a body is visible, the force that would cause it is not",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["CONVERGE"]),
  }),
  [VERB.REPEL]: Object.freeze({
    zh: "排斥", symbol: "← • ● • →",
    asserts: "paths diverge from a drawn body",
    does_not_assert: "a force or a charge; divergence from a body is visible, the force is not",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["DIVERGE"]),
  }),
  [VERB.SETTLE]: Object.freeze({
    zh: "沉降", symbol: "• ↓",
    asserts: "bodies move toward a lower boundary and stop there",
    does_not_assert: "gravity as the cause, or a settling velocity",
  }),
  [VERB.ACCUMULATE]: Object.freeze({
    zh: "堆積", symbol: "··· → ▲",
    asserts: "bodies gather into a raised form at a place",
    does_not_assert: "a deposition rate, or the angle of repose",
  }),
  [VERB.ERODE]: Object.freeze({
    zh: "侵蝕", symbol: "████ → ██",
    asserts: "a region loses extent along its boundary over time",
    does_not_assert: "the agent; water, wind and ice all erode, and the figure shows only the loss",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["BOUNDARY"]),
  }),
  [VERB.GROW]: Object.freeze({
    zh: "成長", symbol: "· → Y → Ψ",
    asserts: "a form extends from what it already is",
    does_not_assert: "a biological or chemical process; a crystal and a hypha grow alike in outline",
  }),
  [VERB.DECAY]: Object.freeze({
    zh: "衰減", symbol: "━━━ → ━─ → ·",
    asserts: "an amplitude or extent diminishes",
    does_not_assert: "an exponential law, or a lifetime",
  }),
  [VERB.NUCLEATE]: Object.freeze({
    zh: "成核", symbol: "···· → ·●··",
    asserts: "a distinct body appears among scattered ones",
    does_not_assert: "a critical radius, supersaturation, or why that site and not another",
  }),
  [VERB.PHASE_CHANGE]: Object.freeze({
    zh: "相變", symbol: "區域 A → 邊界 → 區域 B",
    asserts: "a region of one kind is replaced by a region of another across a moving boundary",
    does_not_assert: "a phase, a temperature or a latent heat; the figure shows two regions and a front",
    mechanism_laden: true,
    geometric_witness: Object.freeze(["BOUNDARY"]),
  }),
});

const V = VERB;
const E = ELEMENT;

/**
 * Each phenomenon as a composition of verbs, in the order the author wrote it.
 *
 * `frames` is present only where one event has more than one geometry. It is
 * not a convenience: a meteor shower's parallel trajectories and its radiant
 * are both correct, and a comparison that silently used one of them would be
 * comparing an artefact of the observer's position.
 */
export const COMPOSITION = Object.freeze({
  // Where the author wrote an element list, it is recorded as written.
  rain: Object.freeze({
    elements: [E.POINT, E.TRAJECTORY],
    verbs: [V.GENERATE, V.TRANSLATE, V.INTERSECT],
  }),
  snow: Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.DIFFUSE, V.INTERSECT, V.SETTLE] }),
  wind: Object.freeze({ verbs: [V.TRANSLATE] }),
  "ocean-current": Object.freeze({ verbs: [V.TRANSLATE, V.BOUNDARY] }),
  river: Object.freeze({
    elements: [E.LINE, E.BOUNDARY],
    verbs: [V.TRANSLATE, V.BRANCH, V.CONVERGE, V.ERODE, V.BOUNDARY],
  }),
  watershed: Object.freeze({ verbs: [V.CONVERGE, V.BOUNDARY] }),
  lightning: Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.BRANCH, V.INTERSECT] }),
  "river-network": Object.freeze({ verbs: [V.TRANSLATE, V.BRANCH, V.CONVERGE] }),
  "leaf-venation": Object.freeze({ verbs: [V.GENERATE, V.BRANCH, V.SCALE, V.GROW] }),
  "blood-vessels": Object.freeze({ verbs: [V.BRANCH, V.SCALE, V.GROW] }),
  "ocean-wave": Object.freeze({ verbs: [V.PERIODIC, V.OSCILLATE, V.TRANSLATE] }),
  tsunami: Object.freeze({ verbs: [V.PERIODIC, V.TRANSLATE, V.SCALE] }),
  cyclone: Object.freeze({
    elements: [E.FIELD, E.BOUNDARY],
    verbs: [V.CONVERGE, V.ROTATE, V.SHEAR, V.BOUNDARY, V.TRANSLATE, V.SCALE],
  }),
  tornado: Object.freeze({ verbs: [V.CONVERGE, V.ROTATE, V.TRANSLATE, V.INTERSECT] }),
  cloud: Object.freeze({ verbs: [V.BOUNDARY, V.SCALE, V.ENCLOSE] }),
  wildfire: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.BRANCH, V.BOUNDARY, V.SCALE] }),
  orbit: Object.freeze({ verbs: [V.TRANSLATE, V.PERIODIC] }),
  earthquake: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.SCALE] }),
  "tsunami-propagation": Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.TRANSLATE, V.INTERSECT] }),
  dust: Object.freeze({ verbs: [V.TRANSLATE, V.DIFFUSE, V.SETTLE] }),
  spray: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.DIFFUSE, V.SPLIT] }),
  "volcanic-plume": Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.DIVERGE, V.SCALE] }),
  // Glacier and sea ice were identical at the core tier. What separates them
  // is extended: a glacier flows and erodes its bed, sea ice fractures.
  glacier: Object.freeze({ verbs: [V.BOUNDARY, V.SCALE, V.TRANSLATE, V.ERODE, V.PHASE_CHANGE] }),
  "sea-ice": Object.freeze({ verbs: [V.BOUNDARY, V.SCALE, V.TRANSLATE, V.FRACTURE, V.PHASE_CHANGE] }),
  "mountain-ridge": Object.freeze({ verbs: [V.BOUNDARY, V.CONVERGE] }),

  // One event, two geometries. Neither is the real one.
  "meteor-shower": Object.freeze({
    elements: [E.POINT, E.TRAJECTORY, E.DIRECTION, E.FIELD],
    verbs: [V.PERIODIC, V.TRANSLATE, V.INTERSECT],
    frames: Object.freeze({
      EXTERNAL: Object.freeze({
        zh: "外部視角", geometry: "near-parallel trajectories",
        note: "the bodies travel on parallel paths; this is the configuration in space",
      }),
      OBSERVER_GROUND: Object.freeze({
        zh: "地面觀測者視角", geometry: "a radiant, with trajectories diverging from one point",
        note: "the radiant is a perspective effect of parallel paths, not a source; treating it as a source is the error this record exists to prevent",
      }),
    }),
  }),
  "meteor-shower-external": Object.freeze({
    verbs: [V.PERIODIC, V.TRANSLATE, V.INTERSECT],
    same_event_as: "meteor-shower", frame: "EXTERNAL",
  }),
  "meteor-shower-radiant": Object.freeze({
    verbs: [V.PERIODIC, V.TRANSLATE, V.INTERSECT],
    same_event_as: "meteor-shower", frame: "OBSERVER_GROUND",
  }),

  // ── the extended tier's own cases ─────────────────────────────────────────
  frost: Object.freeze({
    elements: [E.POINT, E.BOUNDARY],
    verbs: [V.NUCLEATE, V.GROW, V.BRANCH, V.BOUNDARY, V.PHASE_CHANGE],
  }),
  condensation: Object.freeze({
    elements: [E.POINT, E.REGION, E.BOUNDARY],
    verbs: [V.NUCLEATE, V.MERGE, V.GROW, V.PHASE_CHANGE, V.BOUNDARY],
  }),
  "shock-wave": Object.freeze({
    elements: [E.FIELD, E.BOUNDARY],
    verbs: [V.TRANSLATE, V.COMPRESS, V.BOUNDARY],
    // The author's composition also named 梯度. It is neither an element nor a
    // verb here, so it is held rather than silently dropped or silently added.
    unresolved_terms: Object.freeze([Object.freeze({
      term: "梯度", as_written: "gradient",
      note: "not among the eight elements or thirty-four verbs; SHEAR and COMPRESS both assert a variation with position, which may be what it names",
    })]),
  }),
  "wind-shear": Object.freeze({ elements: [E.VECTOR, E.FIELD], verbs: [V.TRANSLATE, V.SHEAR] }),
  fault: Object.freeze({ verbs: [V.SHEAR, V.FRACTURE, V.BOUNDARY] }),
  "rock-fracture": Object.freeze({ verbs: [V.DISTORTION, V.FRACTURE, V.BRANCH] }),
  "material-deformation": Object.freeze({ verbs: [V.DISTORTION, V.STRETCH] }),
  tide: Object.freeze({ verbs: [V.PERIODIC, V.STRETCH, V.BOUNDARY] }),
  "river-meander": Object.freeze({ verbs: [V.TRANSLATE, V.CURVATURE, V.ERODE, V.ACCUMULATE, V.BOUNDARY] }),
  "light-bending": Object.freeze({ elements: [E.TRAJECTORY], verbs: [V.TRANSLATE, V.CURVATURE] }),
  "light-at-water-surface": Object.freeze({
    elements: [E.LINE, E.BOUNDARY],
    verbs: [V.REFLECT, V.REFRACT, V.INTERSECT, V.BOUNDARY],
  }),
  "wave-through-gap": Object.freeze({ verbs: [V.PERIODIC, V.DIFFRACT, V.DIVERGE, V.BOUNDARY] }),
  "raindrop-coalescence": Object.freeze({ verbs: [V.TRANSLATE, V.MERGE] }),
  "droplet-breakup": Object.freeze({ verbs: [V.TRANSLATE, V.SPLIT] }),
  bubble: Object.freeze({ verbs: [V.NUCLEATE, V.ENCLOSE, V.GROW] }),
  "meteor-entry": Object.freeze({ elements: [E.TRAJECTORY, E.BOUNDARY], verbs: [V.TRANSLATE, V.PENETRATE, V.DECAY] }),
  "galaxy-merger": Object.freeze({ verbs: [V.ATTRACT, V.CONVERGE, V.MERGE, V.ROTATE] }),
  "like-charge-repulsion": Object.freeze({ elements: [E.POINT], verbs: [V.REPEL, V.DIVERGE] }),
  sedimentation: Object.freeze({ verbs: [V.SETTLE, V.ACCUMULATE] }),
  "sand-dune": Object.freeze({ verbs: [V.TRANSLATE, V.ACCUMULATE, V.ERODE, V.BOUNDARY] }),
  "wave-damping": Object.freeze({ verbs: [V.OSCILLATE, V.DECAY] }),

  // Kakeya belongs in the same language without being a phenomenon. It is
  // recorded so that a comparison against rain is expressible and can be
  // refused, rather than being made informally.
  kakeya: Object.freeze({
    elements: [E.LINE, E.DIRECTION, E.REGION],
    verbs: [V.ROTATE, V.BOUNDARY, V.SCALE],
    is_phenomenon: false,
    note: "a mathematical construction, not an event; it has no mechanism to share",
  }),
});

/** The composition for a name, or null. */
export function compositionOf(name) {
  return Object.prototype.hasOwnProperty.call(COMPOSITION, name) ? COMPOSITION[name] : null;
}

/**
 * Renderings of one event that differ only by frame.
 *
 * Returns the sibling names for a rendering, or an empty list when the name is
 * not a framed rendering of anything. Two renderings of one event must never
 * be compared as though they were two events: the difference between them is
 * the observer, not the world.
 */
export function framedSiblings(name) {
  const entry = compositionOf(name);
  if (!entry || !entry.same_event_as) return Object.freeze([]);
  return Object.freeze(Object.entries(COMPOSITION)
    .filter(([other, e]) => other !== name && e.same_event_as === entry.same_event_as)
    .map(([other]) => other)
    .sort());
}

/** Frames declared for a name; empty when its geometry is frame-independent. */
export function framesOf(name) {
  const entry = compositionOf(name);
  return entry && entry.frames ? Object.keys(entry.frames) : [];
}

/**
 * Compares two entries by their verbs.
 *
 * Returns the shared and unshared verbs, a Jaccard similarity, and — always —
 * what the comparison does not establish. The refusal is a field rather than a
 * docstring because a caller can read a number and skip prose.
 *
 * Fails, rather than choosing, when either side has more than one frame and no
 * frame was named: the answer would otherwise depend on an unstated choice of
 * observer.
 */
export function compare(a, b, { frameA = null, frameB = null, tiers = [TIER.CORE, TIER.EXTENDED] } = {}) {
  const left = compositionOf(a);
  const right = compositionOf(b);
  if (!left) throw new Error(`no composition recorded for ${a}`);
  if (!right) throw new Error(`no composition recorded for ${b}`);

  for (const [name, entry, frame] of [[a, left, frameA], [b, right, frameB]]) {
    const frames = entry.frames ? Object.keys(entry.frames) : [];
    if (frames.length > 1 && !frame) {
      throw new Error(
        `${name} has more than one frame (${frames.join(", ")}); comparing without naming one `
        + "compares an artefact of the observer's position",
      );
    }
    if (frame && !frames.includes(frame)) throw new Error(`${name} has no frame ${frame}`);
  }

  if (left.same_event_as && left.same_event_as === right.same_event_as) {
    throw new Error(
      `${a} and ${b} are two frames of ${left.same_event_as}; the difference between them is `
      + "the observer, not the world, so comparing them as two events measures nothing",
    );
  }

  // Tiers restrict which verbs count, so the same pair can be read at the
  // core resolution and at the full one and the difference measured.
  const inTier = (v) => tiers.includes(tierOf(v));
  const setA = new Set(left.verbs.filter(inTier));
  const setB = new Set(right.verbs.filter(inTier));
  const shared = [...setA].filter((v) => setB.has(v)).sort();
  const union = new Set([...setA, ...setB]);

  // Elements are reported beside verbs and never pooled with them: BOUNDARY
  // is a word in both layers, and counting it once would merge a thing with
  // an action.
  const elA = new Set(left.elements ?? []);
  const elB = new Set(right.elements ?? []);

  return Object.freeze({
    a, b, frameA, frameB, tiers: Object.freeze([...tiers]),
    shared_elements: Object.freeze([...elA].filter((e) => elB.has(e)).sort()),
    elements_recorded: elA.size > 0 && elB.size > 0,
    shared: Object.freeze(shared),
    only_a: Object.freeze([...setA].filter((v) => !setB.has(v)).sort()),
    only_b: Object.freeze([...setB].filter((v) => !setA.has(v)).sort()),
    similarity: union.size ? shared.length / union.size : 0,
    identical: shared.length === setA.size && shared.length === setB.size,
    claim: "the same geometric actions appear in both",
    does_not_establish:
      "a shared mechanism, a shared cause, or that either explains the other. "
      + "Lightning, a river network and a fracture surface share BRANCH and share no physics.",
  });
}

/** Every recorded name that uses a verb. */
export function usedBy(verb) {
  return Object.freeze(Object.entries(COMPOSITION)
    .filter(([, entry]) => entry.verbs.includes(verb))
    .map(([name]) => name)
    .sort());
}

/**
 * Verbs declared and never used.
 *
 * A verb nobody composes with is a vocabulary entry pretending to be a
 * capability, which is the same defect as a renderer status nobody computed.
 */
export function unusedVerbs() {
  return Object.freeze(Object.values(VERB).filter((v) => usedBy(v).length === 0).sort());
}

/**
 * How well the verb layer separates what the noun layer grouped.
 *
 * Takes the noun families (from `sharedStructure`) rather than importing them,
 * so the two layers stay independent and this can be run against any grouping.
 *
 * For each family it reports the range of verb similarity among its members.
 * A low range means the noun layer put phenomena together that are doing
 * different things — which is the answer to why unlike phenomena produce like
 * geometry: shape is coarser than action. A range at 1.0 is the opposite
 * warning: the composition cannot tell those members apart, and either they
 * genuinely do not differ at this resolution or the composition is too coarse.
 *
 * `threshold` is the line below which a family is reported as over-grouped. It
 * is a reporting choice and is returned with the result, so a reader can see
 * which line was drawn rather than inferring one.
 */
export function discriminate(families, { threshold = 0.5, tiers = [TIER.CORE, TIER.EXTENDED] } = {}) {
  const rows = [];
  for (const family of families) {
    const members = family.members.filter((name) => compositionOf(name));
    if (members.length < 2) continue;

    const pairs = [];
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        // A frame-dependent member cannot be compared without a frame, and a
        // family-level summary has no standing to choose one for it.
        if (framesOf(members[i]).length > 1 || framesOf(members[j]).length > 1) continue;
        pairs.push(compare(members[i], members[j], { tiers }).similarity);
      }
    }
    if (!pairs.length) continue;

    const min = Math.min(...pairs);
    const max = Math.max(...pairs);
    rows.push(Object.freeze({
      rule: family.rule,
      members: Object.freeze(members),
      min, max,
      over_grouped: min < threshold,
      indistinguishable: min === 1 && max === 1,
    }));
  }
  return Object.freeze({
    threshold,
    tiers: Object.freeze([...tiers]),
    rows: Object.freeze(rows),
    over_grouped: Object.freeze(rows.filter((r) => r.over_grouped).map((r) => r.rule)),
    indistinguishable: Object.freeze(rows.filter((r) => r.indistinguishable).map((r) => r.rule)),
    claim: "the verb layer separates members the noun layer grouped",
    does_not_establish: "that the separated members have different mechanisms, only different geometric actions",
  });
}

/**
 * Terms in a composition that are neither a declared verb nor a declared
 * element. A composition is only as checkable as its vocabulary, and a term
 * nobody declared is a claim nobody can hold to a definition.
 */
export function undeclaredTerms() {
  const out = [];
  for (const [name, entry] of Object.entries(COMPOSITION)) {
    for (const v of entry.verbs) if (!tierOf(v)) out.push(Object.freeze({ name, layer: "verb", term: v }));
    for (const e of entry.elements ?? []) {
      if (!Object.prototype.hasOwnProperty.call(ELEMENTS, e)) out.push(Object.freeze({ name, layer: "element", term: e }));
    }
  }
  return Object.freeze(out);
}

/**
 * Compositions that use a mechanism-laden verb without the core verbs that are
 * its only visible witness. ATTRACT without CONVERGE asserts a force and
 * shows nothing that could stand for it.
 */
export function missingWitnesses() {
  const out = [];
  for (const [name, entry] of Object.entries(COMPOSITION)) {
    for (const v of entry.verbs) {
      const witness = VERBS[v]?.geometric_witness;
      if (!witness) continue;
      const absent = witness.filter((w) => !entry.verbs.includes(w));
      if (absent.length) out.push(Object.freeze({ name, verb: v, absent: Object.freeze(absent) }));
    }
  }
  return Object.freeze(out);
}

/** Terms an author wrote that the vocabulary does not have yet, held for review. */
export function unresolvedTerms() {
  return Object.freeze(Object.entries(COMPOSITION)
    .filter(([, entry]) => entry.unresolved_terms?.length)
    .flatMap(([name, entry]) => entry.unresolved_terms.map((t) => Object.freeze({ name, ...t }))));
}

/**
 * What the extended tier adds, measured.
 *
 * Runs the same discrimination at the core tier alone and with both tiers,
 * and reports the families whose members the core verbs could not tell apart
 * and the full vocabulary can.
 */
export function extendedTierResolution(families) {
  const core = discriminate(families, { tiers: [TIER.CORE] });
  const full = discriminate(families, { tiers: [TIER.CORE, TIER.EXTENDED] });
  const resolved = core.indistinguishable.filter((rule) => !full.indistinguishable.includes(rule));
  return Object.freeze({
    core_indistinguishable: core.indistinguishable,
    full_indistinguishable: full.indistinguishable,
    resolved_by_extended: Object.freeze(resolved),
    does_not_establish: "that the separated members differ physically; only that more specific geometric actions distinguish them",
  });
}

// ── 2D v1.0 freeze ──────────────────────────────────────────────────────────

/**
 * The 2D vocabulary, frozen at v1.0 by the author: eight elements and
 * thirty-four operators.
 *
 * Frozen means a change to either list is a version change, not an edit. The
 * freeze test pins the exact identifiers and a fingerprint of them, so adding
 * a verb here without bumping `version` fails. That is the one place in this
 * codebase where pinning literals is the rule rather than the defect: the
 * literals are the thing being frozen.
 *
 * `labels` are the author's canonical English names. Four differ from the code
 * identifiers (TRANSLATE is "Move", BOUNDARY is "Boundary Change", CURVATURE
 * is "Curve", DISTORTION is "Distort"). The identifiers were left alone — they
 * are referenced throughout — and the labels are what a reader is shown.
 *
 * Terms an author wrote that are not in the vocabulary (梯度 in the shock-wave
 * composition) stay unresolved. After the freeze, resolving one by adding it
 * is a v1.1 act.
 */
export const VOCABULARY_2D = Object.freeze({
  dimension: "2D",
  version: "1.0",
  status: "FROZEN",
  axes: Object.freeze(["x", "y"]),
  elements: Object.freeze([
    "POINT", "LINE", "DIRECTION", "VECTOR", "TRAJECTORY", "REGION", "BOUNDARY", "FIELD",
  ]),
  core_operators: Object.freeze([
    "GENERATE", "TRANSLATE", "ROTATE", "CONVERGE", "DIVERGE", "BRANCH",
    "PERIODIC", "OSCILLATE", "DIFFUSE", "INTERSECT", "BOUNDARY", "SCALE",
  ]),
  extended_operators: Object.freeze([
    "CURVATURE", "DISTORTION", "STRETCH", "COMPRESS", "SHEAR", "FRACTURE",
    "MERGE", "SPLIT", "ENCLOSE", "PENETRATE", "REFLECT", "REFRACT", "DIFFRACT",
    "ATTRACT", "REPEL", "SETTLE", "ACCUMULATE", "ERODE", "GROW", "DECAY",
    "NUCLEATE", "PHASE_CHANGE",
  ]),
  labels: Object.freeze({
    POINT: "Point", LINE: "Line", DIRECTION: "Direction", VECTOR: "Vector",
    TRAJECTORY: "Trajectory", REGION: "Region", FIELD: "Field",
    GENERATE: "Generate", TRANSLATE: "Move", ROTATE: "Rotate", CONVERGE: "Converge",
    DIVERGE: "Diverge", BRANCH: "Branch", PERIODIC: "Periodic", OSCILLATE: "Oscillate",
    DIFFUSE: "Diffuse", INTERSECT: "Intersect", SCALE: "Scale",
    CURVATURE: "Curve", DISTORTION: "Distort", STRETCH: "Stretch", COMPRESS: "Compress",
    SHEAR: "Shear", FRACTURE: "Fracture", MERGE: "Merge", SPLIT: "Split",
    ENCLOSE: "Enclose", PENETRATE: "Penetrate", REFLECT: "Reflect", REFRACT: "Refract",
    DIFFRACT: "Diffract", ATTRACT: "Attract", REPEL: "Repel", SETTLE: "Settle",
    ACCUMULATE: "Accumulate", ERODE: "Erode", GROW: "Grow", DECAY: "Decay",
    NUCLEATE: "Nucleate", PHASE_CHANGE: "Phase Change",
  }),
  // BOUNDARY is a label in both layers; the element and the operator are
  // shown differently so a reader is not asked to guess which is meant.
  layer_labels: Object.freeze({
    element: Object.freeze({ BOUNDARY: "Boundary" }),
    operator: Object.freeze({ BOUNDARY: "Boundary Change" }),
  }),
});

/**
 * A stable fingerprint of the frozen identifiers, independent of runtime
 * hashing support. FNV-1a over the joined lists; it only has to change when
 * the lists change.
 */
export function vocabularyFingerprint(vocabulary = VOCABULARY_2D) {
  const text = [
    vocabulary.dimension, vocabulary.version,
    vocabulary.elements.join(","),
    vocabulary.core_operators.join(","),
    vocabulary.extended_operators.join(","),
  ].join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** The label a reader should see for a 2D identifier in a given layer. */
export function label2d(id, layer = "operator") {
  return VOCABULARY_2D.layer_labels[layer]?.[id] ?? VOCABULARY_2D.labels[id] ?? null;
}
