/**
 * PCS · the words people read.
 *
 * Alvin's correction, and it was right: the screens were showing enum names.
 * USER_ASSERTED, NOT_EXTRACTED, FORMALIZATION_UNCONFIRMED — those are
 * identifiers for a program, and putting them in front of a reader made the
 * tools unreadable to the people they are for.
 *
 * The distinctions do not change. Not one of them is dropped or softened.
 * What changes is that each one now has a sentence.
 *
 * Three layers, and they do not mix:
 *
 *   zh    the sentence Alvin reads
 *   en    a plain-English sentence for readers who do not read Chinese —
 *         a sentence, not the enum
 *   code  the identifier, which stays in data- attributes and in exported
 *         JSON so provenance survives and GPT's rulings still line up
 *
 * The rule the guard test enforces: no code may appear on a screen without
 * an entry here. A tool that invents a state and forgets to say it in words
 * fails the suite rather than shipping a machine word to a person.
 */

const freeze = Object.freeze;

export const HUMAN_WORDS_SPEC = freeze({
  id: "HUMAN_WORDS",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition:
    "every state a page displays has a Chinese sentence and an English sentence, "
    + "and the enum appears only in data attributes and exports",
  does_not_imply: freeze([
    "a readable label changes what the state means",
    "a softer sentence is a weaker boundary",
  ]),
});

/**
 * One entry per state.
 *
 * `note` is the second line — whose limit this is, or what it does not mean.
 * It is part of the sentence, not decoration: several of these states exist
 * precisely so a reader does not mistake PCS's limit for a fact about their
 * work.
 */
const W = (zh, en, noteZh = null, noteEn = null) => freeze({ zh, en, noteZh, noteEn });

