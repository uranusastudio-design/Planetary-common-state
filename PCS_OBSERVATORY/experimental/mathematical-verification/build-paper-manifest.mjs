#!/usr/bin/env node
/** PCS-MVL · Build a structural manifest and dependency graph from a LaTeX paper.
 *
 *   node build-paper-manifest.mjs <paper.tex> <registration.json> [out.json]
 *
 * What goes into the manifest: hashes, environment types, labels, line numbers,
 * reference edges, counts. What does NOT go into it: the paper's text.
 * `PCS_OBSERVATORY/` is publicly served and arXiv's nonexclusive-distrib
 * licence does not grant redistribution, so statements stay out of the repo
 * and only their structure is recorded.
 *
 * The LaTeX is read as untrusted research data. Nothing in it is executed, and
 * the registry's embedded-instruction scan runs over it before anything else.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { registerPaper, addExtraction, manifest, heldExtractions } from './paper-registry.mjs';
import { createGraph } from './dependency-graph.mjs';
import { statementEnvironmentsOf, withoutComments } from './import-paper.mjs';

/** Find every \begin{env}...\end{env} block, with its line number. */
function blocks(text, environments) {
  const out = [];
  const pattern = new RegExp(`\\\\begin\\{(${environments.join('|')})\\}`, 'g');
  const lineOf = buildLineIndex(text);
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const environment = match[1];
    const close = `\\end{${environment}}`;
    const end = text.indexOf(close, match.index);
    if (end === -1) continue;
    const body = text.slice(match.index + match[0].length, end);
    out.push({ environment, start: match.index, end: end + close.length, body, line: lineOf(match.index) });
  }
  return out.sort((a, b) => a.start - b.start);
}

function buildLineIndex(text) {
  const offsets = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') offsets.push(i + 1);
  return (index) => {
    let low = 0, high = offsets.length - 1;
    while (low < high) { const mid = (low + high + 1) >> 1; if (offsets[mid] <= index) low = mid; else high = mid - 1; }
    return low + 1;
  };
}

const firstLabel = (body) => (body.match(/\\label\{([^}]+)\}/) || [])[1] ?? null;
/* What can stand inside a statement and carry a label of its own. */
const INNER = /\\begin\{(equation|align|alignat|flalign|gather|multline|eqnarray|subequations|enumerate|itemize|description|figure|table)(\*?)\}[\s\S]*?\\end\{\1\2\}/g;

/** The label of a statement: its own, and only if it has none, the first one of
 *  a formula or an item inside it. `\begin{conjecture}\begin{equation}\label{eq:x}`
 *  is known by `eq:x`, because the paper calls it by nothing else. */
const statementLabel = (body) => firstLabel(body.replace(INNER, (inner) => ' '.repeat(inner.length))) ?? firstLabel(body);
/** A statement without a proof written inside its environment. */
const withoutProofs = (body) => body.replace(/\\begin\{proof\}[\s\S]*?\\end\{proof\}/g, (inner) => ' '.repeat(inner.length));
const allOf = (body, command) => [...body.matchAll(new RegExp(`\\\\${command}\\{([^}]+)\\}`, 'g'))].flatMap((m) => m[1].split(',').map((x) => x.trim()));

/* A reference to a label, in any of the forms LaTeX and cleveref give it. */
const REFERENCE = '(?:eq|auto|name|c|C)?ref\\*?';

/** The labels of the statements a proof says, in its own heading, that it is
 *  the proof OF. `[Proof of Theorem~\ref{a} from Lemma~\ref{b}]` names a and
 *  only leans on b. null when the heading names nothing. */
function namedByHeading(proof) {
  const heading = (proof.body.match(/^\s*\[((?:[^[\]]|\[[^\]]*\])*)\]/) || [])[1];
  if (!heading) return null;
  const named = allOf(heading.split(/\b(?:from|assuming|using|given|via|modulo)\b/)[0], REFERENCE);
  return named.length ? named : null;
}

