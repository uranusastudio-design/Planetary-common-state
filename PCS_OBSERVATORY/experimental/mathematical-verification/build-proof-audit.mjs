#!/usr/bin/env node
/* Build the proof-location audit for a paper.
 *
 *   node build-proof-audit.mjs <paper.tex> <root-label> [out.json]
 *
 * Reads the LaTeX source, locates each statement's proof, and walks the
 * dependency graph outward from a root statement so the statements the main
 * theorem actually rests on can be read first. The source text is not
 * recorded in the output: only labels, line numbers and classifications.
 *
 * The output deliberately contains no count of "missing proofs". There is a
 * count of statements whose proof this search did not locate, which is a
 * different thing and is labelled as such.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { analyse, proofText } from './build-paper-manifest.mjs';
import { locateProof, reachableFrom, PROOF_LOCATION, PROOF_VALIDITY } from './audit-statements.mjs';

const STATEMENT_PREFIXES = ['thm:', 'prop:', 'lem:', 'cor:', 'def:', 'conj:'];
const isStatementLabel = (l) => STATEMENT_PREFIXES.some((p) => l.startsWith(p));

/* The span of a sectioning command, from its \label to the next sectioning
 * command at any level. Crude: a section that contains subsections is cut at
 * the first of them. That under-reads rather than over-reads, which is the
 * safe direction for a dependency claim. */
