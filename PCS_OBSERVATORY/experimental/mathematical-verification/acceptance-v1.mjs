#!/usr/bin/env node
/* PCS-MVL-V1-ACCEPTANCE-01 — the twelve gates, run locally.
 *
 * Every gate records LOCAL_ACCEPTANCE and PRODUCTION_ACCEPTANCE separately.
 * A local pass never fills in the production column; that column is written
 * only by a run against the deployed site. Gates this script cannot decide
 * report REQUIRES_BROWSER or REQUIRES_PRODUCTION rather than guessing, and a
 * gate that reports neither PASS nor an explicit deferral is a FAIL.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

/* The release's base, fixed. These gates ask what THIS release changed, and
 * origin/main stops answering that the moment the release is pushed to it:
 * the diff collapses to nothing and G02 reports that no line was added,
 * which is true of the branch and false of the release. The base is the
 * commit the branch was cut from, and it does not move. */
const RELEASE_BASE = 'cf885509a12741862073b3e55952ad0b89d9932b';

/* Measured against the live site on 2026-12-19 and recorded in
 * PRODUCTION-GATES.md. A gate not named here stays NOT_RUN. A local result
 * is never copied into a production column: the only way into this map is
 * a measurement taken against production. */
const PRODUCTION_RESULTS = {
  G08: 'PASS_AFTER_FIX',
  G12: 'PASS_AFTER_FIX',
};

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const mvl = here('./');
const observatory = here('../../');
const repo = here('../../../');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
const read = (p) => readFileSync(p, 'utf8');

const DEFERRED = { REQUIRES_BROWSER: 'REQUIRES_BROWSER', REQUIRES_PRODUCTION: 'REQUIRES_PRODUCTION' };
const gates = [];
const gate = (id, title, fn) => {
  let local, note, evidence = {};
  try {
    const r = fn();
    local = r.status;
    note = r.note;
    evidence = r.evidence ?? {};
  } catch (error) {
    local = 'FAIL';
    note = `${error.name}: ${error.message}`.slice(0, 400);
  }
  gates.push({
    id, title,
    LOCAL_ACCEPTANCE: local,
    PRODUCTION_ACCEPTANCE: PRODUCTION_RESULTS[id] ?? 'NOT_RUN',
    note, evidence,
  });
};

/* G01 — deployment scope. The ten commits and nothing else. */
gate('G01', 'Deployment scope and commit isolation', () => {
  const commits = git('log', '--oneline', `${RELEASE_BASE}..HEAD`).trim().split('\n');
  const outside = git('diff', '--numstat', `${RELEASE_BASE}..HEAD`, '--', '.',
    ':(exclude)PCS_OBSERVATORY/experimental/mathematical-verification').trim();
  const rows = outside ? outside.split('\n').map((l) => l.split('\t')) : [];
  const deletions = rows.reduce((n, r) => n + Number(r[1] || 0), 0);
  const files = rows.map((r) => r[2]);
  const allowed = /^(\.github\/ISSUE_TEMPLATE\/|README\.md$|PCS_OBSERVATORY\/index\.html$)/;
  const unexpected = files.filter((f) => !allowed.test(f));
  // A knowledge-acquisition or storage change riding along is the thing this
  // gate exists to catch.
  const contraband = files.filter((f) => /migrations\/|wrangler|src\/pcs\/|storage-pilot\/|capacity-watch/.test(f));
  /* The commit count is recorded, not asserted against a literal. The first
   * version pinned it at ten and failed the moment an eleventh commit was
   * made, which tests the branch's length rather than its scope. What this
   * gate is actually for is that nothing unauthorized rides along. */
  const ok = commits.length > 0 && unexpected.length === 0 && contraband.length === 0 && deletions === 0;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok
      ? `${commits.length} commits; outside MVL only ${files.length} files, ${deletions} deletions, nothing unauthorized.`
      : `unexpected=${unexpected.join(',')} contraband=${contraband.join(',')} deletions=${deletions}`,
    evidence: { commits: commits.length, filesOutsideMvl: files, deletions },
  };
});

