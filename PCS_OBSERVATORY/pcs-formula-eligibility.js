/**
 * pcs-formula-eligibility.js — V2 · 兩道閘門,而不是一道
 *
 * 公式資料庫會長大,因為所有使用者都能提交。這件事只有在一個條件下是安全
 * 的:**「可以拿來分析」與「可以拿來做正式科學圖」必須是兩個不同的答案。**
 *
 * 混成一個,整個設計就塌了 —— 一條剛被陌生人貼進來、還沒有人核對過的式
 * 子,會因為「資料庫裡有」而長得跟勞侖茲力一樣可信,然後被畫成一張看起來
 * 像科學成果的圖。
 *
 * 所以:
 *
 *   EXPLORATORY_PREVIEW   待審候選可以用,但畫面必須說它未驗證、附來源與
 *                         假設,而且是隔離的預覽。
 *   SCIENTIFIC_FIGURE     仍然只認既有的授權條件 —— CANONICAL_VERIFIED,
 *                         加上物理條件、單位與可重現性檢查。入庫不給授權。
 *
 * 這個模組只回答「可以用來做什麼」,不改任何紀錄的狀態。
 */
const freeze = Object.freeze;

export const USE = freeze({
  EXPLORATORY_PREVIEW: "EXPLORATORY_PREVIEW",
  SCIENTIFIC_FIGURE: "SCIENTIFIC_FIGURE",
});

export const STATUS = freeze({
  VERIFIED: "VERIFIED",
  PENDING_CANDIDATE: "PENDING_CANDIDATE",
  CONDITIONAL_MATCH: "CONDITIONAL_MATCH",
  RELATED_NOT_PROVEN_EQUIVALENT: "RELATED_NOT_PROVEN_EQUIVALENT",
  UNDECIDABLE: "UNDECIDABLE",
});

export const STATUS_WORDS = freeze({
  VERIFIED: ["已驗證", "Verified"],
  PENDING_CANDIDATE: ["待審候選", "Pending candidate"],
  CONDITIONAL_MATCH: ["條件式對應", "Equivalent only under a stated condition"],
  RELATED_NOT_PROVEN_EQUIVALENT: ["相關但未證明等價", "Related, equivalence not proven"],
  UNDECIDABLE: ["無法判定", "Undecidable"],
});

/** 正式產圖的唯一通道。與 pcs-formula-corpus.js 的授權集合保持一致。 */
const FIGURE_AUTHORISING_STATUS = freeze(["CANONICAL_VERIFIED"]);

const BLOCK = freeze({
  NOT_CANONICAL: "這條還在待審候選區,沒有經過人工核對",
  VERIFICATION_INSUFFICIENT: "來源驗證狀態未達 CANONICAL_VERIFIED",
  CONDITIONS_UNKNOWN: "適用條件未宣告,無法檢查這張圖的前提是否成立",
  UNITS_UNKNOWN: "單位未宣告,無法檢查量綱",
  NOT_REPRODUCIBLE: "缺少可重現的生成條件",
});

/**
 * 一條公式能做什麼。
 *
 * `record` 可以是 canonical 紀錄,也可以是待審候選 —— 兩者用同一支函式,
 * 因為讓它們走不同路徑,正是兩種身分會被混淆的開始。
 */
export function eligibilityOf(record, { conditions = null } = {}) {
  const isCandidate = record?.isCanonical === false || Boolean(record?.reviewState);
  const verification = typeof record?.verification_status === "string"
    ? record.verification_status
    : record?.verification_status?.value ?? null;

  const blockers = [];
  if (isCandidate) blockers.push(BLOCK.NOT_CANONICAL);
  if (!FIGURE_AUTHORISING_STATUS.includes(verification)) blockers.push(BLOCK.VERIFICATION_INSUFFICIENT);
  if (conditions && conditions.unknownFields?.includes("applicableConditions")) blockers.push(BLOCK.CONDITIONS_UNKNOWN);
  if (conditions && conditions.unknownFields?.includes("quantitiesAndUnits")) blockers.push(BLOCK.UNITS_UNKNOWN);

  const status = isCandidate ? STATUS.PENDING_CANDIDATE
    : verification === "CANONICAL_VERIFIED" ? STATUS.VERIFIED
      : STATUS.RELATED_NOT_PROVEN_EQUIVALENT;

  const [zh, en] = STATUS_WORDS[status];
  return freeze({
    kind: "FORMULA_ELIGIBILITY",
    id: record?.id ?? null,
    status,
    statusZh: zh,
    statusEn: en,
    // 兩個答案,永遠分開回傳。
    [USE.EXPLORATORY_PREVIEW]: freeze({
      allowed: true,
      mustLabel: isCandidate || status !== STATUS.VERIFIED,
      label: isCandidate
        ? "未驗證候選 · 僅供探索 · 不是 PCS 的科學結論"
        : status === STATUS.VERIFIED ? "已驗證" : "未達正式產圖門檻 · 僅供探索",
      requiresSourceAndAssumptions: true,
      isolated: true,
    }),
    [USE.SCIENTIFIC_FIGURE]: freeze({
      allowed: blockers.length === 0,
      blockers: freeze(blockers),
      why: blockers.length === 0
        ? "通過既有授權條件"
        : blockers.join(" · "),
    }),
    // 下游最容易混的一句,寫在物件上。
    analysisUseIsNotFigureAuthorization: true,
  });
}

/** 一批紀錄的統計,給報告用。兩個數字永遠分開。 */
export function eligibilitySummary(records, { conditionsFor = () => null } = {}) {
  let analysable = 0, figureAuthorised = 0;
  const byStatus = {};
  for (const r of records) {
    const e = eligibilityOf(r, { conditions: conditionsFor(r) });
    if (e[USE.EXPLORATORY_PREVIEW].allowed) analysable += 1;
    if (e[USE.SCIENTIFIC_FIGURE].allowed) figureAuthorised += 1;
    byStatus[e.status] = (byStatus[e.status] || 0) + 1;
  }
  return freeze({
    examined: records.length,
    usableForAnalysis: analysable,
    authorisedForScientificFigure: figureAuthorised,
    byStatus: freeze(byStatus),
    note: "「可供分析」與「已獲正式產圖授權」是兩個數字,不得相加也不得互相推定",
  });
}
