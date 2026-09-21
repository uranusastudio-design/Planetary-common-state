# PCS L Boundary-Conditioned Mathematical Tool

```text
STATUS            MATHEMATICAL SPECIFICATION — COMPLETE
DATE              2026-09-21
NAMING            AUTHOR DECISION — 沿用推導者所擬名稱
DERIVATION        GPT-5（規格）／Claude Opus 5（審計與實測）／林俊宏（裁決）
```

---

## 完成的是什麼

一份封閉的數學規格：**boundary-conditioned residual coordinate**。

```
L_i^raw ( t | x_i^ref , B_i )  =  ( x_i(t) − x_i^ref ) / ( x_i^crit − x_i^ref )
```

適用條件：one-sided fixed threshold。

它是 **derived boundary-conditioned coordinate**——不是直接 measurement、不是 stability theorem、不是 prediction。

### 三層分離

```
x(t)              →   L^raw(t | R,B)          →   trajectory
OBSERVATION           DERIVED COORDINATE          DESCRIPTIVE
```

其外為 `∂Ω, H, G, μ` = **PHYSICS-DEPENDENT / CONDITIONAL**，再其外才是 `PREDICTION`。

```
Measurement  ≠  L  ≠  Stability Model  ≠  Prediction
```

### 已閉合的條款

| 項目 | 狀態 |
|---|---|
| Observation `x(t)` | CLOSED |
| `L^raw` 定義 | CLOSED |
| Reference provenance | CLOSED RULE |
| Boundary provenance | CLOSED RULE |
| Parametric boundary family | CLOSED |
| RAW clipping | **CLOSED — NO CLIP** |
| Direction / trajectory / recovery | CLOSED |
| Crossing semantics | CLOSED |
| Missing physics → `NA` | CLOSED |

---

## 它是靠減法完成的

推導者的原話：

> 這一次完成，是在把不能證明的 `x_crit`、`H`、`G`、`μ` **移出核心或條件化之後**完成的；不是用更多符號把缺口蓋起來。

`RAW` 不 clipping 這一條由實測支撐：534 個月的量測顯示 clip 在訊號最強處銷毀訊號（`L_T@1.5` 的 RAW 最大值已達 `0.987`，一旦跨過門檻即永遠恆為 1）。見 [`README.md`](README.md) 四之五。

---

## 完成的範圍不包括

**以下為獨立項目，非本結果的但書：**

```
Earth empirical validation          OPEN
Historical frozen reproduction      BLOCKED AT INPUT PROVENANCE
H, G                                OUTSIDE CORE / OPEN PHYSICS
μ                                   CONDITIONAL
Prediction                          SEPARATE LAYER
```

本規格**未證明** `1.5°C`、`450 ppm`、`1.0×10⁶ km²` 是 PCS 的物理邊界。`x_crit` 仍為選定值而非導出值；查證結論見 [`README.md`](README.md) 四之二。

五個分量中，`X_T`、`X_C` 有 observable；`X_S` 為對手提案未經作者確認；`X_I`、`X_F` 為 `NA`。

**一個位於 COMPLETE 範圍內的未閉合項**：規格允許分量為 `NA`，但未定義此時 `‖L‖` 的計算與跨時間可比性。見 [`README.md`](README.md) 六。

---

## 實作狀態

```
compute_L.py                  參考實作
compute_L_parametric.py       x_crit 明寫為參數的版本
L_series_1982_2026.csv        534 個月，三分量
L_parametric_1982_2026.csv    534 個月 × 10 組 x_crit
```

資料來源：GISTEMP v4、NOAA GML Mauna Loa、NSIDC G02135。擷取日 2026-09-21。

**534-month bundle 證明 implementation / trajectory pipeline 可運作。它不解除任何上列 OPEN 或 BLOCKED 項目。**

---

## 命名規則

名稱中的 **Boundary-Conditioned** 即為範圍聲明：本工具依賴一個**被選定的**邊界。

依作者 2026-09-21 裁決（V4.0 不寫宣稱），本名稱與狀態行 `MATHEMATICAL SPECIFICATION — COMPLETE` 不得簡化為「L 工具完成」或「數學工具成功」等去範圍的說法。

**完成的是規格。工具的經驗驗證是另一個項目，狀態 `OPEN`。**
