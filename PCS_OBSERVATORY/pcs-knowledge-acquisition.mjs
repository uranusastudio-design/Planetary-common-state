/**
 * pcs-knowledge-acquisition.mjs — 擷取 → 搜尋 → 入庫 → 回報
 *
 * 這是 Alvin 最早要的那條線:分析一篇論文,找出 PCS 還沒有的公式,查得到
 * 來源就留下證據,存進待審區,然後在畫面上說清楚這次到底發生了什麼。
 *
 * 四步各自可以失敗,而且失敗的方式不一樣 —— 所以報告分七類,不是「成功/
 * 失敗」兩類。一個 UNDECIDABLE 不是失敗,一個搜尋逾時也不是「沒有這條
 * 公式」。
 *
 * 全流程沒有任何一步會提升驗證資格或產圖授權。報告的數字**從實際寫入後
 * 的 store 數出來**,不是從預計寫入的清單數出來 —— 那兩個數字在寫入失敗
 * 時會不一樣,而那正是報告存在的理由。
 */
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";
import { retrieveCandidates } from "./pcs-candidate-retrieval.js";
import { compare, COMPARISON } from "./pcs-formula-normalization.js";
import { adjudicateEntryPair, ENTRY_REVIEW } from "./pcs-entry-adjudication.js";
import { conditionsOf, conditionsForForm, formsInterchangeable } from "./pcs-formula-conditions.js";
import { sharedRepresentation } from "./pcs-notation-representations.js";
import { loadStore, saveStore, admitCandidate, storeSummary, ADMISSION_RESULT } from "./pcs-knowledge-store.mjs";
import { searchForFormula, SEARCH_RESULT } from "./pcs-academic-search.mjs";
import { eligibilitySummary } from "./pcs-formula-eligibility.js";
import * as fsSync from "node:fs";
import { dirname as dirnameOf } from "node:path";

export const OUTCOME = Object.freeze({
  NEW_CANDIDATE: "NEW_CANDIDATE",
  ALREADY_IN_REGISTRY: "ALREADY_IN_REGISTRY",
  SOURCE_LINK_ADDED: "SOURCE_LINK_ADDED",
  ALREADY_RECORDED: "ALREADY_RECORDED",
  PENDING_HUMAN_REVIEW: "PENDING_HUMAN_REVIEW",
  UNDECIDABLE: "UNDECIDABLE",
  SEARCH_FAILED: "SEARCH_FAILED",
  PERSIST_FAILED: "PERSIST_FAILED",
});

/**
 * 條目身分:「輸入對上了這個條目的其中一式」能不能讀成「輸入 ≡ 這個條目」。
 *
 * 三個值,不是兩個。有第三個值是因為「已經查過,兩式不可無條件互換」與
 * 「沒有人裁決過」是不同的事,而把後者寫成前者跟把它寫成「可以互換」一樣
 * 是在說一句沒有人說過的話。
 */
export const ENTRY_IDENTITY = Object.freeze({
  /** 本條目各形式無條件相同,或只收一種形式。 */
  UNCONDITIONAL: "UNCONDITIONAL",
  /** 已查明在一個寫得出來的條件下才相同,條件在 entryIdentityBecause。 */
  CONDITIONAL: "CONDITIONAL",
  /** 尚未裁決。不是「不同」,也不是「相同」—— 是還沒有人看過。 */
  REQUIRES_REVIEW: "REQUIRES_REVIEW",
});

/** 這三個判定說的是「無條件相同」。其餘都不是。 */
const UNCONDITIONALLY_SAME = Object.freeze([
  COMPARISON.STRING_IDENTICAL,
  COMPARISON.SYNTACTIC_STRUCTURE_MATCH,
  COMPARISON.MATHEMATICALLY_EQUIVALENT,
]);

/**
 * 同條目的另一個形式,相對於對上的那一式,算不算已經裁決過。
 *
 * 產品層能用的放寬只到 `sharedRepresentation` —— 也就是同一個算子的 LaTeX
 * 與純文字寫法。稽核腳本有一層更寬的字形摺疊,可以多解掉 29 組,但那一層
 * 刻意不進產品:用放寬過的比對去宣告「只是排版,不用看」,正是會讓真實的
 * 物理差異從此沒有人再看一眼的那個動作。寬的那一側留給稽核,產品站在
 * **多標一些待審**這一側。
 */
function siblingSettled(a, b, verdict) {
  if (UNCONDITIONALLY_SAME.includes(verdict)) return true;
  return sharedRepresentation(a, b).matched === true;
}