function sectionSpan(tex, label) {
  const at = tex.indexOf(`\\label{${label}}`);
  if (at === -1) return null;
  const rest = tex.slice(at);
  const next = rest.slice(1).search(/\\(?:sub)*section\{/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

export function buildAudit({ tex, root }) {
  const a = analyse(tex);
  const allLabels = new Set(a.allLabels.keys());

  /* The region that argues a statement: its own body, its attached proof,
   * and — this paper defers constantly — the section a deferral sends the
   * reader to. Without the third, the main theorem depends on nothing, which
   * would be a claim about the parser, not the paper. */
  const located = new Map();
  const regionOf = new Map();
  for (const s of a.statements) {
    if (!s.label) continue;
    const found = locateProof({
      tex,
      label: s.label,
      statement: s,
      attachedProof: a.proofFor.get(s.label),
      allLabels,
    });
    if (!found) continue;
    located.set(s.label, found);

    let region = s.body + proofText(a.proofFor.get(s.label));
    const deferredTo = found.evidence.targetsDefinedInDocument ?? [];
    for (const target of deferredTo) {
      if (!target.startsWith('sec:')) continue;
      const span = sectionSpan(tex, target);
      if (span) region += '\n' + span;
    }
    regionOf.set(s.label, region);
  }

  // Edges: a statement depends on every statement its region refers to.
  // Equation references are followed separately; a chain of equations is not
  // a chain of statements.
  const edges = [];
  for (const [label, region] of regionOf) {
    const refs = new Set();
    for (const m of region.matchAll(/\\(?:eq|auto|name|c|C)?ref\*?\{([^}]+)\}/g)) {
      for (const part of m[1].split(',')) refs.add(a.canonical.get(part.trim()) ?? part.trim());
    }
    for (const target of refs) {
      if (target === label) continue;
      if (!isStatementLabel(target)) continue;
      if (!a.byLabel.has(target)) continue;
      edges.push({ from: label, to: target, relation: 'DEPENDS_ON' });
    }
  }

  const reach = reachableFrom({ edges, root });

  const statements = [];
  for (const s of a.statements) {
    if (!s.label) continue;
    const found = located.get(s.label);
    if (!found) continue;
    statements.push({
      ...found,
      type: s.environment,
      line: a.allLabels.get(s.label) ?? found.evidence.statementLine,
      depthFromRoot: reach.has(s.label) ? reach.get(s.label) : null,
      reachableFromRoot: reach.has(s.label),
      /* Not "unreachable": only that two parsing rules did not reach it. */
      reachabilityStatus: reach.has(s.label)
        ? 'REACHABLE_BY_EXPLICIT_REFERENCE'
        : 'REACHABILITY_NOT_ESTABLISHED',
      dependsOn: edges.filter((e) => e.from === s.label).map((e) => e.to),
      dependedOnBy: edges.filter((e) => e.to === s.label).map((e) => e.from),
    });
  }

  const byLocation = {};
  for (const id of Object.keys(PROOF_LOCATION)) {
    byLocation[id] = statements.filter((s) => s.proofLocation === id).length;
  }

  // Reading order: what the root rests on, nearest first, and among equals
  // the ones whose proof was not located.
  const priority = statements
    .filter((s) => s.reachableFromRoot)
    .sort((x, y) => {
      if (x.depthFromRoot !== y.depthFromRoot) return x.depthFromRoot - y.depthFromRoot;
      const w = (s) => (s.proofLocation === 'PROOF_NOT_LOCATED' ? 0 : s.proofLocation === 'DEFERRED_PROOF_TARGET_MISSING' ? 1 : 2);
      return w(x) - w(y);
    })
    .map((s) => ({ label: s.label, type: s.type, line: s.line, depth: s.depthFromRoot, proofLocation: s.proofLocation }));

  return {
    schemaVersion: 'pcs-mvl-proof-audit-0.1.0',
    builtAtUtc: new Date().toISOString(),
    textWithheld: 'The paper\u2019s text is not recorded here. Locations are label names and line numbers in the source the hash below identifies.',
    source: { sha256: createHash('sha256').update(tex).digest('hex'), bytes: Buffer.byteLength(tex), root },
    proofValidity: {
      everyStatement: PROOF_VALIDITY.NOT_ASSESSED,
      why: 'This run located proofs. It did not read one. Locating and checking are separate passes and separate claims.',
    },
    counts: {
      labelledStatements: statements.length,
      reachableFromRoot: statements.filter((s) => s.reachableFromRoot).length,
      reachabilityNotEstablished: statements.filter((s) => !s.reachableFromRoot).length,
      reachabilityNotEstablishedMeans:
        'The explicit-reference walk did not reach these from the root. That is a property of the parsing rule, not a finding that they are unreachable under every possible mathematical dependency, and not an accusation: a statement the main theorem does not use should be here.',
      byProofLocation: byLocation,
      proofNotLocated: byLocation.PROOF_NOT_LOCATED,
      proofNotLocatedMeans:
        'The number of statements where THIS SEARCH found nothing. It is not a number of missing proofs, and it must not be quoted as one. A statement moves out of this bucket by being read, not by being counted again.',
      logicalGapsConfirmed: 0,
      logicalGapsConfirmedMeans:
        'Zero, and it can only be set by a person who read the mathematics. This tool cannot raise it.',
    },
    locationMeanings: PROOF_LOCATION,
    readingOrder: {
      policy: 'Outward from the root theorem by dependency depth, not by page order. A statement the main theorem cannot reach is not urgent, however unproved it looks.',
      root,
      first: priority.slice(0, 40),
    },
    statements: statements.sort((x, y) => x.line - y.line),
    limitations: [
      'Reachability follows \\ref and \\eqref inside statement bodies and their attached proofs. An argument that names a result in prose without referencing its label is invisible here.',
      'Only labels prefixed thm:, prop:, lem:, cor:, def:, conj: are treated as statements. A statement labelled some other way is missed.',
      'A deferral is accepted when the sentence names a label the document defines. Whether the text there proves the statement is not checked.',
      'INLINE_PROOF is a hint from prose markers, not a finding. It is the weakest classification here.',
      'EXTERNAL_THEOREM records that a citation sits next to the statement. Whether the cited work contains the result, and whether its hypotheses hold here, is unchecked.',
      'None of this reads an argument. proofValidity is NOT_ASSESSED everywhere, by construction.',
    ],
  };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const [texPath, root = 'thm:rh', outPath] = process.argv.slice(2);
  if (!texPath) {
    console.error('usage: node build-proof-audit.mjs <paper.tex> [root-label] [out.json]');
    process.exit(2);
  }
  const audit = buildAudit({ tex: readFileSync(texPath, 'utf8'), root });
  const json = JSON.stringify(audit, null, 2) + '\n';
  if (outPath) {
    writeFileSync(outPath, json);
    console.error(`wrote ${outPath}`);
  } else {
    process.stdout.write(json);
  }
}
