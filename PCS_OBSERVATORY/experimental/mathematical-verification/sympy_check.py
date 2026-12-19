"""SymPy backend for PCS MVL proof-check.

Reads one JSON job on stdin, writes one JSON result on stdout.

It keeps the assumptions and the domain. They are applied to the symbols
themselves, so SymPy reasons with them rather than around them. A result
without them is a result about a different question.

It never says "proved". The strongest status is TRUE_ON_STATED_DOMAIN.

U1 (2026-12-20): TRUE_ON_STATED_DOMAIN is no longer reachable on the word of
`simplify` alone. `simplify` answers about the expression it has rewritten,
and rewriting discards the domain: `(x**2 - 1)/(x - 1)` cancels to `x + 1`,
and the fact that the left side is undefined at x = 1 goes with it. Every
non-witness check now runs `domain_analysis` on the ORIGINAL parsed tree
first, and the verdict is gated on what it finds. See `domain_analysis.py`.
"""
import importlib.util
import json
import pathlib
import sys

import sympy
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application


def _load_sibling(name):
    """Import a module that sits beside this file, by absolute path.

    The runner starts Python with -I, which keeps the script's own directory
    off sys.path so that a `sympy.py` planted next to a downloaded paper
    cannot be imported. A plain `import domain_analysis` therefore fails, and
    putting the directory back on sys.path would reopen exactly that hole.
    Loading the one file we mean, by the path we computed from __file__,
    keeps the isolation and still gets the module.
    """
    path = pathlib.Path(__file__).resolve().parent / f"{name}.py"
    spec = importlib.util.spec_from_file_location(f"pcs_mvl_{name}", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


domain_analysis = _load_sibling("domain_analysis")

DOMAIN_ASSUMPTIONS = {
    "NATURAL": {"integer": True, "positive": True},
    "INTEGER": {"integer": True},
    "REAL": {"real": True},
    "POSITIVE_REAL": {"real": True, "positive": True},
    "COMPLEX": {"complex": True},
}

TRANSFORMS = standard_transformations + (implicit_multiplication_application,)


def main() -> None:
    job = json.load(sys.stdin)
    domain = job.get("domain", "UNSPECIFIED")
    if job.get("mode") == "WITNESS":
        check_witness(job)
        return
    if domain not in DOMAIN_ASSUMPTIONS:
        json.dump({"status": "CONTRACT_REFUSED",
                   "detail": f"domain {domain} gives nothing to check over"}, sys.stdout)
        return

    assumptions = dict(DOMAIN_ASSUMPTIONS[domain])
    assumptions.update(job.get("assumptions") or {})
    symbols = {name: sympy.Symbol(name, **assumptions) for name in job["freeVariables"]}

    try:
        expr = parse_expr(job["expression"], local_dict=symbols, transformations=TRANSFORMS)
    except Exception as exc:  # noqa: BLE001 - any parse failure is the same answer
        json.dump({"status": "NOT_PARSED", "detail": f"{type(exc).__name__}: {exc}"[:300]}, sys.stdout)
        return

    domain_record = analyse_domain(job, domain)

    try:
        verdict = sympy.simplify(expr)
        # A relational simplifies to a Boolean only when it is decided on the
        # assumptions given. Anything else is genuinely undecided, and saying
        # so is the correct answer.
        if verdict is sympy.false:
            # Refutation is the stronger result and is not displaced by a
            # domain finding: a claim shown false is settled.
            out = {"status": "FALSE_WITH_WITNESS", "witness": find_witness(expr, symbols),
                   "detail": "simplify reduced the relation to False"}
        elif domain_record.get("valid") == domain_analysis.DEFECT:
            # A PROVEN undefined point inside the declared domain is a finding
            # about the claim as stated, and it does not depend on simplify
            # having finished. Reporting UNDECIDED here would hide a definite
            # defect behind "the backend did not decide".
            out = undefined_verdict(domain_record, verdict)
        elif verdict is sympy.true:
            out = true_verdict(domain_record)
        else:
            out = {"status": "UNDECIDED", "detail": f"simplify returned {str(verdict)[:200]}"}
    except Exception as exc:  # noqa: BLE001
        out = {"status": "UNDECIDED", "detail": f"{type(exc).__name__}: {exc}"[:300]}

    out["domain"] = domain_record
    json.dump(out, sys.stdout)


def analyse_domain(job, domain):
    """The four-domain record for this job, computed on the original tree.

    The structural parse deliberately uses symbols WITHOUT assumptions. The
    declared domain enters the analysis as a set to intersect with, not as a
    property of the symbol, because an assumption makes SymPy rewrite the
    expression as it is built: with `x` positive, `sqrt(x**2)` arrives
    already reduced to `x` and the even-root requirement is gone before
    anything can record it. `evaluate=False` keeps the rest of the tree
    intact for the same reason.
    """
    plain = {name: sympy.Symbol(name) for name in job["freeVariables"]}
    try:
        raw = parse_expr(job["expression"], local_dict=plain,
                         transformations=TRANSFORMS, evaluate=False)
    except Exception as exc:  # noqa: BLE001
        return {"declared": domain, "valid": domain_analysis.NOT_ESTABLISHED,
                "lhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [],
                        "unknown": [f"structural parse failed: {type(exc).__name__}"]},
                "rhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [], "unknown": []}}
    try:
        return domain_analysis.analyse(raw, domain)
    except Exception as exc:  # noqa: BLE001
        return {"declared": domain, "valid": domain_analysis.NOT_ESTABLISHED,
                "lhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [],
                        "unknown": [f"domain analysis failed: {type(exc).__name__}: {exc}"[:200]]},
                "rhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [], "unknown": []}}


def undefined_verdict(record, verdict):
    """A proven undefined point inside the declared domain.

    What `simplify` managed is recorded but does not change the status. When
    it returned True the two facts together are the sharpest version of the
    bug U1 removes: the rewrite reached True by cancelling away the very
    point that makes the claim fail.
    """
    if verdict is sympy.true:
        detail = ("simplify reduced the relation to True, but the original expression is "
                  "undefined at points of the declared domain; the simplification discarded "
                  "the exclusion rather than the exclusion being absent")
    else:
        detail = ("the original expression is undefined at points of the declared domain, so "
                  "the claim is not true on the domain it was stated over; simplify returned "
                  f"{str(verdict)[:120]}")
    return {"status": "UNDEFINED_IN_STATED_DOMAIN", "detail": detail}


def true_verdict(record):
    """What a `simplify` result of True is allowed to be called.

    Two answers are possible here, and keeping them apart is the whole of U1:

      ESTABLISHED      every requirement was checked and none is violated in
                       the declared domain. TRUE_ON_STATED_DOMAIN is earned.
      NOT_ESTABLISHED  the analysis did not settle it. Not a defect. Also
                       not a licence to claim truth.

    The third case, a PROVEN defect, never reaches this function: it is
    decided before `simplify`'s result is consulted, because it holds
    whether or not simplify finished.
    """
    valid = record.get("valid")
    if valid == domain_analysis.ESTABLISHED:
        return {"status": "TRUE_ON_STATED_DOMAIN",
                "detail": "simplify reduced the relation to True, and every operational "
                          "requirement of the original expression holds throughout the declared domain"}
    return {"status": "DOMAIN_NOT_ESTABLISHED",
            "detail": "simplify reduced the relation to True, but the valid common domain "
                      "could not be established; an unknown domain is not an empty exclusion set"}


def check_witness(job) -> None:
    """Refute a universal claim at one exact point.

    A symbolic backend returning UNDECIDED means it did not finish, not that
    the claim is undecidable. sqrt(x**2) = x is UNDECIDED on the reals and
    plainly false at x = -1. Substituting a witness is a different and much
    cheaper question than deciding the claim, and it is the one that settles
    this case.

    The witness is evaluated exactly: sympify of the given value, no floats,
    no tolerance. A numeric near-miss is not a refutation.
    """
    domain = job.get("domain", "UNSPECIFIED")
    if domain not in DOMAIN_ASSUMPTIONS:
        json.dump({"status": "CONTRACT_REFUSED",
                   "detail": f"domain {domain} gives nothing to check over"}, sys.stdout)
        return
    assumptions = dict(DOMAIN_ASSUMPTIONS[domain])
    assumptions.update(job.get("assumptions") or {})
    symbols = {name: sympy.Symbol(name, **assumptions) for name in job["freeVariables"]}
    try:
        expr = parse_expr(job["expression"], local_dict=symbols, transformations=TRANSFORMS)
        point = {symbols[name]: sympy.sympify(value) for name, value in job["witness"].items()}
    except Exception as exc:  # noqa: BLE001
        json.dump({"status": "NOT_PARSED", "detail": f"{type(exc).__name__}: {exc}"[:300]}, sys.stdout)
        return

    # The witness must lie in the domain it is offered for, or it refutes
    # nothing about that domain.
    for symbol, value in point.items():
        if domain in ("NATURAL", "POSITIVE_REAL") and not sympy.ask(sympy.Q.positive(value)):
            json.dump({"status": "WITNESS_OUTSIDE_DOMAIN",
                       "detail": f"{value} is not in {domain}"}, sys.stdout)
            return
        if domain in ("NATURAL", "INTEGER") and not sympy.ask(sympy.Q.integer(value)):
            json.dump({"status": "WITNESS_OUTSIDE_DOMAIN",
                       "detail": f"{value} is not an integer"}, sys.stdout)
            return

    witness_text = {str(k): str(v) for k, v in point.items()}

    # The witness is inside the declared domain, so if the expression is
    # undefined there, that is a defect of the claim and not a failed check.
    # This is asked structurally — nan and zoo in the substituted tree — and
    # never by forming a float and comparing it, because `nan != nan` would
    # report an ordinary inequality where there is no value at all.
    undefined_sides = {}
    for label, side in (("lhs", getattr(expr, "lhs", None)), ("rhs", getattr(expr, "rhs", None))):
        if side is None:
            continue
        if domain_analysis.undefined_at_point(side, point) is True:
            undefined_sides[label] = str(side)
    if undefined_sides:
        json.dump({"status": "UNDEFINED_IN_STATED_DOMAIN", "witness": witness_text,
                   "undefinedSides": undefined_sides,
                   "detail": "the expression is undefined at this point of the declared domain; "
                             "an undefined side is not a value that can satisfy or fail the relation"},
                  sys.stdout)
        return

    try:
        value = sympy.simplify(expr.subs(point))
    except Exception as exc:  # noqa: BLE001
        json.dump({"status": "UNDECIDED", "detail": f"{type(exc).__name__}: {exc}"[:300]}, sys.stdout)
        return

    if value is sympy.false:
        sides = None
        if isinstance(expr, sympy.Eq):
            sides = {"lhs": str(sympy.simplify(expr.lhs.subs(point))),
                     "rhs": str(sympy.simplify(expr.rhs.subs(point)))}
        json.dump({"status": "FALSE_AT_WITNESS", "witness": witness_text,
                   "sides": sides,
                   "detail": "the claim fails at this exact point, so the universal statement is false"},
                  sys.stdout)
    elif value is sympy.true:
        json.dump({"status": "HOLDS_AT_WITNESS", "witness": witness_text,
                   "detail": "the claim holds here; one point that satisfies it establishes nothing about the universal statement"},
                  sys.stdout)
    else:
        json.dump({"status": "UNDECIDED", "witness": witness_text,
                   "detail": f"substitution did not reduce to a truth value: {str(value)[:160]}"}, sys.stdout)


def find_witness(expr, symbols):
    """A concrete counterexample, or None. A claim refuted without a witness
    is still worth less to a reader than one they can check by hand."""
    if not symbols:
        return None
    names = list(symbols)
    for trial in range(-8, 9):
        point = {symbols[n]: trial for n in names}
        try:
            if expr.subs(point) is sympy.false:
                return {n: trial for n in names}
        except Exception:  # noqa: BLE001
            continue
    return None


if __name__ == "__main__":
    main()
