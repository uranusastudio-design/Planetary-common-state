"""SymPy backend for PCS MVL proof-check.

Reads one JSON job on stdin, writes one JSON result on stdout.

It keeps the assumptions and the domain. They are applied to the symbols
themselves, so SymPy reasons with them rather than around them. A result
without them is a result about a different question.

It never says "proved". The strongest status is TRUE_ON_STATED_DOMAIN.
"""
import json
import sys

import sympy
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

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

    try:
        verdict = sympy.simplify(expr)
        # A relational simplifies to a Boolean only when it is decided on the
        # assumptions given. Anything else is genuinely undecided, and saying
        # so is the correct answer.
        if verdict is sympy.true:
            out = {"status": "TRUE_ON_STATED_DOMAIN",
                   "detail": "simplify reduced the relation to True under the stated assumptions"}
        elif verdict is sympy.false:
            out = {"status": "FALSE_WITH_WITNESS", "witness": find_witness(expr, symbols),
                   "detail": "simplify reduced the relation to False"}
        else:
            out = {"status": "UNDECIDED", "detail": f"simplify returned {str(verdict)[:200]}"}
    except Exception as exc:  # noqa: BLE001
        out = {"status": "UNDECIDED", "detail": f"{type(exc).__name__}: {exc}"[:300]}

    json.dump(out, sys.stdout)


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
