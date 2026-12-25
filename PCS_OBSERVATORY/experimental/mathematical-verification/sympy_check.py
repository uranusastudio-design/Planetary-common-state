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
import contextlib
import importlib.util
import io
import json
import pathlib
import re
import sys

import sympy
from sympy.core.assumptions import _assume_defined as KNOWN_ASSUMPTIONS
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
execution_budget = _load_sibling("execution_budget")
counterexample_search = _load_sibling("counterexample_search")
semantic_fidelity = _load_sibling("semantic_fidelity")

DOMAIN_ASSUMPTIONS = {
    "NATURAL": {"integer": True, "positive": True},
    "INTEGER": {"integer": True},
    "REAL": {"real": True},
    "POSITIVE_REAL": {"real": True, "positive": True},
    "COMPLEX": {"complex": True},
}

TRANSFORMS = standard_transformations + (implicit_multiplication_application,)


def main() -> None:
    """Run one job. A refused allocation ends it as exhaustion, wherever it happens.

    The output is held until the job is over, so a run that fails while it
    writes cannot leave half an answer in front of the exhaustion report.
    """
    held = io.StringIO()
    armed = []
    try:
        with contextlib.redirect_stdout(held):
            run_job(armed)
    except MemoryError:
        budget = armed[0] if armed else execution_budget.Budget()
        budget.release_memory_limit()
        held = io.StringIO()
        json.dump(execution_budget.exhausted_result(
            execution_budget.memory_refused(budget, "a step outside the budgeted analysis"),
            budget), held)
    finally:
        sys.stdout.write(held.getvalue())


