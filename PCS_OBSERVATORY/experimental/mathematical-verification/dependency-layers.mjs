/* Three layers, counted apart.
 *
 * GPT's ruling of 2026-12-18 settled something I had wrong. I had been
 * treating a `\ref` inside a proof as a dependency. It is not. A reference
 * can be background, a comparison, a signpost or a contrast. What a reference
 * establishes is that the author pointed at something.
 *
 *   L1  EXPLICIT_REFERENCE           the author pointed, by label
 *   L2  CANDIDATE_REFERENCE          the author may have pointed, in prose
 *   L3  CONFIRMED_LOGICAL_DEPENDENCY a person read it and says the argument
 *                                    needs it
 *
 * Nothing in this file can write into L3. L3 is populated by hand, from a
 * reading, with a reason. A tool that could promote its own guesses into
 * confirmed dependencies would eventually do it.
 *
 * The layers are never summed. There is no connectivity percentage and no
 * combined total: "33.75% reachable" would be read as "33.75% verified", and
 * they have nothing to do with each other. Reaching every node is not the
 * goal — a statement the main theorem does not use SHOULD be unreachable.
 */

export const LAYER = Object.freeze({
  L1: {
    id: 'EXPLICIT_REFERENCE',
    level: 1,
    means: 'A \\ref or \\eqref to a labelled statement, inside a statement body, its attached proof, or a section a deferral named.',
    establishes: 'that the author pointed at this result from here',
    doesNotEstablish:
      'that the argument depends on it. A reference may be background, a comparison, a signpost, or a remark that the reader need not follow.',
    machineWritable: true,
  },
  L2: {
    id: 'CANDIDATE_REFERENCE',
    level: 2,
    means: 'A possible reference found some other way: in ordinary section prose outside any statement, written as a hand-typed number, or as an unnamed back-reference such as "the previous lemma".',
    establishes: 'that something here may point at that result',
    doesNotEstablish:
      'anything at all about the paper. A candidate edge is a question for a reader, not a finding. It never becomes L1 and never becomes L3 on its own.',
    machineWritable: true,
  },
  L3: {
    id: 'CONFIRMED_LOGICAL_DEPENDENCY',
    level: 3,
    means: 'A person read the argument and recorded that it cannot proceed without the target.',
    establishes: 'that this step needs that result, as judged by the named reader',
    doesNotEstablish: 'that either statement is true, or that the step is valid.',
    machineWritable: false,
  },
});

export const MATCH_METHOD = Object.freeze({
  LABEL_IN_STATEMENT: 'LABEL_IN_STATEMENT',
  LABEL_IN_ATTACHED_PROOF: 'LABEL_IN_ATTACHED_PROOF',
  LABEL_IN_DEFERRAL_TARGET: 'LABEL_IN_DEFERRAL_TARGET',
  LABEL_IN_SECTION_PROSE: 'LABEL_IN_SECTION_PROSE',
  HAND_TYPED_NUMBER: 'HAND_TYPED_NUMBER',
  UNNAMED_BACK_REFERENCE: 'UNNAMED_BACK_REFERENCE',
});

export class LayerError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LayerError';
    this.code = code;
  }
}

/* sourceLocator, not quotedReference.
 *
 * A candidate edge used to carry the phrase that produced it, so a reader
 * could judge the match. Published, 170 of those phrases amounted to 20,241
 * characters of a third party's paper, and the arXiv perpetual
 * non-exclusive licence 1.0 that this paper carries grants arXiv the right
 * to distribute it — not us the right to redistribute it. A locator points
 * a reader at the place in their own legally obtained copy and carries none
 * of its text. */
const REQUIRED_CANDIDATE_FIELDS = [
  'from',
  'to',
  'sourceLocator',
  'line',
  'matchMethod',
  'ambiguity',
  'reviewStatus',
];

/* Enforced, not merely documented: no field of a candidate edge may carry
 * source text. A locator is a position, a length and a label. */
