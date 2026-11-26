# Deep Space 4D Layered Viewer — 數據驗收紀錄

日期:2026-11-25(Asia/Taipei)· 頁面:`PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`
驗收對象:頁面 commit `31852de4`(2026-11-22),資料檔為 `scientific-cartography/output/temporal-4d-v1/`。
**此 viewer 仍在建構中**:本紀錄只描述上述版本的數據;之後的版本需重新驗收。

範圍:只確認數據正確性。未修改任何檔案,未凍結任何功能。
執行:Claude 操作線上頁面並獨立重算;Alvin 一同檢視。

---

## 結論

1. PCS 忠實重現 NASA/JPL Horizons:位置、速度、頁面分析數字、匯出檔全部對上。
2. JPL 本身經法國 IMCCE 獨立星曆佐證:從地球看的天空方向,兩國一致到 0.003″–0.19″。
3. 所有差異都追到原因並記錄於下;未發現無法解釋的異常。

## 1. 資料檔 vs NASA/JPL Horizons(320 個位置點)

5 個天體 × 64 個樣本,2026-06-01 至 2026-08-01(間隔 61 天/63 ≈ 23 小時 14 分),
日心、ICRF、J2000 黃道,與 Horizons(`CENTER=500@10`、`REF_PLANE=ECLIPTIC`、幾何位置)逐點比較。

| 天體 | 最大差 | 平均差 | 日心角度差 | Horizons 解 | 檔案宣稱的來源 |
|---|---|---|---|---|---|
| Earth | 1.0 km | 0.3 km | 0.0014″ | DE441 | `pcs-ss02b-horizons-de441-2025-2028:hermite` |
| Mars | 0.6 km | 0.3 km | 0.0006″ | mar099 | 同上 |
| Neptune | 47.4 km | 24.5 km | 0.0022″ | nep098 | 同上 |
| Pluto | 5.1 km | 2.7 km | 0.0002″ | plu060 | `plu060_merged` |
| Eris | 0.2 km | 0.1 km | 0.0000″ | JPL#103 | `JPL#103` |

Neptune 的 47 km 來自 Horizons 目前的衛星系統解與快取時版本的差異,換算角度遠低於可分辨程度。

## 2. 狀態向量(位置與速度,2026-06-01)vs Horizons

| 天體 | 位置差 | 速度差 |
|---|---|---|
| Earth | 0.0 km | 0.000 m/s |
| Mars | 0.0 km | 0.000 m/s |
| Neptune | 0.0 km | 0.001 m/s |
| Pluto | 0.0 km | 0.002 m/s |
| Eris | 0.2 km | 0.001 m/s |

檔案標 `time_standard: TDB`,但 epoch 字串為 UTC;以 UTC 查 Horizons 差距為 0,表示計算時已正確換算(地球 69 秒的時間差會造成約 2,000 km,此處為 0)。

## 3. 頁面分析數字(10 組配對 × XY / XZ / YZ 投影)

從頁面 DOM 讀出,並由資料檔獨立重算(全部樣本兩兩距離取最小;共同時刻距離取最小;投影折線段相交計數)。

| 配對 | 三維幾何最小 (AU) | 同時刻最小 (AU) | 投影交叉 |
|---|---|---|---|
| Earth–Mars | 1.419883(A 08-01 / B 06-01) | 1.997606(08-01) | 0 / 0 / 0 |
| Earth–Neptune | 29.28867 | 29.29256(08-01) | 0 |
| Earth–Pluto | 34.51283 | 34.55082(07-24) | 0 |
| Earth–Eris | 95.24608 | 95.24608(08-01) | 0 |
| Mars–Neptune | 28.52192 | 28.52600(06-01) | 0 |
| Mars–Pluto | 35.16652 | 35.16652(06-01) | 0 |
| Mars–Eris | 94.06795 | 94.07850(06-20) | 0 |
| Neptune–Pluto | 32.10255 | 32.21147(06-01) | 0 |
| Neptune–Eris | 69.34193 | 69.34193(08-01) | 0 |
| Pluto–Eris | 96.19076 | 96.19934(08-01) | 0 |

頁面數值與重算值一致(7 位有效數字,四捨五入正確),發生日期一致,每組 64 個共同樣本。

## 4. 匯出檔

在頁面內攔截匯出內容讀取,未實際下載。

- CSV:5 × 64 列,epoch 與 x/y/z 與資料檔完全一致(差 0);每個天體 1 列帶速度。
- Scientific JSON:包含頁面上的分析數字(例:Pluto–Eris 96.19076 / 96.19934)。
- Comparison contract:只記錄方法與禁止事項(不插值、不重採樣、不外推、不補值、不宣稱 MOID 或碰撞),不含分析數字;作為契約合理。
- SVG、PNG:本次未檢查。

## 5. 獨立佐證:JPL(美國)vs IMCCE(法國,INPOP19 / INPOP19A,Miriade)

同樣 64 個時刻。兩邊都取光行時間修正後的天文位置,在相同條件下比較。

| 天體 | 日心位置差 | 從地心看的天空方向差 |
|---|---|---|
| Earth | 29–31 km(0.04″) | — |
| Mars | 25–36 km(0.03″) | 0.003″ |
| Neptune | 約 1,250–1,320 km(0.06″) | 0.06″ |
| Pluto | 約 2,700–3,900 km(0.15″) | 0.13–0.19″ |
| Eris | 約 198,000 km | 0.06″ |

差異與原因:

- **Eris 日心差 19.8 萬 km**:約 21.8 萬 km 在太陽–Eris 連線方向(距離方向)。對 95 AU 的天體,觀測只量得到天空方向,距離靠軌道推算,因此兩個獨立軌道解在距離上會有此量級差異(約總距離的 0.0015%)。天空方向兩國只差 0.06″。兩邊軌道來源不同:JPL#103(JPL)、ASTORB(Lowell, L.H. Wasserman),比對是獨立的。
- **Earth / Mars 日心差約 30 km**:從地心看 Mars 兩國只差 0.003″,行星位置一致;最可能的原因是兩邊對黃道座標的定義不同(JPL 為 IAU76 黃道,IMCCE 回報 `ec_ICRF`)。此為推論,未另行拆解驗證。
- **Pluto 0.19″**:符合已知情況;冥王星的軌道只觀測了不到一圈,是五者中最難精確測定的。

## 6. 非數據錯誤、供參考的觀察

1. 資料檔的 fidelity 寫 `ephemeris-derived`,頁面把全部天體標為 `MODEL_DERIVED`(`data.mjs` 寫定)。兩者都不算錯,但用語不一致。
2. 「Relative speed: Unavailable」:每個天體只存一個時刻的速度,頁面如實標示不可用。
3. 2026 ED138 標 `SOURCE_PENDING`:JPL 可取得,但 MPC 的身分、共變異、有效期與授權尚未審完,未納入。

## 方法與重現

- JPL:`https://ssd.jpl.nasa.gov/api/horizons.api`,EPHEM_TYPE=VECTORS(幾何與 `VEC_CORR=LT`)及 OBSERVER(地心 RA/Dec),TIME_TYPE=UT,TLIST 為資料檔各 epoch 的 JD。
- IMCCE:`https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php`,`-theory=INPOP`、`-teph=1`(astrometric J2000)、日心為 `-observer=@sun`、地心為 `-observer=500`、`-tscale=UTC`。
- 頁面:Chrome 開啟線上頁面,數字一律由 DOM 文字讀取,不由截圖判讀。
