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
import { readScope, scopeSupports } from './scope-reading.mjs';

export const DEPENDENCY_GRAPH_VERSION = 'pcs-mvl-dependency-graph-0.1.0';

export const NODE_TYPES = Object.freeze([
  'DEFINITION', 'AXIOM',
  // U7, gap 8. `ASSUMPTION` used to be one type and self-standing, which made
  // it the cheapest way past this module's strongest check: relabel a hard
  // lemma as an assumption and it vanishes from the audit entirely. The three
  // kinds below are not a taxonomy for its own sake. They are the question
  // "is the paper ENTITLED to this, or does it owe a proof of it?", asked once
  // per node and answered in the node.
  'ASSUMPTION_GRANTED', 'ASSUMPTION_LOAD_BEARING', 'ASSUMPTION_UNCLASSIFIED',
  'EQUATION', 'LEMMA', 'PROPOSITION',
  'THEOREM', 'COROLLARY', 'CONJECTURE', 'CONCLUSION', 'EXTERNAL_REFERENCE',
]);

/** Spellings accepted on input and recorded as something else.
 *
 *  A bare `ASSUMPTION` says the distinction was not made. U7's rule is that
 *  where it cannot be read the node is UNCLASSIFIED and treated as
 *  load-bearing: the burden falls on the claim, not on the reader. So the old
 *  spelling still parses, and it no longer hides anything. */
export const DEPRECATED_NODE_TYPES = Object.freeze({
  ASSUMPTION: 'ASSUMPTION_UNCLASSIFIED',
});

export const RELATION_TYPES = Object.freeze([
  'DEPENDS_ON', 'DERIVED_FROM', 'REQUIRES', 'IMPLIES', 'EQUIVALENT_TO', 'CONTRADICTS', 'REFERENCES',
]);

/** Relations that make the target a premise of the source. */
const PREMISE_RELATIONS = Object.freeze(['DEPENDS_ON', 'DERIVED_FROM', 'REQUIRES']);

/** Who wrote the proof attached to a node. */
export const PROOF_AUTHORSHIP = Object.freeze(['ORIGINAL_PAPER', 'CITED_LITERATURE', 'PCS_RECONSTRUCTION', 'AI_GENERATED', 'ABSENT']);

/** Node types that do not need a proof to be legitimate premises.
 *
 *  U7 removes two entries that were here. `ASSUMPTION` is gone because only
 *  `ASSUMPTION_GRANTED` is something a paper is entitled to; the other two
 *  kinds owe a proof and are now unrooted chains, which is what gap 8 asked
 *  for. `EXTERNAL_REFERENCE` is gone because a cited theorem was being
 *  accepted without anyone checking that its hypotheses hold in the citing
 *  context — gap 9. It is self-standing only once they are discharged, which
 *  `externalReferenceIsDischarged` decides per node rather than by type. */
const SELF_STANDING = Object.freeze(['DEFINITION', 'AXIOM', 'ASSUMPTION_GRANTED']);

/** How a cited theorem's hypothesis may be discharged in the citing context.
 *
 *  U4's discipline: the caller does not hand over a verdict. They record how
 *  the hypothesis was met, and this module decides whether that counts. */
export const HYPOTHESIS_DISCHARGE = Object.freeze({
  /** A node in THIS graph establishes it, and that node's own status is
   *  checked here. Recomputed, not asserted. */
  DISCHARGED_BY_NODE: 'DISCHARGED_BY_NODE',
  /** A named human reviewer, with a date and a stated reason. A tool is not a
   *  reviewer. */
  DISCHARGED_BY_REVIEWER: 'DISCHARGED_BY_REVIEWER',
  /** Nothing has met it. The default, and the honest answer for a citation
   *  nobody has examined. */
  OUTSTANDING: 'OUTSTANDING',
});

/** Statuses that count as a node having been established by something. */
const ESTABLISHED_STATUSES = Object.freeze([
  'EXTRACTION_VERIFIED', 'NUMERICAL_PASS', 'GEOMETRIC_PASS', 'ANALYTICAL_PASS', 'FORMAL_PASS',
]);

