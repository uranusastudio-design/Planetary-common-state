/** PCS-MVL · Mathematical dependency graph.
 *
 * A paper is held as nodes and the relations between them, so that the
 * question "what does this theorem actually rest on?" has an answer that can
 * be computed instead of asserted.
 *
 * The rule this module enforces: an unverified premise is not repaired by
 * being depended upon. `derivationBreaks()` reports where a conclusion rests
 * on something that nothing establishes, and `addNode()` refuses to record an
 * AI-written proof as the author's.
 */
export const DEPENDENCY_GRAPH_VERSION = 'pcs-mvl-dependency-graph-0.1.0';

export const NODE_TYPES = Object.freeze([
  'DEFINITION', 'ASSUMPTION', 'AXIOM', 'EQUATION', 'LEMMA', 'PROPOSITION',
  'THEOREM', 'COROLLARY', 'CONJECTURE', 'CONCLUSION', 'EXTERNAL_REFERENCE',
]);

export const RELATION_TYPES = Object.freeze([
  'DEPENDS_ON', 'DERIVED_FROM', 'REQUIRES', 'IMPLIES', 'EQUIVALENT_TO', 'CONTRADICTS', 'REFERENCES',
]);

/** Relations that make the target a premise of the source. */
const PREMISE_RELATIONS = Object.freeze(['DEPENDS_ON', 'DERIVED_FROM', 'REQUIRES']);

/** Who wrote the proof attached to a node. */
export const PROOF_AUTHORSHIP = Object.freeze(['ORIGINAL_PAPER', 'CITED_LITERATURE', 'PCS_RECONSTRUCTION', 'AI_GENERATED', 'ABSENT']);

/** Node types that do not need a proof to be legitimate premises. */
const SELF_STANDING = Object.freeze(['DEFINITION', 'AXIOM', 'ASSUMPTION', 'EXTERNAL_REFERENCE']);

export class GraphError extends Error {
  constructor(code, message) { super(message); this.name = 'GraphError'; this.code = code; }
}
const fail = (code, message) => { throw new GraphError(code, message); };

