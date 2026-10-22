/**
 * pcs-viewer-capability.js — what each viewer can actually do, written down.
 *
 * Alvin asked for playback and evolution sliders on these tools. The need is
 * real: a researcher should be able to see how a thing changes. The danger is
 * equally real and lives one step away — a point cloud given a playback
 * slider invents an order the source never stated, and a moving picture is
 * far more persuasive than the sentence beside it saying it means nothing.
 *
 * GPT's ruling: yes, but graded, and the first step is an inventory rather
 * than sixteen edits. So this module says, for each entry, what order it
 * actually has and what each of its sliders actually is. Nothing here renders
 * and nothing here is wired; it is the thing a shared playback controller
 * would have to consult before offering anybody a transport bar.
 *
 *     INTRINSIC ORDER ≠ TIME
 *     SLIDER COUNT ≠ EVOLUTION PARAMETER COUNT
 *
 * The second is the one that would have bitten. Point cloud has three
 * sliders; none of them is a clock. A controller that scanned for range
 * inputs and offered playback where it found them would animate a point
 * cloud by growing its dots.
 */

const freeze = Object.freeze;

export const VIEWER_CAPABILITY_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-09E",
  name: "VIEWER_PLAYBACK_CAPABILITY",
  version: "0.6-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every slider in every viewer has a declared role, and no playback is offered that an entry's own order does not support",
  does_not_imply: freeze([
    "an entry with a parameter has a time axis",
    "an entry with an order has a physical evolution",
    "a display setting that animates is an evolution",
    "a viewer without playback means the source said nothing",
  ]),
});

/** What a control actually is. GPT's four, and the distinction that matters. */
export const PARAM_ROLE = freeze({
  // Point size, line width, opacity, how many markers to draw. Changing it
  // changes the picture and not the object.
  DISPLAY_SETTING: "DISPLAY_SETTING",
  // Changes the dictionary specimen's own geometry or mathematical state.
  SPECIMEN_PARAMETER: "SPECIMEN_PARAMETER",
  // A value that came from a paper. None exists until Phase B binds one.
  SOURCE_PARAMETER: "SOURCE_PARAMETER",
  // A clock: a quantity with a unit and an origin that the entry's own
  // semantics call time.
  TIME_PARAMETER: "TIME_PARAMETER",
  // The viewpoint. Every one of the seventeen viewers has it, and it is the
  // control most easily mistaken for evolution: dragging the view makes
  // everything on screen move at once. It changes nothing about the object.
  CAMERA_CONTROL: "CAMERA_CONTROL",
});

/** What kind of order an entry has, which is not the same as having time. */
export const ORDER_KIND = freeze({
  NONE: "NONE",
  PATH_PARAMETER: "PATH_PARAMETER",
  FIELD_PARAMETER: "FIELD_PARAMETER",
  FRAME_ORDER: "FRAME_ORDER",
  SOURCE_TIME: "SOURCE_TIME",
});

/**
 * The camera, declared once rather than per entry.
 *
 * Alvin's brief opens by naming the three-way confusion it is most afraid of
 * — camera movement, parameter changes, physical time evolution — and GPT
 * said the same in v0.4's E01: a paper gives a 3D object and the UI can
 * rotate the view, which is a camera operation and not the object moving.
 *
 * Nothing in this manifest said a word about it until now. All seventeen
 * viewers have orbit, so the capability is stated once, and the thing it
 * guarantees is in its name: the object is untouched.
 */
export const CAMERA = freeze({
  available: true,
  role: "CAMERA_CONTROL",
  label: "CAMERA ORBIT · OBJECT UNCHANGED",
  note: "視角改變,物件沒有改變 · 這不是參數掃描,也不是演化",
  changesObject: false,
  changesParameters: false,
  isEvolution: false,
});

/** How far a viewer may go today. */
export const PLAYBACK_LEVEL = freeze({
  LEVEL_0_NONE: "LEVEL_0_NONE",
  LEVEL_1_SPECIMEN_SWEEP: "LEVEL_1_SPECIMEN_SWEEP",
  LEVEL_2_SOURCE_EVOLUTION: "LEVEL_2_SOURCE_EVOLUTION",
});

