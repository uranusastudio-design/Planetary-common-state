# Observation Body freeze

User directive recorded 2026-11-06 (Asia/Taipei): Observation Body has been reviewed and is frozen, except **Deep Space** and **Scientific Cartography**.

- Preserve the existing behavior, appearance, controls, body selection, imagery, lighting, ephemeris values, units, provenance, and unavailable/error states for the Sun, planets, Moon, and other selectable satellites in Observation Body.
- Do not refactor, redesign, replace assets, change calculations, or change API contracts for those frozen features during unrelated fixes or construction. A future explicit user instruction targeting a frozen feature is required to change it.
- Deep Space remains open for development. Scientific Cartography was initially exempt, but the later Scientific Cartography freeze below supersedes that exemption. Deep Space work does not authorize changes to the other Observation Body targets.
- Shared files such as `PCS_OBSERVATORY/app.js`, `index.html`, styles, rendering utilities, and backend consumers are not frozen wholesale. Changes for exempt or unrelated features must leave frozen behavior intact; inspect the affected call paths and run relevant existing regression tests before committing.
- Normal live data refresh remains enabled. This is a development-scope freeze, not a freeze of observation timestamps or a claim that numerical data has received independent scientific validation.
- Do not remove or weaken frozen-feature tests to make later changes pass. If a shared change cannot preserve the frozen behavior, stop that part and obtain explicit user direction.

User instruction of 2026-12-28 (Asia/Taipei), for the drawing of the planets and moons only: 「我PCS 地球面板那邊的各大行星跟衛星 可以用這個方式畫 因為我連接的數據圖不清楚」 and 「查完行星跟衛星 有數據的都拿下來 做」. Mercury, Venus, Mars, the Moon, Io, Europa, Ganymede, Callisto and Titan now use 4096 × 2048 maps served with the page (`assets/planetary-maps/`, `assets/moons/`), tried first; every earlier path stays behind them. Relief on Mercury, Venus and Mars is light computed on measured heights and says so. The Earth's blue air no longer covers the planets and the Moon. The Sun, the gas giants, the other moons, and every number, unit, control and error state are unchanged. The freeze otherwise stands as written.

Further user instructions of 2026-12-28, for the drawing only: 「有些是不是可以替換」, 「各行星的衛星的呢？」, 「URANUS 跟 TITANIA」, 「每一顆行星跟衛星盤點驗收」 and 「火星現在沒顯示」. This replaces the sentence above for the gas giants and four moons. Jupiter, Saturn, Uranus and Neptune now use dated global cloud maps of the Hubble OPAL program, never called live; their earlier disc or preview stays behind them. Enceladus, Titania, Phobos and Deimos have sharper mission maps. All ten moons were drawn upside down and now have north at the top. The night over the Earth is no longer drawn on a planet that has its own map: it had left Mars dark for part of every day. No number, unit, control or error state changed.

Reference frontend baseline: `e82bb0bf` (imagery recovery fix). Backend companion baseline: `b983fd4` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions.

# PCS residual panel freeze

User directive recorded 2026-11-08 (Asia/Taipei): the PCS residual status panel ("PCS 殘差狀態") is frozen: the L_T, L_C, L_S, L_I and L_F cards, their readouts (3 dp, `HOLD` for a held coordinate, `不可用` for a missing one), the readiness details, and the vec L(t) / L(t) line.

- In `PCS_OBSERVATORY/app.js`, `renderResidualState` and the residual projections it writes are frozen; `app.js` is otherwise shared, as under the Observation Body freeze, and its frozen-asset rebaseline chain stays enforced.
- `PCS_ENGINE/output/*.json` here is the hand-copied fallback for the backend's newest-artifact selection; refreshing it with a newer engine output is allowed, editing it is not.
- The numbers keep updating: daily engine run, hourly backend refresh, and L_F from a new RAPID release (next check 2027-05-08). That is the panel working, not a change to it.
- The three-layer presentation (raw observation / indicator / human wording) and an L_I.OBS Data Health module are not authorized by this record; each needs a future explicit user instruction targeting the panel.

Reference baselines: frontend `22ab22aa`; backend `ea74c6e` in `uranusastudio-design/-PCS-Backend`; engine `b30e01c` in `uranusastudio-design/PCS-Core`. Values are computed and UNVALIDATED.

# Earth data Layers freeze

