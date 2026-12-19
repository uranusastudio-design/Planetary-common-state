"""PCS-MVL U1 · Original-domain preservation.

Why this file exists
--------------------
`simplify` answers a question about an expression it has already rewritten.
`(x**2 - 1)/(x - 1)` cancels to `x + 1`, and the cancellation silently throws
away the one fact that mattered: the left side is undefined at x = 1. The old
backend then stamped TRUE_ON_STATED_DOMAIN on a claim that is not true on its
stated domain. That is the false positive this module removes.

The rule it implements:

    D_valid = D_declared  n  D_lhs  n  D_rhs

The analysis runs on the ORIGINAL parsed tree, before any simplification, so
the operational constraints are still visible. `sympy.singularities` is used
as one cross-check among several; it is not the domain decider, because it
answers only about poles of a univariate expression and says nothing about
`log`, `asin`, or an even root.

Three outcomes, and the difference between the last two is the whole point:

    ESTABLISHED       every operation's requirement was checked, and none of
                      them is violated anywhere in the declared domain.
    DEFECT            a point of the declared domain was PROVEN to make some
                      sub-expression undefined.
    NOT_ESTABLISHED   the analysis could not settle it. Not a defect, and not
                      a clean bill of health. Unknown.

`None` is not `EmptySet`. A solver that answers "I cannot tell whether this
set is empty" (`is_empty is None`) yields NOT_ESTABLISHED, never ESTABLISHED.
Nothing here evaluates a float or compares against `nan`: an expression being
undefined is a structural fact, not a numeric one.
"""
import sympy
from sympy import S, Interval, oo

# How the declared domain name becomes a set we can intersect with.
DOMAIN_SETS = {
    "NATURAL": S.Naturals,
    "INTEGER": S.Integers,
    "REAL": S.Reals,
    "POSITIVE_REAL": Interval.open(0, oo),
    "COMPLEX": S.Complexes,
}

# Analysis outcomes.
ESTABLISHED = "ESTABLISHED"
DEFECT = "DEFECT"
NOT_ESTABLISHED = "NOT_ESTABLISHED"

# Constraint kinds. Each names the requirement the operation places on its
# argument, phrased positively; the violating set is derived from it.
NONZERO = "NONZERO"
NONNEGATIVE = "NONNEGATIVE"
POSITIVE = "POSITIVE"
ABS_LE_ONE = "ABS_LE_ONE"
ABS_LT_ONE = "ABS_LT_ONE"
GE_ONE = "GE_ONE"

# Functions that are defined everywhere on the complex plane. They contribute
# no constraint. Anything not listed here and not handled below is UNKNOWN,
# which is the conservative answer the ruling requires.
TOTAL_FUNCTIONS = (
    sympy.sin, sympy.cos, sympy.exp, sympy.sinh, sympy.cosh,
    sympy.Abs, sympy.sign, sympy.re, sympy.im, sympy.conjugate,
    sympy.erf, sympy.erfc, sympy.atan, sympy.asinh,
)

# Functions whose constraint is a nonzero denominator in disguise.
TRIG_NONZERO = {
    sympy.tan: sympy.cos,
    sympy.sec: sympy.cos,
    sympy.cot: sympy.sin,
    sympy.csc: sympy.sin,
    sympy.tanh: sympy.cosh,
    sympy.coth: sympy.sinh,
}

# Inverse functions with a bounded real domain.
BOUNDED_INVERSE = {
    sympy.asin: ABS_LE_ONE,
    sympy.acos: ABS_LE_ONE,
    sympy.atanh: ABS_LT_ONE,
    sympy.acosh: GE_ONE,
}

# A workload ceiling, so a pathological tree cannot spin here. This is NOT
# the execution budget of U2: exceeding it yields NOT_ESTABLISHED, which is
# an honest "unknown", not a mathematical verdict.
MAX_CONSTRAINTS = 64


def _structure_of(node):
    """A short label for the operation that imposed a constraint."""
    return type(node).__name__


