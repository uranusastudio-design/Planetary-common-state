/* The PCS Formula Library: shows data.json, and lets a visitor put numbers into a formula. Nothing is sent anywhere.
 * What was checked, and where, was decided before by the library's own programs. A visitor's numbers never change a mark. */
import { attempt } from './calc.mjs?v=lib-3';

/** an equation written with Chinese punctuation, for the English page */
const WIDE = { '，': ', ', '：': ': ', '；': '; ', '、': ', ', '。': '. ', '（': ' (', '）': ')' };
export const latin = (s) => s.replace(/\s*([，：；、。（）])\s*/g, (_, c) => WIDE[c]).trim();

/** data.json keeps places in English; the Chinese page says the page or chapter in Chinese. */
export const place = (s, lang) => (lang === 'zh' ? s.replace(/, PDF page (\d+)$/, '，PDF 第 $1 頁').replace(/, chapter ([^,]+)$/, '，第 $1 章') : s);
export const TIERS = { en: ['Basic', 'Intermediate', 'Advanced', 'Deep'], zh: ['基礎', '進階', '高級', '高深'] };
export const CHECKS = {
  DERIVED: ['derived from other formulas', '由其他公式算出來'],
  REARRANGED: ['only rearranged from another formula: not an independent check', '只是移項，不算獨立驗證'],
  IDENTITY: ['an identity, confirmed by symbolic computation', '恆等式，符號計算確認'],
  INSTANCES: ['examples were put in and agree', '代入例子驗過'],
  NUMERIC: ['both sides computed as numbers and compared', '兩邊各自算出數值來比對'],
  COMPUTED: ['a calculation written for it', '為它寫的專用計算'],
  UNITS_ONLY: ['units only: a law or a definition, nothing was derived', '只核對單位：這是定律或定義，沒有推導'],
  NOTHING: ['a definition in pure numbers: there was nothing to check', '純數字的定義，沒有可以核對的東西'],
  MODEL: ['the model was run', '模型實際跑過'],
};
export const MARKS = {
  PASSED: ['✓', ['Passed', '通過'], ['computed, it agrees, and the version with a deliberate mistake was caught', '算過，相符，而且抓得到故意寫錯的版本']],
  EXAMPLES: ['◐', ['Examples agree', '例子相符'], ['only examples were computed; the general statement was not decided', '只算了例子，不能說整句話成立']],
  OPEN: ['○', ['Not decided', '還不能判定'], ['only units or a rearrangement were checked', '只核對過單位，或只是移項']],
  FAILED: ['✕', ['Not passed', '未通過'], ['a check did not agree', '有一項檢驗不相符']],
};
export const PLACES = {
  EQUATION: ['the numbered equation was found there', '已在原文找到這一條'],
  PAGE: ['the page was read; it may be written differently there', '已讀過那一頁，寫法可能不同'],
  SECTION: ['chapter only; the line was not looked up', '只到章節，那一行還沒核對'],
};
const WORDS = {
  observatory: ['PCS Observatory', 'PCS 觀測站'],
  laboratory: ['Mathematical Verification', '數學檢驗實驗室'],
  title: ['PCS Formula Library', 'PCS 公式庫'],
  how: ['A program gives every mark, not a person. Anything that does not pass stays in the list and is marked. Mistakes found while the list was being written were corrected before it was published. The checks ran on our side. For ${n} formulas you can put in your own numbers here, and your browser works them out.',
    '每個標記都由程式決定，不看人的喜好。沒有通過的也留在清單裡，照樣標出來；編寫時算出不符的，公開前已先改正。檢驗是在我們這邊跑的。其中 ${n} 條可以在這裡代入你自己的數字，由你的瀏覽器計算。'],
  limits: ['“Passed” is not a proof of a theorem. It holds for the numbers and the range that were computed. Some entries belong to the same subjects as the Millennium problems. None of them says whether a problem is solved.',
    '「通過」不是定理的證明，只對算過的數值和範圍有效。有些條目和千禧年難題同一個領域，但沒有一條能說明難題是否解決。'],
  search: ['Search a name, a field or a code', '搜尋名稱、領域或代號'],
  kinds: [['Formulas and models', 'Formulas', 'Models'], ['公式和模型', '公式', '模型']],
  origins: [['Original and new', 'Original', 'New'], ['原有和新增', '原有', '新增']],
  allTiers: ['All levels', '四級全部'], allFields: ['All fields', '全部領域'],
  states: [['Everything', 'You can try numbers', 'No source yet'], ['不限', '可以代數字試算', '待補出處']],
  tryIt: ['Try your own numbers', '代數字試算'], reset: ['Start again', '重設'],
  leaveBlank: ['leave blank to compute it', '留空就會算出來'], left: ['Left side', '左邊'], right: ['Right side', '右邊'],
  FITS: ['✓ These numbers fit', '✓ 這組數字相符'], DOES_NOT_FIT: ['✕ These numbers do not fit', '✕ 這組數字不相符'], roundedFit: ['to the digits you wrote', '到你填的位數為止'],
  off: ['they differ by', '相差'], lost: ['Digits cancel here. Reliable digits, about', '計算時位數互相抵消，可靠的位數大約只有'],
  MISSING: ['Fill in', '還要填'], NOT_A_NUMBER: ['This is not a number', '這格不是數字'], NO_VALUE: ['There is no real value for these numbers.', '這組數字算不出實數。'],
  whole: ['should be a whole number', '應該是整數'], positive: ['was checked for positive numbers only', '只驗過正數'], outside: ['was checked only from', '只驗過的範圍是'],
  onlyThese: ['This is about these numbers only. It does not change the mark above.', '這只說明這一組數字，不會改變上面的標記。'],
  allMarks: ['All marks', '全部標記'],
  total: ['Total', '合計'], more: ['Show 100 more', '再顯示 100 條'], none: ['Nothing matches.', '沒有符合的條目。'],
  check: ['Check', '檢驗'], range: ['Checked for', '驗過的範圍'], given: ['Starting from', '前提'], source: ['Source', '出處'],
  noSource: ['none found yet', '還沒找到'], record: ['the original record', '原紀錄'], same: ['Same as', '同一件事'], note: ['Note', '說明'],
  symbols: ['Symbols', '符號'], parameters: ['Parameters', '參數'], result: ['Result', '結果'], limit: ['Holds for', '適用範圍'],
  got: ['computed', '算出'], expected: ['expected', '應為'], models: ['Models', '模型'],
  sources: ['Sources and their licences', '來源與授權'],
  newer: ['newer edition', '新版頁面'],
  sourcesNote: ['Only formulas, our own words and places in the sources are kept here, no text of a source.', '這裡只放公式、我們自己的說明和位置，沒有放任何來源的原文。'],
  failed: ['The list could not be loaded. Please reload the page.', '清單沒有載入，請重新整理。'],
};
export const say = (key, lang) => { const w = WORDS[key]; return w[lang === 'zh' ? 1 : 0]; };
export const nameOf = (x, lang) => (lang === 'zh' ? (x.k === 'f' && x.o ? `${x.f}：${x.z}` : x.z) : (x.k === 'f' && x.o ? `${x.F}: ${x.e}` : x.e));
export const number = (v) => (typeof v !== 'number' ? String(v) : Number.isInteger(v) && Math.abs(v) < 1e6 ? String(v) : v !== 0 && (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3) ? v.toExponential(4) : String(+v.toPrecision(6)));

