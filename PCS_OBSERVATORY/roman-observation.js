(function exposeRomanObservation(global) {
  "use strict";

  const FIDELITY = Object.freeze({
    L0: "RAW_PACKETIZED / NOT PUBLIC",
    L1: "RAW / UNCALIBRATED OBSERVATION",
    L2: "CALIBRATED OBSERVATION",
    L3: "PROCESSED / COADDED OBSERVATION",
    L4: "CATALOG-DERIVED",
    L5: "USER / COMMUNITY PRODUCT",
    SIMULATION: "SIMULATED / NOT OBSERVED",
    GROUND_TEST: "GROUND TEST / NOT OBSERVED",
    PHOTO_Z: "MODEL-DERIVED FROM PHOTOMETRY",
    SPECTRO_Z: "SPECTROSCOPIC OBSERVATION / DERIVED MEASUREMENT",
    WEAK_LENSING_MASS: "PCS-DERIVED FROM ROMAN WEAK-LENSING OBSERVATIONS",
    MICROLENSING_PLANET: "MODEL INTERPRETATION / CANDIDATE"
  });

  const I18N = Object.freeze({
    en: { title: "Roman Observation", commissioning: "Commissioning", noScience: "No public Roman science observation is indexed yet", test: "Ground test", simulation: "Simulation", source: "Source", limitations: "Known limitations" },
    "zh-TW": { title: "Roman 觀測", commissioning: "試運轉／在軌驗證", noScience: "目前尚未索引到公開 Roman 科學觀測", test: "地面測試", simulation: "模擬", source: "來源", limitations: "已知限制" },
    ja: { title: "Roman 観測", commissioning: "コミッショニング", noScience: "公開 Roman 科学観測はまだ索引されていません", test: "地上試験", simulation: "シミュレーション", source: "出典", limitations: "既知の制限" },
    ko: { title: "Roman 관측", commissioning: "시운전", noScience: "공개 Roman 과학 관측은 아직 색인되지 않았습니다", test: "지상 시험", simulation: "시뮬레이션", source: "출처", limitations: "알려진 제한" }
  });

  const normalizeText = value => String(value ?? "").trim().toLowerCase();

  function classifyProduct(product) {
    if (product.simulation === true) return FIDELITY.SIMULATION;
    if (product.groundTest === true) return FIDELITY.GROUND_TEST;
    if (product.productLevel && FIDELITY[product.productLevel]) return FIDELITY[product.productLevel];
    return "UNKNOWN";
  }

  function validateProduct(product) {
    const errors = [];
    for (const key of ["canonicalId", "instrument", "productLevel", "source"]) {
      if (!product?.[key]) errors.push(`missing:${key}`);
    }
    if (product?.instrument && !["WFI", "CGI"].includes(product.instrument)) errors.push("invalid:instrument");
    if (product?.productLevel && !/^L[0-5]$/.test(product.productLevel)) errors.push("invalid:productLevel");
    if (product?.prompt === true && product?.dataRelease === true) errors.push("invalid:prompt-and-data-release");
    if ((product?.simulation || product?.groundTest) && product?.scienceObservation === true) errors.push("invalid:test-marked-as-science");
    return Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors) });
  }

  function cacheKey(product) {
    const parts = ["roman", product.instrument, product.productLevel, product.productId || product.observationId, product.checksum || "no-checksum"];
    return parts.map(v => normalizeText(v).replace(/[^a-z0-9._-]+/g, "-")).join(":");
  }

  function diffManifests(previous = [], discovered = []) {
    const key = item => item.productId || item.canonicalId;
    const before = new Map(previous.map(item => [key(item), item]));
    const after = new Map(discovered.map(item => [key(item), item]));
    const added = discovered.filter(item => !before.has(key(item)));
    const removed = previous.filter(item => !after.has(key(item)));
    const changed = discovered.filter(item => {
      const old = before.get(key(item));
      return old && JSON.stringify(old) !== JSON.stringify(item);
    });
    return Object.freeze({ added, changed, removed, promote: false });
  }

  function search(state, query) {
    const q = normalizeText(query);
    if (!q) return [];
    const staticItems = [
      { id: "pcs-mission:roman", type: "MISSION", name: "Nancy Grace Roman Space Telescope", aliases: ["Roman", "Roman Observation", "Roman 觀測"] },
      ...state.instruments.map(x => ({ id: `pcs-instrument:roman:${x.id.toLowerCase()}`, type: "INSTRUMENT", name: x.name, aliases: [x.id, ...(x.modes || [])] })),
      ...state.surveys.map(x => ({ id: `pcs-survey:roman:${x.id.toLowerCase()}`, type: "SURVEY", name: x.name, aliases: [x.id] }))
    ];
    return staticItems.filter(item => [item.name, ...(item.aliases || [])].some(v => normalizeText(v).includes(q)));
  }

  function buildObservationCard(product, locale = "en") {
    const copy = I18N[locale] || I18N.en;
    return Object.freeze({
      title: product.productId || product.observationId || copy.title,
      fields: Object.freeze({
        Mission: "Nancy Grace Roman Space Telescope",
        Instrument: product.instrument || "UNKNOWN",
        Survey: product.survey || "UNKNOWN",
        Program: product.program || "UNKNOWN",
        "Observation ID": product.observationId || "UNKNOWN",
        Product: product.productId || "UNKNOWN",
        "Data Level": product.productLevel || "UNKNOWN",
        "Prompt / DR": product.prompt ? "PROMPT" : product.dataRelease ? `DATA RELEASE ${product.release || ""}`.trim() : "UNKNOWN",
        Date: product.date || "UNKNOWN",
        Coordinates: product.coordinates || "UNKNOWN",
        "Filter / spectral mode": product.filter || product.spectralMode || "UNKNOWN",
        Pipeline: product.pipeline || "UNKNOWN",
        Release: product.release || "UNKNOWN",
        "CRDS context": product.crdsContext || "UNKNOWN",
        "Scientific Fidelity": classifyProduct(product),
        [copy.source]: product.source || "UNKNOWN",
        [copy.limitations]: (product.knownLimitations || []).join("; ") || "UNKNOWN"
      })
    });
  }

  global.PCSRomanObservation = Object.freeze({ FIDELITY, I18N, classifyProduct, validateProduct, cacheKey, diffManifests, search, buildObservationCard });
})(globalThis);
