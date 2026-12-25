"""PCS-MVL U3 · Mathematical semantic fidelity.

Why this file exists
--------------------
C09, GPT's external control case of 2026-12-20:

    Eq(f(x), f*x)   over the reals   ->   TRUE_ON_STATED_DOMAIN

with `domainValid: ESTABLISHED` and an empty `unknown` list. The engine
reported total confidence in a claim nobody made.

The mechanism is one line of parser configuration. `f` is not in
`local_dict`, so SymPy's auto_symbol turns it into `Symbol('f')`, and
`implicit_multiplication_application` then reads `f(x)` as `f * x`. Measured
on 2026-12-20, the damage is worse than the substitution:

    parse_expr("Eq(f(x), f*x)", local_dict={'x': x}, transformations=T)
    -> True

Not `Eq(f*x, f*x)` that later simplifies to true. The `Eq` constructor
collapses the two now-identical sides at parse time, so the check never sees
a relation at all. Every later stage - U1's domain analysis, U2's
counterexample search, the budget - was handed a Boolean and did exactly what
it should with it.

So the fix cannot live downstream. It has to be at the point where text
becomes a mathematical object, and it has to be general: a patch keyed to
C09 would leave `g(x,y)`, `f(g(x))` and every other application unprotected.

What this module does NOT do
---------------------------
It does not guess. An identifier applied to arguments is a function
application - that much the syntax settles. WHICH function it is, and what
properties it has, the syntax does not settle, and nothing here invents
them. A name SymPy itself provides resolves to SymPy's own function, with
SymPy's semantics. A name the claim declares resolves to an abstract
function with no properties assumed. Anything else is UNKNOWN_FUNCTION, and
an unknown function stops the affirmative verdicts.

That last point is the whole contract: `SEMANTICS_NOT_ESTABLISHED` is not an
error and not a refutation. It is the honest state of a claim whose symbols
have not been pinned down - the same stance `FORMULA_ROLE.SEMANTICS_UNDETERMINED`
takes in formulas.mjs, and the same stance `SCRIPT_ROLE.UNKNOWN` takes in
pcs-c5r-parser.js, which refuses to decide that a raised symbol is an
exponent.

Reused rather than rebuilt
--------------------------
`parseExpression` in the geometric-evolution engine already draws this line:
an identifier followed by `(` IS a call, a name outside its `ARITIES` table
fails as `UNSUPPORTED_FUNCTION`, argument counts are checked against a
`[low, high]` band, and implicit multiplication is not supported at all.
That engine is already a live MVL dependency (complex.mjs and dirichlet.mjs
import from it). Its rule is what this module follows; its code is not
copied, because it is JavaScript over exact decimals with no symbolic
algebra, and the band-checked arity has to come from SymPy here.

Known-function membership is deliberately NOT a table maintained in this
file. SymPy's own namespace is the authority: if `sympy.zeta` exists then
`zeta(x)` is a function application with SymPy's semantics, whatever U1 does
or does not know about its domain. A second hand-kept list of function names
would be the duplicate engine GPT's ruling forbids, and it would drift.
"""
import keyword
import re

import sympy

# ---- vocabulary ---------------------------------------------------------

#: Semantics of the claim as a whole.
ESTABLISHED = "ESTABLISHED"
NOT_ESTABLISHED = "NOT_ESTABLISHED"

#: What a name in the source text turned out to be.
KNOWN_FUNCTION = "KNOWN_FUNCTION"
DECLARED_FUNCTION = "DECLARED_FUNCTION"
UNKNOWN_FUNCTION = "UNKNOWN_FUNCTION"
VARIABLE = "VARIABLE"
CONSTANT = "CONSTANT"
PARAMETER = "PARAMETER"

#: Why the semantics could not be established.
UNKNOWN_FUNCTION_APPLIED = "UNKNOWN_FUNCTION_APPLIED"
NAME_ROLE_COLLISION = "NAME_ROLE_COLLISION"
ARGUMENT_COUNT = "ARGUMENT_COUNT"
UNREADABLE = "UNREADABLE"
#: The source text wrote a relation and the parse produced a Boolean. The
#: relation was decided by SymPy's own constructor before any stage of this
#: engine saw it, and whether that decision rests on mathematics this engine
#: cannot confirm.
#: One reason a point is not a witness, named once so the main path, the
#: witness path and the tests all say it the same way.
NOT_A_FREE_VARIABLE = "NOT_A_FREE_VARIABLE_OF_THE_SIDES"
RELATION_COLLAPSED = "RELATION_COLLAPSED"
#: The text states no relation at its outermost level, so this engine read no
#: head and no two sides. G-U5-08: that is NOT the same fact as "the sides
#: contain no free variable", and conflating the two is how a logical
#: connective came to be reported as a closed statement decided exactly. A
#: statement with no sides has nothing to decide exactly; it has a structure
#: this engine did not read.
RELATION_NOT_READ = "RELATION_HEAD_NOT_READ"
#: The parsed statement contains a logical connective somewhere in its tree.
#: G-U5-08: this engine tests one relation at one point and has no inference
#: rules, so a statement built from connectives is not one it can decide. The
#: nested form is included deliberately - `Eq(x, And(x, x))` reads as an
#: ordinary Eq and was being decided TRUE.
LOGICAL_CONNECTIVE_NOT_SUPPORTED = "LOGICAL_CONNECTIVE_NOT_SUPPORTED"
#: A side of the relation holds an operation SymPy constructed without
#: establishing that the object exists. See UNESTABLISHED_OPERATIONS.
OPERATION_NOT_ESTABLISHED = "OPERATION_NOT_ESTABLISHED"

#: Names SymPy resolves that are values, not functions. `E` and `I` are
#: single letters a paper may well be using as its own symbols, so they are
#: not claimed here; a claim that means Euler's number can declare it.
CONSTANT_NAMES = frozenset({"pi", "oo", "zoo", "nan"})

#: An identifier, and whether it is applied to an argument list. The lookahead
#: is the whole distinction this module turns on: `f(` is an application,
#: `2(` is implicit multiplication, and a bare `f` is a symbol.
_IDENTIFIER = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")

