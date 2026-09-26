/**
 * cutover-inputs.mjs — the fixed input set for the Phase 3B cutover census: every corpus case, the
 * primitive test paper, the 3A.1 mixed papers, the 3B witnesses and a few phenomenon texts from the old tests.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CORPUS } from "./corpus-check.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const EXTRA = [
  ["RICH-1", "We study the velocity field u of an incompressible fluid flow. Let R be a rotation matrix in SO(3). The metric has a coordinate singularity at r = 2M."],
  ["RICH-2", "The manifold is homeomorphic to the three-sphere S^3. A state trajectory x: [0,T] -> R^3 is continuous. The function f(x) = x^2 is continuous."],
  ["RICH-3", "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A), then a = {aij }, where aij ∈ A."],
  ["RICH-4", "A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1"],
  ["RICH-5", "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. Consider a periodic orbit of the flow."],
  ["RICH-6", "Let M be a compact simply connected manifold. Consider a periodic orbit γ of the flow."],
  ["PHEN-1", "The flow develops singularities and blow-up in finite time."],
  ["PHEN-2", "The rigid body rotates with angular velocity ω about a physical axis; spinning is observed."],
  ["PHEN-3", "Heat diffuses through the plate; the temperature field relaxes to equilibrium."],
  ["UNIT-SPHERE", "The theorem explicitly concerns a unit sphere and its surface topology."],
  ["PLUS-X-CONE", "A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0)."],
];
export const INPUTS = [
  ...CORPUS.cases.map((c) => [c.id, c.text]),
  ["TEST-PAPER", readFileSync(path.join(here, "..", "primitive-binding-test-paper.md"), "utf8")],
  ...EXTRA,
];
