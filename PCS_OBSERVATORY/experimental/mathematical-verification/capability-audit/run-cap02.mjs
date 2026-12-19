const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { extractFormulas } = await import(`${MVL}/formulas.mjs`);
const { checkWithSympy, refuteWithWitness, CHECK_STATUS } = await import(`${MVL}/proof-check.mjs`);
const { createRunner } = await import(`${MVL}/sympy-runner.mjs`).catch(() => ({}));

/* Domain inference, with the condition written where a paper writes it. */
const domainCases = {
  bare: String.raw`\begin{equation}\label{e1} \zeta(s) = \sum_{n=1}^{\infty} n^{-s} \end{equation}`,
  withCondition: String.raw`\begin{equation}\label{e2} \zeta(s) = \sum_{n=1}^{\infty} n^{-s}, \quad \Re s > 1 \end{equation}`,
  divisionRisk: String.raw`\begin{equation}\label{e3} f(x) = \frac{1}{x - 1} \end{equation}`,
};
const domains = {};
for (const [k, tex] of Object.entries(domainCases)) {
  const f = extractFormulas(tex)[0];
  domains[k] = { latex: f?.latex, role: f?.role, domain: f?.domain };
}
console.log('=== domain inference ===');
console.log(JSON.stringify(domains, null, 2));
console.log('\n=== CHECK_STATUS vocabulary ===');
console.log(Object.keys(CHECK_STATUS).join(', '));
