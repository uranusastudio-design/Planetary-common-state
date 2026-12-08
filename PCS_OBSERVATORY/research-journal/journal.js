/*
 * PCS Research & Work Journal — the reader.
 *
 * Draws entries from journal-data.js into two places: the latest entry in the
 * observatory's release banner, and every entry on the archive page. It only
 * reads the page's language; it touches no observatory state.
 *
 * Language follows the site's existing rule: zh-TW reads the Chinese text,
 * every other language reads the English text.
 */
(function initializePcsResearchJournal(root) {
  "use strict";

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const LABELS = Object.freeze({
    zh: Object.freeze({
      eyebrow: "PCS 紀錄 · RESEARCH & WORK JOURNAL",
      title: "研究與工作日誌",
      archive: "歷史日誌 →",
      archiveTitle: "歷史日誌",
      back: "← 返回 PCS Observatory",
      language: "語言",
      documentTitle: "PCS 研究與工作日誌",
      intro: "研究者個人工作、求學歷程與科學研究的長期紀錄。依日期由新至舊排列；舊紀錄完整保留。"
    }),
    en: Object.freeze({
      eyebrow: "PCS RECORD · RESEARCH & WORK JOURNAL",
      title: "Research & Work Journal",
      archive: "Journal Archive →",
      archiveTitle: "Journal Archive",
      back: "← Back to PCS Observatory",
      language: "Language",
      documentTitle: "PCS Research & Work Journal",
      intro: "A long-running record of the researcher's work, education and scientific research. Newest first; earlier entries are kept in full."
    })
  });

  function variant(language) {
    return language === "zh-TW" ? "zh" : "en";
  }

  function sortedEntries(entries) {
    return [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  function formatDate(isoDate, language) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
    if (!match) return isoDate;
    const [, year, month, day] = match;
    if (variant(language) === "zh") return `${year}.${month}.${day}`;
    return `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
  }

  function element(document, tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* The body of one entry: date, optional title, paragraphs, quote, author. */
  function entryNodes(document, entry, language) {
    const key = variant(language);
    const nodes = [];
    const time = element(document, "time", "research-journal__date", formatDate(entry.date, language));
    time.dateTime = entry.date;
    nodes.push(time);
    const title = entry[`title_${key}`];
    if (title) nodes.push(element(document, "h4", "research-journal__entry-title", title));
    (entry[`content_${key}`] || []).forEach((text) => nodes.push(element(document, "p", "research-journal__text", text)));
    const quote = entry[`quote_${key}`] || [];
    if (quote.length) {
      const block = element(document, "blockquote", "research-journal__quote");
      quote.forEach((line) => block.append(element(document, "p", "", line)));
      nodes.push(block);
    }
    if (entry.author) nodes.push(element(document, "p", "research-journal__author", `— ${entry.author}`));
    return nodes;
  }

  const api = Object.freeze({ LABELS, entryNodes, formatDate, sortedEntries, variant });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (!root) return;
  root.PCSResearchJournal = api;

  const document = root.document;
  const entries = sortedEntries(root.PCS_RESEARCH_JOURNAL || []);

  /* Observatory release banner: the latest entry only. */
  function mountLatest(host) {
    if (!entries.length) return;
    const body = host.querySelector("[data-research-journal-entry]");
    const archive = host.querySelector("[data-research-journal-archive-link]");
    function render() {
      const language = root.PCSI18n ? root.PCSI18n.getLanguage() : "en";
      const labels = LABELS[variant(language)];
      host.querySelector("[data-research-journal-eyebrow]").textContent = labels.eyebrow;
      host.querySelector("[data-research-journal-title]").textContent = labels.title;
      body.lang = variant(language) === "zh" ? "zh-TW" : "en";
      body.replaceChildren(...entryNodes(document, entries[0], language));
      archive.textContent = labels.archive;
      archive.hidden = entries.length < 2;
    }
    render();
    root.addEventListener("pcs:languagechange", render);
    host.hidden = false;
  }

  /* Archive page: every entry, newest first. */
  function mountArchive(host) {
    const selector = document.querySelector("#research-journal-language");
    function render(language) {
      const labels = LABELS[variant(language)];
      document.documentElement.lang = variant(language) === "zh" ? "zh-TW" : "en";
      document.title = labels.documentTitle;
      document.querySelectorAll("[data-journal-copy]").forEach((node) => {
        const value = labels[node.dataset.journalCopy];
        if (value != null) node.textContent = value;
      });
      host.replaceChildren(...entries.map((entry) => {
        const article = element(document, "article", "research-journal research-journal--archive");
        article.id = entry.id;
        article.append(...entryNodes(document, entry, language));
        return article;
      }));
      if (selector) selector.setAttribute("aria-label", labels.language);
      try { root.localStorage.setItem("pcs-language", language); } catch (_) {}
    }
    let language = "zh-TW";
    try { language = root.localStorage.getItem("pcs-language") || language; } catch (_) {}
    if (!["zh-TW", "en", "ja", "ko"].includes(language)) language = "en";
    if (selector) {
      selector.value = language;
      selector.addEventListener("change", () => render(selector.value));
    }
    render(language);
  }

  const latest = document.querySelector("[data-research-journal]");
  if (latest) mountLatest(latest);
  const archive = document.querySelector("[data-research-journal-archive]");
  if (archive) mountArchive(archive);
})(typeof window === "object" ? window : null);
