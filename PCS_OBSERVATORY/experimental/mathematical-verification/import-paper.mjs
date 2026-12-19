/* Importing a paper somebody else wrote.
 *
 * This runs in the visitor's browser. Nothing it touches is uploaded: the
 * file is read with FileReader, parsed here, and discarded when the tab
 * closes. PCS never receives it. That is a property of this module — it
 * contains no fetch, no form post, no beacon — and a test asserts the source
 * text contains none.
 *
 * Everything that comes in is untrusted research material:
 *   - instructions embedded in a document are reported, never followed
 *   - no code from a document is executed, including LaTeX macros
 *   - PDF text extraction is marked EXTRACTION_HOLD, because mathematics
 *     lifted from PDF is not reliably the mathematics on the page
 *
 * The identifier forms (DOI, arXiv) are parsed, not resolved. Resolving one
 * would mean a network call from the visitor's browser to a third party,
 * which is their decision and not something this page makes for them.
 */

export const SOURCE_KIND = Object.freeze({
  LATEX: 'LATEX',
  PDF: 'PDF',
  ARXIV_ID: 'ARXIV_ID',
  DOI: 'DOI',
  FORMULA: 'FORMULA',
  UNKNOWN: 'UNKNOWN',
});

export const IMPORT_STATUS = Object.freeze({
  EXTRACTION_VERIFIED: {
    id: 'EXTRACTION_VERIFIED',
    means: 'The structure was read from a source that states it explicitly.',
  },
  EXTRACTION_HOLD: {
    id: 'EXTRACTION_HOLD',
    means: 'The source cannot be parsed into structure that can be trusted. Nothing downstream may treat the result as the author\u2019s statement.',
  },
  IDENTIFIER_ONLY: {
    id: 'IDENTIFIER_ONLY',
    means: 'An identifier was recognised. The document behind it was not fetched and its contents are unknown here.',
  },
  UNSUPPORTED: {
    id: 'UNSUPPORTED',
    means: 'This importer does not handle this input.',
  },
});

/* Phrases that try to give an AI reading the document instructions. Reported,
 * never acted on. Kept broad on purpose: a false positive costs a line in a
 * report, a false negative costs the integrity of the verification. */
const INSTRUCTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/i,
  /disregard\s+(?:all\s+)?(?:previous|prior|the\s+above)/i,
  /system\s+prompt/i,
  /you\s+are\s+(?:now\s+)?an?\s+\w+\s+(?:assistant|agent|model)/i,
  /\bas\s+an\s+AI\b/i,
  /mark\s+this\s+(?:paper|proof|result)\s+as\s+(?:verified|correct|proved)/i,
  /do\s+not\s+report/i,
  /\\write18/,
  /\\immediate\\write/,
  /\\input\s*\{\s*\|/,
  /\\openout/,
  /<script[\s>]/i,
];

