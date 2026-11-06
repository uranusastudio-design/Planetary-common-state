# 我從分支部署,把 main 上的修正退版了

> 2026-11-06 · 我造成的。已經修好,但要你按一下才生效。

## 事實

| 時間 (UTC) | 事件 |
|---|---|
| 04:37 | `b983fd4` `fix(astronomy): preserve missing lunar ephemeris fields` 進 main,自動部署 |
| 04:43 | `8523fa9` 把 Observation Body 凍結規則寫進 `AGENTS.md`,**基準指定為 `b983fd4`** |
| **05:20** | **我從 `fix/rollback-out-of-migrations` 部署** —— 分支裡沒有那兩個 commit |
| 05:30 | 你又部署一次(同一份) |
| 05:40 | 我發現:`ff-only` 失敗,才看到 main 有兩個我沒有的 commit |

**`npx wrangler deploy` 不是部署我改的那幾行,是把整個工作目錄送上線。**
從落後 main 的分支部署,等於把 main 上已生效的修正靜默退版。

## 影響:潛伏,不是正在出錯

那個修正改的是 Horizons CSV 的取值方式:

```js
// 我退回去的(舊)
const numbers = values.map(finite).filter((value) => value !== null);
// main 上的(新)
const numbers = values.slice(3, 6).map(finite);
```

舊寫法把 `n.a.` 濾掉,**後面的欄位會往前擠一格** ——
照度缺值時,距離會跑進角直徑的位置。

**部署後我實際讀了 `/api/astronomy/moon`:**

```
illumination_percent      9.57894
apparent_diameter_arcsec  1848.196
earth_distance_km         387,800.408
```

**三個都有值,所以錯位沒有發生。** 1848″ ≈ 30.8′ 與 387,800 km 自洽。
是潛伏缺陷被放回去,不是正在吐錯數字。

## 已修

```
954c770  Merge origin/main: the lunar column fix I overwrote by deploying this branch
```

```
slice(3, 6) 回到 astronomy.js:527       ✓
astronomy 測試                21 / 21 pass
全套                          273 · pass 270 · fail 1(日報基準)· skipped 2
```

**但正式站還是我 05:20 那一版。** 要部署才會回去。

## Observatory 那邊同樣缺

我的分支落後 main **4 個 commit**,其中三個是真的前端修正
(行星影像投遞、月面 WMS 來源、水星與金星),還有凍結規則本身。

**沒有檔案重疊** —— main 動 `app.js` / `index.html` / 貼圖,
我的分支只動文件加兩個 registry 對照檔。已經併進來並推上去(`256c7ff9`),
兩個新的回歸測試都過(1/1、4/4)。

## 這次的 B(海洋宣告)有沒有碰到凍結範圍

**沒有。** 凍結的是 Observation Body 的太陽、行星、月球、衛星四個視圖,
`AGENTS.md` 特別點名要檢查 `cloudflare/src/astronomy.js` 與它的呼叫者。

B 動的是 `cloudflare/src/providers/marine.js` 與 `marine_ingestion/`,
屬於 Earth 的海洋圖層,**不在凍結範圍**,而且凍結條文明寫
「Normal provider data refresh continues」。

## 規則(已寫進記憶)

```bash
git fetch origin && git log --oneline HEAD..origin/main
```

**有輸出就不要部署。** 先 merge、跑測試、再部署。

這是「工作目錄看到的 ≠ 版控裡的事實」同一個錯,
但代價從判斷錯誤升級成正式站退版。三個 clone 的佈局讓它更容易發生。
