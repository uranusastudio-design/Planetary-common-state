const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Moon renderer loads the CORS-enabled official LROC WAC global mosaic directly", () => {
  const app = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
  const lunarConfig = app.slice(app.indexOf("const LUNAR_IMAGERY_CONFIG"), app.indexOf("const PLANET_IMAGERY_CONFIG"));
  assert.match(lunarConfig, /planetarymaps\.usgs\.gov/);
  assert.match(lunarConfig, /LAYERS=LROC_WAC/);
  assert.match(lunarConfig, /WIDTH=1024&HEIGHT=512/);
  assert.doesNotMatch(lunarConfig, /api\/astronomy\/lunar-image/);
});