export const WORDS = freeze({
  /* ---- Formula Explorer · the nine named states ---- */
  EMPTY_INPUT: W(
    "還沒有輸入", "Nothing entered yet",
    "空白不是錯誤,也沒有查詢任何東西", "An empty box is not an error, and nothing was looked up",
  ),
  PARSE_FAILED: W(
    "這段 PCS 讀不懂", "PCS could not read this",
    "讀不懂是 PCS 的能力,不是你打錯", "That is PCS's limit, not a mistake in what you typed",
  ),
  STRUCTURE_READ: W(
    "讀懂了結構", "The structure was read",
    null, null,
  ),
  NO_DICTIONARY_MATCH: W(
    /*
     * Alvin read the old wording as "PCS does not know F = ma". It never
     * meant that — it is about the drawing dictionary, which is a different
     * question from whether the formula is known. The label now says which
     * dictionary it is talking about.
     */
    "PCS 畫不出這個式子的圖", "PCS has no way to draw this formula",
    "這是「能不能畫」,不是「認不認得」· 字典裡沒有需要這種結構的圖元",
    "This is about drawing, not about recognition: no primitive in the shape dictionary needs this structure",
  ),
  CORPUS_NOT_CONNECTED: W(
    "還沒辦法查「這是不是已知的公式」", "PCS cannot yet check whether this is a known formula",
    "參考語料還沒接上這條路 · 既不是有、也不是沒有",
    "The reference corpus is not wired to this path — the answer is neither yes nor no",
  ),
  CORPUS_MATCH: W(
    "這是一條已知的公式", "This is a formula on record",
    "名字和出處在下面 · 形對上不代表你要問的就是它,而且沒有人檢查過這條引用",
    "The name and the citation are below; a matching form is not proof you meant that entry, and nobody has checked the citation",
  ),
  CORPUS_AMBIGUOUS: W(
    "同一個寫法對應到不只一條", "This written form belongs to more than one entry",
    "PCS 不替你選", "PCS does not choose between them",
  ),
  NO_CORPUS_MATCH: W(
    "查過了,參考語料裡沒有這一條", "Checked: the reference corpus has no such entry",
    "語料是刻意小的 · 不在裡面不代表那不是成立的數學",
    "The corpus is small on purpose; absence is not a verdict on the mathematics",
  ),
  UNSUPPORTED_RELATION: W(
    "這是一句問題,不是一條式子", "This is a question, not a relation",
    "沒有可解析的符號結構 · PCS 這一層只讀式子",
    "There is no symbolic structure to read; this layer reads relations only",
  ),
  CONDITIONS_NOT_STATED: W(
    "沒有寫出適用條件", "No applicable conditions were stated",
    "PCS 不會替它補", "PCS will not supply them",
  ),
  NOT_FORMALIZED: W(
    "還沒送去做形式驗證", "Not sent for formal verification",
    "Lean 的驗證器存在,這條路還沒接上去", "The Lean verifier exists; this path is not connected to it",
  ),

  /* ---- Paper Analysis ---- */
  USER_ASSERTED: W(
    "這段文字是你貼的", "You pasted this text",
    "PCS 沒有打開過這篇論文", "PCS has not opened the paper",
  ),
  EXTRACTED: W(
    "這段是從論文裡讀出來的", "This was read out of the paper",
    null, null,
  ),
  NOT_EXTRACTED: W(
    "PCS 沒有從論文裡讀出任何東西", "PCS read nothing out of the paper",
    null, null,
  ),
  NOT_SETTLED: W(
    "還不能說這篇論文有沒有講這件事", "Whether the paper says this is not settled",
    "沒有抽取,就沒有可判定的來源歸因 · 這是 PCS 的狀態,不是論文的問題",
    "Without extraction there is nothing to attribute; that is PCS's state, not the paper's",
  ),
  NEGATED: W("這句話是否定的", "This sentence is negative", null, null),
  AFFIRMED: W("這句話是肯定的", "This sentence is affirmative", null, null),
  CONJECTURED: W("作者說這是猜想", "The authors call this a conjecture", null, null),
  HEDGED: W("作者用了保留的講法", "The authors hedge this", null, null),
  CONDITIONAL: W("這是有條件的說法", "This is stated conditionally", null, null),
  ASSERTED: W("作者直接這樣說", "The authors state this plainly", null, null),
  UNDETERMINED: W(
    "文本沒說", "The text does not say",
    "沒說的就留著不猜", "What it does not say is left undetermined, not guessed",
  ),
  AUTHORS: W("作者自己的話", "The authors' own words", null, null),
  QUOTED: W("引用別人的話", "Quoted from someone else", null, null),
  BODY: W("內文", "Body text", null, null),
  NOT_APPLICABLE: W(
    "這個問題在這裡不適用", "The question does not apply here",
    "PCS 沒有畫出任何東西,所以沒有完整性可判",
    "PCS drew nothing, so there is no integrity to judge",
  ),

  /* ---- MPLI ---- */
  GENERIC_OPERATOR_DIAGRAM: W(
    "這是一般的算符圖", "This is a generic operator diagram",
    "還不是論文裡那種帶電弦圖 —— 那兩篇原文還沒讀過",
    "Not the charged-string diagrams from the papers — those have not been read",
  ),
  RULE_VERIFIED_TRANSFORMATION: W(
    "這一步照規則驗過了", "This step was checked against a rule",
    "驗過一步,不等於證明了那條關係", "One checked step is not a proof of the relation",
  ),
  PROVEN_EQUIVALENCE: W(
    "有完整的等價證明", "A complete equivalence proof exists",
    null, null,
  ),
  STRUCTURAL_ANALOGY: W("只是結構上像", "Structurally similar only", null, null),
  UNVERIFIED_CANDIDATE: W("候選,還沒驗", "A candidate, not yet verified", null, null),
  UNSUPPORTED_REPRESENTATION: W(
    "超出目前能表示的範圍", "Beyond what this language can represent", null, null,
  ),
  RULE_BLOCKED: W(
    "這條規則還不能用", "This rule cannot be used yet",
    "原文還沒讀過 · 有引用不等於那條規則被該文獻支持",
    "The source has not been read; a citation is not proof the rule is supported",
  ),
  PATTERN_DOES_NOT_MATCH: W(
    "這個位置沒有可以套用的樣式", "The pattern is not present here",
    "畫面沒有改變,因為什麼都沒有發生", "Nothing on screen changed, because nothing happened",
  ),
  PHASE_OMITTED: W(
    "這條規則漏掉了一個相位", "The rule omits a phase factor",
    "漏掉它,這個改寫就是錯的", "Dropping it would make the rewrite false",
  ),

  /* ---- Lean ---- */
  ALGEBRAICALLY_VERIFIED: W(
    "PCS 自己用精確算術驗過", "Checked by PCS's own exact arithmetic", null, null,
  ),
  LEAN_CHECKED: W(
    "Lean 驗過,而且有人確認過定理就是那個主張",
    "Lean checked it, and a person confirmed the theorem is the claim",
    null, null,
  ),
  LEAN_REJECTED: W("Lean 不接受", "Lean rejected it", null, null),
  FORMALIZATION_UNCONFIRMED: W(
    "Lean 編譯通過了,但還沒有人確認這個定理就是你要問的那件事",
    "Lean compiled it, but nobody has confirmed the theorem is the claim you asked about",
    "編譯成功不是「那個主張被證明了」",
    "A successful compilation is not the original claim being proved",
  ),
  UNSUPPORTED: W(
    "超出目前支援的範圍", "Outside what is supported", null, null,
  ),

  /* ---- the shapes PCS can read in an expression ---- */
  EQUALITY: W("有等號", "an equals sign", null, null),
  PRODUCT: W("有相乘", "a product", null, null),
  SUM: W("有相加", "a sum", null, null),
  DIFFERENCE: W("有相減", "a difference", null, null),
  QUOTIENT: W("有相除", "a quotient", null, null),
  PARTIAL_DERIVATIVE: W("有偏微分", "a partial derivative", null, null),
  ANTISYMMETRIC_DERIVATIVE_PAIR: W("有反對稱的微分對", "an antisymmetric pair of derivatives", null, null),
  COMMUTATOR: W("有對易子", "a commutator", null, null),
  INDEXED_SYMBOL: W("有帶指標的量", "a symbol carrying an index", null, null),
  TWO_INDEX_OBJECT: W("有帶兩個指標的量", "an object with two indices", null, null),
  CONSTANT_FACTOR: W("有常數因子", "a constant factor", null, null),
  CONDITIONAL_QUESTION: W("是一句條件問句", "a conditional question", null, null),

  /* ---- how precisely a citation points ---- */
  EXACT: W(
    "精確定位", "Exact locator",
    "指到頁、節或文章編號 · 但定位精準不等於有人核對過",
    "Points to a page, section or article number; precision is not review",
  ),
  CHAPTER: W(
    "章節級定位", "Chapter-level locator",
    "只指到章 · 尚待逐頁核對",
    "Points to a chapter only; not yet checked page by page",
  ),

  /* ---- the four drawings the dictionary can offer ---- */
  VECTOR_FIELD: W("向量場", "a vector field", null, null),
  VECTOR: W("向量", "a vector", null, null),
  SURFACE: W("曲面", "a surface", null, null),
  TRAJECTORY: W("軌跡", "a trajectory", null, null),

  /* ---- where an expression came from ---- */
  USER_PROVIDED_EXPRESSION: W(
    "你自己輸入的式子", "An expression you typed",
    "這條路沒有來源文件", "There is no source document on this path",
  ),
  SOURCE_BOUND_EXPRESSION: W(
    "來自一篇指名的論文", "From a named paper", null, null,
  ),
  DICTIONARY_SPECIMEN: W(
    "來自字典裡的標本", "From a dictionary specimen",
    "標本不是來源 · 標本的數值不取自任何論文",
    "A specimen is not a source; its values come from no paper",
  ),

  /* ---- the checks a formula inspection could not make ---- */
  SYMBOL_DEFINED: W("符號有沒有被定義", "Whether the symbols are defined", null, null),
  ASSUMPTION_STATED: W("假設有沒有寫出來", "Whether the assumptions are stated", null, null),
  CONDITION_STATED: W("適用條件有沒有寫出來", "Whether the conditions are stated", null, null),
  DERIVATION_STEP: W("推導的每一步", "Each step of the derivation", null, null),
  DIMENSIONS: W("量綱對不對", "Whether the dimensions agree", null, null),

  /* ---- a Lean result the reader produced on their own machine ---- */
  USER_REPORTED_PASS: W(
    "你回報:在你的機器上通過了", "You reported: it passed on your machine",
    "這是你回報的通過 · 不是 PCS 驗過,也不是原本那個數學命題被證明了",
    "This is a pass you reported — not PCS-verified, and not the original claim proved",
  ),
  USER_REPORTED_FAIL: W(
    "你回報:沒有通過", "You reported: it did not pass",
    "沒通過不代表那個數學是錯的 · 可能是形式化寫錯了",
    "Not passing is not the mathematics being wrong; the formalization may be",
  ),
  RESULT_UNVERIFIED: W(
    "這份回報沒辦法判讀", "This report cannot be read",
    "缺少版本資訊,PCS 無法說是哪一套工具鏈跑出來的",
    "Without the versions, PCS cannot say which toolchain produced it",
  ),
  SOURCE_ALIGNMENT_PENDING: W(
    "還沒有人確認這個定理就是那個問題",
    "Nobody has confirmed the theorem is the question",
    "編譯器答的是檔案裡寫的定理 · 它是不是你要問的那件事,要人去讀兩邊",
    "The compiler answers the theorems in the file; whether they are your question needs a person to read both",
  ),

  /* ---- what a capability or an entry point can do today ---- */
  AVAILABLE: W("可以用", "Available", null, null),
  PENDING: W(
    "還不能用", "Not available yet",
    "擋在一個還沒裁定的問題上", "Waiting on a ruling that has not been made",
  ),
  CAPABILITY_UNSUPPORTED: W(
    "不支援", "Not supported",
    "不是還沒做 · 是目前做不到", "Not merely unbuilt — it cannot be done as things stand",
  ),
});

