"""PCS-MVL U2 · Exact counterexample search and restricted symbolic solving.

This module does NOT contain a witness scanner. `find_witness` already exists
in `sympy_check.py` and is passed in; building a second one would be two
pieces of code answering the same question and drifting apart. What is new
here is the candidate set it scans, and what happens after it comes back
empty.

The chain, and what each link may conclude
------------------------------------------
1. EXACT SCAN. Substitute exact candidates - integers and small rationals,
   never floats - into the original claim. Finding a point where the claim
   fails REFUTES it. Finding none establishes NOTHING: the scan looked at a
   finite list, and a universal claim is not settled by a finite list. This
   is the asymmetry the whole module is built around.

2. RESTRICTED SOLVING. Only when the scan is silent, and only when the
   problem is inside the stated limits: one free variable, a relation, a
   declared domain this module can turn into a set. Outside those, the
   answer is UNDECIDED and the reason says which gate it failed.

3. READING THE SOLUTION SET. Three things must all hold before an empty
   negation solution set establishes the original claim:

       - the solver was applicable (gate above),
       - the original domain was ESTABLISHED by U1, not merely not-refuted,
       - the solution set is COMPLETE: no ConditionSet anywhere in it.

   A ConditionSet is solveset restating the question. It is not a solution
   and must never be counted as one.

4. VERIFICATION. A non-empty negation solution set is a lead, not a result.
   An exact point is extracted from it and substituted back into the
   ORIGINAL claim, and the claim must actually come out false there, and the
   point must lie in the declared domain, and the expression must be defined
   there. The solver proposes; exact substitution disposes. U1's domain
   contract is not bypassed by having gone through a solver.
"""
import sympy
from sympy import S

# Exact candidates. Integers first because most counterexamples to a badly
# stated algebraic claim are small integers, then rationals, because some
# claims are true at every integer and false in between: x**2 >= x holds for
# every integer and fails at 1/2. An integer-only scan reports "no
# counterexample found" on it, which is true and useless.
#
# No floats anywhere. A float near-miss is not a refutation.
INTEGER_CANDIDATES = tuple(range(-8, 9))
RATIONAL_CANDIDATES = (
    sympy.Rational(1, 2), sympy.Rational(-1, 2), sympy.Rational(1, 3),
    sympy.Rational(2, 3), sympy.Rational(-1, 3), sympy.Rational(3, 2),
    sympy.Rational(-3, 2), sympy.Rational(1, 4), sympy.Rational(5, 4),
    sympy.Rational(-5, 4), sympy.Rational(9, 10), sympy.Rational(11, 10),
)

DOMAIN_SETS = {
    "NATURAL": S.Naturals,
    "INTEGER": S.Integers,
    "REAL": S.Reals,
    "POSITIVE_REAL": sympy.Interval.open(0, sympy.oo),
    "COMPLEX": S.Complexes,
}

# Domains whose points are not all rational. Scanning rationals in NATURAL or
# INTEGER would only produce out-of-domain candidates.
RATIONAL_DOMAINS = ("REAL", "POSITIVE_REAL")


def candidates_for(domain_name, assumptions=None):
    """The exact points the scan will try: only points the claim is about.

    Repaired 2026-12-24. The integers -8..8 used to be offered for every
    domain, and nothing downstream asked whether the point belonged there, so
    a claim stated for x > 0 and true for every x > 0 was refuted at x = -8.
    """
    points = INTEGER_CANDIDATES
    if domain_name in RATIONAL_DOMAINS:
        points = points + RATIONAL_CANDIDATES
    return tuple(p for p in points if admits(sympy.sympify(p), domain_name, assumptions))


def admits(value, domain_name, assumptions=None):
    """Whether the claim is about this value: in the declared domain, and
    satisfying every further assumption. Anything short of a definite yes is
    a no, because a point that may not belong cannot refute."""
    return _in_domain(value, domain_name) and all(
        getattr(value, f"is_{name}", None) is wanted
        for name, wanted in (assumptions or {}).items())


