// pcs-domain-map.js
// PCS Analysis Core — domain definitions and engine mapping
// Do NOT export fake scores, risk values, or L(t) values.

// Two vocabularies name the same domains, so each node lists both rather than
// deriving one from the other. engineIds are the Title Case keys of
// PCS_ENGINE/output/latest_state.json; apiIds are the snake_case ids of
// /api/domain-readiness. Matching the API against engineIds is what left SPACE
// on UNAVAILABLE while noaa-swpc was live: "space environment" is not
// "space_environment", and human_system and food never matched either.
export const PCS_DOMAINS = [
  { id: "atmosphere",     label: "ATMOSPHERE",     engineIds: ["Atmosphere"],                               apiIds: ["atmosphere"],                                angleRad: (270 * Math.PI) / 180 },
  { id: "ocean",          label: "OCEAN",           engineIds: ["Ocean"],                                    apiIds: ["ocean"],                                     angleRad: (321.4 * Math.PI) / 180 },
  { id: "land",           label: "LAND",            engineIds: ["Geosphere", "Hydrology"],                   apiIds: ["geosphere", "hydrology"],                    angleRad: (12.9 * Math.PI) / 180 },
  { id: "cryosphere",     label: "CRYOSPHERE",      engineIds: ["Cryosphere"],                               apiIds: ["cryosphere"],                                angleRad: (64.3 * Math.PI) / 180 },
  { id: "biosphere",      label: "BIOSPHERE",       engineIds: ["Biosphere", "Food System"],                 apiIds: ["biosphere", "food"],                         angleRad: (115.7 * Math.PI) / 180 },
  { id: "human_activity", label: "HUMAN ACTIVITY",  engineIds: ["Human System", "Energy", "Infrastructure"], apiIds: ["human_system", "energy", "infrastructure"], angleRad: (167.1 * Math.PI) / 180 },
  { id: "space",          label: "SPACE",            engineIds: ["Space Environment"],                       apiIds: ["space_environment"],                         angleRad: (218.6 * Math.PI) / 180 },
];

// Readiness domains that are deliberately not a node on the sphere. Anything
// the API reports that is neither mapped nor listed here is returned as
// unmapped, so a new domain cannot silently vanish the way these three did.
export const UNMAPPED_API_DOMAINS = Object.freeze({
  planetary_common_state: "the PCS state itself, reported as S(t) in the pipeline rather than as a domain",
});

// One readiness domain to one status. The rule is unchanged from the inline
// version it replaces.
export function apiDomainStatus(domain) {
  const statuses = (domain?.datasets || []).map((dataset) => dataset.status);
  if (statuses.includes("live")) return "LIVE";
  if (statuses.includes("delayed")) return "DELAYED";
  if (domain?.connected > 0) return "PARTIAL";
  return "UNAVAILABLE";
}

// Several readiness domains feed one node (LAND = geosphere + hydrology). The
// inline loop this replaces wrote each into the node in turn, so the node
// showed whichever came last. A node is LIVE only when every part is; parts
// that disagree make it PARTIAL. A node with one part reads exactly as before.
function combineParts(parts) {
  if (parts.every((status) => status === "LIVE")) return "LIVE";
  if (parts.some((status) => status === "LIVE" || status === "PARTIAL")) return "PARTIAL";
  if (parts.some((status) => status === "DELAYED")) return "DELAYED";
  return "UNAVAILABLE";
}

export function resolveReadinessStatuses(apiDomains) {
  const byNode = new Map();
  const unmapped = [];
  for (const domain of apiDomains || []) {
    const node = PCS_DOMAINS.find((candidate) => candidate.apiIds.includes(domain?.id));
    if (!node) {
      if (!Object.hasOwn(UNMAPPED_API_DOMAINS, domain?.id)) unmapped.push(domain?.id);
      continue;
    }
    if (!byNode.has(node.id)) byNode.set(node.id, []);
    byNode.get(node.id).push(apiDomainStatus(domain));
  }
  const status = {};
  for (const [nodeId, parts] of byNode) status[nodeId] = combineParts(parts);
  return { status, unmapped };
}

// Two sources write the sphere's node statuses, and they arrive in no fixed
// order: the engine file (a committed snapshot, last regenerated 2026-09-03)
// and /api/domain-readiness (live). The core used to keep one object and let
// the engine file replace it whole, so whenever the engine file landed second
// it erased the live statuses with two-month-old ones. On 2026-11-06 the
// production page fetched readiness at 6.9 s and the engine file at 17.8 s.
//
// So the two are kept as layers and the view is always derived the same way:
// live readiness over the engine fallback. Order of arrival cannot change the
// result. Each source replaces only its own layer, because each payload is a
// complete snapshot of that source.
export function createDomainStatusStore(onChange = () => {}) {
  let engineLayer = {};
  let readinessLayer = {};
  const current = () => ({ ...engineLayer, ...readinessLayer });
  return Object.freeze({
    setEngine(statuses) { engineLayer = { ...statuses }; onChange(current()); },
    setReadiness(statuses) { readinessLayer = { ...statuses }; onChange(current()); },
    current,
  });
}

// Map engine domain status strings to display status
export function engineStatusToDisplay(engineStatus) {
  if (!engineStatus) return "NO_DATA";
  const s = String(engineStatus).toLowerCase();
  if (s === "connected") return "LIVE";
  if (s === "waiting") return "PARTIAL";
  if (s === "partial") return "PARTIAL";
  if (s === "delayed") return "DELAYED";
  if (s === "unavailable" || s === "error") return "UNAVAILABLE";
  return "NO_DATA";
}

// Derive domain status from engine domain_status object (all engine domains for this PCS domain)
export function resolveDomainStatus(engineDomainStatus, domain) {
  const statuses = domain.engineIds
    .map((eid) => engineDomainStatus?.[eid]?.status)
    .filter(Boolean);
  if (statuses.length === 0) return "NO_DATA";
  if (statuses.some((s) => s.toLowerCase() === "connected")) return "LIVE";
  if (statuses.some((s) => s.toLowerCase() === "partial")) return "PARTIAL";
  if (statuses.some((s) => s.toLowerCase() === "waiting")) return "PARTIAL";
  if (statuses.some((s) => s.toLowerCase() === "delayed")) return "DELAYED";
  return "UNAVAILABLE";
}
