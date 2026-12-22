"""Install the pinned Lean again under a new ELAN_HOME, compare it file by file
with the installation every earlier result used, and build cap04 with it.

    python3 -I u8-rebuild-01/fresh-toolchain.py /an/empty/directory
"""
import hashlib, os, shutil, subprocess, sys, time
from pathlib import Path

target = Path(sys.argv[1]).resolve()
if target.exists() and any(target.iterdir()):
    sys.exit('The directory is not empty.')
target.mkdir(parents=True, exist_ok=True)
name = 'leanprover--lean4---v4.35.0'
old = Path.home() / '.elan/toolchains' / name
env = dict(os.environ, ELAN_HOME=str(target / 'elan'))
hide = lambda s: s.replace(str(target), '<target>').replace(str(Path.home()), '~')
print('started', time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), f'| free disk {shutil.disk_usage(target).free / 1e9:.1f} GB', flush=True)
for attempt in (1, 2, 3):
    r = subprocess.run(['elan', 'toolchain', 'install', 'leanprover/lean4:v4.35.0'], env=env, capture_output=True, text=True)
    print(f'install attempt {attempt}: exit {r.returncode}', hide(r.stderr.strip().split('\n')[-1])[:160], flush=True)
    if r.returncode == 0:
        break
else:
    sys.exit('NOT COMPLETE: the toolchain could not be downloaded.')
new = target / 'elan/toolchains' / name


def listing(base):
    out = {}
    for p in base.rglob('*'):
        if p.is_symlink(): out[str(p.relative_to(base))] = 'link ' + os.readlink(p)
        elif p.is_file(): out[str(p.relative_to(base))] = hashlib.sha256(p.read_bytes()).hexdigest()
    return out


a, b = listing(old), listing(new)
different = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
print(f'files: existing {len(a)}, fresh {len(b)}, different {len(different)}', different[:10])
print('bin/lean', b.get('bin/lean'))
root = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True, check=True).stdout.strip()
tar = subprocess.Popen(['git', 'archive', 'HEAD', 'PCS_OBSERVATORY/lean/cap04'], cwd=root, stdout=subprocess.PIPE)
subprocess.run(['tar', '-x', '-C', str(target)], stdin=tar.stdout, check=True)
cap = target / 'PCS_OBSERVATORY/lean/cap04'
r = subprocess.run(['lake', 'build'], cwd=cap, env=env, capture_output=True, text=True)
print(hide(r.stdout + r.stderr).strip()[-1500:]); print('cap04 build exit', r.returncode)
sys.exit(0 if r.returncode == 0 and not different else 1)
