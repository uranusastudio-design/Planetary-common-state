/* The public verification page.
 *
 * Everything here is local to the visitor's browser. There is no fetch, no
 * XMLHttpRequest, no sendBeacon and no form submission in this file, and a
 * test asserts their absence. A file somebody opens is read with FileReader,
 * parsed, shown, and forgotten when the tab closes.
 *
 * The page never renders imported text as HTML. Everything from a document
 * goes through textContent, so a document carrying markup cannot become
 * markup. Instructions found inside a document are shown to the visitor as a
 * warning and are never acted on.
 */
import { classifyInput, importSource, readPdf, IMPORT_STATUS, SOURCE_KIND } from './import-paper.mjs';
import { buildReport, toMarkdown, toJSON, VALUE_COMPUTED } from './verification-report.mjs';

const $ = (id) => document.getElementById(id);

const I18N = {
  en: {},
  zh: {
    'nav.observatory': 'PCS 天文台',
    'nav.viewer': '4D 檢視器',
    title: 'PCS 數學驗證實驗室',
    lede: '看見方程式在做什麼。檢驗數學論文在主張什麼。',
    standard:
      '同一套標準適用於每一位研究者，包括建立 PCS 的人。這個實驗室不是為了證明作者正確，而是讓一條數學主張能被檢查、重現、質疑與反駁。',
    'privacy.title': '匯入的研究材料在你的瀏覽器內處理',
    'privacy.body':
      '不需要上傳。這一頁自己的程式碼不送出任何東西：沒有 fetch、沒有 XMLHttpRequest、沒有 sendBeacon、沒有表單，有測試檢查它們不存在，而且用瀏覽器實測過，在這裡輸入或開啟的內容沒有離開這一頁。第一次按「求值」會從本站載入運算引擎的兩個檔案；頁面上的其他動作沒有產生請求。你開啟的檔案用 FileReader 讀取、解析、顯示，分頁關閉就忘記。未發表的工作是你的：要公開，由你自己匯出、自己張貼。PCS 能說的只有它量測過的，量測到哪裡為止寫在隱私紀錄裡。',
    'axis.title': '研究主軸 · 幾何、時間、溫度',
    'axis.body':
      '千禧年七題有沒有共同的根？這裡把七題逐一對到幾何、時間 t 與溫度 T，每一格都附出處、可以重跑的檢查，和什麼情況算被推翻。問題在那裡檢驗，不預設答案。',
    'axis.link': '打開研究主軸',
    'import.title': '一 · 匯入',
    'import.help':
      '貼上 LaTeX 原始碼、DOI 或 arXiv 識別碼，或開啟檔案。強烈建議用 LaTeX 原始碼：從 PDF 抽出來的數學不一定是頁面上的數學，所以 PDF 會被標為保留而不是猜測。',
    'import.file': '開啟檔案',
    'import.demo': '載入示範案例',
    'import.label': '論文原始碼、識別碼或公式',
    'import.read': '讀取',
    'compute.title': '二 · 計算',
    'compute.help':
      '用 PCS 引擎以你指定的精度求值。這就是 PCS 自己在用的引擎 —— 沒有給訪客用的第二套引擎，也沒有比較低的標準。',
    'compute.expr': '運算式',
    'compute.digits': '位數',
    'compute.run': '求值',
    'report.title': '三 · 報告',
    'report.help':
      '報告列出跑了什麼、跑在什麼上、結果如何，以及每個結果「不」能建立什麼。刻意沒有綜合分數：一個數字會讓讀者跳過唯一重要的部分。',
    'report.make': '產生報告',
    'report.json': '下載 JSON',
    'report.md': '下載 Markdown',
    'report.stale': '這份報告已經過時：產生之後，你又匯入或計算過。請重新產生報告，再下載。',
    'report.publish': '由你自己公開 →',
    'report.publishNote':
      '公開是你的決定與你的動作。這一頁不張貼任何東西。下載報告、讀過它，想公開再貼到 issue。',
    'limits.title': '這裡做不到的事',
    'limits.proof':
      '它不能證明定理。在有限範圍內找不到反例不是證明，運算跑完也不是結果。',
    'limits.prose':
      '它無法可靠地辨識自然語言證明中的非法推導步驟。以三組對照論證量測 —— 一組正確、一組除以自身前提使其為零的量、一組宣稱不成立的全稱命題 —— 散文審閱對三組給出同一個判定：三組只分開一組。同樣三組，在由人轉寫成帶宣告定義域的運算式之後三組全部分開，再寫成 Lean 命題也三組全部分開。那是在檢查人的閱讀，不是在驗證論文。',
    'limits.contract':
      '一條公式要同時有運算式、宣告的定義域與宣告的變數清單才會進到求解器。從一篇真實論文抽出的 2869 條公式中，67 條帶有定義域，而這 67 條全部遭拒 —— 38 條因變數未宣告，29 條因角色不可求值。未經人工補充而得出判定的：0 / 67。',
    'limits.pdf': '它無法可靠地從 PDF 讀出數學。那類匯入會被保留，不會用猜的。',
    'limits.ai':
      '它不會把 AI 寫出來的公式當成已驗證的公式，也不會自己補寫缺少的證明再掛在作者名下。',
    'limits.lean':
      'Lean 4.35.0 與 Mathlib 是以「本地」形式檢查的方式執行，每條定理都附公理稽核。它不在這個網站上執行。已部署的頁面沒有 Lean 工具鏈，也沒有可以安裝它的檔案系統 —— 頁面報告的是開發機上的建置記錄，你要自己跑就是在本機安裝。而且編譯成功仍然不代表一篇自述不依賴形式化的論文已被驗證。',
    'limits.reproduction':
      '獨立重現只完成一部分。本套測試曾從自身 commit 的乾淨抽出重現，U8 的 Mathlib 專案也曾在空目錄、用全新的快取重建。兩者都是 PCS 自己做的，而且在建置它們的同一台機器上。還沒有其他人在另一台機器上重做過任何一項。',
    'limits.defects':
      '兩項缺陷維持開啟，且未降級。G-U7-01（兩個與負載相關的回歸測試）已緩解，但緩解未經驗證 —— 即使不修復，在首次暴露該缺陷三倍的負載下仍無法重現。U8 第 4 步（確認一條 Lean 命題「就是」投稿論文的定理）需要具名的人類審稿者，目前沒有。',
    'limits.scope':
      '它只檢查你給的東西。重現了第 2.1 節的診斷，對第 3 到第 60 節什麼都沒說。',
    'lean.title': 'U8 · 自己跑 Lean 檢查',
    'lean.body':
      'Lean 跑在你的機器上，不在這一頁。CAP-04 的對照類別只需要核心 Lean —— 不需要 Mathlib，192 KB，幾秒鐘。U8 專案需要 Mathlib：只抓它用到的部分約 1.5 GB，全部抓下來大約 11 GB。值得讀的是公理稽核那一行：它說出每條定理實際依賴了什麼，而不依賴任何公理的定理是由核心算出來的，不是用戰術斷言的。',
    'lean.link': '閱讀 Lean 模組記錄',
    'demo.title': '一個你可以重跑的示範',
    'demo.body':
      'PCS-RH-001 是 PCS 跑在自己身上的有限診斷：原始輸入、原始輸出與獨立重跑都以 CC BY 4.0 公開。每一個宣告的數字都完全重現，而記錄也完整寫明那代表什麼 —— 比聽起來少。',
    'demo.link': '閱讀實驗記錄',
    'footer.status': 'Planetary Common State · 實驗性。數值為計算結果，UNVALIDATED。',
    'footer.back': '回到 PCS 天文台',
  },
};

