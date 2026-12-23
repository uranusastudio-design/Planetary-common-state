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

What is enforceable depends on the platform, so it is measured in every run
---------------------------------------------------------------------------
Corrected 2026-12-24. This file used to say that darwin cannot set RLIMIT_AS
and RLIMIT_DATA "at all". That was one measurement read too far: the text
Python prints for the refusal ("current limit exceeds maximum limit") is its
fixed wording for EINVAL and does not name the cause.

    macOS 26, arm64   A new process already has about 415 GiB of address
                      space mapped. The kernel refuses a limit below that, so
                      the 1 GiB asked for here is refused. A limit above it is
                      accepted and works, and is of no use as a ceiling.
    Linux             The limit is accepted, and from then on the kernel
                      refuses memory beyond it. Python sees a MemoryError.

`setitimer` works on both. So on Linux there is a ceiling in the kernel, on
macOS there is only the parent, which samples the child's RSS and kills it:
see `sympy-runner.mjs`. The parent does that on every platform.

Being accepted is not being in force, so each limit is tested in the child: a
mapping of the full size must succeed before the limit is set and fail after.
Only that is reported as enforced.

A MemoryError is an ordinary Exception, and the analysis code catches those to
turn a solver's failure into "unknown". Each such handler lets a MemoryError
through, because a run that ran out of memory has not answered: it ends as
BUDGET_EXHAUSTED with reason MEMORY, exactly as the wall clock does. Before
2026-12-24 it became UNDECIDED, or DOMAIN_NOT_ESTABLISHED, or a verdict reached
without the step that had failed.
"""
import json
import mmap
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


def memory_refused(budget, stage):
    """The exhaustion that a MemoryError stands for."""
    return BudgetExhausted(MEMORY, f"{budget.memory_bytes} bytes", stage)


def can_map(size):
    """Whether the kernel will hand out `size` bytes of address space now.

    Nothing is written to the mapping, so no memory is used by asking.
    """
    try:
        mmap.mmap(-1, size, flags=mmap.MAP_PRIVATE | mmap.MAP_ANON,
                  prot=mmap.PROT_READ | mmap.PROT_WRITE).close()
        return True
    except (OSError, MemoryError, ValueError, OverflowError):
        return False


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
        self.verified = {}
        self._previous_limits = {}
        self._previous_handler = None

    def _set_limit(self, which):
        """Lower the soft limit to the ceiling. The hard limit is left alone:
        an ordinary user may not raise it, and asking to would fail."""
        soft, hard = resource.getrlimit(which)
        finite = [n for n in (self.memory_bytes, soft, hard) if n != resource.RLIM_INFINITY]
        resource.setrlimit(which, (min(finite), hard))
        return soft, hard

    def apply_memory_limit(self):
        """Try the in-process memory ceilings; record what took and what works.

        `applied` says what the kernel accepted: True, or the refusal in a few
        words. `verified` says what was then seen to work. A refusal is
        recorded rather than swallowed: the parent needs to know the ceiling
        it asked for is not actually in force here.
        """
        for name in ("RLIMIT_AS", "RLIMIT_DATA"):
            which = getattr(resource, name, None)
            self.verified[name] = False
            if which is None:
                self.applied[name] = "not present on this platform"
                continue
            possible_without = can_map(self.memory_bytes)
            try:
                previous = self._set_limit(which)
            except (ValueError, OSError) as exc:
                self.applied[name] = f"refused: {exc}"
                continue
            self.applied[name] = True
            self._previous_limits[which] = previous
            self.verified[name] = possible_without and not can_map(self.memory_bytes)
            # Lifted again so that the next limit is tested on its own.
            resource.setrlimit(which, previous)
        for which in self._previous_limits:
            self._set_limit(which)
        return self.applied

    def release_memory_limit(self):
        """Put the previous limits back, so that an exhausted run can report.
        The parent's sampling stays in force."""
        for which, previous in self._previous_limits.items():
            resource.setrlimit(which, previous)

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
            "platform": sys.platform,
            "inProcessLimits": dict(self.applied),
            "inProcessLimitsVerified": dict(self.verified),
            "memoryEnforcedInProcess": any(self.verified.values()),
            "note": "Where no in-process memory limit took, the ceiling is enforced by the "
                    "parent process measuring RSS and killing the child. A limit that was "
                    "refused is reported as refused, never as in force, and one that was "
                    "accepted counts as in force only after it was seen to refuse memory.",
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
        "detail": (f"a request for memory was refused during {error.stage}"
                   if error.reason == MEMORY
                   else f"the {error.reason} budget ran out during {error.stage}"),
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