def _normalize(node):
    """An unevaluated sub-tree in the form the solvers expect.

    The original tree is parsed with evaluate=False so that `sqrt(x**2)`
    survives as a square root instead of arriving as `Abs(x)` with the
    even-root requirement already dissolved. Solvers want the ordinary form,
    so each argument is round-tripped before it is handed to one. The tree
    kept for ANALYSIS stays unevaluated; only the copy given to the solver
    is normalised.
    """
    try:
        return sympy.sympify(str(node))
    except Exception:  # noqa: BLE001
        return node


def collect_constraints(expr):
    """Walk the original tree and return (constraints, unknowns).

    constraints: list of (kind, argument, source_text)
    unknowns:    list of reasons the walk could not characterise a node
    """
    constraints = []
    unknowns = []
    for node in sympy.preorder_traversal(expr):
        if len(constraints) > MAX_CONSTRAINTS:
            unknowns.append(f"more than {MAX_CONSTRAINTS} operational constraints; analysis stopped")
            break

        if isinstance(node, sympy.Pow):
            base, exponent = node.base, node.exp
            if exponent.is_number and exponent.is_real:
                rational = sympy.nsimplify(exponent) if not exponent.is_Rational else exponent
                if getattr(rational, "is_Rational", False):
                    if rational.is_negative:
                        constraints.append((NONZERO, base, f"{_structure_of(node)} with exponent {rational}"))
                    if rational.q != 1:
                        # SymPy's principal branch of a fractional power is not
                        # real for a negative base, whatever the denominator's
                        # parity. x**(1/3) at x = -8 is complex here, not -2.
                        constraints.append((NONNEGATIVE, base, f"fractional power {rational}"))
                else:
                    unknowns.append(f"exponent {exponent} is not a rational number")
            elif exponent.is_number:
                unknowns.append(f"exponent {exponent} is not real")
            else:
                # A symbolic exponent may be negative for some domain points.
                unknowns.append(f"symbolic exponent {exponent}: cannot bound the sign")
            continue

        if isinstance(node, sympy.log):
            constraints.append((POSITIVE, node.args[0], "log argument"))
            continue

        handled = False
        for function, inner in TRIG_NONZERO.items():
            if isinstance(node, function):
                constraints.append((NONZERO, inner(node.args[0]), f"{_structure_of(node)} denominator"))
                handled = True
                break
        if handled:
            continue

        for function, kind in BOUNDED_INVERSE.items():
            if isinstance(node, function):
                constraints.append((kind, node.args[0], f"{_structure_of(node)} argument"))
                handled = True
                break
        if handled:
            continue

        if isinstance(node, TOTAL_FUNCTIONS):
            continue
        if isinstance(node, (sympy.Symbol, sympy.Number, sympy.NumberSymbol,
                             sympy.Add, sympy.Mul, sympy.Tuple)):
            continue
        if isinstance(node, sympy.core.function.AppliedUndef) or isinstance(node, sympy.Function):
            unknowns.append(f"{_structure_of(node)} has no recorded domain rule")
            continue

    return constraints, unknowns


def _violating_set(kind, argument, variable, declared_name):
    """The set of points that BREAK the requirement, as a SymPy set.

    Returns (set_or_None, reason). A None set means the question was not
    settled, and the reason says why.
    """
    complex_domain = declared_name == "COMPLEX"
    if kind != NONZERO and complex_domain:
        return None, "an order condition has no meaning on the complex plane"

    ambient = S.Complexes if complex_domain else S.Reals
    try:
        if kind == NONZERO:
            return sympy.solveset(sympy.Eq(argument, 0), variable, ambient), None
        if kind == NONNEGATIVE:
            return sympy.solveset(argument < 0, variable, ambient), None
        if kind == POSITIVE:
            return sympy.solveset(argument <= 0, variable, ambient), None
        if kind == ABS_LE_ONE:
            return sympy.solveset(sympy.Abs(argument) > 1, variable, ambient), None
        if kind == ABS_LT_ONE:
            return sympy.solveset(sympy.Abs(argument) >= 1, variable, ambient), None
        if kind == GE_ONE:
            return sympy.solveset(argument < 1, variable, ambient), None
    except Exception as exc:  # noqa: BLE001 - any solver failure is "unknown"
        return None, f"{type(exc).__name__}: {exc}"[:160]
    return None, f"no rule for constraint {kind}"


