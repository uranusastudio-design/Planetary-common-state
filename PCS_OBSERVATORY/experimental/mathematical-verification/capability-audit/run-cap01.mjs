import { CASES, REFERENCE } from './cases-cap01.mjs';
const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { extractFormulas, classifyRole, inferDomain, summarise } = await import(`${MVL}/formulas.mjs`);
const { importSource } = await import(`${MVL}/import-paper.mjs`);
const { collectLabels, locateProof } = await import(`${MVL}/audit-statements.mjs`);

const out = {};
for (const [name, tex] of Object.entries(CASES)) {
  const imported = importSource(tex);
  const formulas = extractFormulas(tex);
  const labels = collectLabels(tex);
  out[name] = {
    importedStatements: imported.statements?.length ?? null,
    statementKinds: (imported.statements ?? []).map((s) => s.kind ?? s.environment ?? '?'),
    labels: labels.map?.((l) => l.label ?? l) ?? labels,
    formulaCount: formulas.length,
    formulaRoles: formulas.map((f) => f.role),
    inferredDomains: formulas.map((f) => f.domain),
    /* The questions CAP-01 actually asks. */
    detectedPrimitivity: /primitive/.test(tex),
    detectedQuantifier: (tex.match(/\b(every|there exists|for all|some)\b/gi) ?? []),
  };
}
console.log(JSON.stringify({ reference: REFERENCE, cases: out }, null, 2));
