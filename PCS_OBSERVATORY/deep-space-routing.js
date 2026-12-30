(function exposeDeepSpaceRouting(global) {
  "use strict";

  const AXES = Object.freeze({
    SCALE: "WHERE_IS_IT",
    OBJECT_EVENT: "WHAT_IS_IT",
    OBSERVATION_SOURCE: "HOW_WAS_IT_OBSERVED",
  });

  const SCALE_IDS = Object.freeze([
    "MILKY_WAY",
    "GALACTIC_CENTER",
    "MAGELLANIC_SYSTEM",
    "LOCAL_GROUP",
    "NEARBY_GALAXY_GROUPS",
    "VIRGO_CLUSTER",
    "LANIAKEA",
    "LOCAL_COSMIC_WEB",
    "COSMIC_WEB",
    "OBSERVABLE_UNIVERSE",
  ]);

  const SCALES = Object.freeze({
    MILKY_WAY: { label: "Milky Way", runtimeContext: "milky-way" },
    GALACTIC_CENTER: { label: "Galactic Center", runtimeContext: "milky-way", runtimeView: "galactic-center" },
    MAGELLANIC_SYSTEM: { label: "Magellanic System", runtimeContext: "milky-way", runtimeView: "magellanic" },
    LOCAL_GROUP: { label: "Local Group", runtimeContext: "local-group" },
    NEARBY_GALAXY_GROUPS: { label: "Nearby Galaxy Groups", runtimeContext: "galaxy-groups" },
    VIRGO_CLUSTER: { label: "Virgo Cluster", runtimeContext: "virgo" },
    LANIAKEA: { label: "Laniakea", runtimeContext: "laniakea" },
    LOCAL_COSMIC_WEB: { label: "Local Cosmic Web", runtimeContext: "local-cosmic-web" },
    COSMIC_WEB: { label: "Cosmic Web", runtimeContext: "cosmic-web" },
    OBSERVABLE_UNIVERSE: { label: "Observable Universe", runtimeContext: "observable-universe" },
  });

  const OBJECT_CLASS_IDS = Object.freeze([
    "BLACK_HOLE", "NEUTRON_STAR", "PULSAR", "MAGNETAR", "X_RAY_BINARY",
    "SUPERNOVA", "GRB", "TIDAL_DISRUPTION_EVENT", "FRB", "GRAVITATIONAL_WAVE_EVENT",
  ]);

  const OBJECT_CLASSES = Object.freeze({
    BLACK_HOLE: { label: "Black Hole", kind: "OBJECT", parents: [], datasetStatus: "PARTIAL" },
    NEUTRON_STAR: { label: "Neutron Star", kind: "OBJECT", parents: [], datasetStatus: "PARTIAL" },
    PULSAR: { label: "Pulsar", kind: "OBJECT", parents: ["NEUTRON_STAR"], datasetStatus: "PARTIAL" },
    MILLISECOND_PULSAR: { label: "Millisecond Pulsar", kind: "OBJECT", parents: ["PULSAR", "NEUTRON_STAR"], datasetStatus: "PARTIAL" },
    MAGNETAR: { label: "Magnetar", kind: "OBJECT", parents: ["NEUTRON_STAR"], datasetStatus: "PARTIAL" },
    CENTRAL_COMPACT_OBJECT: { label: "Central Compact Object", kind: "OBJECT", parents: ["NEUTRON_STAR"], datasetStatus: "MISSING" },
    X_RAY_DIM_ISOLATED_NS: { label: "X-ray Dim Isolated Neutron Star", kind: "OBJECT", parents: ["NEUTRON_STAR"], datasetStatus: "MISSING" },
    NS_IN_BINARY: { label: "Neutron Star in Binary", kind: "OBJECT", parents: ["NEUTRON_STAR"], datasetStatus: "MISSING" },
    X_RAY_BINARY: { label: "X-ray Binary", kind: "OBJECT_SYSTEM", parents: [], datasetStatus: "PARTIAL" },
    SUPERNOVA: { label: "Supernova", kind: "EVENT", parents: [], datasetStatus: "PARTIAL" },
    GRB: { label: "Gamma-Ray Burst", kind: "EVENT", parents: [], datasetStatus: "PARTIAL" },
    TIDAL_DISRUPTION_EVENT: { label: "Tidal Disruption Event", kind: "EVENT", parents: [], datasetStatus: "SOURCE_GAP" },
    FRB: { label: "Fast Radio Burst", kind: "EVENT", parents: [], datasetStatus: "PARTIAL" },
    GRAVITATIONAL_WAVE_EVENT: { label: "Gravitational-Wave Event", kind: "EVENT", parents: [], datasetStatus: "PARTIAL" },
  });

  const N = "NOT_APPLICABLE", D = "NO_DATA", P = "PRIMARY", S = "SUPPORTED", C = "CONTEXT";
  const ROUTING = Object.freeze({
    BLACK_HOLE:                 [P,P,C,S,S,P,C,C,C,C],
    NEUTRON_STAR:               [S,D,D,D,N,N,N,N,N,N],
    PULSAR:                     [P,S,S,S,C,N,N,N,N,C],
    MAGNETAR:                   [P,S,S,S,C,N,N,N,N,C],
    X_RAY_BINARY:               [P,S,S,S,C,N,N,N,N,C],
    SUPERNOVA:                  [S,S,P,S,P,P,S,S,S,S],
    GRB:                        [N,N,N,C,C,C,C,S,P,P],
    TIDAL_DISRUPTION_EVENT:     [D,D,D,D,D,D,D,D,D,D],
    FRB:                        [N,N,C,S,S,S,S,P,P,P],
    GRAVITATIONAL_WAVE_EVENT:   [N,N,C,S,S,S,S,P,P,P],
  });

  const OBSERVATION_SOURCE_IDS = Object.freeze(["GAIA", "PLANCK", "ROMAN", "KEPLER", "ATNF", "HEASARC", "SIMBAD", "SWIFT", "FERMI", "CHIME", "ASKAP", "GWOSC"]);
  const OBSERVATION_SOURCES = Object.freeze({
    GAIA: { label: "Gaia", state: "AVAILABLE", scales: ["MILKY_WAY", "GALACTIC_CENTER", "MAGELLANIC_SYSTEM", "LOCAL_GROUP"] },
    PLANCK: { label: "Planck", state: "PARTIAL", scales: ["COSMIC_WEB", "OBSERVABLE_UNIVERSE"], primaryScale: "OBSERVABLE_UNIVERSE", note: "Mission/dataset family; never a physical scale." },
    ROMAN: { label: "Roman", state: "AWAITING_PUBLIC_SCIENCE_OBSERVATION", scales: ["MILKY_WAY", "MAGELLANIC_SYSTEM", "LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"], note: "Ground test, simulation, commissioning, and science observation remain separate." },
    KEPLER: { label: "Kepler", state: "AVAILABLE", scales: ["MILKY_WAY"] },
    ATNF: { label: "ATNF", state: "AVAILABLE", scales: ["MILKY_WAY", "MAGELLANIC_SYSTEM", "LOCAL_GROUP"] },
    HEASARC: { label: "HEASARC", state: "AVAILABLE", scales: ["MILKY_WAY", "MAGELLANIC_SYSTEM", "LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"] },
    SIMBAD: { label: "SIMBAD", state: "AVAILABLE", scales: SCALE_IDS },
    SWIFT: { label: "Swift", state: "AVAILABLE", scales: ["LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "VIRGO_CLUSTER", "LANIAKEA", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"] },
    FERMI: { label: "Fermi", state: "AVAILABLE", scales: ["LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "VIRGO_CLUSTER", "LANIAKEA", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"] },
    CHIME: { label: "CHIME", state: "AVAILABLE", scales: ["LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "VIRGO_CLUSTER", "LANIAKEA", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"] },
    ASKAP: { label: "ASKAP / CRAFT (Australia)", state: "PARTIAL", scales: ["LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "VIRGO_CLUSTER", "LANIAKEA", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"], note: "2025 published observation subset; 12 directions; angular only, no physical 3D distance." },
    GWOSC: { label: "GWOSC", state: "PARTIAL", scales: ["LOCAL_GROUP", "NEARBY_GALAXY_GROUPS", "VIRGO_CLUSTER", "LANIAKEA", "LOCAL_COSMIC_WEB", "COSMIC_WEB", "OBSERVABLE_UNIVERSE"], note: "Event metadata is present; HEALPix probability rendering is not implemented." },
  });

  const DATASETS = Object.freeze({
    BLACK_HOLE: { count: 1, path: "assets/deep-space/milky-way-scientific-scale/source-contract.json", source: "GRAVITY / PCS Milky Way source contract", status: "PARTIAL" },
    NEUTRON_STAR: { count: 4, path: "assets/deep-space/compact-transient/neutron-stars.json", source: "HEASARC RASSCNDINS 2020-09-28 snapshot; final ins_category=INS only", status: "PARTIAL", eligibilityContract: "assets/deep-space/compact-transient/neutron-star-eligibility-phase3c.json", eligibility: Object.freeze({ confirmedPulsar: 1, candidate: 1, catalogIns: 2, unknown: 0, angularOnly: 4, distanceSupported: 0 }) },
    PULSAR: { count: 4368, path: "assets/deep-space/compact-transient/pulsars.json", source: "ATNF Pulsar Catalogue v2.8.1; excludes 25 records routed explicitly as magnetars", status: "PARTIAL", eligibilityContract: "assets/deep-space/compact-transient/atnf-eligibility-phase3e.json", eligibility: Object.freeze({ total: 4393, angularEligible: 4393, excluded: 0, catalogPulsar: 3551, millisecondPulsar: 817, magnetarSubset: 25, dmModelDistance: 4275, unresolvedLiteratureDistance: 44, noDistance: 74, independentPhysicalFocus: 0 }) },
    MAGNETAR: { count: 25, path: "assets/deep-space/compact-transient/pulsars.json", source: "ATNF subset; not an independent magnetar catalog", status: "PARTIAL", eligibilityContract: "assets/deep-space/compact-transient/atnf-eligibility-phase3e.json" },
    X_RAY_BINARY: { count: 301, path: "assets/deep-space/compact-transient/xrb-catalog.json", source: "HEASARC HMXB/LMXB catalogs", status: "PARTIAL" },
    SUPERNOVA: { count: 21596, path: "assets/deep-space/compact-transient/supernovae.json", source: "SIMBAD supernova query snapshot", status: "PARTIAL" },
    GRB: { count: 5237, path: "assets/deep-space/compact-transient/swift-grb-catalog.json + fermi-grb-catalog.json", source: "Swift/BAT + Fermi/GBM", status: "PARTIAL" },
    TIDAL_DISRUPTION_EVENT: { count: 0, path: null, source: "No Phase 3C candidate passed the complete versioned event/provenance/redistribution contract", status: "SOURCE_GAP", reason: "Candidate and confirmed semantics, discovery/observation time, localization, redshift or distance provenance, stable versioned snapshot, and redistribution terms were not all available from one admitted source." },
    FRB: { count: 612, path: "assets/deep-space/compact-transient/frb-chime-catalog1.json + frb-askap-craft-ics-2025.json", source: "CHIME/FRB Catalog 1 + ASKAP CRAFT ICS 2025 fixed 12-record subset (source records, not unique FRB sources)", status: "PARTIAL" },
    GRAVITATIONAL_WAVE_EVENT: { count: 391, path: "assets/deep-space/compact-transient/gw-events.json", source: "GWOSC GWTC", status: "PARTIAL" },
  });

  // Counts are derived from the currently deployed normalized compact snapshot.
  // They gate controls only; they never manufacture membership or coordinates.
  const NEARBY_SCALE_MATCHES = Object.freeze({
    MILKY_WAY: Object.freeze({ PHYSICAL_3D: Object.freeze({ NEUTRON_STAR: 0, PULSAR: 4226, MAGNETAR: 5, X_RAY_BINARY: 0, SUPERNOVA: 0 }), ANGULAR_SKY: Object.freeze({ NEUTRON_STAR: 4, PULSAR: 4368, MAGNETAR: 25, X_RAY_BINARY: 301, SUPERNOVA: 0 }) }),
    GALACTIC_CENTER: Object.freeze({ PHYSICAL_3D: Object.freeze({ PULSAR: 0, MAGNETAR: 0, X_RAY_BINARY: 0, SUPERNOVA: 0 }), ANGULAR_SKY: Object.freeze({ PULSAR: 0, MAGNETAR: 0, X_RAY_BINARY: 0, SUPERNOVA: 0 }) }),
    MAGELLANIC_SYSTEM: Object.freeze({ PHYSICAL_3D: Object.freeze({ PULSAR: 44, MAGNETAR: 0, X_RAY_BINARY: 0, SUPERNOVA: 0 }), ANGULAR_SKY: Object.freeze({ PULSAR: 2, MAGNETAR: 1, X_RAY_BINARY: 0, SUPERNOVA: 1 }) }),
  });
  const NEARBY_SOURCE_MATCHES = Object.freeze({
    MILKY_WAY: Object.freeze({ PHYSICAL_3D: Object.freeze({ GAIA: "AVAILABLE", KEPLER: "AVAILABLE", ATNF: "AVAILABLE", HEASARC: "NO MATCHING OBJECTS", SIMBAD: "NO MATCHING OBJECTS" }), ANGULAR_SKY: Object.freeze({ GAIA: "NOT APPLICABLE AT THIS SCALE", KEPLER: "NOT APPLICABLE AT THIS SCALE", ATNF: "PARTIAL", HEASARC: "PARTIAL", SIMBAD: "NO MATCHING OBJECTS" }) }),
    GALACTIC_CENTER: Object.freeze({ PHYSICAL_3D: Object.freeze({ GAIA: "NO MATCHING OBJECTS", KEPLER: "NOT APPLICABLE AT THIS SCALE", ATNF: "NO MATCHING OBJECTS", HEASARC: "NO MATCHING OBJECTS", SIMBAD: "NO MATCHING OBJECTS" }), ANGULAR_SKY: Object.freeze({ GAIA: "NO MATCHING OBJECTS", KEPLER: "NOT APPLICABLE AT THIS SCALE", ATNF: "NO MATCHING OBJECTS", HEASARC: "NO MATCHING OBJECTS", SIMBAD: "NO MATCHING OBJECTS" }) }),
    MAGELLANIC_SYSTEM: Object.freeze({ PHYSICAL_3D: Object.freeze({ GAIA: "REPRESENTATIVE ANCHORS", KEPLER: "NOT APPLICABLE AT THIS SCALE", ATNF: "PARTIAL", HEASARC: "NO MATCHING OBJECTS", SIMBAD: "NO MATCHING OBJECTS" }), ANGULAR_SKY: Object.freeze({ GAIA: "REPRESENTATIVE ANCHORS", KEPLER: "NOT APPLICABLE AT THIS SCALE", ATNF: "PARTIAL", HEASARC: "NO MATCHING OBJECTS", SIMBAD: "PARTIAL" }) }),
  });

  const runtimeScale = (context, view = null) => {
    if (context === "milky-way" && view === "galactic-center") return "GALACTIC_CENTER";
    if (context === "milky-way" && view === "magellanic") return "MAGELLANIC_SYSTEM";
    return SCALE_IDS.find(id => SCALES[id].runtimeContext === context && !SCALES[id].runtimeView) || null;
  };

  const route = (objectClassId, scaleId) => {
    const row = ROUTING[objectClassId], index = SCALE_IDS.indexOf(scaleId);
    return row && index >= 0 ? row[index] : "NOT_APPLICABLE";
  };

  const defaultObjectClasses = scaleId => OBJECT_CLASS_IDS.filter(id => ![N, D].includes(route(id, scaleId)));
  const observationsForScale = scaleId => OBSERVATION_SOURCE_IDS.filter(id => OBSERVATION_SOURCES[id].scales.includes(scaleId));
  const compactMatchCount = (objectClassId, scaleId, positionMode = "PHYSICAL_3D") => NEARBY_SCALE_MATCHES[scaleId]?.[positionMode]?.[objectClassId] ?? null;
  function objectAvailability(objectClassId, scaleId, positionMode = "PHYSICAL_3D") {
    const dataset = DATASETS[objectClassId], routed = route(objectClassId, scaleId), matchCount = compactMatchCount(objectClassId, scaleId, positionMode);
    if (dataset?.status === "SOURCE_GAP") return "SOURCE_GAP / DISABLED";
    if (dataset?.status === "MISSING") return "SOURCE EXISTS / PCS INGEST MISSING";
    if ([N, D].includes(routed)) return "NOT APPLICABLE AT THIS SCALE";
    if (matchCount === 0) return "NO MATCHING OBJECTS";
    return dataset?.status === "PARTIAL" ? "PARTIAL" : "AVAILABLE";
  }
  function observationAvailability(sourceId, scaleId, positionMode = "PHYSICAL_3D") {
    if (sourceId === "ASKAP" && OBSERVATION_SOURCES.ASKAP.scales.includes(scaleId)) return positionMode === "ANGULAR_SKY" ? "PARTIAL" : "NO MATCHING OBJECTS";
    return NEARBY_SOURCE_MATCHES[scaleId]?.[positionMode]?.[sourceId] || (OBSERVATION_SOURCES[sourceId]?.scales.includes(scaleId) ? OBSERVATION_SOURCES[sourceId].state : "NOT APPLICABLE AT THIS SCALE");
  }

  function classifyRecord(record) {
    if (!record) return "UNKNOWN";
    if (record.sourceType === "PULSAR" && record.sourceClass === "MAGNETAR") return "MAGNETAR";
    if (record.sourceType === "PULSAR") return "PULSAR";
    if (record.sourceType === "XRB") return "X_RAY_BINARY";
    if (record.sourceType === "GW_EVENT") return "GRAVITATIONAL_WAVE_EVENT";
    if (record.sourceType === "TDE") return "TIDAL_DISRUPTION_EVENT";
    return ({ SUPERNOVA: "SUPERNOVA", GRB: "GRB", FRB: "FRB", BLACK_HOLE: "BLACK_HOLE", NEUTRON_STAR: "NEUTRON_STAR", MAGNETAR: "MAGNETAR" })[record.sourceType] || "UNKNOWN";
  }

  function placement(record) {
    if(record?._pcsSpatial)return Object.freeze({mode:record._pcsSpatial.positionFidelity,exactPointAllowed:record._pcsSpatial.distanceApplied===true,distanceMethod:record._pcsSpatial.distanceMethod,physicalScale:record._pcsSpatial.physicalScale});
    const objectClass = classifyRecord(record);
    if (objectClass === "GRAVITATIONAL_WAVE_EVENT") return Object.freeze({ mode: "SKY_PROBABILITY", exactPointAllowed: false, distance: record?.distancePosterior || record?.luminosityDistanceMpc || null });
    if (objectClass === "FRB") {
      if (record?.hostGalaxy && record?.hostRedshift != null) return Object.freeze({ mode: "HOST_GALAXY", exactPointAllowed: true });
      if (record?.redshift != null && ["SUBARCSEC", "ARCSEC"].includes(record?.positionPrecision)) return Object.freeze({ mode: "LOCALIZATION_PLUS_MEASURED_REDSHIFT", exactPointAllowed: true });
      if (record?.distanceEstimateMpc != null || record?.dispersionMeasure != null) return Object.freeze({ mode: "MODEL_DERIVED_RANGE", exactPointAllowed: false });
      return Object.freeze({ mode: "ANGULAR_LOCALIZATION", exactPointAllowed: false });
    }
    if (record?.hostGalaxy) return Object.freeze({ mode: "HOST_GALAXY", exactPointAllowed: Boolean(record?.hostDistanceMpc || record?.redshift != null) });
    if (Number.isFinite(record?.raDeg) && Number.isFinite(record?.decDeg) && (record?.distanceKpc != null || record?.distanceMpc != null || record?.redshift != null)) return Object.freeze({ mode: "SPATIAL_WITH_UNCERTAINTY", exactPointAllowed: !["DEGREE", "SKYPDF"].includes(record?.positionPrecision) });
    if (Number.isFinite(record?.raDeg) && Number.isFinite(record?.decDeg)) return Object.freeze({ mode: "ANGULAR_LOCALIZATION", exactPointAllowed: false });
    return Object.freeze({ mode: "UNKNOWN", exactPointAllowed: false });
  }

  function assertArchitecture() {
    const scaleLabels = SCALE_IDS.map(id => SCALES[id].label.toUpperCase());
    return Object.freeze({
      scaleOrderStable: SCALE_IDS.length === 10,
      planckIsNotScale: !scaleLabels.includes("PLANCK OBSERVATION"),
      romanIsNotScale: !scaleLabels.includes("ROMAN OBSERVATION"),
      axesIndependent: new Set(Object.values(AXES)).size === 3,
      neutronStarIndependent: OBJECT_CLASSES.NEUTRON_STAR.parents.length === 0 && OBJECT_CLASSES.PULSAR.parents.includes("NEUTRON_STAR"),
    });
  }

  global.PCSDeepSpaceRouting = Object.freeze({ AXES, SCALE_IDS, SCALES, OBJECT_CLASS_IDS, OBJECT_CLASSES, OBSERVATION_SOURCE_IDS, OBSERVATION_SOURCES, DATASETS, ROUTING, NEARBY_SCALE_MATCHES, NEARBY_SOURCE_MATCHES, runtimeScale, route, defaultObjectClasses, observationsForScale, compactMatchCount, objectAvailability, observationAvailability, classifyRecord, placement, assertArchitecture });
})(typeof window === "undefined" ? globalThis : window);
