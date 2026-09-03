/**
 * pcs-analysis-core.js — PCS Analysis Core V1
 * Abstract system-state sphere for Planetary Common State Observatory.
 * Does NOT render Earth geography. Does NOT generate fake scores or L(t) values.
 */
import { PCS_DOMAINS, resolveDomainStatus } from "./pcs-domain-map.js";

const ENGINE_STATE_URL = "../PCS_ENGINE/output/latest_state.json";

// ── Internal state ──────────────────────────────────────────────────────────
let domainStatus = {}; // { atmosphere: "LIVE", ocean: "PARTIAL", ... }
let geographicContext = window.pcsGeoState || { scale: "planet", label: "Earth" };
let selectedItem = null; // { type, domain, label, source, ... } | null
let animFrame = null;
let sphereAngle = 0;
let lastTs = 0;

// ── DOM refs (set after DOMContentLoaded) ───────────────────────────────────
let canvas, ctx, selectedPanel, globalMsg, pipelineSteps;

// ── Pipeline status (set after engine fetch) ─────────────────────────────────
const PIPELINE = {
  observations: "—",
  st: "—",
  rt: "NOT CONFIGURED",
  lambda: "UNAVAILABLE",
  lvec: "UNAVAILABLE",
  lt: "UNAVAILABLE",
};

// Subordinate facts shown on hover. Kept separate from PIPELINE so a detail
// string can never be mistaken for a pipeline state.
const PIPELINE_DETAIL = {};

// ── Public API ───────────────────────────────────────────────────────────────
window.PCSAnalysisCore = Object.freeze({
  selectObservation: selectPCSObservation,
  selectEvent: selectPCSEvent,
  selectDomain: selectPCSDomain,
  clearSelection: clearPCSSelection,
});

function selectPCSObservation(obs) {
  selectedItem = { type: "observation", ...obs };
  renderSelectedPanel();
}
function selectPCSEvent(ev) {
  selectedItem = { type: "event", ...ev };
  renderSelectedPanel();
}
function selectPCSDomain(domainId) {
  selectedItem = { type: "domain", id: domainId };
  renderSelectedPanel();
}
function clearPCSSelection() {
  selectedItem = null;
  renderSelectedPanel();
}

// ── Initialization ────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  canvas = document.getElementById("pcs-state-sphere");
  ctx = canvas ? canvas.getContext("2d") : null;
  selectedPanel = document.getElementById("pcs-selected-panel");
  globalMsg = document.getElementById("pcs-global-state-msg");
  pipelineSteps = {
    observations: document.getElementById("pipeline-observations"),
    st: document.getElementById("pipeline-st"),
    rt: document.getElementById("pipeline-rt"),
    lambda: document.getElementById("pipeline-lambda"),
    lvec: document.getElementById("pipeline-lvec"),
    lt: document.getElementById("pipeline-lt"),
  };
  renderGeographicContext();

  // Render initial pipeline (all unknown/unavailable)
  updatePipelineUI();

  // Attach domain node click events
  document.querySelectorAll(".pcs-domain-node").forEach((btn) => {
    btn.addEventListener("click", () => selectPCSDomain(btn.dataset.domain));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPCSDomain(btn.dataset.domain); }
    });
  });

  // Clear selection
  document.getElementById("pcs-clear-selection")?.addEventListener("click", clearPCSSelection);

  // Start canvas animation (unless reduced motion)
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (ctx && !reducedMotion) startSphereAnimation();
  else if (ctx) drawSphereStatic();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSphereAnimation();
    else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) startSphereAnimation();
  });

  // Fetch engine state for pipeline status
  loadEngineState();
});

// ── Domain readiness (from app.js CustomEvent) ───────────────────────────────
window.addEventListener("pcs:domain-readiness", (e) => {
  updateDomainStatusFromReadiness(e.detail);
});