/** Is there a sentence for this code? */
export const hasWords = (code) => Object.hasOwn(WORDS, code);

/**
 * The sentence for a code.
 *
 * Throws on an unknown code rather than falling back to the code itself,
 * because a silent fallback is exactly how an enum reaches a screen.
 */
export function words(code) {
  if (!hasWords(code)) {
    throw new TypeError(
      `${code} has no human sentence · add one to pcs-human-words.js before showing it to anybody · `
      + "an identifier is not a sentence",
    );
  }
  return WORDS[code];
}

/**
 * A capability or entry-point state, said in words.
 *
 * UNSUPPORTED means two different things in this codebase — "outside what
 * Lean supports" and "this connection cannot be made" — so the capability
 * sense has its own entry and this is where the right one is picked.
 */
export function capabilityWords(state) {
  const code = state === "UNSUPPORTED" ? "CAPABILITY_UNSUPPORTED" : state;
  const w = words(code);
  return freeze({ state, code, zh: w.zh, en: w.en, noteZh: w.noteZh, noteEn: w.noteEn });
}

/** Both languages, as the page stacks them. */
export function bilingual(code) {
  const w = words(code);
  return freeze({
    code,
    zh: w.zh,
    en: w.en,
    noteZh: w.noteZh,
    noteEn: w.noteEn,
    // The identifier travels, but not as the label.
    isIdentifier: false,
  });
}