/**
 * The two sentences a viewer without playback may say, which are not the
 * same sentence and must never be swapped.
 */
export const NO_PLAYBACK_REASON = freeze({
  // PCS has not built it. A product gap.
  PLAYBACK_NOT_IMPLEMENTED: "PLAYBACK NOT IMPLEMENTED IN THIS VIEWER",
  // The entry has no order to play. A statement about the dictionary.
  NO_INTRINSIC_ORDER: "此條目本身沒有可播放的順序",
});

/*
 * `liveInModes` exists because PLAY looked broken on the boundary/region
 * page. It was not broken: the transport ran, the dial moved from -2.5 to
 * +2.5, and the picture did not change, because a cutting plane does
 * nothing until the page is drawing a cutaway. A control that is inert in
 * the mode the reader is standing in is indistinguishable, on screen, from
 * a control that is dead — and the reader concludes the feature is broken.
 *
 * Null means "live in every mode", which is the case for most pages.
 */
const p = (id, role, note, rulingNeeded = false, liveInModes = null) =>
  freeze({ id, role, note, rulingNeeded, liveInModes: liveInModes ? freeze([...liveInModes]) : null });

/**
 * The inventory. Roles are read from each page's own controls; where the
 * entry's semantics make a control genuinely ambiguous the row says so
 * instead of choosing, because a wrong promotion here is what turns a
 * display setting into an "evolution parameter".
 */
