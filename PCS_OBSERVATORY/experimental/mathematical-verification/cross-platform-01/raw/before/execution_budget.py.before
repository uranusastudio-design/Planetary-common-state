"""PCS-MVL U2 · Execution budget for the symbolic backend.

Why a budget is a mathematical requirement and not an operations detail
----------------------------------------------------------------------
`solveset` over the reals on a negated relation is not bounded. A check that
runs until something kills it produces no answer at all, and a check that is
killed without a contract produces whatever the parent decides to read into
the silence. Neither is a mathematical result, and the dangerous failure is
the second one: a dead child reported as "no counterexample found".

So exhaustion is a named outcome. BUDGET_EXHAUSTED says the run stopped
before reaching a conclusion. It never means the claim holds and never means
it fails.

What is actually enforceable here, measured rather than assumed
---------------------------------------------------------------
Measured on this machine (darwin, 2026-12-20):

    RLIMIT_AS     cannot be set at all - "current limit exceeds maximum
                  limit" - and a 512 MiB allocation succeeds under a 256 MiB
                  cap. Not available.
    RLIMIT_DATA   same refusal. Not available.
    RLIMIT_CPU    sets without error and then never fires: five seconds of
                  CPU under a one-second limit produced no SIGXCPU.
                  Not reliable.
    setitimer     fires at 0.50 s for a 0.5 s request. Reliable.

Only the wall clock is enforceable from inside the process. The memory
ceiling therefore belongs to the parent, which measures the child's RSS and
kills it: see `sympy-runner.mjs`. This module still ATTEMPTS the rlimits and
reports which ones took, because a platform where they work should get them,
and because a limit that silently did nothing must not be reported as a
limit that is in force.
"""
import json
import resource
import signal
import sys

# Defaults, deliberately small. A check that needs longer than this is a
# research task to be run deliberately, not something a test suite should
# wander into.
DEFAULT_WALL_CLOCK_SECONDS = 20.0
DEFAULT_MEMORY_BYTES = 1024 * 1024 * 1024

# Reasons a budget ended a run. Each is reported; none is a mathematical
# verdict.
WALL_CLOCK = "WALL_CLOCK"
MEMORY = "MEMORY"


class BudgetExhausted(BaseException):
    """Raised when a budget ends the run. Carries why, and how far it got.

    It inherits from BaseException, not Exception, and that is not a style
    choice. The analysis code below is full of `except Exception` clauses,
    because a solver failing on one constraint should not take down the
    whole check. A budget signal raised as an Exception is caught by the
    first of them and turned into "that constraint was unknown", and the run
    carries on past its own deadline.

    The evidence for that is a controlled experiment, not a timing. ONE
    condition changed - this class's base - against the same module, the same
    0.3 s budget and the same deterministic busy loop under an
    `except Exception`:

        base = BaseException  ->  propagated through `except Exception`
                                  -> BUDGET_EXHAUSTED at stage
        base = Exception      ->  SWALLOWED by `except Exception`
                                  -> the deadline did nothing

    A whole-check timing CANNOT carry this conclusion, and an earlier write-up
    of this file wrongly offered one: "a 0.4 s budget returned an ordinary
    verdict after 2.47 s". Roughly a second of that 2.47 s is interpreter
    start and `import sympy`, which happen BEFORE the timer is armed, so the
    number is consistent with a budget that works correctly on a slow import.
    It is a symptom worth recording and it is not proof of the cause. GPT's
    ruling of 2026-12-20 required the distinction, and it is right: the
    controlled experiment is the evidence.

    Sitting beside KeyboardInterrupt and SystemExit is the correct place for
    a signal that means "stop now", and it is the only way the deadline
    survives contact with defensive error handling.
    """

    def __init__(self, reason, limit, stage):
        super().__init__(f"{reason} budget of {limit} exhausted during {stage}")
        self.reason = reason
        self.limit = limit
        self.stage = stage


class Budget:
    """Wall-clock ceiling, plus whatever rlimits this platform will honour.

    Used as a context manager. The timer is armed on entry and disarmed on
    exit, including on the way out through an exception, so a later stage
    cannot inherit an earlier stage's remaining time.
    """

    def __init__(self, wall_clock_seconds=None, memory_bytes=None):
        self.wall_clock_seconds = float(wall_clock_seconds or DEFAULT_WALL_CLOCK_SECONDS)
        self.memory_bytes = int(memory_bytes or DEFAULT_MEMORY_BYTES)
        self.stage = "setup"
        self.applied = {}
        self._previous_handler = None

    def apply_memory_limit(self):
        """Try the in-process memory ceilings; record exactly what took.

        Returns a dict of limit name -> True if the kernel accepted it, or a
        short reason string if it did not. A refusal is recorded rather than
        swallowed: the parent needs to know the ceiling it asked for is not
        actually in force here.
        """
        for name in ("RLIMIT_AS", "RLIMIT_DATA"):
            which = getattr(resource, name, None)
            if which is None:
                self.applied[name] = "not present on this platform"
                continue
            try:
                resource.setrlimit(which, (self.memory_bytes, resource.RLIM_INFINITY))
                self.applied[name] = True
            except (ValueError, OSError) as exc:
                self.applied[name] = f"refused: {exc}"
        return self.applied

    def _on_alarm(self, _signum, _frame):
        raise BudgetExhausted(WALL_CLOCK, f"{self.wall_clock_seconds}s", self.stage)

    def __enter__(self):
        self.apply_memory_limit()
        self._previous_handler = signal.signal(signal.SIGALRM, self._on_alarm)
        signal.setitimer(signal.ITIMER_REAL, self.wall_clock_seconds)
        return self

    def __exit__(self, *_exc):
        signal.setitimer(signal.ITIMER_REAL, 0)
        if self._previous_handler is not None:
            signal.signal(signal.SIGALRM, self._previous_handler)
        return False

    def enter_stage(self, name):
        """Name what is running, so an exhaustion report says where it died."""
        self.stage = name

    def report(self):
        """What was asked for and what is actually in force."""
        return {
            "wallClockSeconds": self.wall_clock_seconds,
            "memoryBytesRequested": self.memory_bytes,
            "inProcessLimits": {k: v for k, v in self.applied.items()},
            "memoryEnforcedInProcess": any(v is True for v in self.applied.values()),
            "note": "Where no in-process memory limit took, the ceiling is enforced by the "
                    "parent process measuring RSS and killing the child. A limit that was "
                    "refused is reported as refused, never as in force.",
        }


def exhausted_result(error, budget, extra=None):
    """The JSON for a run a budget ended.

    It is not a mathematical conclusion and the payload says so in the body,
    not in a footnote, because the next reader of this field will be code.
    """
    out = {
        "status": "BUDGET_EXHAUSTED",
        "reason": error.reason,
        "stage": error.stage,
        "limit": error.limit,
        "detail": f"the {error.reason} budget ran out during {error.stage}",
        "establishes": "nothing. The run stopped before reaching a conclusion. This is not "
                       "evidence that the claim holds and not evidence that it fails.",
        "budget": budget.report(),
    }
    if extra:
        out.update(extra)
    return out


def emit_and_exit(payload):
    """One JSON object on stdout, then out. Used by the signal path."""
    json.dump(payload, sys.stdout)
    sys.stdout.flush()
    sys.exit(0)
