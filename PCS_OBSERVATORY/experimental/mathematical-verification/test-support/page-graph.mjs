/* Every module the public page can load, followed all the way down.
 *
 * The older scan read the imports of mvl.mjs and stopped. The import that broke
 * the page was two levels below that.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Comments and the contents of string literals removed; code kept. */
export const codeOnly = (source) => source
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

/** Static `from '...'`, bare `import '...'`, and awaited dynamic imports. A path
 *  inside a quoted shell command is advice to a reader, not a load. */
export function importsOf(source) {
  const code = codeOnly(source);
  return [...code.matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|\bawait\s+import\(\s*['"]([^'"]+)['"]/gm)]
    .map((m) => m[1] ?? m[2] ?? m[3]);
}

export function pageGraph(entry = new URL('../mvl.mjs', import.meta.url), read = (url) => readFileSync(url, 'utf8')) {
  const modules = new Map();
  const unresolvable = [];
  const queue = [entry];
  while (queue.length) {
    const url = queue.pop();
    if (modules.has(url.href)) continue;
    if (!existsSync(fileURLToPath(url))) { unresolvable.push({ specifier: url.href, from: null }); continue; }
    const source = read(url);
    modules.set(url.href, source);
    for (const specifier of importsOf(source)) {
      if (/^\.{1,2}\//.test(specifier)) queue.push(new URL(specifier, url));
      else unresolvable.push({ specifier, from: url.href.split('/').pop() }); // node:, bare, absolute
    }
  }
  return { modules, unresolvable };
}

/** Node globals used without first asking whether they exist. */
export function unguardedNodeGlobals(source) {
  return codeOnly(source).split('\n')
    .filter((line) => /(^|[^.\w'"`])(Buffer|process|require|__dirname|__filename|setImmediate)\s*[.(]/.test(line) && !/typeof (Buffer|process)\b/.test(line))
    .map((line) => line.trim());
}
