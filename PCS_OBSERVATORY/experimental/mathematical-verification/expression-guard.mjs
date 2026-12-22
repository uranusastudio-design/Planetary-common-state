/* U5 phase 3. The engine-input whitelist. G-U5-08.
 *
 * THIS GUARDS A MEASURED WRONG ANSWER, NOT A MISSING FEATURE.
 *
 * Probe L09-L15, against the frozen U1-U3 engine, over REAL:
 *
 *   Implies(x>1, x>2)  ->  FALSE_ON_STATED_DOMAIN,
 *                          scope CLOSED_STATEMENT_DECIDED_EXACTLY,
 *                          detail: "the two sides as written contain no free
 *                          variable ... no point can bear on this claim"
 *                          TRUE at x = 3.
 *   Or(x<=1, x>2)      ->  same.  TRUE at x = 0 and at x = 3.
 *   And(x>1, x>2)      ->  same.  TRUE at x = 3.
 *   Not(x>1)           ->  same.  TRUE at x = 0.
 *
 * The engine is not guessing. `relationHead` comes back null, there are no
 * two sides to compare, and the mechanism built for relations returns a
 * confident verdict about something that is not one. simplify() got the
 * logic right - "(x <= 1) | (x > 2)" - and the status did not follow it.
 *
 * U1-U3 are frozen. The root-cause fix is PENDING_AUTHORIZATION and is not
 * made here. This file is the mandatory guard that stands in front of it:
 * nothing reaches the engine unless its shape is one the engine was measured
 * to handle. The gun stays loaded; U5 does not point it at anything.
 *
 * GPT's tightening 1: the scan is over the WHOLE expression tree, not the
 * outermost node. A guard that only inspects the top is the same mistake as
 * a review bound to an identifier rather than to the text - a connective
 * nested below a permitted head would sail straight through.
 */

export const EXPRESSION_GUARD_VERSION = 'pcs-mvl-expression-guard-0.1.0';

/* The twelve relation heads the engine was measured handling. */
export const PERMITTED_RELATION_HEADS = Object.freeze([
  'Eq', 'Ne', 'Lt', 'Le', 'Gt', 'Ge',
  'StrictLessThan', 'LessThan', 'StrictGreaterThan', 'GreaterThan',
  'Equality', 'Unequality',
]);

/* Named so a refusal can say which one, rather than "unrecognised". */
export const KNOWN_CONNECTIVES = Object.freeze([
  'Implies', 'Equivalent', 'And', 'Or', 'Not', 'Xor', 'Nand', 'Nor',
  'ITE', 'Boolean', 'BooleanTrue', 'BooleanFalse',
  'ForAll', 'Exists', 'Contains', 'Subset', 'Union', 'Intersection', 'Complement',
]);

/* A closed allow-list. Anything absent is refused, including anything
 * added to SymPy after this was written. */
export const PERMITTED_FUNCTIONS = Object.freeze([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'atan2',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'exp', 'log', 'ln', 'sqrt', 'cbrt', 'Abs', 'abs',
  'floor', 'ceiling', 'sign', 'factorial', 'binomial',
  'Pow', 'Add', 'Mul', 'Rational', 'Integer', 'Float', 'Symbol',
  'pi', 'E', 'I', 'oo', 'Max', 'Min', 'root',
]);

export const GUARD = Object.freeze({
  ADMITTED: 'ADMITTED',
  REFUSED_CONNECTIVE: 'REFUSED_CONNECTIVE',
  REFUSED_HEAD_NOT_PERMITTED: 'REFUSED_HEAD_NOT_PERMITTED',
  REFUSED_UNRECOGNISED: 'REFUSED_UNRECOGNISED',
  REFUSED_UNPARSEABLE: 'REFUSED_UNPARSEABLE',
});

