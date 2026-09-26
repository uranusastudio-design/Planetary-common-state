/**
 * declared-sources.mjs — Node-only loader that reads the Earth, Deep Space, analysis-core and built-in
 * declarations exactly as the production pages load them, and hands them to pcs-semantic-declared.js.
 *
 * Read-only. It evaluates the same script files index.html loads, in an isolated vm context with an
 * empty global, and never calls a calculation. It is used by the tests and the report, not by any page.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { LOADED_SCRIPTS } from "./pcs-semantic-producers.js";
import { observeDeepSpace, observeEarth, observeAnalysisCore, observeBuiltInProfiles } from "./pcs-semantic-declared.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const OBSERVATORY = path.join(here, "..");
const read = (f) => readFileSync(path.join(OBSERVATORY, f), "utf8");

/** Script sources index.html loads, in order, with the cache-busting query removed. */
export function indexScripts() {
  return [...read("index.html").matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1].replace(/\?v=[^"]*$/, ""));
}

/** Evaluate one IIFE data/registry script with an empty global object, returning what it exposed. */
function evaluateGlobal(file) {
  const g = {};
  vm.runInNewContext(read(file), { window: g, globalThis: g, self: g }, { filename: file, timeout: 60000 });
  return g;
}

export function loadDeepSpace() {
  const deep = indexScripts().filter((s) => String(LOADED_SCRIPTS[s] || "").startsWith("DEEP_SPACE"));
  const dataFiles = deep.filter((s) => s.startsWith("./data/solar-system/normalized/"));
  const datasets = dataFiles.map((s) => {
    const g = evaluateGlobal(s.slice(2));
    const [global, value] = Object.entries(g)[0];
    return { file: s, global, value };
  });
  const registry = evaluateGlobal("deep-space-registry.js").PCSDeepSpaceRegistry;
  const layerModules = deep.filter((s) => !dataFiles.includes(s) && s !== "./deep-space-registry.js");
  return { scripts: deep, datasets, bodyRegistry: registry.BODY_REGISTRY, layerModules };
}

/** The WEATHER_LAYER_CONFIG object literal from app.js, evaluated with its one free identifier stubbed. */
export function loadEarthLayerConfig() {
  const app = read("app.js");
  const start = app.indexOf("const WEATHER_LAYER_CONFIG = {");
  const end = app.indexOf("\n};", start);
  const literal = app.slice(start + "const WEATHER_LAYER_CONFIG = ".length, end + 2);
  return vm.runInNewContext(`(${literal})`, { WEATHER_PROXY_BASE: "(backend base URL, not declared here)" });
}

export async function loadDeclaredObservations() {
  const deep = loadDeepSpace();
  const layerConfig = loadEarthLayerConfig();
  const earthModules = indexScripts().filter((s) => ["./owid-geographic-layer.js", "./geographic-markers.js"].includes(s));
  const [math, phen, beh] = await Promise.all([import("../pcs-math-profile.js"), import("../pcs-phenomenon-profile.js"), import("../pcs-dynamic-behavior-profile.js")]);
  return {
    inputs: { deep, layerConfig, earthModules },
    deepSpace: observeDeepSpace(deep),
    earth: observeEarth({ layerConfig, liveLayers: null, modules: earthModules }),
    analysisCore: observeAnalysisCore(read("pcs-analysis-core.js")),
    builtIn: observeBuiltInProfiles({ math: math.BUILT_IN_PROFILES, phenomena: phen.BUILT_IN_PHENOMENON_PROFILES, behaviors: beh.BUILT_IN_BEHAVIOR_PROFILES }),
  };
}