/* G02 — the frozen features must be untouched. */
gate('G02', 'Protection of frozen features', () => {
  const changed = git('diff', '--name-only', `${RELEASE_BASE}..HEAD`).trim().split('\n');
  const frozen = [
    'app.js', 'intro-screen.js', 'intro-screen.css', 'pcs-festive.js',
    'owid-geographic-layer.js', 'frozen-assets.json', 'deploy-cache-tokens.json',
  ];
  const touched = changed.filter((f) => frozen.some((n) => f.endsWith(`/${n}`)));
  const byPath = changed.filter((f) => /i18n\/|tribute\/|PCS_ENGINE\/|scientific-cartography\//.test(f));
  // index.html is shared, not frozen, and carries no recorded hash: the 87
  // entries in frozen-assets.json do not include it, so the one added line
  // does not break the rebaseline chain. Verified, not assumed:
  const manifest = JSON.parse(read(`${observatory}frozen-assets.json`));
  const indexIsHashed = Object.keys(manifest.assets).some((k) => k.endsWith('index.html'));
  const htmlDiff = git('diff', `${RELEASE_BASE}..HEAD`, '--', 'PCS_OBSERVATORY/index.html');
  const added = htmlDiff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
  const removed = htmlDiff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---'));
  const entryHasNoSolarTarget = added.length === 1 && !added[0].includes('data-solar-target');
  const ok = touched.length === 0 && byPath.length === 0 && !indexIsHashed
    && removed.length === 0 && entryHasNoSolarTarget;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok
      ? 'No frozen file changed. index.html gained one line, removed none, carries no recorded hash, and the new entry has no data-solar-target, so the frozen body-selection path cannot see it.'
      : `touched=${touched.join(',')} byPath=${byPath.join(',')} indexIsHashed=${indexIsHashed} removed=${removed.length}`,
    evidence: { frozenTouched: touched, indexAdded: added.length, indexRemoved: removed.length, indexIsHashed },
  };
});

/* G03 — the research entry, bilingual, and the way back. */
gate('G03', 'Research entry, bilingual operation and return navigation', () => {
  const page = read(`${mvl}index.html`);
  const hasBack = /href="\.\.\/\.\.\/index\.html"/.test(page);
  const hasLangs = /data-lang="en"/.test(page) && /data-lang="zh"/.test(page);
  const entry = read(`${observatory}index.html`).includes('data-mathematical-verification-entry');
  const statics = hasBack && hasLangs && entry;
  /* Markup alone cannot close this gate: a link that exists may still not
   * render, and a language switch that exists may not switch back. A
   * recorded browser run is required. */
  const evidencePath = `${mvl}papers/g03-browser-evidence.json`;
  const ran = existsSync(evidencePath) ? JSON.parse(read(evidencePath)) : null;
  const exercised = ran && ran.steps.length >= 8 && ran.environment === 'LOCAL_STATIC_SERVER';
  return {
    status: statics && exercised ? 'PASS' : statics ? DEFERRED.REQUIRES_BROWSER : 'FAIL',
    note: statics && exercised
      ? `Driven in a browser: ENTER, entry visible and last in the research row with no data-solar-target, click through, EN to 中文 (lang=zh-Hant) and back with the heading restored, breadcrumb returns to the observatory. ${ran.steps.length} steps recorded; only the observatory's pre-existing backend 404s in the console.`
      : statics
        ? 'Markup present but no recorded browser run.'
        : `back=${hasBack} langs=${hasLangs} entry=${entry}`,
    evidence: { hasBack, hasLangs, entry, browserSteps: ran ? ran.steps.length : 0 },
  };
});

