/**
 * pcs-mathematical-sketch.js — declarative scenes and the sketches built from them.
 *
 * The separation is mandatory: extraction emits a scene SPECIFICATION, and only
 * the builder turns that into geometry. A parser that draws directly cannot be
 * checked, because there is nothing between the source and the picture to
 * inspect.
 *
 * A mathematical sketch keeps position, direction, trajectory, boundary,
 * region, intersection, scale, time and relationship. It discards texture,
 * decoration, invented scenery and any physical property the source did not
 * supply. It is not meant to be pretty; it is meant to be explicable.
 */
import {
  point, segment, region, trajectory, tube, directionFamily, overlap,
  streamline, trajectorySet, coordinateSystem, seeded, curve,
  branching, converging, periodicWave, closedOrbit,
  wavefront, particleCloud, boundarySeries, contractingLoop, vector,
  PRIMITIVE, COMPOSITE,
} from "./pcs-geometry-primitives.js";
import { PROVENANCE, VISUAL_LEVEL, NOT_KNOWN } from "./pcs-source-classification.js";

/** A declarative scene. Contains no geometry — only what to build. */
export function sceneSpec({
  sketchId, space, objects, parameters = {}, sourceObjects = [],
  provenanceType = PROVENANCE.PCS_DERIVED_SKETCH, sourceReference = null,
  supportLevel = NOT_KNOWN.UNSUPPORTED, confidence = "LOW", limitation = null,
} = {}) {
  return Object.freeze({
    sketch_id: sketchId, space, objects: Object.freeze([...objects]),
    parameters: Object.freeze({ ...parameters }),
    source_objects: Object.freeze([...sourceObjects]),
    provenance_type: provenanceType, source_reference: sourceReference,
    support_level: supportLevel, confidence, limitation,
    visual_level: VISUAL_LEVEL.MATHEMATICAL_SKETCH,
  });
}

/**
 * Builds geometry from a scene. Deterministic: the same spec always yields the
 * same sketch, so a picture can be checked against the spec that produced it.
 */
