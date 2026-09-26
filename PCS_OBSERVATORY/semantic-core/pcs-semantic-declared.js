/**
 * pcs-semantic-declared.js — shadow observers for producers that are NOT source text (Phase 3A.2 §9–§12).
 *
 * Earth layers, Deep Space and the analysis-core sphere are not paper language, so they are never pushed
 * through the semantic extractor. Each gets the record its own source class calls for:
 *
 *   Deep Space   DECLARED_DATA  dataset manifests, the body registry, and (module-level) catalogue layers
 *   Earth        DECLARED_DATA  the static layer configuration, and the backend capability payload when present
 *   analysis core PCS_INTERNAL  an emblem PCS draws for its own abstract state S(t)
 *   built-in profiles PCS_INTERNAL  author-built demo representations
 *
 * Every field is copied from what the source declares. Nothing is inferred to complete a record: an Earth
 * layer config does not declare a frame, so its frame is null and listed as missing. Nothing here reads or
 * changes a calculation: these functions take already-loaded declarations and return frozen records.
 */

import { declaredDataRecord, internalRecord } from "./pcs-semantic-admission.js";
import { deepFreeze } from "./pcs-semantic-schema.js";

export const DECLARED_OBSERVERS_VERSION = "pcs-semantic-declared-v1";

const nonEmpty = (list) => { const out = list.filter((x) => x && Object.values(x).some((v) => v !== undefined && v !== null && v !== "")); return out.length ? out : null; };
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));

/** One Deep Space dataset manifest (a data/solar-system/normalized/*.js global). */
export function deepSpaceDatasetRecord(file, globalName, d) {
  const frame = d.referenceFrame ?? ([d.referenceSystem, d.referencePlane].filter(Boolean).join("; ") || null);
  const epoch = d.coverage || d.timeScale || d.catalogEpochPolicy || d.epoch
    ? clean({ coverage: d.coverage ? `${d.coverage.start} — ${d.coverage.end}` : null, time_scale: d.timeScale ?? null, epoch_policy: d.catalogEpochPolicy ?? null, epoch: d.epoch ?? null })
    : null;
  return declaredDataRecord({
    source_id: d.datasetId ?? d.pipelineId ?? file,
    declared_by: "DATASET_MANIFEST",
    schema: d.schemaVersion != null ? `${globalName} schemaVersion ${d.schemaVersion}` : null,
    declared_representation: d.positionMode ?? d.interpolation ?? null,
    quantity: d.catalogEphemeris ?? null,
    frame,
    epoch,
    provenance: nonEmpty([clean({ source: d.source ?? null, url: d.sourceUrl ?? null, urls: d.sourceUrls ?? null, generated_at: d.generatedAt ?? null, file })]),
    purpose: d.visualizationContract ?? d.classification ?? null,
    observation_depth: "DATASET",
  });
}

/** One body of PCSDeepSpaceRegistry.BODY_REGISTRY. */
export function deepSpaceBodyRecord(id, b) {
  return declaredDataRecord({
    source_id: `deep-space-registry:${id}`,
    declared_by: "BODY_REGISTRY",
    schema: "PCSDeepSpaceRegistry.BODY_REGISTRY",
    declared_representation: b.type ?? null,
    quantity: clean({ name: b.name ?? null, naif_id: b.naifId ?? null, radius_km: b.radiusKm ?? null }),
    frame: b.coordinateFrame ?? null,
    epoch: b.orbit?.epoch ?? null,
    provenance: nonEmpty([clean({ ephemeris: b.ephemerisSource ?? null, orbital_data: b.orbitalDataSource ?? null, data_status: b.dataStatus ?? null })]),
    purpose: b.visualizationStatus ?? null,
    notes: b.visualizationScale ? `visualization scale: ${b.visualizationScale}` : null,
    observation_depth: "OBJECT",
  });
}

/** A loaded layer module whose catalogue the shadow does not parse: observed as a source, fields left missing. */
export function moduleRecord(file, declared_by) {
  return declaredDataRecord({ source_id: file, declared_by, observation_depth: "MODULE",
    notes: "loaded by the page and visible; its catalogue content is not parsed by the shadow, so every declared field is missing" });
}

export function observeDeepSpace({ datasets = [], bodyRegistry = {}, layerModules = [] }) {
  return deepFreeze([
    ...datasets.map(({ file, global, value }) => deepSpaceDatasetRecord(file, global, value)),
    ...Object.entries(bodyRegistry).map(([id, b]) => deepSpaceBodyRecord(id, b)),
    ...layerModules.map((file) => moduleRecord(file, "DEEP_SPACE_LAYER_MODULE")),
  ]);
}