#: Relation heads are spelled like function calls but are not mathematical
#: functions of the claim. They are the claim's own structure.
RELATION_HEADS = frozenset({
    "Eq", "Ne", "Lt", "Le", "Gt", "Ge", "Equality", "Unequality",
    "StrictLessThan", "LessThan", "StrictGreaterThan", "GreaterThan",
})

MAX_NAMES = 128

#: Operations SymPy will happily CONSTRUCT without establishing that the
#: object constructed exists. `Sum` does not establish convergence,
#: `Integral` does not establish that the integral exists, `Derivative` does
#: not establish differentiability, and none of them establishes what their
#: bound variable means. Constructing is not understanding; this set is the
#: difference between PARSEABLE and SEMANTICS_ESTABLISHED.
UNESTABLISHED_OPERATIONS = {
    "Sum": "convergence of the series is not established",
    "Product": "convergence of the product is not established",
    "Integral": "existence of the integral is not established; an ordinary "
                "improper integral and a Cauchy principal value are different "
                "claims and the source text does not say which is meant",
    "Derivative": "differentiability of the integrand is not established",
    "Limit": "existence of the limit is not established",
}


class SemanticRefusal(Exception):
    """The source text could not be read as a mathematical statement."""


# ---- reading the source text -------------------------------------------

def _applied(text, end):
    """Is the identifier ending at `end` applied to an argument list?"""
    rest = text[end:]
    stripped = rest.lstrip()
    return stripped.startswith("(")


def _arity(text, open_index):
    """Count arguments in the list that opens at `open_index`.

    Commas at depth 0 of this list separate arguments. A nested call's commas
    belong to that call. An empty list is zero arguments, which no
    mathematical function takes and which is therefore reported as such
    rather than silently treated as one.
    """
    depth = 0
    count = 1
    saw_content = False
    i = open_index
    while i < len(text):
        character = text[i]
        if character == "(":
            depth += 1
        elif character == ")":
            depth -= 1
            if depth == 0:
                return (count if saw_content else 0), i
        elif depth == 1:
            if character == ",":
                count += 1
            elif not character.isspace():
                saw_content = True
        i += 1
    raise SemanticRefusal("unbalanced parentheses in the source text")


def scan(text):
    """Every identifier in the text, with whether it was applied and to how many.

    Returns a list of occurrences in source order. This reads the text as
    written: nothing is normalised, expanded or reordered.
    """
    if not isinstance(text, str) or not text.strip():
        raise SemanticRefusal("empty source text")
    occurrences = []
    for match in _IDENTIFIER.finditer(text):
        name = match.group(0)
        if keyword.iskeyword(name):
            raise SemanticRefusal(f"{name} is a Python keyword, not a mathematical name")
        if _applied(text, match.end()):
            open_index = text.index("(", match.end())
            count, _close = _arity(text, open_index)
            occurrences.append({"name": name, "applied": True, "arity": count,
                                "offset": match.start()})
        else:
            occurrences.append({"name": name, "applied": False, "arity": None,
                                "offset": match.start()})
        if len(occurrences) > MAX_NAMES:
            raise SemanticRefusal(f"more than {MAX_NAMES} names in one statement")
    return occurrences


# ---- classifying what was read ------------------------------------------

#: SymPy exposes these three as plain Python functions that build a `Pow`
#: rather than as function classes. They are named here because they are the
#: documented exceptions to the rule below, not because this file keeps a
#: list of mathematics. Measured 2026-12-20: `isinstance(sympy.sqrt,
#: FunctionClass)` is False, which is why the first version of this module
#: called `sqrt(x**2)` an unknown function and refused seven passing tests.
CONSTRUCTOR_ALIASES = frozenset({"sqrt", "cbrt", "root"})


def _sympy_function(name):
    """The SymPy function of this name, or None.

    SymPy's own namespace is the authority, restricted to the things in it
    that CONSTRUCT an expression:

      * a function class - sin, log, exp, Abs, zeta, gamma, floor, ...;
      * a class of expressions - Integral, Sum, Derivative, Rational, ...;
      * the three constructor aliases above.

    `simplify`, `solve` and `expand` are plain functions in the same
    namespace and are deliberately NOT matched: they are operations performed
    on mathematics, not mathematics a paper states. The distinction is
    structural rather than a list of forbidden names, so it does not need
    maintaining as SymPy grows.

    Resolving `zeta` here says only that `zeta(x)` is an application of
    SymPy's zeta. It says nothing about whether U1 has a domain rule for it,
    and U1 goes on reporting `zeta has no recorded domain rule` as before.
    """
    if name.startswith("_"):
        return None
    candidate = getattr(sympy, name, None)
    if candidate is None:
        return None
    if isinstance(candidate, sympy.core.function.FunctionClass):
        return candidate
    if isinstance(candidate, type) and issubclass(candidate, sympy.Expr):
        return candidate
    if name in CONSTRUCTOR_ALIASES:
        return candidate
    return None


def _accepts(function, arity):
    """Does this SymPy function accept this many arguments?

    `nargs` is a set when SymPy restricts the count and empty-ish when it does
    not. An unrestricted function is accepted at any count rather than
    guessed at.
    """
    try:
        allowed = function.nargs
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001 - a function without nargs restricts nothing
        return True
    if allowed is None:
        return True
    try:
        if allowed.is_empty:
            return True
        return sympy.Integer(arity) in allowed
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001
        return True