export function buildSketch(spec) {
  const p = spec.parameters;
  const random = seeded(p.seed ?? 12345);
  const built = [];

  for (const object of spec.objects) {
    switch (object) {
      case "COORDINATE_SYSTEM":
        built.push(coordinateSystem(spec.space === "R3" ? 3 : 2));
        break;
      case "UNIT_SEGMENT":
        built.push(segment(point(-0.5, 0), point(0.5, 0), { length: 1 }));
        break;
      case "DIRECTION_FAMILY": {
        const n = p.direction_count ?? 8;
        built.push(directionFamily(
          Array.from({ length: n }, (_, i) => (Math.PI * i) / n),
          { length: p.length ?? 1 },
        ));
        break;
      }
      case "CONTAINING_REGION":
        built.push(region([point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)], { role: "containing" }));
        break;
      case "TUBES": {
        const n = p.direction_count ?? 8;
        const family = directionFamily(Array.from({ length: n }, (_, i) => (Math.PI * i) / n), { length: p.length ?? 1 });
        built.push(...family.members.map((s) => tube(s, p.thickness ?? 0.05)));
        break;
      }
      case "OVERLAP": {
        const tubes = built.filter((o) => o.kind === COMPOSITE.TUBE);
        if (tubes.length) built.push(overlap(tubes, { cell: p.cell ?? 0.05 }));
        break;
      }
      case "TRAJECTORIES": {
        const count = p.trajectory_count ?? 40;
        const spread = p.direction_spread ?? 0.15;   // radians about vertical
        const members = [];
        for (let i = 0; i < count; i += 1) {
          const x0 = (random() * 2 - 1) * (p.width ?? 1);
          const tilt = (random() * 2 - 1) * spread + (p.mean_tilt ?? 0);
          const steps = p.steps ?? 12;
          const points = [];
          for (let s = 0; s <= steps; s += 1) {
            const y = 1 - (2 * s) / steps;
            points.push(point(x0 + (1 - y) * Math.tan(tilt) * 0.5, y));
          }
          members.push(trajectory(points, { tilt }));
        }
        built.push(trajectorySet(members));
        break;
      }
      case "RECEIVING_REGION":
        built.push(region(
          [point(-(p.basin_half_width ?? 0.4), -1), point(p.basin_half_width ?? 0.4, -1),
            point(p.basin_half_width ?? 0.4, -0.9), point(-(p.basin_half_width ?? 0.4), -0.9)],
          { role: "receiving_basin" },
        ));
        break;
      case "VECTOR_FIELD_STREAMLINES": {
        const field = p.rotational
          ? (x, y) => ({ dx: -y, dy: x })
          : (x, y) => ({ dx: p.shear ? 0.4 + 0.3 * y : 0.5, dy: -0.2 });
        const count = p.streamline_count ?? 8;
        for (let i = 0; i < count; i += 1) {
          const t = i / Math.max(1, count - 1);
          // Seeding along the top edge sends a near-uniform field off the
          // plate as one bundle, which reads as a single smear rather than a
          // field. Seeding up the inflow edge spreads the same field across
          // the frame. The default is unchanged so existing views are
          // untouched.
          const start = p.seed_edge === "left"
            ? point(-0.98, -0.85 + 1.7 * t)
            : point(-1 + 2 * t, 1 - 0.2 * t);
          built.push(streamline(field, start, { steps: p.streamline_steps ?? 40, dt: p.streamline_dt ?? 0.04 }));
        }
        break;
      }
      case "LOBED_REGION": {
        // A closed boundary that is not a polygon of four corners. A cloud's
        // and a fire's extent are both "a region held by a boundary", and a
        // trapezoid says something about corners that neither has.
        const lobes = p.lobe_count ?? 7;
        const samples = p.lobe_samples ?? 72;
        const base = p.lobe_radius ?? 0.62;
        const depth = p.lobe_depth ?? 0.16;
        const pts = [];
        for (let i = 0; i < samples; i += 1) {
          const th = (2 * Math.PI * i) / samples;
          const r = base + depth * Math.sin(lobes * th + (p.lobe_phase ?? 0));
          pts.push(point(r * Math.cos(th) * (p.lobe_aspect ?? 1.25), r * Math.sin(th) + (p.lobe_y ?? 0)));
        }
        built.push(region(pts, { role: p.lobe_role ?? "bounded_extent" }));
        break;
      }
      case "CLOUD_REGION":
        built.push(region([point(-0.6, 0.6), point(0.6, 0.6), point(0.5, 0.95), point(-0.5, 0.95)], { role: "cloud" }));
        break;
      case "UPDRAFT":
        built.push(segment(point(0.25, -0.9), point(0.35, 0.6), { role: "updraft", oriented: "up" }));
        break;
      case "DOWNDRAFT":
        built.push(segment(point(-0.2, 0.6), point(-0.25, -0.9), { role: "downdraft", oriented: "down" }));
        break;
      case "OUTFLOW":
        built.push(segment(point(-0.25, -0.9), point(-0.9, -0.95), { role: "outflow" }),
          segment(point(-0.25, -0.9), point(0.6, -0.95), { role: "outflow" }));
        break;
      case "GROUND_BOUNDARY":
        built.push(segment(point(-1, -1), point(1, -1), { role: "ground" }));
        break;
      case "RAIN_BANDS": {
        const bands = p.band_count ?? 4;
        for (let b = 0; b < bands; b += 1) {
          const points = [];
          for (let s = 0; s <= 40; s += 1) {
            const th = (s / 40) * Math.PI * 1.5 + (b * 2 * Math.PI) / bands;
            const r = 0.15 + 0.11 * th;
            points.push(point(r * Math.cos(th), r * Math.sin(th)));
          }
          built.push(trajectory(points, { role: "rain_band", band: b }));
        }
        break;
      }
      // ── line families, one scene object per rule ───────────────────────
      // These are the phenomenon grammar rather than seventeen pictures:
      // lightning, a river network and leaf venation are one BRANCHING_LINES
      // under different parameters, and saying so is the whole point of
      // reducing a phenomenon to its geometry.
      case "BRANCHING_LINES":
        built.push(branching(
          { origin: point(p.root_x ?? 0, p.root_y ?? 0.95), angle: p.root_angle ?? -Math.PI / 2, length: p.root_length ?? 0.5 },
          { depth: p.branch_depth ?? 4, spread: p.branch_spread ?? 0.5, ratio: p.branch_ratio ?? 0.72, seed: p.seed ?? 7 },
        ));
        break;
      case "CONVERGING_LINES": {
        const n = p.source_count ?? 6;
        const sources = Array.from({ length: n }, (_, i) => point(
          -1 + (2 * (i + 0.5)) / n,
          (p.source_y ?? 0.9) - (i % 2) * 0.12,
        ));
        built.push(converging(sources, point(p.sink_x ?? 0, p.sink_y ?? -0.95), { direction: p.flow_direction ?? "INFLOW" }));
        break;
      }
      case "PERIODIC_WAVE":
        built.push(periodicWave({
          amplitude: p.amplitude ?? 0.22, wavelength: p.wavelength ?? 0.7,
          y: p.baseline ?? 0, phase: p.phase ?? 0,
        }));
        break;
      case "CLOSED_ORBIT":
        built.push(closedOrbit({
          rx: p.orbit_rx ?? 0.6, ry: p.orbit_ry ?? 0.36, rotation: p.orbit_rotation ?? 0,
        }));
        break;
      case "GENERAL_CURVE": {
        // A curve with no phenomenon attached: the shape only, for a source
        // that says "a curve" and nothing more about which curve.
        const samples = p.samples ?? 80;
        const points = [];
        for (let i = 0; i <= samples; i += 1) {
          const t = -1 + (2 * i) / samples;
          points.push(point(t, (p.curve_scale ?? 0.55) * (t ** 3 - t)));
        }
        built.push(curve(points, { role: "unspecified_curve" }));
        break;
      }
      case "ROTATIONAL_FIELD": {
        const field = (x, y) => ({ dx: -y - (p.inflow ?? 0.18) * x, dy: x - (p.inflow ?? 0.18) * y });
        const n = p.streamline_count ?? 10;
        for (let i = 0; i < n; i += 1) {
          const th = (2 * Math.PI * i) / n;
          built.push(streamline(field, point(0.95 * Math.cos(th), 0.95 * Math.sin(th)), { steps: 60, dt: 0.045 }));
        }
        break;
      }
      case "FIELD_CENTER":
        built.push(point(p.center_x ?? 0, p.center_y ?? 0));
        break;

      case "SHEAR_PROFILE": {
        // Layers at different heights, each moving at a rate proportional to
        // its height. The arrow lengths are the whole claim: position
        // differs, so velocity differs — a gradient drawn, not a stress.
        const rows = p.shear_rows ?? 6;
        const cols = p.shear_cols ?? 4;
        for (let r = 0; r < rows; r += 1) {
          const y = -0.8 + (1.6 * r) / Math.max(1, rows - 1);
          const speed = (p.shear_base ?? 0.08) + (p.shear_gain ?? 0.2) * (y + 0.8);
          for (let c = 0; c < cols; c += 1) {
            const x = -0.95 + (1.5 * c) / Math.max(1, cols - 1) * (1 - 0.25 * (r / rows));
            built.push(vector(point(x, y), speed, 0));
          }
        }
        built.push(segment(point(-1, -0.95), point(1, -0.95), { role: "no_slip_boundary" }));
        break;
      }
      case "COMPRESSION_FRONT": {
        // Sparse upstream, dense downstream, a front between. Spacing is the
        // drawn quantity; the pressure behind it is not.
        const fx = p.front_x ?? 0.15;
        const random = seeded(p.seed ?? 21);
        const sparse = p.sparse_count ?? 18;
        const dense = p.dense_count ?? 70;
        for (let i = 0; i < sparse; i += 1) built.push(point(-0.95 + random() * (fx + 0.9), -0.85 + random() * 1.7));
        for (let i = 0; i < dense; i += 1) built.push(point(fx + 0.04 + random() * 0.5, -0.85 + random() * 1.7));
        built.push(segment(point(fx, -0.95), point(fx, 0.95), { role: "front" }));
        for (let i = 0; i < 4; i += 1) {
          const y = -0.6 + 0.4 * i;
          built.push(vector(point(-0.7, y), 0.45, 0));
        }
        break;
      }
      case "STRETCH_PAIR": {
        // The same two marked points before and after. Only the distance
        // between them is asserted to change.
        const before = p.stretch_before ?? 0.5;
        const after = p.stretch_after ?? 1.5;
        for (const [y, half] of [[0.45, before / 2], [-0.45, after / 2]]) {
          built.push(point(-half, y), point(half, y));
          built.push(segment(point(-half, y), point(half, y), { role: "separation" }));
        }
        built.push(segment(point(0, 0.3), point(0, -0.28), { direction: -Math.PI / 2, role: "before_to_after" }));
        break;
      }
      case "FRACTURE_TRACE": {
        // A connected line becomes a stepped crack, and the crack branches.
        // Drawn with the same branching rule as lightning, and recorded with a
        // different verb, because the shape is shared and the cause is not.
        const pts = [];
        const random = seeded(p.seed ?? 31);
        let x = -0.95, y = 0.35;
        while (x < 0.95) {
          pts.push(point(x, y));
          x += 0.12 + random() * 0.08;
          y -= 0.05 + random() * 0.12;
        }
        built.push(curve(pts, { role: "crack" }));
        const mid = pts[Math.floor(pts.length / 2)];
        built.push(branching(
          { origin: mid, angle: -Math.PI / 2.4, length: 0.28 },
          { depth: p.branch_depth ?? 3, spread: 0.45, ratio: 0.7, seed: p.seed ?? 31 },
        ));
        break;
      }
      case "NUCLEATION_GROWTH": {
        // Scattered bodies, one of which becomes a nucleus that grows by
        // branching. The scatter is drawn first so the nucleus is visibly one
        // of them rather than a separate object.
        const random = seeded(p.seed ?? 41);
        const n = p.scatter_count ?? 36;
        for (let i = 0; i < n; i += 1) built.push(point((random() * 2 - 1) * 0.95, (random() * 2 - 1) * 0.95));
        const nucleus = point(p.nucleus_x ?? 0, p.nucleus_y ?? -0.1);
        built.push(nucleus);
        for (const angle of [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3]) {
          built.push(branching(
            { origin: nucleus, angle, length: p.growth_length ?? 0.26 },
            { depth: p.growth_depth ?? 3, spread: 0.55, ratio: 0.66, seed: p.seed ?? 41, jitter: 0.05 },
          ));
        }
        break;
      }
      case "RADIANT_LINES": {
        // Trajectories leaving one point. Geometrically this is the
        // convergence figure with time reversed, which is precisely why the
        // frame has to be recorded: the radiant is where parallel paths
        // appear to meet, not where anything starts.
        const n = p.radiant_count ?? 14;
        const rx = p.radiant_x ?? 0.1, ry = p.radiant_y ?? 0.45;
        const inner = p.radiant_inner ?? 0.12;
        for (let i = 0; i < n; i += 1) {
          const th = (2 * Math.PI * i) / n + (p.radiant_phase ?? 0.2);
          const reach = p.radiant_reach ?? 1.1;
          const points = [];
          const steps = p.steps ?? 10;
          for (let k = 0; k <= steps; k += 1) {
            const t = inner + (reach - inner) * (k / steps);
            points.push(point(rx + t * Math.cos(th), ry + t * Math.sin(th)));
          }
          built.push(trajectory(points, { bearing: th, role: "apparent_track" }));
        }
        built.push(point(rx, ry, null));
        break;
      }
      case "POINT_SOURCE":
        built.push(point(p.source_x ?? 0, p.source_y ?? 0));
        break;
      case "WAVEFRONT":
        built.push(wavefront(point(p.source_x ?? 0, p.source_y ?? 0), {
          count: p.front_count ?? 5, first: p.front_first ?? 0.18, step: p.front_step ?? 0.17,
          arc: p.front_arc ?? 2 * Math.PI, start: p.front_start ?? 0,
        }));
        break;
      case "PARTICLE_CLOUD":
        built.push(particleCloud({
          count: p.particle_count ?? 90, cx: p.cloud_x ?? 0, cy: p.cloud_y ?? 0,
          spread: p.particle_spread ?? 0.6, elongation: p.particle_elongation ?? 1,
          seed: p.seed ?? 3,
        }));
        break;
      case "RISING_PLUME": {
        // A column that widens as it rises. Drawn as trajectories so that the
        // spread is the figure's claim and the height is not: no altitude is
        // asserted by a sketch in a unit box.
        const n = p.plume_count ?? 22;
        const random = seeded(p.seed ?? 9);
        const members = [];
        for (let i = 0; i < n; i += 1) {
          const x0 = (random() * 2 - 1) * (p.vent_half_width ?? 0.06);
          const drift = (random() * 2 - 1) * (p.plume_spread ?? 0.75);
          const steps = p.steps ?? 14;
          const points = [];
          for (let k = 0; k <= steps; k += 1) {
            const t = k / steps;
            points.push(point(x0 + drift * t * t, -0.95 + 1.8 * t));
          }
          members.push(trajectory(points, { drift }));
        }
        built.push(trajectorySet(members, { role: "plume" }));
        break;
      }
      case "RETREATING_BOUNDARY": {
        const steps = p.retreat_steps ?? 4;
        const samples = p.retreat_samples ?? 60;
        const boundaries = [];
        for (let i = 0; i < steps; i += 1) {
          const scale = 1 - i * (p.retreat_rate ?? 0.17);
          const pts = [];
          for (let k = 0; k < samples; k += 1) {
            const th = (2 * Math.PI * k) / samples;
            const r = (p.retreat_radius ?? 0.72) * scale * (1 + 0.1 * Math.sin(5 * th + i));
            pts.push(point(r * Math.cos(th) * 1.2, r * Math.sin(th) * 0.8));
          }
          boundaries.push(pts);
        }
        built.push(boundarySeries(boundaries, { order: p.retreat_order ?? "EARLIEST_FIRST" }));
        break;
      }
      case "RIDGE_LINE": {
        // A ridge and the divide it defines: two slopes meeting along a crest.
        const samples = p.ridge_samples ?? 60;
        const crest = [];
        for (let i = 0; i <= samples; i += 1) {
          const t = -1 + (2 * i) / samples;
          crest.push(point(t, (p.ridge_height ?? 0.45) * Math.exp(-((t / (p.ridge_width ?? 0.5)) ** 2)) - 0.1));
        }
        built.push(curve(crest, { role: "crest" }));
        const n = p.slope_count ?? 8;
        for (let i = 1; i < n; i += 1) {
          const t = -0.9 + (1.8 * i) / n;
          const yc = (p.ridge_height ?? 0.45) * Math.exp(-((t / (p.ridge_width ?? 0.5)) ** 2)) - 0.1;
          const side = t < 0 ? -1 : 1;
          built.push(segment(point(t, yc), point(t + side * 0.28, yc - 0.42), { direction: 0, role: "slope" }));
        }
        break;
      }

      // ── mathematical scenes ────────────────────────────────────────────
      case "COMPLEX_PLANE":
        built.push(coordinateSystem(2, { role: "complex_plane", real_axis: "horizontal", imaginary_axis: "vertical" }));
        break;
      case "CRITICAL_STRIP":
        // The strip 0 < Re(s) < 1, as a region. It is where the question
        // lives, and it is drawn because the source states it.
        built.push(region(
          [point(p.strip_x0 ?? -0.6, -1), point(p.strip_x1 ?? 0.6, -1), point(p.strip_x1 ?? 0.6, 1), point(p.strip_x0 ?? -0.6, 1)],
          { role: "critical_strip" },
        ));
        break;
      case "CRITICAL_LINE":
        // The line only. No zero is placed on it, and that omission is the
        // figure's entire discipline: where the zeros lie is the open
        // question, and a drawing that marks them has answered it.
        built.push(segment(point(p.critical_x ?? 0, -1), point(p.critical_x ?? 0, 1), { role: "critical_line" }));
        break;
      case "ZERO_SET": {
        // Marked points on an axis, with no line claimed for them. Used where
        // a source says a zero set exists, not where it says where.
        const n = p.zero_count ?? 5;
        const random = seeded(p.seed ?? 5);
        for (let i = 0; i < n; i += 1) built.push(point((random() * 2 - 1) * 0.8, (random() * 2 - 1) * 0.8));
        break;
      }
      case "CONTRACTING_LOOP":
        built.push(contractingLoop({
          outer: p.loop_outer ?? 0.55, steps: p.loop_steps ?? 5, wobble: p.loop_wobble ?? 0.12,
        }));
        break;
      case "SURFACE_OUTLINE":
        built.push(curve((() => {
          const pts = []; const samples = p.outline_samples ?? 80;
          for (let k = 0; k <= samples; k += 1) {
            const th = (2 * Math.PI * k) / samples;
            pts.push(point(0.88 * Math.cos(th), 0.66 * Math.sin(th)));
          }
          return pts;
        })(), { role: "surface_outline" }));
        break;

      default:
        built.push({ kind: "UNSUPPORTED_OBJECT", requested: object });
    }
  }

  return Object.freeze({
    sketch_id: spec.sketch_id,
    spec,
    geometry: Object.freeze(built),
    primitives_used: Object.freeze([...new Set(built.map((o) => o.kind))]),
    // Anything the spec asked for that this builder cannot make is reported,
    // never silently omitted.
    unsupported: Object.freeze(built.filter((o) => o.kind === "UNSUPPORTED_OBJECT").map((o) => o.requested)),
  });
}