export function select(entries, { q = '', k = '', o = '', t = '', f = '', s = '', j = '' } = {}) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((x) => (!k || x.k === k) && (o === '' || x.o === +o) && (t === '' || x.t === +t) && (!f || x.F === f)
    && (!s || (s === 'try' ? Boolean(x.q) : x.l === 'NEEDS_SOURCE')) && (!j || x.j === j)
    && words.every((w) => `${x.z} ${x.e} ${x.i} ${x.f} ${x.F}`.toLowerCase().includes(w)));
}
export const sorted = (entries) => [...entries].sort((a, b) => a.o - b.o || a.k.localeCompare(b.k) || a.t - b.t || a.F.localeCompare(b.F));
export const counts = (entries) => [['f', 0], ['f', 1], ['m', 0], ['m', 1]].map(([k, o]) => [k, o, [0, 1, 2, 3].map((t) => entries.filter((x) => x.k === k && x.o === o && x.t === t).length)]);

/* which numbers lie outside what was checked: a warning, not a refusal */
export function warnings(domain, value) {
  const [kind, lo, hi] = domain.split(' ');
  if (kind === 'n' && !Number.isInteger(value)) return 'whole';
  if (lo !== undefined && (value < +lo || value > +hi)) return 'outside';
  return kind === '+' && value <= 0 ? 'positive' : null;
}