def classify(occurrences, free_variables, declared_functions=None):
    """Give every name a role, and say whether the semantics are established.

    `declared_functions` is the claim's own declaration: {name: arity or None}.
    A declared function becomes an abstract SymPy Function - a function with
    NO assumed properties, which is what "declared but not characterised"
    means mathematically.
    """
    declared = dict(declared_functions or {})
    variables = set(free_variables or ())
    names = {}
    problems = []

    for occurrence in occurrences:
        name = occurrence["name"]
        if name in RELATION_HEADS and occurrence["applied"]:
            continue
        record = names.setdefault(name, {
            "name": name, "appliedArities": [], "bareOccurrences": 0, "role": None,
        })
        if occurrence["applied"]:
            record["appliedArities"].append(occurrence["arity"])
        else:
            record["bareOccurrences"] += 1

    for name, record in names.items():
        applied = record["appliedArities"]
        bare = record["bareOccurrences"]

        # A name used both as a function and as a bare factor is not a
        # notation this module may resolve. `Eq(f(x), f*x)` is C09 itself:
        # whatever the author meant, the text does not say, and deciding it
        # either way invents the claim.
        if applied and bare:
            record["role"] = UNKNOWN_FUNCTION
            record["detail"] = (f"{name} appears both applied to arguments and as a bare "
                               f"factor; the text does not say which it is")
            problems.append({"kind": NAME_ROLE_COLLISION, "name": name,
                             "detail": record["detail"]})
            continue

        if applied:
            function = _sympy_function(name)
            if function is not None:
                record["role"] = KNOWN_FUNCTION
                record["resolvesTo"] = f"sympy.{name}"
                for arity in applied:
                    if not _accepts(function, arity):
                        detail = f"sympy.{name} does not accept {arity} argument(s)"
                        record["detail"] = detail
                        problems.append({"kind": ARGUMENT_COUNT, "name": name,
                                         "detail": detail})
                continue
            if name in declared:
                record["role"] = DECLARED_FUNCTION
                record["resolvesTo"] = f"Function('{name}') with no assumed properties"
                stated = declared[name]
                for arity in applied:
                    if stated is not None and arity != stated:
                        detail = (f"{name} was declared with {stated} argument(s) and "
                                  f"applied to {arity}")
                        record["detail"] = detail
                        problems.append({"kind": ARGUMENT_COUNT, "name": name,
                                         "detail": detail})
                continue
            record["role"] = UNKNOWN_FUNCTION
            record["detail"] = (f"{name} is applied to arguments but is neither a SymPy "
                               f"function nor declared by the claim")
            problems.append({"kind": UNKNOWN_FUNCTION_APPLIED, "name": name,
                             "detail": record["detail"]})
            continue

        # Bare names. A symbol is a well-defined mathematical object whether
        # or not the claim named it a variable, so an undeclared one is
        # recorded as a parameter and does NOT stop the verdict. What its
        # quantifier is belongs to the contract separation of U4, not here.
        if name in variables:
            record["role"] = VARIABLE
        elif name in CONSTANT_NAMES:
            record["role"] = CONSTANT
            record["resolvesTo"] = f"sympy.{name}"
        else:
            record["role"] = PARAMETER
            record["detail"] = (f"{name} is a free symbol the claim did not declare; its "
                               f"quantifier is not stated")

    semantics = NOT_ESTABLISHED if problems else ESTABLISHED
    return {"semantics": semantics, "names": names, "problems": problems}


# ---- handing the result to the parser -----------------------------------

def local_dict(classification, symbols, declared_functions=None):
    """The `local_dict` that makes the parse mean what the text said.

    Every applied name gets a function object, so `f(x)` parses as an
    application instead of a product. An UNKNOWN_FUNCTION gets one too: the
    structure is real even when the semantics are not established, and U1's
    domain analysis already reports an unrecorded function honestly
    (`f has no recorded domain rule` -> DOMAIN_NOT_ESTABLISHED). Preserving
    the structure is what lets it do so. The verdict gate, not the parse, is
    what refuses to affirm.
    """
    declared = dict(declared_functions or {})
    out = dict(symbols)
    for name, record in classification["names"].items():
        role = record["role"]
        if role == KNOWN_FUNCTION:
            out[name] = _sympy_function(name)
        elif role in (DECLARED_FUNCTION, UNKNOWN_FUNCTION):
            if _collides(classification, name):
                # Left out on purpose: a colliding name has no single object
                # to bind, and binding one would decide the collision.
                continue
            out[name] = sympy.Function(name)
        elif role == CONSTANT and name not in out:
            out[name] = getattr(sympy, name)
    for name, arity in declared.items():
        if name not in out:
            out[name] = sympy.Function(name)
    return out


def problem_name(classification, name):
    """Whether `name` is the subject of a recorded problem."""
    return any(problem.get("name") == name for problem in classification["problems"])


def _collides(classification, name):
    """Whether this name was used both as a function and as a bare factor."""
    return any(problem.get("name") == name and problem["kind"] == NAME_ROLE_COLLISION
               for problem in classification["problems"])


#: Infix relational operators and the head each one means. Longest first,
#: so `<=` is never read as `<` followed by `=`. MVL's own formula corpus is
#: written in infix - `x**2 >= x` - and the first version of this scanner
#: recognised only the call form `Ge(x**2, x)`. The shared statement was
#: therefore empty for most of the existing suite, and a refutation that had
#: a perfectly good witness at x = 1/2 came back as "false at every point of
#: the domain". Both halves of that were wrong; the regression suite caught
#: it before it left the machine.
INFIX_RELATIONS = (
    ("==", "Eq"), ("!=", "Ne"), ("<=", "Le"), (">=", "Ge"), ("<", "Lt"), (">", "Gt"),
)


def _infix_sides(text):
    """Split on the outermost infix relational operator, or None."""
    depth = 0
    index = 0
    while index < len(text):
        character = text[index]
        if character in "([{":
            depth += 1
        elif character in ")]}":
            depth -= 1
        elif depth == 0:
            for token, head in INFIX_RELATIONS:
                if not text.startswith(token, index):
                    continue
                # `**` is not a relation, and neither is the `=` of a keyword
                # argument; only the operators above, at depth zero, are.
                left, right = text[:index].strip(), text[index + len(token):].strip()
                if left and right:
                    return head, left, right
                return None
        index += 1
    return None


def relation_sides(text):
    """The two sides of the outermost written relation, as source text.

    Returned so each side can be parsed on its OWN, which never invokes the
    relation constructor and therefore cannot be collapsed by it. Handles
    both the call form, `Eq(a, b)`, and the infix form, `a == b`. Returns
    None when the text states no relation at the outermost level.
    """
    for match in _IDENTIFIER.finditer(text):
        name = match.group(0)
        if name not in RELATION_HEADS or not _applied(text, match.end()):
            continue
        open_index = text.index("(", match.end())
        count, close_index = _arity(text, open_index)
        if count != 2:
            return None
        body = text[open_index + 1:close_index]
        depth = 0
        for offset, character in enumerate(body):
            if character == "(":
                depth += 1
            elif character == ")":
                depth -= 1
            elif character == "," and depth == 0:
                return name, body[:offset].strip(), body[offset + 1:].strip()
        return None
    return _infix_sides(text)