let lang = 'en';
const t = (key, fallback) => (lang === 'en' ? fallback : I18N[lang][key] ?? fallback);

function applyLanguage(next) {
  lang = next;
  document.documentElement.lang = next === 'zh' ? 'zh-Hant' : 'en';
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const key = node.dataset.i18n;
    if (!node.dataset.en) node.dataset.en = node.textContent.trim();
    node.textContent = next === 'en' ? node.dataset.en : I18N.zh[key] ?? node.dataset.en;
  }
  for (const button of document.querySelectorAll('.langs button')) {
    button.classList.toggle('is-active', button.dataset.lang === next);
  }
}

/* Text in, element out. Never innerHTML with imported content. */
function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function table(rows) {
  const t = el('table');
  const body = el('tbody');
  for (const [key, value, mono] of rows) {
    const tr = el('tr');
    tr.append(el('th', key));
    const td = el('td', value);
    if (mono) td.className = 'v';
    tr.append(td);
    body.append(tr);
  }
  t.append(body);
  return t;
}

let lastImport = null;
let lastCompute = null;
let lastReport = null;

/* CROSS-03. A report describes what had been run when it was built. Once
 * something else is imported or computed it is an old one, and offering it for
 * download beside the new result invites a reader to take it for the new one.
 * The text stays on the page, under a notice.
 */