def _in_domain(value, domain_name):
    """Membership in the declared domain, as a definite yes."""
    declared = DOMAIN_SETS.get(domain_name)
    if declared is None:
        return False
    try:
        return declared.contains(value) is sympy.true
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001
        return False


def _negate(expr):
    """The relation that holds exactly where the claim fails."""
    try:
        negated = sympy.Not(expr)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001
        return None
    if isinstance(negated, sympy.core.relational.Relational):
        return negated
    return None


def _is_complete(solution):
    """Whether solveset actually solved it.

    A ConditionSet anywhere in the answer means solveset handed the question
    back. `{x | x in Reals and f(x) = 0}` is the question, written as a set.
    """
    try:
        if solution.has(sympy.ConditionSet):
            return False
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception:  # noqa: BLE001
        return False
    return True


def _exact_point_in(solution, domain_name, seen=0, assumptions=None):
    """One exact element of a solution set, or None.

    Only shapes with an element that can be named exactly. An Interval gives
    a rational strictly inside it; nothing here produces a float.
    """
    if seen > 4 or solution is S.EmptySet:
        return None
    if isinstance(solution, sympy.FiniteSet):
        for element in solution.args:
            if element.is_number and admits(element, domain_name, assumptions):
                return element
        return None
    if isinstance(solution, sympy.Interval):
        low, high = solution.start, solution.end
        if low.is_finite and high.is_finite:
            point = sympy.Rational(low + high, 2) if (low + high).is_rational else (low + high) / 2
        elif high.is_finite:
            point = high - 1
        elif low.is_finite:
            point = low + 1
        else:
            point = sympy.Integer(0)
        point = sympy.nsimplify(point)
        if solution.contains(point) is sympy.true and admits(point, domain_name, assumptions):
            return point
        return None
    if isinstance(solution, (sympy.Union, sympy.Complement)):
        for part in solution.args:
            found = _exact_point_in(part, domain_name, seen + 1, assumptions)
            if found is not None:
                return found
        return None
    if isinstance(solution, sympy.sets.fancysets.ImageSet):
        try:
            point = sympy.nsimplify(solution.lamda(0))
            if point.is_number and admits(point, domain_name, assumptions):
                return point
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception:  # noqa: BLE001
            return None
    return None


def verify_counterexample(expr, symbol, value, domain_name, undefined_at_point):
    """Does this point actually refute the claim?

    Three separate questions, and all three must answer yes. A solver's
    suggestion that fails any of them is discarded, not reported.
    """
    if not _in_domain(value, domain_name):
        return False, "the point is not in the declared domain"
    point = {symbol: value}
    if undefined_at_point(expr, point) is True:
        # U1's contract survives the solver: an undefined point is a domain
        # defect, not a counterexample, and calling it one would turn a
        # malformed claim into a refuted one.
        return False, "the expression is undefined at this point"
    try:
        settled = sympy.simplify(expr.subs(point))
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        return False, f"substitution did not settle: {type(exc).__name__}"
    if settled is sympy.false:
        return True, None
    return False, f"the claim does not fail there; substitution gave {str(settled)[:80]}"


def applicability(expr, symbols, domain_name):
    """Whether restricted solving may be attempted at all.

    Returns (variable, None) or (None, reason). The limits are stated rather
    than discovered: a solver turned loose on anything will sometimes run
    forever and sometimes answer a different question.
    """
    if not isinstance(expr, sympy.core.relational.Relational):
        return None, "the claim is not a relation, so there is no negation to solve"
    if len(symbols) != 1:
        return None, f"restricted solving takes one free variable; this claim has {len(symbols)}"
    if domain_name not in DOMAIN_SETS:
        return None, f"declared domain {domain_name} is not a set this module can solve over"
    if domain_name == "COMPLEX":
        return None, "order relations and counterexample extraction are not defined on the complex plane"
    return next(iter(symbols.values())), None