User directive recorded 2026-11-09 (Asia/Taipei): the "Layers" panel on the Earth view is frozen: its twelve cards (global temperature, sea level, precipitation, tropical cyclones, wildfire, CO2, air quality composition, NDVI, sea ice, shipping, aviation, satellite observations), their status lines, details, checkboxes, legends, and what each draws on the globe.

- In `PCS_OBSERVATORY/app.js`, frozen: `alignCurrentTransportCapabilities`, `scientificLayerConfig`, `capabilityExplanationRows`, and the layer branches of `createImageryEntry` / `createEntry` (`gibs_wmts`, `cams_wms`, station, cyclone, fire, `batched_position`, `vessel_positions`). `app.js` is otherwise shared, and its frozen-asset rebaseline chain stays enforced.
- Decided and kept as it stands: sea level stays grey (a global mean has no truthful map); satellite observations stay metadata only; air quality is a CAMS model forecast labelled as one; shipping is a sample of selected port regions, not a census; a Copernicus Marine run that fails while the provider is updating is left to recover on its own.
- Live Weather Layers, Human Systems and the regional layers have their own freezes below.
- The data keeps updating: scheduled ingestion, live provider refresh, and replacing an expired `EARTHDATA_TOKEN` (calendared 2027-01-02). That is the panel working, not a change to it. A provider that stops publishing or changes format needs a future explicit user instruction to re-source.
- Drawing satellites on the globe, or giving sea level a map, each needs a future explicit user instruction targeting this panel. Do not remove or weaken these layers' tests to make later changes pass.

Reference baselines: frontend `b246c846`; backend `6567c8d` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions or to scientific validation.

# Live Weather Layers and Human Systems freeze

User directive recorded 2026-11-09 (Asia/Taipei): the "Live Weather Layers" and "Human Systems" sections on the Earth view are frozen: Clouds, Rain, Temperature, Wind, Sentinel-2 True Color, Sentinel-2 NDVI, Sentinel-5P NO2, Copernicus Marine SST, Copernicus Marine Sea Level Anomaly, ERA5, Total population, and Population distribution, with their card text, times, checkboxes, opacity, legends, the OWID year control, and what each draws.

- In `PCS_OBSERVATORY/app.js`, frozen: `WEATHER_LAYER_CONFIG`, `updateWeatherLayerMetadata`, `updateOwidGeographicUi`, the transient tile handling and `alphaGain` paths in the layer runtime, and the `weather`, `external_raster`, `marine_wmts`, `population_raster` and `owid_choropleth` branches. `owid-geographic-layer.js` and these sections of `index.html` are included. `app.js` is otherwise shared, and its frozen-asset rebaseline chain stays enforced.
- Decided and kept as it stands: ERA5 stays grey with no raster; NO2 is a 2-day composite that leaves pixels without a valid orbit blank and keeps the provider's quality filter; Sentinel times are timed over Taiwan only; population figures are estimates, not observations.
- The data keeps updating: tile proxies, the hourly Sentinel, Copernicus and WorldPop refresh, and scheduled marine ingestion. That is the sections working, not a change to them.
- Known and not addressed: NO2 tiles take several seconds each and their extra processing-unit cost has not been measured; WorldPop tiles also load slowly. Changing these, adding an ERA5 map, or re-sourcing a layer each needs a future explicit user instruction targeting these sections. Do not remove or weaken these layers' tests to make later changes pass.

Reference baselines: frontend `7132db1a`; backend `e25a7eb` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions or to scientific validation.

# Domain Readiness freeze

User directive recorded 2026-11-10 (Asia/Taipei): the "Domain Readiness" panel (科學領域面板) is frozen: its twelve domain cards, their status and "N / M datasets connected" counts, the dataset lists and badges, and the "connected datasets" headline.

- In `PCS_OBSERVATORY/app.js`, frozen: `renderDomainReadiness`, `datasetHasAvailableData`, `datasetIsIngested`, and the `status_probe_timeout` label in `i18n/*.json`. `app.js` is otherwise shared, and its frozen-asset rebaseline chain stays enforced.
- Decided and kept as it stands: the eleven probe-only sources (no PCS adapter reads them, OpenStreetMap Overpass among them) stay listed and counted per domain; a probe that does not answer within 8 s shows "connection timeout" (連線逾時), not "delayed"; the headline counts only sources PCS actually ingests.
- The probes keep running. A source flipping between answering and timing out (Overpass, Copernicus Land) is the panel working, not a change to it. Removing, re-counting or re-sourcing a dataset needs a future explicit user instruction targeting this panel. Do not remove or weaken these tests to make later changes pass.

Reference baselines: frontend `ab2c24da`; backend `9d250e6` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions.

