"""Read-only guard for the user-frozen Cartography release and its explicit input pins."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def git(root, *args):
    return subprocess.run(['git', '-C', str(root), *args], check=True,
                          capture_output=True, text=True).stdout.strip()


def verify(root, manifest):
    errors = []
    baseline, directory = manifest['baselineCommit'], manifest['directory']
    tree = git(root, 'rev-parse', f'{baseline}:{directory}')
    if tree != manifest['tree']:
        errors.append('Recorded immutable baseline tree does not match its commit')
    changed = git(root, 'diff', '--no-ext-diff', '--no-renames', '--name-only', baseline, '--', directory)
    untracked = git(root, 'ls-files', '--others', '--exclude-standard', '--', directory)
    for name in filter(None, (changed + '\n' + untracked).splitlines()):
        errors.append('Frozen Cartography path changed or added: ' + name)
    for name, expected in manifest['pinnedExternalInputs'].items():
        file = root / name
        if not file.is_file():
            errors.append('Pinned input missing: ' + name)
            continue
        data = file.read_bytes()
        if len(data) != expected['bytes'] or hashlib.sha256(data).hexdigest() != expected['sha256']:
            errors.append('Pinned Cartography input changed: ' + name)
    return errors


if __name__ == '__main__':
    manifest = json.loads((ROOT / 'PCS_OBSERVATORY/cartography-freeze.json').read_text())
    errors = verify(ROOT, manifest)
    report = dict(passed=not errors, baselineCommit=manifest['baselineCommit'],
                  frozenTree=manifest['tree'], pinnedExternalInputs=len(manifest['pinnedExternalInputs']), errors=errors)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(1 if errors else 0)
