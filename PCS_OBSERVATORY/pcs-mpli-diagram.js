/**
 * MPLI · B0 — Typed Diagram AST
 *
 * Typed nodes, ports, edges and labels, with stable identities and
 * provenance. This is a *structure*, not a picture: nothing in here knows
 * where anything is drawn, and that is deliberate.
 *
 * The Step 1 inventory found that PCS's 17 viewers carry geometric
 * specimens — the shapes resemble strings, the semantics are absent. So the
 * semantic layer is built separately here, and only then will it be decided
 * which of the existing SVG kinds can be reused to draw it.
 *
 * The rule this file exists to enforce:
 *
 *   NO EQUIVALENCE FROM VISUAL GEOMETRY
 *
 * Two diagrams that look the same are two diagrams that look the same.
 */

const freeze = Object.freeze;

export const MPLI_DIAGRAM_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "TYPED_DIAGRAM_AST",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  // B0 keeps the diagram representation generic, as instructed.
  languageClaim: "GENERIC_OPERATOR_DIAGRAM",
  isJaffeLiuChargedString: false,
  closure_condition:
    "every node is typed, every edge joins compatible ports, every diagram carries its "
    + "provenance, and no equivalence can be obtained from appearance",
  does_not_imply: freeze([
    "a generic operator diagram is a verified charged-string diagram",
    "two diagrams drawing the same shape represent the same operator",
    "a well-typed diagram is a true mathematical statement",
  ]),
});

/** What a wire carries. B0 needs one qubit; the enum exists so a second kind cannot be added silently. */
export const WIRE_TYPE = freeze({
  QUBIT: "QUBIT",
  // A qudit strand carrying a charge in Z_d (braid tokens, 2026-12-16).
  QUDIT: "QUDIT",
});

/** What a node is. Nothing here is a charged string — see `languageClaim`. */
export const NODE_KIND = freeze({
  INPUT: "INPUT",
  OUTPUT: "OUTPUT",
  OPERATOR: "OPERATOR",
  SCALAR: "SCALAR",
  // One adjacent-strand braid crossing b_m (pcs-mpli-braid.js token).
  BRAID: "BRAID",
});

export const PORT_DIRECTION = freeze({ IN: "IN", OUT: "OUT" });

export function port({ id, direction, type = WIRE_TYPE.QUBIT } = {}) {
  if (!id) throw new TypeError("a port needs an id · an anonymous port cannot be referred to in a rule");
  if (!Object.hasOwn(PORT_DIRECTION, direction)) throw new TypeError(`unknown port direction ${direction}`);
  if (!Object.hasOwn(WIRE_TYPE, type)) throw new TypeError(`unknown wire type ${type}`);
  return freeze({ kind: "PORT", id, direction, type });
}

/**
 * Provenance, required on every node.
 *
 * `origin` distinguishes what the user typed from what a paper states, and
 * it is never allowed to carry a documentId that nobody produced — the
 * manual-input identity ruling is still open, and MPLI uses
 * USER_PROVIDED_EXPRESSION until Alvin settles it.
 */
export const ORIGIN = freeze({
  // The user typed it. MPLI's default until the manual-input identity
  // ruling is settled.
  USER_PROVIDED_EXPRESSION: "USER_PROVIDED_EXPRESSION",
  // It came from a paper, and the paper can be found.
  SOURCE_BOUND_EXPRESSION: "SOURCE_BOUND_EXPRESSION",
  // It came from a frozen dictionary entry. A specimen, not a source.
  DICTIONARY_SPECIMEN: "DICTIONARY_SPECIMEN",
});

/**
 * Provenance, required on every node.
 *
 * Three origins, matching the integration contract. `PCS_CONSTRUCTED` is
 * deliberately NOT one of them: what produced a node is a different question
 * from where its expression came from, and it lives in `derivedBy`.
 *
 * A rewrite therefore keeps its input's origin. Turning the result of a
 * rewrite into "PCS's own" would launder the user's expression out of its
 * own identity — the same error as promoting a specimen into a source
 * result, pointing the other way.
 *
 * Three guards, written as type errors rather than as policy:
 *   only SOURCE_BOUND_EXPRESSION may carry a documentId, and it must
 *   only DICTIONARY_SPECIMEN may carry an entryId, and it must
 *   a DICTIONARY_SPECIMEN may never carry a documentId
 */