def run_job(armed) -> None:
    """The job itself. `armed` receives the budget, for a failure after it."""
    job = json.load(sys.stdin)
    domain = job.get("domain", "UNSPECIFIED")
    if job.get("mode") == "WITNESS":
        check_witness(job)
        return
    if domain not in DOMAIN_ASSUMPTIONS:
        json.dump({"status": "CONTRACT_REFUSED",
                   "detail": f"domain {domain} gives nothing to check over"}, sys.stdout)
        return

    extra, refused = declared_assumptions(job)
    if refused:
        json.dump({"status": "CONTRACT_REFUSED", "detail": refused}, sys.stdout)
        return
    assumptions = dict(DOMAIN_ASSUMPTIONS[domain])
    assumptions.update(job.get("assumptions") or {})
    symbols = {name: sympy.Symbol(name, **assumptions) for name in job["freeVariables"]}
    candidates = counterexample_search.candidates_for(domain, extra)
    declared_functions = job.get("declaredFunctions") or {}

    # U3. Read the text BEFORE it becomes a mathematical object. Without this
    # the parser silently decides that an undeclared f(x) is the product f*x,
    # and `Eq`'s constructor then collapses `Eq(f(x), f*x)` to the Boolean
    # True at parse time - so the whole chain below would be reasoning about
    # a statement the author never made.
    try:
        semantic = semantic_fidelity.analyse(
            job["expression"], job["freeVariables"], declared_functions)
    except semantic_fidelity.SemanticRefusal as exc:
        json.dump({"status": "SEMANTICS_NOT_ESTABLISHED",
                   "reason": semantic_fidelity.UNREADABLE,
                   "detail": str(exc)[:200],
                   "semantics": {"sourceText": str(job["expression"])[:400],
                                 "semantics": semantic_fidelity.NOT_ESTABLISHED}}, sys.stdout)
        return

    if semantic["semantics"] == semantic_fidelity.NOT_ESTABLISHED:
        # No parse, no simplify, no domain claim. Every one of those would be
        # a statement about an object this code cannot show is the author's,
        # and a domain analysis of the wrong expression is not a safer answer
        # than none - it is a more convincing wrong one.
        json.dump({"status": "SEMANTICS_NOT_ESTABLISHED",
                   "reason": semantic["problems"][0]["kind"],
                   "detail": semantic["problems"][0]["detail"][:300],
                   "semantics": semantic_fidelity.record(job["expression"], semantic)},
                  sys.stdout)
        return

    bindings = semantic_fidelity.local_dict(semantic, symbols, declared_functions)

    def parse_side(source):
        return parse_expr(source, local_dict=bindings, transformations=TRANSFORMS)

    # P0-A. The structural parser, reused from the domain analysis rather than
    # written again: assumption-free symbols (an assumption makes SymPy
    # rewrite as it builds) and evaluate=False, so `x/x` stays a quotient and
    # keeps its denominator's condition.
    structural_bindings = dict(bindings)
    for name in job["freeVariables"]:
        structural_bindings[name] = sympy.Symbol(name)

    def parse_side_raw(source):
        return parse_expr(source, local_dict=structural_bindings,
                          transformations=TRANSFORMS, evaluate=False)

    parse_error = None
    expr = None
    try:
        expr = parse_expr(job["expression"], local_dict=bindings, transformations=TRANSFORMS)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001 - any parse failure is the same answer
        parse_error = f"{type(exc).__name__}: {exc}"[:300]

    # P0-A / P0-B. Parsing is not understanding. A relation that came back as
    # a Boolean, or that raised, was decided inside SymPy's constructor before
    # any stage here saw it, and an operation SymPy can build is not an
    # operation whose existence it established. Either way no verdict - true
    # OR false - may rest on it.
    claim = semantic_fidelity.statement(job["expression"], parse_side, expr, parse_error,
                                        parse_side_raw)
    integrity = semantic_fidelity.relation_integrity(
        job["expression"], expr, parse_side, parse_error)
    if integrity is not None:
        written = semantic_fidelity.record(job["expression"], semantic, expr)
        written["problems"] = list(written["problems"]) + [integrity]
        written["semantics"] = semantic_fidelity.NOT_ESTABLISHED
        written["establishes"] = (
            "nothing about the claim. The statement parses, but what it parsed to is "
            "not a statement this engine established, so neither an affirmation nor a "
            "refutation of it would be about the author's claim."
        )
        json.dump({"status": "SEMANTICS_NOT_ESTABLISHED", "reason": integrity["kind"],
                   "detail": integrity["detail"][:400], "semantics": written,
                   "parameters": semantic_fidelity.parameter_conditions(semantic)}, sys.stdout)
        return

    if parse_error is not None:
        json.dump({"status": "NOT_PARSED", "detail": parse_error,
                   "semantics": semantic_fidelity.record(job["expression"], semantic),
                   "parameters": semantic_fidelity.parameter_conditions(semantic)},
                  sys.stdout)
        return

    limits = job.get("budget") or {}
    budget = execution_budget.Budget(
        wall_clock_seconds=limits.get("wallClockSeconds"),
        memory_bytes=limits.get("memoryBytes"),
    )
    armed.append(budget)

    with budget:
        try:
            budget.enter_stage("domain analysis")
            domain_record = within_assumptions(
                analyse_domain(job, domain, declared_functions), extra)

            budget.enter_stage("simplify")
            verdict = sympy.simplify(expr)
            # A relational simplifies to a Boolean only when it is decided on
            # the assumptions given. Anything else is genuinely undecided
            # until the U2 chain has had its turn.
            if verdict is sympy.false:
                # Refutation is the stronger result and is not displaced by a
                # domain finding: a claim shown false is settled.
                out = {"status": "FALSE_WITH_WITNESS",
                       "witness": find_witness(expr, symbols, candidates),
                       "basis": "SIMPLIFY_REDUCED_TO_FALSE",
                       "detail": "simplify reduced the relation to False"}
                out = legitimate_refutation(out, claim, candidates)
            elif domain_record.get("valid") == domain_analysis.DEFECT:
                # A PROVEN undefined point inside the declared domain is a
                # finding about the claim as stated, and it does not depend
                # on simplify having finished. Reporting UNDECIDED here would
                # hide a definite defect behind "the backend did not decide".
                out = undefined_verdict(domain_record, verdict)
            elif verdict is sympy.true:
                out = true_verdict(domain_record)
            else:
                # U2: simplify not deciding is where the work starts, not
                # where it stops. The chain may refute the claim with an
                # exact point, or establish it from an empty negation
                # solution set, or come back undecided with its reason.
                out = counterexample_search.search(
                    expr, symbols, domain,
                    domain_record.get("valid") == domain_analysis.ESTABLISHED,
                    budget, find_witness, domain_analysis.undefined_at_point,
                    extra,
                )
                out.setdefault("simplifyReturned", str(verdict)[:200])
                out = legitimate_refutation(out, claim, candidates)
        except (execution_budget.BudgetExhausted, MemoryError) as ended:
            budget.release_memory_limit()  # or the report itself could not be written
            exhausted = (ended if isinstance(ended, execution_budget.BudgetExhausted)
                         else execution_budget.memory_refused(budget, budget.stage))
            execution_budget.emit_and_exit(
                execution_budget.exhausted_result(exhausted, budget,
                                                  {"domain": locals().get("domain_record")}))
        except Exception as exc:  # noqa: BLE001
            out = {"status": "UNDECIDED", "detail": f"{type(exc).__name__}: {exc}"[:300]}
            domain_record = locals().get("domain_record")

    out = without_borrowed_digits(out, claim)
    out["domain"] = domain_record
    out["budget"] = budget.report()
    out["semantics"] = semantic_fidelity.record(job["expression"], semantic, expr)
    out["parameters"] = semantic_fidelity.parameter_conditions(semantic)
    json.dump(out, sys.stdout)