/**
 * 比對既有 Registry(52 條參考語料 + canonical bundle)。
 *
 * 匯出是因為提交流程本來就要先問「Registry 裡有沒有這條」—— Worker 只拿新提交
 * 去跟**既有候選**裁定,它不認識這 52 條參考語料,所以這一步必須在 Observatory
 * 這一側發生。不是為了測試方便才開的出口。
 */
export function matchRegistry(expression, canonicalRecords) {
  const pseudoEntry = { id: "paper-extract", canonicalName: "", domain: "", canonicalForms: [expression] };
  const candidates = retrieveCandidates(pseudoEntry, canonicalRecords, { limit: 3 });
  for (const e of REFERENCE_CORPUS) {
    for (const f of e.canonicalForms) {
      const r = compare(expression, f);
      if (r.verdict === COMPARISON.STRING_IDENTICAL || r.verdict === COMPARISON.MATHEMATICALLY_EQUIVALENT) {
        /*
         * 對上了一個形式,不等於對上了這個條目。
         *
         * PCS-TEST-001 把這件事跑了出來:`F = dp/dt` 與 `F = m a` 各自與
         * NEWTON_SECOND_LAW 的某一個 canonicalForm 逐字相同,於是兩者都被
         * 回報成 STRING_IDENTICAL、都被判「Registry 已有」,而「其中一式只
         * 在質量固定時成立」這件物理一次都沒有出現在結果裡。
         *
         * 逐形式的字串比對問不出條目層級的事實,所以這裡去問條件層,並且把
         * 對上的那個形式與同條目其他形式**實際比一次** —— 條件等價規則因此
         * 真的被執行,而不是存在於另一個檔案裡沒人呼叫。
         */
        const interchange = formsInterchangeable(e.id);
        const matchedFormCondition = conditionsForForm(e.id, f);
        const siblingVerdicts = e.canonicalForms
          .filter((other) => other !== f)
          .map((other) => {
            const c = compare(f, other);
            return { form: other, verdict: c.verdict, condition: c.condition ?? null };
          });
        const conditionalSiblings = siblingVerdicts.filter(
          (s) => s.verdict === COMPARISON.EQUIVALENT_UNDER_CONDITION,
        );
        /*
         * 未裁決的兄弟形式。
         *
         * 這一行是語料稽核的結果變成程式行為的地方。52 條裡 123 組形式配對,
         * 只有 15 組是無條件相同、2 組已宣告條件、13 組產品層判得出是寫法 ——
         * 其餘 93 組沒有任何人裁決過,橫跨 43 個條目。先前的程式把它們全部
         * 當成「可以互換」,於是一次字串命中就足以宣告「輸入 ≡ 這個條目」。
         *
         * 那個預設在 8 個條目上是具體錯的:含與不含 Λ 的愛因斯坦場方程、
         * 微積分基本定理的第一與第二部分、克卜勒方程與比例式、玻恩規則的
         * 機率與密度、熱力學第一定律的微分與積分形式、對易子的純量與分量、
         * 楊-米爾斯的耦合慣例、坡印廷只在線性介質相等 —— 那些是不同的陳述,
         * 不是不同的寫法。
         *
         * 所以預設翻面:沒有裁決就是 REQUIRES_REVIEW。多標出來的待審由人
         * 逐條消掉(Track B),而漏掉的錯誤宣稱沒有人會發現。
         */
        const undecidedSiblings = siblingVerdicts.filter(
          (s) => s.verdict !== COMPARISON.EQUIVALENT_UNDER_CONDITION
            && !siblingSettled(f, s.form, s.verdict),
        );

        const entryIdentity = !interchange.interchangeable ? ENTRY_IDENTITY.CONDITIONAL
          : conditionalSiblings.length > 0 ? ENTRY_IDENTITY.CONDITIONAL
            : undecidedSiblings.length > 0 ? ENTRY_IDENTITY.REQUIRES_REVIEW
              : ENTRY_IDENTITY.UNCONDITIONAL;

        return {
          found: true,
          where: "REFERENCE_CORPUS",
          id: e.id,
          // 這個判定是關於**那個形式**的,名字說清楚。
          matchedForm: f,
          formVerdict: r.verdict,
          evidence: r.evidence,
          matchedFormCondition,
          /*
           * 條目身分是不是無條件的。CONDITIONAL 時,下游不得把這次命中讀成
           * 「輸入 ≡ 這個條目」—— 它只是「輸入 ≡ 這個條目的其中一式」。
           */
          entryIdentity,
          entryIdentityBecause: interchange.because
            ?? (conditionalSiblings.length ? conditionalSiblings[0].condition : null)
            ?? (undecidedSiblings.length
              ? `本條目另外收錄 ${undecidedSiblings.length} 種形式,與對上的這一式是否為同一個陳述,`
                + "PCS 沒有裁決過,也沒有人覆核過"
              : null),
          siblingForms: siblingVerdicts,
          /** 哪幾個形式還沒有裁決。空陣列與「沒有兄弟形式」在這裡是同一件事,因為後果相同。 */
          undecidedSiblings: undecidedSiblings.map((s) => s.form),
          /*
           * 舊欄位保留,但**只在條目身分無條件時**才等於形式判定 —— 它說的是
           * 條目層級的事,而形式層級的事實在 `formVerdict`,一個字都沒有被改。
           *
           * 有條件時降為 EQUIVALENT_UNDER_CONDITION;未裁決時降為 UNDECIDABLE,
           * 那個判定的字面意思正是這裡要說的話:「判不出來不等於不同,也不等於
           * 相同 —— 它是 PCS 的能力邊界,不是結論。」免得既有呼叫端沿用
           * `verdict` 就把條件或待審狀態丟掉。
           */
          verdict: entryIdentity === ENTRY_IDENTITY.UNCONDITIONAL ? r.verdict
            : entryIdentity === ENTRY_IDENTITY.CONDITIONAL ? COMPARISON.EQUIVALENT_UNDER_CONDITION
              : COMPARISON.UNDECIDABLE,
        };
      }
    }
  }
  const strong = candidates.find((c) =>
    c.comparison.verdict === COMPARISON.STRING_IDENTICAL
    || c.comparison.verdict === COMPARISON.MATHEMATICALLY_EQUIVALENT);
  if (strong) {
    return { found: true, where: "CANONICAL_BUNDLE", id: strong.canonicalId,
      verdict: strong.comparison.verdict, evidence: strong.comparison.evidence };
  }
  return { found: false, candidates };
}