export function provenance({ origin, documentId = null, entryId = null, derivedBy = null, note = null } = {}) {
  if (!Object.hasOwn(ORIGIN, origin)) throw new TypeError(`unknown origin ${origin}`);

  if (origin !== ORIGIN.SOURCE_BOUND_EXPRESSION && documentId !== null) {
    throw new TypeError(
      `only SOURCE_BOUND_EXPRESSION may carry a documentId · ${origin} with a documentId would be a fabricated source`
      + (origin === ORIGIN.DICTIONARY_SPECIMEN
        ? " · a dictionary specimen is not a source-bound result and must not be promoted into one"
        : ""),
    );
  }
  if (origin === ORIGIN.SOURCE_BOUND_EXPRESSION && !documentId) {
    throw new TypeError("SOURCE_BOUND_EXPRESSION without a documentId is a source nobody can find");
  }
  if (origin !== ORIGIN.DICTIONARY_SPECIMEN && entryId !== null) {
    throw new TypeError(`only DICTIONARY_SPECIMEN may carry an entryId · ${origin} does not come from a dictionary entry`);
  }
  if (origin === ORIGIN.DICTIONARY_SPECIMEN && !entryId) {
    throw new TypeError("DICTIONARY_SPECIMEN without an entryId does not say which specimen it is");
  }

  return freeze({
    kind: "PROVENANCE", origin, documentId, entryId,
    // The rule chain that produced this node, if any. Never changes `origin`.
    derivedBy: derivedBy === null ? null : freeze([...derivedBy]),
    note,
  });
}

/**
 * The provenance of a node produced by rewriting another.
 *
 * Keeps the origin and the identity exactly, and appends the rule to the
 * chain. There is no path through this function that changes who the
 * expression belongs to.
 */
export function derivedFrom(prov, ruleId) {
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError("derivedFrom needs a provenance");
  if (!ruleId) throw new TypeError("a derivation must name the rule that produced it");
  return provenance({
    origin: prov.origin,
    documentId: prov.documentId,
    entryId: prov.entryId,
    derivedBy: [...(prov.derivedBy || []), ruleId],
    note: prov.note,
  });
}

export function node({ id, nodeKind, label = null, ports = [], operator = null, scalar = null, braid = null, prov = null } = {}) {
  if (!id) throw new TypeError("a node needs a stable id");
  if (!Object.hasOwn(NODE_KIND, nodeKind)) throw new TypeError(`unknown node kind ${nodeKind}`);
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError(`node ${id} has no provenance`);
  if (nodeKind === NODE_KIND.OPERATOR && !operator) {
    throw new TypeError(`operator node ${id} does not say which operator it is`);
  }
  if (nodeKind === NODE_KIND.SCALAR && !scalar) {
    throw new TypeError(`scalar node ${id} does not say which scalar it is`);
  }
  if (nodeKind === NODE_KIND.BRAID && (!braid || braid.kind !== "BRAID_TOKEN")) {
    throw new TypeError(`braid node ${id} needs a BRAID_TOKEN from pcs-mpli-braid.js`);
  }
  return freeze({
    kind: "NODE", id, nodeKind, label, operator, scalar, braid,
    ports: freeze(ports.map((p) => (p.kind === "PORT" ? p : port(p)))),
    prov,
  });
}

export function edge({ id, from, to } = {}) {
  if (!id) throw new TypeError("an edge needs an id");
  for (const [side, ref] of [["from", from], ["to", to]]) {
    if (!ref || !ref.node || !ref.port) throw new TypeError(`edge ${id} ${side} must name a node and a port`);
  }
  return freeze({ kind: "EDGE", id, from: freeze({ ...from }), to: freeze({ ...to }) });
}