export const GUARD_MEANING = Object.freeze({
  ADMITTED:
    'The expression is a single relation over permitted functions, the shape the engine was measured handling. It may be sent.',
  REFUSED_CONNECTIVE:
    'A logical connective appears somewhere in the expression. The engine returns a confident WRONG status for these (G-U5-08). Refused, and the refusal is not a verdict about the mathematics.',
  REFUSED_HEAD_NOT_PERMITTED:
    'The outermost node is not one of the twelve relation heads - often a bare term rather than a statement. Nothing is asserted, so there is nothing to decide.',
  REFUSED_UNRECOGNISED:
    'A name appears that is neither a declared variable, a declared function, nor a permitted function. An undeclared name has no established meaning (U3).',
  REFUSED_UNPARSEABLE:
    'The expression could not be read well enough to decide whether it is safe to send. Fail closed.',
});

/* Operator spellings of the same connectives. `>>` and `<<` are SymPy's
 * implication operators and are the written form of L09 and L10. */
export const BOOLEAN_OPERATORS = Object.freeze([
  { pattern: />>/, name: 'Implies (>>)' },
  { pattern: /<</, name: 'Implies (<<)' },
  { pattern: /(?<![&|^])&(?!&)/, name: 'And (&)' },
  { pattern: /(?<![&|^])\|(?!\|)/, name: 'Or (|)' },
  { pattern: /~/, name: 'Not (~)' },
  { pattern: /\^/, name: 'Xor (^)' },
]);

const NAME = /[A-Za-z_][A-Za-z0-9_]*/g;

/** Every identifier in the text, in order of appearance. */
export function scanNames(text) {
  const names = [];
  for (const m of String(text).matchAll(NAME)) names.push(m[0]);
  return names;
}

/** The outermost call head, if the expression is written as Head(...). */
function outermostHead(expression) {
  const text = String(expression).trim();
  const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(/.exec(text);
  if (!m) return null;
  /* Confirm the opening bracket closes at the very end: otherwise the leading
   * name is not the outermost node, as in "f(x) + g(x)". */
  let depth = 0;
  for (let i = m[0].length - 1; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return i === text.length - 1 ? m[1] : null;
    }
  }
  return null;
}

/* Written relational operators, for expressions not in Head(...) form. */
const RELATIONAL_OPERATOR = /(?:<=|>=|==|!=|<(?!<)|>(?!>))/;

/**
 * May this expression be sent to the frozen engine?
 *
 * Fails closed in every uncertain case. A refusal says nothing about whether
 * the mathematics is right - only that this engine was never measured
 * answering this shape, and L09-L15 show what it does when asked anyway.
 */