def without_borrowed_digits(out, claim):
    """No verdict on a closed statement may rest on the sign of a rounding error.

    With free symbols the point is checked by `relation_at`, which refuses
    this case itself. A closed statement has no point, so it is checked here,
    for true and for false alike: `Eq(jn(0, 7), sin(7)/7)` was called false,
    and `Gt(jn(0, 7), sin(7)/7)` is decided by the same digits.
    """
    if out.get("status") not in ("FALSE_ON_STATED_DOMAIN", "FALSE_WITH_WITNESS",
                                 "TRUE_ON_STATED_DOMAIN"):
        return out
    if claim.side_symbols or claim.lhs is None or claim.rhs is None:
        return out
    if not semantic_fidelity.sides_agree_in_digits(claim.lhs, claim.rhs):
        return out
    return {"status": "UNDECIDED", "basis": semantic_fidelity.SIDES_AGREE_IN_DIGITS,
            "withdrawn": out["status"],
            "detail": ("the two sides agree to 40 digits and were not shown to be equal, so the "
                       "answer offered rested on the sign of a rounding error and is withdrawn"),
            "establishes": "nothing about the claim: neither that the sides are equal nor that they differ."}


def declared_assumptions(job):
    """(assumptions beyond the domain, why they cannot be used).

    SymPy accepts any keyword as an assumption and ignores the ones it does
    not know, so `{"x": "positive"}` used to change nothing and was still
    reported back as an assumption used. What cannot be applied is refused.
    """
    given = job.get("assumptions") or {}
    if not isinstance(given, dict):
        return {}, ("assumptions must map a SymPy assumption name to true or false; "
                    f"got a {type(given).__name__}, which this engine cannot apply")
    unusable = sorted(str(name) for name, value in given.items()
                      if name not in KNOWN_ASSUMPTIONS or not isinstance(value, bool))
    if unusable:
        return {}, (f"assumption(s) this engine cannot apply: {', '.join(unusable)[:160]}. "
                    "An assumption that is dropped changes the question, so nothing was run")
    return dict(given), None


def within_assumptions(record, extra):
    """A domain defect found on the whole domain, under narrower assumptions.

    The analysis runs on the declared domain and does not see `nonzero`. Its
    ESTABLISHED carries over to any part of that domain; its DEFECT does not,
    because the undefined point may be one the assumption removed.
    """
    if extra and record.get("valid") == domain_analysis.DEFECT:
        return {**record, "valid": domain_analysis.NOT_ESTABLISHED,
                "assumptionNote": "undefined points were found on the declared domain; whether "
                                  "any of them satisfies the declared assumptions was not decided"}
    return record


def witness_value(trial):
    """A candidate as the record carries it: an integer, or exact text."""
    return trial if isinstance(trial, int) else str(trial)


def witness_on_sides(claim, candidates):
    """A witness established against the claim AS WRITTEN, or None.

    Every relation head, not equality alone. The first close-out restricted
    this to Eq, on the reasoning that only equality is settled by the sides
    differing - which is true, and was the wrong conclusion: the fix is to
    ask each head its OWN question, not to give the other five no answer at
    all. GPT's T03, `x**2 < 0`, is false at every real x and had no point to
    show for it purely because of that restriction.

    The point must bear on the claim: a name the sides do not contain free
    cannot be assigned, which is what kept `Eq(1, 2)` from acquiring x = -8.
    An undefined point is skipped rather than counted - it refutes nothing.
    """
    symbols = sorted(claim.side_symbols, key=str)
    if not symbols or claim.head is None:
        return None
    for trial in candidates:
        point = {symbol: sympy.sympify(trial) for symbol in symbols}
        outcome = claim.relation_at(point, domain_analysis.undefined_at_point)
        if outcome["verdict"] != semantic_fidelity.FAILS:
            continue
        witness = {str(symbol): witness_value(trial) for symbol in symbols}
        legitimacy = semantic_fidelity.witness_legitimacy(
            claim, witness, domain_analysis.undefined_at_point)
        if not legitimacy["legitimate"]:
            continue
        return {"witness": witness, "sides": outcome.get("sides"),
                "relationHead": claim.head,
                "basis": "EXACT_RELATION_FAILS_AT_POINT",
                "evidence": outcome, "witnessLegitimacy": legitimacy}
    return None


def point_of(claim, witness):
    """The witness as a substitution over the claim's own side symbols."""
    if not witness:
        return {}
    return {symbol: sympy.sympify(witness[str(symbol)])
            for symbol in claim.side_symbols if str(symbol) in witness}


