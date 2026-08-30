(function exposeCompactTransient(global) {
  "use strict";

  // ─── ID helpers ─────────────────────────────────────────────────────────────

  const normalize = value =>
    String(value || "")
      .trim()
      .toLowerCase()
      .replaceAll("–", "-")
      .replaceAll("_", " ");

  // ─── Search ─────────────────────────────────────────────────────────────────

  function search(records, term) {
    if (!term || !term.trim()) return null;
    const needle = normalize(term);
    return (
      records.find(record =>
        [record.canonicalName, ...(record.aliases || [])].some(
          alias => normalize(alias) === needle || normalize(alias).includes(needle)
        )
      ) || null
    );
  }

  // ─── GW Events ──────────────────────────────────────────────────────────────

  function classifyGwEvent(record) {
    // Use p_astro classifications where available, fall back to mass-based heuristic
    if (record.pBBH > 0.5) return "BBH";
    if (record.pBNS > 0.5) return "BNS";
    if (record.pNSBH > 0.5) return "NSBH";
    // Mass-based heuristic for GWTC-1 events without p_class
    const m1 = record.mass1Solar, m2 = record.mass2Solar;
    const NSmax = 3.0; // solar masses — compact object boundary
    if (m1 && m2) {
      if (m1 > NSmax && m2 > NSmax) return "BBH";
      if (m1 < NSmax && m2 < NSmax) return "BNS";
      if ((m1 > NSmax && m2 < NSmax) || (m1 < NSmax && m2 > NSmax)) return "NSBH";
    }
    return "UNKNOWN";
  }

  function enrichGwBundle(bundle) {
    const records = bundle.records.map(record => {
      const physClass = classifyGwEvent(record);
      return Object.freeze({
        ...record,
        physicalClass: physClass,
        isBNS: physClass === "BNS",
        isNSBH: physClass === "NSBH",
        totalSystemMassSolar: record.totalMassSolar || (record.mass1Solar && record.mass2Solar ? record.mass1Solar + record.mass2Solar : null),
      });
    });
    return Object.freeze({ ...bundle, records: Object.freeze(records) });
  }

  function renderGwPartition(records) {
    const bbh = records.filter(r => r.physicalClass === "BBH");
    const bns = records.filter(r => r.physicalClass === "BNS");
    const nsbh = records.filter(r => r.physicalClass === "NSBH");
    const other = records.filter(r => !["BBH", "BNS", "NSBH"].includes(r.physicalClass));
    return Object.freeze({ bbh: Object.freeze(bbh), bns: Object.freeze(bns), nsbh: Object.freeze(nsbh), other: Object.freeze(other) });
  }

  // ─── Pulsars ─────────────────────────────────────────────────────────────────

  function renderPulsarPartition(records, { mobile = false, reduced = false } = {}) {
    const msps = records.filter(r => r.sourceClass === "MSP");
    const magnetars = records.filter(r => r.sourceClass === "MAGNETAR");
    const ordinary = records.filter(r => r.sourceClass === "PULSAR");
    const limit = (arr, max) =>
      arr.length <= max ? arr : arr.filter((_, i) => i % Math.ceil(arr.length / max) === 0).slice(0, max);
    return Object.freeze({
      ordinary: Object.freeze(limit(ordinary, mobile ? 800 : reduced ? 2500 : ordinary.length)),
      msp: Object.freeze(limit(msps, mobile ? 300 : reduced ? 600 : msps.length)),
      magnetar: Object.freeze(magnetars), // always show all ~30 magnetars
    });
  }

  // ─── GRBs ───────────────────────────────────────────────────────────────────

  function renderGrbPartition(swiftRecords, fermiRecords, { mobile = false } = {}) {
    // For display: prefer Swift (better localization) but also show Fermi-only
    const swiftNames = new Set(swiftRecords.map(r => r.canonicalName));
    const fermiOnly = fermiRecords.filter(r => !swiftNames.has(r.canonicalName));
    const limit = (arr, max) =>
      arr.length <= max ? arr : arr.filter((_, i) => i % Math.ceil(arr.length / max) === 0).slice(0, max);
    return Object.freeze({
      swift: Object.freeze(limit(swiftRecords, mobile ? 400 : swiftRecords.length)),
      fermiOnly: Object.freeze(limit(fermiOnly, mobile ? 600 : fermiOnly.length)),
    });
  }

  // ─── Multi-messenger ────────────────────────────────────────────────────────

  // Confirmed multi-messenger events (static lookup table — verified by paper)
  const MULTI_MESSENGER_LINKS = Object.freeze([
    {
      gwEvent: "GW170817",
      grb: "GRB170817A",
      counterpart: "AT2017gfo",
      hostGalaxy: "NGC 4993",
      type: "BNS_KILONOVA",
      significance: "GOLD",
    },
    {
      gwEvent: "GW150914",
      grb: null,
      counterpart: null,
      type: "BBH_NO_EM",
      significance: "CONFIRMED",
    },
  ]);

  function findMultiMessengerLinks(gwName) {
    return MULTI_MESSENGER_LINKS.filter(
      link => link.gwEvent === gwName || link.grb === gwName || link.counterpart === gwName
    );
  }

  // ─── Canonical type labels ───────────────────────────────────────────────────

  const SOURCE_TYPE_LABELS = Object.freeze({
    PULSAR: { en: "Pulsar", "zh-TW": "脈衝星", ja: "パルサー", ko: "펄서" },
    MSP: { en: "Millisecond Pulsar", "zh-TW": "毫秒脈衝星", ja: "ミリ秒パルサー", ko: "밀리초 펄서" },
    MAGNETAR: { en: "Magnetar", "zh-TW": "磁星", ja: "マグネター", ko: "마그네타" },
    GW_EVENT: { en: "Gravitational-Wave Event", "zh-TW": "重力波事件", ja: "重力波イベント", ko: "중력파 사건" },
    GRB: { en: "Gamma-Ray Burst", "zh-TW": "伽馬射線暴", ja: "ガンマ線バースト", ko: "감마선 폭발" },
    XRB: { en: "X-ray Binary", "zh-TW": "X射線雙星", ja: "X線連星", ko: "X선 쌍성" },
  });

  function typeLabel(sourceType, sourceClass, lang = "en") {
    const key = sourceClass === "MSP" || sourceClass === "MAGNETAR" ? sourceClass : sourceType;
    return SOURCE_TYPE_LABELS[key]?.[lang] ?? SOURCE_TYPE_LABELS[key]?.en ?? sourceType;
  }

  // ─── Export ─────────────────────────────────────────────────────────────────

  global.PCSCompactTransient = Object.freeze({
    search,
    classifyGwEvent,
    enrichGwBundle,
    renderGwPartition,
    renderPulsarPartition,
    renderGrbPartition,
    findMultiMessengerLinks,
    typeLabel,
    MULTI_MESSENGER_LINKS,
  });
})(typeof window === "undefined" ? globalThis : window);