const NOT_A_REVIEWER = /^(?:tool|parser|auto|automatic|script|system|pcs|pcs_mvl|mvl|ai|bot|claude|gpt)$/i;
const MIN_REASONING = 30;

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
      // U7. The set this statement was established over, and the hypotheses a
      // citation carries. Both default to "not stated", which is reported as
      // not stated and never read as "unbounded" or "none".
      scope = null, hypotheses = [],
    } = node;
    if (typeof id !== 'string' || !id.trim()) fail('INVALID_NODE', 'Every node needs an id.');
    if (nodes.has(id)) fail('DUPLICATE_ID', `Node ${id} already exists.`);
    const recordedType = DEPRECATED_NODE_TYPES[type] ?? type;
    if (!NODE_TYPES.includes(recordedType)) fail('INVALID_NODE', `Unknown node type: ${type}`);
    if (!Array.isArray(hypotheses)) fail('INVALID_NODE', `Node ${id}: hypotheses must be a list.`);
    if (hypotheses.length && recordedType !== 'EXTERNAL_REFERENCE') {
      fail('INVALID_NODE',
        `Node ${id}: hypotheses belong to an EXTERNAL_REFERENCE. A statement this paper `
        + 'proves carries its conditions in `conditions`, which is a different question: '
        + 'conditions are what the statement needs, hypotheses are what a CITED result '
        + 'needs before this paper may use it.');
    }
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
      id, type: recordedType, statement, page, equationNumber, latex,
      variables: Object.freeze([...variables]), conditions: Object.freeze([...conditions]),
      domain, boundaryConditions, verificationMethod, verificationStatus,
      evidence: Object.freeze([...evidence]), proofAuthorship, attributedTo,
      // The scope as declared, or as read from the statement when it was not
      // declared. `readScope` returns NOT_ESTABLISHED where it cannot tell,
      // which is reported rather than filled in.
      scope: Object.freeze(scope ?? readScope(statement)),
      scopeSource: scope ? 'DECLARED' : 'READ_FROM_STATEMENT',
      hypotheses: Object.freeze(hypotheses.map((h) => Object.freeze({ ...h }))),
      ...(type !== recordedType ? { typeAsGiven: type } : {}),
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

  /* ---- U7 · a citation's hypotheses, decided here ---------------------- */

  /** Whether one hypothesis of a cited result is discharged in this context.
   *
   *  The caller records HOW; this decides WHETHER. A `discharged: true` from
   *  the caller is not consulted and is not a field this module reads. */
  function hypothesisStatus(hypothesis) {
    const discharge = hypothesis?.discharge ?? {};
    const kind = discharge.kind ?? HYPOTHESIS_DISCHARGE.OUTSTANDING;

    if (kind === HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE) {
      const by = nodes.get(discharge.node);
      if (!by) {
        return { discharged: false, kind, reason: 'DISCHARGING_NODE_NOT_IN_GRAPH',
          detail: `${String(discharge.node)} is not a node of this graph` };
      }
      if (!ESTABLISHED_STATUSES.includes(by.verificationStatus) && !SELF_STANDING.includes(by.type)) {
        return { discharged: false, kind, reason: 'DISCHARGING_NODE_NOT_ESTABLISHED',
          detail: `${by.id} is ${by.verificationStatus}, so it does not discharge anything` };
      }
      return { discharged: true, kind, by: by.id,
        detail: `${by.id} establishes it (${by.type}, ${by.verificationStatus})` };
    }

    if (kind === HYPOTHESIS_DISCHARGE.DISCHARGED_BY_REVIEWER) {
      const { reviewer, reviewedOn, reasoning } = discharge;
      if (typeof reviewer !== 'string' || !reviewer.trim() || NOT_A_REVIEWER.test(reviewer.trim())) {
        return { discharged: false, kind, reason: 'NOT_A_NAMED_REVIEWER',
          detail: 'a hypothesis is discharged by a person, named. A tool is not a reviewer' };
      }
      if (!reviewedOn) {
        return { discharged: false, kind, reason: 'NO_REVIEW_DATE',
          detail: 'a review with no date cannot be placed against the version it reviewed' };
      }
      if (typeof reasoning !== 'string' || reasoning.trim().length < MIN_REASONING) {
        return { discharged: false, kind, reason: 'NO_STATED_REASONING',
          detail: `the reviewer must state why the hypothesis holds here, in at least `
            + `${MIN_REASONING} characters` };
      }
      return { discharged: true, kind, by: reviewer, detail: `${reviewer} checked it on ${reviewedOn}` };
    }

    return { discharged: false, kind: HYPOTHESIS_DISCHARGE.OUTSTANDING,
      reason: 'OUTSTANDING', detail: 'nothing has met this hypothesis in the citing context' };
  }

  /** An EXTERNAL_REFERENCE is a legitimate premise only once every hypothesis
   *  it carries is discharged. A citation with NO recorded hypotheses is not
   *  discharged either: a cited theorem with no hypotheses listed is a
   *  citation nobody has read, not a theorem without conditions. */
  function externalReferenceIsDischarged(node) {
    if (!node.hypotheses.length) return false;
    return node.hypotheses.every((h) => hypothesisStatus(h).discharged);
  }

  const premiseIsSelfStanding = (node) => (
    node.type === 'EXTERNAL_REFERENCE'
      ? externalReferenceIsDischarged(node)
      : SELF_STANDING.includes(node.type)
  );

  /** Citations whose hypotheses are not all met here. */
  function hypothesesUnchecked() {
    const out = [];
    for (const node of nodes.values()) {
      if (node.type !== 'EXTERNAL_REFERENCE') continue;
      const cited = edges.some((e) => e.to === node.id && PREMISE_RELATIONS.includes(e.type));
      if (!cited) continue;
      if (!node.hypotheses.length) {
        out.push({
          node: node.id, reason: 'HYPOTHESES_NOT_RECORDED',
          detail: 'this paper depends on a cited result whose hypotheses nobody has '
            + 'written down. An empty list is not a theorem without conditions.',
          outstanding: [],
        });
        continue;
      }
      const outstanding = node.hypotheses
        .map((h) => ({ hypothesis: h.statement ?? String(h), ...hypothesisStatus(h) }))
        .filter((h) => !h.discharged);
      if (outstanding.length) {
        out.push({
          node: node.id, reason: 'HYPOTHESES_UNCHECKED',
          detail: `${outstanding.length} of ${node.hypotheses.length} hypotheses of this `
            + 'cited result are not met in the citing context',
          outstanding: outstanding.map((h) => ({ hypothesis: h.hypothesis, reason: h.reason, detail: h.detail })),
        });
      }
    }
    return out;
  }

  /** U7 · premises established over a smaller set than the conclusion asserts. */
  function scopeWidening() {
    const out = [];
    for (const edge of edges) {
      if (!PREMISE_RELATIONS.includes(edge.type)) continue;
      const conclusion = nodes.get(edge.from);
      const premise = nodes.get(edge.to);
      if (SELF_STANDING.includes(premise.type)) continue;
      const verdict = scopeSupports({ premise: premise.scope, conclusion: conclusion.scope });
      if (verdict.support !== 'SCOPE_WIDENING') continue;
      out.push({
        conclusion: conclusion.id, premise: premise.id, relation: edge.type,
        premiseScope: premise.scope.kind, premiseBound: premise.scope.bound ?? null,
        conclusionScope: conclusion.scope.kind,
        detail: verdict.detail, means: verdict.means,
      });
    }
    return out;
  }

  /** Edges whose scope comparison was NOT made. Reported apart from the
   *  widenings, because "none found" and "not compared" are different facts. */
  function scopeNotEstablished() {
    const out = [];
    for (const edge of edges) {
      if (!PREMISE_RELATIONS.includes(edge.type)) continue;
      const conclusion = nodes.get(edge.from);
      const premise = nodes.get(edge.to);
      if (SELF_STANDING.includes(premise.type)) continue;
      const verdict = scopeSupports({ premise: premise.scope, conclusion: conclusion.scope });
      if (verdict.support !== 'SCOPE_NOT_ESTABLISHED') continue;
      out.push({
        conclusion: conclusion.id, premise: premise.id,
        premiseScope: premise.scope.kind, conclusionScope: conclusion.scope.kind,
        detail: verdict.detail,
      });
    }
    return out;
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
      if (premiseIsSelfStanding(premise)) continue;
      const established = ESTABLISHED_STATUSES.includes(premise.verificationStatus);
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
      if (premiseIsSelfStanding(node)) continue;
      const seen = new Set([node.id]); const queue = [node.id]; let rooted = false;
      while (queue.length) {
        const current = queue.shift();
        for (const edge of edges) {
          if (edge.from !== current || !PREMISE_RELATIONS.includes(edge.type)) continue;
          if (premiseIsSelfStanding(nodes.get(edge.to))) { rooted = true; break; }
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
      // U7, gaps 9 and 10.
      hypothesesUnchecked: hypothesesUnchecked(),
      scopeWidening: scopeWidening(),
      scopeNotEstablished: scopeNotEstablished(),
    };
    report.clean = report.cycles.length === 0 && report.undefinedVariables.length === 0
      && report.missingPremises.length === 0 && report.unverifiedLemmas.length === 0
      && report.derivationBreaks.length === 0 && report.unrootedChains.length === 0
      && report.hypothesesUnchecked.length === 0 && report.scopeWidening.length === 0;
    report.cleanMeans = 'A clean audit means the recorded graph is internally consistent. It does not mean the proof is correct: this checks the bookkeeping of the argument, not the argument.';
    report.scopeNotEstablishedMeans =
      'Edges whose scope comparison was NOT MADE, because one of the two scopes could not '
      + 'be read from its statement. These do NOT affect `clean`, and that is a deliberate '
      + 'asymmetry: refusing to compare is not a finding of over-reach, and flagging every '
      + 'statement this reader cannot parse would make the audit useless. An empty '
      + 'scopeWidening list beside a non-empty list here means no widening was FOUND.';
    return Object.freeze(report);
  }

  return Object.freeze({
    version: DEPENDENCY_GRAPH_VERSION, paperId,
    addNode, addRelation, audit, closure,
    hypothesisStatus,
    node: (id) => nodes.get(id),
    nodes: () => [...nodes.values()],
    edges: () => [...edges],
  });
}