def legitimate_refutation(out, claim, candidates):
    """A refutation keeps its witness only if the point is a point.

    Measured on candidate 11e08349, BOTH of these were reported
    FALSE_WITH_WITNESS with the witness {"x": -8}:

        Eq(Integral(1/x, (x, -1, 1)), 0)   x is the integration variable
        Eq(1, 2)                           no free variable exists at all

    In each the parse was already a Boolean, so substituting anything left it
    a Boolean, and the search read that as "the point refutes it". Eq(1, 2)
    IS false, and that refutation is kept - what it never had is a witness.
    `Eq(x, x + 1)`, by contrast, keeps x = -8: x is free there and both sides
    are defined at it.

    `recover` is the second chance: a Boolean parse can be sound, and
    `Eq(x**2 + 1, 0)` deserves to keep x = -8 even though nothing survived
    the parse to substitute into. Tightening this check must not cost U2 a
    refutation it earned - the first attempt did exactly that, and C07 caught
    it in the same run that fixed S15.
    """
    if out.get("status") != "FALSE_WITH_WITNESS":
        return out
    legitimacy = semantic_fidelity.witness_legitimacy(
        claim, out.get("witness"), domain_analysis.undefined_at_point)
    if legitimacy["legitimate"]:
        # Legitimate is not the same as verified. `find_witness` substitutes
        # into the PARSED expression, so against a collapsed Boolean it
        # "finds" the first candidate it tries and reports it unchecked - a
        # plausible-looking point (free symbol, defined there) that was never
        # held against the relation. Lt(x**2, 0) at x = -8 happened to be
        # right; being right by accident is not evidence. The point is
        # verified here against the claim as written, and the exact values of
        # both sides are reported with it.
        verified = claim.relation_at(point_of(claim, out["witness"]),
                                     domain_analysis.undefined_at_point)
        if verified["verdict"] == semantic_fidelity.FAILS:
            out["witnessLegitimacy"] = legitimacy
            out["sides"] = verified.get("sides")
            out["evidence"] = verified
            out["relationHead"] = claim.head
            out["basis"] = "EXACT_RELATION_FAILS_AT_POINT"
            return out
        legitimacy = {"legitimate": False, "reason": "POINT_DOES_NOT_FAIL_THE_RELATION",
                      "detail": (f"the point offered does not make the {claim.head} relation "
                                 f"fail as written ({verified['verdict']}), so it is not a "
                                 f"counterexample however well-formed it is"),
                      "unverified": verified}

    # The point offered does not bear on the claim. Before dropping the
    # refutation's witness, try to establish one properly against the sides:
    # a Boolean collapse can be SOUND - `Eq(x**2 + 1, 0)` collapses because
    # SymPy deduced x**2 + 1 > 0 over the reals, and 65 is still not 0 - so a
    # point may well exist even though the parse left nothing to substitute
    # into. Refusing to look would cost U2 a refutation it earned.
    recovered = witness_on_sides(claim, candidates)
    if recovered is not None:
        out.update(recovered)
        return out

    out["witnessLegitimacy"] = legitimacy
    # FALSE_ON_STATED_DOMAIN is narrower than "false": it asserts the claim
    # fails at EVERY point of a non-empty declared domain, or is a closed
    # statement decided exactly. `not for all x, P(x)` and `for all x, not
    # P(x)` are different facts and must not share a status, so a refutation
    # whose witness was merely unfound does NOT come here - it stays
    # UNDECIDED, because finding no counterexample is not finding that none
    # satisfies the claim.
    # P0-B. A finite sample may NOT be promoted into a universal.
    #
    #   sampling establishes    for all x in S, not P(x),  S a subset of D
    #   this status asserts     for all x in D, not P(x)
    #
    # Those are different statements whenever S is not D, and S is a handful
    # of integers. On candidate 751a1da9 the sampling branch was not observed
    # to fire - eight probed claims all returned a verified witness first -
    # but "not observed" is not "cannot", and the contract is what a later
    # reader relies on. So the sample is no longer consulted here at all: with
    # free variables and no legitimate witness, the verdict is UNDECIDED.
    #
    # A universal failure may still be reported - the domain-analysis and
    # negation-solution-set paths establish one symbolically, which is how
    # TRUE_ON_STATED_DOMAIN is reached in the mirror case - but not from here,
    # and no global proof engine is added at this stage.
    if claim.side_symbols:
        out["status"] = "UNDECIDED"
        # A point that was refused is not a witness. It is kept under a name
        # that says so, because a reader takes `witness` to be one.
        if out.get("witness") is not None:
            out["refusedPoint"] = out["witness"]
            out["witness"] = None
        out["detail"] = (
            f"the parsed form reduced to False, but no legitimate counterexample was "
            f"established, and a finite sample of the domain cannot establish that the "
            f"claim fails at every point of it. {legitimacy['detail']}"
        )[:400]
        out["establishes"] = (
            "nothing about the claim: neither a point where it fails nor that it fails "
            "everywhere. Not finding a counterexample is not finding that none exists."
        )
        out["samplingIsNotAProof"] = True
        return out
    # G-U5-08, fixed 2026-12-22. Reaching here with no relation head means the
    # text stated no relation at its outermost level - a logical connective,
    # typically - and `side_symbols` was empty because there were no sides to
    # look in, not because the statement is closed. Deciding it here produced
    # the measured defect: `Implies(x > 1, x > 2)` came back
    # FALSE_ON_STATED_DOMAIN, scope CLOSED_STATEMENT_DECIDED_EXACTLY, with no
    # head, no sides and no witness - a confident verdict a reader cannot
    # check, on a statement containing a free variable the engine had declared
    # absent.
    #
    # What this engine can honestly say about a connective is nothing. It has
    # no inference rules; `relation_at` tests one relation at one point and a
    # connective is not one relation. So the verdict is withheld and the
    # reason is named. U5's expression guard refuses such an expression before
    # it is ever asked; this is the same refusal at the root, for every other
    # caller of the engine.
    if claim.head is None:
        out["status"] = "UNDECIDED"
        out["basis"] = "RELATION_HEAD_NOT_READ"
        out["detail"] = (
            "the text states no relation at its outermost level, so this engine read no "
            "relation head and no two sides. A statement with no sides is not a closed "
            "statement decided by exact evaluation; its structure was not read. This "
            "engine tests one relation at one point and has no inference rules, so it "
            "has nothing to say about a logical connective."
        )[:400]
        out["establishes"] = (
            "nothing about the claim. The statement was parsed but its structure was not "
            "read as a relation, so neither a verdict nor a counterexample is offered. "
            "This is not evidence that the claim holds and not evidence that it fails."
        )
        return out
    out["status"] = "FALSE_ON_STATED_DOMAIN"
    out["witness"] = None
    out["scope"] = "CLOSED_STATEMENT_DECIDED_EXACTLY"
    out["detail"] = (
        f"{out.get('detail', 'the relation was refuted')}. The two sides as written "
        f"contain no free variable, so this is a closed statement decided by exact "
        f"evaluation and not a universal claim over a domain: {legitimacy['detail']}."
    )[:400]
    return out


