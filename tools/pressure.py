"""Run a backend under a real address-space limit just above what the process has mapped.
usage: pressure.py <python> <sympy_check.py>   (macOS: base = VSZ after import; Linux: same)"""
import subprocess, sys, json, os
from concurrent.futures import ThreadPoolExecutor
py, script = sys.argv[1], sys.argv[2]
CLAIMS = {
 'true identity': 'Eq(sin(x)**2+cos(x)**2, 1)',
 'undefined at 1': 'Eq((x**2-1)/(x-1), x+1)',
 'false between integers': 'x**2 >= x',
 'false': 'Eq((x+1)**2, x**2+1)',
 'needs solver': 'Eq(sqrt(x**2), Abs(x))',
 'removable': 'Eq(x**3/x**3, 1)',
}
probe = subprocess.run([py, '-I', '-c', "import sympy,os,subprocess,sys;print(subprocess.run(['ps','-o','vsz=','-p',str(os.getpid())],capture_output=True,text=True).stdout)"], capture_output=True, text=True).stdout
vsz = int(probe) * 1024
print(sys.platform, 'virtual size after import sympy:', round(vsz/2**30, 3), 'GiB')
EXTRA = [None, 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 32, 48, 64, 128]
def run(args):
    label, extra = args
    limit = vsz + extra * 2**20 if extra is not None else 2**50
    job = {'expression': CLAIMS[label], 'freeVariables': ['x'], 'domain': 'REAL', 'budget': {'wallClockSeconds': 60, 'memoryBytes': limit}}
    r = subprocess.run([py, '-I', script], input=json.dumps(job), capture_output=True, text=True)
    try:
        o = json.loads(r.stdout); d = o.get('domain') or {}
        return label, extra, o['status'], str(o.get('reason') or o.get('basis') or ''), str(o.get('detail') or '')[:110], json.dumps(d, sort_keys=True), (o.get('budget') or {}).get('inProcessLimits'), 'MemoryError' in r.stdout
    except Exception:
        return label, extra, f'NO JSON exit {r.returncode}', '', str(r.stderr.strip().splitlines()[-1:])[:110], '', None, 'MemoryError' in r.stderr
with ThreadPoolExecutor(4) as pool:
    rows = list(pool.map(run, [(c, e) for c in CLAIMS for e in EXTRA]))
free = {r[0]: r for r in rows if r[1] is None}
for r in rows:
    base = free[r[0]]
    changed = 'same' if (r[2], r[3], r[5]) == (base[2], base[3], base[5]) else ('SAME STATUS, DIFFERENT DOMAIN RECORD' if r[2] == base[2] else 'CHANGED')
    print(f'{r[0]:24} +{r[1]} MiB'.ljust(38), r[2].ljust(28), r[3][:34].ljust(34), changed, '| MemoryError named' if r[7] else '', '|', r[4])
print('limits', rows[1][6])