/** One entry of app.js WEATHER_LAYER_CONFIG. The config declares no frame and no epoch; they stay missing. */
export function earthConfigRecord(id, c) {
  return declaredDataRecord({
    source_id: `earth-layer:${id}`,
    declared_by: "WEATHER_LAYER_CONFIG",
    schema: c.capabilityId ? `capability:${c.capabilityId}` : null,
    declared_representation: c.kind ?? null,
    quantity: c.metricLabel ?? c.label ?? null,
    frame: null,
    epoch: null,
    provenance: nonEmpty([clean({ provider: c.provider ?? null, backend_route: c.path ?? null, dataset_id: c.datasetId ?? null, slug: c.slug ?? null })]),
    purpose: Array.isArray(c.legend) ? c.legend.join(" / ") : null,
    observation_depth: "RECORD",
  });
}

/** One layer of the backend /api/layers payload (only when a payload is available). */
export function earthLiveRecord(layer) {
  return declaredDataRecord({
    source_id: `earth-live:${layer.layer_id || layer.id}`,
    declared_by: "BACKEND_LAYER_CAPABILITY",
    schema: layer.schema_version ?? null,
    declared_representation: layer.visualization?.kind ?? null,
    quantity: layer.units ?? layer.visualization?.units ?? null,
    frame: null,
    epoch: layer.latest_observation_time ?? null,
    provenance: nonEmpty([clean({ provider: layer.provider ?? null, retrieved_at: layer.latest_retrieval_time ?? null, runtime_status: layer.runtime_status ?? null })]),
    purpose: layer.label ?? null,
    observation_depth: "RECORD",
  });
}

export function observeEarth({ layerConfig = {}, liveLayers = null, modules = [] }) {
  return deepFreeze([
    ...Object.entries(layerConfig).map(([id, c]) => earthConfigRecord(id, c)),
    ...(Array.isArray(liveLayers) ? liveLayers.map(earthLiveRecord) : []),
    ...modules.map((file) => moduleRecord(file, "EARTH_LAYER_MODULE")),
  ]);
}

/**
 * The analysis-core sphere. Its classification rests on a code fact the test re-derives: the body of
 * drawSphere reads no engine or observation state — only the canvas size and the animation angle.
 */
export const ANALYSIS_CORE_STATE = Object.freeze(["domainStatus", "PIPELINE", "PIPELINE_DETAIL", "geographicContext", "selectedItem", "ENGINE_STATE_URL"]);

export function drawSphereBody(source) {
  const start = source.indexOf("function drawSphere() {");
  if (start < 0) return null;
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  return null;
}

export function observeAnalysisCore(source) {
  const body = drawSphereBody(source);
  const reads = body ? ANALYSIS_CORE_STATE.filter((name) => new RegExp(`\\b${name}\\b`).test(body)) : null;
  return deepFreeze([internalRecord({
    source_id: "pcs-analysis-core.js#drawSphere",
    representation: "SYSTEM_STATE_EMBLEM",
    purpose: "A fixed 2D disc labelled S(t): an emblem of the abstract PCS system state, not a geometric object from any source",
    driven_by: body ? (reads.length ? reads : ["canvas size", "animation angle"]) : null,
    provenance: [{ module: "pcs-analysis-core.js", function: "drawSphere", header: "PCS Analysis Core V1 — Abstract system-state sphere" }],
  })]);
}

/** Author-built demo profiles (P18): one PCS_INTERNAL record per drawn object, phenomenon and behavior. */
export function observeBuiltInProfiles({ math = {}, phenomena = {}, behaviors = {} }) {
  const out = [];
  for (const [id, p] of Object.entries(math)) {
    for (const [i, o] of (p.objects || []).entries()) {
      out.push(internalRecord({ source_id: `built-in:${id}:object:${i}`, representation: o.type ?? null, purpose: `author-built demo profile "${p.label ?? id}"`,
        driven_by: ["BUILT_IN_PROFILES"], provenance: [{ module: "pcs-math-profile.js", profile: id }] }));
    }
  }
  const listed = (group, module, label) => {
    for (const [id, list] of Object.entries(group)) {
      for (const [i, item] of (Array.isArray(list) ? list : [list]).entries()) {
        out.push(internalRecord({ source_id: `built-in:${id}:${label}:${i}`, representation: item?.phenomenon_family ?? item?.behavior_family ?? item?.family ?? item?.type ?? null,
          purpose: `author-built demo ${label} for "${id}"`, driven_by: [module], provenance: [{ module, profile: id }] }));
      }
    }
  };
  listed(phenomena, "pcs-phenomenon-profile.js", "phenomenon");
  listed(behaviors, "pcs-dynamic-behavior-profile.js", "behavior");
  return deepFreeze(out);
}
