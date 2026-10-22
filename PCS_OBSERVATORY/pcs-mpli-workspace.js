/**
 * MPLI · Workspace
 *
 * The standalone tool. Alvin's requirement is that it works on its own:
 *
 *   OPEN MPLI → INPUT EXPRESSION → PARSE → GENERATE TYPED DIAGRAM
 *   → SELECT SUPPORTED RULE → VERIFY TRANSFORMATION → VIEW RESULT → EXPORT
 *
 * without opening Paper Analysis, the Formula Explorer or a PDF. Nothing in
 * this module imports any of them, and a test asserts that.
 *
 * The five entry points are shown with their real state. A connection that
 * is blocked says which ruling blocks it; one that cannot work says so.
 * Neither is greyed out quietly and neither is simulated.
 */

import {
  PAULI, cText, C1,
} from "./pcs-mpli-algebra.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  provenance, node, edge, diagram, operatorWord, ORIGIN, NODE_KIND,
} from "./pcs-mpli-diagram.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  RULE_REGISTRY, RULE_STATUS, OPERATION_STATUS, registryScope,
  startHistory, step, historySummary, matchPositions,
} from "./pcs-mpli-rules.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { renderDiagramSvg, renderTransformationPair } from "./pcs-mpli-renderer.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  exportDocument, toJsonText, documentScope, B0_CONVENTIONS,
  DERIVATION_STATUS, derivation, SCHEMA, SCHEMA_VERSION,
} from "./pcs-mpli-contract.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const MPLI_WORKSPACE_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "WORKSPACE",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  standalone: true,
  requiresPaperAnalysis: false,
  requiresPdf: false,
  closure_condition:
    "the eight steps run with nothing else open, every entry point shows its real state, "
    + "and no rejected operation changes what is on screen",
  does_not_imply: freeze([
    "the workspace implements the Jaffe–Liu picture language",
    "an accepted rewrite is a proof",
    "a connection marked PENDING is nearly working",
  ]),
});

/** The five entry points, with what is actually true of each today. */
export const ENTRY_POINTS = freeze([
  freeze({
    id: "A", label: "Standalone", state: "AVAILABLE",
    detail: "opens from PCS navigation and needs nothing else",
  }),
  freeze({
    id: "B", label: "From Formula & Model Explorer", state: "AVAILABLE",
    detail: "the Explorer is live; an expression can be carried across",
  }),
  freeze({
    id: "C", label: "From Paper Analysis", state: "PENDING",
    detail: "blocked by the manual-input identity ruling · a documentId is never fabricated",
  }),
  freeze({
    id: "D", label: "To Mathematical Gap Mapping", state: "PENDING",
    detail: "blocked by the Gap Mapping evidence ruling",
  }),
  freeze({
    id: "E", label: "Export to a Primitive Viewer", state: "UNSUPPORTED",
    detail: "no viewer carries picture-algebra semantics · a fake export is worse than none",
  }),
]);

/** What the user may type at B0. Said plainly, because the limit is narrow on purpose. */
export const INPUT_VOCABULARY = freeze(["I", "X", "Y", "Z"]);

export const PARSE_RESULT = freeze({
  PARSED: "PARSED",
  EMPTY: "EMPTY",
  UNKNOWN_SYMBOL: "UNKNOWN_SYMBOL",
});

/**
 * Read a typed expression.
 *
 * Deliberately tiny: a sequence of I, X, Y, Z. Anything else is reported as
 * outside B0's language rather than guessed at, and the message says it is
 * PCS's limit, not the reader's mistake.
 */
export function parseExpression(raw) {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text === "") {
    return freeze({
      kind: "MPLI_PARSE", result: PARSE_RESULT.EMPTY, word: freeze([]), raw: text,
      line: "nothing to read",
    });
  }
  const letters = text.replace(/[\s*·]/g, "").toUpperCase().split("");
  const unknown = letters.filter((c) => !INPUT_VOCABULARY.includes(c));
  if (unknown.length > 0) {
    return freeze({
      kind: "MPLI_PARSE", result: PARSE_RESULT.UNKNOWN_SYMBOL, word: freeze([]), raw: text,
      unknown: freeze([...new Set(unknown)]),
      aboutPcs: true,
      inputIsWrong: false,
      line: `B0's language is ${INPUT_VOCABULARY.join(", ")} · `
        + `${[...new Set(unknown)].join(", ")} is outside it · that is PCS's limit at B0, not a mistake in what you typed`,
    });
  }
  return freeze({
    kind: "MPLI_PARSE", result: PARSE_RESULT.PARSED, word: freeze(letters), raw: text,
    line: `${letters.join("")} · ${letters.length} operator${letters.length === 1 ? "" : "s"}, in this order`,
  });
}

/** Build a typed diagram from a parsed word. The expression's own identity travels with it. */
export function diagramFromWord(word, prov, id = null) {
  if (!Array.isArray(word) || word.length === 0) throw new TypeError("a diagram needs at least one operator");
  const nodes = word.map((op, i) => node({
    id: `n${i}`, nodeKind: NODE_KIND.OPERATOR, operator: op, prov,
    ports: [{ id: "in", direction: "IN" }, { id: "out", direction: "OUT" }],
  }));
  const edges = nodes.slice(0, -1).map((n, i) => edge({
    id: `e${i}`, from: { node: n.id, port: "out" }, to: { node: nodes[i + 1].id, port: "in" },
  }));
  return diagram({ id: id || word.join(""), nodes, edges, prov });
}

/**
 * Which rules could be offered here, and where each one actually matches.
 *
 * `word` is optional so the list still renders before anything is parsed.
 * When it is given, every rule reports the positions its pattern occurs at —
 * the engine has always taken an offset and the page never passed one, so a
 * rule whose pattern sat at index 1 came back refused with the reader left
 * to guess why.
 */