// Also listen for custom selection events from other panels
// ── vec{L}(t) and scalar L(t) pipeline state (from app.js CustomEvent) ────────
// COMPUTATION and VALIDATION are separate: an UNVALIDATED vector that was
// actually computed still reports ACTIVE/PARTIAL here, and a scalar on HOLD
// never downgrades the vector.
window.addEventListener("pcs:residual-state", (e) => {
  const state = e.detail || {};
  const vector = state.vector_l;
  if (vector) {
    PIPELINE.lvec = vector.computation_status === "ACTIVE" ? `ACTIVE (${vector.vector_order.length})`
      : vector.computation_status === "PARTIAL" ? `PARTIAL (${vector.vector_order.length})`
      : "MISSING INPUT";
  }
  const scalar = state.scalar_l;
  if (scalar) PIPELINE.lt = scalar.status === "HOLD" ? "HOLD" : (scalar.status || "UNAVAILABLE");
  updatePipelineUI();
});

window.addEventListener("pcs:observation-selected", (e) => selectPCSObservation(e.detail));
window.addEventListener("pcs:event-selected", (e) => selectPCSEvent(e.detail));
window.addEventListener("pcs:domain-selected", (e) => selectPCSDomain(e.detail?.id || e.detail));
window.addEventListener("pcs:geographic-context", (e) => {
  geographicContext = { ...geographicContext, ...(e.detail || {}) };
  renderGeographicContext();
  renderDomainNodes();
});

function renderGeographicContext() {
  const scaleEl  = document.getElementById("pcs-context-scale");
  const regionEl = document.getElementById("pcs-context-region");
  const { scale, continent, country, city } = geographicContext;

  if (scaleEl) {
    const SCALE_LABELS = { planet: "Planet", continent: "Continent", country: "Country", city: "City", "satellite-view": "Satellite View" };
    scaleEl.textContent = SCALE_LABELS[scale] || scale;
  }

  if (regionEl) {
    let label = "Earth";
    if (city)      label = city;
    else if (country) {
      const COUNTRY_LABELS = { taiwan: "Taiwan", japan: "Japan", korea: "South Korea", china: "China", singapore: "Singapore", dubai: "UAE", usa: "United States", canada: "Canada", uk: "United Kingdom" };
      label = COUNTRY_LABELS[country] || country;
    } else if (continent) {
      const c = window.PCS_GEO?.CONTINENTS?.[continent];
      label = c ? c.name : continent;
    }
    regionEl.textContent = label;
  }
}