# Regional layers freeze

User directive recorded 2026-11-11 (Asia/Taipei): the regional layers on the Earth view are frozen: "Recent earthquakes" and "Coastal stations", with their card text, checkboxes, opacity, and what each draws for every regional profile.

- In `PCS_OBSERVATORY/app.js`, frozen: `updateRegionalLayerControls`, `createRegionalEarthquakeEntry`, `createRegionalCoastalEntry`, and the regional layer configs. `app.js` is otherwise shared, and its frozen-asset rebaseline chain stays enforced.
- Decided and kept as it stands: Taiwan profiles read CWA felt-earthquake reports and fall back to USGS, with the reason recorded, when CWA cannot be read; other regions read USGS M2.5+ for 7 days, up to 500 events, and say outside the United States it lists mainly larger quakes; the global view is USGS significant earthquakes for the past week; Taiwan tide gauges are NOT_CONNECTED (no CWA tide adapter); regions without coastal stations disable that box.
- The data keeps updating on every request. Adding a CWA tide adapter, adding coastal stations, or re-sourcing earthquakes needs a future explicit user instruction targeting these layers. Do not remove or weaken these tests to make later changes pass.

Reference baselines: frontend `cfc7e11f`; backend `6bac997` in `uranusastudio-design/-PCS-Backend`. These identify the accepted development baseline; they do not attest to deployed versions.

# PCS State and Observation Coverage cards freeze

User directive recorded 2026-11-11 (Asia/Taipei): the "PCS STATE" card and the "觀測覆蓋" (observation coverage) card beneath it are frozen.

- In `PCS_OBSERVATORY/app.js`, frozen: the Earth branch of `updatePcsAvailability`, the state value written in `renderState`, `renderCurrentPcsCoverage` and `displayCoverage`. `app.js` is otherwise shared, and its frozen-asset rebaseline chain stays enforced.
- Decided and kept as it stands: the Earth PCS State reads HOLD with the reason that the scalar combination operator F_theta is not calibrated, matching L(t) in the residual panel; it shows no number and is not a coverage percentage. Non-Earth targets read N/A. The coverage card keeps "Input complete 5 / 5", which counts L_I's connected feeds although L_I itself is HOLD; that wording was raised and left as it is.
- A number appears here only after F_theta is defined, calibrated against the equal-weight baseline, and the user instructs it. That work is being discussed with GPT; its outcome needs a future explicit user instruction targeting these cards and the residual panel. Do not remove or weaken these tests to make later changes pass.

Reference baseline: frontend `5db059c9`. It identifies the accepted development baseline; it does not attest to a deployed version.

# Entry page and CMI tribute freeze

User directive recorded 2026-11-11 (Asia/Taipei): the observatory's entry page is finished and frozen — 「這個首頁不再動了」. That is the intro screen (logo, the EN / 中文 / 日本語 / 한국어 switch, title and subtitle, ENTER, the Clay Mathematics Institute tribute block with its summary and "Read Tribute" link, the PCS mission text, the footer) and the full tribute page `PCS_OBSERVATORY/tribute/clay-mathematics-institute/`.

- Frozen: `PCS_OBSERVATORY/intro-screen.js`, `PCS_OBSERVATORY/intro-screen.css`, the intro section of `PCS_OBSERVATORY/index.html`, the `intro` keys in `PCS_OBSERVATORY/i18n/*.json`, and the tribute page with its `tribute.css`. The tribute text is Alvin's, signed ALVIN LIN, Independent Researcher, Planetary Common State (PCS), November 2026.
- Changing any of these needs a future explicit user instruction targeting the entry page. Shared files (`index.html`, `i18n/*.json`) stay shared; edits for other features must leave the entry page reading and behaving exactly as now.

Reference baseline: frontend `1b8c841d`. It identifies the accepted development baseline; it does not attest to a deployed version.

# Seasonal effects freeze

User directive recorded 2026-11-12 (Asia/Taipei): the seasonal effects are finished and frozen — 「凍結 節慶效果 … 我都看了 很完美」. That is the "Seasonal" / 節慶 switch group in the top navigation (❄ Snow, 🛷 Sleigh, 🔔 Music, each on by default and remembered per visitor), the snowfall over the observatory page, Santa's sleigh with two reindeer (the leader's nose glows) and three wrapped gifts with ribbons and bows circling the Earth globe, and the "Jingle Bells" chorus synthesised in the browser at master gain 0.18.

