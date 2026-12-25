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
  //: U4. Short mathematical prose - a theorem in a sentence or two. It used
  //: to classify as FORMULA because it is short and has no blank line.
  PROSE_STATEMENT: 'PROSE_STATEMENT',
  UNKNOWN: 'UNKNOWN',
});

/* Marks of a statement written out in words rather than an expression.
 *
 * Deliberately conservative: the cost of a false positive here is that a user
 * is asked to paste the expression they meant, and the cost of a false
 * negative is a theorem silently stripped of its conditions. But conservative
 * in the OTHER direction too - `x**2 >= x` and `\int_0^1 f` must keep working,
 * so a quantifier word alone is not enough; it has to come with running prose.
 */
const PROSE_WORDS = [
  /\bfor (?:all|every|each|any)\b/i,
  /\bthere (?:exists?|is) (?:an?|some|no)\b/i,
  /\b(?:suppose|assume|let) \w+ (?:be|is|denote)\b/i,
  /\bif\b[\s\S]{3,}\bthen\b/i,
  /\b(?:theorem|lemma|proposition|corollary|conjecture)\b/i,
  /\bhas real part\b/i,
  /\b(?:holds?|satisfies|implies) (?:for|that|the)\b/i,
];

export function prosePresence(text) {
  const indicators = PROSE_WORDS.filter((pattern) => pattern.test(text)).map(String);
  // Running prose, measured as words of three or more letters outside math
  // delimiters. An expression has few; a sentence has many.
  const outsideMath = text.replace(/\$[^$]*\$/g, ' ').replace(/\\\[[\s\S]*?\\\]/g, ' ');
  const words = (outsideMath.match(/[A-Za-z]{3,}/g) ?? []).length;
  return {
    indicators,
    words,
    // One indicator is not enough on its own: `\forall` appears in perfectly
    // good single expressions. It needs the surrounding sentence too.
    isProse: indicators.length > 0 && words >= 6,
  };
}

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
  if (text.length <= 4096 && !/\n\n/.test(text)) {
    const prose = prosePresence(text);
    // U4. Being short and unbroken is not being a formula. A one-paragraph
    // theorem fits inside 4096 characters with no blank line, and classifying
    // it as a single expression sent it down the formula path, where its
    // conditions and quantifiers simply did not exist. That is the silent
    // misread U4 was built to stop, so it is refused here by name rather than
    // left to be discovered downstream.
    if (prose.isProse) {
      return {
        kind: SOURCE_KIND.PROSE_STATEMENT,
        why: 'This reads as a mathematical statement written in prose, not as a single expression.',
        indicators: prose.indicators,
        whatThisMeans:
          'A statement carries conditions, quantifiers and a scope that a bare expression does not. PCS will not treat it as one expression, because doing so drops exactly those parts and nothing downstream would report their absence.',
        whatToDoInstead: [
          'Paste the specific expression you want checked, with its domain and free variables.',
          'Or register the paper and record the statement with its assumptions, so the source contract can say what was established about it.',
        ],
      };
    }
    return { kind: SOURCE_KIND.FORMULA };
  }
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

/** The source with its comments blanked out, every position kept.
 *
 * A theorem behind a `%` is not in the paper. `\%` is a percent sign. */
export const withoutComments = (tex) => tex.replace(/(\\[\s\S])|%[^\n]*/g, (all, escaped) => escaped ?? ' '.repeat(all.length));

/** Which environments of this paper are statements, and of what kind.
 *
 * `\newtheorem{Th}{Theorem}` makes `Th` a theorem. Until 2026-12-25 only the
 * English names were known, and a paper that writes `\begin{Th}` was held as if
 * it stated nothing. The printed title decides. A restatement is not a second
 * theorem. What the paper declares and PCS does not read is returned too, so that
 * it can be said and not passed over. */
export function statementEnvironmentsOf(tex) {
  const source = withoutComments(tex);
  const kinds = { ...STATEMENT_ENVIRONMENTS };
  const notRead = [];
  const declare = (name, title) => {
    if (Object.hasOwn(STATEMENT_ENVIRONMENTS, name)) return;
    const plain = title.replace(/\\[A-Za-z]+\*?|[{}~]/g, ' ').trim();
    const kind = /restat/i.test(plain) ? null : plain.match(/^(?:(?:main|key|basic|technical|auxiliary)\s+)?(theorem|proposition|lemma|corollary|definition|conjecture|assumption|axiom)\b/i);
    if (kind) kinds[name] = STATEMENT_ENVIRONMENTS[kind[1].toLowerCase()];
    else if (!notRead.some((x) => x.name === name)) notRead.push({ name, title: plain });
  };
  for (const m of source.matchAll(/\\newtheorem\*?\s*\{([A-Za-z@]+)\*?\}\s*(?:\[[^\]]*\]\s*)?\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) declare(m[1], m[2]);
  for (const m of source.matchAll(/\\declaretheorem\s*(?:\[([^\]]*)\]\s*)?\{([A-Za-z@]+)\}/g)) {
    declare(m[2], (m[1] ?? '').match(/(?:^|,)\s*(?:name|title|heading)\s*=\s*\{?([^,}]*)/)?.[1] ?? m[2]);
  }
  return { kinds, notRead };
}

/** Structure census of a LaTeX source. Records counts and labels, not text. */
export function readLatexStructure(source) {
  const tex = withoutComments(source);
  const { kinds, notRead } = statementEnvironmentsOf(source);
  const lineOf = (index) => tex.slice(0, index).split('\n').length;
  const statements = [];
  const names = Object.keys(kinds).join('|');
  const re = new RegExp(`\\\\begin\\{(${names})\\}`, 'g');
  let m;
  while ((m = re.exec(tex)) !== null) {
    const end = tex.indexOf(`\\end{${m[1]}}`, m.index);
    const body = end === -1 ? '' : tex.slice(m.index, end);
    const label = body.match(/\\label\{([^}]+)\}/);
    statements.push({
      type: kinds[m[1]],
      label: label ? label[1] : null,
      line: lineOf(m.index),
      characters: body.length,
    });
  }
  const count = (pattern) => (tex.match(pattern) ?? []).length;
  return {
    status: statements.length ? IMPORT_STATUS.EXTRACTION_VERIFIED.id : IMPORT_STATUS.EXTRACTION_HOLD.id,
    ...(statements.length ? {} : {
      why: 'This is LaTeX, but it marks no theorem, lemma, proposition, corollary, definition, conjecture, assumption or axiom. Whatever it claims stands in ordinary sentences, and PCS does not pick claims out of sentences.',
      whatToDoInstead: ['Paste the specific statement or formula you want checked, and say where it comes from.'],
    }),
    statementEnvironmentsNotRead: notRead.filter((x) => tex.includes(`\\begin{${x.name}}`)),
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
    case SOURCE_KIND.PROSE_STATEMENT:
      return {
        ...base,
        status: IMPORT_STATUS.EXTRACTION_HOLD.id,
        why: classified.why,
        indicators: classified.indicators,
        whatThisMeans: classified.whatThisMeans,
        whatToDoInstead: classified.whatToDoInstead,
      };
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