// ── Engine state fetch ────────────────────────────────────────────────────────
async function loadEngineState() {
  try {
    const res = await fetch(ENGINE_STATE_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("engine_unavailable");
    const data = await res.json();

    // Update domain status from engine domain_status
    const engineDomains = data.domain_status || {};
    const newStatus = {};
    PCS_DOMAINS.forEach((d) => {
      newStatus[d.id] = resolveDomainStatus(engineDomains, d);
    });
    domainStatus = newStatus;
    renderDomainNodes();

    // Pipeline: Observations is NOT written here. The observation registry is
    // /api/domain-readiness, and updateDomainStatusFromReadiness() below is its
    // sole writer. This block used to also set it from the legacy engine's
    // coverage_count (currently 2, meaning GISTEMP + CO2), so the two writers
    // raced and the row showed whichever payload happened to land last --
    // "AVAILABLE (2)" or "AVAILABLE (24/24)" for the same moment in time.

    // Pipeline: S(t) — engine may have prototype value, must NOT display the number
    const pcsState = data.pcs_state || {};
    if (pcsState.status === "prototype" || pcsState.status === "demo") {
      PIPELINE.st = "NOT VALIDATED";
    } else if (pcsState.status === "available") {
      PIPELINE.st = "AVAILABLE";
    } else {
      PIPELINE.st = "NOT CONFIGURED";
    }

    // R(t) and Lambda(t) remain static. vec{L}(t) and scalar L(t) are not
    // set here: they are driven by the residual-readiness payload via the
    // pcs:residual-state event below, so they reflect real computation
    // state instead of a hardcoded string.
    PIPELINE.rt = "NOT CONFIGURED";
    PIPELINE.lambda = "UNAVAILABLE";

    updatePipelineUI();
  } catch {
    // The legacy engine payload failed. That says nothing about the observation
    // registry, which has its own source and its own writer, so this must not
    // overwrite it -- "NO_DATA" here was reporting one payload's failure as an
    // absence of observations.
    PIPELINE.st = "NOT CONFIGURED";
    updatePipelineUI();
  }
}

// ── Domain status from readiness API (via CustomEvent from app.js) ────────────
function updateDomainStatusFromReadiness(payload) {
  // payload.domains = [{ id: "atmosphere", connected, total, datasets: [{status}] }]
  const domains = payload.domains || [];
  const newStatus = { ...domainStatus };
  domains.forEach((domain) => {
    const statuses = (domain.datasets || []).map((ds) => ds.status);
    let status;
    if (statuses.includes("live")) status = "LIVE";
    else if (statuses.includes("delayed")) status = "DELAYED";
    else if (domain.connected > 0) status = "PARTIAL";
    else status = "UNAVAILABLE";
    // Try to find which PCS domain this API domain maps to
    const pcsD = PCS_DOMAINS.find((d) => d.id === domain.id || d.engineIds.some((eid) => eid.toLowerCase() === domain.id.toLowerCase()));
    if (pcsD) newStatus[pcsD.id] = status;
  });
  domainStatus = newStatus;
  renderDomainNodes();

  // Observation layer of the backbone. This counts sources PCS actually
  // ingests, NOT sources whose URL answered -- those are different claims, and
  // reporting reachability here is what made the head of the backbone read
  // "AVAILABLE (24/24)" when only 13 of the 24 have an ingestion path and none
  // reports an observation time.
  const datasets = payload.datasets || [];
  const total = payload.summary?.total ?? datasets.length;
  const observing = payload.summary?.ingestion_connected
    ?? datasets.filter((ds) => ds.ingestion_connected).length;
  const reachable = payload.summary?.endpoints_reachable
    ?? datasets.filter((ds) => ds.connectivity === "ENDPOINT_REACHABLE").length;

  PIPELINE.observations = observing === 0 ? "NO_INGESTION"
    : observing < total ? `PARTIAL (${observing}/${total})`
      : `AVAILABLE (${observing}/${total})`;
  // Reachability is still worth showing, but as a subordinate fact on hover --
  // never as the headline number.
  PIPELINE_DETAIL.observations = `${reachable}/${total} endpoints reachable · ${observing}/${total} with an ingestion path · ${payload.summary?.with_observation_time ?? 0}/${total} reporting an observation time`;
  updatePipelineUI();
}

// ── Render domain node buttons ────────────────────────────────────────────────
function renderDomainNodes() {
  PCS_DOMAINS.forEach((domain) => {
    const statusEl = document.getElementById(`pcs-domain-status-${domain.id}`);
    const nodeBtn = document.getElementById(`domain-node-${domain.id.replace("_", "-")}`);
    const globalStatus = domainStatus[domain.id] || "—";
    const isRegional = !["planet", "satellite-view"].includes(geographicContext.scale);
    const status = isRegional && globalStatus !== "UNAVAILABLE" ? "NO REGIONAL DATA" : globalStatus;
    if (statusEl) statusEl.textContent = status;
    if (nodeBtn) {
      nodeBtn.dataset.status = status;
      nodeBtn.className = `pcs-domain-node pcs-domain-status-${status.toLowerCase().replace(/[^a-z]/g, "-")}`;
    }
  });
}

// ── Pipeline UI update ────────────────────────────────────────────────────────
function updatePipelineUI() {
  if (!pipelineSteps) return;
  Object.entries(PIPELINE).forEach(([key, value]) => {
    const el = pipelineSteps[key];
    if (el) {
      el.textContent = value;
      el.dataset.status = value.split(" ")[0].toLowerCase();
      const detail = PIPELINE_DETAIL[key];
      if (detail) el.title = detail;
    }
  });
}

// ── Selected panel render ─────────────────────────────────────────────────────
function renderSelectedPanel() {
  if (!selectedPanel || !globalMsg) return;
  if (!selectedItem) {
    selectedPanel.hidden = true;
    globalMsg.hidden = false;
    return;
  }
  selectedPanel.hidden = false;
  globalMsg.hidden = true;

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || "—";
  };

  if (selectedItem.type === "domain") {
    const domain = PCS_DOMAINS.find((d) => d.id === selectedItem.id);
    set("pcs-sel-domain", domain?.label || selectedItem.id);
    set("pcs-sel-variable", "—");
    set("pcs-sel-value", "—");
    set("pcs-sel-source", "—");
    set("pcs-sel-observed", "—");
    set("pcs-sel-retrieved", "—");
    set("pcs-sel-coverage", "—");
    set("pcs-sel-status", domainStatus[selectedItem.id] || "—");
    set("pcs-sel-evidence", "—");
    set("pcs-sel-residual", "NOT CONFIGURED");
    set("pcs-sel-lt", "UNAVAILABLE");
    return;
  }

  // observation or event
  set("pcs-sel-domain", selectedItem.domain || "—");
  set("pcs-sel-variable", selectedItem.variable || selectedItem.name || "—");
  set("pcs-sel-value", selectedItem.value !== undefined ? String(selectedItem.value) : "—");
  set("pcs-sel-source", selectedItem.source || selectedItem.provider || "—");
  set("pcs-sel-observed", selectedItem.observed_at || selectedItem.timestamp || "—");
  set("pcs-sel-retrieved", selectedItem.retrieved_at || "—");
  set("pcs-sel-coverage", selectedItem.coverage || "—");
  set("pcs-sel-status", selectedItem.status || "—");
  set("pcs-sel-evidence", selectedItem.evidence || "AVAILABLE");
  set("pcs-sel-residual", "NOT CONFIGURED");
  set("pcs-sel-lt", "UNAVAILABLE");
}

