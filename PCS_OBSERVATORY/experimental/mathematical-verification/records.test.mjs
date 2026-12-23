/* CROSS-06 and CROSS-07 · what the records say must match what is true now.
 *
 * Records are kept as written, so they contain statuses that no longer hold.
 * That is only safe if the reader is told. Here: one page holds the current
 * statuses, every other record is dated and points to it, and a status that has
 * been superseded may stand only under such a mark.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { DOMAIN, extractFormulas } from './formulas.mjs';

const HERE = new URL('./', import.meta.url);
const DELIVERY = 'PCS-MVL-V2-FINAL-DELIVERY/';
const read = (name) => readFileSync(new URL(name, HERE), 'utf8');
const names = readdirSync(HERE).filter((f) => f.endsWith('.md'));
const CURRENT = 'PCS-MVL-CURRENT-STATUS.md';
const MARK = /^> \*\*Record of 2026-12-\d\d\.\*\* .*`PCS-MVL-CURRENT-STATUS\.md`\.$/m;
const statuses = (text) => [...text.matchAll(/^[>\s]*([A-Z][A-Z0-9_-]+)\s+=\s+([A-Z_]+)/gm)].map((m) => [m[1], m[2]]);
const now = Object.fromEntries(statuses(read(CURRENT)));

test('the scientific limits stand on the current page, and were not upgraded', () => {
  assert.equal(now.SCIENTIFIC_CAPABILITY, 'PARTIALLY_DEMONSTRATED');
  assert.equal(now.ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE, 'FAIL');
  assert.equal(now['G-U7-01'], 'OPEN');
  assert.equal(now.U8_STEP_4, 'NOT_COMPLETE');
  const page = read(CURRENT);
  assert.match(page, /\| CAP-02 \| `PARTIALLY_DEMONSTRATED` \|.*\*\*0 of 67\*\*/);
  assert.match(page, /\| CAP-04 \| `PARTIALLY_DEMONSTRATED` \|.*\*\*FAIL\*\*/);
  assert.match(page, /\| CAP-05 \| `PARTIALLY_DEMONSTRATED` \|/);
  assert.match(page, /\| full proof of a paper in prose \| `NOT_ESTABLISHED` \|/);
  assert.match(page, /U9 and V3 have not been started/);
});

test('every record is either named as in force or carries its date and a pointer', () => {
  const page = read(CURRENT);
  const inForce = names.filter((n) => n === CURRENT || page.includes(`\`${n}\``));
  assert.ok(inForce.length >= 10 && inForce.length < names.length / 2, `${inForce.length} in force`);
  for (const name of names) {
    const marked = MARK.test(read(name).split('\n').slice(0, 5).join('\n'));
    assert.notEqual(marked, inForce.includes(name), `${name}: ${marked ? 'marked, but listed as in force' : 'neither marked nor listed'}`);
  }
  for (const [, name] of page.matchAll(/`((?:PCS|PRIVACY|ROLLBACK|README|CHANGELOG|MODULE)[^`]*\.md)`/g)) {
    assert.ok(existsSync(new URL(name, HERE)), `the page names ${name}, which is not there`);
  }
});

test('a superseded status stands only below a mark that says so', () => {
  let seen = 0;
  for (const name of [...names, ...readdirSync(new URL(DELIVERY, HERE)).filter((f) => f.endsWith('.md')).map((f) => DELIVERY + f)]) {
    const text = read(name);
    for (const [key, value] of statuses(text)) {
      if (!(key in now) || now[key] === value) continue;
      seen += 1;
      const before = text.slice(0, text.search(new RegExp(`${key}\\s+=\\s+${value}\\b`)));
      assert.match(before, /Record of 2026|Amendment \d|PCS-MVL-CURRENT-STATUS/, `${name}: ${key} = ${value}, now ${now[key]}`);
    }
  }
  assert.ok(seen > 0, 'the history does hold superseded statuses; finding none means this looked at nothing');
});

test('the newest amendment of the freeze record agrees with the current page', () => {
  const newest = read('PCS-MVL-V2-FREEZE-RECORD-01.md').split(/^> \*\*Amendment /m)[1];
  const said = statuses(newest);
  assert.ok(said.length > 0);
  for (const [key, value] of said) if (key in now) assert.equal(value, now[key], key);
});

test('CROSS-06: the first production failure is described as far as it was observed', () => {
  const record = read('PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md');
  const amendment = record.indexOf('Amendment 1 · 2026-12-24 (CROSS-06)');
  const claim = record.indexOf('The browser had received the old module.');
  assert.ok(amendment > 0 && claim > amendment, 'the correction stands before the sentence it corrects, and the sentence is kept');
  assert.match(record.slice(amendment, claim).replace(/\n> ?/g, ' '), /What was not recorded: the bytes that browser received/);
  // The measurement the text rests on is still there and says what is quoted.
  const compare = read('u4-reopen-g-rel-01/raw/production/attempt-1/compare.out');
  assert.match(compare, /2026-12-22T20:29:24/);
  assert.match(compare, /259 of 378 identical/);
});

test('CROSS-07: a domain read from the words around a formula is a guess, and is called one', () => {
  const [formula] = extractFormulas('For x sufficiently large we have \\[ x + 1 = 2 \\]');
  assert.notEqual(formula.domain, DOMAIN.UNSPECIFIED, 'the extractor does fill a domain in from context');
  for (const name of [CURRENT, 'CHANGELOG.md', `${DELIVERY}14-public-input-contract.md`, `${DELIVERY}15-user-guide.md`]) {
    assert.match(read(name).replace(/\s+/g, ' '), /guess(ed)? (it )?from (nearby words|words near)/, name);
  }
});

test('no record says that macOS or Linux can never hold a memory limit without a correction', () => {
  for (const name of names) {
    const text = read(name);
    if (!/完全無法設定|完全設不起來|remain refused on this platform/.test(text)) continue;
    assert.match(text, /更正 · 2026-12-24|Corrected 2026-12-24/, name);
  }
});

test('every SHA256SUMS in the laboratory matches the files beside it', () => {
  const lists = readdirSync(HERE, { recursive: true }).filter((f) => f.endsWith('SHA256SUMS'));
  assert.ok(lists.length >= 12, `${lists.length} lists`);
  const wrong = []; let files = 0;
  for (const list of lists) for (const line of read(list).trim().split('\n')) {
    const [, hash, name] = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line) ?? assert.fail(`${list}: ${line}`);
    const file = new URL(name, new URL(list, HERE)); files += 1;
    if (!existsSync(file) || createHash('sha256').update(readFileSync(file)).digest('hex') !== hash) wrong.push(`${list}: ${name}`);
  }
  assert.ok(files >= 250, `${files} files`);
  assert.deepEqual(wrong, []);
});
