# PCS L-vector — 實際計算

```text
DATE        2026-09-21
狀態        3 項可計算 / 2 項 UNDEFINED / 2 項名稱未知
時間窗      1982-01 → 2026-08（534 個月）
            起點取里奇流的起點（Hamilton 1982），由作者指定
IS_DERIVED  TRUE
```

**這是今天第一個算出真實數字的東西。** 先前所有 `L_i` 都只是公式。

---

## 一、用的是哪一個公式（重要）

PCS 歷史上有兩個不同的正規化並存：

| | 形式 | 值域 | 帶臨界值？ |
|---|---|---|---|
| **A**（2026-07-04 起） | `L_i = (x − x_ref)/(x_crit − x_ref)`，clip `[0,1]` | `[0,1]` | **有** |
| B（2026-08-16 Step07 起） | `z_i = (x − μ)/s` | 實數 | 沒有 |

**本計算用 A。**

理由（推導者 GPT-5 於 2026-09-21 的考古）：

> 2026-09-03 的 repo audit 發現 repo **實際還在跑 legacy clipped formulas**，Step07 尚未實作。
> **A 有實際 implementation provenance，B 是後來的重構 specification，找不到作者明確批准替換 A 的證據。**

B 的 Step07 spec 明寫「不要強制 normalize 到 `[0,1]`」，並把 `s_T, s_C` 當成 statistical scale 而非 critical threshold——**即 `x_crit ⟶ s_i`，臨界值被換成標準差。**

---

## 二、每一項的 provenance 分級（勿混）

| 分量 | observable | `x_ref` | `x_crit` | 分級 |
|---|---|---|---|---|
| `L_T` | GISTEMP v4 global LOTI anomaly, °C | `0.0` | `1.5` | **INFERRED** — 來自 repo audit 發現的 legacy formula，非 7/4 原始紀錄 |
| `L_C` | NOAA Mauna Loa CO₂ monthly mean, ppm | `315.98` | `450` | **INFERRED** — 同上 |
| `L_S` | NSIDC 北極海冰 extent, 10⁶ km² | 1979–1988 逐月氣候平均 | `1.0` | **PROPOSED BY ADVERSARY** — PCS 從未定義過 `X_S`，本項由 Claude Opus 5 提出，**作者未確認，可否決** |
| `L_I` | — | — | — | **UNDEFINED** — 無物理 measurement operator |
| `L_F` | — | — | — | **UNDEFINED** — 名稱存在，未指定量哪個 flux |
| `L_G`, `L_V` | — | — | — | **UNKNOWN** — 2026-07-04 八維版的分量，全名未查到 |

`L_S` 因海冰為遞減量，方向反轉：`L_S = clip[0,1]( (x_ref − x)/(x_ref − x_crit) )`

---

## 三、結果

```
   年月      L_T     L_C     L_S    ‖L‖₃
1982-01    0.033   0.186   0.000   0.189
1990-09    0.153   0.264   0.173   0.351
2000-09    0.260   0.382   0.155   0.487
2010-09    0.420   0.530   0.377   0.774
2020-09    0.640   0.713   0.517   1.089
2026-08    0.933   0.832   0.338   1.296

期末 12 個月平均   L_T = 0.806   L_C = 0.840   L_S = 0.210
```

完整月序列見 [`L_series_1982_2026.csv`](L_series_1982_2026.csv)。

### 一次獨立驗證

PCS 舊紀錄有 `L_C = 426 ppm`。本計算得 **2025-01 = 426.65 ppm**。

**對上了。** 這是今天唯一一次 PCS 舊紀錄與真實資料獨立吻合，佐證 `X_C = Mauna Loa CO₂` 這個 observable 判定正確。

### `L_S` 不單調（誠實標記）

`L_T` 與 `L_C` 單調上升。**`L_S` 不是**：九月（年度最小冰）值在 2020 前後達 `0.517`，2025 回到 `0.396`。北極海冰範圍約 2012 後大致持平。

**這對 A 式是一個結構性問題**：`[0,1]` 臨界比值假設「朝某個門檻單向逼近」。不單向的量放進這個形式，數值會來回跑，`‖L‖` 也跟著來回。`L_F`（流動）若取 ENSO 這類振盪量，會更嚴重。

---

## 四、這些數字**不**代表什麼

- **不代表**行星正在逼近臨界轉變。A 式只說「離那個被選定的 `x_crit` 多遠」，`x_crit` 是選的，不是導出的。
- **`‖L‖₃` 不能跟五維或八維的 `‖L‖` 比。** 三維的最大值是 `√3 ≈ 1.732`。
- 推導者已證明 critical slowing down **給不出**「`‖L‖` 超過某值 ⇒ 逼近臨界點」這種定理，只能給條件式假說。

---

## 五、重現方式

```bash
curl -O https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv   # → gistemp.csv
curl -O https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.txt        # → co2.txt
for m in 01 02 03 04 05 06 07 08 09 10 11 12; do
  curl -O https://noaadata.apps.nsidc.org/NOAA/G02135/north/monthly/data/N_${m}_extent_v4.0.csv
done   # → ice_MM.csv
python3 compute_L.py <資料目錄>
```

三個來源皆持續更新且會修訂歷史值，**每次計算必須記錄 retrieval date**（推導者 2026-09-21 指出的 data-vintage 問題）。本次擷取日期：**2026-09-21**。