export function offeredRules(word = null) {
  return freeze(RULE_REGISTRY.map((r) => freeze({
    id: r.id,
    pattern: freeze([...r.pattern]),
    replacement: freeze([...r.replacement]),
    relationType: r.relationType,
    status: r.status,
    selectable: r.status === RULE_STATUS.ALGEBRA_VERIFIED,
    source: r.source,
    blockedBecause: r.blockedBecause ?? null,
    label: `${r.pattern.join("")} → ${r.replacement.join("")}`,
    positions: word ? matchPositions(word, r.id).positions : freeze([]),
    wordKnown: Boolean(word),
  })));
}

/**
 * A session: the expression, its diagram, its history.
 *
 * `openSession` is the only way state begins, and `applyRuleToSession`
 * returns a new session. A rejected attempt returns a session whose word,
 * diagram and phase are the ones it came in with — the screen does not
 * change because nothing happened.
 */
export function openSession({ raw = "", origin = ORIGIN.USER_PROVIDED_EXPRESSION, entryId = null, documentId = null } = {}) {
  const parsed = parseExpression(raw);
  const prov = provenance({
    origin,
    entryId: origin === ORIGIN.DICTIONARY_SPECIMEN ? entryId : null,
    documentId: origin === ORIGIN.SOURCE_BOUND_EXPRESSION ? documentId : null,
  });
  if (parsed.result !== PARSE_RESULT.PARSED) {
    return freeze({ kind: "MPLI_SESSION", parsed, prov, diagram: null, history: null, ready: false });
  }
  const d = diagramFromWord([...parsed.word], prov);
  return freeze({
    kind: "MPLI_SESSION", parsed, prov, diagram: d,
    history: startHistory({ word: [...parsed.word], prov }),
    ready: true,
  });
}

export function applyRuleToSession(session, ruleId, options = {}) {
  if (!session || session.kind !== "MPLI_SESSION") throw new TypeError("applyRuleToSession needs a session");
  if (!session.ready) return session;
  const next = step(session.history, ruleId, options);
  const last = next.steps[next.steps.length - 1];
  const rejected = last.attempt.operationStatus === OPERATION_STATUS.REJECTED;
  return freeze({
    ...session,
    history: next,
    // On a rejection the diagram on screen is the one that was already there.
    diagram: rejected ? session.diagram : diagramFromWord([...next.current], session.prov),
    lastAttempt: last.attempt,
  });
}

/** Everything the page needs to draw, computed without touching a DOM. */
export function sessionView(session) {
  if (!session || session.kind !== "MPLI_SESSION") throw new TypeError("sessionView needs a session");
  if (!session.ready) {
    return freeze({
      kind: "MPLI_SESSION_VIEW", ready: false, parseLine: session.parsed.line,
      diagramSvg: null, summary: null, rules: offeredRules(), entryPoints: ENTRY_POINTS,
    });
  }
  const summary = historySummary(session.history);
  const original = diagramFromWord([...session.history.original], session.prov, session.history.original.join(""));
  const pair = summary.accepted > 0
    ? renderTransformationPair(original, session.diagram, {
      phaseText: cText(session.history.accumulatedPhase),
      ruleId: session.lastAttempt?.ruleId ?? null,
    })
    : null;
  return freeze({
    kind: "MPLI_SESSION_VIEW",
    ready: true,
    parseLine: session.parsed.line,
    diagramSvg: renderDiagramSvg(session.diagram),
    pair,
    summary,
    rules: offeredRules([...session.history.current]),
    entryPoints: ENTRY_POINTS,
    registryLine: registryScope().line,
    lastRejection: session.lastAttempt?.operationStatus === OPERATION_STATUS.REJECTED
      ? freeze({
        ruleId: session.lastAttempt.ruleId ?? session.lastAttempt.attemptedRuleId,
        reasonCode: session.lastAttempt.reasonCode,
        evidence: session.lastAttempt.evidence,
        changedNothing: true,
      })
      : null,
  });
}

/** The session as an exchange document. */
export function exportSession(session) {
  if (!session || session.kind !== "MPLI_SESSION" || !session.ready) {
    throw new TypeError("only a parsed session can be exported");
  }
  const summary = historySummary(session.history);
  const accepted = summary.accepted > 0;
  const statusByOrigin = {
    [ORIGIN.USER_PROVIDED_EXPRESSION]: accepted
      ? DERIVATION_STATUS.PCS_DERIVED_FROM_USER_INPUT : DERIVATION_STATUS.AS_USER_PROVIDED,
    [ORIGIN.SOURCE_BOUND_EXPRESSION]: accepted
      ? DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE : DERIVATION_STATUS.AS_STATED_IN_SOURCE,
    [ORIGIN.DICTIONARY_SPECIMEN]: accepted
      ? DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN : DERIVATION_STATUS.AS_DICTIONARY_SPECIMEN,
  };
  const deriv = derivation({
    sourceExpression: session.history.original.join(""),
    resultExpression: session.history.current.join(""),
    status: statusByOrigin[session.prov.origin],
    derivedBy: accepted
      ? session.history.steps.filter((s) => s.attempt.operationStatus === OPERATION_STATUS.ACCEPTED)
        .map((s) => s.ruleId)
      : [],
  });
  return exportDocument({
    expression: session.parsed.raw,
    prov: session.prov,
    diagram: session.diagram,
    history: session.history,
    summary,
    conv: B0_CONVENTIONS,
    deriv,
  });
}

export const exportSessionText = (session) => toJsonText(exportSession(session));