def side_value_status(side_expression):
    """Whether this side is a value a Boolean verdict could rest on.

    The question is not whether SymPy can BUILD the side - it built
    `Integral(1/x, (x, -1, 1))` without complaint. The question is whether
    asking for its value yields one. Measured 2026-12-21 on SymPy 1.14.0:

        Integral(1/x, (x, -1, 1)).is_comparable
          -> TypeError: cannot unpack non-iterable ComplexInfinity object
        Sum(1/n, (n, 1, oo)).is_comparable
          -> ValueError: Sum diverges like n^-1

    CORRECTION, 2026-12-21. An earlier version of this docstring said that
    SymPy's `is_eq` swallows that TypeError. Traced against SymPy's source
    and with `_n2` instrumented, that is FALSE: `_n2` is never called on this
    input and no exception is raised or swallowed. `is_eq` returns at its
    first branch, `if z is False and _dif.is_commutative`, because

        Integral(1/x, (x, -1, 1)).is_zero  ->  False

    SymPy's ASSUMPTION system asserts that the unevaluated divergent integral
    is not zero, without evaluating it. Measured across neighbours, it is the
    only one of them that answers at all: the convergent integral, both
    infinite sums and the finite sum all return None. The exceptions above
    appear only when `is_comparable` is called DIRECTLY, which the relation
    path does not do - they are still the right test here, because a side
    whose value cannot be asked for is not a side a verdict rests on, but
    they are not the mechanism behind S15.
    """
    unestablished = [
        (type(node).__name__, UNESTABLISHED_OPERATIONS[type(node).__name__])
        for node in sympy.preorder_traversal(side_expression)
        if type(node).__name__ in UNESTABLISHED_OPERATIONS
    ]
    try:
        comparable = bool(side_expression.is_comparable)
        asked = None
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001 - the failure IS the finding
        comparable = False
        asked = f"{type(exc).__name__}: {exc}"[:200]
    return {
        "sourceText": str(side_expression)[:200],
        "comparable": comparable,
        "valueRequestFailed": asked,
        "unestablishedOperations": [
            {"operation": name, "note": note} for name, note in unestablished
        ],
    }


def _boolean_atom(parsed):
    return isinstance(parsed, sympy.logic.boolalg.BooleanAtom)


#: Logical connectives, by the name a claim would write. Not relation heads,
#: which are the claim's own structure and ARE handled: see RELATION_HEADS.
CONNECTIVE_NAMES = frozenset({
    "And", "Or", "Not", "Implies", "Equivalent", "Xor", "Nand", "Nor", "ITE",
})

#: The infix spellings SymPy accepts for the same operators. A claim that
#: writes `(x > 1) >> (x > 2)` states an implication as surely as one that
#: writes `Implies(...)`, so the text check covers both forms.
_CONNECTIVE_OPERATORS = (
    (re.compile(r">>"), "Implies (>>)"),
    (re.compile(r"<<"), "Implies (<<)"),
    (re.compile(r"(?<![&|^])&(?!&)"), "And (&)"),
    (re.compile(r"(?<![&|^])\|(?!\|)"), "Or (|)"),
    (re.compile(r"~"), "Not (~)"),
)


def _logical_connective(text, parsed):
    """The first logical connective this statement states, or None.

    G-U5-08. Asked of the SOURCE TEXT first, and that is the opposite of what
    `relation_integrity` does elsewhere, where the check is deliberately on
    the parsed RESULT. The reason is measured, 2026-12-22:

        Not(x > 1)        parses to   x <= 1        a Relational
        Eq(x, And(x, x))  parses to   True          a BooleanAtom

    SymPy's constructors evaluate a connective away at parse time, so by the
    time there is a tree to walk, the connective is no longer in it. Only
    `Implies` and an irreducible `And`/`Or` survive. Checking the result would
    therefore catch the one form that happens to persist and miss the rest -
    and the second line above is the dangerous one: it reads as an ordinary
    Eq whose sides are both `x`, and the engine returned
    TRUE_ON_STATED_DOMAIN for a claim that treats a real variable as a truth
    value.

    This is the same principle as U5's `expression-guard.mjs`, which scans the
    written expression rather than the parse, and for the same reason. The
    guard stops U5 from asking; this stops every other caller from asking.

    The parsed tree is still walked afterwards, as a second net, for a
    connective written in some form the text scan does not recognise.
    `BooleanFunction` is the class to test: `Symbol` and `Relational` are both
    `Boolean` in SymPy's hierarchy and neither is a connective.
    """
    source = str(text or "")
    for match in _IDENTIFIER.finditer(source):
        name = match.group(0)
        if name in CONNECTIVE_NAMES and _applied(source, match.end()):
            return name
    for pattern, name in _CONNECTIVE_OPERATORS:
        if pattern.search(source):
            return name
    if parsed is not None:
        for node in sympy.preorder_traversal(parsed):
            if isinstance(node, sympy.logic.boolalg.BooleanFunction):
                return type(node).__name__
    return None


# ---- the claim as written, shared by both decision paths ----------------

#: What a relation head asserts about (lhs - rhs), asked of SymPy's
#: assumption system rather than of a relation constructor. Building
#: `Lt(a, b)` to find out whether a < b is how the constructor gets a chance
#: to collapse the question; asking whether the difference is negative does
#: not. Each head has its OWN semantics here: four of GPT's T-cases turn on
#: the difference between them, and `two sides differ` refutes Eq alone.
_DIFFERENCE_TEST = {
    "Eq": ("is_zero", True), "Equality": ("is_zero", True),
    "Ne": ("is_zero", False), "Unequality": ("is_zero", False),
    "Lt": ("is_negative", True), "StrictLessThan": ("is_negative", True),
    "Le": ("is_nonpositive", True), "LessThan": ("is_nonpositive", True),
    "Gt": ("is_positive", True), "StrictGreaterThan": ("is_positive", True),
    "Ge": ("is_nonnegative", True), "GreaterThan": ("is_nonnegative", True),
}