export const VIEWER_CAPABILITY = freeze({
  SPHERE: freeze({
    page: "primitive-sphere.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["r", "cx", "cy", "cz"]),
    params: freeze([
      p("cx", PARAM_ROLE.SPECIMEN_PARAMETER, "centre x"), p("cy", PARAM_ROLE.SPECIMEN_PARAMETER, "centre y"),
      p("cz", PARAM_ROLE.SPECIMEN_PARAMETER, "centre z"), p("r", PARAM_ROLE.SPECIMEN_PARAMETER, "radius"),
    ]),
    note: "a sphere has no order at all; sweeping its radius shows the dictionary's shape family, not a thing growing",
  }),
  ELLIPSOID: freeze({
    page: "primitive-ellipsoid.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["a", "b", "c", "cx", "cy", "cz"]),
    params: freeze([
      p("cx", PARAM_ROLE.SPECIMEN_PARAMETER, "centre x"), p("cy", PARAM_ROLE.SPECIMEN_PARAMETER, "centre y"),
      p("cz", PARAM_ROLE.SPECIMEN_PARAMETER, "centre z"),
      p("a", PARAM_ROLE.SPECIMEN_PARAMETER, "semi-axis a"), p("b", PARAM_ROLE.SPECIMEN_PARAMETER, "semi-axis b"),
      p("c", PARAM_ROLE.SPECIMEN_PARAMETER, "semi-axis c"),
    ]),
    note: "six genuine geometry parameters and no clock",
  }),
  CUBOID: freeze({
    page: "primitive-cuboid.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["a", "b", "c", "cx", "cy", "cz"]),
    params: freeze([
      p("cx", PARAM_ROLE.SPECIMEN_PARAMETER, "centre x"), p("cy", PARAM_ROLE.SPECIMEN_PARAMETER, "centre y"),
      p("cz", PARAM_ROLE.SPECIMEN_PARAMETER, "centre z"),
      p("a", PARAM_ROLE.SPECIMEN_PARAMETER, "side a"), p("b", PARAM_ROLE.SPECIMEN_PARAMETER, "side b"),
      p("c", PARAM_ROLE.SPECIMEN_PARAMETER, "side c"),
    ]),
    note: "same shape as the ellipsoid: geometry only",
  }),
  CYLINDER: freeze({
    page: "primitive-cylinder.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["r", "h", "cx", "cy", "cz"]),
    params: freeze([
      p("cx", PARAM_ROLE.SPECIMEN_PARAMETER, "centre x"), p("cy", PARAM_ROLE.SPECIMEN_PARAMETER, "centre y"),
      p("cz", PARAM_ROLE.SPECIMEN_PARAMETER, "centre z"),
      p("r", PARAM_ROLE.SPECIMEN_PARAMETER, "radius"), p("h", PARAM_ROLE.SPECIMEN_PARAMETER, "height"),
    ]),
    note: "geometry only",
  }),
  CONE: freeze({
    page: "primitive-cone.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["r", "h", "cx", "cy", "cz"]),
    params: freeze([
      p("cx", PARAM_ROLE.SPECIMEN_PARAMETER, "centre x"), p("cy", PARAM_ROLE.SPECIMEN_PARAMETER, "centre y"),
      p("cz", PARAM_ROLE.SPECIMEN_PARAMETER, "centre z"),
      p("r", PARAM_ROLE.SPECIMEN_PARAMETER, "base radius"), p("h", PARAM_ROLE.SPECIMEN_PARAMETER, "height"),
    ]),
    note: "geometry only",
  }),
  POINT_CLOUD: freeze({
    page: "primitive-point-cloud.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_0_NONE,
    sweepable: freeze([]),
    params: freeze([
      p("n", PARAM_ROLE.DISPLAY_SETTING, "how many of the points to draw"),
      p("size", PARAM_ROLE.DISPLAY_SETTING, "marker size, screen only"),
      p("alpha", PARAM_ROLE.DISPLAY_SETTING, "marker opacity"),
    ]),
    // The case Alvin pointed at, and the reason this inventory exists.
    note: "three sliders and not one of them is a clock · a point set has no order, so animating it would invent one · growing the dots is a DISPLAY SETTING PREVIEW and is not an evolution",
    noPlaybackReason: NO_PLAYBACK_REASON.NO_INTRINSIC_ORDER,
  }),
  CURVE: freeze({
    page: "primitive-curve.html", order: ORDER_KIND.PATH_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["probe"]),
    params: freeze([
      p("eps", PARAM_ROLE.SPECIMEN_PARAMETER, "self-intersection tolerance"),
      p("probe", PARAM_ROLE.SPECIMEN_PARAMETER, "position along the curve parameter"),
    ]),
    note: "a curve has a parameter, so sweeping along it shows positions on the curve · it does not show anything moving at a speed",
  }),
  SURFACE: freeze({
    page: "primitive-surface.html", order: ORDER_KIND.FIELD_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["pu", "pv"]),
    params: freeze([
      p("pu", PARAM_ROLE.SPECIMEN_PARAMETER, "probe position in u"),
      p("pv", PARAM_ROLE.SPECIMEN_PARAMETER, "probe position in v"),
    ]),
    note: "two surface parameters, neither of them time",
  }),
  MESH: freeze({
    page: "primitive-mesh.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_0_NONE,
    sweepable: freeze([]),
    params: freeze([p("sub", PARAM_ROLE.SPECIMEN_PARAMETER, "subdivision level", true)]),
    note: "subdivision changes the specimen, but a sweep over it would look like a surface refining itself over time",
    noPlaybackReason: NO_PLAYBACK_REASON.NO_INTRINSIC_ORDER,
  }),
  SOLID: freeze({
    page: "primitive-volume.html", order: ORDER_KIND.FIELD_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["cut"]),
    params: freeze([
      p("cut", PARAM_ROLE.SPECIMEN_PARAMETER, "cutting plane position", false, ["CUTAWAY", "SLICE"]),
      p("rho", PARAM_ROLE.SPECIMEN_PARAMETER, "density parameter", true),
    ]),
    note: "sweeping the cut plane is a tour of one solid, not a solid changing",
  }),
  REGION: freeze({
    page: "primitive-boundary-region.html", order: ORDER_KIND.FIELD_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["cut"]),
    params: freeze([
      p("opacity", PARAM_ROLE.DISPLAY_SETTING, "fill opacity"),
      p("stroke", PARAM_ROLE.DISPLAY_SETTING, "line width"),
      p("res", PARAM_ROLE.DISPLAY_SETTING, "sampling resolution", true),
      p("cut", PARAM_ROLE.SPECIMEN_PARAMETER, "cutting plane position", false, ["CUTAWAY", "SLICE"]),
    ]),
    note: "three of its four controls are about the picture",
  }),
  VECTOR: freeze({
    page: "primitive-vector.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_0_NONE,
    sweepable: freeze([]),
    params: freeze([p("arrow", PARAM_ROLE.DISPLAY_SETTING, "arrow glyph scale")]),
    note: "its one slider is the size of the arrowhead",
    noPlaybackReason: NO_PLAYBACK_REASON.NO_INTRINSIC_ORDER,
  }),
  VECTOR_FIELD: freeze({
    page: "primitive-vector-field.html", order: ORDER_KIND.FIELD_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_0_NONE,
    sweepable: freeze([]),
    params: freeze([
      p("density", PARAM_ROLE.DISPLAY_SETTING, "how many arrows to draw"),
      p("scale", PARAM_ROLE.DISPLAY_SETTING, "arrow length scale"),
      p("clip", PARAM_ROLE.DISPLAY_SETTING, "clipping of long arrows"),
    ]),
    // GPT's α example, and this specimen has no α.
    note: "a field may have a parameter α, and this specimen's three controls are all about drawing arrows · a sweep needs a parameter the field actually has",
    noPlaybackReason: NO_PLAYBACK_REASON.PLAYBACK_NOT_IMPLEMENTED,
  }),
  STREAMLINE: freeze({
    page: "primitive-streamline.html", order: ORDER_KIND.PATH_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze([]),
    params: freeze([
      p("step", PARAM_ROLE.SPECIMEN_PARAMETER, "integration step size"),
      p("radius", PARAM_ROLE.DISPLAY_SETTING, "tube radius"),
    ]),
    note: "a streamline has a parameter along it and this viewer has no control that moves along it · the step size changes the integration, not a position",
    noPlaybackReason: NO_PLAYBACK_REASON.PLAYBACK_NOT_IMPLEMENTED,
  }),
  ISOSURFACE: freeze({
    page: "primitive-isosurface.html", order: ORDER_KIND.FIELD_PARAMETER, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["iso"]),
    params: freeze([
      p("iso", PARAM_ROLE.SPECIMEN_PARAMETER, "the isovalue c"),
      p("res", PARAM_ROLE.DISPLAY_SETTING, "extraction grid resolution", true),
      p("alpha", PARAM_ROLE.DISPLAY_SETTING, "surface opacity"),
    ]),
    // The best Level 1 candidate: one honest mathematical sweep.
    note: "sweeping c walks a family of level sets of one field · that is a mathematical sweep and the strongest Level 1 candidate here",
  }),
  TRAJECTORY: freeze({
    page: "primitive-trajectory.html", order: ORDER_KIND.SOURCE_TIME, level: PLAYBACK_LEVEL.LEVEL_1_SPECIMEN_SWEEP,
    sweepable: freeze(["marker"]),
    params: freeze([
      p("marker", PARAM_ROLE.TIME_PARAMETER, "the time cursor t"),
      p("playback", PARAM_ROLE.DISPLAY_SETTING, "playback rate · not a physical speed"),
      p("samples", PARAM_ROLE.SPECIMEN_PARAMETER, "how finely the analytic trajectory is sampled", true),
      p("trail", PARAM_ROLE.DISPLAY_SETTING, "trail length"),
      p("glyph", PARAM_ROLE.DISPLAY_SETTING, "glyph scale"),
    ]),
    note: "the only viewer that already has a clock · its playback rate is still a display control and not a speed",
  }),
  POINT_STATE_4D: freeze({
    page: "primitive-4d-point-state.html", order: ORDER_KIND.NONE, level: PLAYBACK_LEVEL.LEVEL_0_NONE,
    sweepable: freeze([]),
    params: freeze([p("dscale", PARAM_ROLE.DISPLAY_SETTING, "fourth-component display scale")]),
    note: "a 4D state's fourth component is not time unless the source says so · this viewer's one slider scales how it is drawn",
    noPlaybackReason: NO_PLAYBACK_REASON.PLAYBACK_NOT_IMPLEMENTED,
  }),
});

