/*
 * PCS Research & Work Journal — the records.
 *
 * One object per entry. This file is the whole store: there is no database,
 * admin surface or API behind it.
 *
 * Rules for whoever edits this next:
 *   - Add a new entry; never rewrite or delete an old one. An entry is a dated
 *     record of what was true and decided on that day.
 *   - `id` is permanent and unique. `date` is ISO (YYYY-MM-DD), the author's
 *     local date.
 *   - `content_*` is a list of paragraphs; `quote_*` a list of lines. Either may
 *     be empty. `title_*` is optional.
 *   - The text is the author's. It is shown as written, not paraphrased.
 *
 * Order in this file does not matter: readers sort by date, newest first.
 */
(function definePcsResearchJournal(root) {
  "use strict";

  const entries = [
    {
      id: "2026-12-08-study-pause",
      date: "2026-12-08",
      category: "education",
      title_zh: "",
      title_en: "",
      content_zh: [
        "礙於現實經濟條件，目前已無法兼顧工作與學業，因此決定暫停補校學業，將現階段的時間投入工作，以及自己始終熱愛的科學研究。",
        "預計於 2027 年參加高中同等學力鑑定考試，取得資格證明後，再次挑戰大學入學。",
        "求學的道路暫時改變，但對知識的追求與科學研究並未停止。PCS 也將持續在現有資源與能力範圍內發展。"
      ],
      content_en: [
        "Due to financial constraints, I can no longer balance employment and formal education. I have therefore decided to suspend my supplementary school studies and focus on work and the scientific research I have always been passionate about.",
        "In 2027, I plan to take the senior high school equivalency examination, obtain the required qualification, and pursue university admission once again.",
        "My educational path has temporarily changed, but my pursuit of knowledge and scientific research continues. PCS will continue to develop within the limits of my available resources and capabilities."
      ],
      quote_zh: [
        "教育可以暫緩，學習不必停止。",
        "研究不因身分而開始，也不因身分而結束。"
      ],
      quote_en: [
        "Formal education may be postponed, but learning need not stop.",
        "Research neither begins nor ends with academic status."
      ],
      author: "LIN, CHUN HUNG"
    }
  ];

  entries.forEach((entry) => {
    Object.values(entry).forEach((value) => { if (Array.isArray(value)) Object.freeze(value); });
    Object.freeze(entry);
  });
  Object.freeze(entries);

  if (typeof module === "object" && module.exports) module.exports = entries;
  if (root) root.PCS_RESEARCH_JOURNAL = entries;
})(typeof window === "object" ? window : null);
