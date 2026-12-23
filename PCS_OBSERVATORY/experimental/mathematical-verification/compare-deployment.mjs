/* Is what the site serves what git holds?
 *
 *   node compare-deployment.mjs https://planetarycommonstate.org HEAD
 *
 * Reads every file of this release, and the main files of the other PCS
 * modules, from the site and compares each body with the commit. Status codes
 * are not trusted: this host answers 200 with the Observatory's page for a path
 * that does not exist. Cloudflare may add its own script to HTML, so that is
 * removed before comparing and reported.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const [origin, commit = 'HEAD', base = '4122d921'] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 1e9 });
let root = process.cwd();
root = git('rev-parse', '--show-toplevel').toString().trim();
const lines = (buffer) => buffer.toString().split('\n').filter(Boolean);
const MVL = 'PCS_OBSERVATORY/experimental/mathematical-verification/';
const release = lines(git('diff', '--name-only', '--diff-filter=AM', base, commit, '--', MVL, 'PCS_OBSERVATORY/lean'));
const neighbours = lines(git('ls-tree', '-r', '--name-only', commit)).filter((f) =>
  /^PCS_OBSERVATORY\/[^/]+\.(html|js|css)$/.test(f) && !/\.test\.js$/.test(f)
  || /^PCS_OBSERVATORY\/(i18n|tribute\/clay-mathematics-institute)\//.test(f)
  || /^PCS_OBSERVATORY\/experimental\/(pcs-gef|pcs-4d-layered-viewer|boundary-evolution)\/([^/]+\/)?[^/]+\.(html|mjs|css)$/.test(f)
  || /^PCS_OBSERVATORY\/scientific-cartography\/[^/]+\.(html|js|mjs|css)$/.test(f));
const INJECTED = /<script[^>]*(?:cloudflareinsights|cdn-cgi)[^>]*><\/script>|<script>\(function\(\)\{function c\(\)[\s\S]*?<\/script>/g;
const sha = (b) => createHash('sha256').update(b).digest('hex');

async function check(file) {
  const want = git('show', `${commit}:${file}`);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(`${origin}/${file.replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/')}`, { cache: 'no-store' });
      const got = Buffer.from(await response.arrayBuffer());
      if (sha(got) === sha(want)) return { file, same: true };
      if (file.endsWith('.html')) {
        const stripped = got.toString().replace(INJECTED, '');
        if (stripped.trimEnd() === want.toString().trimEnd()) return { file, same: true, injected: true };
      }
      const fallback = got.includes('http-equiv="refresh"') && got.includes('url=./PCS_OBSERVATORY/');
      return { file, same: false, why: fallback ? 'NOT SERVED (fallback page)' : `status ${response.status}, ${got.length} bytes served, ${want.length} in git` };
    } catch (error) { if (attempt === 3) return { file, same: false, why: String(error.cause?.code ?? error.message) }; }
  }
}

let failed = 0;
console.log(`${new Date().toISOString()} ${origin} against ${git('rev-parse', commit).toString().trim()}`);
for (const [name, files] of [['this release', release], ['other PCS modules', neighbours]]) {
  const queue = [...files]; const rows = [];
  await Promise.all(Array.from({ length: 12 }, async () => { while (queue.length) rows.push(await check(queue.shift())); }));
  const bad = rows.filter((r) => !r.same).sort((a, b) => a.file.localeCompare(b.file)); failed += bad.length;
  console.log(`${name}: ${rows.length - bad.length} of ${rows.length} identical to git; Cloudflare script present in ${rows.filter((r) => r.injected).map((r) => r.file).join(', ') || 'none'}`);
  for (const r of bad) console.log(`  DIFFERENT ${r.file}: ${r.why}`);
}
process.exitCode = failed ? 1 : 0;