HOLDS = "HOLDS"
FAILS = "FAILS"
UNDEFINED = "UNDEFINED"
NOT_DECIDED = "NOT_DECIDED"


class Statement:
    """The claim as the author wrote it, before SymPy evaluated anything.

    Both decision paths are handed one of these and nothing else about the
    claim. That is the whole point of the U3 close-out: `checkWithSympy` and
    `refuteWithWitness` each used to re-derive what the statement was, from
    `expr.lhs` and `expr.rhs` - attributes a collapsed Boolean does not have.
    Four defects came out of that single assumption:

        C09  a function read as a product       -> false affirmation
        S15  a divergent integral as a Boolean  -> false refutation
        T22  Ne(1/x, 0) as BooleanTrue          -> undefined read as holding
        T23  legitimacy recorded, not enforced  -> fabricated witness

    The sides here are parsed SEPARATELY from the source text, which never
    invokes the relation constructor, so they survive whatever SymPy did to
    the relation as a whole.
    """

    __slots__ = ("head", "lhs", "rhs", "lhs_text", "rhs_text",
                 "lhs_raw", "rhs_raw", "parsed", "parse_error")

    def __init__(self, head, lhs, rhs, lhs_text, rhs_text, parsed, parse_error,
                 lhs_raw=None, rhs_raw=None):
        self.head = head
        #: Evaluated structure: what SymPy will compute with. `x/x` is 1 here.
        self.lhs = lhs
        self.rhs = rhs
        #: The source text of each side, exactly as the author wrote it.
        self.lhs_text = lhs_text
        self.rhs_text = rhs_text
        #: Unsimplified structure: `x/x` is still a quotient here, so the
        #: denominator still carries x != 0. P0-A of the final close-out.
        #: Algebraic cancellation may change the FORM of a claim; it may not
        #: delete the conditions under which the claim was stated at all.
        self.lhs_raw = lhs_raw
        self.rhs_raw = rhs_raw
        self.parsed = parsed
        self.parse_error = parse_error

    def representations(self, label):
        """Every representation of one side, each tagged with what it is.

        BOTH are asked about structure, because neither alone is sufficient
        and the close-out's first attempt - "prefer the unsimplified one" -
        was wrong in a way the regression suite caught:

            x/x              evaluated = 1, defined at 0   | raw keeps x != 0
            (x**2-1)/(x-1)   evaluated keeps x != 1        | raw is unreadable

        `evaluate=False` preserves the written SHAPE and in doing so can
        leave a tree SymPy's own analysis no longer recognises: `x - 1`
        arrives as `x - 1*1`, and the quotient's denominator condition is
        not found in it. So the flag neither guarantees fidelity (Eq still
        collapses `sqrt(x)*sqrt(x) = x` with it set) nor suffices for
        analysis. Keeping the correspondence between the three
        representations is the contract; no single parse flag is.
        """
        evaluated = self.lhs if label == "lhs" else self.rhs
        raw = self.lhs_raw if label == "lhs" else self.rhs_raw
        found = []
        if raw is not None:
            found.append(("UNSIMPLIFIED_STRUCTURE", raw))
        if evaluated is not None:
            found.append(("EVALUATED_STRUCTURE", evaluated))
        return found

    def structural(self, label):
        """The unsimplified side when there is one, else the evaluated one."""
        raw = self.lhs_raw if label == "lhs" else self.rhs_raw
        return raw if raw is not None else (self.lhs if label == "lhs" else self.rhs)

    @property
    def side_symbols(self):
        """Free symbols of the SIDES - the only symbols a point may assign.

        Not the symbols that occur in the text: `Eq(2, 3)` mentions no symbol
        at all, and `Sum(n, (n, 1, 10))` mentions `n` as a BOUND variable.
        SymPy's own free_symbols on the side expressions answers both, and
        does not need a scope analyser of its own - which would be U4's.

        Read from the UNSIMPLIFIED structure as well as the evaluated one.
        `x/x` evaluates to 1, whose free symbols are empty, and on candidate
        751a1da9 that is precisely how `Eq(x/x, 1)` at x = 0 came back as
        "no point can bear on this claim" instead of "undefined": the free
        variable was cancelled away before anything could ask about it.
        """
        found = set()
        for side in (self.lhs, self.rhs, self.lhs_raw, self.rhs_raw):
            if side is not None:
                found |= getattr(side, "free_symbols", set())
        return found

    @property
    def cancelled_symbols(self):
        """Symbols the unsimplified structure has and the evaluated one lost.

        Reported so a reader can see WHERE a condition came from: for
        `Eq(x/x, 1)` this is {x}, and x's restriction survives only because
        the raw tree was kept.
        """
        evaluated = set()
        for side in (self.lhs, self.rhs):
            if side is not None:
                evaluated |= getattr(side, "free_symbols", set())
        raw = set()
        for side in (self.lhs_raw, self.rhs_raw):
            if side is not None:
                raw |= getattr(side, "free_symbols", set())
        return raw - evaluated

    def relation_at(self, point, undefined_at_point):
        """Whether the ORIGINAL relation holds at this point.

        Returns HOLDS / FAILS / UNDEFINED / NOT_DECIDED with its working. The
        two sides are substituted and compared under the head's own meaning;
        no relation object is constructed, so nothing can collapse. An
        undefined side is reported as UNDEFINED and never as either outcome -
        `1/x != 0` at x = 0 is neither true nor false.
        """
        if self.lhs is None or self.rhs is None or self.head not in _DIFFERENCE_TEST:
            return {"verdict": NOT_DECIDED, "reason": "NO_SIDES_OR_UNKNOWN_RELATION"}
        # Re-keyed by NAME for each side. A SymPy symbol's identity includes
        # its assumptions: `Symbol("x", real=True)` and `Symbol("x")` are
        # different objects, and the structural side is built from the
        # assumption-free one on purpose (an assumption makes SymPy rewrite
        # the tree as it is built). Substituting a point keyed by the
        # assumption-carrying symbol into that tree replaces nothing at all,
        # silently, and the undefined check then finds nothing to object to.
        def at(side):
            if side is None:
                return None
            names = {str(symbol): value for symbol, value in point.items()}
            return {symbol: names[str(symbol)]
                    for symbol in side.free_symbols if str(symbol) in names}

        # Asked of the UNSIMPLIFIED side. The evaluated side has already had
        # `x/x` turned into 1, and 1 is defined at x = 0; the claim's original
        # operation is not. Simplification changes the form, not the terms on
        # which the author's statement was made.
        for label in ("lhs", "rhs"):
            for representation, side in self.representations(label):
                if undefined_at_point(side, at(side)) is not True:
                    continue
                written = self.lhs_text if label == "lhs" else self.rhs_text
                return {"verdict": UNDEFINED, "undefinedSide": label,
                        # The side as the AUTHOR wrote it, which is what a
                        # reader of the verdict is owed - not whichever
                        # internal tree happened to answer first.
                        "sideText": str(written)[:120] if written else str(side)[:120],
                        "establishedOn": representation,
                        "unsimplifiedSide": str(self.structural(label))[:120],
                        "evaluatedSide": str(self.lhs if label == "lhs" else self.rhs)[:120],
                        "reason": "ORIGINAL_OPERATION_UNDEFINED_AT_POINT"}
        try:
            left = sympy.simplify(self.lhs.subs(at(self.lhs)))
            right = sympy.simplify(self.rhs.subs(at(self.rhs)))
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception as exc:  # noqa: BLE001
            return {"verdict": NOT_DECIDED, "reason": f"{type(exc).__name__}"}
        for value, label in ((left, "lhs"), (right, "rhs")):
            if value in (sympy.nan, sympy.zoo, sympy.oo, -sympy.oo):
                return {"verdict": UNDEFINED, "undefinedSide": label,
                        "sideText": str(value)[:120],
                        "reason": "SIDE_HAS_NO_VALUE_AT_POINT"}
        attribute, holds_when = _DIFFERENCE_TEST[self.head]
        try:
            answer = getattr(sympy.simplify(left - right), attribute)
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception as exc:  # noqa: BLE001
            return {"verdict": NOT_DECIDED, "reason": f"{type(exc).__name__}"}
        if answer is None:
            return {"verdict": NOT_DECIDED, "reason": f"{attribute} is undetermined",
                    "sides": {"lhs": str(left)[:120], "rhs": str(right)[:120]}}
        if sides_agree_in_digits(left, right):
            return {"verdict": NOT_DECIDED, "reason": SIDES_AGREE_IN_DIGITS,
                    "sides": {"lhs": str(left)[:120], "rhs": str(right)[:120]}}
        return {
            "verdict": HOLDS if bool(answer) is holds_when else FAILS,
            "relationHead": self.head,
            "test": f"(lhs - rhs).{attribute}",
            "testResult": bool(answer),
            "sides": {"lhs": str(left)[:120], "rhs": str(right)[:120]},
        }


