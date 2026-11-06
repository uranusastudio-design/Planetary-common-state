/**
 * pcs-geometry-primitives.js — deterministic geometry for mathematical sketches.
 *
 * Every composite is built from primitives rather than being drawn specially:
 * a tube is a segment plus a radius, a neighbourhood is an object plus a
 * thickness, an overlap is a region intersection. That is what stops the
 * renderer from acquiring one bespoke routine per mathematical object.
 *
 * Nothing here is generative. The same scene specification always produces the
 * same geometry, so a sketch can be checked against its inputs.
 */

export const PRIMITIVE = Object.freeze({
  POINT: "POINT", LINE: "LINE", SEGMENT: "SEGMENT", CURVE: "CURVE",
  CIRCLE: "CIRCLE", ELLIPSE: "ELLIPSE", VECTOR: "VECTOR", ANGLE: "ANGLE",
  POLYGON: "POLYGON", REGION: "REGION", BOUNDARY: "BOUNDARY", PLANE: "PLANE",
  SPHERE: "SPHERE", COORDINATE_SYSTEM: "COORDINATE_SYSTEM",
  TRAJECTORY: "TRAJECTORY", SCALAR_FIELD: "SCALAR_FIELD",
  VECTOR_FIELD: "VECTOR_FIELD", INTERSECTION: "INTERSECTION", PROJECTION: "PROJECTION",
});

export const COMPOSITE = Object.freeze({
  TUBE: "TUBE", NEIGHBORHOOD: "NEIGHBORHOOD", OVERLAP: "OVERLAP",
  DIRECTION_FAMILY: "DIRECTION_FAMILY", STREAMLINE: "STREAMLINE",
  TRAJECTORY_SET: "TRAJECTORY_SET",
  // Families of lines that differ only by the rule the lines obey. Rain is
  // many descending lines, a river many converging ones, lightning many
  // branching ones, a wave one periodically deformed one. Keeping them as
  // separate composites over the same SEGMENT and CURVE primitives is what
  // lets two phenomena be compared structurally instead of by appearance.
  BRANCHING: "BRANCHING", CONVERGENCE: "CONVERGENCE", PERIODIC_WAVE: "PERIODIC_WAVE",
  CLOSED_ORBIT: "CLOSED_ORBIT",
  // Expansion from a source, a scatter of discrete bodies, a boundary
  // observed at successive times, and a loop shrinking to a point. The last
  // is the only drawing of simple connectedness that shows the property
  // rather than naming it.
  WAVEFRONT: "WAVEFRONT", PARTICLE_CLOUD: "PARTICLE_CLOUD",
  BOUNDARY_SERIES: "BOUNDARY_SERIES", CONTRACTING_LOOP: "CONTRACTING_LOOP",
});

const frozen = (object) => Object.freeze(object);

// ── primitives ──────────────────────────────────────────────────────────────

export const point = (x, y, z = null) => frozen({ kind: PRIMITIVE.POINT, x, y, z });

export const segment = (from, to, meta = {}) => frozen({
  kind: PRIMITIVE.SEGMENT, from, to, ...meta,
});

export const vector = (origin, dx, dy, dz = null) => frozen({
  kind: PRIMITIVE.VECTOR, origin, dx, dy, dz,
});

export const circle = (center, radius) => frozen({ kind: PRIMITIVE.CIRCLE, center, radius });

export const polygon = (points, meta = {}) => frozen({
  kind: PRIMITIVE.POLYGON, points: frozen([...points]), ...meta,
});

export const region = (boundaryPoints, meta = {}) => frozen({
  kind: PRIMITIVE.REGION, boundary: frozen([...boundaryPoints]), ...meta,
});

export const curve = (points, meta = {}) => frozen({
  kind: PRIMITIVE.CURVE, points: frozen([...points]), ...meta,
});

export const trajectory = (points, meta = {}) => frozen({
  kind: PRIMITIVE.TRAJECTORY, points: frozen([...points]), ...meta,
});

