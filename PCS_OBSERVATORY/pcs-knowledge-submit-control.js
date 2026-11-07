/**
 * pcs-knowledge-submit-control.js — 提交按鈕
 *
 * 把 pcs-submit-controller.js 接到畫面上。控制器知道「要送什麼、什麼不送」,
 * 這一支知道「人要先看到什麼才按得下去」。
 *
 * 兩段式,而且第一段不可略過:
 *
 *   第一次按 → 只顯示**將要送出什麼、什麼留在這台機器上**,不發任何請求
 *   第二次按 → 真的送出
 *
 * 理由:`withheld` 這個欄位如果只在送出之後才出現,它就不是一個承諾,是一份
 * 事後通知。使用者要能在資料離開瀏覽器**之前**看到那份清單。
 *
 * 為什麼自己讀表單,而不是接分析那一支的結果:
 *
 *   `pcs-paper-analysis-view.js` 在 paper-analysis.html 的部署閉包裡。要它
 *   發一個事件出來,就得改一個閉包內的檔案,而那會連動整條 `?v=` 與部署
 *   token —— 那是 Step 4 的事,不是這裡的事。
 *
 *   所以這一支在按下去的當下自己呼叫 `analysePassage()`。副作用是好的:
 *   送出的是**此刻表單裡的東西**,不是上一次畫出來的那份。兩者在使用者
 *   改了欄位卻沒有重按分析時會不一樣,而那時候該送的顯然是前者。
 *
 * 這一支不在部署閉包裡,跟面板其他幾支一樣。
 */

import { analysePassage, SPAN_ORIGIN } from "./pcs-paper-workbench.js?v=knowledge-panel-v50-c4db0690";
import { buildSubmission, submitAnalysis, newIdempotencyKey, installId } from "./pcs-submit-controller.js?v=knowledge-panel-v50-c4db0690";

const freeze = Object.freeze;

export const CONTROL_WORDS = freeze({
  SUBMIT: ["提交到共享候選庫", "Submit to the shared candidate pool"],
  CONFIRM: ["確認送出", "Confirm and send"],
  CANCEL: ["取消", "Cancel"],
  SENDING: ["送出中…", "Sending…"],
  WILL_SEND: ["會送出", "Will be sent"],
  WILL_NOT_SEND: ["不會送出 · 留在這台機器上", "Will not be sent · stays on this machine"],
  NOT_READY: ["目前沒有可以提交的分析", "There is no analysis to submit"],
  WHAT_IT_IS_NOT: [
    "提交不是驗證 —— 進去的是待審候選,不會因此獲得正式產圖授權",
    "Submitting is not verification — it enters the pending pool and gains no figure authorization",
  ],
});

export const controlWords = (code) => {
  if (!Object.hasOwn(CONTROL_WORDS, code)) throw new RangeError(`沒有這個詞彙:${code}`);
  const [zh, en] = CONTROL_WORDS[code];
  return freeze({ zh, en, sentence: `${zh} · ${en}` });
};

const el = (doc, tag, cls, text) => {
  const node = doc.createElement(tag);
  if (cls) node.className = cls;
  if (typeof text === "string") node.textContent = text;
  return node;
};

const value = (doc, id) => doc.getElementById?.(id)?.value ?? "";

/** 讀此刻的表單,跑一次分析。欄位 id 與 paper-analysis.html 相同。 */
export function currentAnalysis(doc) {
  const documentId = value(doc, "pa-doc");
  if (!documentId.trim()) return null;
  const page = value(doc, "pa-page") || null;
  return {
    page,
    result: analysePassage({
      documentId,
      page,
      passage: value(doc, "pa-passage"),
      formula: value(doc, "pa-formula"),
      formulaNumber: value(doc, "pa-number") || null,
      spanOrigin: SPAN_ORIGIN.USER_ASSERTED,
    }),
  };
}

/**
 * 預覽區:會送出什麼、不會送出什麼。
 *
 * 兩欄分開列,而且「不會送出」那一欄即使是空的也畫出來 —— 一個空的承諾欄位
 * 跟一個不存在的承諾欄位,對讀的人是兩件事。
 */