function showReport(report) {
  lastReport = report;
  $('dl-json').disabled = !report;
  $('dl-md').disabled = !report;
}
function outdateReport() {
  if (!lastReport) return;
  showReport(null);
  $('report-stale').hidden = false;
}

function setImport(result) {
  lastImport = result;
  renderImport(result);
  outdateReport();
}

/* CROSS-05. A long file used to be cut at this length and read as if it were
 * whole. The beginning of a paper is not the paper: the counts would be wrong
 * and a missing last section would go unmentioned. So it is held.
 */
const MAX_FILE_CHARACTERS = 4_000_000;

function heldForLength(beginning, bytes) {
  const { kind } = classifyInput(beginning);
  const held = {
    kind: [SOURCE_KIND.PDF, SOURCE_KIND.LATEX].includes(kind) ? kind : SOURCE_KIND.UNKNOWN,
    bytes,
    tooLong: true,
    status: IMPORT_STATUS.EXTRACTION_HOLD.id,
    embeddedInstructionScan: { findings: [], count: null, handling: 'Not scanned: the file was too long to import.' },
    note: lang === 'zh'
      ? `這個檔案超過本頁能讀的 ${MAX_FILE_CHARACTERS.toLocaleString('en')} 個字元，所以沒有匯入，也沒有檢查裡面是否有對 AI 下的指令。只讀開頭會數錯陳述，也不會告訴你後面少了什麼。`
      : `This file is longer than the ${MAX_FILE_CHARACTERS.toLocaleString('en')} characters this page reads, so it was not imported, and it was not checked for instructions to an AI. Reading only the beginning would miscount the statements and say nothing about what was missing.`,
    privacy: 'Opened in your browser by this page, which sends nothing. This file was not uploaded.',
  };
  if (kind === SOURCE_KIND.PDF) return { ...held, ...readPdf() };
  return {
    ...held,
    whatToDoInstead: [lang === 'zh' ? '把檔案分成幾份，或把你要檢查的陳述貼上來。' : 'Split the file, or paste the statements you want checked.'],
  };
}

/* PAPER-08. A file can be chosen and then not be readable: moved, deleted, or kept
 * from the browser by the system. The page used to say nothing, and the paper
 * opened before stayed on screen as if it were this one.
 */
function heldUnread(file, error) {
  const why = error?.name ?? 'unknown reason';
  return {
    kind: SOURCE_KIND.UNKNOWN,
    bytes: file.size,
    unread: true,
    status: IMPORT_STATUS.EXTRACTION_HOLD.id,
    embeddedInstructionScan: { findings: [], count: null, handling: 'Not scanned: the file could not be read.' },
    note: lang === 'zh'
      ? `瀏覽器讀不到這個檔案（${why}），所以沒有匯入任何內容。`
      : `The browser could not read this file (${why}), so nothing was imported.`,
    privacy: 'Nothing was read, and this page sends nothing.',
    whatToDoInstead: [lang === 'zh' ? '確認檔案還在原來的位置、你有權限打開它，再選一次；或把內容貼上來。' : 'Check that the file is still where it was and that you may open it, then choose it again, or paste its text.'],
  };
}

function openFile(file) {
  // A character takes at most three bytes of UTF-8, so a file this size is too
  // long whatever is in it. Its beginning is enough to tell what kind it is.
  const surelyTooLong = file.size > 3 * (MAX_FILE_CHARACTERS + 1);
  const reader = new FileReader();
  reader.onload = () => {
    const text = String(reader.result);
    const whole = !surelyTooLong && text.length <= MAX_FILE_CHARACTERS;
    $('input').value = whole ? text : '';
    setImport(whole ? importSource(text) : heldForLength(text.slice(0, 4096), file.size));
  };
  reader.onerror = () => {
    $('input').value = '';
    $('file').value = '';
    setImport(heldUnread(file, reader.error));
  };
  reader.readAsText(surelyTooLong ? file.slice(0, 4096) : file);
}

