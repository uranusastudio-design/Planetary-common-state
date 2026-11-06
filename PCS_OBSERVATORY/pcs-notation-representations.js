/**
 * pcs-notation-representations.js — 同一條式子的幾種寫法
 *
 * PCS-TEST-001 跑出來的事,而且第一次診斷是錯的,所以先把它寫對:
 *
 *   高斯定律、法拉第定律**在 canonical bundle 裡**(PHY-F-00006/7/8),
 *   召回卻一個候選都沒給。當時我寫成「召回用了未正規化的 LaTeX」。
 *   那是錯的 —— `pcs-candidate-retrieval.js` 一直都有呼叫 normaliseNotation。
 *
 *   真正的原因是兩邊正規化**到不同的表示法**:
 *
 *     bundle    div E = rho/epsilon0      curl E = -dB/dt      div B = 0
 *     文章      \nabla \cdot \mathbf{E}   \nabla \times ...    \nabla \cdot \mathbf{B}
 *     正規化後  ∇*e=ρ/ε_0                 ∇×e=-∂b/∂t           ∇*b=0
 *
 *   `∇` 與 `div` 是同一個算子的兩種寫法,而符號集合的交集是 0,左邊主符號
 *   一個是 `∇` 一個是 `d`。兩種寫法永遠碰不到面。
 *
 * 所以這個模組產生同一條式子的幾種**表面寫法**,讓召回與搜尋各自去試,
 * 而不是逼所有人先同意一種寫法。
 *
 * 三條界線,因為這個模組很容易被誤用成「比對器」:
 *
 *   1. **它只服務召回與搜尋,不服務裁定。** `compare()` 永遠拿原始字串比,
 *      六種判定一個都沒有被動到。多一種寫法只會讓更多候選被**看到**,
 *      不會讓任何一對變得更等價。
 *   2. **原始式子一律保留**,而且是每個回傳物件的第一個欄位。下游要記錄的
 *      是使用者寫的那一條,不是 PCS 改寫過的那一條。
 *   3. **證據等級不因此改變。** 用 ASCII 寫法去搜到一篇論文,拿到的仍然是
 *      bibliographic metadata,仍然 `confirmsFormulaInSource: false`。
 *      換一種查詢字串不會把書目變成公式確認。
 */

import { normaliseNotation } from "./pcs-formula-normalization.js";

const freeze = Object.freeze;

export const REPRESENTATION = freeze({
  ORIGINAL: "ORIGINAL",
  NORMALISED: "NORMALISED",
  ASCII_OPERATORS: "ASCII_OPERATORS",
  SEARCH_PHRASE: "SEARCH_PHRASE",
});

/**
 * Unicode 算子 → ASCII 字詞。
 *
 * 只處理**算子與希臘字母的拼法**,不動結構:不重排、不約分、不化簡。
 * 每一條都是一個拼法對照,跟 normaliseNotation 的自我約束一樣 ——
 * 任何一步數學動作混進來,這個模組就變成一個偽裝成格式化的比對器。
 *
 * 順序有意義:`∇·` 與 `∇×` 必須在單獨的 `∇` 之前,否則 div 會先被吃成 nabla。
 */
const ASCII_SPELLINGS = freeze([
  [/∇\s*×/g, "curl "],
  [/∇\s*\./g, "div "],
  [/∇\s*\*/g, "div "],
  [/∇/g, "grad "],
  [/∂/g, "d"],
  [/ε/g, "epsilon"], [/ρ/g, "rho"], [/μ/g, "mu"], [/ν/g, "nu"],
  [/σ/g, "sigma"], [/ω/g, "omega"], [/θ/g, "theta"], [/φ/g, "phi"],
  [/π/g, "pi"], [/λ/g, "lambda"], [/α/g, "alpha"], [/β/g, "beta"],
  [/γ/g, "gamma"], [/κ/g, "kappa"], [/ψ/g, "psi"], [/Λ/g, "Lambda"],
  [/ℏ/g, "hbar"],
]);