def search(expr, symbols, domain_name, domain_established, budget,
           find_witness, undefined_at_point, assumptions=None):
    """The full chain. Returns a result dict, or None to leave the verdict alone.

    `find_witness` and `undefined_at_point` are passed in rather than
    imported: they are the existing scanner and the existing U1 domain probe,
    and this module reuses them instead of growing its own.
    """
    budget.enter_stage("exact candidate scan")
    witness = find_witness(expr, symbols, candidates_for(domain_name))
    if witness is not None:
        return {
            "status": "FALSE_WITH_WITNESS",
            "witness": {name: str(value) for name, value in witness.items()},
            "basis": "EXACT_CANDIDATE_SCAN",
            "detail": "an exact candidate makes the claim false, which refutes the universal claim",
        }

    variable, refusal = applicability(expr, symbols, domain_name)
    if variable is None:
        return {
            "status": "UNDECIDED",
            "basis": "SOLVER_NOT_APPLICABLE",
            "searchedCandidates": len(candidates_for(domain_name, assumptions)),
            "detail": f"the candidate scan found nothing and restricted solving was not attempted: {refusal}",
            "establishes": "nothing. A finite scan that finds no counterexample does not establish the claim.",
        }

    budget.enter_stage("restricted symbolic solving")
    negation = _negate(expr)
    if negation is None:
        return {
            "status": "UNDECIDED",
            "basis": "NEGATION_NOT_FORMED",
            "detail": "the claim could not be negated into a solvable relation",
            "establishes": "nothing.",
        }

    try:
        solution = sympy.solveset(negation, variable, DOMAIN_SETS[domain_name])
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        return {
            "status": "UNDECIDED",
            "basis": "SOLVER_FAILED",
            "detail": f"solveset on the negation failed: {type(exc).__name__}: {exc}"[:220],
            "establishes": "nothing.",
        }

    complete = _is_complete(solution)
    solution_text = str(solution)[:200]

    if solution is S.EmptySet or solution == S.EmptySet:
        # The one path on which a search establishes a universal claim, and
        # it needs all three conditions. Any missing one leaves it undecided.
        if complete and domain_established:
            return {
                "status": "TRUE_ON_STATED_DOMAIN",
                "basis": "EMPTY_NEGATION_SOLUTION_SET",
                "solutionSet": solution_text,
                "detail": "the negation has no solution in the declared domain, the solution set is "
                          "complete, and U1 established the domain; together these establish the claim "
                          "on the stated domain",
            }
        missing = []
        if not complete:
            missing.append("the solution set contains a ConditionSet, so solveset restated the question rather than answering it")
        if not domain_established:
            missing.append("U1 did not establish the valid common domain")
        return {
            "status": "UNDECIDED",
            "basis": "EMPTY_SOLUTION_SET_NOT_SUFFICIENT",
            "solutionSet": solution_text,
            "detail": "the negation returned an empty solution set, which is not enough on its own: "
                      + "; ".join(missing),
            "establishes": "nothing.",
        }

    if not complete:
        return {
            "status": "UNDECIDED",
            "basis": "INCOMPLETE_SOLUTION_SET",
            "solutionSet": solution_text,
            "detail": "solveset returned a ConditionSet, which is the question restated, not a solution",
            "establishes": "nothing.",
        }

    budget.enter_stage("counterexample verification")
    point = _exact_point_in(solution, domain_name, assumptions=assumptions)
    if point is None:
        return {
            "status": "UNDECIDED",
            "basis": "NO_EXACT_POINT_EXTRACTED",
            "solutionSet": solution_text,
            "detail": "the negation has solutions but no exact point could be named from the set, so "
                      "nothing was verified; an unverified solver answer is not a counterexample",
            "establishes": "nothing.",
        }

    refutes, why_not = verify_counterexample(expr, variable, point, domain_name, undefined_at_point)
    if refutes:
        return {
            "status": "FALSE_WITH_WITNESS",
            "witness": {str(variable): str(point)},
            "basis": "SOLVED_AND_VERIFIED",
            "solutionSet": solution_text,
            "detail": "an exact point taken from the negation's solution set was substituted back into "
                      "the original claim and the claim is false there",
        }
    return {
        "status": "UNDECIDED",
        "basis": "CANDIDATE_FAILED_VERIFICATION",
        "solutionSet": solution_text,
        "detail": f"a point from the solution set did not survive verification: {why_not}",
        "establishes": "nothing.",
    }
