/* Records what the real SymPy engine answers for the claims used by
 * cross-env-scenarios.mjs, so a browser, which has no Python, can be given the
 * same answers Node is given. Self-authored claims only.
 *
 *   MVL_PYTHON=... node test-support/record-engine-responses.mjs
 */
import { writeFileSync } from 'node:fs';
import { execute } from '../execution-record.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';
import { CLAIMS, responseKey } from './cross-env-scenarios.mjs';

const real = createSympyRunner(process.env.MVL_PYTHON);
const responses = {};
for (const claim of Object.values(CLAIMS)) {
  await execute(claim, { runner: async (payload) => (responses[responseKey(payload)] = await real(payload)) });
}
writeFileSync(new URL('./engine-responses.json', import.meta.url), `${JSON.stringify(responses, null, 1)}\n`);
console.log(Object.entries(responses).map(([key, value]) => `${key} -> ${value.status}`).join('\n'));
