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
