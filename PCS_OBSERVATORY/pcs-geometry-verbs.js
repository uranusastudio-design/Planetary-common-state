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
});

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
});

const V = VERB;

/**
 * Each phenomenon as a composition of verbs, in the order the author wrote it.
 *
 * `frames` is present only where one event has more than one geometry. It is
 * not a convenience: a meteor shower's parallel trajectories and its radiant
 * are both correct, and a comparison that silently used one of them would be
 * comparing an artefact of the observer's position.
 */
export const COMPOSITION = Object.freeze({
  rain: Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.INTERSECT] }),
  snow: Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.DIFFUSE, V.INTERSECT] }),
  wind: Object.freeze({ verbs: [V.TRANSLATE] }),
  "ocean-current": Object.freeze({ verbs: [V.TRANSLATE, V.BOUNDARY] }),
  river: Object.freeze({ verbs: [V.TRANSLATE, V.CONVERGE, V.BOUNDARY] }),
  watershed: Object.freeze({ verbs: [V.CONVERGE, V.BOUNDARY] }),
  lightning: Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.BRANCH, V.INTERSECT] }),
  "river-network": Object.freeze({ verbs: [V.TRANSLATE, V.BRANCH, V.CONVERGE] }),
  "leaf-venation": Object.freeze({ verbs: [V.GENERATE, V.BRANCH, V.SCALE] }),
  "blood-vessels": Object.freeze({ verbs: [V.BRANCH, V.SCALE] }),
  "ocean-wave": Object.freeze({ verbs: [V.PERIODIC, V.OSCILLATE, V.TRANSLATE] }),
  tsunami: Object.freeze({ verbs: [V.PERIODIC, V.TRANSLATE, V.SCALE] }),
  cyclone: Object.freeze({ verbs: [V.CONVERGE, V.ROTATE, V.TRANSLATE, V.SCALE, V.BOUNDARY] }),
  tornado: Object.freeze({ verbs: [V.CONVERGE, V.ROTATE, V.TRANSLATE, V.INTERSECT] }),
  cloud: Object.freeze({ verbs: [V.BOUNDARY, V.SCALE] }),
  wildfire: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.BRANCH, V.BOUNDARY, V.SCALE] }),
  orbit: Object.freeze({ verbs: [V.TRANSLATE, V.PERIODIC] }),
  earthquake: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.SCALE] }),
  "tsunami-propagation": Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.TRANSLATE, V.INTERSECT] }),
  dust: Object.freeze({ verbs: [V.TRANSLATE, V.DIFFUSE] }),
  spray: Object.freeze({ verbs: [V.GENERATE, V.DIVERGE, V.DIFFUSE] }),
  "volcanic-plume": Object.freeze({ verbs: [V.GENERATE, V.TRANSLATE, V.DIVERGE, V.SCALE] }),
  glacier: Object.freeze({ verbs: [V.BOUNDARY, V.SCALE] }),
  "sea-ice": Object.freeze({ verbs: [V.BOUNDARY, V.SCALE] }),
  "mountain-ridge": Object.freeze({ verbs: [V.BOUNDARY, V.CONVERGE] }),

  // One event, two geometries. Neither is the real one.
  "meteor-shower": Object.freeze({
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

  // The two drawn views of that one event. Each names the parent and the
  // frame it belongs to, so a reader who meets only one of them can still
  // find out that the other exists and that neither is privileged.
  "meteor-shower-external": Object.freeze({
    verbs: [V.PERIODIC, V.TRANSLATE, V.INTERSECT],
    same_event_as: "meteor-shower", frame: "EXTERNAL",
  }),
  "meteor-shower-radiant": Object.freeze({
    verbs: [V.PERIODIC, V.TRANSLATE, V.INTERSECT],
    same_event_as: "meteor-shower", frame: "OBSERVER_GROUND",
  }),

  // Kakeya belongs in the same language without being a phenomenon. It is
  // recorded so that a comparison against rain is expressible and can be
  // refused, rather than being made informally.
  kakeya: Object.freeze({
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
export function compare(a, b, { frameA = null, frameB = null } = {}) {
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

  const setA = new Set(left.verbs);
  const setB = new Set(right.verbs);
  const shared = [...setA].filter((v) => setB.has(v)).sort();
  const union = new Set([...setA, ...setB]);

  return Object.freeze({
    a, b, frameA, frameB,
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
export function discriminate(families, { threshold = 0.5 } = {}) {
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
        pairs.push(compare(members[i], members[j]).similarity);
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
    rows: Object.freeze(rows),
    over_grouped: Object.freeze(rows.filter((r) => r.over_grouped).map((r) => r.rule)),
    indistinguishable: Object.freeze(rows.filter((r) => r.indistinguishable).map((r) => r.rule)),
    claim: "the verb layer separates members the noun layer grouped",
    does_not_establish: "that the separated members have different mechanisms, only different geometric actions",
  });
}
