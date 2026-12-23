"""PCS-MVL · A controllable worker process, for testing the budget contract.

Why this file exists
--------------------
Two regression tests drove the execution-budget contract with MATHEMATICS.
`counterexample-search.test.mjs` armed a 50 ms wall clock and asked SymPy to
decide `Eq(sin(x)**2+cos(x)**2, 1)`, expecting the budget to fire before
simplify finished. On a loaded machine it did. On an idle machine simplify
finished first and the test failed — not because the budget was broken, but
because the test's premise was a measurement of how fast this machine happens
to be. The same defect in the other direction left an RSS sampling assertion
depending on a run outliving its first 250 ms sample.

A test whose verdict depends on machine load tests the machine. This worker
removes the mathematics from the question and leaves only the contract: it
sleeps, or burns a deterministic busy loop, for a duration chosen BY THE TEST,
so a slower machine can only make the intended condition more certain, never
less.

What it is not
--------------
It is not a mathematical backend and it never claims to be. The verdict it
emits in its completion modes carries `basis: TEST_WORKER_FIXED_VERDICT`, which
no production path produces and nothing reads as evidence. The mathematics is
tested by the rest of the suite, against the real `sympy_check.py`.

What is real here
-----------------
The budget is. This worker imports the production `execution_budget.py` by
path and arms the real `Budget`, so the wall-clock path under test is the
shipped one, including `BudgetExhausted` inheriting from `BaseException` and
`exhausted_result` writing the JSON. Only the workload is substituted.

How it is reached
-----------------
`createSympyRunner(pythonPath, …)` spawns `pythonPath` with `['-I', SCRIPT]`.
A test passes a small launcher script as `pythonPath`; the launcher ignores
that argv and execs the venv interpreter on this file. `exec` keeps the pid,
so the parent's RSS sampling, its hard deadline and its residual-process check
all still measure a real process. No production module is modified to make
this possible: the injection point is the existing `pythonPath` parameter.

Modes (argv[1]):
    overrun            arm the real budget, then overrun it deliberately
    complete           arm the real budget, finish inside it, emit a verdict
    ignore-deadline    arm nothing and outlive the parent's hard deadline
    allocate           hold ~`argv[3]` MiB of RSS for `argv[2]` seconds
    need-more          arm the real budget, then keep taking memory until something
                       stops it, up to `argv[3]` MiB held for `argv[2]` seconds
    killed-from-outside  arm nothing and end itself with SIGKILL, as the kernel
                       does to a process when the machine runs out of memory

argv[2] is a duration in seconds, argv[3] a size in MiB, both mode-dependent.
"""
import importlib.util
import json
import os
import pathlib
import signal
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
ENGINE = HERE.parent


def load(name):
    """Import a production module by path, without touching sys.path."""
    spec = importlib.util.spec_from_file_location(name, ENGINE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


execution_budget = load("execution_budget")


def burn(seconds):
    """A busy loop, not a sleep.

    `sleep` is interruptible and the signal handler would fire during it,
    which is the easy case. A busy loop is the case the production code is
    built for: a stage computing flat out when its deadline lands.
    """
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        pass


def fixed_verdict(budget, note):
    """A completion that is deliberately not a mathematical result.

    `basis` names this file. Nothing in the engine emits that value, so a
    verdict from this worker can never be mistaken for one from SymPy.
    """
    return {
        "status": "TRUE_ON_STATED_DOMAIN",
        "basis": "TEST_WORKER_FIXED_VERDICT",
        "detail": note,
        "establishes": "nothing mathematical. This verdict is a fixture emitted by "
                       "test-support/budget-worker.py to exercise the resource contract. "
                       "It is not evidence that any claim holds and not evidence that "
                       "any claim fails.",
        "budget": budget.report(),
    }


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "complete"
    seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
    mib = int(sys.argv[3]) if len(sys.argv) > 3 else 0

    # The parent always writes a job on stdin. Read it so the pipe closes the
    # way the production worker closes it, and take the budget from it: the
    # test sets the ceiling through the ordinary runner options, not through
    # a back channel.
    raw = sys.stdin.read()
    try:
        job = json.loads(raw) if raw.strip() else {}
    except ValueError:
        job = {}
    limits = job.get("budget") or {}

    if mode == "ignore-deadline":
        # No budget armed at all. The parent's hard deadline is the only
        # thing that can end this, which is exactly what is under test.
        time.sleep(seconds)
        json.dump({"status": "UNDECIDED",
                   "detail": "this worker was supposed to be killed before reaching here"},
                  sys.stdout)
        return

    if mode == "killed-from-outside":
        os.kill(os.getpid(), signal.SIGKILL)

    budget = execution_budget.Budget(
        wall_clock_seconds=limits.get("wallClockSeconds"),
        memory_bytes=limits.get("memoryBytes"),
    )

    if mode == "allocate":
        # Hold a known amount of resident memory for a known time, so the
        # parent's sampler has something to measure and time to measure it.
        # A bytearray is written through, not just reserved: untouched pages
        # need not be resident.
        with budget:
            budget.enter_stage("a deliberate allocation, held for the sampler")
            block = bytearray(mib * 1024 * 1024)
            for offset in range(0, len(block), 4096):
                block[offset] = 1
            time.sleep(seconds)
            out = fixed_verdict(budget, f"held {mib} MiB for {seconds}s")
            out["heldBytes"] = len(block)
        json.dump(out, sys.stdout)
        return

    try:
        with budget:
            if mode == "overrun":
                budget.enter_stage("a deliberately overrunning stage")
                # Longer than the budget by construction. The test chooses
                # both numbers, so the margin is not a guess about speed.
                burn(seconds)
                json.dump({"status": "UNDECIDED",
                           "detail": "the budget did not fire; the loop ran to its end"},
                          sys.stdout)
                return
            if mode == "need-more":
                budget.enter_stage("a stage that needs more memory than it may have")
                held = []
                for _ in range(mib // 8):
                    held.append(bytearray(b"\1") * (8 * 1024 * 1024))
                time.sleep(seconds)
                json.dump({"status": "UNDECIDED",
                           "detail": "nothing stopped it; all the memory was given"},
                          sys.stdout)
                return
            budget.enter_stage("a stage that finishes inside its budget")
            if seconds:
                time.sleep(seconds)
            json.dump(fixed_verdict(budget, "completed inside the budget"), sys.stdout)
            return
    except MemoryError:
        budget.release_memory_limit()
        json.dump(execution_budget.exhausted_result(
            execution_budget.memory_refused(budget, budget.stage), budget), sys.stdout)
        return
    except execution_budget.BudgetExhausted as exhausted:
        json.dump(execution_budget.exhausted_result(exhausted, budget), sys.stdout)
        return


if __name__ == "__main__":
    main()
    sys.stdout.flush()
