"""Fault injection: raise MemoryError at the k-th Python call made inside the budget, and see what is reported.
usage: inject.py <dir holding sympy_check.py> [points per claim]"""
import importlib.util, io, json, os, sys, collections
root, points = os.path.abspath(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 60
spec = importlib.util.spec_from_file_location('backend', os.path.join(root, 'sympy_check.py'))
b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
CLAIMS = ['Eq(sin(x)**2+cos(x)**2, 1)', 'Eq((x**2-1)/(x-1), x+1)', 'x**2 >= x', 'Eq(sqrt(x**2), Abs(x))',
          'x**2 + 1 > 0', 'Eq(log(exp(x)), x)', 'x**4 - x**2 + 1 > 0', 'Eq((x+1)**2, x**2+1)']
Budget = b.execution_budget.Budget
def job(expr): return json.dumps({'expression': expr, 'freeVariables': ['x'], 'domain': 'REAL', 'budget': {'wallClockSeconds': 60, 'memoryBytes': 2**50}})
def child(expr, k, w):
    count = [0]; fired = [None]
    enter, leave = Budget.__enter__, Budget.__exit__
    def prof(frame, event, arg):
        if event != 'call': return
        count[0] += 1
        if count[0] == k:
            fired[0] = frame.f_code.co_qualname; sys.setprofile(None); raise MemoryError()
    def e(self):
        r = enter(self); sys.setprofile(prof); return r
    def x(self, *a):
        sys.setprofile(None); return leave(self, *a)
    Budget.__enter__, Budget.__exit__ = e, x
    sys.stdin, out = io.StringIO(job(expr)), io.StringIO(); sys.stdout = out
    try: b.main(); note = ''
    except SystemExit: note = ''
    except BaseException as exc: note = f'ESCAPED {type(exc).__name__}'
    sys.setprofile(None)
    try: o = json.loads(out.getvalue())
    except Exception: o = {'status': 'NO_JSON ' + note}
    os.write(w, json.dumps([o.get('status'), o.get('reason'), count[0], fired[0], str(o.get('detail'))[:120]]).encode()); os._exit(0)
def run(expr, k):
    r, w = os.pipe()
    pid = os.fork()
    if pid == 0: os.close(r); child(expr, k, w)
    os.close(w); return pid, r
def collect(p):
    pid, r = p; data = b''
    while chunk := os.read(r, 65536): data += chunk
    os.close(r); os.waitpid(pid, 0); return json.loads(data)
total = collections.Counter(); bad = []
for expr in CLAIMS:
    base = collect(run(expr, -1)); n = base[2]
    ks = sorted({1 + round(i * (n - 1) / (points - 1)) for i in range(points)})
    tally = collections.Counter()
    for i in range(0, len(ks), 4):
        for k, res in zip(ks[i:i+4], [collect(p) for p in [run(expr, k) for k in ks[i:i+4]]]):
            key = f"{res[0]}/{res[1]}" if res[0] == 'BUDGET_EXHAUSTED' else res[0]
            tally[key] += 1; total[key] += 1
            if res[0] != 'BUDGET_EXHAUSTED': bad.append([expr, k, n, base[0], res[0], res[3], res[4]])
    print(f'{expr:28} normal={base[0]:27} calls={n:7} after a MemoryError: {dict(tally)}')
print('TOTAL', dict(total))
verdicts = [r for r in bad if r[4] not in ('UNDECIDED',)]
print('injections reported as something other than exhaustion:', len(bad), '| of those, as a verdict or no output:', len(verdicts))
for r in verdicts[:14]: print('  ', r)
