import test from "node:test";
import assert from "node:assert/strict";
import {
  phase, phaseEqual, phaseMul, bicharacter, paraIsotopyPhase, rotationPhase,
} from "./pcs-mpli-charged.js";

test("N=2 para isotopy reduces to the B0 Pauli sign", () => {
  // chi(1,1) = q^1 with q = exp(pi*i) = -1, the ZX = -XZ factor.
  assert.equal(paraIsotopyPhase(2, 1, 1).phase.exponent, 1);
  assert.equal(rotationPhase(2, 1).phase.exponent, 1);
  assert.equal(paraIsotopyPhase(2, 0, 1).phase.exponent, 0);
});

test("bicharacter is multiplicative in each charge", () => {
  for (const N of [2, 3, 4, 5, 6]) {
    for (let g = 0; g < N; g++) for (let h = 0; h < N; h++) for (let k = 0; k < N; k++) {
      assert.ok(phaseEqual(
        bicharacter(N, g, (h + k) % N),
        phaseMul(bicharacter(N, g, h), bicharacter(N, g, k)),
      ));
    }
  }
});

test("charges are read modulo N and phases stay exact", () => {
  assert.ok(phaseEqual(bicharacter(3, 4, 5), bicharacter(3, 1, 2)));
  assert.equal(phase(3, 7).exponent, 1);
  assert.throws(() => bicharacter(1, 0, 0));
  assert.throws(() => bicharacter(3, 0.5, 1));
});

test("alignment records do not claim proof or Jaffe-Liu verification", () => {
  const r = paraIsotopyPhase(3, 1, 2);
  assert.equal(r.isProvenEquivalence, false);
  assert.equal(r.isJaffeLiuVerified, false);
  assert.match(r.source, /1602\.02662/);
});

import { stringFourierTransform, braidStatus } from "./pcs-mpli-charged.js";

test("SFT on Z_2 is the Hadamard sign pattern", () => {
  const sft = stringFourierTransform(2, 1);
  assert.deepEqual(sft.terms.map((t) => t.phase.exponent), [0, 1]);
  assert.equal(sft.normalization, "1/sqrt(2)");
  assert.deepEqual(stringFourierTransform(3, 2).terms.map((t) => t.phase.exponent), [0, 2, 1]);
});

test("braid 2-string token applicable, 1-string blocked", () => {
  const b = braidStatus(3);
  assert.equal(b.property, "half-braided");
  assert.equal(b.status, "FIGURE_VERIFIED_2STRING_TOKEN_APPLICABLE_1STRING_BLOCKED");
  assert.equal(b.isJaffeLiuVerified, false);
});