/** What one entry can do. */
export function capability(primitive) {
  return VIEWER_CAPABILITY[primitive] ?? null;
}

/**
 * Whether a shared controller may offer playback here, and in what words.
 *
 * It consults the declared capability and never the page. A controller that
 * counted range inputs would hand a point cloud a transport bar.
 */
export function playbackOffer(primitive, { mode = "DICTIONARY_SPECIMEN" } = {}) {
  const cap = capability(primitive);
  if (!cap) {
    return freeze({
      kind: "PLAYBACK_OFFER", offered: false, primitive,
      reason: "NOT_IN_CAPABILITY_MANIFEST",
      line: `${primitive} has no declared capability · nothing is offered on a guess`,
    });
  }
  if (cap.level === PLAYBACK_LEVEL.LEVEL_0_NONE) {
    return freeze({
      kind: "PLAYBACK_OFFER", offered: false, primitive,
      reason: cap.noPlaybackReason,
      // A viewer with no playback still has a camera, and saying so is how a
      // reader learns that the thing they can move is the view.
      camera: CAMERA,
      // The distinction GPT drew, kept: a gap in PCS is not silence in a paper.
      aboutTheSource: false,
      isSourceSilent: false,
      line: `${cap.noPlaybackReason} · ${cap.note}`,
    });
  }
  return freeze({
    kind: "PLAYBACK_OFFER",
    offered: true,
    primitive,
    level: cap.level,
    camera: CAMERA,
    // Level 1 only ever sweeps the specimen. The label says which of the four
    // playback identities this is, and it is never SOURCE EVOLUTION.
    label: mode === "SOURCE_BOUND" && cap.order === ORDER_KIND.SOURCE_TIME
      ? "SOURCE STATE PLAYBACK"
      : cap.order === ORDER_KIND.PATH_PARAMETER
        ? "PARAMETRIC PATH PLAYBACK"
        : "SPECIMEN PARAMETER SWEEP",
    sweepable: cap.sweepable,
    timeAxis: cap.order === ORDER_KIND.SOURCE_TIME,
    physicalTimeClaimed: false,
    sourceEvolutionClaimed: false,
    note: cap.note,
    line: `${cap.sweepable.length} sweepable parameter(s) · ${cap.order === ORDER_KIND.SOURCE_TIME ? "has a clock" : "no time axis"}`,
  });
}

