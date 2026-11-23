"""Exercise the freeze guard in isolated repositories; never alter frozen product files."""
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('guard', Path(__file__).with_name('verify-cartography-freeze.py'))
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)


class FreezeGuardTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        guard.git(self.root, 'init', '-q')
        (self.root / 'charts').mkdir()
        (self.root / 'charts/plate.svg').write_text('<svg/>\n')
        (self.root / 'input.json').write_text('{}\n')
        guard.git(self.root, 'add', '.')
        guard.git(self.root, '-c', 'user.name=Freeze guard test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'baseline')
        self.manifest = dict(baselineCommit=guard.git(self.root, 'rev-parse', 'HEAD'), directory='charts',
                             tree=guard.git(self.root, 'rev-parse', 'HEAD:charts'),
                             pinnedExternalInputs={'input.json': dict(bytes=3, sha256=hashlib.sha256(b'{}\n').hexdigest())})

    def test_accepts_unchanged_release_and_unrelated_deep_space_work(self):
        (self.root / 'deep-space.js').write_text('new unrelated work')
        self.assertEqual(guard.verify(self.root, self.manifest), [])

    def test_rejects_modified_or_deleted_product(self):
        p = self.root / 'charts/plate.svg'
        p.write_text('<svg>changed</svg>\n')
        self.assertTrue(guard.verify(self.root, self.manifest))
        p.unlink()
        self.assertTrue(guard.verify(self.root, self.manifest))

    def test_rejects_untracked_and_committed_new_products(self):
        (self.root / 'charts/new.svg').write_text('<svg/>')
        self.assertTrue(guard.verify(self.root, self.manifest))
        guard.git(self.root, 'add', '.')
        guard.git(self.root, '-c', 'user.name=Freeze guard test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'extra chart')
        self.assertTrue(guard.verify(self.root, self.manifest))

    def test_rejects_shared_source_mutation(self):
        (self.root / 'input.json').write_text('{"changed":true}\n')
        self.assertTrue(any('input changed' in error for error in guard.verify(self.root, self.manifest)))


if __name__ == '__main__':
    unittest.main()