/**
 * 跑完一篇論文。
 *
 * `formulas` 是從論文擷取出來的,每筆帶 `{ expression, page, spanId, context }`。
 * 擷取本身由 Paper Analysis 負責,這裡不重做。
 */
export async function acquireFromPaper({
  documentId, formulas, canonicalRecords, storePath, searchAdapter = null,
  now = () => new Date().toISOString(),
}) {
  if (!documentId) throw new TypeError("需要 documentId");
  const store = loadStore(storePath);
  const before = storeSummary(store);
  const items = [];

  for (const f of formulas) {
    const at = now();
    const source = { documentId, page: f.page ?? null, spanId: f.spanId ?? null, locator: f.locator ?? null };
    const registry = matchRegistry(f.expression, canonicalRecords);

    if (registry.found) {
      /*
       * 路由不變:命中時輸入確實與這個條目的某一式逐字相同,那條式子真的在
       * Registry 裡,所以它仍然是 ALREADY_IN_REGISTRY、仍然不另外建候選。
       * 降級降的是**宣稱**,不是流向 —— 把 43 個條目的公式重新灌進候選庫
       * 會換來一個誰也審不完的待審區,那不是更保守,是更吵。
       *
       * 帶出去的是:對上的是哪一式、條目身分是不是已裁決、還有哪幾式沒裁決。
       * 畫面因此說得出「這一式已經有了」而不是「這個條目等於你這條」。
       */
      items.push({ expression: f.expression, outcome: OUTCOME.ALREADY_IN_REGISTRY,
        registryId: registry.id, where: registry.where, verdict: registry.verdict,
        matchedForm: registry.matchedForm ?? null,
        formVerdict: registry.formVerdict ?? null,
        entryIdentity: registry.entryIdentity ?? null,
        entryIdentityBecause: registry.entryIdentityBecause ?? null,
        undecidedSiblings: registry.undecidedSiblings ?? [],
        evidence: registry.evidence, source, persisted: false });
      continue;
    }

    const search = await searchForFormula({ expression: f.expression, context: f.context ?? "", adapter: searchAdapter, now: at });

    let admitted;
    try {
      admitted = admitCandidate(store, {
        expression: f.expression, source,
        conditions: conditionsOf({ id: `paper:${documentId}` }),
        comparison: registry.candidates?.[0]
          ? { canonicalId: registry.candidates[0].canonicalId, verdict: registry.candidates[0].comparison.verdict,
              recallScore: registry.candidates[0].recallScore }
          : null,
        searchEvidence: search,
        now: at,
      });
    } catch (error) {
      items.push({ expression: f.expression, outcome: OUTCOME.PERSIST_FAILED,
        reason: String(error?.message || error), source, persisted: false });
      continue;
    }

    const outcome = admitted.result === ADMISSION_RESULT.NEW ? OUTCOME.NEW_CANDIDATE
      : admitted.result === ADMISSION_RESULT.EXISTING_SOURCE_LINKED ? OUTCOME.SOURCE_LINK_ADDED
        : admitted.result === ADMISSION_RESULT.EXISTING_UNCHANGED ? OUTCOME.ALREADY_RECORDED
          : OUTCOME.PENDING_HUMAN_REVIEW;

    items.push({
      expression: f.expression, outcome,
      candidateId: admitted.candidate.id,
      searchResult: search.result,
      searchEvidenceLevel: search.evidenceLevel,
      adjudication: admitted.adjudication ? { review: admitted.adjudication.review, because: admitted.adjudication.because } : null,
      source, persisted: true,
      searchFailed: search.result === SEARCH_RESULT.SEARCH_FAILED,
    });
  }

  // 寫入,然後**從寫入後重新讀出來的 store** 產生報告。
  let persistError = null;
  try {
    saveStore(store, storePath);
  } catch (error) {
    persistError = String(error?.message || error);
  }
  /*
   * 寫入失敗時絕對不能用記憶體裡的 store 當作「之後」—— 那份已經把候選
   * push 進去了,報告會說「新增 1」,而磁碟上什麼都沒有。這正是 directive
   * 要求「報告必須根據實際持久化結果產生」的那個情況,而且我第一版就是這
   * 樣寫錯的,被自己的驗收測試抓到。
   *
   * 失敗時從磁碟重讀;連讀都讀不到就退回 before。
   */
  let after;
  if (persistError) {
    try { after = storeSummary(loadStore(storePath)); } catch { after = before; }
    // 本來標成已落地的,全部改回寫入失敗 —— 它們沒有落地。
    for (const item of items) {
      if (item.persisted) {
        item.persisted = false;
        item.outcome = OUTCOME.PERSIST_FAILED;
        item.reason = persistError;
      }
    }
  } else {
    after = storeSummary(loadStore(storePath));
  }

  return Object.freeze({
    kind: "KNOWLEDGE_ACQUISITION_REPORT",
    documentId,
    generatedAt: now(),
    items: Object.freeze(items),
    persistError,
    // 數字來自實際落地的 store,不是來自上面的清單。
    counts: Object.freeze({
      examined: formulas.length,
      newCandidates: after.candidates - before.candidates,
      sourceLinksAdded: (after.sources - before.sources) - (after.candidates - before.candidates),
      alreadyInRegistry: items.filter((i) => i.outcome === OUTCOME.ALREADY_IN_REGISTRY).length,
      alreadyRecorded: items.filter((i) => i.outcome === OUTCOME.ALREADY_RECORDED).length,
      pendingHumanReview: items.filter((i) => i.outcome === OUTCOME.PENDING_HUMAN_REVIEW).length,
      searchFailed: items.filter((i) => i.searchFailed).length,
      persistFailed: items.filter((i) => i.outcome === OUTCOME.PERSIST_FAILED).length,
    }),
    storeBefore: before,
    storeAfter: after,
    // 兩個閘門的數字,一起帶出來給畫面,免得它自己算。
    eligibility: eligibilitySummary([
      ...canonicalRecords,
      ...(persistError ? [] : loadStore(storePath).candidates),
    ]),
    figureAuthorizationChanged: before.figureAuthorized !== after.figureAuthorized,
    line: `檢視 ${formulas.length} 條 · 新增 ${after.candidates - before.candidates} · 待審 ${after.pendingReview}`,
  });
}

/**
 * 把報告寫成頁面讀得到的檔案。
 *
 * 靜態主機上瀏覽器沒有寫入路徑,所以畫面讀的是這一份 —— 由本機或排程跑完
 * 流程後產生。這是環境限制,不是設計選擇,報告本身也會說出它是什麼時候
 * 跑的。
 */
export function writeReport(report, path = "data/knowledge-acquisition/latest-report.json") {
  const { writeFileSync, mkdirSync } = fsSync;
  mkdirSync(dirnameOf(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
  return path;
}