SIDES_AGREE_IN_DIGITS = "SIDES_AGREE_TO_40_DIGITS_BUT_WERE_NOT_SHOWN_EQUAL"


def sides_agree_in_digits(left, right):
    """Two numbers equal to 40 digits that nothing has shown to be equal.

    LIB-01, found 2026-12-25 by sending the formula library through this
    engine. `jn(0, x) = sin(x)/x` came back FALSE_WITH_WITNESS at x = 7, where
    both sides are 0.0938552283883984... and agree to 170 digits. SymPy 1.14
    answers `(jn(0, 7) - sin(7)/7).is_zero` with False: it takes the sign of a
    difference from a value worked out to two digits, and the rounding left
    over in that value was read as a number that is not zero.

    A refutation cannot stand on that, and neither can a strict inequality.
    True means that no verdict may rest on the two sides differing or on the
    sign of their difference. It is not evidence that they are equal either.

    Exact cases are left alone: a difference that is zero, or rational, was
    settled without digits. The comparison is against the largest term, so a
    number that is small on its own (sqrt(2)*10**-50 against 0) still counts
    as different from zero.
    """
    try:
        difference = sympy.simplify(left - right)
        if not difference.is_number or difference.is_Rational:
            return False
        terms = [abs(sympy.N(term, 60)) for term in sympy.Add.make_args(sympy.expand(left - right))]
        value = abs(sympy.N(difference, 60))
        if not value.is_Float and value != 0:
            return False
        return bool(value <= sympy.Float("1e-40", 60) * max(terms))
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001
        return False


def statement(text, parse_side, parsed=None, parse_error=None, parse_side_raw=None):
    """Build the shared Statement from the source text. Never raises.

    `parse_side` gives the evaluated structure; `parse_side_raw`, when the
    caller has one, gives the unsimplified structure that keeps the original
    operations. Pass the SAME pair on both decision paths - that is what makes
    the contract shared rather than merely similar. `parse_side_raw` is reused
    from the domain analysis, which has needed a structural parse since U1;
    this close-out adds no parsing engine of its own.

    `evaluate=False` is a tool, not a proof of semantic fidelity: SymPy
    constructors can still evaluate (Eq collapses `sqrt(x)*sqrt(x) = x` with
    the flag set), and the flag says nothing about whether the text was read
    as the author meant. That is why all three representations are kept and
    carried together - source text, unsimplified structure, evaluated
    structure - rather than trusting any single parse flag.
    """
    written = relation_sides(text)
    if written is None:
        return Statement(None, None, None, None, None, parsed, parse_error)
    head, left_text, right_text = written
    sides, raws = [], []
    for source in (left_text, right_text):
        try:
            sides.append(parse_side(source))
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception:  # noqa: BLE001
            sides.append(None)
        if parse_side_raw is None:
            raws.append(None)
            continue
        try:
            raws.append(parse_side_raw(source))
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception:  # noqa: BLE001
            raws.append(None)
    return Statement(head, sides[0], sides[1], left_text, right_text,
                     parsed, parse_error, raws[0], raws[1])