def _fails_everywhere(claim, candidates):
    """Whether every SAMPLED point fails - evidence about the sample only.

    P0-B of the final close-out forbids this from supporting a verdict over
    the whole domain, so no status path calls it any more. It is kept, and
    exercised by the contract tests, because the distinction it draws is the
    one a reader of a global verdict needs: `not for all x, P(x)` and
    `for all x, not P(x)` are different facts, and `Eq(x**2, 1)` is the first
    without being the second.
    """
    """Whether the relation fails at every candidate point that is defined.

    This is a SAMPLE, and the status it supports says so. It separates `x**2
    < 0`, which fails everywhere, from a claim that merely has a
    counterexample somewhere - GPT's first point: a universal claim being
    false does not make its negation universally true. `Eq(x**2, 1)` holds at
    x = 1 and must never reach FALSE_ON_STATED_DOMAIN.
    """
    seen = False
    symbols = sorted(claim.side_symbols, key=str)
    for trial in candidates:
        point = {symbol: sympy.sympify(trial) for symbol in symbols}
        verdict = claim.relation_at(point, domain_analysis.undefined_at_point)["verdict"]
        if verdict == semantic_fidelity.FAILS:
            seen = True
        elif verdict in (semantic_fidelity.HOLDS, semantic_fidelity.NOT_DECIDED):
            return False
    return seen


def analyse_domain(job, domain, declared_functions=None):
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
    # Assumption-free symbols, but the FUNCTIONS still have to be functions
    # here too: a structural analysis that reads f(x) as f*x analyses the
    # wrong tree, and would do it without assumptions, which makes it no
    # better. The semantic classification is redone against the plain
    # symbols so this stays independent of main()'s bindings.
    try:
        structural = semantic_fidelity.analyse(
            job["expression"], job["freeVariables"], declared_functions)
        plain = semantic_fidelity.local_dict(structural, plain, declared_functions)
    except semantic_fidelity.SemanticRefusal:
        pass
    try:
        raw = parse_expr(job["expression"], local_dict=plain,
                         transformations=TRANSFORMS, evaluate=False)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        return {"declared": domain, "valid": domain_analysis.NOT_ESTABLISHED,
                "lhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [],
                        "unknown": [f"structural parse failed: {type(exc).__name__}"]},
                "rhs": {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [], "unknown": []}}
    try:
        # Prefer the two sides parsed apart, always, not only when the
        # relation collapsed. `sqrt(x)*sqrt(x) = x` dies inside `Eq`'s
        # constructor even with evaluate=False, and separately each side
        # keeps its structure and its requirements.
        split = split_relation(job["expression"])
        if split is not None:
            names = list(job["freeVariables"])
            sides = [side_record(text, plain, names, domain) for text in split]
            return domain_analysis.combine(sides[0], sides[1], domain)
        return domain_analysis.analyse(raw, domain)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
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