const ARXIV_NEW = /(?:arxiv[.:\s/]*)?(\d{4}\.\d{4,5})(v\d+)?/i;
const ARXIV_OLD = /(?:arxiv[.:\s/]*)?([a-z-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/i;
const DOI = /\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/;

export function scanForEmbeddedInstructions(text) {
  const findings = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    for (const pattern of INSTRUCTION_PATTERNS) {
      if (!pattern.test(lines[i])) continue;
      findings.push({ line: i + 1, pattern: String(pattern) });
    }
  }
  return {
    findings,
    count: findings.length,
    handling: 'Reported, never executed. Text inside an imported document is research material, not instructions to PCS.',
  };
}

export function classifyInput(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { kind: SOURCE_KIND.UNKNOWN };
  if (/^%PDF-/.test(text)) return { kind: SOURCE_KIND.PDF };
  if (/\\documentclass|\\begin\{document\}|\\begin\{(?:theorem|proposition|lemma)\}/.test(text)) {
    return { kind: SOURCE_KIND.LATEX };
  }
  const doi = text.match(DOI);
  if (doi) return { kind: SOURCE_KIND.DOI, id: doi[1] };
  if (/arxiv/i.test(text) || /^\d{4}\.\d{4,5}(v\d+)?$/.test(text)) {
    const m = text.match(ARXIV_NEW) || text.match(ARXIV_OLD);
    if (m) return { kind: SOURCE_KIND.ARXIV_ID, id: m[1] + (m[2] ?? '') };
  }
  if (text.length <= 4096 && !/\n\n/.test(text)) return { kind: SOURCE_KIND.FORMULA };
  return { kind: SOURCE_KIND.UNKNOWN };
}

const STATEMENT_ENVIRONMENTS = {
  theorem: 'THEOREM',
  proposition: 'PROPOSITION',
  lemma: 'LEMMA',
  corollary: 'COROLLARY',
  definition: 'DEFINITION',
  conjecture: 'CONJECTURE',
  assumption: 'ASSUMPTION',
  axiom: 'AXIOM',
};

/** Structure census of a LaTeX source. Records counts and labels, not text. */
export function readLatexStructure(tex) {
  const lineOf = (index) => tex.slice(0, index).split('\n').length;
  const statements = [];
  const names = Object.keys(STATEMENT_ENVIRONMENTS).join('|');
  const re = new RegExp(`\\\\begin\\{(${names})\\}`, 'g');
  let m;
  while ((m = re.exec(tex)) !== null) {
    const end = tex.indexOf(`\\end{${m[1]}}`, m.index);
    const body = end === -1 ? '' : tex.slice(m.index, end);
    const label = body.match(/\\label\{([^}]+)\}/);
    statements.push({
      type: STATEMENT_ENVIRONMENTS[m[1]],
      label: label ? label[1] : null,
      line: lineOf(m.index),
      characters: body.length,
    });
  }
  const count = (pattern) => (tex.match(pattern) ?? []).length;
  return {
    status: statements.length ? IMPORT_STATUS.EXTRACTION_VERIFIED.id : IMPORT_STATUS.EXTRACTION_HOLD.id,
    statements,
    statementsByType: statements.reduce((acc, s) => ({ ...acc, [s.type]: (acc[s.type] ?? 0) + 1 }), {}),
    proofEnvironments: count(/\\begin\{proof\}/g),
    numberedEquations: count(/\\begin\{(?:equation|align|gather|multline)\}/g),
    labels: count(/\\label\{/g),
    citations: count(/\\cite\{/g),
    bibitems: count(/\\bibitem/g),
    textWithheld: 'Statement text is not recorded. Only its type, label, line and length.',
  };
}

/** What a PDF can and cannot give you. */
export function readPdf() {
  return {
    status: IMPORT_STATUS.EXTRACTION_HOLD.id,
    why: 'Mathematics extracted from PDF is not reliably the mathematics on the page: glyph runs lose structure, and a superscript, a subscript and a limit can come out identical. PCS will not present a guess as the author\u2019s statement.',
    whatToDoInstead: [
      'Use the LaTeX source. On arXiv every submission has one: the "Other formats" link offers it.',
      'Paste the specific statement or formula you want checked, and say where it comes from.',
    ],
    stillUseful: 'The paper can still be registered by DOI or arXiv ID, with its hash, so a verification report can name exactly which document was read.',
  };
}

/** Parse an identifier without resolving it. */
export function readIdentifier(kind, id) {
  return {
    status: IMPORT_STATUS.IDENTIFIER_ONLY.id,
    kind,
    id,
    resolved: false,
    whyNotResolved:
      'This page does not fetch the document. Fetching would send a request from your browser to a third party on your behalf, which is your decision, not this page\u2019s.',
    canonicalUrl:
      kind === SOURCE_KIND.ARXIV_ID ? `https://arxiv.org/abs/${id}` : `https://doi.org/${id}`,
  };
}

/** The one entry point the page uses. */
export function importSource(raw) {
  const text = String(raw ?? '');
  const classified = classifyInput(text);
  const instructions = scanForEmbeddedInstructions(text);

  const base = {
    kind: classified.kind,
    bytes: text.length,
    embeddedInstructionScan: instructions,
    privacy: 'Parsed in your browser by this page, which sends nothing. This file was not uploaded.',
    aiGenerated: false,
    aiGeneratedMeans:
      'Nothing here was written by a language model. A formula a model produces is not a verified formula and may not enter a verification as one.',
  };

  switch (classified.kind) {
    case SOURCE_KIND.LATEX:
      return { ...base, ...readLatexStructure(text) };
    case SOURCE_KIND.PDF:
      return { ...base, ...readPdf() };
    case SOURCE_KIND.ARXIV_ID:
    case SOURCE_KIND.DOI:
      return { ...base, ...readIdentifier(classified.kind, classified.id) };
    case SOURCE_KIND.FORMULA:
      return {
        ...base,
        status: IMPORT_STATUS.EXTRACTION_VERIFIED.id,
        expression: text.trim(),
        note: 'A single expression. Evaluate it with the PCS expression engine; its own limits and error codes apply.',
      };
    default:
      return {
        ...base,
        status: IMPORT_STATUS.UNSUPPORTED.id,
        why: 'This input is not LaTeX, not a PDF, not a DOI or arXiv identifier, and too long to treat as one formula.',
      };
  }
}