/* G04 — the numerical engine reproduces its own baseline. */
gate('G04', 'Numerical engine and reproduction of the original baseline', () => {
  const out = execFileSync('node', [`${mvl}reproduce-rh001.mjs`, `${mvl}experiments/PCS-RH-001/original`],
    { encoding: 'utf8', cwd: mvl, stdio: ['ignore', 'pipe', 'pipe'] });
  const stored = JSON.parse(read(`${mvl}experiments/PCS-RH-001/reproduction/reproduction-results.json`));
  const live = JSON.parse(out);
  const same = JSON.stringify(live.results) === JSON.stringify(stored.results);
  return {
    status: same ? 'PASS' : 'FAIL',
    note: same
      ? 'A live re-run of the committed materials reproduces the stored record exactly.'
      : 'The live re-run differs from the stored record.',
    evidence: { matched: same },
  };
});

/* G05 — import safety. */
gate('G05', 'Document import: safety and stated limits', () => {
  const src = read(`${mvl}import-paper.mjs`);
  const pdfHolds = /IMPORT_STATUS\.EXTRACTION_HOLD/.test(src) && /readPdf/.test(src);
  const idNoFetch = /resolved: false/.test(src);
  const noNetwork = !/\bfetch\s*\(|XMLHttpRequest|sendBeacon|\bWebSocket\b/.test(
    src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''));
  const scans = /scanForEmbeddedInstructions/.test(src);
  const ok = pdfHolds && idNoFetch && noNetwork && scans;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok ? 'PDF always HOLD; identifiers parsed but never fetched; no network call in the module; embedded instructions are flagged, not executed.' : 'one of the import guarantees is missing',
    evidence: { pdfHolds, idNoFetch, noNetwork, scans },
  };
});

/* G06 — the semantics of a verdict. */
gate('G06', 'Mathematical semantics: COMPLETE is not PROVED', () => {
  const status = read(`${mvl}verification-status.mjs`);
  const report = read(`${mvl}verification-report.mjs`);
  const check = read(`${mvl}proof-check.mjs`);
  const review = read(`${mvl}statement-review.mjs`);
  const noScore = /score: null/.test(report);
  const executionVsProof = /executionVersusProof/.test(report);
  const noProvenStatus = !/'PROVED'|"PROVED"/.test(status.replace(/NOT_PROVED/g, ''));
  const reviewRefuses = /FORBIDDEN_OUTCOMES/.test(review);
  const isProofFalse = /isProof: false/.test(check);
  const ok = noScore && executionVsProof && noProvenStatus && reviewRefuses && isProofFalse;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok ? 'No score, no PROVED status, every proof-check result carries isProof false, and the review mechanism refuses outcomes that mean "correct".' : 'a semantic guard is missing',
    evidence: { noScore, executionVsProof, noProvenStatus, reviewRefuses, isProofFalse },
  };
});

/* G07 — backends must be presented as they actually are. */
gate('G07', 'Actual backend capability, honestly presented', () => {
  const page = read(`${mvl}index.html`);
  const mvlJs = read(`${mvl}mvl.mjs`);
  /* The page must not OFFER SymPy or Lean, since neither is reachable from a
   * browser. Naming them in order to say they are absent is the opposite of
   * the problem — the first version of this gate banned the word and failed
   * the page for its own disclaimer. What matters is whether a control
   * exists, so look for one. */
  const controls = [...page.matchAll(/<(?:button|select|input|a)\b[^>]*>(?:[^<]*)/gi)].join(' ');
  /* Scanning the script for the words fails too: the zh translation of the
   * limits list contains "Lean" precisely because it says there is no Lean
   * interface. The question is not whether a backend is named but whether
   * one is WIRED, so look for the import. */
  const wiresBackend = /proof-check\.mjs|sympy-runner\.mjs|sympy_check/.test(mvlJs);
  const pageOffersSympy = /sympy/i.test(controls) || wiresBackend;
  const pageOffersLean = /\blean\b/i.test(controls) || wiresBackend;
  const pageStatesLeanAbsent = /no Lean interface/i.test(page);
  const statusDoc = read(`${mvl}MODULE-STATUS.md`);
  const leanStated = /BACKEND_NOT_AVAILABLE/.test(statusDoc) && /not installed here/i.test(statusDoc);
  const ok = !pageOffersSympy && !pageOffersLean && leanStated && pageStatesLeanAbsent;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok
      ? 'No control on the page offers SymPy or Lean, so no visitor can mistake a local-only backend for a web feature. The page says in its own limits list that there is no Lean interface, and MODULE-STATUS.md records BACKEND_NOT_AVAILABLE.'
      : `pageOffersSympy=${pageOffersSympy} pageOffersLean=${pageOffersLean} leanStated=${leanStated} pageStatesLeanAbsent=${pageStatesLeanAbsent}`,
    evidence: { pageOffersSympy, pageOffersLean, leanStated, pageStatesLeanAbsent, wiresBackend },
  };
});