/** Geometric features, for querying the phenomenon library. */
export function extractFeatures(sketch) {
  const g = sketch.geometry;
  const trajectories = g.filter((o) => o.kind === COMPOSITE.TRAJECTORY_SET);
  const tilts = trajectories.flatMap((t) => t.members.map((m) => m.tilt)).filter(Number.isFinite);
  const ov = g.find((o) => o.kind === COMPOSITE.OVERLAP);
  // Horizontal extent of the trajectory field. RAIN-002 and RAIN-003 differ
  // precisely on localisation ("broad region" vs "strongly localised"), so
  // that has to be measured from the geometry rather than assumed.
  const xs = trajectories.flatMap((t) => t.members.flatMap((m) => m.points.map((pt) => pt.x)));

  // null, never zero, for the three quantities that need inputs to exist
  // before they mean anything. The spread of no directions and the extent of
  // no trajectories are not zero, and an overlap that was never built is not
  // an overlap of nothing. Booleans below are always determinable, so false
  // there really does mean absent.
  const spread = tilts.length ? Number((Math.max(...tilts) - Math.min(...tilts)).toFixed(4)) : null;
  const extent = xs.length ? Number((Math.max(...xs) - Math.min(...xs)).toFixed(4)) : null;

  return Object.freeze({
    TRAJECTORY_SET: trajectories.reduce((n, t) => n + t.count, 0),
    DIRECTIONAL_SPREAD: spread,
    BOUNDED_REGION: g.some((o) => o.kind === PRIMITIVE.REGION),
    VECTOR_FIELD: g.some((o) => o.kind === COMPOSITE.STREAMLINE),
    OVERLAP: ov ? ov.max_multiplicity : null,
    COLLECTION_BOUNDARY: g.some((o) => o.role === "receiving_basin" || o.role === "ground"),
    HORIZONTAL_EXTENT: extent,
    ROTATION: g.some((o) => o.role === "rain_band"),
    VERTICAL_FLOW: g.some((o) => o.role === "updraft" || o.role === "downdraft"),
    TIME_DEPENDENCE: Boolean(sketch.spec.parameters.time_dependent),
  });
}