export const TYPE_ERROR = freeze({
  UNKNOWN_NODE: "UNKNOWN_NODE",
  UNKNOWN_PORT: "UNKNOWN_PORT",
  DIRECTION_MISMATCH: "DIRECTION_MISMATCH",
  WIRE_TYPE_MISMATCH: "WIRE_TYPE_MISMATCH",
  PORT_ALREADY_WIRED: "PORT_ALREADY_WIRED",
  DUPLICATE_NODE_ID: "DUPLICATE_NODE_ID",
});

/**
 * A diagram, type-checked on construction.
 *
 * Type checking is structural: an edge must leave an OUT port and arrive at
 * an IN port of the same wire type, and no port may be wired twice. A
 * diagram that fails is returned as a diagram with its errors, not thrown
 * away — the workspace has to be able to show a reader what is wrong.
 */
export function diagram({ id, nodes = [], edges = [], prov = null } = {}) {
  if (!id) throw new TypeError("a diagram needs an id");
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError(`diagram ${id} has no provenance`);

  const errors = [];
  const byId = new Map();
  for (const n of nodes) {
    if (byId.has(n.id)) errors.push(freeze({ code: TYPE_ERROR.DUPLICATE_NODE_ID, at: n.id }));
    byId.set(n.id, n);
  }

  const wired = new Set();
  for (const e of edges) {
    const resolve = (ref, wantDir) => {
      const n = byId.get(ref.node);
      if (!n) { errors.push(freeze({ code: TYPE_ERROR.UNKNOWN_NODE, at: e.id, detail: ref.node })); return null; }
      const p = n.ports.find((q) => q.id === ref.port);
      if (!p) { errors.push(freeze({ code: TYPE_ERROR.UNKNOWN_PORT, at: e.id, detail: `${ref.node}.${ref.port}` })); return null; }
      if (p.direction !== wantDir) {
        errors.push(freeze({ code: TYPE_ERROR.DIRECTION_MISMATCH, at: e.id, detail: `${ref.node}.${ref.port} is ${p.direction}` }));
        return null;
      }
      const key = `${ref.node}.${ref.port}`;
      if (wired.has(key)) { errors.push(freeze({ code: TYPE_ERROR.PORT_ALREADY_WIRED, at: e.id, detail: key })); return null; }
      wired.add(key);
      return p;
    };
    const a = resolve(e.from, PORT_DIRECTION.OUT);
    const b = resolve(e.to, PORT_DIRECTION.IN);
    if (a && b && a.type !== b.type) {
      errors.push(freeze({ code: TYPE_ERROR.WIRE_TYPE_MISMATCH, at: e.id, detail: `${a.type} to ${b.type}` }));
    }
  }

  return freeze({
    kind: "DIAGRAM", id,
    nodes: freeze([...nodes]), edges: freeze([...edges]), prov,
    wellTyped: errors.length === 0,
    errors: freeze(errors),
    languageClaim: MPLI_DIAGRAM_SPEC.languageClaim,
    isJaffeLiuChargedString: false,
  });
}

/**
 * The operator word of a linear diagram, in order.
 *
 * Order is preserved because the algebra is noncommutative; a diagram that
 * reads XZ is not the one that reads ZX, however similar they look.
 */
export function operatorWord(d) {
  if (!d || d.kind !== "DIAGRAM") throw new TypeError("operatorWord needs a diagram");
  const out = [];
  for (const n of d.nodes) {
    if (n.nodeKind === NODE_KIND.OPERATOR) out.push(n.operator);
    if (n.nodeKind === NODE_KIND.SCALAR) out.push(n.scalar);
    if (n.nodeKind === NODE_KIND.BRAID) out.push(n.braid.label);
  }
  return freeze(out);
}

/**
 * Asked whether two diagrams are equivalent because they look alike.
 *
 * Always refuses. The message names the thing it is refusing so that a
 * reader of a stack trace learns the rule, not just that a call failed.
 */
export function equivalenceFromAppearance(a, b) {
  throw new TypeError(
    `two diagrams looking alike is not a mathematical relation between them · `
    + `${a?.id ?? "?"} and ${b?.id ?? "?"} must be compared through the algebra verification layer `
    + "with a rule that names its own source · NO EQUIVALENCE FROM VISUAL GEOMETRY",
  );
}
