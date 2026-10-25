/**
 * pcs-formula-conditions.js — PHASE 12.3D · TASK 1
 *
 * 熱力學第一定律在 PCS 裡有兩個寫法:
 *
 *   dU = δQ − δW     Observatory 的 52 條
 *   dU = δQ + δW     canonical,名稱直接寫著 "work-on-system convention"
 *
 * 兩式在各自的約定下都成立。差的那個正負號不是錯誤,是 W 指「系統對外作
 * 的功」還是「外界對系統作的功」—— 而那是物理,不是排版。
 *
 * Observatory 那條其實早就知道這件事。它的 `whatItDoesNotSay` 寫著:
 * 「the sign convention for W is a choice the expression does not record」。
 * 它知道,但沒有地方可以把那個約定放進去。這個模組就是那個地方。
 *
 * 設計上只有一條規則,其餘都是它的後果:**沒有宣告就是 UNKNOWN,而且
 * UNKNOWN 要說出口。** 一個欄位空著,跟一個欄位被填上物理常識,在下游看
 * 起來一模一樣 —— 差別是後者會讓「來源說的」與「大家都知道的」混成同一
 * 件事,而那正是可追溯性斷掉的地方。
 *
 * 所以每一個條件欄位都帶一個 basis,說明這句話是怎麼來的:
 *
 *   SOURCE_STATED                 來源明文寫出,附 locator
 *   SOURCE_SILENT                 有人讀過來源,來源沒寫
 *   NOT_DECLARED                  沒有人填過(預設)
 *   PCS_INFERRED_PENDING_REVIEW   PCS 推的,待人工覆核 —— 永遠不等於來源
 *
 * 向後相容:52 條一個欄位都不用改。`conditionsOf()` 對任何條目都回得出
 * 一份完整紀錄,只是全部 NOT_DECLARED。
 */

const freeze = Object.freeze;

export const EVIDENCE_BASIS = freeze({
  SOURCE_STATED: "SOURCE_STATED",
  SOURCE_SILENT: "SOURCE_SILENT",
  NOT_DECLARED: "NOT_DECLARED",
  PCS_INFERRED_PENDING_REVIEW: "PCS_INFERRED_PENDING_REVIEW",
});

/** 只有這一種 basis 可以被當成來源說過的話。 */
export const BASIS_IS_SOURCE = freeze([EVIDENCE_BASIS.SOURCE_STATED]);

export const CONDITION_FIELD = freeze({
  APPLICABLE_CONDITIONS: "applicableConditions",
  SYMBOL_DEFINITIONS: "symbolDefinitions",
  SIGN_CONVENTIONS: "signConventions",
  SYSTEM_BOUNDARY: "systemBoundary",
  QUANTITIES_AND_UNITS: "quantitiesAndUnits",
});

export const UNKNOWN = "UNKNOWN";

/** 一筆條件陳述。沒有 basis 就不是一筆陳述,是一個猜測。 */
export function statement({ text, basis, locator = null, note = null }) {
  if (typeof text !== "string" || !text.trim()) throw new TypeError("條件陳述需要文字");
  if (!Object.hasOwn(EVIDENCE_BASIS, basis)) throw new TypeError(`unknown evidence basis ${basis}`);
  if (basis === EVIDENCE_BASIS.SOURCE_STATED && !locator) {
    throw new TypeError("宣稱來源明文寫出,就必須附上可以翻到的位置");
  }
  return freeze({ kind: "CONDITION_STATEMENT", text, basis, locator, note });
}

/** 由弱到強。欄位取最弱的那一筆,所以這個順序決定了欄位能宣稱到哪。 */
export const BASIS_WEAKNESS = freeze({
  NOT_DECLARED: 0,
  PCS_INFERRED_PENDING_REVIEW: 1,
  SOURCE_SILENT: 2,
  SOURCE_STATED: 3,
});

const emptyField = () => freeze({
  declared: false,
  value: UNKNOWN,
  statements: freeze([]),
  basis: EVIDENCE_BASIS.NOT_DECLARED,
});