- Frozen: `PCS_OBSERVATORY/pcs-festive.js` and its script tag in `PCS_OBSERVATORY/index.html`, with its entries in `deploy-cache-tokens.json` and `frozen-assets.json`.
- Decided and kept as it stands: nothing starts before ENTER removes the frozen entry page; music starts on the ENTER click because browsers need an interaction before sound; snow and sleigh default off only when the visitor's system asks for reduced motion and they have not chosen; the sleigh is hidden behind the Earth, for other bodies and while Deep Space has the stage; the module only reads the page and touches no `app.js` state or Cesium scene object.
- The season ends at local midnight after 25 December 2026: nothing starts, the switches disappear, and an open page turns off within a minute. That is the effect working, not a change to it. Running it again in a later year needs a future explicit user instruction.
- Changing any of this needs a future explicit user instruction targeting the seasonal effects.

Reference baseline: frontend `74c9bd8a`. It identifies the accepted development baseline; it does not attest to a deployed version.

# Scientific Cartography freeze

User directive: 「Scientific Cartography 這塊先凍結」, recorded 2026-11-16 (Asia/Taipei). The complete `PCS_OBSERVATORY/scientific-cartography/` feature is frozen while Deep Space is audited and developed toward a complete DEMO.

- Preserve all Cartography pages, controls, source records, calculations, coordinate frames, epochs, units, provenance, scientific limitations, source pins, chart artifacts, export formats, registries, cache tokens, generators, tests, and selection/return behavior. Do not regenerate, expand, refactor, redesign, re-source, or rebaseline them without a future explicit user instruction targeting Scientific Cartography.
- The freeze includes all 218 registered products and the catalog-record inspector, not only the original 114-product and 68-temporal-product families. It does not imply complete astronomical coverage or independent scientific validation.
- Deep Space work may consume the frozen charts and repair its own side of existing links. Preserve exact object IDs and the Cartography request/return contract. Do not change Cartography to accommodate a Deep Space change.
- Shared files and upstream datasets remain shared, but changes must preserve the frozen Cartography behavior, recorded inputs and byte-pinned source assets. If a source is pinned by Cartography, use a separately versioned Deep Space source for new work instead of replacing that input.
- Freeze metadata and audit records belong outside the frozen directory. Run `python scripts/verify-cartography-freeze.py` when changing Deep Space or shared consumers. Never update the freeze baseline merely to make a check pass.

Accepted release: `c6d87faa078192ac7175379fc556fc29d02e9ea7`. Its Cartography tree is `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b`, unchanged in the audited integration `c5188d75`. See `PCS_OBSERVATORY/cartography-freeze.json` for the enforced baseline and source/document pins.

Current task boundary: freeze Scientific Cartography, inventory Deep Space, and repair the locally verifiable Deep Space DEMO paths. The user's most recent environment instruction pauses publication. Do not push, deploy or publish environment changes until the user authorizes publication again; read-only remote checks and local audit work remain allowed.

# Gate 1, migration 0016 and the capacity watch — frozen

User directive recorded 2026-11-29 (Asia/Taipei): three completed pieces of the storage work are frozen. The storage problem itself is **not** frozen and is not solved — D1 read 85.61% on this date and nothing has released a byte.

**Gate 1 (the external copy).** Run `2026-11-27-gate1-aa45ad38`, authorization `ALVIN-2026-11-27-GATE1`, result PASS 10/10: ten payloads copied to the `pcs-storage` R2 bucket and read back with hashes and lengths matching the frozen manifest, and zero D1 writes. Frozen: the run directory with its evidence, attestation and `SHA256SUMS`; `src/pcs/gate1-evidence.js`; the authorised path in `scripts/gate1-run.mjs`; and the ten-row manifest `storage-pilot/gate1-manifest.json`. Do not re-run Gate 1 over this manifest, do not widen the batch, and do not edit the evidence. Gate 1 copies; it does not clear, so it released no capacity and was never going to.

**Migration 0016.** `pcs_data_snapshots` gained `payload_hash`, `payload_r2_key` and `payload_bytes`, all nullable, applied to production on 2026-11-27 with before/after measurements recorded. Frozen: `migrations/0016_snapshot_external_payload.sql` and `storage-pilot/runs/2026-11-27-p03a-migration/`. The three columns are NULL in every row; populating them is Gate 2's business and Gate 2 is not authorized. The attestation's limits stay as written: equal row counts and an equal character total do not prove content invariance, and SQLite's `LENGTH()` counts characters, not bytes.

