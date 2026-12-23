#!/usr/bin/env node
/* Build the three-layer dependency graph for a paper.
 *
 *   node build-dependency-layers.mjs <paper.tex> <root-label> [out.json]
 *
 * L1 comes from labelled references in statements, their attached proofs, and
 * sections a deferral named. L2 comes from everywhere else a reference might
 * hide: ordinary section prose, hand-typed numbers, and unnamed back
 * references. L3 stays empty — it is written by a reader, not by this file.
 *
 * The paper's text is not recorded, with one deliberate exception: a
 * candidate edge stores the short phrase that produced it, because a reader
 * cannot judge a candidate without seeing what was matched. Those phrases are
 * reference fragments such as "Lemma~\\ref{lem:x}" or "the previous lemma" —
 * never statement or proof content.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { analyse } from './build-paper-manifest.mjs';
import { locateProof } from './audit-statements.mjs';
import { scopeAudit } from './scope-reading.mjs';
import { createLayeredGraph, MATCH_METHOD, LAYER } from './dependency-layers.mjs';

const STATEMENT_PREFIXES = ['thm:', 'prop:', 'lem:', 'cor:', 'def:', 'conj:'];
const isStatementLabel = (l) => STATEMENT_PREFIXES.some((p) => l.startsWith(p));
/* Was the maximum length of a quoted phrase. Nothing is quoted any more;
 * it is kept as the width of the locator window so a reader opening their
 * own copy sees the same amount of context a reviewer had. */
const CANDIDATE_LOCATOR_WINDOW = 120;

