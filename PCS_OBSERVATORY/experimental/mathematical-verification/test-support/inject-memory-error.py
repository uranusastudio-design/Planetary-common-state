"""PCS-MVL · What does the backend report when memory runs out half way?

    python -I test-support/inject-memory-error.py [points per claim] [engine directory]

A real limit bites at an address nobody can choose, so this raises MemoryError
at a chosen place instead: at the k-th Python call made inside the budget, for
`points` values of k spread over the whole run. Every one must be reported as
BUDGET_EXHAUSTED / MEMORY.

Python itself ignores an exception raised while an object is being destroyed.
Such a failure cannot reach the analysis or its answer. Those are counted
apart, as `ignored_in_cleanup`, and are found by asking the interpreter
(sys.unraisablehook), not by looking at the outcome.

One JSON object on stdout. Each trial runs in its own forked process.
"""
import collections
import importlib.util
import io
import json
import os
import pathlib
import sys

points = int(sys.argv[1]) if len(sys.argv) > 1 else 60
engine = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else pathlib.Path(__file__).parent.parent).resolve()
spec = importlib.util.spec_from_file_location("backend", engine / "sympy_check.py")
backend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backend)
Budget = backend.execution_budget.Budget

CLAIMS = ["Eq(sin(x)**2+cos(x)**2, 1)", "Eq((x**2-1)/(x-1), x+1)", "x**2 >= x", "Eq(sqrt(x**2), Abs(x))",
          "x**2 + 1 > 0", "Eq(log(exp(x)), x)", "x**4 - x**2 + 1 > 0", "Eq((x+1)**2, x**2+1)"]


def trial(expression, k):
    """Run one job with a MemoryError at call k. k = 0 injects nothing."""
    calls, where, ignored = [0], [None], []
    enter, leave = Budget.__enter__, Budget.__exit__

    def count(frame, event, _arg):
        if event == "call":
            calls[0] += 1
            if calls[0] == k:
                where[0] = frame.f_code.co_qualname
                sys.setprofile(None)
                raise MemoryError

    def entered(self):
        out = enter(self)
        sys.setprofile(count)
        return out

    def left(self, *exc):
        sys.setprofile(None)
        return leave(self, *exc)

    Budget.__enter__, Budget.__exit__ = entered, left
    sys.unraisablehook = lambda u: ignored.append(isinstance(u.exc_value, MemoryError))
    sys.stdin = io.StringIO(json.dumps({
        "expression": expression, "freeVariables": ["x"], "domain": "REAL",
        "budget": {"wallClockSeconds": 60, "memoryBytes": 2 ** 50}}))
    sys.stdout = out = io.StringIO()
    try:
        backend.main()
    except BaseException:  # noqa: BLE001 - an escape leaves no JSON, which is the finding
        pass
    sys.setprofile(None)
    try:
        answer = json.loads(out.getvalue())
    except ValueError:
        answer = {"status": "NO_OUTPUT"}
    return {"status": answer["status"], "reason": answer.get("reason"), "calls": calls[0],
            "where": where[0], "ignored": any(ignored)}


def start(expression, k):
    r, w = os.pipe()
    pid = os.fork()
    if pid == 0:
        os.close(r)
        os.write(w, json.dumps(trial(expression, k)).encode())
        os._exit(0)
    os.close(w)
    return pid, r


def finish(started):
    pid, r = started
    with os.fdopen(r) as pipe:
        text = pipe.read()
    os.waitpid(pid, 0)
    return json.loads(text)


outcomes, not_reported, claims = collections.Counter(), [], []
for expression in CLAIMS:
    normal = finish(start(expression, 0))
    # The number of calls varies a little from run to run, so stop short of it.
    last = int(normal["calls"] * 0.98)
    ks = sorted({1 + round(i * (last - 1) / max(points - 1, 1)) for i in range(points)})
    claims.append({"claim": expression, "normally": normal["status"], "calls": normal["calls"], "trials": len(ks)})
    for i in range(0, len(ks), 4):
        batch = ks[i:i + 4]
        for k, got in zip(batch, [finish(s) for s in [start(expression, k) for k in batch]]):
            exhausted = got["status"] == "BUDGET_EXHAUSTED" and got["reason"] == "MEMORY"
            name = ("reported_as_exhaustion" if exhausted else "never_reached" if got["where"] is None
                    else "ignored_in_cleanup" if got["ignored"] else got["status"])
            outcomes[name] += 1
            if name not in ("reported_as_exhaustion", "never_reached", "ignored_in_cleanup"):
                not_reported.append({"claim": expression, "call": k, "in": got["where"],
                                     "normally": normal["status"], "reported": got["status"]})
json.dump({"platform": sys.platform, "python": sys.version.split()[0], "claims": claims,
           "outcomes": dict(outcomes), "notReported": not_reported}, sys.stdout, indent=1)
print()
