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
