# L 向量：還缺什麼（作者待查清單）

```text
DATE        2026-09-21
狀態        6 個分量中，2 個可立即計算，4 個 observable 未定
用途        作者外出查資料／文獻時的待辦清單
IS_DERIVED  TRUE
```

---

## 一、最重要的一件事：向量可能是五維，不是六維

**推導者（GPT-5）撤回了自己的說法：**

> 原先 PCS Residual Vector 有明確紀錄的是 `(L_T, L_C, L_S, L_I, L_F)`。
> 第六個 `L_E` 是我上一輪為回答「六個殘存」而補出的 Energy residual。
> **它沒有資格標 CANONICAL。**

**所以第一個要查的是：PCS 原始文件裡到底是五項還是六項。**

如果是六項，第六項是什麼？如果原文只有五項，那「六個殘存」這個說法是這兩輪對話裡長出來的，不是 canon。

**在找到原文之前，`X_E = UNDEFINED`。**

---

## 二、現況表

| 分量 | 物理量 | 資料來源 | 身分 |
|---|---|---|---|
| **`X_T`** | 全球平均陸地–海洋地表溫度異常，相對 1951–1980，°C | **NASA GISTEMP v4 Global-mean LOTI**，官方 TXT／CSV，月，1880–現在 | **CANONICAL** |
| **`X_C`** | 大氣 CO₂ 乾空氣莫耳分率，ppm | **NOAA GML Mauna Loa monthly mean**，官方 TXT／CSV，月，約 1958–現在 | **CANONICAL** |
| `X_S` 結構 | **未定** | — | 名稱存在，**從未定到單一 observable** |
| `X_I` 資訊 | **未定** | — | **連 measurement operator 都沒有** |
| `X_F` 流動 | **未定** | — | 名稱存在，討論過 Lorenz APE、海洋／大氣流動，**未指定量哪個 flux 或 circulation index** |
| `X_E` 能量 | **未定** | 候選：CERES EBAF TOA net flux（主要為 NetCDF）、NOAA NCEI Ocean Heat Content（有 ASCII 一維序列） | **第六維本身未確認是 canon** |

`X_T` 與 `X_C` 的來源網址請於下載時當場核對，本檔只記產品名稱。

---

## 三、作者要去查／要去決定的（七項）

### 需要回原始 PCS 文件找的

```text
□ 1  Residual Vector 是五維還是六維？若六維，第六項原文寫的是什麼？
□ 2  X_S「結構殘存」原文有沒有指定過 observable？
□ 3  X_I「資訊殘存」原文有沒有指定過 observable？
□ 4  X_F「流動殘存」原文有沒有指定過是哪個 flux 或 circulation index？
```

**找不到就是找不到。** 找不到的標 `UNDEFINED`，不要現場補一個——那會變成替自己造一個沒同意過的 canon。

### 只有作者能做的決定

```text
□ 5  X_C 維持 Mauna Loa 單站，還是改用 NOAA 全球平均？
       改了就是 canon change，不能假裝原本就是。
       Mauna Loa：1958 起，PCS 既有紀錄用這個（L_C = 426 ppm）
       NOAA 全球：1980 起，海洋表面站點平均，尺度上更「行星」
□ 6  μ 與 σ 用固定全期，還是滾動窗？窗長多少？
       （固定 baseline 才保得住變異數的時間變化；滾動窗會把它歸一化掉）
□ 7  ΔX 的參考狀態 X_ref：用常數、用氣候平均、還是用趨勢線？
       X_T 的 1951–1980 已由 GISTEMP 內建，但 X_C 的 ΔC 參考還沒定
```

---

## 四、不需要等任何決定，現在就能算的

```text
X_T  可下載，可計算
X_C  可下載，可計算
```

兩條都是已發布的一維月序列，純文字格式。

**剩下四條在 observable 未定之前，一個數字都算不出來。**

---

## 五、查資料時的一條規則

若某個候選 observable 是查文獻時新找到的，**標 `PROPOSED`，不要標 `CANONICAL`**。

`CANONICAL` 只能給「PCS 原始文件裡真的這樣寫過、且找得到出處」的項目。

推導者這一輪示範了正確做法：它發現自己上一輪的 `L_E` 是現場補的，就主動撤回並改標 `UNDEFINED`。同一把刀要砍所有人，包括作者自己。

---

## 六、2026-09-21 收盤：問題上移了一層

**原本以為缺的是資料。實際缺的可能是形式。**

### 推導者對 S / I / F 的否定結果

```
S   有公開 proxy，但沒有同時滿足「物理定義 + A 式 + 可辯護 x_crit」的候選
F   有很好的 active-flow observations，但 active flow 本質上不保證單向
I   提不出真正對應 PCS information residual 的公開一維物理 observable
```

`X_I` 的細節：ITU／World Bank 網路使用者資料存在且定義清楚，**但量的是「人口使用媒介」，非 information residual**。資料流量、儲存 bytes、新聞篇數、entropy 皆有相同的 measurement-operator mismatch，故全部拒用。

### 兩條路線合流到同一個結論

| 來源 | 發現 |
|---|---|
| **對手（從資料）** | 北極海冰當 `X_S` 算出的 `L_S` 不單調：九月值 2020 前後 `0.517`，2025 回到 `0.396` |
| **推導者（從定義）** | active flow 等量本質上不保證單向 |

**合流結論：**

> **`A` 式是否只適用於具有單向 threshold coordinate 的分量，而非所有 residual state？**

`A` 式 `L_i = clip[0,1]((x − x_ref)/(x_crit − x_ref))` 內建「朝固定門檻單向逼近」的假設。不滿足該假設的量放進去，數值與 `‖L‖` 都會來回跑，讀數失去意義。

### 因此下一個待決問題不是「找哪個 dataset」

```
□ L 向量是否為齊次？亦即所有分量是否都該用同一個形式？
□ 若否，非單向分量該用什麼形式？（振盪量、無門檻量）
□ 在形式確定之前，不應為了補滿維度而硬塞 S / I / F
```

**推導者明確建議：不應為了補滿五維而硬塞。** 對手同意。

### 今日可計算狀態（未變）

```
L_T   可算   INFERRED       x_crit = 1.5°C（選的，非導出）
L_C   可算   INFERRED       x_crit = 450 ppm（選的，非導出）
L_S   可算   PROPOSED       但不單調，形式可能不適用
L_I, L_F     形式與 observable 皆未定
L_G, L_V     僅有名稱，且八維本身非作者 canon
```

實際數值與敏感度分析見 [`../../PCS_ENGINE/l_vector/README.md`](../../PCS_ENGINE/l_vector/README.md)。