**The capacity watch.** `scripts/capacity-watch.mjs`, its seeded history and the daily scheduled task. It runs no SQL, costs zero rows read, and records one reading a day. Frozen: the script, `capacity-watch/history.seed.jsonl` and the README. The live `history.jsonl` keeps growing — that is the watch working, not a change to it. Do not replace it with `storage-inventory.mjs`, which scans every text column and competes with ingestion for the read budget.

- **Not frozen, and explicitly still open:** B1/B2, the `PCS_STORAGE` binding, any Worker deployment, B7 acceptance, Gate 2, the publication allowlist (`IMPLEMENTED_ISOLATED_TEST_PASS`, wired to no build), the four engineering documents still served, the twelve undecided documents, and migrations 0014 / 0015, which remain on HOLD ahead of everything else in the ledger.
- `PCS-MIGRATION-AUTHORIZATION-CONTRACT-V1` (GPT, 2026-11-27) binds the whole backend: a HOLD migration is never carried along by another one's authorization, and `wrangler d1 migrations apply` is forbidden while the pending list holds an unauthorized item.
- Changing any frozen item above needs a future explicit user instruction targeting it. Do not remove or weaken its tests to make later changes pass.

Reference baseline: backend `070eb46` in `uranusastudio-design/-PCS-Backend`. It identifies the accepted development baseline; it does not attest to a deployed version, and the numbers are computed and UNVALIDATED.

# Shipping source lifecycle notice freeze (MFU M6)

User directive recorded 2026-12-16 (Asia/Taipei): 「凍結」, after looking at the live page. `M6_PRODUCTION_FROZEN`. This is the first unit frozen under `PCS-MFU-CONTRACT-V1` (GPT, 2026-12-15), which allows a single functional unit to be frozen without waiting for the rest of the interface.

Frozen: the provider-lifecycle notice on the Earth view's **Shipping** card — its eight rows, their wording, and the three-state date semantics behind them.

- Frozen files: `PCS_OBSERVATORY/pcs-source-lifecycle.js` with its entries in `frozen-assets.json` and its own content-derived token in `index.html`; `PCS_OBSERVATORY/pcs-source-lifecycle.test.js`; and in `PCS_OBSERVATORY/app.js` the `sourceLifecycleRows` helper and the two `...sourceLifecycleRows("shipping")` spreads in `capabilityExplanationRows`. `app.js` is otherwise shared, as under the Earth data Layers freeze, and its frozen-asset rebaseline chain stays enforced.
- **The rule this unit exists to keep: a clock may never promote an announcement into an observation.** `ANNOUNCED_TERMINATION_DATE`, `ANNOUNCED_DEADLINE_REACHED` and `SERVICE_TERMINATION_OBSERVED` are three separate things and must never collapse into one word. The clock reaches the first two only; the third needs a caller-supplied observation, and `app.js` supplies none. Do not wire an automatic inference from a zero vessel count — that is a transient blackout as often as a shutdown.
- The provider published a date with no time of day, so the deadline day is its own state and says plainly that PCS has not seen the service stop. Days since the deadline count from the end of the published day, not its start. Do not pin a time of day the provider did not publish.
- Decided and kept as it stands: the provider's sentence is quoted verbatim; the notice records that it appears on the documentation page and not the home page; no successor is claimed because none was named; the post-shutdown consequence is labelled as read from the backend code, not observed; Marine Cadastre is named an archive and never offered as a live fallback; and "Already in effect" disappears once the date passes.
- This is a limited-scope amendment to the frozen Earth data Layers panel, not a reopening of it. It adds explanation rows only: no status value, checkbox, legend, opacity or globe geometry changed, and `alignCurrentTransportCapabilities` was not touched.
- **The card's text will change by itself** as the date approaches and passes, and the headline's day count moves daily. That is the unit working, not a change to it.
- Recording an actual observation of the shutdown, adding another provider's termination, re-sourcing Shipping, or giving the notice a different wording each needs a future explicit user instruction targeting this unit. Do not remove or weaken its tests to make later changes pass.

Online acceptance 2026-12-16 against `https://planetarycommonstate.org/PCS_OBSERVATORY/`: eight rows on the Shipping card and on no other of the twelve; other cards' checkboxes, sliders and status values unchanged; no stale token among the page's loaded resources; PCS STATE still HOLD with the F_theta reason; residual panel untouched; console clean; no aisstream request from the browser. Recorded in `PCS_OBSERVATORY/docs/li-p01/PCS-M6-ONLINE-ACCEPTANCE.md`.