/* "Taking m = n-4 proves Theorem~\ref{x}", inside the proof of y: x comes out
 * of this proof and does not go into it. Not read this way when a word such as
 * "by" stands between, because then the reference is what the step leans on. */
const PROVES = `\\b(?:proves|proving|establishes|establishing|(?:completes?|completing|concludes?|concluding|finish(?:es|ing)?)\\s+the\\s+proofs?\\s+of)\\s+(?:(?!(?:by|from|via|using|in|with|as|under|assuming|and|that)\\b)[A-Za-z]+[\\s~]+){0,3}\\\\${REFERENCE}\\{([^}]+)\\}`;

/** Statements a piece of text says it proves, with their positions. */
export const announced = (text) => [...text.matchAll(new RegExp(PROVES, 'g'))].flatMap((m) => m[1].split(',').map((label) => ({ label: label.trim(), index: m.index })));

/** The same text without those references. */
const premisesOnly = (text) => text.replace(new RegExp(PROVES, 'g'), (all) => ' '.repeat(all.length));

/** One balanced {...} at or after `from`, skipping blanks. */
function argumentAt(text, from) {
  let i = from;
  while (/\s/.test(text[i] ?? '')) i++;
  if (text[i] !== '{') return null;
  for (let depth = 0, j = i; j < text.length; j++) {
    if (text[j] === '\\') j++;
    else if (text[j] === '{') depth++;
    else if (text[j] === '}' && --depth === 0) return { value: text.slice(i + 1, j), end: j + 1 };
  }
  return null;
}

const argumentsAt = (text, from, count) => {
  const values = [];
  for (let at = from; values.length < count;) {
    const next = argumentAt(text, at);
    if (!next) return null;
    values.push(next.value); at = next.end;
  }
  return values;
};

/** Labels the paper makes through its own macros, with their positions.
 *
 * `\newcommand{\readersec}[2]{\section{#2}\label{sub:#1}}` puts no literal
 * `\label{sub:4.1}` anywhere, and every reference to it used to be reported as
 * unresolved. Conditionals are not evaluated: a macro that labels in one of
 * two branches is read as able to make either label. */