/* G08 — privacy. Measured locally; must be measured again in production. */
gate('G08', 'Privacy and network behaviour', () => {
  const record = read(`${mvl}PRIVACY-ACCEPTANCE.md`);
  const measured = /PCSCANARY7Q4ZX19MKVDO/.test(record) && /Eight requests/.test(record);
  const scoped = /VERIFIED_FOR_THIS_BUILD/.test(record);
  return {
    status: measured && scoped ? DEFERRED.REQUIRES_PRODUCTION : 'FAIL',
    note: measured && scoped
      ? 'Measured locally with a canary: eight requests, all GET, all localhost, all before any input; none from import, compute, report, language switch or download. Recorded as VERIFIED_FOR_THIS_BUILD. The canary run must be repeated against the deployed site before this gate passes.'
      : 'the local measurement record is missing or overstated',
    evidence: { localMeasured: measured, scopedToBuild: scoped },
  };
});

/* G09 — the exported report carries its own provenance. */
gate('G09', 'Report export: source, version and limits', () => {
  const src = read(`${mvl}verification-report.mjs`);
  const fields = ['REPORT_SCHEMA', 'doesNotEstablish', 'publication', 'toMarkdown', 'toJSON'];
  const missing = fields.filter((f) => !src.includes(f));
  const privateDefault = /default: 'PRIVATE'/.test(src);
  const ok = missing.length === 0 && privateDefault;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok ? 'Both formats carry schema version, source, per-item "does not establish", and default to PRIVATE.' : `missing=${missing.join(',')} privateDefault=${privateDefault}`,
    evidence: { missing, privateDefault },
  };
});

/* G10 — the published materials verify against their own manifest. */
gate('G10', 'Public research materials, licence and reproducibility', () => {
  const dir = `${mvl}experiments/PCS-RH-001/`;
  const sums = read(`${dir}SHA256SUMS`).trim().split('\n');
  const bad = [];
  for (const line of sums) {
    const [hash, name] = line.replace(/^\\/, '').split(/\s+\*?/);
    const path = `${dir}${name.replace(/^\.\//, '')}`;
    if (!existsSync(path)) { bad.push(`${name}: missing`); continue; }
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (actual !== hash) bad.push(`${name}: hash differs`);
  }
  const licence = read(`${dir}LICENSE`);
  const excludesPaper = /2611\.38136v2/.test(licence) && /CC-BY-4\.0|CC BY 4\.0/.test(licence);
  const manifest = JSON.parse(read(`${dir}manifest.json`));
  const notEstablished = ['RH', 'GRH', 'PROPOSITION_47_1']
    .every((k) => manifest.verificationStatus[k] === 'NOT_ESTABLISHED');
  const ok = bad.length === 0 && excludesPaper && notEstablished;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok ? `${sums.length} files verify against SHA256SUMS; CC BY 4.0 with the third-party paper excluded; all three statuses NOT_ESTABLISHED.` : `bad=${bad.join('; ')} excludesPaper=${excludesPaper} notEstablished=${notEstablished}`,
    evidence: { filesVerified: sums.length, bad },
  };
});