/** 搜尋用的字詞,盡量像人會打進搜尋框的東西。 */
const SEARCH_SPELLINGS = freeze([
  [/∇\s*\*/g, "divergence of "],
  [/∇\s*×/g, "curl of "],
  [/∇\s*\./g, "divergence of "],
  [/∇/g, "gradient of "],
  [/∂/g, "partial derivative "],
  [/\^/g, " to the power "],
  [/\//g, " over "],
  [/=/g, " equals "],
]);

const applyAll = (text, table) => table.reduce((s, [re, to]) => s.replace(re, to), text);
const squash = (s) => s.replace(/\s+/g, " ").trim();

/**
 * 向量算子要在 normaliseNotation 之前先定下來。
 *
 * `normaliseNotation` 把 `\cdot` 與 `\times` **都**映成 `*`。對純量乘法那沒有
 * 問題,對向量微積分有:`∇·`(散度)與 `∇×`(旋度)是兩個不同的算子,
 * 壓成同一個符號之後,法拉第定律會被寫成散度。第一版這個模組就是這樣錯的,
 * 由測試抓到。
 *
 * 所以這裡從**原始字串**認算子,換成一個 normaliseNotation 不會再動的標記,
 * 再交給它處理其餘的拼法。沒有改 normaliseNotation —— 它是比對器的核心,
 * 動它等於動全 repo 的判定。
 */
const VECTOR_OPERATORS = freeze([
  [/\\nabla\s*\\cdot/g, "∇·"],
  [/\\nabla\s*\\times/g, "∇×"],
  [/∇\s*·/g, "∇·"],
  [/∇\s*×/g, "∇×"],
]);

const DIV = "∇·";
const CURL = "∇×";

function withVectorOperators(expression) {
  // 先把算子換成一個 ASCII 佔位,讓 normaliseNotation 原樣帶過去。
  const marked = applyAll(String(expression), VECTOR_OPERATORS)
    .replace(new RegExp(DIV, "g"), " pcsdivop ")
    .replace(new RegExp(CURL, "g"), " pcscurlop ");
  return normaliseNotation(marked);
}

/** 同一條式子的 ASCII 算子寫法:`\nabla \cdot \mathbf{B} = 0` → `div b=0`。 */
export function asciiOperators(expression) {
  const normalised = withVectorOperators(expression)
    .replace(/pcsdivop/g, "div ")
    .replace(/pcscurlop/g, "curl ");
  return squash(applyAll(normalised, ASCII_SPELLINGS));
}

/**
 * 比對用的鍵:去掉空白與下標底線,轉小寫。顯示用的字串原樣保留。
 *
 * 底線也去掉,是因為 bundle 寫 `epsilon0`,LaTeX 正規化後是 `epsilon_0` ——
 * 下標記號是拼法,不是數學。代價是 `a_b` 與 `ab` 會被視為同一個鍵,而後者
 * 可能是乘積。這個代價是**刻意接受**的,因為這個鍵只用在召回:
 * 「召回寬、裁定嚴」是這套東西既有的規矩,而 `compare()` 永遠拿原始字串跑。
 */
const key = (s) => String(s).replace(/[\s_]+/g, "").toLowerCase();

/**
 * 給搜尋引擎看的字串。
 *
 * OpenAlex 搜的是標題與摘要,不是公式。把 `\nabla \cdot \mathbf{B} = 0` 原樣
 * 送過去,搜到的是零;送「divergence of b equals 0」也不會好到哪裡去 ——
 * 真正有用的是**上下文**。所以這個函式產生的是一個可讀的片語,由呼叫端
 * 與 context 併在一起用,而不是拿來當唯一的查詢。
 */
export function searchPhrase(expression) {
  const normalised = withVectorOperators(expression)
    .replace(/pcsdivop/g, " divergence of ")
    .replace(/pcscurlop/g, " curl of ");
  return squash(applyAll(normalised, SEARCH_SPELLINGS));
}

/**
 * 一條式子的全部寫法,去重後回傳。
 *
 * 第一個永遠是原始式子。順序即優先序:召回逐個試,第一個達標的就夠了,
 * 但每個候選都會記下**是哪一種寫法對上的**,因為「要換個寫法才找得到」
 * 本身就是一件該被看見的事。
 */
export function representationsOf(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    return freeze([]);
  }
  const seen = new Set();
  const out = [];
  const add = (kind, form) => {
    const value = squash(form);
    if (!value || seen.has(key(value))) return;
    seen.add(key(value));
    out.push(freeze({ kind, form: value }));
  };
  add(REPRESENTATION.ORIGINAL, expression);
  add(REPRESENTATION.NORMALISED, normaliseNotation(expression));
  add(REPRESENTATION.ASCII_OPERATORS, asciiOperators(expression));
  return freeze(out);
}

/**
 * 兩條式子有沒有任何一組寫法對得上。
 *
 * 回傳的是**召回用的線索**,不是判定。`matched: true` 的意思只有一個:
 * 「這兩條值得放在一起給人看」。它不說它們相同,也不說它們等價 ——
 * 那是 `compare()` 的事,而 compare 永遠拿原始字串跑。
 */
export function sharedRepresentation(a, b) {
  const left = representationsOf(a);
  const right = new Map(representationsOf(b).map((r) => [key(r.form), r.kind]));
  for (const r of left) {
    const hit = right.get(key(r.form));
    if (hit) {
      return freeze({
        matched: true,
        via: freeze({ mine: r.kind, theirs: hit }),
        form: r.form,
        recallIsNotEquivalence: true,
      });
    }
  }
  return freeze({ matched: false, via: null, form: null, recallIsNotEquivalence: true });
}