def _is_empty(candidate):
    """Emptiness of a set, with the cases SymPy leaves as None resolved.

    `Union(ImageSet(...), ImageSet(...)).is_empty` answers None, which is how
    the singularities of `tan` escaped judgement in the first pass. An
    ImageSet over a non-empty base set is non-empty, and a Union is empty
    only if every part is: both are decidable without asking the solver to
    enumerate an infinite set.

    Returns True, False, or None. None still means unknown, and the caller
    must keep treating it as unknown.
    """
    direct = candidate.is_empty
    if direct is not None:
        return direct
    if isinstance(candidate, sympy.Union):
        parts = [_is_empty(part) for part in candidate.args]
        if any(part is False for part in parts):
            return False
        if all(part is True for part in parts):
            return True
        return None
    if isinstance(candidate, sympy.sets.fancysets.ImageSet):
        base = getattr(candidate, "base_set", None)
        if base is not None:
            return _is_empty(base)
    return None


def _inside_declared(violating, declared_set):
    """Which violating points actually lie in the declared domain.

    Returns (set, emptiness) where emptiness is True, False or None, and
    None means undetermined. `Intersection(...).is_empty` answers None for
    an infinite symbolic exclusion set — the singularities of `tan` are a
    Union of ImageSets, and SymPy will not reduce their intersection with
    the reals. Asking the subset question instead settles it, which is how
    an infinite exclusion set gets a verdict rather than a shrug.
    """
    try:
        if violating.is_subset(declared_set) is True:
            return violating, _is_empty(violating)
    except Exception:  # noqa: BLE001
        pass
    try:
        inside = sympy.Intersection(violating, declared_set)
    except Exception:  # noqa: BLE001
        return None, None
    return inside, _is_empty(inside)


def analyse_side(expr, declared_name):
    """Domain analysis of ONE side of a relation, against a declared domain."""
    declared_set = DOMAIN_SETS.get(declared_name)
    if declared_set is None:
        return {"status": NOT_ESTABLISHED, "excluded": [],
                "unknown": [f"declared domain {declared_name} is not a set this module can intersect"]}

    constraints, unknowns = collect_constraints(expr)
    excluded = []

    for kind, raw_argument, source in constraints:
        argument = _normalize(raw_argument)
        free = sorted(argument.free_symbols, key=str)
        if len(free) == 0:
            # A constant requirement: decide it directly, no solver needed.
            try:
                requirement = {
                    NONZERO: sympy.Ne(argument, 0),
                    NONNEGATIVE: sympy.Ge(argument, 0),
                    POSITIVE: sympy.Gt(argument, 0),
                    ABS_LE_ONE: sympy.Le(sympy.Abs(argument), 1),
                    ABS_LT_ONE: sympy.Lt(sympy.Abs(argument), 1),
                    GE_ONE: sympy.Ge(argument, 1),
                }[kind]
                settled = sympy.simplify(requirement)
            except Exception as exc:  # noqa: BLE001
                unknowns.append(f"{source}: {type(exc).__name__}")
                continue
            if settled is sympy.false:
                excluded.append({"source": source, "kind": kind,
                                 "argument": str(argument), "violating": "the constant itself"})
            elif settled is not sympy.true:
                unknowns.append(f"{source}: constant requirement did not reduce to a truth value")
            continue

        if len(free) > 1:
            unknowns.append(f"{source}: {len(free)} free symbols; this module solves one at a time")
            continue

        variable = free[0]
        violating, reason = _violating_set(kind, argument, variable, declared_name)
        if violating is None:
            unknowns.append(f"{source}: {reason}")
            continue

        inside, empty = _inside_declared(violating, declared_set)
        if inside is None:
            unknowns.append(f"{source}: intersection with the declared domain failed")
            continue
        # None is not EmptySet. An undetermined intersection is unknown, and
        # it must not be read as "nothing was excluded".
        if empty is True:
            continue
        if empty is False:
            excluded.append({"source": source, "kind": kind,
                             "argument": str(argument), "violating": str(inside)[:200]})
            continue
        unknowns.append(f"{source}: cannot determine whether {str(inside)[:120]} is empty")

    # A cross-check, never the decider: poles the walk above may have missed.
    normalized = _normalize(expr)
    free_in_expr = sorted(normalized.free_symbols, key=str)
    if len(free_in_expr) == 1 and declared_name != "COMPLEX":
        try:
            poles = sympy.singularities(normalized, free_in_expr[0], domain=S.Reals)
            inside, empty = _inside_declared(poles, declared_set)
            if empty is False and not excluded:
                excluded.append({"source": "singularities cross-check", "kind": NONZERO,
                                 "argument": str(normalized), "violating": str(inside)[:200]})
        except Exception:  # noqa: BLE001 - the cross-check never creates an unknown
            pass

    if excluded:
        return {"status": DEFECT, "excluded": excluded, "unknown": unknowns}
    if unknowns:
        return {"status": NOT_ESTABLISHED, "excluded": [], "unknown": unknowns}
    return {"status": ESTABLISHED, "excluded": [], "unknown": []}