export function renderPreview(doc, built) {
  const box = el(doc, "div", "kp-submit-preview");
  box.setAttribute("data-ready", String(built.ok === true));
  if (!built.ok) {
    box.append(el(doc, "p", "kp-refused", built.line ?? controlWords("NOT_READY").sentence));
    return box;
  }

  const sent = el(doc, "div", "kp-will-send");
  sent.append(el(doc, "h5", "kp-subtitle", controlWords("WILL_SEND").sentence));
  const list = el(doc, "ul", "kp-search-list");
  for (const f of built.payload.formulas ?? []) {
    const row = el(doc, "li", "kp-search-item");
    row.append(el(doc, "span", "kp-expression", f.expression ?? ""));
    const chip = el(doc, "span", "kp-search-result", String(f.locatorPrecision ?? ""));
    chip.setAttribute("data-locator-precision", String(f.locatorPrecision ?? ""));
    row.append(chip);
    list.append(row);
  }
  sent.append(list);
  box.append(sent);

  const held = el(doc, "div", "kp-will-not-send");
  held.setAttribute("data-withheld-count", String(built.withheld.length));
  held.append(el(doc, "h5", "kp-subtitle", controlWords("WILL_NOT_SEND").sentence));
  const heldList = el(doc, "ul", "kp-withheld-list");
  for (const w of built.withheld) heldList.append(el(doc, "li", "kp-withheld", w));
  if (built.withheld.length === 0) {
    heldList.append(el(doc, "li", "kp-empty", "(這次分析沒有額外的本機內容)"));
  }
  held.append(heldList);
  box.append(held);

  box.append(el(doc, "small", "kp-note", controlWords("WHAT_IT_IS_NOT").sentence));
  return box;
}

/**
 * 掛上按鈕。
 *
 * `onSubmitted` 由呼叫端提供,拿到結果後重畫面板 —— 這一支不自己重畫,
 * 因為重畫整個面板是掛載層的職責,而讓兩個地方都能重畫是 bug 的溫床。
 */
export function mountSubmitControl(doc, host, {
  base = "", fetcher = globalThis.fetch,
  storage = globalThis.localStorage, session = globalThis.sessionStorage,
  onSubmitted = () => {},
} = {}) {
  if (!host) return null;
  const box = el(doc, "section", "kp-submit");
  box.setAttribute("data-scope", "SUBMIT");
  box.setAttribute("data-stage", "IDLE");

  const button = el(doc, "button", "kp-submit-button", controlWords("SUBMIT").sentence);
  button.setAttribute("type", "button");
  const slot = el(doc, "div", "kp-submit-slot");
  box.append(button, slot);

  // 冪等鍵在**進入確認階段**時產生一次,重試沿用同一把。按取消再按一次提交
  // 才換新的 —— 那才是另一次提交。
  let key = null;

  const toIdle = () => {
    box.setAttribute("data-stage", "IDLE");
    slot.replaceChildren();
    button.textContent = controlWords("SUBMIT").sentence;
    button.disabled = false;
    key = null;
  };

  const toConfirm = () => {
    const current = currentAnalysis(doc);
    const built = buildSubmission(current?.result ?? null, {
      installId: installId(storage), page: current?.page ?? null,
    });
    slot.replaceChildren(renderPreview(doc, built));
    if (!built.ok) { box.setAttribute("data-stage", "NOT_READY"); return; }

    box.setAttribute("data-stage", "CONFIRM");
    key = newIdempotencyKey();
    button.textContent = controlWords("CONFIRM").sentence;
    const cancel = el(doc, "button", "kp-submit-cancel", controlWords("CANCEL").sentence);
    cancel.setAttribute("type", "button");
    cancel.addEventListener("click", toIdle);
    slot.append(cancel);
  };

  const send = async () => {
    box.setAttribute("data-stage", "SENDING");
    button.disabled = true;
    button.textContent = controlWords("SENDING").sentence;
    const current = currentAnalysis(doc);
    const sent = await submitAnalysis(current?.result ?? null, {
      base, fetcher, storage, session, idempotencyKey: key, page: current?.page ?? null,
    });
    box.setAttribute("data-stage", "SENT");
    button.disabled = false;
    button.textContent = controlWords("SUBMIT").sentence;
    // 送出後不再沿用這把鍵:下一次是另一次提交。
    key = null;
    onSubmitted(sent);
  };

  button.addEventListener("click", () => {
    const stage = box.getAttribute("data-stage");
    if (stage === "CONFIRM") void send();
    else toIdle(), toConfirm();
  });

  host.append(box);
  return box;
}
