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
RELATION_COLLAPSED = "RELATION_COLLAPSED"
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
    except Exception:  # noqa: BLE001 - a function without nargs restricts nothing
        return True
    if allowed is None:
        return True
    try:
        if allowed.is_empty:
            return True
        return sympy.Integer(arity) in allowed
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


def relation_sides(text):
    """The two sides of the outermost written relation, as source text.

    Returned so each side can be parsed on its OWN, which never invokes the
    relation constructor and therefore cannot be collapsed by it. Returns
    None when the text's outermost call is not a relation.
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
    return None


def side_value_status(side_expression):
    """Whether this side is a value a Boolean verdict could rest on.

    The question is not whether SymPy can BUILD the side - it built
    `Integral(1/x, (x, -1, 1))` without complaint. The question is whether
    asking for its value yields one. Measured 2026-12-21 on SymPy 1.14.0:

        Integral(1/x, (x, -1, 1)).is_comparable
          -> TypeError: cannot unpack non-iterable ComplexInfinity object
        Sum(1/n, (n, 1, oo)).is_comparable
          -> ValueError: Sum diverges like n^-1

    and in the first case SymPy's own `is_eq` SWALLOWS that TypeError and
    returns False, so `Eq(Integral(1/x, (x, -1, 1)), 0)` is False - a
    refutation produced by a failed numerical attempt, not by mathematics.
    A side whose value cannot be asked for is not a side a verdict rests on.
    """
    unestablished = [
        (type(node).__name__, UNESTABLISHED_OPERATIONS[type(node).__name__])
        for node in sympy.preorder_traversal(side_expression)
        if type(node).__name__ in UNESTABLISHED_OPERATIONS
    ]
    try:
        comparable = bool(side_expression.is_comparable)
        asked = None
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


def witness_legitimacy(parsed, witness, symbols):
    """Whether this point is a witness at all. Returns a verdict dict.

    Measured on candidate 11e08349: `Eq(Integral(1/x, (x, -1, 1)), 0)` was
    reported FALSE_WITH_WITNESS with the witness {"x": -8}. Every part of
    that is wrong at once. `x` is the integration variable, BOUND by the
    integral, so it is not a free variable of the claim and assigning it a
    value means nothing. -8 lies outside the interval the integral is taken
    over. And the substitution "worked" only because the parse was already
    the Boolean False, which no substitution can change.

    So a refutation has to show its point is a point: a free symbol of the
    parsed statement, with both sides defined there. A claim with no free
    variables can still be refuted, but not with an invented point - it needs
    a basis of its own, which is the caller's business, not a fabricated
    witness.
    """
    if witness is None:
        return {"legitimate": False, "reason": "NO_WITNESS",
                "detail": "no point was produced, so nothing was refuted at a point"}
    if _boolean_atom(parsed):
        # A Boolean parse does NOT mean no witness exists. `Eq(x**2 + 1, 0)`
        # collapses to False because SymPy deduced x**2 + 1 > 0 from the real
        # assumption - a sound deduction - and x = -8 is still a perfectly
        # good counterexample: 65 is not 0, both sides are defined, x is free.
        # Rejecting it for the shape of the parse cost U2 a witness it had
        # earned. So the caller re-derives the point against the two SIDES,
        # and this function is told the outcome rather than guessing it.
        return {"legitimate": False, "reason": "NO_FREE_SYMBOL_IN_PARSE",
                "detail": ("the parse is a Boolean, so no point can be checked against "
                           "it directly; a witness for this claim has to be established "
                           "against the two sides as written")}
    free = {str(symbol) for symbol in parsed.free_symbols}
    bound = [name for name in witness if name not in free]
    if bound:
        return {"legitimate": False, "reason": "NOT_A_FREE_VARIABLE",
                "detail": (f"{', '.join(sorted(bound))} is not a free symbol of the parsed "
                           f"statement; a value assigned to a bound variable states nothing"),
                "freeSymbols": sorted(free)}
    return {"legitimate": True, "reason": None, "freeSymbols": sorted(free)}


def relation_integrity(text, parsed, parse_side, parse_error=None):
    """Whether a verdict may rest on this parse. Returns a problem, or None.

    Two different failures, one check:

      * the text wrote a relation and the parse produced a Boolean - the
        relation was decided inside SymPy's constructor, before any stage of
        this engine saw it;
      * the text wrote a relation and the parse RAISED, which is the same
        event with the exception not swallowed.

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
    written = relation_sides(text)
    if written is None:
        return None
    head, left_text, right_text = written

    sides = {}
    for label, source in (("lhs", left_text), ("rhs", right_text)):
        try:
            sides[label] = side_value_status(parse_side(source))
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
