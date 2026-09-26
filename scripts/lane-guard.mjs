/**
 * scripts/lane-guard.mjs — check what a push is about to change before it goes.
 *
 * Two agents share this repository on separate lanes: deep space, and paper
 * upload with figure generation. The lanes have never overlapped, but "has not
 * happened yet" is not a safeguard, so this states the boundary in a form that
 * can fail.
 *
 * It also refuses any file over Cloudflare Pages' 25 MiB per-file limit that
 * is not excluded from upload. That is not hypothetical: it is what broke the
 * production build, and it broke it at push time with no warning.
 *
 *   node scripts/lane-guard.mjs [--lane figures|deep-space] [--base origin/main] [--head HEAD]
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

const PAGES_FILE_LIMIT = 25 * 1024 * 1024;

const LANES = {
  // Shared semantic authority (human decision D9). The semantic admission
  // contract sits between every producer and every renderer, so it belongs to
  // no pipeline lane: a change here from the figures or deep-space lane is
  // reported as foreign and must be made deliberately with --lane semantic-core.
  // Ownership rules: PCS_OBSERVATORY/semantic-core/OWNERSHIP.md.
  "semantic-core": [
    /^PCS_OBSERVATORY\/semantic-core\//,
    /^PCS_OBSERVATORY\/pcs-semantic-[^/]*\.test\.mjs$/,
    /^PCS_SEMANTIC_[A-Z0-9_]+\.md$/,
  ],
  "deep-space": [
    /^PCS_OBSERVATORY\/DEEP_SPACE_/,
    /^PCS_OBSERVATORY\/assets\/deep-space\//,
    /^PCS_OBSERVATORY\/scripts\/deep-space\//,
    /^PCS_OBSERVATORY\/(deep-space|milky-way|cosmic-web|celestial-bodies|compact-transient|canonical-object-search|unified-object-card|comet-catalog|astronomical-)/,
  ],
  figures: [
    /^PCS_OBSERVATORY\/(KAKEYA_RAIN_|PHASE_L_)/,
    /^PCS_OBSERVATORY\/pcs-(kakeya-rain|phenomenon-geometry-library|phenomenon-views|phenomenon-matching|mathematical-sketch|geometry-primitives|geometry-svg|geometry-verbs|geometry-3d|representation-binding|figure-pipeline|source-classification|visual-levels)/,
    /^PCS_OBSERVATORY\/pcs-(structural-scientific-figures|math-structure-schema|math-relation-extraction|matrix-layout-reconstruction|figure-evidence-validator)/,
    /^PCS_OBSERVATORY\/(phase-l-|PHASE_L_)/,
    /^PCS_OBSERVATORY\/pcs-(formula-|figure-decision|licensed-figure)/,
    /^PCS_OBSERVATORY\/scripts\/(phase-l-|canonical-formula-loader|render-geometry-sketches|figure-pipeline-report|generate-renderer-capabilities)/,
    /^PCS_OBSERVATORY\/(canonical-formula-loader|formula-interface-contract)/,
    /^PCS_OBSERVATORY\/data\/canonical-formulas\//,
    /^PCS_OBSERVATORY\/pcs-(math-structure-bridge|evidence-panel|math-profile)/,
    /^PCS_OBSERVATORY\/(renderer-capability-drift|mathematical-representation|pipeline-figures-panel|geometry-2d-freeze|projection-decoupling)/,
    /^PCS_OBSERVATORY\/pcs-(primitive-|math-renderer-3d)/,
    /^PCS_OBSERVATORY\/(primitive-|renderer-hidpi)/,
  ],
};

/**
 * Explicit cross-lane interfaces. A file listed here still belongs to its lane, but a change to it is
 * permitted from every lane the interface names — and only while the file itself declares the interface
 * (its `marker` must be present at the pushed revision). An interface is a contract written in the code,
 * not an exemption: remove the marker and the file is foreign again.
 */