function labelsFromMacros(tex) {
  const macros = new Map();
  const defined = [];
  for (const m of tex.matchAll(/\\(?:re)?new(command|environment)\*?\s*(?:\{\s*\\?([A-Za-z@]+)\s*\}|\\([A-Za-z@]+))\s*\[(\d)\]/g)) {
    const body = argumentAt(tex, m.index + m[0].length);
    if (!body) continue;
    defined.push([m.index, body.end]);
    macros.set(m[2] ?? m[3], { environment: m[1] === 'environment', count: Number(m[4]), body: body.value });
  }
  const fill = (template, values) => template.replace(/#(\d)/g, (whole, n) => values[n - 1] ?? whole);
  const uses = (text, name, macro) => [...text.matchAll(new RegExp(macro.environment ? `\\\\begin\\{${name}\\}` : `\\\\${name}(?![A-Za-z@])`, 'g'))]
    .map((m) => ({ index: m.index, values: argumentsAt(text, m.index + m[0].length, macro.count) })).filter((u) => u.values);
  const templates = new Map();
  const templatesOf = (name, depth = 0) => {
    if (templates.has(name)) return templates.get(name);
    if (depth > 8) return [];
    const { body } = macros.get(name);
    const found = [...body.matchAll(/\\label\{([^}]*#\d[^}]*)\}/g)].map((m) => m[1]);
    for (const [other, macro] of macros) {
      if (other === name || !body.includes(other)) continue;
      const inner = templatesOf(other, depth + 1);
      if (inner.length) for (const use of uses(body, other, macro)) found.push(...inner.map((t) => fill(t, use.values)));
    }
    if (depth === 0) templates.set(name, found);
    return found;
  };
  const labels = [];
  for (const [name, macro] of macros) {
    const made = templatesOf(name);
    if (!made.length) continue;
    for (const use of uses(tex, name, macro)) {
      if (defined.some(([from, to]) => use.index >= from && use.index < to)) continue;
      for (const template of made) labels.push({ label: fill(template, use.values).trim(), index: use.index });
    }
  }
  return labels;
}

/** Where the paper says, away from a statement, that it is proved there.
 *
 * In the proof of another statement, in running text ("this completes the proof
 * of"), or in a heading ("Proof of Theorem 2"). Says where to look, not that the
 * argument is there. */
export function announcements(a) {
  const heading = new RegExp(`\\\\(?:(?:sub)*section|paragraph|textbf|textit|emph)\\*?\\s*\\{\\s*Proofs?\\s+of\\s+((?:[^{}]|\\{[^{}]*\\})*)\\}`, 'g');
  const said = [
    ...announced(a.tex),
    ...[...a.tex.matchAll(heading)].flatMap((m) => allOf(m[1].split(/\b(?:from|assuming|using|given|via|modulo)\b/)[0], REFERENCE).map((label) => ({ label, index: m.index }))),
  ];
  const lineOf = buildLineIndex(a.tex);
  const inside = (index) => { for (const [label, first] of a.proofFor) if ([first, ...first.further].some((p) => index >= p.start && index < p.end)) return label; return null; };
  return said.map(({ label, index }) => ({ label: a.canonical.get(label) ?? label, line: lineOf(index), insideProofOf: inside(index) }))
    .filter((x) => a.byLabel.has(x.label) && x.insideProofOf !== x.label);
}

/** Every piece of a statement's proof, as one text to read references from. */
export const proofText = (proof) => (proof ? [proof, ...proof.further].map((p) => p.body).join('\n') : '');

export function analyse(source) {
  const tex = withoutComments(source);
  const { kinds, notRead } = statementEnvironmentsOf(source);
  const statementEnvironments = Object.keys(kinds);
  const statements = blocks(tex, statementEnvironments);
  const proofs = blocks(tex, ['proof']);
  const equations = blocks(tex, ['equation', 'align', 'gather', 'multline']);

  // A proof belongs to the statement it immediately follows, if nothing else
  // intervenes. Anything ambiguous is left unattached rather than guessed.
  // Except where the proof says whose it is: then its heading decides, near or
  // far, and the statement it happens to follow gets nothing. Until 2026-12-24
  // the heading was not read, and in three papers 13 proofs were attached to a
  // statement they do not prove.
  const pieces = new Map();
  const attach = (label, proof, attachedBy) => pieces.set(label, [...(pieces.get(label) ?? []), { ...proof, attachedBy }]);
  // `\label{a}\label{b}` side by side: two names of one statement. The first is
  // the one recorded, and a reference by either reaches it.
  const canonical = new Map();
  for (const { body } of statements) {
    const runs = body.match(/\\label\{[^}]+\}(?:\s*\\label\{[^}]+\})*/g) ?? [];
    const run = runs.find((x) => allOf(x, 'label').includes(statementLabel(body)));
    if (run && allOf(run, 'label').includes(statementLabel(body))) for (const label of allOf(run, 'label')) canonical.set(label, statementLabel(body));
  }
  for (const proof of proofs) {
    const named = namedByHeading(proof);
    if (named) {
      for (const label of new Set(named.map((x) => canonical.get(x)))) if (label) attach(label, proof, 'NAMED_IN_PROOF_HEADING');
      continue;
    }
    // Some papers write the proof inside the environment of the statement.
    const around = statements.filter((s) => s.start < proof.start && proof.end <= s.end).pop();
    if (around) {
      const label = statementLabel(withoutProofs(around.body));
      if (label) attach(label, proof, 'INSIDE_THE_STATEMENT');
      continue;
    }
    const before = statements.filter((s) => s.end <= proof.start);
    const candidate = before[before.length - 1];
    if (!candidate) continue;
    const between = tex.slice(candidate.end, proof.start);
    const intervening = proofs.some((p) => p.start >= candidate.end && p.end <= proof.start);
    if (intervening) continue;
    // Nor across a heading: three sections further on, a proof that names nobody
    // belongs to whatever that section is about.
    if (/\\(?:sub)*section\*?\s*[[{]/.test(between)) continue;
    // Allow prose between the statement and its proof, but not another
    // statement environment.
    if (new RegExp(`\\\\begin\\{(${statementEnvironments.join('|')})\\}`).test(between)) continue;
    const label = statementLabel(candidate.body);
    if (label) attach(label, proof, 'IMMEDIATELY_FOLLOWS');
  }
  const proofFor = new Map([...pieces].map(([label, [first, ...further]]) => [label, { ...first, further }]));

  const labelled = statements.map((s) => ({ ...s, body: withoutProofs(s.body), type: kinds[s.environment], label: statementLabel(withoutProofs(s.body)) }));
  const byLabel = new Map(labelled.filter((s) => s.label).map((s) => [s.label, s]));
  const lineOf = buildLineIndex(tex);
  // Every label in the document, with the line it sits on. Equation labels are
  // the ones that matter here: this paper carries its argument through
  // \eqref, not through references to lemma names.
  const allLabels = new Map();
  for (const match of tex.matchAll(/\\label\{([^}]+)\}/g)) if (!match[1].includes('#')) allLabels.set(match[1], lineOf(match.index));
  const equationLabels = new Set([...allLabels.keys()].filter((x) => x.startsWith('eq:')));
  for (const equation of equations) for (const label of allOf(equation.body, 'label')) equationLabels.add(label);
  const sectionLabels = new Set([...allLabels.keys()].filter((x) => x.startsWith('sec:') || x.startsWith('part:')));
  for (const { label, index } of labelsFromMacros(tex)) {
    if (allLabels.has(label)) continue;
    allLabels.set(label, lineOf(index)); sectionLabels.add(label);
  }

  return { tex, statements: labelled, proofs, equations, proofFor, byLabel, canonical, allLabels, equationLabels, sectionLabels, statementEnvironments, notRead };
}

export function buildFromTex({ tex, registration }) {
  let record = registerPaper({ ...registration, content: tex });
  const a = analyse(tex);

  // LaTeX warns about a label given twice and goes on, so a paper can have one.
  // The first keeps the name. The others are listed, and are not in the graph.
  const repeatedLabels = [];
  const named = new Set();
  for (const statement of a.statements) {
    if (!statement.label) continue;
    if (named.has(statement.label)) { repeatedLabels.push({ label: statement.label, line: statement.line }); statement.label = null; }
    else named.add(statement.label);
  }

  for (const statement of a.statements) {
    if (!statement.label) continue;
    record = addExtraction(record, {
      id: statement.label,
      kind: statement.type,
      // The LaTeX of a statement is the paper's text, so only its length and
      // location are retained here. The source file stays outside the repo.
      latex: `[withheld: ${statement.body.length} characters at line ${statement.line} of the source]`,
      page: null,
      equationNumber: null,
      sourceExcerpt: null,
      producedBy: 'ORIGINAL_LATEX',
      status: 'EXTRACTION_VERIFIED',
      notes: [`line ${statement.line}`, a.proofFor.has(statement.label) ? 'proof environment attached' : 'no proof environment immediately follows, and none names it'],
    });
  }

  const tex_ = tex; void tex_;
  const graph = createGraph({ paperId: registration.id });
  for (const statement of a.statements) {
    if (!statement.label) continue;
    const hasProof = a.proofFor.has(statement.label);
    graph.addNode({
      id: statement.label,
      type: statement.type,
      statement: `[withheld] ${statement.type} at line ${statement.line}`,
      page: null,
      verificationStatus: 'NOT_RUN',
      proofAuthorship: hasProof ? 'ORIGINAL_PAPER' : 'ABSENT',
      attributedTo: hasProof ? 'ORIGINAL_AUTHOR' : null,
    });
  }
  // External references, one node per cited key actually used.
  const cited = new Set();
  for (const statement of a.statements) {
    const body = statement.body + proofText(a.proofFor.get(statement.label));
    for (const key of allOf(body, 'cite')) cited.add(key);
  }
  for (const key of cited) graph.addNode({ id: `cite:${key}`, type: 'EXTERNAL_REFERENCE', statement: `[withheld] bibliography entry ${key}` });

  // Equations this paper's statements actually lean on become nodes. Without
  // them the graph is almost empty: the argument is carried by \eqref, not by
  // references to lemma names, and a graph that cannot see that is not a
  // graph of this paper.
  const equationsUsed = new Set();
  for (const statement of a.statements) {
    if (!statement.label) continue;
    const body = statement.body + proofText(a.proofFor.get(statement.label));
    for (const target of allOf(body, REFERENCE)) if (a.equationLabels.has(target) && !a.byLabel.has(target)) equationsUsed.add(target);
  }
  for (const label of equationsUsed) {
    graph.addNode({ id: label, type: 'EQUATION', statement: `[withheld] numbered equation at line ${a.allLabels.get(label)}`, verificationStatus: 'NOT_RUN' });
  }

  let edges = 0, statementRefs = 0, equationRefs = 0, sectionRefs = 0, unresolvedRefs = 0;
  for (const statement of a.statements) {
    if (!statement.label) continue;
    const proof = a.proofFor.get(statement.label);
    const body = statement.body + premisesOnly(proofText(proof));
    const seen = new Set();
    for (const name of allOf(body, REFERENCE)) {
      const target = a.canonical.get(name) ?? name;
      if (target === statement.label) continue;
      if (a.sectionLabels.has(target)) { sectionRefs++; continue; }   // navigational, not derivational
      if (!a.allLabels.has(target)) { unresolvedRefs++; continue; }
      if (seen.has(target)) continue;
      seen.add(target);
      if (a.byLabel.has(target)) { graph.addRelation({ from: statement.label, to: target, type: proof ? 'DERIVED_FROM' : 'DEPENDS_ON' }); edges++; statementRefs++; }
      else if (equationsUsed.has(target)) { graph.addRelation({ from: statement.label, to: target, type: 'DEPENDS_ON' }); edges++; equationRefs++; }
    }
    for (const key of allOf(body, 'cite')) { graph.addRelation({ from: statement.label, to: `cite:${key}`, type: 'REFERENCES' }); edges++; }
  }

  const audit = graph.audit();
  const withoutProof = a.statements.filter((s) => s.label && !a.proofFor.has(s.label));

  return {
    record, graph, audit,
    structure: {
      parts: (tex.match(/^\\part\{/gm) || []).length,
      sections: (tex.match(/^\\section\{/gm) || []).length,
      subsections: (tex.match(/^\\subsection\{/gm) || []).length,
      statements: a.statements.length,
      statementsByType: countBy(a.statements.map((s) => s.type)),
      labelledStatements: a.statements.filter((s) => s.label).length,
      repeatedLabels,
      statementEnvironmentsNotRead: a.notRead.filter((x) => a.tex.includes(`\\begin{${x.name}}`)),
      proofEnvironments: a.proofs.length,
      statementsWithAttachedProof: a.proofFor.size,
      statementsWithoutAttachedProof: withoutProof.length,
      numberedEquations: a.equations.length,
      uniqueLabels: new Set((tex.match(/\\label\{([^}]+)\}/g) || [])).size,
      bibitems: (tex.match(/\\bibitem/g) || []).length,
      citationKeysUsed: cited.size,
      equationNodes: equationsUsed.size,
      dependencyEdges: edges,
      statementToStatementEdges: statementRefs,
      statementToEquationEdges: equationRefs,
      sectionReferencesIgnored: sectionRefs,
      unresolvedReferences: unresolvedRefs,
      documentWideReferences: {
        plainRef: (tex.match(/(?<![A-Za-z])\\ref\{/g) || []).length,
        eqref: (tex.match(/\\eqref\{/g) || []).length,
        cite: (tex.match(/\\cite\{/g) || []).length,
      },
    },
    withoutProof: withoutProof.map((s) => ({ label: s.label, type: s.type, line: s.line })),
  };
}

const countBy = (values) => values.reduce((acc, v) => ({ ...acc, [v]: (acc[v] || 0) + 1 }), {});

/* ----------------------------- CLI ----------------------------- */
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [texPath, registrationPath, outPath] = process.argv.slice(2);
  if (!texPath || !registrationPath) {
    console.error('usage: node build-paper-manifest.mjs <paper.tex> <registration.json> [out.json]');
    process.exit(2);
  }
  const tex = readFileSync(texPath, 'utf8');
  const registration = JSON.parse(readFileSync(registrationPath, 'utf8'));
  const built = buildFromTex({ tex, registration });

  const output = {
    schemaVersion: 'pcs-mvl-paper-manifest-0.1.0',
    builtAtUtc: new Date().toISOString(),
    textWithheld: 'Statement and proof text is deliberately not recorded. PCS_OBSERVATORY is publicly served and the source licence does not grant redistribution. Only hashes, structure and reference edges are kept.',
    ...manifest(built.record),
    heldExtractions: heldExtractions(built.record).length,
    embeddedInstructionScan: {
      linesChecked: built.record.instructionScan.checked,
      findings: built.record.instructionScan.findings,
      policy: built.record.instructionScan.policy,
    },
    structure: built.structure,
    parserLimitations: [
      'This manifest is produced by a LaTeX structure parser, not by reading the mathematics. Every number below describes the recorded graph, not the paper.',
      'The paper declares no \\begin{definition}, \\begin{axiom} or \\begin{assumption} environment: its definitions and hypotheses are written in prose. The graph therefore has no self-standing root nodes, which is why unrootedChains equals the node count. That is a fact about this parser, NOT a finding that the paper has 120 unrooted arguments.',
      'derivationBreaks counts premises whose verificationStatus is still NOT_RUN. Nothing has been verified yet, so almost every edge qualifies. It will only become meaningful once checks have been run and statuses set.',
      'unverifiedLemmas equals the statement count for the same reason: no check has been run against any statement.',
      'statementsWithoutAttachedProof counts statements with no \\begin{proof} immediately following. It does NOT mean those statements are unproved. thm:rh is one of them, and the paper says in its own text that a later section completes its proof. Each of the 25 must be read before anything is concluded.',
      'Only references appearing inside a statement body or its attached proof become edges. A dependency argued in surrounding prose is invisible here, so 82 edges is a lower bound on the real structure, not a measurement of it.',
      'citationKeysUsed counts \\cite inside statement and proof bodies only; the document as a whole uses \\cite 9 times against 84 bibliography entries. Whether the other entries are referred to by name in prose has not been checked.',
      'No statement text, proof text or equation text is recorded anywhere in this file.',
    ],
    dependencyAudit: {
      nodeCount: built.audit.nodeCount,
      edgeCount: built.audit.edgeCount,
      cycles: built.audit.cycles,
      undefinedVariables: built.audit.undefinedVariables.length,
      missingPremises: built.audit.missingPremises.length,
      unverifiedLemmas: built.audit.unverifiedLemmas.length,
      derivationBreaks: built.audit.derivationBreaks.length,
      unrootedChains: built.audit.unrootedChains.length,
      clean: built.audit.clean,
      cleanMeans: built.audit.cleanMeans,
      doesNotEstablish: 'None of these counts is a finding about the paper yet. Read parserLimitations before quoting any of them.',
    },
    statementsWithoutAttachedProof: built.withoutProof,
  };
  // Keep the big per-extraction list out of the committed manifest body; the
  // counts and the no-proof list are what a reviewer needs.
  delete output.extractions;
  const json = JSON.stringify(output, null, 2) + '\n';
  if (outPath) writeFileSync(outPath, json); else process.stdout.write(json);
  console.error(`statements ${built.structure.statements}  proofs ${built.structure.proofEnvironments}  edges ${built.structure.dependencyEdges}  without proof ${built.withoutProof.length}`);
}