Reference baselines: frontend `3c8b7b6a` (the notice), `81bfebd5` (the scene-token re-mint that preceded it). Rollback point `cda03c66`. These identify the accepted deployed version; they do not attest to scientific validation, and the shutdown itself remains an announcement PCS has not observed.

# PCS-MVL V2 freeze (Mathematical Verification Laboratory)

User directive recorded 2026-12-23 (Asia/Taipei): 「FINAL任務 凍結」, after V2 was deployed and accepted on production. Units U1 to U8 and the FINAL delivery are frozen as one limited engineering release.

Reopened and refrozen the same day. Alvin authorized a controlled reopening for five findings of GPT's cross review (「授權受控重開  修 CROSS-01 到 05」), then the deployment (「推送部署」), and after production acceptance said 「重新凍結」. The freeze below now covers the repaired release.

Reopened a second time on 2026-12-24 for defects only, on Alvin's instruction (「幫忙」, with GPT's directive "PCS-MVL V2 — FINAL CROSS-PLATFORM CLOSURE"), which also ordered the deployment and the new freeze. CROSS-01 to CROSS-08 are now all repaired, and so are three defects found on the way: a refused memory allocation reported as an answer, compressed memory missing from the memory ceiling, and text from outside that could draw a verdict in an exported report.

Reopened a third time on 2026-12-24, for eight defects met when Alvin had papers that claim a Millennium problem run through PCS (「跑目前說宣稱解開的論文」「沒跑過 跑通 就繼續除錯」). Alvin then ordered the release and the new freeze: 「推上正式站，驗收後重新凍」. PAPER-01 to PAPER-08 are repaired and live. PCS judged none of those proofs.

Reopened a fourth time on 2026-12-24, on Alvin's instruction, for one page: the research axis, `research-axis/`, which sets geometry, time t and temperature T against the seven Millennium problems (「不開 U9，不開 V3，持續完善 PCS-MVL V2。」). Alvin then ordered the release and the new freeze: 「推送 驗收 在凍結 可以找MUSE檢驗」「修好 Safari 就推上正式站，然後讓 Muse 去檢測。」 Its answers stay as they stand: a shared mechanism is `SUPPORTED_IN_PART`, a shared origin is `NOT_ESTABLISHED`.

Reopened a fifth time on 2026-12-24, for the research axis only, after Muse read it against its sources. Alvin's instruction covered the repair, the release and the new freeze: 「重開研究軸頁面 修好推上正式站凍結」. Six of Muse's seven points led to a repair and one found the page right; no verdict, check or number changed. What is supported in part is a shared *kind of* mechanism, not one mechanism.

Reopened a sixth time on 2026-12-25, to read ten more papers by people and by AI: 「你盡量做 盡量拿AI發表 或是有人發表的論文檢驗 你除錯 完善」. Alvin then ordered the release, 「推送部署」, and the new freeze, 「好 把V2凍結後開始做這一頁」. Repaired: the reader of papers, and a true formula that was called false because of rounding noise. PCS judged no proof. The formula library page is separate work and is not part of V2.

- Frozen: `PCS_OBSERVATORY/experimental/mathematical-verification/` (the page, its modules, the SymPy and Lean adapters, tests, recorded evidence, acceptance documents and the 22-item delivery) and `PCS_OBSERVATORY/lean/`.
- Decided and kept as it stands: `SCIENTIFIC_CAPABILITY = PARTIALLY_DEMONSTRATED`; `ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL`; CAP-02 0 of 67; CAP-05 partial; G-U7-01 open; U8 step 4 `NOT_COMPLETE` until a named human reviewer does it; Lean does not run on the website. The freeze does not turn any of these into a pass, and nothing here verifies a proof of a paper or bears on whether a Millennium Prize problem is solved.
- Muse's independent acceptance and GPT's cross review read this release; they do not change it. Acting on a finding, repairing a known small defect, or starting U9 or V3 each needs a future explicit user instruction targeting this laboratory.
- `PCS-MVL-CURRENT-STATUS.md` is the one page that says what is true now. Every other record is dated and points to it; `records.test.mjs` enforces that.
- Memory limits differ by operating system. A result reports what was measured in that run; never write one system's measurement as a fixed fact about all of them.
- Do not edit recorded evidence, including failed runs, and do not remove or weaken these tests to make later changes pass.

