import { CASES } from './cases-cap01.mjs';
const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { importSource } = await import(`${MVL}/import-paper.mjs`);
const { extractFormulas } = await import(`${MVL}/formulas.mjs`);
console.log('--- full importSource(A) ---');
console.log(JSON.stringify(importSource(CASES.A_complete), null, 2).slice(0, 1800));
console.log('\n--- extractFormulas on display math ---');
console.log(JSON.stringify(extractFormulas(String.raw`\begin{equation}\label{eq:x} \zeta(s) = \sum_{n=1}^{\infty} n^{-s} \end{equation}`), null, 2).slice(0, 900));
