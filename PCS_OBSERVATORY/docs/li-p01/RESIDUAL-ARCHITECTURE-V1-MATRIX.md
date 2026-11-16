# PCS 五殘差模組 · 架構 V1 驗收矩陣

> 2026-11-16 · 依 GPT 當日裁示的六條標準逐項核對。
> **這是核對表,不是通過宣告。** 每一格都附證據或缺口,
> 由 Alvin 與 GPT 決定哪些算通過。

## GPT 的完成定義

> 五個殘差模組都能**接收真實資料、計算其已定義的觀測量、保留歷史、
> 執行驗證,並誠實回報可計算性**,就可以宣告底層架構 V1 完成。
>
> **這不等於五個殘差已獲得科學驗證,更不等於 `F_θ` 可以解除 HOLD。**

---

## 條件 1 · 五個模組均有真實觀測來源(來源、單位、時間、範圍可追溯)

| | 來源 | 可追溯性 | 判定 |
|---|---|---|---|
| **L_T 熱** | NASA GISS GISTEMP v4 | 全球月均距平 · 基準 1951-1980 | **PASS** |
| **L_C 化** | CO₂(Mauna Loa 等) | 基準 1981-2010 | **PASS** |
| **L_S 構** | NSIDC G02135 海冰範圍 | 基準 1981-2010 第 10 月 n=30 | **PASS** |
| **L_F 流** | RAPID AMOC | 基準 2004-04 to 2014-03 n=120 | **PASS** |
| **L_I 資訊** | NOAA CAP(52,735 列)、GDELT、Ticketmaster、USGS、GDACS | 單位與時間窗已定義;**國家識別經 R1 正規化** | **PASS** |

---

## 條件 2 · 五個模組均能保留歷史(支援可重現的基準計算)

| | 歷史在哪 | 判定 |
|---|---|---|
| L_T / L_C / L_S / L_F | Step07 引擎成品 + `pcs_observations` | **PASS** |
| **L_I** | **沒有每日序列** | **FAIL** |

**這是 V1 唯一的硬缺口。** `li_observation_history` 的 schema 已寫成草案
(`cloudflare/migrations-draft/0010_li_observation_history.sql`),
**未套用,等 Alvin 授權。**

---

## 條件 3 · 五個模組均有明確公式(變數、方向、基準與版本)

| | 公式 | 方向 | 基準 | 版本 |
|---|---|---|---|---|
| L_T | `z = σ(x−μ)/s`,s = 1.4826×MAD | 已定 | 1951-1980 | `step07_statistical_model_v0.1` |
| L_C | 同上 | 已定 | 1981-2010 | 同上 |
| L_S | `z`,s = 樣本 SD(n−1) | 已定 | 1981-2010 第 10 月 | 同上 |
| L_F | 同上 | 已定 | 2004-04 to 2014-03 | 同上 |
| **L_I** | `z_I,C = σ_C(C_I−μ)/s` | **`σ_C = +1`,本輪宣告並測試** | **不存在** | `REQUIRED_FIELDS v1` + `ingest_schema_version` |

**L_I 的公式有了、方向有了、版本有了,缺的只有基準。** → **PARTIAL**

---

## 條件 4 · 不可計算時有明確原因(不以 0、猜測值或其他變數冒充)

| | 證據 |
|---|---|
| L_T–L_F | `unavailable_reason`、`readiness_state: DATA_PARTIAL`、`validation_status: UNVALIDATED` |
| **L_I** | `A_I` 回 `UNAVAILABLE` **不回 0**;`anomaly` 回 `NOT_SUPPORTED` **不回 false**;空結果分四種狀態;未映射國家具名計數 |

**PASS**,而且 L_I 這一項有 **40 條回歸測試**在盯。

---

## 條件 5 · 各模組具備自動驗收(資料品質、更新及回歸測試)

```
cloudflare 全套        397 測試 · fail 0
其中 L_I 相關           40 測試
  information-residual         13
  information-observation-system 7
  country-registry              9
  event-taxonomy               10
  acled-connection(R3 新增)     4
```

| | 判定 |
|---|---|
| L_T–L_F | **PARTIAL** —— `validation_method` 寫著 Step07 第 7 節的四道閘(可重現性、敏感度、非冗餘、樣本外)**尚未執行** |
| L_I | **PASS**(觀測層);科學驗證另計 |

---

## 條件 6 · `F_θ` 維持 HOLD(不因五個模組完成而自動解鎖)

```
scalar_l.status      HOLD
hold_reason          Scalar compression operator F_theta is not calibrated;
                     no learned or optimized weighting is approved before the
                     equal-weight baseline is computed and tested.
```

**PASS** —— 而且 `informationResidualVector()` 的 `scalar` 硬寫成 `null`,有測試盯著。

---

## 總表

| 條件 | L_T | L_C | L_S | L_F | L_I |
|---|:--:|:--:|:--:|:--:|:--:|
| 1 真實來源 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 2 保留歷史 | ✅ | ✅ | ✅ | ✅ | ❌ |
| 3 明確公式 | ✅ | ✅ | ✅ | ✅ | ◐ 缺基準 |
| 4 誠實回報 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 5 自動驗收 | ◐ | ◐ | ◐ | ◐ | ✅ |
| 6 `F_θ` HOLD | ✅ | ✅ | ✅ | ✅ | ✅ |

### 距離 V1 還差幾件

1. **`li_observation_history` 的 migration**(條件 2 的唯一 FAIL)—— 等 Alvin 授權
2. **累積 30 個有效日** —— 且只能算 `EXPERIMENTAL_BASELINE`
3. **Step07 第 7 節四道驗證閘** —— 另外四個殘差的 `validation_method` 都寫著「尚未執行」

**第 3 項不是 L_I 的問題,是四個物理殘差共同的。**
它們現在有數字、有基準、有公式,但**四道閘一道都沒跑過**,
所以 `validation_status` 全部是 `UNVALIDATED`。

---

## 一句話

**五個槽位全部有真實來源與誠實的狀態回報,這一點已經成立。**
但 V1 的六條裡,**L_I 缺歷史,另外四個缺驗證** ——
而 GPT 說得很清楚:**那是兩件不同的事,都不等於科學驗證完成。**