Reference baseline: release `9ee5e26e`, tested as 550 of 550 on macOS and Linux. Rollback point `25fc5134`; earlier releases `b6f8931f`, `104274c9`, `a3bf49ba`, `c8b81a8e`, `7ff3ee0d` and `d365cd03`. Current statuses are in `PCS-MVL-CURRENT-STATUS.md`, the freeze in `PCS-MVL-V2-FREEZE-RECORD-01.md`, Amendments 13 and 14, the research axis in `PCS-MVL-V2-RESEARCH-AXIS-01.md`, the findings in `PCS-MVL-V2-CROSS-REVIEW-01.md`, `PCS-MVL-V2-CROSS-PLATFORM-01.md`, `PCS-MVL-V2-CLAIMED-PAPERS-01.md` and `PCS-MVL-V2-CLAIMED-PAPERS-02.md`. Values are computed and UNVALIDATED.

# Kakeya page freeze

User directive recorded 2026-12-26 (Asia/Taipei): 「凍結」, after the page went live and was checked. The page "Kakeya: the needle and the point" (掛谷：針與點) is frozen.

Reopened and refrozen the same day for one sentence, on Alvin's instruction: 「這一句解凍、改好推上正式站，再重新凍結」. Muse had checked the live page, found no error, and named that sentence the hardest to follow. It now reads 「針在轉的時候，每一刻都有一個點像圓心一樣，不往旁邊跑」 in Chinese, with the same change in English. Nothing else changed.

Reopened and refrozen a second time the same day, on Alvin's instruction: 「解凍加上筆芯這一段 推上正式站 再次凍結」. One paragraph was added at the start of "First there is a point", in both languages: Alvin's picture of a pencil lead whose end, seen from above, is a circle. Spinning in place takes only that circle, which is the least room; the direction does not change, so Kakeya's question is the next step. Keep both halves together. No number, drawing or reference changed.

Reopened and refrozen a third time the same day, to correct that paragraph. Alvin: 「不是整個線段在轉，而是那根線段是垂直的在原地轉」, and 「沒錯」 to the new wording. It now says that the lead stands upright, that what turns is the circle seen from above, and that the lead never swings around. Nothing else changed.

Reopened and refrozen a fourth time the same day, to add the drawing Alvin had been shown in chat: 「你沒加入這個」. Under that paragraph, in both languages, are three small drawings: the lead upright from the side, the circle from above spinning in place, and, in gray, the swinging motion it is not. The two green arrows show the same sense of rotation. They stand still for a visitor who asks for less motion. One test was added.

Reopened and refrozen a fifth time the same day, on Alvin's instruction: 「解凍改好這一句加上一直交叉成球的文字和細管束動畫推上正式網站再凍結」. Muse had checked the page again and named one sentence that a reader could take to mean that Kakeya is solved. It now says that the circle is the least room for spinning in place, and that the lead points in only one direction. Under the three drawings, in both languages, are Alvin's picture of leads that cross one after another in one middle point until their ends make a ball, and a drawing of it (`ball.mjs`): the ball and the leads stand still, only the small circle at each end spins. The sentences after it, that the ball is one arrangement and that Hong Wang and Joshua Zahl proved it for every arrangement, belong to it; keep them together. Two tests were added.

Reopened and refrozen a sixth time the same day, on Alvin's instruction: 「目前的這些你可以先上線凍結」. Three short passages from that day's conversation stand under the ball, in both languages: every point of its surface is a direction, and thinner leads tell more directions apart; Kakeya fixes the directions and leaves the places free; leads tied together in one direction count once, and the bundled ("sticky") arrangement was proved first, with reference 6. One test was added. No drawing or number changed.

Reopened and refrozen a seventh time the same day, on Alvin's instruction (「照你的方式做吧」, to the proposal to make two sentences plainer, sign the way of explaining, publish and freeze again). Muse had read the page again and found no mathematical error. The bundled case is now said to have dimension 3, proved first by Hong Wang and Joshua Zahl; the hardest sentence is shorter; the caption of the ball ends with 「筆芯與球的講法：Alvin Lin，2026」, which signs the way of explaining and not a proof. Both languages. One test was added.

Reopened and refrozen an eighth time on 2026-12-27, on Alvin's instruction (「更新PCS的KAKEYA」, to the proposal to unfreeze the page, add a short passage with the film and the sentence 「地方就這麼大，可以有多少方向？」, publish and freeze again). One paragraph under the ball, in both languages, links Alvin's film "How Many Directions Can There Be?" (`https://youtu.be/10eNNrk7V3A`). It says that the film is public from December 27, 2026, 8 pm in Taiwan, because the page went live some hours earlier. The film is linked, not embedded, so the page still loads nothing from outside. No other sentence, number, drawing or reference changed. One test was added.

