/* Locating proofs, and saying only that.
 *
 * `build-paper-manifest.mjs` counts what the source declares. It found 80
 * statements and 56 `proof` environments, and 25 statements with no proof
 * environment immediately after them. That count is a parser artefact until
 * somebody looks: a paper may prove a statement in prose, before the
 * statement, in a later section, or by citing someone else.
 *
 * This module looks, mechanically and with stated rules. It answers ONE
 * question per statement: where is the proof, if anywhere. It does not read
 * the proof and it never decides whether the proof works. Those are two
 * different claims and they are two different fields here:
 *
 *     proofLocation  - decided by this module
 *     proofValidity  - always NOT_ASSESSED; nothing here may set it
 *
 * The rule GPT set, and the one this file exists to honour: PROOF_NOT_LOCATED
 * does not become LOGICAL_GAP_CONFIRMED by itself. Not finding a proof is a
 * fact about the search. Only a human reading the mathematics can confirm a
 * gap, and this module has no way to express that conclusion.
 *
 * The paper's text is never recorded in the output. Locations are line
 * numbers and label names.
 */

export const PROOF_LOCATION = Object.freeze({
  PROOF_ENVIRONMENT: {
    id: 'PROOF_ENVIRONMENT',
    means: 'A \\begin{proof} follows the statement directly.',
    establishes: 'that the author presents an argument here',
    doesNotEstablish: 'that the argument is correct, or complete',
  },
  DEFERRED_PROOF: {
    id: 'DEFERRED_PROOF',
    means: 'The text after the statement sends the reader elsewhere in this paper, and the target exists.',
    establishes: 'that the author says where the argument is, and that the place exists',
    doesNotEstablish: 'that the argument at that place proves this statement',
  },
  DEFERRED_PROOF_TARGET_MISSING: {
    id: 'DEFERRED_PROOF_TARGET_MISSING',
    means: 'The text defers to a label this document does not define.',
    establishes: 'a broken internal reference',
    doesNotEstablish: 'that the statement is unproved; the target may exist under another name',
  },
  EXTERNAL_THEOREM: {
    id: 'EXTERNAL_THEOREM',
    means: 'The statement is attributed to the literature by a citation next to it.',
    establishes: 'that the author claims this is known',
    doesNotEstablish: 'that the cited work says this, or that its hypotheses are met here',
  },
  INLINE_PROOF: {
    id: 'INLINE_PROOF',
    means: 'No proof environment, but the surrounding prose carries derivation markers, so an argument is plausibly present in running text.',
    establishes: 'that there is prose that may be the argument',
    doesNotEstablish: 'that it is an argument, or that it is this statement\u2019s argument',
  },
  ANNOUNCED_ELSEWHERE: {
    id: 'ANNOUNCED_ELSEWHERE',
    means: 'Away from the statement, the paper says that this is where it is proved: in the proof of another statement, in running text, or in a heading.',
    establishes: 'that the author says where the argument is',
    doesNotEstablish: 'that the argument at that place proves this statement',
  },
  NOT_CLAIMED_AS_PROVED: {
    id: 'NOT_CLAIMED_AS_PROVED',
    means: 'The paper states it as a conjecture, an assumption or an axiom and gives no proof.',
    establishes: 'that the author does not claim a proof here',
    doesNotEstablish: 'that it is true, or that what is built on it holds without it',
  },
  PROOF_NOT_LOCATED: {
    id: 'PROOF_NOT_LOCATED',
    means: 'This search found no proof environment, no deferral, no citation and no derivation markers.',
    establishes: 'that this search did not find a proof',
    doesNotEstablish:
      'that the paper does not prove it. This is a statement about the search, not about the paper. It must not be reported, counted or escalated as a gap.',
  },
});

/* Deliberately absent: LOGICAL_GAP_CANDIDATE and LOGICAL_GAP_CONFIRMED. Those
 * belong to a human reading the mathematics. A locator that can emit them
 * will eventually emit them by accident. */
export const PROOF_VALIDITY = Object.freeze({
  NOT_ASSESSED: 'NOT_ASSESSED: nobody has read this argument for correctness.',
});

const DEFER_PATTERNS = [
  /(?:the\s+)?proof\s+(?:is|appears|is\s+given|is\s+deferred|will\s+be\s+given)\s+in\s+([^.]{0,120})/i,
  /(?:is|are)\s+proved?\s+in\s+([^.]{0,120})/i,
  /(?:we\s+)?prove\s+(?:this|it)\s+in\s+([^.]{0,120})/i,
  /([^.]{0,120})\s+completes?\s+the\s+proof/i,
  /([^.]{0,120})\s+(?:gives|supplies|contains)\s+the\s+proof/i,
  /proved?\s+(?:below|later)\s+in\s+([^.]{0,120})/i,
];

/* Markers that a derivation is running in the prose rather than in a proof
 * environment. Chosen from forms this paper actually uses. */
const INLINE_MARKERS = [
  /the\s+following\s+(?:estimate|bound|identity|statement|inequality)\s+holds/i,
  /\bthis\s+(?:gives|proves|establishes|yields)\b/i,
  /\bwhich\s+(?:gives|proves|establishes|yields)\b/i,
  /\bit\s+follows\s+that\b/i,
  /\bhence\b/i,
  /\btherefore\b/i,
  /\bthus\b/i,
  /\bconsequently\b/i,
  /\bso\s+that\b/i,
  /\bcombining\b/i,
  /\bsubstituting\b/i,
];