export function createGraph({ paperId }) {
  if (typeof paperId !== 'string' || !paperId.trim()) fail('INVALID_GRAPH', 'A graph belongs to a registered paper.');
  const nodes = new Map();
  const edges = [];

  function addNode(node) {
    const {
      id, type, statement, page = null, equationNumber = null, latex = null,
      variables = [], conditions = [], domain = null, boundaryConditions = null,
      verificationMethod = null, verificationStatus = 'NOT_RUN', evidence = [],
      proofAuthorship = 'ABSENT', attributedTo = null,
    } = node;
    if (typeof id !== 'string' || !id.trim()) fail('INVALID_NODE', 'Every node needs an id.');
    if (nodes.has(id)) fail('DUPLICATE_ID', `Node ${id} already exists.`);
    if (!NODE_TYPES.includes(type)) fail('INVALID_NODE', `Unknown node type: ${type}`);
    if (typeof statement !== 'string' || !statement.trim()) fail('INVALID_NODE', `Node ${id} needs a statement.`);
    if (!PROOF_AUTHORSHIP.includes(proofAuthorship)) fail('INVALID_NODE', `Unknown proofAuthorship: ${proofAuthorship}`);
    if (proofAuthorship === 'AI_GENERATED' && attributedTo && attributedTo !== 'PCS_MVL') {
      fail('MISATTRIBUTION', `Node ${id}: an AI-generated proof may not be attributed to ${attributedTo}. A gap filled by this laboratory is this laboratory's, not the author's.`);
    }
    if (proofAuthorship === 'PCS_RECONSTRUCTION' && attributedTo === 'ORIGINAL_AUTHOR') {
      fail('MISATTRIBUTION', `Node ${id}: a PCS reconstruction may not be recorded as the original author's proof.`);
    }
    if (!Array.isArray(variables) || !Array.isArray(conditions) || !Array.isArray(evidence)) fail('INVALID_NODE', `Node ${id}: variables, conditions and evidence must be lists.`);
    nodes.set(id, Object.freeze({
      id, type, statement, page, equationNumber, latex,
      variables: Object.freeze([...variables]), conditions: Object.freeze([...conditions]),
      domain, boundaryConditions, verificationMethod, verificationStatus,
      evidence: Object.freeze([...evidence]), proofAuthorship, attributedTo,
    }));
    return id;
  }

  function addRelation({ from, to, type, note = null }) {
    if (!RELATION_TYPES.includes(type)) fail('INVALID_RELATION', `Unknown relation type: ${type}`);
    if (!nodes.has(from)) fail('MISSING_NODE', `Relation source ${from} is not a node.`);
    if (!nodes.has(to)) fail('MISSING_NODE', `Relation target ${to} is not a node.`);
    if (from === to) fail('INVALID_RELATION', `A node cannot ${type} itself (${from}).`);
    edges.push(Object.freeze({ from, to, type, note }));
  }

  /** Every directed cycle over the premise relations. */
  function cycles() {
    const adjacency = new Map([...nodes.keys()].map((id) => [id, []]));
    for (const edge of edges) if (PREMISE_RELATIONS.includes(edge.type)) adjacency.get(edge.from).push(edge.to);
    const found = [], state = new Map(), stack = [];
    const walk = (id) => {
      state.set(id, 'OPEN'); stack.push(id);
      for (const next of adjacency.get(id)) {
        if (state.get(next) === 'OPEN') found.push([...stack.slice(stack.indexOf(next)), next]);
        else if (!state.has(next)) walk(next);
      }
      stack.pop(); state.set(id, 'CLOSED');
    };
    for (const id of nodes.keys()) if (!state.has(id)) walk(id);
    return found;
  }

  /** Variables used in a node's statement that no DEFINITION node introduces. */
  function undefinedVariables() {
    const defined = new Set();
    for (const node of nodes.values()) if (node.type === 'DEFINITION') for (const v of node.variables) defined.add(v);
    const out = [];
    for (const node of nodes.values()) {
      if (node.type === 'DEFINITION') continue;
      const missing = node.variables.filter((v) => !defined.has(v));
      if (missing.length) out.push({ node: node.id, variables: missing });
    }
    return out;
  }

  /** Nodes whose conditions are recorded as unestablished. */
  function missingPremises() {
    const out = [];
    for (const node of nodes.values()) {
      const unmet = node.conditions.filter((condition) => !condition.status || condition.status === 'UNSTATED' || condition.status === 'NOT_ESTABLISHED');
      if (unmet.length) out.push({ node: node.id, conditions: unmet.map((x) => x.statement ?? String(x)) });
    }
    return out;
  }

  /** Lemmas and propositions nothing has checked. */
  const unverifiedLemmas = () => [...nodes.values()]
    .filter((node) => ['LEMMA', 'PROPOSITION', 'THEOREM', 'COROLLARY'].includes(node.type))
    .filter((node) => ['NOT_RUN', 'HOLD', 'UNSUPPORTED', 'FAIL'].includes(node.verificationStatus))
    .map((node) => ({ node: node.id, type: node.type, verificationStatus: node.verificationStatus }));

  /**
   * A derivation break: a node that depends on a premise which is neither
   * self-standing nor established by anything.
   */
  function derivationBreaks() {
    const out = [];
    for (const edge of edges) {
      if (!PREMISE_RELATIONS.includes(edge.type)) continue;
      const premise = nodes.get(edge.to);
      if (SELF_STANDING.includes(premise.type)) continue;
      const established = ['EXTRACTION_VERIFIED', 'NUMERICAL_PASS', 'GEOMETRIC_PASS', 'ANALYTICAL_PASS', 'FORMAL_PASS'].includes(premise.verificationStatus);
      const hasOwnPremises = edges.some((e) => e.from === premise.id && PREMISE_RELATIONS.includes(e.type));
      if (!established && !hasOwnPremises) {
        out.push({ node: edge.from, premise: premise.id, premiseType: premise.type, premiseStatus: premise.verificationStatus, relation: edge.type });
      }
    }
    return out;
  }

  /** Premise relations with no path to an axiom, definition or assumption. */
  function unrootedChains() {
    const out = [];
    for (const node of nodes.values()) {
      if (SELF_STANDING.includes(node.type)) continue;
      const seen = new Set([node.id]); const queue = [node.id]; let rooted = false;
      while (queue.length) {
        const current = queue.shift();
        for (const edge of edges) {
          if (edge.from !== current || !PREMISE_RELATIONS.includes(edge.type)) continue;
          if (SELF_STANDING.includes(nodes.get(edge.to).type)) { rooted = true; break; }
          if (!seen.has(edge.to)) { seen.add(edge.to); queue.push(edge.to); }
        }
        if (rooted) break;
      }
      if (!rooted) out.push(node.id);
    }
    return out;
  }

  /** Transitive premises of a node, so "what does this rest on?" is answerable. */
  function closure(id) {
    if (!nodes.has(id)) fail('MISSING_NODE', `${id} is not a node.`);
    const seen = new Set(), queue = [id];
    while (queue.length) {
      const current = queue.shift();
      for (const edge of edges) {
        if (edge.from !== current || !PREMISE_RELATIONS.includes(edge.type)) continue;
        if (!seen.has(edge.to)) { seen.add(edge.to); queue.push(edge.to); }
      }
    }
    return [...seen];
  }

  function audit() {
    const report = {
      paperId, nodeCount: nodes.size, edgeCount: edges.length,
      cycles: cycles(),
      undefinedVariables: undefinedVariables(),
      missingPremises: missingPremises(),
      unverifiedLemmas: unverifiedLemmas(),
      derivationBreaks: derivationBreaks(),
      unrootedChains: unrootedChains(),
    };
    report.clean = report.cycles.length === 0 && report.undefinedVariables.length === 0
      && report.missingPremises.length === 0 && report.unverifiedLemmas.length === 0
      && report.derivationBreaks.length === 0 && report.unrootedChains.length === 0;
    report.cleanMeans = 'A clean audit means the recorded graph is internally consistent. It does not mean the proof is correct: this checks the bookkeeping of the argument, not the argument.';
    return Object.freeze(report);
  }

  return Object.freeze({
    version: DEPENDENCY_GRAPH_VERSION, paperId,
    addNode, addRelation, audit, closure,
    node: (id) => nodes.get(id),
    nodes: () => [...nodes.values()],
    edges: () => [...edges],
  });
}