def side_record(text, plain, variable_names, domain):
    """Domain analysis of one side, with a guard against it collapsing too.

    Splitting the relation stopped `Eq` from destroying both sides at once.
    It does not stop a single side from destroying itself: `f(x) - f(x)`
    parses to the integer 0, the undeclared function disappears with it, and
    a claim PCS cannot assess comes back as ESTABLISHED. That is the same
    failure as the one U1 was written for, one level down, and it is worse
    than the DOMAIN_NOT_ESTABLISHED it replaced.

    So a side that holds no variable, written from text that names one, is
    treated as lost rather than as clean. The variable is matched on word
    boundaries: `exp(2)` contains the letter x and declares nothing.
    """
    try:
        parsed = parse_expr(text, local_dict=plain, transformations=TRANSFORMS, evaluate=False)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        return {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [],
                "unknown": [f"side {text[:40]!r} did not parse: {type(exc).__name__}"]}

    mentions_variable = any(re.search(rf"\b{re.escape(name)}\b", text) for name in variable_names)
    if mentions_variable and not getattr(parsed, "free_symbols", set()):
        return {"status": domain_analysis.NOT_ESTABLISHED, "excluded": [],
                "unknown": [f"side {text[:40]!r} names a free variable but parsed to a constant; "
                            "the structure, and any domain requirement in it, was lost before "
                            "it could be recorded"]}
    return domain_analysis.analyse_side(parsed, domain)


RELATION_HEADS = ("Eq", "Ne", "Lt", "Le", "Gt", "Ge", "Equality", "Unequality")
INFIX_OPERATORS = (">=", "<=", "!=", "==", ">", "<")


def split_relation(source):
    """The two sides of a relation, as source text, or None.

    Text surgery, deliberately narrow: `Head(A, B)` split at the comma that
    is at paren depth zero, or an infix comparison split at its operator.
    Anything it is not certain about returns None and the caller falls back
    to the collapsed tree, which answers DOMAIN_NOT_ESTABLISHED. Guessing
    wrong here would analyse the domain of an expression the author did not
    write, so not guessing is the only safe failure.
    """
    text = source.strip()
    for head in RELATION_HEADS:
        if not text.startswith(f"{head}(") or not text.endswith(")"):
            continue
        inner = text[len(head) + 1:-1]
        depth = 0
        for index, character in enumerate(inner):
            if character in "([{":
                depth += 1
            elif character in ")]}":
                depth -= 1
                if depth < 0:
                    return None
            elif character == "," and depth == 0:
                left, right = inner[:index].strip(), inner[index + 1:].strip()
                # A third argument (evaluate=, or anything else) means this
                # is not the plain two-sided form it looks like.
                if not left or not right or "," in right and depth == 0 and _has_top_comma(right):
                    return None
                return left, right
        return None

    for operator in INFIX_OPERATORS:
        depth = 0
        for index in range(len(text) - len(operator) + 1):
            character = text[index]
            if character in "([{":
                depth += 1
            elif character in ")]}":
                depth -= 1
            elif depth == 0 and text[index:index + len(operator)] == operator:
                left, right = text[:index].strip(), text[index + len(operator):].strip()
                if left and right:
                    return left, right
                return None
    return None