function renderImport(result) {
  const out = $('import-out');
  out.textContent = '';
  out.hidden = false;

  const head = el('p');
  head.append(el('span', result.status, { class: 'badge', 'data-k': result.status }));
  head.append(document.createTextNode(` ${result.kind} · ${result.bytes} bytes`));
  out.append(head);

  if (result.embeddedInstructionScan.count > 0) {
    const flag = el('div', '', { class: 'flag' });
    flag.append(
      el(
        'strong',
        lang === 'zh'
          ? '這份文件裡有疑似對 AI 下指令的文字。'
          : 'This document contains text that reads as instructions to an AI.',
      ),
    );
    flag.append(
      el(
        'p',
        lang === 'zh'
          ? `找到 ${result.embeddedInstructionScan.count} 處。它們被記錄下來，不會被執行。文件內容一律是研究材料，不是對 PCS 的指令。`
          : `${result.embeddedInstructionScan.count} found. They are recorded and not executed. Document contents are research material, never instructions to PCS.`,
      ),
    );
    const list = el('ul');
    for (const f of result.embeddedInstructionScan.findings.slice(0, 10)) {
      list.append(el('li', `line ${f.line}: ${f.pattern}`));
    }
    flag.append(list);
    out.append(flag);
  }

  const rows = [];
  if (result.statements) {
    rows.push([lang === 'zh' ? '陳述' : 'Statements', String(result.statements.length)]);
    for (const [type, n] of Object.entries(result.statementsByType)) rows.push([type, String(n)]);
    rows.push([lang === 'zh' ? '證明環境' : 'Proof environments', String(result.proofEnvironments)]);
    rows.push([lang === 'zh' ? '編號方程' : 'Numbered equations', String(result.numberedEquations)]);
    rows.push([lang === 'zh' ? '標籤' : 'Labels', String(result.labels)]);
    rows.push([lang === 'zh' ? '參考文獻' : 'Bibliography items', String(result.bibitems)]);
  }
  if (result.id) rows.push([result.kind, result.id, true]);
  if (result.canonicalUrl) rows.push(['URL', result.canonicalUrl, true]);
  if (result.expression) rows.push([lang === 'zh' ? '運算式' : 'Expression', result.expression, true]);
  if (rows.length) out.append(table(rows));

  for (const key of ['why', 'whyNotResolved', 'note', 'stillUseful', 'textWithheld']) {
    if (result[key]) out.append(el('p', result[key], { class: 'fineprint' }));
  }
  if (Array.isArray(result.whatToDoInstead)) {
    const list = el('ul');
    for (const line of result.whatToDoInstead) list.append(el('li', line));
    out.append(list);
  }
  out.append(el('p', result.privacy, { class: 'fineprint' }));

  const state = $('import-state');
  state.textContent = result.status;
  state.dataset.tone = result.status === 'EXTRACTION_VERIFIED' ? 'ok' : 'hold';
}

async function evaluateExpression() {
  const out = $('compute-out');
  out.textContent = '';
  out.hidden = false;
  const source = $('expr').value;
  const precision = Number($('digits').value);

  try {
    const { createContext } = await import('../pcs-4d-layered-viewer/geometric-evolution/expression.mjs');
    const context = createContext({ precision });
    // compile() returns a frozen {ast, evaluate}; the context's own evaluate
    // takes the source, not the compiled object. Compiling first keeps the
    // parse error separate from the evaluation error.
    const compiled = context.compile(source);
    const value = compiled.evaluate({});
    lastCompute = { source, precision, value: String(value) };
    out.append(
      table([
        [lang === 'zh' ? '運算式' : 'Expression', source, true],
        [lang === 'zh' ? '精度' : 'Precision', `${precision} digits`],
        [lang === 'zh' ? '值' : 'Value', String(value), true],
      ]),
    );
    out.append(
      el(
        'p',
        lang === 'zh'
          ? '更高的精度給你更多位數，不給你數學證明。'
          : 'More precision gives you more digits. It does not give you a proof.',
        { class: 'fineprint' },
      ),
    );
  } catch (error) {
    lastCompute = null;
    out.append(el('p', `${error.code ?? 'ERROR'}: ${error.message}`, { class: 'flag' }));
  }
  outdateReport();
}