const filledField = (statements) => freeze({
  declared: true,
  value: freeze(statements.map((s) => s.text)),
  statements: freeze([...statements]),
  // 整個欄位取**最弱**的那一筆 basis。一筆沒有來源,整個欄位就不是來源說的;
  // 而「有人讀過但來源沒寫」比「沒人填過」強,因為前者是一次實際的查核。
  basis: statements.map((s) => s.basis)
    .reduce((weakest, b) => (BASIS_WEAKNESS[b] < BASIS_WEAKNESS[weakest] ? b : weakest),
      EVIDENCE_BASIS.SOURCE_STATED),
});

/**
 * 外掛的條件紀錄。
 *
 * 刻意不住在 `pcs-reference-corpus.js` 裡:52 條是既有資料,動它的 schema
 * 會讓每一條都要重新驗收。這裡以 id 索引,補到哪算到哪。
 *
 * **這張表現在只有兩筆,而且兩筆都沒有宣稱任何來源說過什麼。**
 * 照 GPT 的提醒:先建結構,再逐條用來源證據補齊。
 */
export const DECLARED_CONDITIONS = freeze({
  FIRST_LAW_THERMODYNAMICS: freeze({
    signConventions: freeze([
      statement({
        text: "W 的正負號約定未在本條目中宣告:dU = δQ − δW 對應「W 為系統對外作的功」,"
            + "canonical 的 dU = δQ + δW 對應「W 為外界對系統作的功」。本條目沒有記錄採用哪一個。",
        basis: EVIDENCE_BASIS.NOT_DECLARED,
        note: "本條目的 whatItDoesNotSay 已經指出這一點;這裡只是把它放到可以被機器讀的位置,"
            + "沒有替它選一個約定,也沒有宣稱 Reif (1965) 寫了哪一個。",
      }),
    ]),
  }),
  NEWTON_SECOND_LAW: freeze({
    applicableConditions: freeze([
      statement({
        text: "本條目同時收錄 F = ma 與 F = dp/dt。前者在質量固定時成立,後者為一般式。"
            + "本條目沒有記錄這兩式各自的適用範圍。",
        basis: EVIDENCE_BASIS.NOT_DECLARED,
        note: "這是 12.3B 裁定為 MIXED_REVIEW_REQUIRED 的同一件事,"
            + "記在這裡是為了讓它可以被查詢,不是為了解決它。",
      }),
    ]),
  }),
});

/**
 * 任何條目都問得到條件,沒有填過的就是 UNKNOWN。
 *
 * 回傳一律帶 `unknownFields`,因為「哪些還不知道」跟「知道什麼」一樣重要,
 * 而且只有前者會被忘記。
 */
export function conditionsOf(entry) {
  const id = typeof entry === "string" ? entry : entry?.id;
  const declared = DECLARED_CONDITIONS[id] ?? {};
  const fields = {};
  const unknown = [];
  for (const name of Object.values(CONDITION_FIELD)) {
    const s = declared[name];
    if (Array.isArray(s) && s.length > 0) fields[name] = filledField(s);
    else { fields[name] = emptyField(); unknown.push(name); }
  }
  return freeze({
    kind: "FORMULA_CONDITIONS",
    schema: "pcs-formula-conditions/1",
    formulaId: id ?? null,
    ...fields,
    unknownFields: freeze(unknown),
    // 一句話的摘要,給畫面用。
    line: unknown.length === Object.values(CONDITION_FIELD).length
      ? "這條公式的適用條件、符號定義、正負號約定、系統邊界與單位,PCS 都還沒有紀錄"
      : `已記錄 ${Object.values(CONDITION_FIELD).length - unknown.length} 項,未記錄 ${unknown.length} 項`,
    // 下游不得把「有紀錄」讀成「來源說過」。
    anyFieldIsSourceStated: Object.values(fields).some((f) => f.basis === EVIDENCE_BASIS.SOURCE_STATED),
  });
}

/** 兩個條件紀錄是否在同一個欄位上有**已宣告且不同**的內容。 */
export function conditionsDiffer(a, b) {
  const differing = [];
  for (const name of Object.values(CONDITION_FIELD)) {
    const x = a[name], y = b[name];
    if (!x?.declared || !y?.declared) continue;
    if (JSON.stringify(x.value) !== JSON.stringify(y.value)) differing.push(name);
  }
  return freeze({
    differ: differing.length > 0,
    fields: freeze(differing),
    // 沒宣告不是「相同」。
    comparable: Object.values(CONDITION_FIELD).filter(
      (n) => a[n]?.declared && b[n]?.declared).length,
  });
}
