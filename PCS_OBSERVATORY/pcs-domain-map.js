// pcs-domain-map.js
// PCS Analysis Core — domain definitions and engine mapping
// Do NOT export fake scores, risk values, or L(t) values.

export const PCS_DOMAINS = [
  { id: "atmosphere",     label: "ATMOSPHERE",     engineIds: ["Atmosphere"],                               angleRad: (270 * Math.PI) / 180 },
  { id: "ocean",          label: "OCEAN",           engineIds: ["Ocean"],                                    angleRad: (321.4 * Math.PI) / 180 },
  { id: "land",           label: "LAND",            engineIds: ["Geosphere", "Hydrology"],                   angleRad: (12.9 * Math.PI) / 180 },
  { id: "cryosphere",     label: "CRYOSPHERE",      engineIds: ["Cryosphere"],                               angleRad: (64.3 * Math.PI) / 180 },
  { id: "biosphere",      label: "BIOSPHERE",       engineIds: ["Biosphere", "Food System"],                 angleRad: (115.7 * Math.PI) / 180 },
  { id: "human_activity", label: "HUMAN ACTIVITY",  engineIds: ["Human System", "Energy", "Infrastructure"], angleRad: (167.1 * Math.PI) / 180 },
  { id: "space",          label: "SPACE",            engineIds: ["Space Environment"],                       angleRad: (218.6 * Math.PI) / 180 },
];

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