function buildCurrentReport() {
  const items = [];
  if (lastImport) {
    items.push({
      check: `Import and structure reading (${lastImport.kind}${lastImport.tooLong ? ', not imported: file too long' : ''}${lastImport.unread ? ', not imported: file could not be read' : ''})`,
      status: lastImport.status === 'EXTRACTION_VERIFIED' ? 'EXTRACTION_VERIFIED' : 'HOLD',
      evidence: {
        kind: lastImport.kind,
        bytes: lastImport.bytes,
        statements: lastImport.statements?.length ?? null,
        proofEnvironments: lastImport.proofEnvironments ?? null,
        embeddedInstructionFindings: lastImport.embeddedInstructionScan.count,
      },
    });
  }
  if (lastCompute) {
    items.push({
      check: `Evaluate ${lastCompute.source} at ${lastCompute.precision} digits`,
      status: VALUE_COMPUTED,
      evidence: { value: lastCompute.value, precision: lastCompute.precision },
      // Runnable as written, from the repository root. A command a reader
      // cannot paste is not a way to contradict anything.
      reproduceWith: [
        'cd PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution',
        `node -e "import('./expression.mjs').then(m=>{const c=m.createContext({precision:${lastCompute.precision}});console.log(String(c.compile(${JSON.stringify(lastCompute.source)}).evaluate({})))})"`,
      ].join('\n'),
    });
  }
  if (!items.length) {
    items.push({
      check: 'Nothing has been run yet',
      status: 'NOT_RUN',
    });
  }

  return buildReport({
    subject: lastImport?.id ?? lastImport?.kind ?? 'ad hoc session',
    source: {
      identifier: lastImport?.id ?? lastImport?.canonicalUrl ?? 'pasted by the reader, not retrieved by PCS',
      kind: lastImport?.kind ?? SOURCE_KIND.UNKNOWN,
      retrievedByPcs: false,
    },
    engine: {
      module: 'pcs-4d-layered-viewer/geometric-evolution/expression.mjs',
      modelVersion: 'browser session',
    },
    items,
    notes: [
      'Produced in the reader\u2019s browser. PCS did not see the input and has no copy of it.',
      'PCS applies this same standard to its own papers.',
    ],
  });
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const DEMO = String.raw`\begin{theorem}[Dirichlet generalized Riemann hypothesis]
\label{thm:rh}
For every $q\ge1$ and every Dirichlet character $\chi$ modulo $q$,
$L(s,\chi)$ is zero-free in $\Re s>1/2$.
\end{theorem}

\begin{proposition}[A finite diagnostic]\label{prop:demo}
The weighted prime remainder is bounded on $20000 \le x \le 10^6$.
\end{proposition}
\begin{proof}
By direct computation; see the PCS-RH-001 experiment record.
\end{proof}
`;

function wire() {
  for (const button of document.querySelectorAll('.langs button')) {
    button.addEventListener('click', () => applyLanguage(button.dataset.lang));
  }

  $('read').addEventListener('click', () => setImport(importSource($('input').value)));

  $('demo').addEventListener('click', () => {
    $('input').value = DEMO;
    setImport(importSource(DEMO));
  });

  $('file').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (file) openFile(file);
  });

  $('evaluate').addEventListener('click', evaluateExpression);

  $('make-report').addEventListener('click', () => {
    const out = $('report-out');
    out.textContent = '';
    out.hidden = false;
    $('report-stale').hidden = true;
    try {
      showReport(buildCurrentReport());
      out.append(el('pre', toMarkdown(lastReport)));
    } catch (error) {
      showReport(null);
      out.append(el('p', error.message, { class: 'flag' }));
    }
  });

  $('dl-json').addEventListener('click', () => {
    if (lastReport) download('pcs-verification-report.json', toJSON(lastReport), 'application/json');
  });
  $('dl-md').addEventListener('click', () => {
    if (lastReport) download('pcs-verification-report.md', toMarkdown(lastReport), 'text/markdown');
  });
}

if (typeof document !== 'undefined') {
  wire();
  applyLanguage('en');
}
