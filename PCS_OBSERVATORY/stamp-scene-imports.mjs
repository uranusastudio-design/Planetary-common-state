#!/usr/bin/env node
/**
 * Stamp the primitive scene's import closure with the deploy token.
 *
 * The `?v=` chain used to cover only the entry points: index.html names the
 * token on pcs-primitive-scene.js, and the scene then imported its forty-six
 * siblings by bare path. Cloudflare serves these with
 * `cache-control: public, max-age=14400`, so inside four hours a returning
 * visitor fetches the new scene and keeps the old modules — and a scene that
 * imports a name its cached sibling does not export throws at load and draws
 * nothing at all.
 *
 * That is not a stale picture, it is a blank stage with a clean console
 * nowhere a test can see it. So the token goes on every import inside the
 * closure, and `scene-import-tokens.test.mjs` fails if one is missing or
 * carries a different token from the manifest.
 *
 *     node stamp-scene-imports.mjs <token>
 *
 * Run it whenever the token is minted, before the hashes are recorded.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const IMPORT = /from\s+"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g;
export const ROOT_MODULE = "pcs-primitive-scene.js";

/** Every module the scene reaches, by static relative import. */
export function sceneClosure(root = ROOT_MODULE, read = (f) => readFileSync(f, "utf8")) {
  const seen = new Set();
  const queue = [root];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file)) continue;
    seen.add(file);
    const body = read(file);
    for (const m of body.matchAll(IMPORT)) if (!seen.has(m[1])) queue.push(m[1]);
  }
  return [...seen].sort();
}

/** Import sites inside the closure that do not carry `token`. */
export function unstamped(token, closure = sceneClosure()) {
  const bad = [];
  const inside = new Set(closure);
  for (const file of closure) {
    const body = readFileSync(file, "utf8");
    for (const m of body.matchAll(/from\s+"\.\/([A-Za-z0-9._-]+\.js)(\?v=[A-Za-z0-9._-]+)?"/g)) {
      if (!inside.has(m[1])) continue;
      if (m[2] !== `?v=${token}`) bad.push(`${file} → ${m[1]}${m[2] ?? ""}`);
    }
  }
  return bad;
}

export function stamp(token, closure = sceneClosure()) {
  const inside = new Set(closure);
  let changed = 0;
  for (const file of closure) {
    const before = readFileSync(file, "utf8");
    const after = before.replace(
      /from(\s+)"\.\/([A-Za-z0-9._-]+\.js)(?:\?v=[A-Za-z0-9._-]+)?"/g,
      (whole, gap, target) => (inside.has(target) ? `from${gap}"./${target}?v=${token}"` : whole),
    );
    if (after !== before) { writeFileSync(file, after); changed += 1; }
  }
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.argv[2];
  if (!token) { console.error("usage: node stamp-scene-imports.mjs <token>"); process.exit(2); }
  const closure = sceneClosure();
  const changed = stamp(token, closure);
  console.log(`${closure.length} modules in the closure, ${changed} rewritten for ${token}`);
  const left = unstamped(token, closure);
  if (left.length > 0) { console.error("still unstamped:\n" + left.join("\n")); process.exit(1); }
}