const INTERFACES = {
  // Phase 3B: semantic-core decides admission; the figures lane draws. The renderer entry points read an
  // ADMITTED admission token (semantic-core/pcs-representation-admission.js) and never decide it.
  "admitted-representation": {
    lanes: ["semantic-core", "figures"],
    marker: "@pcs-interface admitted-representation",
    contract: "semantic-core → admitted representation (admission token) → figures/render. The renderer draws only ADMITTED tokens; it never decides admission, and semantic-core never draws.",
    files: [
      /^PCS_OBSERVATORY\/pcs-primitive-scene\.js$/,
      /^PCS_OBSERVATORY\/pcs-structural-scientific-figures-view\.js$/,
      /^PCS_OBSERVATORY\/pcs-primitive-scene\.test\.mjs$/,
      /^PCS_OBSERVATORY\/pcs-evidence-panel\.test\.mjs$/,
    ],
  },
};

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const lane = arg("lane", "figures");
const base = arg("base", "origin/main");
const head = arg("head", "HEAD");
if (!LANES[lane]) {
  console.error(`Unknown lane "${lane}". Known lanes: ${Object.keys(LANES).join(", ")}`);
  process.exit(2);
}

// `git ls-files` over this repository returns well past Node's default 1 MiB
// capture buffer, so every run of this guard died with ENOBUFS before it
// checked anything. A guard that always throws is worse than no guard: the
// push goes ahead and the crash reads as a tooling problem rather than as the
// check not having run.
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).trim();
const changed = git("diff", "--name-only", `${base}...${head}`).split("\n").filter(Boolean);
// Untracked files are part of what a push will carry once they are added, and
// the guard was blind to them: a brand new file in the wrong lane reported
// nothing at all until after it had been committed.
const untracked = git("ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean);
for (const file of untracked) if (!changed.includes(file)) changed.push(file);

const laneOf = (file) => {
  for (const [name, patterns] of Object.entries(LANES)) {
    if (patterns.some((p) => p.test(file))) return name;
  }
  return "shared";
};

const ignored = existsSync(".assetsignore")
  ? new Set(readFileSync(".assetsignore", "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")))
  : new Set();

const foreign = [];
const shared = [];
const oversized = [];
const viaInterface = [];

/** The interface that permits this lane to change `file`, if the file declares it at `head`. */
function interfaceFor(file) {
  for (const [name, i] of Object.entries(INTERFACES)) {
    if (!i.lanes.includes(lane) || !i.files.some((p) => p.test(file))) continue;
    let content = "";
    try { content = git("show", `${head}:${file}`); } catch { try { content = readFileSync(file, "utf8"); } catch { content = ""; } }
    if (content.includes(i.marker)) return name;
  }
  return null;
}

for (const file of changed) {
  const owner = laneOf(file);
  if (owner !== lane && owner !== "shared") {
    const via = interfaceFor(file);
    if (via) viaInterface.push({ file, owner, via });
    else foreign.push({ file, owner });
  }
  if (owner === "shared") shared.push(file);
}

// Size is checked across the whole tree, not just this diff: a build breaks on
// whatever is present, regardless of who last touched it.
for (const file of git("ls-files").split("\n").filter(Boolean)) {
  if (ignored.has(file)) continue;
  let size;
  try { size = statSync(file).size; } catch { continue; }
  if (size > PAGES_FILE_LIMIT) oversized.push({ file, size, owner: laneOf(file) });
}

const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

console.log(`lane: ${lane}   base: ${base}..${head}   files changed: ${changed.length}`);

if (foreign.length) {
  console.log(`\nFiles outside your lane (${foreign.length}):`);
  for (const f of foreign) console.log(`  [${f.owner}] ${f.file}`);
}

if (viaInterface.length) {
  console.log(`\nCross-lane interface files, permitted (${viaInterface.length}):`);
  for (const f of viaInterface) console.log(`  [${f.owner} ↔ ${lane} via ${f.via}] ${f.file}`);
}

if (shared.length) {
  console.log(`\nShared files, owned by neither lane (${shared.length}). Coordinate before pushing:`);
  for (const f of shared) console.log(`  ${f}`);
}

if (oversized.length) {
  console.log(`\nOver Cloudflare Pages' ${mb(PAGES_FILE_LIMIT)} per-file limit and not in .assetsignore (${oversized.length}):`);
  for (const f of oversized) console.log(`  ${mb(f.size).padStart(9)}  [${f.owner}]  ${f.file}`);
  console.log("  A Pages build fails on these. Excluding one the app fetches at runtime\n  trades a failed build for a silent 404, so shard it or move it behind a Worker.");
}

const blocking = foreign.length + oversized.length;
if (blocking === 0 && shared.length === 0) console.log("\nClear: nothing outside this lane, nothing over the size limit.");
process.exit(blocking > 0 ? 1 : 0);