/** The inventory's own accounting. */
export function capabilityAudit() {
  const rows = Object.entries(VIEWER_CAPABILITY);
  const params = rows.flatMap(([k, v]) => v.params.map((x) => ({ entry: k, ...x })));
  const byRole = Object.fromEntries(Object.values(PARAM_ROLE).map((r) => [r, params.filter((x) => x.role === r).length]));
  return freeze({
    kind: "VIEWER_CAPABILITY_AUDIT",
    entries: rows.length,
    sliders: params.length,
    byRole: freeze(byRole),
    // Named, because these are the ones a person still has to settle.
    rulingNeeded: freeze(params.filter((x) => x.rulingNeeded).map((x) => `${x.entry}.${x.id} · ${x.note}`)),
    withPlayback: freeze(rows.filter(([, v]) => v.level !== PLAYBACK_LEVEL.LEVEL_0_NONE).map(([k]) => k)),
    withoutPlayback: freeze(rows.filter(([, v]) => v.level === PLAYBACK_LEVEL.LEVEL_0_NONE).map(([k]) => k)),
    withClock: freeze(rows.filter(([, v]) => v.order === ORDER_KIND.SOURCE_TIME).map(([k]) => k)),
    // Stated so the count cannot be read as "seventeen things that animate".
    withCamera: rows.length,
    cameraChangesObject: CAMERA.changesObject,
    line: `${params.length} slider(s) across ${rows.length} viewer(s) · ${byRole.TIME_PARAMETER} of them is a clock`,
  });
}