export const coordinateSystem = (dimensions, meta = {}) => frozen({
  kind: PRIMITIVE.COORDINATE_SYSTEM, dimensions, ...meta,
});

// ── composites, built from the primitives above ─────────────────────────────

/** A tube is a segment plus a radius. It is not a separate drawing routine. */
export function tube(core, radius) {
  if (core.kind !== PRIMITIVE.SEGMENT) throw new Error("a tube is built on a SEGMENT");
  return frozen({ kind: COMPOSITE.TUBE, core, radius, built_from: [PRIMITIVE.SEGMENT, "RADIUS"] });
}

/** A neighbourhood is any object plus a thickness. */
export const neighborhood = (object, thickness) => frozen({
  kind: COMPOSITE.NEIGHBORHOOD, object, thickness, built_from: [object.kind, "THICKNESS"],
});

/** Direction family: a set of oriented segments sharing an origin convention. */
export function directionFamily(directions, { length = 1, origin = point(0, 0) } = {}) {
  const members = directions.map((theta) => segment(
    origin,
    point(origin.x + length * Math.cos(theta), origin.y + length * Math.sin(theta)),
    { direction: theta },
  ));
  return frozen({
    kind: COMPOSITE.DIRECTION_FAMILY, members: frozen(members),
    count: members.length, built_from: [PRIMITIVE.SEGMENT],
  });
}

/** Overlap is a region intersection, reported as a count per cell, never guessed. */
export function overlap(tubes, { cell = 0.05, bounds = { x0: -1.5, x1: 1.5, y0: -1.5, y1: 1.5 } } = {}) {
  const counts = new Map();
  for (const t of tubes) {
    const { from, to } = t.core;
    const steps = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (cell / 2)));
    for (let i = 0; i <= steps; i += 1) {
      const s = i / steps;
      const cx = Math.round((from.x + (to.x - from.x) * s) / cell);
      const cy = Math.round((from.y + (to.y - from.y) * s) / cell);
      const key = `${cx},${cy}`;
      if (!counts.has(key)) counts.set(key, new Set());
      counts.get(key).add(t);
    }
  }
  const cells = [...counts.entries()]
    .map(([key, set]) => { const [cx, cy] = key.split(",").map(Number); return { x: cx * cell, y: cy * cell, multiplicity: set.size }; })
    .filter((c) => c.x >= bounds.x0 && c.x <= bounds.x1 && c.y >= bounds.y0 && c.y <= bounds.y1);
  const maxMultiplicity = cells.reduce((m, c) => Math.max(m, c.multiplicity), 0);
  return frozen({
    kind: COMPOSITE.OVERLAP, cells: frozen(cells), cell_size: cell,
    max_multiplicity: maxMultiplicity,
    incident_cells: cells.filter((c) => c.multiplicity > 1).length,
    built_from: [PRIMITIVE.REGION, PRIMITIVE.INTERSECTION],
  });
}

/** A streamline is a curve integrated through a vector field. */
export function streamline(field, start, { steps = 60, dt = 0.05 } = {}) {
  const points = [start];
  let current = start;
  for (let i = 0; i < steps; i += 1) {
    const v = field(current.x, current.y);
    if (!Number.isFinite(v.dx) || !Number.isFinite(v.dy)) break;
    current = point(current.x + v.dx * dt, current.y + v.dy * dt);
    points.push(current);
  }
  return frozen({ kind: COMPOSITE.STREAMLINE, points: frozen(points), built_from: [PRIMITIVE.CURVE, PRIMITIVE.VECTOR_FIELD] });
}

export const trajectorySet = (trajectories, meta = {}) => frozen({
  kind: COMPOSITE.TRAJECTORY_SET, members: frozen([...trajectories]),
  count: trajectories.length, built_from: [PRIMITIVE.TRAJECTORY], ...meta,
});

/** Deterministic pseudo-random source, so a sketch is reproducible. */
export function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 0xffffffff;
  };
}