def combine(lhs, rhs, declared_name):
    """D_valid = D_declared n D_lhs n D_rhs, as a verdict over the two sides."""
    if DEFECT in (lhs["status"], rhs["status"]):
        valid = DEFECT
    elif NOT_ESTABLISHED in (lhs["status"], rhs["status"]):
        valid = NOT_ESTABLISHED
    else:
        valid = ESTABLISHED
    return {"declared": declared_name, "lhs": lhs, "rhs": rhs, "valid": valid}


def analyse_pair(lhs_expr, rhs_expr, declared_name):
    """Two sides that were parsed separately, because parsing them together
    destroyed them. `sqrt(x)*sqrt(x) = x` collapses to a truth value inside
    `Eq`'s constructor even with evaluate=False; parsed on its own, the left
    side keeps both square roots and the non-negativity requirement with
    them."""
    return combine(analyse_side(lhs_expr, declared_name),
                   analyse_side(rhs_expr, declared_name), declared_name)


def analyse(expr, declared_name):
    """Full four-domain record for a relation or a bare expression.

    Keys: declared, lhs, rhs, valid. `valid` is the intersection's verdict:
    DEFECT if either side has a proven undefined point inside the declared
    domain, NOT_ESTABLISHED if either side is unsettled, ESTABLISHED only
    when both sides are clean.
    """
    if isinstance(expr, sympy.logic.boolalg.BooleanAtom):
        # `Eq(a, a)` is reduced to a truth value by SymPy's own constructor,
        # before this module ever sees it, and `evaluate=False` does not stop
        # it. The two sides no longer exist, so their domains cannot be
        # intersected: the structural identity survived and the domain did
        # not. That is domain loss by algebraic simplification, exactly the
        # failure U1 exists to catch, and the honest answer is "unknown".
        reason = ("the relation was reduced to a truth value during parsing; "
                  "the two sides are no longer available, so their domains cannot be intersected")
        unknown = {"status": NOT_ESTABLISHED, "excluded": [], "unknown": [reason]}
        return {"declared": declared_name, "lhs": unknown, "rhs": unknown,
                "valid": NOT_ESTABLISHED}

    if isinstance(expr, sympy.core.relational.Relational):
        lhs = analyse_side(expr.lhs, declared_name)
        rhs = analyse_side(expr.rhs, declared_name)
    else:
        lhs = analyse_side(expr, declared_name)
        rhs = {"status": ESTABLISHED, "excluded": [], "unknown": [],
               "note": "not a relation; there is no right-hand side"}

    return combine(lhs, rhs, declared_name)


def undefined_at_point(expr, point):
    """Is this expression undefined at this exact substitution?

    Structural, not numeric. `nan`, `zoo` and a `ComplexInfinity` from an
    exact substitution are the signals; no float is formed and nothing is
    compared against a tolerance.
    """
    try:
        substituted = expr.subs(point)
    except Exception:  # noqa: BLE001
        return None
    for node in sympy.preorder_traversal(substituted):
        if node in (sympy.nan, sympy.zoo):
            return True
    if substituted in (sympy.nan, sympy.zoo):
        return True
    return False
