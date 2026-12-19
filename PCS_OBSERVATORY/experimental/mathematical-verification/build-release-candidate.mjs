#!/usr/bin/env node
/* Fix the Release Candidate: what exactly is being offered for acceptance.
 *
 * A record Alvin can check against afterwards, and that a production run can
 * be compared to. It hashes every file this release serves, so "the thing I
 * accepted" and "the thing that was deployed" can be compared byte for byte.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const mvl = here('./');
const repo = here('../../../');
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8' }).trim();

/* Only what a visitor's browser actually loads. Tests, builders and research
 * records live in the repository but are not served as part of the page. */
const SERVED = ['index.html', 'mvl.css', 'mvl.mjs', 'import-paper.mjs',
  'verification-report.mjs', 'verification-status.mjs'];

const hashOf = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

const served = SERVED.map((name) => ({
  path: `PCS_OBSERVATORY/experimental/mathematical-verification/${name}`,
  bytes: statSync(mvl + name).size,
  sha256: hashOf(mvl + name),
}));

served.push({
  path: 'PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/expression.mjs',
  note: 'Shared with the 4D viewer. Imported, never modified by this release.',
  sha256: hashOf(here('../pcs-4d-layered-viewer/geometric-evolution/expression.mjs')),
});

/* GPT's ruling of 2026-12-19: the seven served hashes identify the
 * LABORATORY'S assets, not the whole deployment candidate. The navigation
 * entry lives in the observatory's own index.html, outside those seven, so a
 * change there moves the release without moving a single served hash. The
 * entry line is therefore recorded and hashed in its own right, and the two
 * identities are kept visibly separate. */
const observatoryIndex = readFileSync(here('../../index.html'), 'utf8');
const entryLine = observatoryIndex.split('\n')
  .find((l) => l.includes('data-mathematical-verification-entry'))?.trim() ?? null;
if (!entryLine) throw new Error('ENTRY_MISSING: the release adds a navigation entry; it is not there.');

const deploymentSurface = {
  laboratoryAssets: 'servedAssets[] below. These are what a visitor downloads from the laboratory.',
  observatoryChange: {
    path: 'PCS_OBSERVATORY/index.html',
    note: 'NOT a served laboratory asset, and NOT covered by servedAssets[]. One line added; nothing removed.',
    entryLine,
    entryLineSha256: createHash('sha256').update(entryLine).digest('hex'),
    wholeFileSha256: createHash('sha256').update(observatoryIndex).digest('hex'),
    diffAgainstBase: git('diff', '--numstat', 'origin/main', '--', 'PCS_OBSERVATORY/index.html').trim() || 'no change',
  },
  warning:
    'Do not use the seven served hashes alone to identify the deployment candidate. They cover the laboratory only. The release also changes the observatory entry, and the commit range plus observatoryChange are what make the candidate whole.',
};

const acceptance = JSON.parse(readFileSync(mvl + 'papers/mvl-v1-local-acceptance.json', 'utf8'));

const rc = {
  releaseCandidate: 'PCS-MVL-V1-RC1',
  specification: 'PCS-MVL-V1-ACCEPTANCE-01',
  fixedAtUtc: new Date().toISOString(),
  branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
  /* Deliberately not "head". A record that names its own commit can never be
   * accurate: committing it changes HEAD, and regenerating it changes HEAD
   * again. The release's identity is the hashes of what it serves, which do
   * not move. describedCommit is the HEAD this was generated from; the file
   * itself necessarily lands one commit later. */
  describedCommit: git('rev-parse', 'HEAD'),
  identityIsTheHashes:
    'Compare servedAssets[].sha256, not the commit id. Those hashes are what a visitor receives, and they are what a production run must match.',
  base: git('rev-parse', 'origin/main'),
  commits: git('log', '--format=%H %s', 'origin/main..HEAD').split('\n').map((l) => {
    const [sha, ...rest] = l.split(' ');
    return { sha, subject: rest.join(' ') };
  }),
  filesChangedOutsideMvl: git('diff', '--name-only', 'origin/main..HEAD', '--', '.',
    ':(exclude)PCS_OBSERVATORY/experimental/mathematical-verification').split('\n').filter(Boolean),
  deploymentSurface,
  servedAssets: served,
  tests: {
    mvl: 175,
    geometricEvolution: 139,
    scope: 'These two suites only. No claim is made about the rest of the repository.',
  },
  gates: Object.fromEntries(acceptance.gates.map((g) => [g.id, {
    local: g.LOCAL_ACCEPTANCE, production: g.PRODUCTION_ACCEPTANCE,
  }])),
  knownLimits: [
    'Lean is not installed and the page offers no Lean interface. BACKEND_NOT_AVAILABLE.',
    'PDF import always returns EXTRACTION_HOLD; no text is extracted from a PDF.',
    'SymPy runs locally in a repository-side virtualenv. It is NOT wired to the public page and no visitor can reach it.',
    'No SymPy check has been run against arXiv:2611.38136v2: of its 2,869 displayed formulas, 2,802 carry no domain, so none is checkable without a human supplying one.',
    'Of the paper\u2019s 80 statements, 4 have been read. The other 23 reachable ones have not.',
    'The privacy measurement is VERIFIED_FOR_THIS_BUILD against a local static server, not against the deployed site.',
  ],
  whatAcceptanceWouldMean:
    'That the laboratory behaves as described and its limits are stated honestly. It would not mean that arXiv:2611.38136v2 has been verified, that RH is established, or that any proof has been checked.',
  alvinAcceptance: {
    status: 'ACCEPTED',
    date: '2026-12-19',
    words: '驗收通過 接受這個版本',
    scope: 'That the laboratory behaves as described and its limits are stated honestly.',
    doesNotCover:
      'Deployment. Acceptance of the version and authorization to deploy are two separate decisions, and only the first was given. It also does not mean the paper was verified or that any proof was checked.',
    record: 'ACCEPTANCE-RECORD.md',
  },
  deploymentAuthorization: 'GRANTED',
  deploymentAuthorizationDetail: {
    by: 'Alvin',
    date: '2026-12-19',
    words: '推上去部署',
    precededBy: 'ACCEPTANCE-RECORD.md, a separate decision given first.',
    covers:
      'Pushing this branch to main, which deploys planetarycommonstate.org, and running the production-applicable gates afterwards.',
    doesNotCover:
      'PRODUCTION_FROZEN. That is claimed only after G08 and G12 pass against the live site, and any major defect or freeze violation stops and rolls back instead.',
  },
  notEstablished: ['RH', 'GRH', 'PROPOSITION_47_1'],
};

writeFileSync(mvl + 'papers/mvl-v1-release-candidate.json', JSON.stringify(rc, null, 2) + '\n');
console.error(`RC fixed at ${rc.describedCommit.slice(0, 8)}; ${rc.commits.length} commits; ${served.length} served assets hashed.`);
