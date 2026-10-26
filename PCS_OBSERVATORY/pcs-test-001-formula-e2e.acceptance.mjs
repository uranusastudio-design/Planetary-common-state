#!/usr/bin/env node
/**
 * PCS-TEST-001 — 十公式端到端驗收
 *
 * 跑完整條線,每一步都用真的東西:
 *
 *   擷取      ← data/knowledge-acquisition/pcs-test-001-article.json
 *   Registry  ← matchRegistry(),比對 52 條參考語料 + canonical bundle
 *   學術搜尋  ← openAlexAdapter(),**真的打 api.openalex.org**(除非 --offline)
 *   入庫      ← POST /api/knowledge/submissions,真 Worker、真 D1
 *   讀回      ← GET /api/knowledge/candidates
 *
 * 為什麼 Registry 比對在這一側:Worker 只拿新提交去跟**既有候選**裁定,
 * 它不認識那 52 條參考語料。所以「PCS 已經有這條了嗎」必須在 Observatory
 * 這一側問完,再決定要不要提交 —— 那不是繞路,那就是這套東西的分層。
 *
 * 用法:
 *   node pcs-test-001-formula-e2e.acceptance.mjs --api http://127.0.0.1:8787
 *   node pcs-test-001-formula-e2e.acceptance.mjs --api ... --offline   (不打網路)
 *
 * 這支腳本不判 PASS/FAIL,它產生逐條證據。判定寫在報告裡,由人看。
 */

import { readFileSync, writeFileSync } from "node:fs";
import { matchRegistry } from "./pcs-knowledge-acquisition.mjs";
import { openAlexAdapter, searchForFormula, SEARCH_RESULT } from "./pcs-academic-search.mjs";
import { eligibilityOf, USE } from "./pcs-formula-eligibility.js";

const args = process.argv.slice(2);
const flag = (name, fallback = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? true) : fallback;
};
const API = flag("api", "http://127.0.0.1:8787");
const OFFLINE = args.includes("--offline");
const OUT = flag("out", "/tmp/pcs-test-001-evidence.json");

const ARTICLE = JSON.parse(readFileSync("data/knowledge-acquisition/pcs-test-001-article.json", "utf8"));

/**
 * The 44-entry canonical bundle, so "nearest canonical candidate" is a real
 * column rather than an empty one. Without it matchRegistry() can only consult
 * the 52-entry reference corpus, and every miss reports "nearest: none" --
 * which reads as "nothing is close" when the truth is "nothing was offered".
 */
const CANONICAL_RECORDS = (() => {
  try {
    return JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8")).records ?? [];
  } catch {
    return [];
  }
})();

/** 真的學術搜尋。離線模式回 NOT_ATTEMPTED,而不是假裝搜過。 */
const adapter = OFFLINE ? null : openAlexAdapter({ timeoutMs: 15000 });