// ── line families ───────────────────────────────────────────────────────────
// Each is many lines under one rule, and each is built from SEGMENT, CURVE or
// TRAJECTORY rather than from a drawing of its own. The rule is the part that
// carries the phenomenon; the primitive is shared.

/**
 * Recursive bifurcation. Lightning, a river network and a leaf's veins share
 * this structure, which is a claim about geometry and not about mechanism:
 * the same branching figure says nothing about why any of the three branches.
 */
export function branching(root, {
  depth = 4, spread = 0.5, ratio = 0.72, seed = 7, jitter = 0.25,
} = {}) {
  const random = seeded(seed);
  const members = [];
  const grow = (from, angle, length, level) => {
    const to = point(from.x + length * Math.cos(angle), from.y + length * Math.sin(angle));
    members.push(segment(from, to, { level, oriented: "downstream" }));
    if (level >= depth) return;
    for (const side of [-1, 1]) {
      const wobble = (random() * 2 - 1) * jitter * spread;
      grow(to, angle + side * spread + wobble, length * ratio, level + 1);
    }
  };
  grow(root.origin, root.angle, root.length, 1);
  return frozen({
    kind: COMPOSITE.BRANCHING, members: frozen(members), depth,
    count: members.length, terminal_count: members.filter((m) => m.level === depth).length,
    built_from: [PRIMITIVE.SEGMENT],
  });
}

/**
 * Many paths merging into one. A river's tributaries and a watershed's
 * collection are the same figure read in opposite directions, so the direction
 * is recorded rather than implied by the drawing.
 */
export function converging(sources, sink, { steps = 10, direction = "INFLOW" } = {}) {
  const members = sources.map((source) => {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      // Paths bend toward the sink rather than running straight at it, so the
      // figure shows a confluence and not a star.
      const ease = t * t;
      points.push(point(source.x + (sink.x - source.x) * ease, source.y + (sink.y - source.y) * t));
    }
    return trajectory(points, { origin: source });
  });
  return frozen({
    kind: COMPOSITE.CONVERGENCE, members: frozen(members), sink, direction,
    count: members.length, built_from: [PRIMITIVE.TRAJECTORY],
  });
}

/** One line, periodically deformed. Amplitude and wavelength are both stated. */
export function periodicWave({
  amplitude = 0.25, wavelength = 0.8, x0 = -1, x1 = 1, y = 0, phase = 0, samples = 120,
} = {}) {
  const points = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = x0 + ((x1 - x0) * i) / samples;
    points.push(point(x, y + amplitude * Math.sin((2 * Math.PI * (x - x0)) / wavelength + phase)));
  }
  return frozen({
    kind: COMPOSITE.PERIODIC_WAVE, core: curve(points),
    amplitude, wavelength, cycles: (x1 - x0) / wavelength,
    built_from: [PRIMITIVE.CURVE],
  });
}

/**
 * A trajectory that closes. Distinct from an open path on purpose: a closed
 * orbit asserts recurrence, and drawing an open path as if it closed would
 * assert it without evidence.
 */
export function closedOrbit({ center = point(0, 0), rx = 0.6, ry = 0.38, rotation = 0, samples = 96 } = {}) {
  const points = [];
  // Sampled over [0, samples) and then closed by repeating the first point
  // exactly. Sampling through 2*PI instead leaves a last point that differs
  // from the first in the last bits, so the orbit reports itself open and the
  // one property it exists to assert — recurrence — silently fails.
  for (let i = 0; i < samples; i += 1) {
    const th = (2 * Math.PI * i) / samples;
    const x = rx * Math.cos(th), y = ry * Math.sin(th);
    points.push(point(
      center.x + x * Math.cos(rotation) - y * Math.sin(rotation),
      center.y + x * Math.sin(rotation) + y * Math.cos(rotation),
    ));
  }
  points.push(points[0]);
  const closed = points[0] === points[points.length - 1];
  return frozen({
    kind: COMPOSITE.CLOSED_ORBIT, core: trajectory(points, { closed: true }),
    center, closed, built_from: [PRIMITIVE.TRAJECTORY],
  });
}

