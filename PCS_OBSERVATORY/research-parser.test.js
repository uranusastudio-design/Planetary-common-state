const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

const paper = `A Real Test Paper\n\nAbstract\nWe measure temperature T in K.\n\n1 Introduction\nThe observation uses dataset D.\n\nMethods\nE = T + P\nPressure P is measured in Pa.\n\nResults\nThe result is reported.\n\nReferences\n[1] Lorenz, E. N. Available Potential Energy, 1955.`;

test("paper parser detects source structure without invented facts", async () => {
  const artifact = await Core.normalizeTextArtifact({ title: "A Real Test Paper", text: paper, pages: [{ page: 1, text: paper }], source: "TEST FIXTURE" });
  assert.ok(artifact.sections.some((section) => /Methods/i.test(section.title)));
  assert.ok(artifact.equations.some((equation) => /E\s*=/.test(equation.text)));
  assert.ok(artifact.variables.some((variable) => variable.symbol === "T"));
  assert.ok(artifact.units.some((unit) => unit.unit === "K"));
  assert.equal(artifact.references.length, 1);
  assert.equal(artifact.authors, null);
});

test("valid JSON and CSV model parsing retains explicit schema", async () => {
  const json = await Core.normalizeModelArtifact({ title: "Energy model", format: "json", rawData: JSON.stringify({ inputs: ["T"], variables: ["E"], equations: ["E = T + P"], outputs: ["E"] }) });
  assert.equal(json.variables[0].symbol, "E");
  assert.equal(json.inputs[0], "T");
  const csv = await Core.normalizeModelArtifact({ title: "Table", format: "csv", rawData: "temperature [K],site\n280,A\n281,B" });
  assert.deepEqual(csv.parsedData.headers, ["temperature [K]", "site"]);
  assert.equal(csv.parsedData.columns[0].type, "numeric");
  assert.equal(csv.parsedData.columns[0].unit, "K");
  assert.equal(csv.parsedData.columns[1].type, "text");
});

test("invalid JSON is rejected and never becomes analyzable", async () => {
  await assert.rejects(Core.normalizeModelArtifact({ format: "json", rawData: "{not valid}" }), { code: "INVALID_MODEL_FILE" });
});