function lineIndexer(tex) {
  const offsets = [0];
  for (let i = 0; i < tex.length; i++) if (tex[i] === '\n') offsets.push(i + 1);
  return (index) => {
    let lo = 0;
    let hi = offsets.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

function sectionSpan(tex, label) {
  const at = tex.indexOf(`\\label{${label}}`);
  if (at === -1) return null;
  const rest = tex.slice(at);
  const next = rest.slice(1).search(/\\(?:sub)*section\{/);
  return { start: at, text: next === -1 ? rest : rest.slice(0, next + 1) };
}

export function buildLayers({ tex, root }) {
  const a = analyse(tex);
  const allLabels = new Set(a.allLabels.keys());
  const lineOf = lineIndexer(tex);
  const graph = createLayeredGraph();

  /* Regions whose references are explicit: a statement, its attached proof,
   * and any section a deferral sent the reader to. Everything outside these
   * is prose, and prose references are candidates. */
  const explicitRegions = [];
  const deferralTargets = new Set();

  for (const statement of a.statements) {
    if (!statement.label) continue;
    const proof = a.proofFor.get(statement.label);
    const found = locateProof({
      tex,
      label: statement.label,
      statement,
      attachedProof: proof,
      allLabels,
    });
    explicitRegions.push({
      owner: statement.label,
      text: statement.body,
      offset: statement.start,
      method: MATCH_METHOD.LABEL_IN_STATEMENT,
    });
    for (const piece of proof ? [proof, ...proof.further] : []) {
      explicitRegions.push({
        owner: statement.label,
        text: piece.body,
        offset: piece.start,
        method: MATCH_METHOD.LABEL_IN_ATTACHED_PROOF,
      });
    }
    for (const target of found?.evidence.targetsDefinedInDocument ?? []) {
      if (!target.startsWith('sec:')) continue;
      const span = sectionSpan(tex, target);
      if (!span) continue;
      deferralTargets.add(target);
      explicitRegions.push({
        owner: statement.label,
        text: span.text,
        offset: span.start,
        method: MATCH_METHOD.LABEL_IN_DEFERRAL_TARGET,
      });
    }
  }

  const seenExplicit = new Set();
  for (const region of explicitRegions) {
    for (const match of region.text.matchAll(/\\(?:ref|eqref)\{([^}]+)\}/g)) {
      for (const part of match[1].split(',')) {
        const to = part.trim();
        if (!to || to === region.owner || !isStatementLabel(to) || !a.byLabel.has(to)) continue;
        const key = `${region.owner}|${to}|${region.method}`;
        if (seenExplicit.has(key)) continue;
        seenExplicit.add(key);
        graph.addExplicit({
          from: region.owner,
          to,
          matchMethod: region.method,
          line: lineOf(region.offset + match.index),
        });
      }
    }
  }

  /* L2. Three sources, all of them questions rather than findings. */
  const covered = [];
  for (const region of explicitRegions) covered.push([region.offset, region.offset + region.text.length]);
  const insideExplicit = (index) => covered.some(([s, e]) => index >= s && index < e);

  const sectionOwnerAt = (index) => {
    let owner = null;
    for (const match of tex.matchAll(/\\(?:sub)*section\{[^}]*\}\s*\\label\{([^}]+)\}/g)) {
      if (match.index > index) break;
      owner = match[1];
    }
    return owner;
  };

  /* Where the reference is, never what it says. The window that used to be
   * quoted is reported as a character range so a reader can open their own
   * copy at the same place; its length is kept because a reviewer wants to
   * know how much context the match had. */
  const SOURCE_SHA256 = createHash('sha256').update(tex).digest('hex');
  const locator = (index, span = CANDIDATE_LOCATOR_WINDOW / 2) => ({
    charStart: Math.max(0, index - span),
    charEnd: Math.min(tex.length, index + span),
    sourceSha256: SOURCE_SHA256,
    note: 'Open the source at this range in your own copy. PCS does not redistribute the text.',
  });

  const seenCandidate = new Set();
  const addCandidate = (from, to, index, method, ambiguity) => {
    const key = `${from}|${to}|${method}`;
    if (seenCandidate.has(key)) return;
    seenCandidate.add(key);
    graph.addCandidate({
      from,
      to,
      sourceLocator: locator(index),
      line: lineOf(index),
      matchMethod: method,
      ambiguity,
      reviewStatus: 'UNREVIEWED',
    });
  };

  // (a) A labelled reference sitting in ordinary section prose.
  for (const match of tex.matchAll(/\\(?:ref|eqref)\{([^}]+)\}/g)) {
    if (insideExplicit(match.index)) continue;
    for (const part of match[1].split(',')) {
      const to = part.trim();
      if (!isStatementLabel(to) || !a.byLabel.has(to)) continue;
      const from = sectionOwnerAt(match.index);
      if (!from) continue;
      addCandidate(
        from,
        to,
        match.index,
        MATCH_METHOD.LABEL_IN_SECTION_PROSE,
        'The reference is in section prose, not inside a statement or a proof. It may introduce, summarise or compare rather than depend.',
      );
    }
  }

  // (b) A hand-typed number: "Theorem 2.19". There is no way to tell whether
  // it means a result in this paper or in a cited work.
  for (const match of tex.matchAll(/\b(Theorem|Proposition|Lemma|Corollary)\s+(\d+(?:\.\d+)*)/g)) {
    const from = sectionOwnerAt(match.index);
    if (!from) continue;
    addCandidate(
      from,
      `UNRESOLVED:${match[1]} ${match[2]}`,
      match.index,
      MATCH_METHOD.HAND_TYPED_NUMBER,
      'A hand-typed number. This document numbers its results automatically, so this most likely names a result in a cited work, not in this paper. Unresolved either way.',
    );
  }

  // (c) "the previous lemma" — a reference with no target at all.
  for (const match of tex.matchAll(/\bthe\s+(?:previous|preceding|last|above)\s+(lemma|proposition|theorem|result|estimate|bound)\b/gi)) {
    const from = sectionOwnerAt(match.index);
    if (!from) continue;
    addCandidate(
      from,
      `UNRESOLVED:${match[0]}`,
      match.index,
      MATCH_METHOD.UNNAMED_BACK_REFERENCE,
      'An unnamed back reference. Resolving it requires reading the surrounding text; guessing the nearest preceding statement would be a fabrication.',
    );
  }

  const statements = a.statements.filter((s) => s.label).map((s) => s.label);
  const statistics = graph.statistics(root, statements.length);
  const r1 = graph.reachable(1, root);
  const r2 = graph.reachable(2, root);

  /* Candidate edges leave from a section, not from a statement, so a walk
   * rooted at a statement cannot traverse them. That makes
   * "reachable with candidates" equal to L1 reachability for structural
   * reasons, not because the candidates turned out to be worthless. Reporting
   * the bare number would be read as "the candidate layer found nothing",
   * which is a different and false claim. */
  const candidatesStartAtSections = graph.l2.every((e) => !isStatementLabel(e.from));
  if (candidatesStartAtSections && graph.l2.length) {
    statistics.L2.reachableWithCandidates = null;
    statistics.L2.reachableWithCandidatesMeans =
      'Not computed, and not zero. Every candidate edge here leaves from a section label, while the walk starts at a statement, so no candidate edge is traversable from the root. The number would say something about the shape of the graph, not about the paper. Attaching these references to the statements near them would be a guess, so the tool does not.';
  }

  return {
    schemaVersion: 'pcs-mvl-dependency-layers-0.2.0',
    builtAtUtc: new Date().toISOString(),
    source: { sha256: createHash('sha256').update(tex).digest('hex'), bytes: Buffer.byteLength(tex) },
    schemaVersionNote:
      'Schema 0.2.0 replaced every candidate edge\'s quotedReference with a sourceLocator. Earlier builds of this file published 20,241 characters of the source in 170 quoted phrases; they are removed, the 170 edges are unchanged, and the removal does not reach commits already pushed.',
    textWithheld:
      'No text from the source is recorded anywhere in this file. A candidate edge records where its reference sits — a character range and the source hash — so a reader can open the same place in their own legally obtained copy. The paper carries the arXiv perpetual non-exclusive licence 1.0, which grants arXiv the right to distribute it and grants no third party the right to redistribute it.',
    licence: {
      source: 'arXiv perpetual, non-exclusive licence 1.0 (arxiv.org/licenses/nonexclusive-distrib/1.0)',
      verifiedFrom: 'the abstract page of arXiv:2611.38136, read 2026-12-19',
      redistributionByPcs: 'NOT_AUTHORIZED',
      correction: 'An earlier record of this release stated the paper was CC BY 4.0 and used that to justify keeping quoted excerpts. That was never checked against arXiv and is wrong.',
    },
    layerMeanings: LAYER,
    statistics,
    reachability: {
      L1Only: [...r1.keys()].sort(),
      addedByCandidates: [...r2.keys()].filter((label) => !r1.has(label)).sort(),
      addedByCandidatesMeans:
        'Nodes added by candidate edges are NOT reachable in any confirmed sense. They are listed so a reader can see what the candidate layer would change if it were believed, which it should not be until reviewed. An empty list does not mean the candidate layer is worthless: see statistics.L2.',
      /* Named REACHABILITY_NOT_ESTABLISHED, not "unreachable". The earlier
       * name claimed more than the walk can support: it said these are
       * unreachable under every rule, when all that was shown is that two
       * parsing rules did not reach them. A dependency carried in prose, or
       * one the author never wrote down, is invisible to both. */
      reachabilityNotEstablished: statements.filter((label) => !r1.has(label) && !r2.has(label)).sort(),
      reachabilityNotEstablishedMeans:
        'Reachability from the root was NOT ESTABLISHED for these, by explicit references or by candidate ones. That is a statement about the parser, not about the paper: it does not assert that they are unreachable under every possible mathematical dependency. It is also not an accusation — a statement the main theorem does not use should be here, and some of these are plainly auxiliary results for other parts of the paper.',
    },
    deferralTargetsFollowed: [...deferralTargets].sort(),
    /* U7, gap 10. Every arrow below can be correct and the argument still be
     * broken: a lemma proved for n <= 10^6 supporting a theorem about every
     * integer records a perfectly accurate L1 edge. The layers say what the
     * paper refers to. This says whether what it refers to is big enough.
     *
     * Read from the statement bodies, over the EXPLICIT edges only. A
     * candidate edge is a reference the tool guessed at; accusing a paper of
     * over-reach on the strength of a guessed dependency would be two guesses
     * stacked. The widenings found here do not alter l1, l2 or l3. */
    scope: scopeAudit({
      statements: Object.fromEntries(
        a.statements.filter((st) => st.label).map((st) => [st.label, st.body]),
      ),
      edges: graph.l1.map((e) => ({ from: e.from, to: e.to })),
    }),
    scopeNote:
      'Computed over L1 only, from the statement text. A scope this reader cannot read is '
      + 'NOT_ESTABLISHED and is listed apart from the widenings: refusing to compare is not '
      + 'a finding of over-reach.',
    l1: graph.l1,
    l2: graph.l2,
    l3: graph.l3,
    l3Note:
      'Empty by construction. A confirmed logical dependency is written by a reader with a stated reason; no part of this tool can add one.',
    limitations: [
      'An argument that uses a result without referring to it at all is invisible to every layer here.',
      'Section ownership for a candidate edge is the nearest preceding labelled sectioning command, which attributes a reference to a section rather than to the sentence that made it.',
      'Hand-typed numbers and unnamed back references are recorded with no target resolved. Resolving them by proximity would invent dependencies.',
      'An explicit reference inside a proof is still only a reference. Whether the proof needs it is an L3 question and L3 is empty.',
    ],
  };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const [texPath, root = 'thm:rh', outPath] = process.argv.slice(2);
  if (!texPath) {
    console.error('usage: node build-dependency-layers.mjs <paper.tex> [root-label] [out.json]');
    process.exit(2);
  }
  const result = buildLayers({ tex: readFileSync(texPath, 'utf8'), root });
  const json = JSON.stringify(result, null, 2) + '\n';
  if (outPath) {
    writeFileSync(outPath, json);
    console.error(`wrote ${outPath}`);
  } else {
    process.stdout.write(json);
  }
}