/**
 * Concentric fronts expanding from a source. An earthquake's waves and a
 * tsunami's propagation are the same figure; the source is drawn separately so
 * a front without a located source cannot be passed off as having one.
 */
export function wavefront(center, { count = 5, first = 0.18, step = 0.17, arc = 2 * Math.PI, start = 0, samples = 72 } = {}) {
  const members = [];
  for (let i = 0; i < count; i += 1) {
    const r = first + i * step;
    const points = [];
    for (let k = 0; k <= samples; k += 1) {
      const th = start + (arc * k) / samples;
      points.push(point(center.x + r * Math.cos(th), center.y + r * Math.sin(th)));
    }
    members.push(curve(points, { radius: r, order: i }));
  }
  return frozen({
    kind: COMPOSITE.WAVEFRONT, members: frozen(members), center, count,
    outermost: first + (count - 1) * step, built_from: [PRIMITIVE.CURVE],
  });
}

/**
 * Discrete bodies with a spread. Dust, spray and falling crystals are points
 * rather than lines, and the count is what is drawn: a density would be a
 * measurement, and none is supplied.
 */
export function particleCloud({ count = 90, cx = 0, cy = 0, spread = 0.6, elongation = 1, seed = 3 } = {}) {
  const random = seeded(seed);
  const members = [];
  for (let i = 0; i < count; i += 1) {
    // Box-Muller, so the scatter is a stated distribution rather than an
    // arbitrary one a reader might take for measured positions.
    const u = Math.max(random(), 1e-9), v = random();
    const radius = Math.sqrt(-2 * Math.log(u)) * spread * 0.5;
    const theta = 2 * Math.PI * v;
    members.push(point(cx + radius * Math.cos(theta) * elongation, cy + radius * Math.sin(theta)));
  }
  return frozen({
    kind: COMPOSITE.PARTICLE_CLOUD, members: frozen(members), count,
    distribution: "ISOTROPIC_GAUSSIAN", spread, built_from: [PRIMITIVE.POINT],
  });
}

/**
 * One boundary at successive times. A glacier's terminus and sea ice extent
 * are drawn this way; the ordering is recorded because a retreat and an
 * advance are the same nested figure read in opposite time order.
 */
export function boundarySeries(boundaries, { order = "EARLIEST_FIRST" } = {}) {
  return frozen({
    kind: COMPOSITE.BOUNDARY_SERIES,
    members: frozen(boundaries.map((b, i) => region(b, { step: i }))),
    count: boundaries.length, order, built_from: [PRIMITIVE.REGION, PRIMITIVE.BOUNDARY],
  });
}

/**
 * A loop on a surface, shrunk toward a point.
 *
 * This is what simple connectedness looks like when it is drawn rather than
 * asserted: every loop contracts. The figure shows one loop contracting, which
 * is an illustration of the property and not a proof of it, and the record
 * says so.
 */
export function contractingLoop({ cx = 0, cy = 0, outer = 0.55, steps = 5, samples = 64, wobble = 0.12 } = {}) {
  const members = [];
  for (let i = 0; i < steps; i += 1) {
    const scale = 1 - i / steps;
    const points = [];
    for (let k = 0; k < samples; k += 1) {
      const th = (2 * Math.PI * k) / samples;
      const r = outer * scale * (1 + wobble * Math.sin(3 * th));
      points.push(point(cx + r * Math.cos(th) * 1.15, cy + r * Math.sin(th) * 0.8));
    }
    points.push(points[0]);
    members.push(curve(points, { step: i, scale }));
  }
  return frozen({
    kind: COMPOSITE.CONTRACTING_LOOP, members: frozen(members), steps,
    contracts_to: point(cx, cy),
    illustrates: "every loop contracts to a point",
    does_not_establish: "that every loop contracts; one contracting loop is an illustration, not a proof",
    built_from: [PRIMITIVE.CURVE],
  });
}
