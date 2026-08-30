(function exposeKeplerObjectCard(global) {
  "use strict";

  // ─── i18n ────────────────────────────────────────────────────────────────────

  const COPY = Object.freeze({
    en: {
      heading: "KEPLER DR25",
      quarterCoverage: "Quarter Coverage (Q1–Q17)",
      quarterObserved: "Observed",
      quarterMissed: "Not observed",
      confirmedPlanets: "Confirmed Planets",
      koiCandidates: "KOI Candidates",
      falsePositives: "False Positives / Retired",
      tceData: "Threshold Crossing Events (TCE)",
      disposition: "Disposition",
      score: "Vetting Score",
      period: "Period",
      depth: "Transit Depth",
      planetRadius: "Planet Radius",
      equilibriumTemp: "Equilibrium Temp.",
      insolation: "Insolation Flux",
      semiMajorAxis: "Semi-Major Axis",
      inclination: "Inclination",
      fpFlags: "FP Flags",
      fpNone: "None raised",
      fpNotTransit: "Not transit-like",
      fpStellarEclipse: "Stellar eclipse",
      fpCentroidOffset: "Centroid offset",
      fpEphemMatch: "Ephemeris match",
      tceNum: "TCE #",
      mes: "MES (SNR)",
      numTransits: "Transits detected",
      duration: "Duration",
      quarters: "Signal quarters",
      noK1Data: "K1 data unavailable for this target",
      noTce: "No TCEs on record",
      noKoi: "No KOIs on record",
      dataLimitation: "TCE Robovetter dispositions (PC/AFP/NTP) are not populated in the NExScI DR25 TCE table; KOI disposition from the cumulative table is used instead.",
      keplerName: "Kepler name",
      tceLink: "Linked TCE",
    },
    "zh-TW": {
      heading: "Kepler DR25",
      quarterCoverage: "季度觀測覆蓋（Q1–Q17）",
      quarterObserved: "已觀測",
      quarterMissed: "未觀測",
      confirmedPlanets: "已確認行星",
      koiCandidates: "KOI 候選",
      falsePositives: "誤報 / 已退役",
      tceData: "門閾穿越事件（TCE）",
      disposition: "判定結果",
      score: "審核評分",
      period: "週期",
      depth: "凌星深度",
      planetRadius: "行星半徑",
      equilibriumTemp: "平衡溫度",
      insolation: "輻射通量",
      semiMajorAxis: "半長軸",
      inclination: "軌道傾角",
      fpFlags: "假陽性標記",
      fpNone: "無標記",
      fpNotTransit: "非凌星型態",
      fpStellarEclipse: "恆星食",
      fpCentroidOffset: "質心偏移",
      fpEphemMatch: "星曆匹配",
      tceNum: "TCE 編號",
      mes: "MES（訊噪比）",
      numTransits: "偵測凌星次數",
      duration: "凌星時長",
      quarters: "訊號季度",
      noK1Data: "此目標無 K1 資料",
      noTce: "無 TCE 紀錄",
      noKoi: "無 KOI 紀錄",
      dataLimitation: "NExScI DR25 TCE 表中 Robovetter 判定（PC/AFP/NTP）未填入；採用 KOI 累計表的判定結果。",
      keplerName: "Kepler 名稱",
      tceLink: "關聯 TCE",
    },
    ja: {
      heading: "Kepler DR25",
      quarterCoverage: "クォーター観測カバレッジ（Q1–Q17）",
      quarterObserved: "観測済み",
      quarterMissed: "未観測",
      confirmedPlanets: "確認済み惑星",
      koiCandidates: "KOI 候補",
      falsePositives: "偽陽性 / 廃止",
      tceData: "閾値通過イベント（TCE）",
      disposition: "判定結果",
      score: "審査スコア",
      period: "周期",
      depth: "トランジット深さ",
      planetRadius: "惑星半径",
      equilibriumTemp: "平衡温度",
      insolation: "日射フラックス",
      semiMajorAxis: "半長軸",
      inclination: "軌道傾斜角",
      fpFlags: "偽陽性フラグ",
      fpNone: "なし",
      fpStellarEclipse: "恒星食",
      fpNotTransit: "非トランジット形状",
      fpCentroidOffset: "重心オフセット",
      fpEphemMatch: "暦マッチ",
      tceNum: "TCE 番号",
      mes: "MES（S/N）",
      numTransits: "検出トランジット数",
      duration: "継続時間",
      quarters: "シグナルクォーター",
      noK1Data: "このターゲットに K1 データなし",
      noTce: "TCE 記録なし",
      noKoi: "KOI 記録なし",
      dataLimitation: "NExScI DR25 TCE テーブルでは Robovetter 判定（PC/AFP/NTP）が未入力。KOI 累積テーブルの判定を使用。",
      keplerName: "Kepler 名称",
      tceLink: "関連 TCE",
    },
    ko: {
      heading: "Kepler DR25",
      quarterCoverage: "분기 관측 커버리지 (Q1–Q17)",
      quarterObserved: "관측됨",
      quarterMissed: "미관측",
      confirmedPlanets: "확인된 행성",
      koiCandidates: "KOI 후보",
      falsePositives: "위양성 / 폐기",
      tceData: "임계값 통과 이벤트 (TCE)",
      disposition: "판정 결과",
      score: "검토 점수",
      period: "주기",
      depth: "통과 깊이",
      planetRadius: "행성 반경",
      equilibriumTemp: "평형 온도",
      insolation: "일사 플럭스",
      semiMajorAxis: "반장축",
      inclination: "궤도 경사각",
      fpFlags: "위양성 플래그",
      fpNone: "없음",
      fpNotTransit: "비통과 형태",
      fpStellarEclipse: "항성식",
      fpCentroidOffset: "질량 중심 오프셋",
      fpEphemMatch: "역표 일치",
      tceNum: "TCE 번호",
      mes: "MES (SNR)",
      numTransits: "검출 통과 횟수",
      duration: "지속 시간",
      quarters: "신호 분기",
      noK1Data: "이 대상에 대한 K1 데이터 없음",
      noTce: "TCE 기록 없음",
      noKoi: "KOI 기록 없음",
      dataLimitation: "NExScI DR25 TCE 테이블에서 Robovetter 판정(PC/AFP/NTP)이 미입력. KOI 누적 테이블의 판정을 사용.",
      keplerName: "Kepler 명칭",
      tceLink: "연결된 TCE",
    },
  });

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const fmt = (v, digits = 3) =>
    v == null ? "—" : Number(v).toLocaleString("en-US", { maximumFractionDigits: digits, useGrouping: false });

  function dispositionClass(disposition) {
    if (!disposition) return "";
    const d = disposition.toUpperCase();
    if (d === "CONFIRMED") return "kepler-koi--confirmed";
    if (d === "CANDIDATE") return "kepler-koi--candidate";
    return "kepler-koi--fp";
  }

  // ─── Quarter Timeline ────────────────────────────────────────────────────────

  // quarters: 17-char string Q1–Q17. Each char is "1" (observed) or "0".
  // tces: array of TCE objects, each with .quarters (also 17-char, signal mask).
  function buildQuarterTimeline(quarters, tces, c, doc) {
    const container = doc.createElement("div");
    container.className = "kepler-quarter-timeline";

    const label = doc.createElement("div");
    label.className = "kepler-quarter-label";
    label.textContent = c.quarterCoverage;
    container.append(label);

    const row = doc.createElement("div");
    row.className = "kepler-quarter-cells";

    const paddedQ = (quarters || "").padEnd(17, "0").slice(0, 17);

    // For each TCE, build a set of quarters where the signal was detected
    const tceSignalMasks = (tces || []).map(t => (t.quarters || "").padEnd(17, "0").slice(0, 17));

    for (let i = 0; i < 17; i++) {
      const observed = paddedQ[i] === "1";
      // Check if any TCE has a signal in this quarter
      const hasSignal = tceSignalMasks.some(mask => mask[i] === "1");

      const cell = doc.createElement("span");
      cell.className = [
        "kepler-quarter-cell",
        observed ? "kepler-quarter-cell--obs" : "kepler-quarter-cell--miss",
        hasSignal ? "kepler-quarter-cell--signal" : "",
      ].filter(Boolean).join(" ");
      cell.setAttribute("aria-label", `Q${i + 1}: ${observed ? c.quarterObserved : c.quarterMissed}${hasSignal ? " (TCE signal)" : ""}`);
      cell.textContent = `Q${i + 1}`;
      row.append(cell);
    }

    container.append(row);
    return container;
  }

  // ─── FP flag list ────────────────────────────────────────────────────────────

  function buildFpFlagText(fpFlags, c) {
    if (!fpFlags) return c.fpNone;
    const raised = [];
    if (fpFlags.notTransit) raised.push(c.fpNotTransit);
    if (fpFlags.stellarEclipse) raised.push(c.fpStellarEclipse);
    if (fpFlags.centroidOffset) raised.push(c.fpCentroidOffset);
    if (fpFlags.ephemMatch) raised.push(c.fpEphemMatch);
    return raised.length ? raised.join("; ") : c.fpNone;
  }

  // ─── KOI Card ────────────────────────────────────────────────────────────────

  // Builds a dl block for one KOI.
  // koi: record from k1Bundle.koiByName (may be null if not in K1 bundle)
  // confirmedPlanet: planet object from stellar record confirmedPlanets array (may be null)
  function buildKoiCard(koiName, koi, confirmedPlanet, c, doc) {
    const wrapper = doc.createElement("div");
    wrapper.className = ["kepler-koi-card", dispositionClass(koi?.disposition)].filter(Boolean).join(" ");
    wrapper.setAttribute("data-koi", koiName);

    const title = doc.createElement("div");
    title.className = "kepler-koi-name";
    const keplerName = koi?.keplerName || confirmedPlanet?.name || null;
    title.textContent = keplerName ? `${koiName} — ${keplerName}` : koiName;
    wrapper.append(title);

    const dl = doc.createElement("dl");
    const row = (label, value) => {
      if (value == null || value === "—") return;
      const dt = doc.createElement("dt");
      dt.textContent = label;
      const dd = doc.createElement("dd");
      dd.textContent = value;
      dl.append(dt, dd);
    };

    // Use KOI data from K1 bundle if available, fall back to confirmed planet data
    const disposition = koi?.disposition ?? (confirmedPlanet ? "CONFIRMED" : null);
    row(c.disposition, disposition || "—");

    if (koi?.score != null) row(c.score, fmt(koi.score, 3));

    const period = koi?.periodDays ?? confirmedPlanet?.periodDays;
    if (period != null) row(c.period, `${fmt(period, 6)} d`);

    const depth = koi?.depthPpm;
    if (depth != null) row(c.depth, `${fmt(depth, 0)} ppm`);

    const prad = koi?.planetRadiusEarth ?? confirmedPlanet?.radiusEarth;
    if (prad != null) row(c.planetRadius, `${fmt(prad, 3)} R⊕`);

    const teq = koi?.equilibriumTempK;
    if (teq != null) row(c.equilibriumTemp, `${fmt(teq, 0)} K`);

    const insol = koi?.insolationFlux;
    if (insol != null) row(c.insolation, `${fmt(insol, 2)} S⊕`);

    const sma = koi?.semiMajorAxisAu;
    if (sma != null) row(c.semiMajorAxis, `${fmt(sma, 4)} AU`);

    const incl = koi?.inclDeg;
    if (incl != null) row(c.inclination, `${fmt(incl, 3)}°`);

    if (koi?.tcePlntNum != null) row(c.tceLink, `TCE #${koi.tcePlntNum}`);

    row(c.fpFlags, buildFpFlagText(koi?.fpFlags, c));

    wrapper.append(dl);
    return wrapper;
  }

  // ─── TCE List ────────────────────────────────────────────────────────────────

  function buildTceList(tces, c, doc) {
    const container = doc.createElement("div");
    container.className = "kepler-tce-list";

    for (const tce of tces) {
      const card = doc.createElement("div");
      card.className = "kepler-tce-card";
      card.setAttribute("data-tce-num", tce.num);

      const title = doc.createElement("div");
      title.className = "kepler-tce-title";
      title.textContent = `TCE #${tce.num}`;
      card.append(title);

      const dl = doc.createElement("dl");
      const row = (label, value) => {
        if (value == null) return;
        const dt = doc.createElement("dt");
        dt.textContent = label;
        const dd = doc.createElement("dd");
        dd.textContent = value;
        dl.append(dt, dd);
      };

      if (tce.periodDays != null) row(c.period, `${fmt(tce.periodDays, 6)} d`);
      if (tce.mes != null) row(c.mes, fmt(tce.mes, 1));
      if (tce.depthPpm != null) row(c.depth, `${fmt(tce.depthPpm, 0)} ppm`);
      if (tce.planetRadiusEarth != null) row(c.planetRadius, `${fmt(tce.planetRadiusEarth, 3)} R⊕`);
      if (tce.equilibriumTempK != null) row(c.equilibriumTemp, `${fmt(tce.equilibriumTempK, 0)} K`);
      if (tce.durationHrs != null) row(c.duration, `${fmt(tce.durationHrs, 3)} h`);
      if (tce.numTransits != null) row(c.numTransits, String(tce.numTransits));
      if (tce.quarters) row(c.quarters, tce.quarters);

      card.append(dl);
      container.append(card);
    }

    return container;
  }

  // ─── Main extend function ───────────────────────────────────────────────────

  // Appends K1 panels to [data-ds-info] inside the Object Card section.
  // Call after ObjectCard.render() has filled the card.
  function extend(section, record, k1Bundle, lang) {
    if (!record || !record.kepid || !k1Bundle || !section) return;

    const doc = section.ownerDocument || (typeof document !== "undefined" ? document : null);
    if (!doc) return;

    const info = section.querySelector("[data-ds-info]");
    if (!info) return;

    const c = COPY[lang] || COPY.en;
    const kepid = String(record.kepid);
    const tces = k1Bundle.tceByKepid?.[kepid] || [];

    // ── Heading ──────────────────────────────────────────────────────────────
    const heading = doc.createElement("h3");
    heading.className = "kepler-k1-heading";
    heading.textContent = c.heading;
    info.append(heading);

    // ── Quarter Timeline ──────────────────────────────────────────────────────
    if (record.keplerQuarters) {
      info.append(buildQuarterTimeline(record.keplerQuarters, tces, c, doc));
    }

    // ── Confirmed Planets / KOI cards ─────────────────────────────────────────
    const confirmedKois = record.confirmedKois || [];
    if (confirmedKois.length > 0) {
      const h = doc.createElement("h4");
      h.className = "kepler-subsection-heading";
      h.textContent = c.confirmedPlanets;
      info.append(h);

      for (const koiName of confirmedKois) {
        const koi = k1Bundle.koiByName?.[koiName] || null;
        const planet = (record.confirmedPlanets || []).find(
          p => p.name === koi?.keplerName || (record.aliases || []).includes(p.name)
        ) || null;
        info.append(buildKoiCard(koiName, koi, planet, c, doc));
      }
    }

    // ── Candidate Planets ─────────────────────────────────────────────────────
    const candidatePlanets = record.candidatePlanets || [];
    if (candidatePlanets.length > 0) {
      const h = doc.createElement("h4");
      h.className = "kepler-subsection-heading";
      h.textContent = c.koiCandidates;
      info.append(h);

      for (const planet of candidatePlanets) {
        const koiName = planet.name;
        const koi = k1Bundle.koiByName?.[koiName] || null;
        info.append(buildKoiCard(koiName, koi, planet, c, doc));
      }
    }

    // ── False Positives ───────────────────────────────────────────────────────
    const falsePositives = record.falsePositives || [];
    if (falsePositives.length > 0) {
      const h = doc.createElement("h4");
      h.className = "kepler-subsection-heading";
      h.textContent = c.falsePositives;
      info.append(h);

      for (const koiName of falsePositives) {
        const koi = k1Bundle.koiByName?.[koiName] || null;
        info.append(buildKoiCard(koiName, koi, null, c, doc));
      }
    }

    // ── TCE List ──────────────────────────────────────────────────────────────
    if (tces.length > 0) {
      const h = doc.createElement("h4");
      h.className = "kepler-subsection-heading";
      h.textContent = c.tceData;
      info.append(h);

      const limNote = doc.createElement("p");
      limNote.className = "kepler-tce-limitation";
      limNote.textContent = c.dataLimitation;
      info.append(limNote);

      info.append(buildTceList(tces, c, doc));
    } else if (record.kepid) {
      // Star observed by Kepler but no TCEs
      const none = doc.createElement("p");
      none.className = "kepler-tce-none";
      none.textContent = c.noTce;
      info.append(none);
    }
  }

  // ─── Search Extension ────────────────────────────────────────────────────────

  // Resolves a KOI name (e.g. "K00007.01", "KOI-7.01") or KIC ID
  // to a { kepid, koiName } pair for use with the stellar records lookup.
  function searchK1(term, k1Bundle) {
    if (!term || !k1Bundle) return null;
    const raw = String(term).trim();

    // Normalize KOI name: "KOI-7.01" → "K00007.01", "K7.01" → "K00007.01"
    const koiMatch = raw.match(/^(?:KOI[-\s]?)?K?(\d+)\.(\d{2})$/i);
    if (koiMatch) {
      const num = koiMatch[1].padStart(5, "0");
      const planet = koiMatch[2];
      const normalized = `K${num}.${planet}`;
      if (k1Bundle.koiByName?.[normalized]) {
        return { kepid: k1Bundle.koiByName[normalized].kepid, koiName: normalized };
      }
    }

    // KIC ID: "KIC 11442793" or just "11442793" (5–9 digits)
    const kicMatch = raw.match(/^(?:KIC\s*)?(\d{5,9})$/i);
    if (kicMatch) {
      const kepid = kicMatch[1];
      if (k1Bundle.tceByKepid?.[kepid]) {
        return { kepid, koiName: null };
      }
    }

    return null;
  }

  // ─── Export ─────────────────────────────────────────────────────────────────

  global.PCSKeplerObjectCard = Object.freeze({
    COPY,
    extend,
    searchK1,
  });
})(typeof window === "undefined" ? globalThis : window);