Reopened and refrozen a ninth time the same day, on Alvin's instruction: 「PCS 掛谷 你沒有把恆星比對放進去」, then 「還有兩個 一個是都變成線時 會發亮 一個是如果中心點是恆星」, 「等幾何 不等幾何 可以加說明」 and 「讓使用者操作可以更清楚知道我們的思考方向 因為我是找全域方向 好了就推送部署」. Two sections were added before "A direction of thought", in both languages. "Down to a line" has a ball that the visitor operates (`glow.mjs`): the leads get half as thick again and again, the page counts the directions, a tap picks a direction and tells how far away the nearest lead is, and with only lines left the ball lights up. "What if the center point is a star?" has a second one, in which the point where the leads cross is lit until it is a star, and after it the end circles beside the whirls near the surface of the Sun at one scale (`star.mjs`), what equal and unequal geometry mean here, a table, and, on Alvin's 「PCS 掛谷 太陽電漿 你要補充進去嗎」, a paragraph that says that what turns on the Sun is plasma and that the field turns with it. References 7 to 9 belong to it. The light is a drawing, the comparison is a direction of thought signed Alvin Lin, 2026, and whether one reason is behind both stays open; keep these sentences. Neither ball turns by itself; the visitor may turn the first one. No earlier sentence, number or drawing changed. Four tests were added.

Reopened and refrozen a tenth time the same day, on Alvin's instruction: 「解凍 PCS 掛谷頁，加上這篇論文的連結，推上正式站再重新凍結」. One paragraph right after the film, in both languages, links Alvin's short paper "How Many Directions Can There Be: The Kakeya Problem, Seen from One Pencil Lead" (`https://doi.org/10.5281/zenodo.25664193`), which Alvin published on Zenodo that day, and calls it a preprint. No other sentence, number, drawing or reference changed. One test was added.

Reopened and refrozen an eleventh time on 2026-12-28, on Alvin's instruction: 「解凍掛谷 換新」, after the paper's V1.1 was published (`https://doi.org/10.5281/zenodo.25693069`). The paper link in both languages now uses the DOI for all versions (`https://doi.org/10.5281/zenodo.25664192`), which leads to the newest one, so a later version needs no change here. No sentence, number, drawing or reference changed. No test was added; the one for the paper link names the new DOI.

- Frozen: `PCS_OBSERVATORY/experimental/kakeya/` (page, style, program, tests, README) and its entry button `data-kakeya-entry` in `PCS_OBSERVATORY/index.html`. `index.html` is otherwise shared.
- Decided and kept as it stands: the four ways to turn the needle and the room each takes (1.571, 0.785, 0.577, 0.393); the credit for three dimensions goes to Hong Wang and Joshua Zahl together, and for the streamlined proof to Larry Guth, Hong Wang and Joshua Zahl; the text speaks of three dimensions only; the direction of thought is signed Alvin Lin, 2026.
- The areas are computed by the page. The theorem in three dimensions, the convex minimum and the result in the plane are quoted from the papers it lists; PCS did not check those proofs.
- The page is separate from PCS-MVL V2 and from the Kakeya and rain-field modules, which this record does not freeze.
- Changing the text, a number, the drawing or a reference, for example when a cited paper is published in a journal, needs a future explicit user instruction targeting this page. Do not remove or weaken its tests to make later changes pass.

Reference baseline: frontend `cf748e8b`, rollback point `57f501a1`. This release was checked on production in the app's built-in Chromium, in both languages, with the six files compared by hash; Safari and Firefox were not tried with the two new drawings. `ae24ed57` was checked in Firefox 161 and Safari 27.2. SHA-256: `index.html` `408dacc48741997f9261484879007d5760031db1ae5c5b13c6d8478fbae8fcf4`, `kakeya.css` `a469a42e4f0411132f68f6055f4c052fda6ccf969daeb9fb228b87beeddd0511`, `kakeya.mjs` `30be8c5b0f5d7421ef2646c86d2cd15a978185cc912e547dda4b2e5e52c2dcd5`, `ball.mjs` `9522a2f15e13dc0c34b63d6c7cb45b583812028f8eea5a239fffc1610872a396`, `star.mjs` `6db8eed75707647d0df0d62a73fd276f5aa6c9885d423ecb25680070c5d519c4`, `glow.mjs` `fb1a8cc5636fdfc63b8aa74a285c8d9766c13b8e9c2c09d626cc50dfeaaa95d1`.