// ── Canvas sphere animation ────────────────────────────────────────────────────
function startSphereAnimation() {
  stopSphereAnimation();
  function tick(ts) {
    if (!document.hidden) {
      const dt = Math.min(ts - lastTs, 100) / 1000;
      lastTs = ts;
      sphereAngle = (sphereAngle + dt * 0.3) % (Math.PI * 2);
      drawSphere();
    }
    animFrame = requestAnimationFrame(tick);
  }
  lastTs = performance.now();
  animFrame = requestAnimationFrame(tick);
}

function stopSphereAnimation() {
  if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
}

function drawSphereStatic() {
  drawSphere();
}

function drawSphere() {
  if (!ctx || !canvas) return;
  const W = canvas.width, H = canvas.height;
  const cx = W / 2, cy = H / 2;
  const r = Math.min(W, H) * 0.35;
  ctx.clearRect(0, 0, W, H);

  // Core sphere
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.05, cx, cy, r);
  grad.addColorStop(0, "rgba(0,230,255,0.25)");
  grad.addColorStop(0.6, "rgba(0,140,200,0.15)");
  grad.addColorStop(1, "rgba(0,80,160,0.08)");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Outer ring (rotating)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sphereAngle);
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, -0.4, 0.4);
  ctx.strokeStyle = "rgba(0,230,255,0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, Math.PI - 0.4, Math.PI + 0.4);
  ctx.strokeStyle = "rgba(0,180,220,0.3)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Border ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,200,255,0.2)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Center text "S(t)"
  ctx.fillStyle = "rgba(0,230,255,0.6)";
  ctx.font = `bold ${Math.round(r * 0.25)}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("S(t)", cx, cy);
}