const labelsIn = (text, macro) => {
  const out = [];
  const re = new RegExp(`\\\\${macro}\\{([^}]*)\\}`, 'g');
  let m;
  while ((m = re.exec(text)) !== null) {
    for (const part of m[1].split(',')) {
      const t = part.trim();
      if (t) out.push(t);
    }
  }
  return out;
};

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/* The window after a statement, up to the next statement environment, proof,
 * or section break. Deferral sentences live here. */
function windowAfter(tex, endIndex) {
  const rest = tex.slice(endIndex, endIndex + 4000);
  const stop = rest.search(/\\begin\{(?:theorem|proposition|lemma|corollary|definition|conjecture|assumption|axiom|proof)\}|\\(?:sub)*section\{/);
  return stop === -1 ? rest : rest.slice(0, stop);
}

/* The window before a statement, back to the previous environment end or
 * section break. A derivation that precedes its conclusion lives here; this
 * paper does that repeatedly. */
function windowBefore(tex, startIndex) {
  const back = tex.slice(Math.max(0, startIndex - 4000), startIndex);
  const marks = [...back.matchAll(/\\end\{(?:theorem|proposition|lemma|corollary|definition|conjecture|assumption|axiom|proof)\}|\\(?:sub)*section\{/g)];
  const last = marks.length ? marks[marks.length - 1] : null;
  return last ? back.slice(last.index) : back;
}

export function collectLabels(tex) {
  return new Set(labelsIn(tex, 'label'));
}

/** Locate the proof of one labelled statement.
 *
 * `statement` and `attachedProof` come from the LaTeX analysis, so the
 * environment boundaries are the parser's, not a guess from a label position.
 * Text is read, never recorded. */
export function locateProof({ tex, label, statement, attachedProof, allLabels, announcements = [] }) {
  if (!statement) return null;

  const after = windowAfter(tex, statement.end);
  const before = windowBefore(tex, statement.start);

  const evidence = { statementLine: statement.line };

  // 1. The analysis attached a proof environment to this statement.
  if (attachedProof) {
    return {
      label,
      proofLocation: PROOF_LOCATION.PROOF_ENVIRONMENT.id,
      proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
      evidence: { ...evidence, proofLine: attachedProof.line },
    };
  }

  // A conjecture without a proof is a conjecture. Its missing proof is not a finding.
  if (['CONJECTURE', 'ASSUMPTION', 'AXIOM'].includes(statement.type)) {
    return { label, proofLocation: PROOF_LOCATION.NOT_CLAIMED_AS_PROVED.id, proofValidity: PROOF_VALIDITY.NOT_ASSESSED, evidence };
  }

  // 2. A deferral whose target is a label this document defines.
  for (const pattern of DEFER_PATTERNS) {
    const hit = after.match(pattern);
    if (!hit) continue;
    const targets = labelsIn(hit[0], 'ref').concat(labelsIn(hit[0], 'eqref'));
    if (!targets.length) continue;
    const known = targets.filter((t) => allLabels.has(t));
    return {
      label,
      proofLocation: known.length
        ? PROOF_LOCATION.DEFERRED_PROOF.id
        : PROOF_LOCATION.DEFERRED_PROOF_TARGET_MISSING.id,
      proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
      evidence: { ...evidence, deferredTo: targets, targetsDefinedInDocument: known },
    };
  }

  // 3. A citation adjacent to the statement: the author says this is known.
  const cited = labelsIn(after.slice(0, 400), 'cite').concat(labelsIn(before.slice(-400), 'cite'));
  if (cited.length) {
    return {
      label,
      proofLocation: PROOF_LOCATION.EXTERNAL_THEOREM.id,
      proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
      evidence: { ...evidence, citationKeys: [...new Set(cited)] },
    };
  }

  // 4. Derivation markers in the prose on either side.
  const markersBefore = INLINE_MARKERS.filter((m) => m.test(before)).length;
  const markersAfter = INLINE_MARKERS.filter((m) => m.test(after)).length;
  if (markersBefore + markersAfter >= 2) {
    return {
      label,
      proofLocation: PROOF_LOCATION.INLINE_PROOF.id,
      proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
      evidence: {
        ...evidence,
        derivationMarkersBefore: markersBefore,
        derivationMarkersAfter: markersAfter,
        caution: 'Derivation markers are a hint that prose is arguing. They are not a proof and they are not evidence that the prose argues THIS statement.',
      },
    };
  }

  // 5. Another place in the paper says it is the proof of this one.
  const said = announcements.filter((x) => x.label === label);
  if (said.length) {
    return {
      label,
      proofLocation: PROOF_LOCATION.ANNOUNCED_ELSEWHERE.id,
      proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
      evidence: { ...evidence, announcedAt: said.map(({ line, insideProofOf }) => ({ line, insideProofOf })) },
    };
  }

  return {
    label,
    proofLocation: PROOF_LOCATION.PROOF_NOT_LOCATED.id,
    proofValidity: PROOF_VALIDITY.NOT_ASSESSED,
    evidence: { ...evidence, searched: ['proof environment', 'deferral sentence', 'adjacent citation', 'derivation markers'] },
  };
}

/** Statements reachable from a root by following \ref inside statements and
 *  their proofs. Direction: root depends on what it reaches. */
export function reachableFrom({ edges, root, maxDepth = 64 }) {
  const out = new Map([[root, 0]]);
  let frontier = [root];
  for (let depth = 1; depth <= maxDepth && frontier.length; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const edge of edges) {
        if (edge.from !== node) continue;
        if (out.has(edge.to)) continue;
        out.set(edge.to, depth);
        next.push(edge.to);
      }
    }
    frontier = next;
  }
  return out;
}