const SOURCE_TEXT_SIGNS = [/\\(?:ref|eqref|begin|end|label)\s*\{/, /\\\(/, /\$/];

/** A graph whose layers cannot contaminate each other. */
export function createLayeredGraph() {
  const l1 = [];
  const l2 = [];
  const l3 = [];

  const addExplicit = (edge) => {
    if (!edge.from || !edge.to) throw new LayerError('INVALID_EDGE', 'An explicit edge needs both ends.');
    if (!Object.values(MATCH_METHOD).includes(edge.matchMethod)) {
      throw new LayerError('INVALID_EDGE', `Unknown match method: ${edge.matchMethod}`);
    }
    l1.push(Object.freeze({ ...edge, layer: LAYER.L1.id }));
  };

  /* Every field is required because a candidate edge exists to be judged by
   * someone, and a judgement needs the evidence that produced it. */
  const addCandidate = (edge) => {
    for (const [key, value] of Object.entries(edge)) {
      if (typeof value !== 'string' || key === 'from' || key === 'to') continue;
      if (SOURCE_TEXT_SIGNS.some((r) => r.test(value))) {
        throw new LayerError('SOURCE_TEXT_IN_EDGE',
          `Field ${key} looks like source text. A candidate edge records where a reference is, never what it says.`);
      }
    }
    for (const field of REQUIRED_CANDIDATE_FIELDS) {
      if (edge[field] === undefined || edge[field] === null) {
        throw new LayerError('INCOMPLETE_CANDIDATE', `A candidate edge needs ${field}: it has to be reviewable.`);
      }
    }
    if (edge.reviewStatus !== 'UNREVIEWED') {
      throw new LayerError('CANDIDATE_PRE_JUDGED', 'A candidate edge enters unreviewed. Review is a separate act.');
    }
    l2.push(Object.freeze({ ...edge, layer: LAYER.L2.id }));
  };

  /* L3 needs a human reader and a reason, and refuses anything that looks
   * like an automatic promotion. */
  const confirm = ({ from, to, reviewer, reasoning, evidence = null }) => {
    if (!reviewer || typeof reviewer !== 'string') {
      throw new LayerError('NO_REVIEWER', 'A confirmed dependency must name who confirmed it.');
    }
    if (/^(?:tool|parser|auto|automatic|script)$/i.test(reviewer.trim())) {
      throw new LayerError('NOT_A_READER', 'A confirmed dependency needs a reader, not a tool name.');
    }
    if (typeof reasoning !== 'string' || reasoning.trim().length < 30) {
      throw new LayerError(
        'NO_REASONING',
        'A confirmed dependency must say why the argument cannot proceed without the target.',
      );
    }
    l3.push(Object.freeze({ from, to, reviewer, reasoning, evidence, layer: LAYER.L3.id }));
  };

  const reachable = (layer, root) => {
    const edges = layer === 1 ? l1 : layer === 2 ? [...l1, ...l2] : l3;
    const seen = new Map([[root, 0]]);
    let frontier = [root];
    for (let depth = 1; frontier.length && depth < 256; depth++) {
      const next = [];
      for (const node of frontier) {
        for (const edge of edges) {
          if (edge.from !== node || seen.has(edge.to)) continue;
          seen.set(edge.to, depth);
          next.push(edge.to);
        }
      }
      frontier = next;
    }
    return seen;
  };

  return {
    addExplicit,
    addCandidate,
    confirm,
    get l1() { return [...l1]; },
    get l2() { return [...l2]; },
    get l3() { return [...l3]; },
    reachable,
    /** Per-layer statistics. Never a single number. */
    statistics(root, statementCount) {
      const r1 = reachable(1, root);
      const r2 = reachable(2, root);
      return {
        root,
        statementCount,
        L1: {
          layer: LAYER.L1.id,
          edges: l1.length,
          reachable: r1.size,
          means: LAYER.L1.means,
          doesNotEstablish: LAYER.L1.doesNotEstablish,
        },
        L2: {
          layer: LAYER.L2.id,
          edges: l2.length,
          reachableWithCandidates: r2.size,
          unreviewed: l2.filter((e) => e.reviewStatus === 'UNREVIEWED').length,
          means: LAYER.L2.means,
          doesNotEstablish: LAYER.L2.doesNotEstablish,
        },
        L3: {
          layer: LAYER.L3.id,
          edges: l3.length,
          reachable: reachable(3, root).size,
          means: LAYER.L3.means,
          doesNotEstablish: LAYER.L3.doesNotEstablish,
        },
        combined: null,
        combinedMeans:
          'The layers are not summed and no percentage is offered. A reachability figure is a property of the parsing rules, not a measure of how much of the paper has been verified. Confusing the two is the mistake this structure exists to prevent.',
        fullConnectivityIsNotTheGoal:
          'A statement the main theorem does not use should be unreachable from it. Reaching every node would mean the graph had stopped discriminating.',
      };
    },
  };
}