def witness_legitimacy(claim, witness, undefined_at_point=None):
    """Whether this point is a witness at all, judged on the claim AS WRITTEN.

    It used to be judged on the parsed expression, which is exactly where the
    old defects lived: a collapsed Boolean has no sides, so there was nothing
    to check the point against and the check reported only that there was
    nothing to check. The point is now held against the SIDES, which survive
    the collapse, and the same answer is binding on both decision paths.

    Three different failures, kept apart because they establish different
    things:

      * the point assigns a name the sides do not contain - `x = -8` offered
        for `Eq(1, 2)`, or for the BOUND variable of `Sum(n, (n, 1, 10))`;
      * the point leaves an original operation undefined - `1/x` at x = 0,
        which is neither satisfaction nor failure;
      * there is no point at all.
    """
    if witness is None:
        return {"legitimate": False, "reason": "NO_WITNESS",
                "detail": "no point was produced, so nothing was shown at a point"}
    free = {str(symbol) for symbol in claim.side_symbols}
    # G-U5-08, fixed 2026-12-22. This check used to read an empty `free` as
    # "a closed statement", which is true for `Eq(1, 2)` and false for
    # `Implies(x > 1, x > 2)`. The second states no relation at its outermost
    # level, so `relation_sides` returned None, the Statement was built with
    # no head and no sides, and `side_symbols` was empty for want of anywhere
    # to look - not for want of a free variable. The caller then concluded
    # that a statement plainly containing x contained none, and decided it.
    #
    # The two facts are now named separately. A missing head is the stronger
    # objection and is tested first: nothing can be said about a point on a
    # statement whose structure was never read.
    if claim.head is None:
        return {"legitimate": False, "reason": RELATION_NOT_READ,
                "detail": ("the text states no relation at its outermost level, so this "
                           "engine read no relation head and no two sides. A point cannot "
                           "be held against a statement whose structure was not read, and "
                           "the absence of sides is not the absence of a free variable"),
                "freeSymbols": []}
    if not free:
        return {"legitimate": False, "reason": "CLAIM_HAS_NO_FREE_VARIABLE",
                "detail": ("the two sides as written contain no free symbol, so no point "
                           "can bear on this claim; a closed statement is settled by exact "
                           "evaluation, not by a point"),
                "freeSymbols": []}
    irrelevant = sorted(name for name in witness if name not in free)
    if irrelevant:
        return {"legitimate": False, "reason": NOT_A_FREE_VARIABLE,
                "detail": (f"{', '.join(irrelevant)} does not occur free in either side as "
                           f"written; assigning it states nothing about the claim. A name "
                           f"that appears in the text may still be bound - the index of a "
                           f"finite sum is the ordinary case"),
                "freeSymbols": sorted(free)}
    if undefined_at_point is not None:
        # Keyed by every symbol OBJECT the sides hold under each assigned
        # name - both the assumption-carrying symbol of the evaluated side and
        # the assumption-free one of the structural side, which SymPy treats
        # as different symbols.
        point = {}
        for symbol in claim.side_symbols:
            if str(symbol) in witness:
                point[symbol] = sympy.sympify(witness[str(symbol)])
        for label in ("lhs", "rhs"):
            undefined = next((representation
                              for representation, side in claim.representations(label)
                              if undefined_at_point(side, point) is True), None)
            if undefined is not None:
                return {"legitimate": False, "reason": "ORIGINAL_OPERATION_UNDEFINED",
                        "undefinedSide": label, "establishedOn": undefined,
                        "detail": (f"the {label} as written is undefined at this point, so "
                                   f"the point neither satisfies nor fails the relation"),
                        "freeSymbols": sorted(free)}
    # P1-B. Legal is not complete. A point that assigns only some of the
    # claim's free variables leaves the rest unquantified, and on candidate
    # 751a1da9 `Eq(x+y, 2)` with x = 1 alone was reported `legitimate: true`
    # - true of the ASSIGNMENT, read by a human as "this is a witness". The
    # four questions are now answered separately, because they establish
    # four different things.
    unassigned = sorted(name for name in free if name not in witness)
    return {"legitimate": True, "reason": None, "freeSymbols": sorted(free),
            "assignmentIsLegal": True,
            "assignmentIsComplete": not unassigned,
            "unassignedFreeVariables": unassigned,
            "originalOperationDefinedHere": undefined_at_point is not None,
            "establishesANumericalWitness": not unassigned,
            "establishedAgainst": "THE_TWO_SIDES_AS_WRITTEN",
            "detail": (None if not unassigned else
                       f"the point assigns only part of the claim: "
                       f"{', '.join(unassigned)} is left unquantified, so this is an input "
                       f"record and not an established numerical witness")}