async function submit({ installId, formulas, idempotencyKey, documentId, documentTitle }) {
  const response = await fetch(`${API}/api/knowledge/submissions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "idempotency-key": idempotencyKey,
      origin: "http://127.0.0.1:8788",
    },
    body: JSON.stringify({ documentId, documentTitle, installId, formulas }),
  });
  return { httpStatus: response.status, body: await response.json() };
}

async function readBack(formKeyOrDoc) {
  const response = await fetch(`${API}/api/knowledge/candidates?document_id=${encodeURIComponent(formKeyOrDoc)}&limit=200`);
  if (!response.ok) return { ok: false, reason: `HTTP ${response.status}` };
  const body = await response.json();
  return { ok: body.status === "OK", candidates: body.candidates ?? [] };
}

async function main() {
  const evidence = {
    kind: "PCS_TEST_001_FORMULA_E2E",
    ranAt: new Date().toISOString(),
    api: API,
    academicSearch: OFFLINE ? "SKIPPED_OFFLINE" : "LIVE_OPENALEX",
    documentId: ARTICLE.documentId,
    documentIsAcademicSource: ARTICLE.isAcademicSource,
    canonicalBundleRecords: CANONICAL_RECORDS.length,
    rows: [],
  };

  // ── Pass 1 · Registry 比對 + 真實學術搜尋,逐條 ────────────────────────────
  const toSubmit = [];
  for (const f of ARTICLE.formulas) {
    const registry = matchRegistry(f.expression, CANONICAL_RECORDS);
    const row = {
      formulaId: f.id,
      name: f.name,
      domain: f.domain,
      extracted: f.expression,
      extractionOk: typeof f.expression === "string" && f.expression.trim().length > 0,
      registry: registry.found
        ? {
          found: true, where: registry.where, id: registry.id, verdict: registry.verdict,
          // 12.3A 修正之後新增的欄位:對上的是哪一個形式,以及條目身分是不是有條件的。
          matchedForm: registry.matchedForm ?? null,
          formVerdict: registry.formVerdict ?? null,
          entryIdentity: registry.entryIdentity ?? null,
          entryIdentityBecause: registry.entryIdentityBecause ?? null,
          matchedFormCondition: registry.matchedFormCondition
            ? { text: registry.matchedFormCondition.text, basis: registry.matchedFormCondition.basis }
            : null,
        }
        : {
          found: false,
          nearest: (registry.candidates ?? []).slice(0, 2).map((c) => ({
            canonicalId: c.canonicalId,
            verdict: c.comparison.verdict,
            recallScore: c.recallScore,
          })),
        },
      search: null,
      d1: null,
      candidateId: null,
      reuse: null,
    };

    // 搜尋只在 Registry 找不到時進行 —— 跟 acquireFromPaper 同一條規則。
    if (!registry.found) {
      const search = await searchForFormula({ expression: f.expression, context: f.context ?? "", adapter });
      row.search = {
        result: search.result,
        evidenceLevel: search.evidenceLevel,
        confirmsFormulaInSource: search.confirmsFormulaInSource,
        caveat: search.caveat,
        query: search.query ?? null,
        reason: search.reason ?? null,
        works: (search.works ?? []).map((w) => ({ title: w.title, doi: w.doi, year: w.year })),
      };
      toSubmit.push(f);
    } else {
      row.search = { result: SEARCH_RESULT.NOT_ATTEMPTED, reason: "Registry 已有,不需外求來源", evidenceLevel: "NONE" };
    }
    evidence.rows.push(row);
    process.stderr.write(`  ${f.id} ${f.name}: registry=${registry.found ? registry.where : "NOT_FOUND"} search=${row.search.result}\n`);
  }

  // ── Pass 2 · 提交(只提交 Registry 沒有的) ───────────────────────────────
  const first = await submit({
    installId: "install-pcstest001-userA",
    documentId: ARTICLE.documentId,
    documentTitle: ARTICLE.title,
    formulas: toSubmit.map((f) => ({
      expression: f.expression, spanId: f.spanId, page: f.page, locatorPrecision: f.locatorPrecision,
    })),
    idempotencyKey: "pcs-test-001-userA-pass1",
  });
  evidence.submissionA = { httpStatus: first.httpStatus, outcome: first.body.outcome, status: first.body.status,
    droppedFields: first.body.droppedFields, authorization: first.body.authorization,
    accepted: (first.body.accepted ?? []).length, rejected: (first.body.rejected ?? []).length };

  const byExpression = new Map((first.body.accepted ?? []).map((a) => [a.expression, a]));
  for (const row of evidence.rows) {
    const accepted = byExpression.get(row.extracted);
    if (!accepted) {
      row.d1 = row.registry.found ? "NOT_SUBMITTED_ALREADY_IN_REGISTRY" : "NOT_ACCEPTED";
      continue;
    }
    row.d1 = accepted.admission;
    row.candidateId = accepted.candidateId;
    row.reviewState = accepted.reviewState;
    row.figureAuthorized = accepted.eligibility[USE.SCIENTIFIC_FIGURE].allowed;
    row.analysisAllowed = accepted.eligibility[USE.EXPLORATORY_PREVIEW].allowed;
    row.mustLabel = accepted.eligibility[USE.EXPLORATORY_PREVIEW].mustLabel;
  }

  // ── Pass 3 · 讀回 ────────────────────────────────────────────────────────
  const back = await readBack(ARTICLE.documentId);
  evidence.readBack = { ok: back.ok, count: back.candidates?.length ?? 0 };
  const stored = new Map((back.candidates ?? []).map((c) => [c.expression, c]));
  for (const row of evidence.rows) {
    const found = stored.get(row.extracted);
    row.readBackOk = Boolean(found);
    if (found) {
      row.storedReviewState = found.reviewState;
      row.storedVerifiedByHuman = found.verifiedByHuman;
      row.storedGrantsFigureAuthorization = found.grantsFigureAuthorization;
      row.storedSources = found.sources.map((s) => ({ documentId: s.documentId, spanId: s.spanId, page: s.page, precision: s.locatorPrecision }));
    }
  }

  // ── Pass 4 · 同一篇再提交一次,不得重複建立 ───────────────────────────────
  const beforeRepeat = await readBack(ARTICLE.documentId);
  const repeat = await submit({
    installId: "install-pcstest001-userA",
    documentId: ARTICLE.documentId,
    documentTitle: ARTICLE.title,
    formulas: toSubmit.map((f) => ({
      expression: f.expression, spanId: f.spanId, page: f.page, locatorPrecision: f.locatorPrecision,
    })),
    idempotencyKey: "pcs-test-001-userA-pass2-different-key",
  });
  const afterRepeat = await readBack(ARTICLE.documentId);
  evidence.repeatSubmission = {
    httpStatus: repeat.httpStatus,
    admissions: (repeat.body.accepted ?? []).map((a) => a.admission),
    rejected: (repeat.body.rejected ?? []).map((r) => r.reason),
    candidatesBefore: beforeRepeat.candidates?.length ?? null,
    candidatesAfter: afterRepeat.candidates?.length ?? null,
    sourcesBefore: (beforeRepeat.candidates ?? []).reduce((n, c) => n + c.sources.length, 0),
    sourcesAfter: (afterRepeat.candidates ?? []).reduce((n, c) => n + c.sources.length, 0),
  };

  // ── Pass 5 · 第二位使用者、另一篇文章,找回 A 的共享候選 ──────────────────
  // 刻意只引用其中三條,且用不同的定位 —— 關聯來源與新增候選要能分辨。
  const userBFormulas = toSubmit.slice(0, 3).map((f, i) => ({
    expression: f.expression, spanId: `userB-eq-${i + 1}`, page: 11 + i, locatorPrecision: "SECTION",
  }));
  const second = await submit({
    installId: "install-pcstest001-userB",
    documentId: "PCS-TEST-001-RELATED",
    documentTitle: "A related synthetic note citing three of the same relations",
    formulas: userBFormulas,
    idempotencyKey: "pcs-test-001-userB-pass1",
  });
  evidence.userB = {
    httpStatus: second.httpStatus,
    accepted: (second.body.accepted ?? []).map((a) => ({
      expression: a.expression, candidateId: a.candidateId, admission: a.admission,
      review: a.adjudication?.review ?? null,
      figureAuthorized: a.eligibility[USE.SCIENTIFIC_FIGURE].allowed,
    })),
  };
  for (const row of evidence.rows) {
    const hit = (second.body.accepted ?? []).find((a) => a.expression === row.extracted);
    row.reuse = hit ? hit.admission : "NOT_CITED_BY_USER_B";
  }

  // 重用後每條候選的來源數,證明是關聯而不是重複。
  const afterB = await readBack(ARTICLE.documentId);
  const sourcesByExpression = new Map((afterB.candidates ?? []).map((c) => [c.expression, c.sources.length]));
  for (const row of evidence.rows) {
    if (row.candidateId) row.sourceCountAfterReuse = sourcesByExpression.get(row.extracted) ?? null;
  }

  // ── Pass 6 · 全庫的兩個資格數字 ──────────────────────────────────────────
  const report = await (await fetch(`${API}/api/knowledge/report`)).json();
  evidence.finalReport = {
    status: report.status,
    summary: report.summary,
    eligibility: report.eligibility,
  };

  // eligibilityOf 對每一條讀回的紀錄再算一次,確認後端與前端同一個答案。
  evidence.eligibilityCrossCheck = (afterB.candidates ?? []).map((c) => {
    const local = eligibilityOf(c);
    return {
      id: c.id,
      backendFigure: c.eligibility?.[USE.SCIENTIFIC_FIGURE]?.allowed ?? null,
      localFigure: local[USE.SCIENTIFIC_FIGURE].allowed,
      agree: (c.eligibility?.[USE.SCIENTIFIC_FIGURE]?.allowed ?? null) === local[USE.SCIENTIFIC_FIGURE].allowed,
    };
  });

  writeFileSync(OUT, `${JSON.stringify(evidence, null, 2)}\n`);
  process.stderr.write(`\nevidence written to ${OUT}\n`);
  console.log(JSON.stringify({
    rows: evidence.rows.length,
    registryFound: evidence.rows.filter((r) => r.registry.found).length,
    searchedLive: evidence.rows.filter((r) => r.search?.result === SEARCH_RESULT.BIBLIOGRAPHIC_ONLY).length,
    persisted: evidence.rows.filter((r) => r.candidateId).length,
    readBack: evidence.rows.filter((r) => r.readBackOk).length,
    reusedByB: evidence.rows.filter((r) => r.reuse === "EXISTING_SOURCE_LINKED").length,
    figureAuthorizedAnywhere: evidence.finalReport.eligibility?.SCIENTIFIC_FIGURE,
  }, null, 2));
}

await main();