function start() {
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, props = {}) => { const e = Object.assign(document.createElement(tag), props); if (text != null) e.textContent = text; return e; };
  const PAGE = 100;
  let lang = /^zh/i.test(navigator.language) ? 'zh' : 'en';
  let data = null;
  let shown = PAGE;
  const w = (key) => say(key, lang);

  function card(x) {
    const box = el('article', null, { id: x.i });
    const head = el('div', null, { className: 'head' });
    const L = lang === 'zh' ? 1 : 0;
    head.append(el('h3', nameOf(x, lang)), el('span', `${MARKS[x.j][0]} ${MARKS[x.j][1][L]}`, { className: `mark ${x.j}`, title: MARKS[x.j][2][L] }), el('span', TIERS[lang][x.t], { className: `tag t${x.t}` }), el('span', w('origins')[x.o + 1], { className: 'tag' }), el('a', x.i, { className: 'tag', href: `#${x.i}` }));
    const eq = el('div', x.m ? null : lang === 'en' ? latin(x.X || x.x) : x.x, { className: x.m ? 'eq' : 'eq text', tabIndex: 0 });
    if (x.m) eq.innerHTML = x.m; // typeset by our own program, from our own file
    const facts = el('dl');
    const row = (label, value) => { if (value) facts.append(el('dt', label), el('dd', value)); };
    row(w('check'), CHECKS[x.c][lang === 'zh' ? 1 : 0]);
    if (x.w && x.w.includes('≤')) row(w('range'), x.w);
    row(w('given'), x.g);
    for (const r of x.R ?? []) row(w('result'), L ? `${r[0]}：${w('got')} ${number(r[1])}，${w('expected')} ${number(r[2])}` : `${r[3]}: ${w('got')} ${number(r[1])}, ${w('expected')} ${number(r[2])}`);
    row(x.k === 'm' ? w('limit') : w('note'), L ? x.n : x.N ?? x.n);
    if (x.r) row(w('same'), x.r);
    if (x.k === 'f') row(w('source'), x.l === 'NEEDS_SOURCE' ? w('noSource') : x.l === 'IN_RECORD' ? w('record') : `${place(x.s, lang)} · ${PLACES[x.l][lang === 'zh' ? 1 : 0]}`);
    box.append(head, eq, facts);
    if (x.v?.length) {
      const more = el('details');
      const unit = (u) => (u && u !== '1' ? ` ${u}` : '');
      const list = x.v.map((v) => (x.k === 'm' ? `${v[L]} = ${number(v[2])}${unit(v[3])}` : `${v[5]}${L ? '：' : ': '}${v[L ? 1 : 3]}${v[2] && v[2] !== '1' ? (L ? `（${v[2]}）` : ` (${v[2]})`) : ''}`));
      more.append(el('summary', w(x.k === 'm' ? 'parameters' : 'symbols')), el('p', list.join(L ? '；' : '; ')));
      box.append(more);
    }
    if (x.q) {
      const calc = el('details', null, { className: 'try' }); calc.append(el('summary', w('tryIt')));
      calc.addEventListener('toggle', () => { if (calc.open && calc.children.length === 1) calc.append(bench(x)); });
      box.append(calc);
    }
    return box;
  }

  function bench(x) {
    const L = lang === 'zh' ? 1 : 0; const { q } = x; const desk = el('div'); const grid = el('div', null, { className: 'desk' }); const inputs = {};
    const about = Object.fromEntries(x.v.map((v) => [v[0], v]));
    for (const k of [...(q.one ? [q.L] : []), ...Object.keys(q.d)]) {
      const v = about[k]; const label = el('label'); const input = el('input', null, { type: 'text', inputMode: 'text', autocomplete: 'off', spellcheck: false, value: k in q.d ? String(q.d[k]) : '', placeholder: k in q.d ? '' : w('leaveBlank') });
      label.append(el('span', `${v[5]}${L ? '：' : ': '}${v[L ? 1 : 3]}${v[2] !== '1' ? ` (${v[2]})` : ''}`), input, el('small')); inputs[k] = input; grid.append(label);
    }
    const out = el('div', null, { className: 'answer' }); out.setAttribute('role', 'status'); const reset = el('button', w('reset'), { type: 'button' });
    const show = (v) => (v !== 0 && (Math.abs(v) >= 1e7 || Math.abs(v) < 1e-4) ? v.toExponential(9).replace(/\.?0+e/, 'e') : String(+v.toPrecision(10)));
    const run = () => {
      const texts = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])); const a = attempt(q, texts); const lines = [];
      for (const [k, i] of Object.entries(inputs)) {
        const n = i.value.trim() ? attempt({ L: 0, r: '=', R: k, d: { [k]: 0 } }, { [k]: i.value }) : null; const d = about[k][4]; const what = n?.state === 'NOT_A_NUMBER' ? 'NOT_A_NUMBER' : n && Number.isFinite(n.R) ? warnings(d, n.R) : null;
        i.parentElement.lastChild.textContent = what ? `${w(what)}${what === 'outside' ? ` ${d.split(' ').slice(1).join(L ? ' 到 ' : ' to ')}` : ''}` : ''; i.setAttribute('aria-invalid', String(what === 'NOT_A_NUMBER'));
      }
      if (a.state === 'MISSING') lines.push(el('p', `${w('MISSING')} ${about[a.at][5]}`));
      else if (a.state === 'NO_VALUE') lines.push(el('p', w('NO_VALUE')));
      else if (a.state !== 'NOT_A_NUMBER') {
        if (a.state === 'VALUE') lines.push(el('p', `${about[q.L][5]} = ${show(a.R)}${about[q.L][2] !== '1' ? ` ${about[q.L][2]}` : ''}`, { className: 'value' }));
        else {
          lines.push(el('p', `${w('left')} ${show(a.L)}  ${{ '=': '|', '<=': '≤', '>=': '≥' }[q.r]}  ${w('right')} ${show(a.R)}`, { className: 'value' }));
          const gap = a.state === 'DOES_NOT_FIT' && q.r === '=' ? `${L ? '，' : '; '}${w('off')} ${a.off * 100 < 0.001 ? (a.off * 100).toExponential(1) : +(a.off * 100).toPrecision(3)}%` : '';
          lines.push(el('p', `${w(a.state)}${a.rounded ? `${L ? '，' : ' '}${w('roundedFit')}` : ''}${gap}`, { className: a.state }));
        }
        if (a.digits < 6 && a.L !== 0 && a.R !== 0) lines.push(el('p', `${w('lost')} ${a.digits}`));
        lines.push(el('small', w('onlyThese')));
      }
      out.replaceChildren(...lines);
    };
    grid.addEventListener('input', run); reset.addEventListener('click', () => { for (const [k, i] of Object.entries(inputs)) i.value = k in q.d ? String(q.d[k]) : ''; run(); });
    desk.append(grid, out, reset); run(); return desk;
  }

  const filters = () => Object.fromEntries(['q', 'j', 'k', 'o', 't', 'f', 's'].map((id) => [id, $(id).value]));
  function draw() {
    const found = select(data.entries, filters());
    const out = document.createDocumentFragment();
    let last = '';
    for (const x of found.slice(0, shown)) {
      const title = [w('kinds')[x.k === 'f' ? 1 : 2], w('origins')[x.o + 1], TIERS[lang][x.t]].join(' · ');
      if (title !== last) { out.append(el('h2', title)); last = title; }
      out.append(card(x));
    }
    $('list').replaceChildren(found.length ? out : el('p', w('none')));
    $('count').textContent = found.length.toLocaleString('en');
    $('more').hidden = found.length <= shown;
  }

  function frame() {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = w('title');
    for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = w(e.dataset.i18n).replace('${n}', data ? data.entries.filter((x) => x.q).length.toLocaleString('en') : '…');
    for (const b of document.querySelectorAll('[data-lang]')) { b.classList.toggle('is-active', b.dataset.lang === lang); b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); }
    $('q').placeholder = w('search'); $('more').textContent = w('more');
    if (!data) return;
    const N = counts(data.entries);
    const sum = (row) => row.reduce((a, b) => a + b, 0);
    const formulas = sum(N[0][2]) + sum(N[1][2]); const models = sum(N[2][2]) + sum(N[3][2]);
    $('lede').textContent = lang === 'zh' ? `公式 ${formulas.toLocaleString('en')} 條，模型 ${models} 個，每條都由程式檢驗並標記結果。` : `${formulas.toLocaleString('en')} formulas and ${models} models. Each is checked by a program and marked.`;
    const head = el('tr'); head.append(el('th'), ...TIERS[lang].map((t, i) => el('th', t, { className: `t${i}`, scope: 'col' })), el('th', w('total'), { scope: 'col' }));
    $('summary').replaceChildren(head, ...N.map(([k, o, row]) => { const r = el('tr'); r.append(el('th', `${w('kinds')[k === 'f' ? 1 : 2]} · ${w('origins')[o + 1]}`, { scope: 'row' }), ...row.map((n) => el('td', n.toLocaleString('en'))), el('td', sum(row).toLocaleString('en'))); return r; }));
    const fill = (id, options, label) => { const old = $(id).value; $(id).replaceChildren(...options.map(([v, t]) => new Option(t, v))); $(id).value = old; if ($(id).selectedIndex < 0) $(id).selectedIndex = 0; $(id).setAttribute('aria-label', label); };
    fill('k', [['', w('kinds')[0]], ['f', w('kinds')[1]], ['m', w('kinds')[2]]], w('kinds')[0]);
    fill('o', [['', w('origins')[0]], ['0', w('origins')[1]], ['1', w('origins')[2]]], w('origins')[0]);
    fill('t', [['', w('allTiers')], ...TIERS[lang].map((t, i) => [String(i), t])], w('allTiers'));
    const fields = new Map(); for (const x of data.entries) { const f = fields.get(x.F) ?? { name: lang === 'zh' ? x.f : x.F, n: 0 }; f.n += 1; fields.set(x.F, f); }
    fill('f', [['', w('allFields')], ...[...fields].sort((a, b) => a[1].name.localeCompare(b[1].name, lang === 'zh' ? 'zh-Hant' : 'en')).map(([v, f]) => [v, `${f.name} (${f.n})`])], w('allFields'));
    fill('s', [['', w('states')[0]], ['try', w('states')[1]], ['source', w('states')[2]]], w('states')[0]);
    const L = lang === 'zh' ? 1 : 0; const per = Object.keys(MARKS).map((m) => [m, data.entries.filter((x) => x.j === m).length]);
    fill('j', [['', w('allMarks')], ...per.map(([m, n]) => [m, `${MARKS[m][0]} ${MARKS[m][1][L]} (${n.toLocaleString('en')})`])], w('allMarks'));
    $('marks').replaceChildren(...per.map(([m, n]) => { const li = el('li'); const b = el('button', null, { type: 'button', className: `mark ${m}` }); b.append(el('strong', n.toLocaleString('en')), document.createTextNode(` ${MARKS[m][0]} ${MARKS[m][1][L]}`)); b.addEventListener('click', () => { $('j').value = m; shown = PAGE; draw(); $('filters').scrollIntoView(); }); li.append(b, el('span', MARKS[m][2][L])); return li; }));
    $('q').setAttribute('aria-label', w('search'));
    $('sources').replaceChildren(...data.sources.map((s) => { const li = el('li'); const url = Array.isArray(s.u) ? s.u[0] : s.u; li.append(/^https?:/.test(url ?? '') ? el('a', s.t, { href: url, rel: 'noopener' }) : el('span', s.t), document.createTextNode(` ${[s.p, s.l].filter(Boolean).join(' · ')}`)); if (s.u2) li.append(' · ', el('a', w('newer'), { href: s.u2, rel: 'noopener' })); return li; }));
  }

  function toHash() {
    const x = data.entries.find((e) => e.i === decodeURIComponent(location.hash.slice(1)));
    if (!x) return;
    if (!document.getElementById(x.i)) { for (const id of ['j', 'k', 'o', 't', 'f', 's']) $(id).value = ''; $('q').value = x.i; shown = PAGE; draw(); }
    document.getElementById(x.i)?.scrollIntoView();
  }

  for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => { lang = b.dataset.lang; frame(); if (data) draw(); });
  for (const id of ['q', 'j', 'k', 'o', 't', 'f', 's']) $(id).addEventListener('input', () => { shown = PAGE; if (data) draw(); });
  $('filters').addEventListener('submit', (e) => e.preventDefault());
  $('more').addEventListener('click', () => { shown += PAGE; draw(); });
  addEventListener('hashchange', () => data && toHash());
  frame();
  fetch('./data.json?v=lib-3').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { data = { ...d, entries: sorted(d.entries) }; frame(); draw(); toHash(); })
    .catch(() => { $('list').replaceChildren(el('p', w('failed'))); });
}
if (typeof document !== 'undefined') start();