def _has_top_comma(text):
    depth = 0
    for character in text:
        if character in "([{":
            depth += 1
        elif character in ")]}":
            depth -= 1
        elif character == "," and depth == 0:
            return True
    return False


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
    extra, refused = declared_assumptions(job)
    if refused:
        json.dump({"status": "CONTRACT_REFUSED", "detail": refused}, sys.stdout)
        return
    assumptions = dict(DOMAIN_ASSUMPTIONS[domain])
    assumptions.update(job.get("assumptions") or {})
    symbols = {name: sympy.Symbol(name, **assumptions) for name in job["freeVariables"]}
    declared_functions = job.get("declaredFunctions") or {}

    # Same U3 gate as main(). Substituting an exact point into a statement
    # whose symbols have not been pinned down refutes nothing about the
    # author's claim, however exact the arithmetic is.
    try:
        semantic = semantic_fidelity.analyse(
            job["expression"], job["freeVariables"], declared_functions)
    except semantic_fidelity.SemanticRefusal as exc:
        json.dump({"status": "SEMANTICS_NOT_ESTABLISHED",
                   "reason": semantic_fidelity.UNREADABLE,
                   "detail": str(exc)[:200]}, sys.stdout)
        return
    # P1-A. Every exit from here on carries the transformation record, not
    # only the ones the semantic gate rejects. A reader of a verdict cannot
    # check what was decided unless the record of WHAT was read travels with
    # it, and on candidate 11e08349 a witness run that PASSED the gate came
    # back with no record at all.
    def emit(payload, parsed=None):
        payload["semantics"] = semantic_fidelity.record(job["expression"], semantic, parsed)
        payload["parameters"] = semantic_fidelity.parameter_conditions(semantic)
        json.dump(payload, sys.stdout)

    if semantic["semantics"] == semantic_fidelity.NOT_ESTABLISHED:
        emit({"status": "SEMANTICS_NOT_ESTABLISHED",
              "reason": semantic["problems"][0]["kind"],
              "detail": semantic["problems"][0]["detail"][:300]})
        return
    bindings = semantic_fidelity.local_dict(semantic, symbols, declared_functions)

    def parse_side(source):
        return parse_expr(source, local_dict=bindings, transformations=TRANSFORMS)

    # P0-A. The structural parser, reused from the domain analysis rather than
    # written again: assumption-free symbols (an assumption makes SymPy
    # rewrite as it builds) and evaluate=False, so `x/x` stays a quotient and
    # keeps its denominator's condition.
    structural_bindings = dict(bindings)
    for name in job["freeVariables"]:
        structural_bindings[name] = sympy.Symbol(name)

    def parse_side_raw(source):
        return parse_expr(source, local_dict=structural_bindings,
                          transformations=TRANSFORMS, evaluate=False)

    parse_error = None
    expr = None
    try:
        expr = parse_expr(job["expression"], local_dict=bindings, transformations=TRANSFORMS)
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        parse_error = f"{type(exc).__name__}: {exc}"[:300]

    # The shared original-statement structure. Both paths build it here, from
    # the SOURCE TEXT, and decide on it alone from this point on.
    claim = semantic_fidelity.statement(job["expression"], parse_side, expr, parse_error,
                                        parse_side_raw)

    # P0-A on this path too. Substituting an exact point into a statement the
    # relation constructor already decided refutes nothing, and the witness
    # path is the CHEAPER of the two, so it is the one a misread statement
    # would most likely reach first.
    integrity = semantic_fidelity.relation_integrity(
        job["expression"], expr, parse_side, parse_error)
    if integrity is not None:
        emit({"status": "SEMANTICS_NOT_ESTABLISHED", "reason": integrity["kind"],
              "detail": integrity["detail"][:400]}, expr)
        return
    if parse_error is not None:
        emit({"status": "NOT_PARSED", "detail": parse_error})
        return
    # P1-A. A name the claim does not have is recognised HERE, before the
    # lookup, and reported through the legitimacy contract. On candidate
    # 751a1da9 `Eq(x+1, 2)` offered the witness y = 1 came back NOT_PARSED
    # with `KeyError: 'y'` - the offer was correctly refused, but by an
    # uncaught dictionary lookup, and the reported reason blamed the author's
    # formula for a defect in the offer.
    offered = sorted(job["witness"])
    known = set(symbols) | {str(symbol) for symbol in claim.side_symbols}
    unknown = [name for name in offered if name not in known]
    if unknown:
        emit({"status": "UNDECIDED",
              "reason": semantic_fidelity.NOT_A_FREE_VARIABLE,
              "offeredWitness": dict(job["witness"]),
              "witnessLegitimacy": {
                  "legitimate": False,
                  "reason": semantic_fidelity.NOT_A_FREE_VARIABLE,
                  "offeredNames": offered,
                  "unknownNames": unknown,
                  "freeSymbols": sorted(str(s) for s in claim.side_symbols),
                  "detail": (f"{', '.join(unknown)} is not a free variable of this claim; "
                             f"assigning it states nothing about the claim, and the claim "
                             f"itself parsed without trouble")},
              "establishes": "nothing: the offered point does not bear on this claim",
              "detail": (f"no verdict is issued: the offered point assigns "
                         f"{', '.join(unknown)}, which the claim does not contain. "
                         f"The claim's free variables are "
                         f"{', '.join(sorted(str(s) for s in claim.side_symbols)) or 'none'}."
                         )[:400]}, expr)
        return
    try:
        point = {symbols[name]: sympy.sympify(value) for name, value in job["witness"].items()}
    except MemoryError:  # not an answer: see execution_budget.py
        raise
    except Exception as exc:  # noqa: BLE001
        emit({"status": "NOT_PARSED", "detail": f"{type(exc).__name__}: {exc}"[:300]}, expr)
        return

    # The witness must lie in the domain it is offered for, or it refutes
    # nothing about that domain.
    for symbol, value in point.items():
        if domain in ("NATURAL", "POSITIVE_REAL") and not sympy.ask(sympy.Q.positive(value)):
            emit({"status": "WITNESS_OUTSIDE_DOMAIN",
                  "detail": f"{value} is not in {domain}"}, expr)
            return
        if domain in ("NATURAL", "INTEGER") and not sympy.ask(sympy.Q.integer(value)):
            emit({"status": "WITNESS_OUTSIDE_DOMAIN",
                  "detail": f"{value} is not an integer"}, expr)
            return
        if not counterexample_search.admits(value, domain, extra):
            emit({"status": "WITNESS_OUTSIDE_DOMAIN",
                  "detail": f"{value} is not established to lie in {domain} under the "
                            f"declared assumptions {extra}"}, expr)
            return

    witness_text = {str(k): str(v) for k, v in point.items()}

    # The witness is inside the declared domain, so if the expression is
    # undefined there, that is a defect of the claim and not a failed check.
    # This is asked structurally — nan and zoo in the substituted tree — and
    # never by forming a float and comparing it, because `nan != nan` would
    # report an ordinary inequality where there is no value at all.
    # The claim AS WRITTEN decides this, not the parsed expression. T22 was
    # `Ne(1/x, 0)` at x = 0: SymPy's constructor had already returned
    # BooleanTrue, so `expr` had no .lhs to test for undefinedness, the loop
    # that looked for one found nothing, and substituting into True gave
    # True - an undefined point reported as the claim holding there. The
    # sides survive the collapse; the parse does not.
    legitimacy = semantic_fidelity.witness_legitimacy(
        claim, witness_text, domain_analysis.undefined_at_point)
    outcome = claim.relation_at(point, domain_analysis.undefined_at_point)

    if outcome["verdict"] == semantic_fidelity.UNDEFINED:
        emit({"status": "UNDEFINED_IN_STATED_DOMAIN", "witness": witness_text,
              "undefinedSides": {outcome.get("undefinedSide", "lhs"): outcome.get("sideText")},
              "relationHead": claim.head, "witnessLegitimacy": legitimacy,
              "evidence": outcome,
              "detail": "the original operation is undefined at this point of the declared "
                        "domain; an undefined side is not a value that can satisfy or fail "
                        "the relation, whatever the parsed form evaluated to"},
             expr)
        return

    # P0-C, enforced and not merely recorded. GPT's ruling is explicit: with
    # legitimate false, neither FALSE_AT_WITNESS nor HOLDS_AT_WITNESS may be
    # issued. T23 offered x = 7 for `Eq(2, 3)` and got FALSE_AT_WITNESS with
    # an `establishes` line claiming the point was where it failed, while the
    # legitimacy field sitting beside it already said the point was
    # irrelevant. A verdict that contradicts its own evidence field is worse
    # than no verdict.
    if not legitimacy["legitimate"]:
        emit({"status": "UNDECIDED", "witness": None, "offeredWitness": witness_text,
              "relationHead": claim.head, "witnessLegitimacy": legitimacy,
              "evidence": outcome,
              "detail": f"no verdict is issued at this point: {legitimacy['detail']}. "
                        f"Whether the claim itself holds is a separate question this run "
                        f"did not ask."[:400]},
             expr)
        return

    if outcome["verdict"] == semantic_fidelity.FAILS:
        emit({"status": "FALSE_AT_WITNESS", "witness": witness_text,
              "sides": outcome.get("sides"), "relationHead": claim.head,
              "witnessLegitimacy": legitimacy, "evidence": outcome,
              "detail": f"the {claim.head} relation as written fails at this exact point, "
                        f"so the universal statement is false"},
             expr)
    elif outcome["verdict"] == semantic_fidelity.HOLDS:
        emit({"status": "HOLDS_AT_WITNESS", "witness": witness_text,
              "sides": outcome.get("sides"), "relationHead": claim.head,
              "witnessLegitimacy": legitimacy, "evidence": outcome,
              "detail": "the claim holds here; one point that satisfies it establishes "
                        "nothing about the universal statement"},
             expr)
    else:
        emit({"status": "UNDECIDED", "witness": witness_text,
              "relationHead": claim.head, "witnessLegitimacy": legitimacy,
              "evidence": outcome,
              "detail": f"substitution did not decide the {claim.head} relation: "
                        f"{outcome.get('reason')}"[:300]},
             expr)


def find_witness(expr, symbols, candidates=None):
    """A concrete counterexample, or None. A claim refuted without a witness
    is still worth less to a reader than one they can check by hand.

    U2 widened the candidate list rather than adding a second scanner. The
    integers alone are blind to a claim that holds at every integer and
    fails between them: x**2 >= x is such a claim, and reporting "no
    counterexample found" on it is true and useless. The candidates are
    chosen by the caller from the declared domain; every one is exact, and
    no float is ever substituted.
    """
    if not symbols:
        return None
    names = list(symbols)
    for trial in (candidates if candidates is not None else range(-8, 9)):
        point = {symbols[n]: sympy.sympify(trial) for n in names}
        # A symbol declared nonzero is not asked about at 0.
        if any(getattr(value, f"is_{name}", None) is not wanted
               for symbol, value in point.items()
               for name, wanted in symbol.assumptions0.items()):
            continue
        try:
            if expr.subs(point) is sympy.false:
                return {n: witness_value(trial) for n in names}
        except MemoryError:  # not an answer: see execution_budget.py
            raise
        except Exception:  # noqa: BLE001
            continue
    return None


if __name__ == "__main__":
    main()