def relation_integrity(text, parsed, parse_side, parse_error=None):
    """Whether a verdict may rest on this parse. Returns a problem, or None.

    Two different failures, one check:

      * the text wrote a relation and the parse produced a Boolean - the
        relation was decided inside SymPy's constructor, before any stage of
        this engine saw it;
      * the text wrote a relation and the parse RAISED, which is the same
        event with the exception not swallowed.

    The mechanism is NOT a swallowed numerical exception; see the correction
    in `side_value_status`. SymPy's assumption system answers
    `Integral(1/x, (x, -1, 1)).is_zero` as False and `is_eq` returns at its
    first branch. The check below does not depend on which it was: it is on
    the RESULT, and a result that cannot be traced to mathematics is refused
    whatever produced it.

    `evaluate=False` is not a defence: measured 2026-12-21, the parser's
    `evaluate=False` still returns BooleanFalse for
    `Eq(Integral(1/x, (x, -1, 1)), 0)`, because the collapse happens inside
    `Eq.__new__`, which the parser flag never reaches. So the check is on the
    RESULT, not on how it was asked for.

    A Boolean is not rejected for being a Boolean. `Eq(1, 1)` and `Eq(x, x)`
    are legitimate closed statements whose sides can be asked for a value;
    they pass. What is rejected is a Boolean standing where the sides cannot
    be valued at all.
    """
    # G-U5-08, second half, fixed 2026-12-22. A connective at the OUTERMOST
    # level is caught by the missing relation head (see witness_legitimacy and
    # the verdict gate in sympy_check). A connective NESTED inside a side is
    # not: `Eq(x, And(x, x))` reads as a perfectly ordinary Eq, SymPy reduces
    # `And(x, x)` to `x`, and the engine returned TRUE_ON_STATED_DOMAIN for a
    # statement that treats a real variable as a truth value. Measured here,
    # 2026-12-22, while testing the outermost fix.
    #
    # FINAL-D forbids leaving an alternative entry past a guard, and that is
    # what the nested form was. The scan is over the whole tree for the same
    # reason U5's guard scans the whole tree: checking only the outermost node
    # is checking the one place the problem does not have to be.
    connective = _logical_connective(text, parsed)
    if connective is not None:
        return {
            "kind": LOGICAL_CONNECTIVE_NOT_SUPPORTED,
            "relationHead": None,
            "name": connective,
            "sides": {},
            "parseError": parse_error,
            "detail": (
                f"the parsed statement contains the logical connective {connective}. This "
                f"engine tests one relation at one point and has no inference rules, so a "
                f"statement built from connectives is not a statement it can decide. A "
                f"verdict on it would record what SymPy's boolean algebra did, not what "
                f"the mathematics says. Reported as not established rather than decided."
            ),
        }

    written = relation_sides(text)
    if written is None:
        return None
    head, left_text, right_text = written

    sides = {}
    for label, source in (("lhs", left_text), ("rhs", right_text)):
        try:
            sides[label] = side_value_status(parse_side(source))
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception as exc:  # noqa: BLE001
            sides[label] = {"sourceText": source[:200], "comparable": False,
                            "valueRequestFailed": f"{type(exc).__name__}: {exc}"[:200],
                            "unestablishedOperations": []}

    blocked = {
        label: status for label, status in sides.items()
        if status["valueRequestFailed"] or status["unestablishedOperations"]
    }

    if parse_error is not None or _boolean_atom(parsed):
        if not blocked:
            return None  # a closed statement whose sides are genuine values
        first = next(iter(blocked))
        cause = (blocked[first]["valueRequestFailed"]
                 or blocked[first]["unestablishedOperations"][0]["note"])
        return {
            "kind": RELATION_COLLAPSED,
            "relationHead": head,
            "name": head,
            "sides": sides,
            "parseError": parse_error,
            "detail": (
                f"the source text states a {head} relation, and the parse produced "
                f"{'no expression at all' if parse_error else 'the Boolean ' + str(parsed)} "
                f"instead of a relation, while its {first} cannot be asked for a value "
                f"({cause}). A truth value reached this way records what SymPy's "
                f"constructor did with two objects, not what the mathematics says, so "
                f"it is neither an affirmation nor a refutation of the claim."
            ),
        }

    if blocked:
        first = next(iter(blocked))
        notes = blocked[first]["unestablishedOperations"]
        cause = notes[0]["note"] if notes else blocked[first]["valueRequestFailed"]
        return {
            "kind": OPERATION_NOT_ESTABLISHED,
            "name": (notes[0]["operation"] if notes else head),
            "sides": sides,
            "detail": (
                f"a declared limit of U3, not a finding about the claim: the {first} of "
                f"this {head} holds an operation this engine can build but has not "
                f"established. Building the object is not establishing that it exists, "
                f"so no verdict rests on it. {cause}"
            ),
        }
    return None


def parameter_conditions(classification):
    """The undeclared parameters a verdict is conditional on, for the top level.

    These were already recorded inside `names[].detail`. That was not enough:
    a reader who takes the status alone reads TRUE_ON_STATED_DOMAIN for
    `a*x + x = (a+1)*x` as an unconditional statement, and the condition that
    makes it one - that `a` ranges over something the claim never said - sits
    three levels down in the record. A condition only a careful reader finds
    is a condition the report did not state.

    The algebraic identity is NOT withdrawn: it holds for every `a` in any
    ring where the arithmetic is the arithmetic. What is withdrawn is the
    pretence that the claim said so.
    """
    parameters = sorted(
        name for name, entry in classification["names"].items()
        if entry["role"] == PARAMETER
    )
    if not parameters:
        return None
    return {
        "undeclaredParameters": parameters,
        "quantifier": "NOT_STATED",
        "verdictIsConditional": True,
        "note": (
            f"this verdict is conditional on {', '.join(parameters)}, which the claim "
            f"introduced without saying what {'they range' if len(parameters) > 1 else 'it ranges'} "
            f"over. Whether the claim is universal in "
            f"{'them' if len(parameters) > 1 else 'it'} or fixed is not stated in the "
            f"source text and is not decided here; the quantifier contract is U4's."
        ),
    }


def record(text, classification, parsed=None):
    """The transformation record: what was written, what it became, and why.

    GPT's U3 ruling asks for the original statement, the parse result and the
    conversion to be kept together. A reader who sees only the parsed form
    cannot tell whether the mathematics was preserved.
    """
    roles = {name: entry["role"] for name, entry in classification["names"].items()}
    out = {
        "sourceText": text[:400],
        "parsedForm": None if parsed is None else str(parsed)[:400],
        # PARSEABLE and SEMANTICS_ESTABLISHED are different facts and are
        # reported as different fields. SymPy parsed `Eq(Integral(1/x,
        # (x, -1, 1)), 0)` without complaint; nothing about that parse
        # established that the integral exists. Collapsing the two into one
        # status is how a construction gets read as an understanding.
        "parseable": parsed is not None,
        "relationSurvivedParse": (
            None if parsed is None
            else not isinstance(parsed, sympy.logic.boolalg.BooleanAtom)
        ),
        "semantics": classification["semantics"],
        "roles": roles,
        "names": [
            {k: v for k, v in entry.items() if k != "name"} | {"name": name}
            for name, entry in classification["names"].items()
        ],
        "problems": classification["problems"],
    }
    if classification["semantics"] == NOT_ESTABLISHED:
        out["establishes"] = (
            "nothing about the claim. The text could not be read as a definite "
            "mathematical statement, so no verdict - true or false - would be a "
            "verdict about the author's claim."
        )
    return out


def analyse(text, free_variables, declared_functions=None):
    """Read the text, classify its names, and return the classification.

    Raises SemanticRefusal when the text cannot be read at all.
    """
    return classify(scan(text), free_variables, declared_functions)