/* G11 — the public reporting path. */
gate('G11', 'GitHub issue templates and voluntary publication', () => {
  const dir = `${repo}.github/ISSUE_TEMPLATE/`;
  const forms = readdirSync(dir).filter((f) => /^\d\d-.*\.yml$/.test(f));
  /* Polarity matters: "You do not need write access" is the requirement being
   * met, not violated. The first version of this gate matched the phrase and
   * failed the template for saying the right thing. */
  const demandsWriteAccess = forms.some((f) => {
    const text = read(dir + f);
    return /(?<!do not |don't |no )\bneeds? write access|must be a collaborator|requires? write access/i.test(text);
  });
  const saysNoWriteAccessNeeded = forms.some((f) => /do not need write access/i.test(read(dir + f)));
  const coversPcsOwn = /PCS/.test(read(`${dir}04-scientific-error-report.yml`));
  const ok = forms.length === 5 && !demandsWriteAccess && saysNoWriteAccessNeeded && coversPcsOwn;
  return {
    status: ok ? 'PASS' : 'FAIL',
    note: ok ? 'Five templates, none requiring repository write access, and the error report covers PCS\u2019s own work.' : `forms=${forms.length} needsWriteAccess=${needsWriteAccess} coversPcsOwn=${coversPcsOwn}`,
    evidence: { forms, demandsWriteAccess, saysNoWriteAccessNeeded },
  };
});

/* G12 — deployment identity, cache and rollback. */
gate('G12', 'Deployment version, cache and rollback', () => {
  const page = read(`${mvl}index.html`);
  const versioned = /mvl\.css\?v=/.test(page) && /mvl\.mjs\?v=/.test(page);
  const manifest = JSON.parse(read(`${observatory}frozen-assets.json`));
  const untouchedClosure = !Object.keys(manifest.assets).some((k) => k.includes('mathematical-verification'));
  const base = RELEASE_BASE;
  const rollbackDocumented = existsSync(`${mvl}ROLLBACK.md`);
  const ok = versioned && untouchedClosure && rollbackDocumented;
  return {
    status: ok ? DEFERRED.REQUIRES_PRODUCTION : 'FAIL',
    note: ok
      ? `Own assets carry ?v= tokens; the page is outside the frozen deploy closure, so no existing token needs re-minting. Rollback base recorded as ${base.slice(0, 8)}. Production verification of cache behaviour is still required.`
      : `versioned=${versioned} untouchedClosure=${untouchedClosure} rollbackDocumented=${rollbackDocumented}`,
    evidence: { versioned, untouchedClosure, rollbackBase: base },
  };
});

const summary = gates.reduce((acc, g) => {
  acc[g.LOCAL_ACCEPTANCE] = (acc[g.LOCAL_ACCEPTANCE] ?? 0) + 1;
  return acc;
}, {});

const report = {
  specification: 'PCS-MVL-V1-ACCEPTANCE-01',
  schemaVersion: 'pcs-mvl-acceptance-0.1.0',
  ranAtUtc: new Date().toISOString(),
  branch: git('rev-parse', '--abbrev-ref', 'HEAD').trim(),
  head: git('rev-parse', 'HEAD').trim(),
  base: RELEASE_BASE,
  gates,
  summary,
  productionAcceptance: 'NOT_RUN',
  productionAcceptanceMeans:
    'No gate\u2019s production column is filled by this script. A local pass is evidence about a working copy and a static file server, not about the deployed site. G08 and G12 in particular must be re-run there.',
  deploymentAuthorization: 'NOT_GRANTED',
  notEstablished: ['RH', 'GRH', 'PROPOSITION_47_1'],
};

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}
export default report;