export function guardExpression(expression, { freeVariables = [], declaredFunctions = {} } = {}) {
  const reasons = [];
  const refuse = (guard, extra = {}) => Object.freeze({
    guard, means: GUARD_MEANING[guard],
    expression: typeof expression === 'string' ? expression : null,
    reasons: Object.freeze([...reasons]),
    guardedBy: EXPRESSION_GUARD_VERSION,
    isAVerdictOnTheMathematics: false,
    ...extra,
  });

  if (typeof expression !== 'string' || !expression.trim()) {
    reasons.push('EXPRESSION_NOT_RECORDED');
    return refuse(GUARD.REFUSED_UNPARSEABLE);
  }
  const text = expression.trim();

  /* Brackets must balance, or the tree cannot be scanned at all. */
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth += 1;
    else if (ch === ')') { depth -= 1; if (depth < 0) break; }
  }
  if (depth !== 0) {
    reasons.push('BRACKETS_UNBALANCED');
    return refuse(GUARD.REFUSED_UNPARSEABLE);
  }

  /* Connectives written as operators, anywhere in the text. */
  for (const { pattern, name } of BOOLEAN_OPERATORS) {
    if (pattern.test(text)) reasons.push(`BOOLEAN_OPERATOR_${name}`);
  }

  /* Tightening 1: connectives named ANYWHERE in the tree, not only at the
   * top. Eq(x, And(y, z)) has a permitted head and must still be refused. */
  const names = scanNames(text);
  for (const n of names) {
    if (KNOWN_CONNECTIVES.includes(n)) reasons.push(`CONNECTIVE_${n}`);
  }
  if (reasons.length > 0) {
    return refuse(GUARD.REFUSED_CONNECTIVE, { knownDefect: 'G-U5-08' });
  }

  /* The outermost node must be a relation: a bare term asserts nothing. */
  const head = outermostHead(text);
  if (head !== null) {
    if (!PERMITTED_RELATION_HEADS.includes(head)) {
      reasons.push(`OUTERMOST_HEAD_${head}`);
      return refuse(GUARD.REFUSED_HEAD_NOT_PERMITTED);
    }
  } else if (!RELATIONAL_OPERATOR.test(text)) {
    reasons.push('NO_RELATION_AT_TOP_LEVEL');
    return refuse(GUARD.REFUSED_HEAD_NOT_PERMITTED);
  }

  /* Every remaining name must be declared or permitted. An undeclared
   * function is L06 and L14: SEMANTICS_NOT_ESTABLISHED. */
  const declared = new Set([
    ...(Array.isArray(freeVariables) ? freeVariables : []),
    ...Object.keys(declaredFunctions ?? {}),
  ]);
  const unrecognised = [];
  for (const n of names) {
    if (n === head) continue;
    if (declared.has(n)) continue;
    if (PERMITTED_FUNCTIONS.includes(n)) continue;
    if (PERMITTED_RELATION_HEADS.includes(n)) continue;
    if (!unrecognised.includes(n)) unrecognised.push(n);
  }
  if (unrecognised.length > 0) {
    for (const n of unrecognised) reasons.push(`UNRECOGNISED_NAME_${n}`);
    return refuse(GUARD.REFUSED_UNRECOGNISED, { unrecognisedNames: Object.freeze(unrecognised) });
  }

  return Object.freeze({
    guard: GUARD.ADMITTED,
    means: GUARD_MEANING.ADMITTED,
    expression: text,
    relationHead: head,
    reasons: Object.freeze([]),
    guardedBy: EXPRESSION_GUARD_VERSION,
    isAVerdictOnTheMathematics: false,
    admissionIsNotAConfirmation:
      'Admitted means the shape is one the engine handles, nothing more. The engine still decides, and isProof remains false on everything it returns.',
  });
}

/* The finding, recorded where the guard lives. */
export const G_U5_08 = Object.freeze({
  id: 'G-U5-08',
  found: 'while measuring U5 local verification against the frozen engine, probe L09-L15',
  defect:
    'Given a logical connective, the frozen engine returns FALSE_ON_STATED_DOMAIN with scope CLOSED_STATEMENT_DECIDED_EXACTLY for statements that are true. relationHead is null, there are no two sides, and the relation mechanism answers anyway.',
  measured: Object.freeze([
    'Implies(x>1, x>2) over REAL -> FALSE_ON_STATED_DOMAIN; true at x = 3',
    'Or(x<=1, x>2) over REAL -> FALSE_ON_STATED_DOMAIN; true at x = 0 and x = 3',
    'And(x>1, x>2) over REAL -> FALSE_ON_STATED_DOMAIN; true at x = 3',
    'Not(x>1) over REAL -> FALSE_ON_STATED_DOMAIN; true at x = 0',
  ]),
  u3Status: 'KNOWN_DEFECT. U3 stays frozen; the root-cause fix is PENDING_AUTHORIZATION.',
  u5Status: 'MANDATORY_GUARD (P0). No U5 computation reaches the engine except through guardExpression().',
  guardDoesNotRepair:
    'This guard prevents U5 from asking the question. It does not correct the engine, and a direct caller of the frozen engine is still exposed. That is why the root-cause fix is recorded as owed, at the latest before U8 public-release acceptance.',
  dualClassification:
    'A defect in a frozen module and a requirement on the new one. Recording it in only one place would have lost either the obligation or the guard.',
});
