"""U8: rebuild PcsVerify from the committed files, in an empty directory.

    python3 -I u8-rebuild-01/rebuild.py /an/empty/directory

Nothing is taken from an earlier build. The Lean project is extracted from
HEAD, the dependencies are cloned again, and Mathlib's compiled files go to a
new cache directory. Only the part of Mathlib that PcsVerify imports is
fetched, so this needs about 4 GB instead of about 11.

Mathlib itself is NOT compiled here. Its .olean files come from the Mathlib
project's own cache for the pinned revision, as in ordinary use.

Stops by itself if the disk falls below MIN_FREE_GB.
"""
import hashlib, os, re, shutil, signal, subprocess, sys, time
from pathlib import Path

MIN_FREE_GB = 4.0
target = Path(sys.argv[1]).resolve()
if target.exists() and any(target.iterdir()):
    sys.exit('The directory is not empty. This run must not reuse anything.')
target.mkdir(parents=True, exist_ok=True)
root = Path(subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True, check=True).stdout.strip())
head = subprocess.run(['git', 'rev-parse', 'HEAD'], capture_output=True, text=True, check=True).stdout.strip()
free = lambda: shutil.disk_usage(target).free / 1e9
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
env = dict(os.environ, MATHLIB_CACHE_DIR=str(target / 'mathlib-cache'))
clean = lambda s: re.sub(r'\x1b\[[0-9;]*[A-Za-z]', '', s).replace(str(target), '<target>').replace(str(Path.home()), '~')


def run(args, cwd, expect_failure=False):
    print(f'\n$ {clean(" ".join(args))}', flush=True)
    start, low = time.time(), free()
    log = target / 'step.log'
    with open(log, 'w') as f:
        p = subprocess.Popen(args, cwd=cwd, env=env, stdout=f, stderr=subprocess.STDOUT, start_new_session=True)
        while p.poll() is None:
            low = min(low, free())
            if low < MIN_FREE_GB:
                os.killpg(p.pid, signal.SIGTERM)
                p.wait()
                sys.exit(f'STOPPED: free disk fell to {low:.1f} GB, below the {MIN_FREE_GB} GB floor. REBUILD NOT COMPLETE.')
            time.sleep(1)
    lines = [l for l in clean(log.read_text(errors='replace')).replace('\r', '\n').split('\n') if l.strip()]
    for line in (lines if len(lines) <= 24 else lines[:8] + [f'... {len(lines) - 20} lines ...'] + lines[-12:]):
        print('  ' + line[:220])
    print(f'  exit {p.returncode} | {time.time() - start:.0f} s | lowest free disk {low:.1f} GB', flush=True)
    if (p.returncode != 0) != expect_failure:
        sys.exit('REBUILD FAILED: that exit code was not the expected one.')
    return '\n'.join(lines)


print(f'commit {head}\nstarted {time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}\nfree disk {free():.1f} GB')
tar = subprocess.Popen(['git', 'archive', 'HEAD', 'PCS_OBSERVATORY/lean'], cwd=root, stdout=subprocess.PIPE)
subprocess.run(['tar', '-x', '-C', str(target)], stdin=tar.stdout, check=True)
lean = target / 'PCS_OBSERVATORY/lean'
manifest = sha(lean / 'lake-manifest.json')
source = (lean / 'PcsVerify/PauliB0.lean').read_text()
imports = re.findall(r'^import (\S+)', source, re.M)
space = re.search(r'^namespace (\S+)', source, re.M)
theorems = [(space.group(1) + '.' if space else '') + t for t in re.findall(r'^theorem (\S+)', source, re.M)]

run(['lean', '--version'], lean)
run(['lake', 'exe', 'cache', 'get', *imports], lean)
run(['lake', 'build'], lean)
(lean / '.lake/audit.lean').write_text('import PcsVerify\n' + ''.join(f'#print axioms {t}\n' for t in theorems))
audit = run(['lake', 'env', 'lean', '.lake/audit.lean'], lean)
seen = {t: re.search(re.escape(f"'{t}'") + r' (?:depends on axioms: \[([^\]]*)\]|does not depend on any axioms)', audit.replace('\n', ' ')) for t in theorems}
allowed = {'propext', 'Classical.choice', 'Quot.sound'}
for t, m in seen.items():
    if not m or not set(filter(None, re.split(r',\s*', m.group(1) or ''))) <= allowed:
        sys.exit(f'AUDIT FAILED: {t}')
sorry = run(['lake', 'env', 'lean', 'controls/SorryControl.lean'], lean)
if 'sorryAx' not in sorry:
    sys.exit('CONTROL FAILED: the audit did not name sorryAx.')
run(['lake', 'env', 'lean', 'controls/FalseControl.lean'], lean, expect_failure=True)
if shutil.which('leanchecker', path=os.path.dirname(subprocess.run(['elan', 'which', 'lean'], cwd=lean, capture_output=True, text=True).stdout.strip())):
    run(['lake', 'env', 'leanchecker', 'PcsVerify.PauliB0'], lean)
assert sha(lean / 'lake-manifest.json') == manifest, 'the pinned manifest changed during the build'
size = sum(f.stat().st_size for f in target.rglob('*') if f.is_file() and not f.is_symlink()) / 1e9
print(f'\nmanifest unchanged {manifest}\ndirectory size {size:.1f} GB\nREBUILD COMPLETE: {len(theorems)} theorems built and audited from an empty directory.')
