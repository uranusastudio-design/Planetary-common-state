# Layer 檢查 · 三筆有結論的 · 2026-11-06

> 接 [`SOURCE_DATA_INVENTORY_2026-11-05.md`](SOURCE_DATA_INVENTORY_2026-11-05.md)
> 那份清單留了三個「要先查再決定」。**三個都查了,三個都推翻了我原本的假設。**
> 唯讀;沒有改任何程式、沒有部署。

---

## 一 · `marine-sea-level` 停在 5 月 —— 不是 PCS 的缺陷

我上一版寫「要查的是排程有沒有在跑」。**排程在跑。**

今天 05:40 的擷取剛跑完,三個海洋產品的 `retrieved_at` 都是今天:

| 產品 | `valid_time` | 落後 |
|---|---|---|
| marine-sst | 2026-11-15 | −9 天(預報) |
| marine-currents | 2026-11-14 | −9 天(預報) |
| **marine-sea-level** | **2026-05-15** | **175 天** |

### 原因寫在 dataset id 裡

```
SEALEVEL_GLO_PHY_L4_MY_008_047
cmems_obs-sl_glo_phy-ssh_my_allsat-l4-duacs-0.125deg_P1D
                        ^^
```

**`MY` = multi-year 再分析。** 而來源的 STAC 自己說:

```
time extent   1993-01-01 → 2026-05-15
updated       2026-10-02
```

**PCS 忠實地供了那個產品的最後一天。** 落後是產品的性質,不是管線的故障。

### 而近即時的對應產品存在,落後 0 天

```
SEALEVEL_GLO_PHY_L4_NRT_008_046
cmems_obs-sl_glo_phy-ssh_nrt_allsat-l4-duacs-0.125deg_P1D_202506

time extent   2024-07-01 → 2026-11-06      ← 今天
updated       2026-11-06T02:27:03Z
解析度         0.125°(與現用相同)
sla           單位 m(相同)
```

**而且多了幾個現在沒有的欄位:**

```
adt                絕對動力地形
ugos / vgos        絕對地轉流速(u/v)
ugosa / vgosa      地轉流速距平
err_sla / err_ugosa / err_vgosa    誤差估計
flag_ice           海冰遮罩
```

`err_*` 直接對應 Registry 的不確定度欄位 ——
**這是六輪驗收長出來的八個欄位裡,第一個有現成來源可填的。**

### 但這不是「換掉」,是兩個不同的角色

| | 時間範圍 | 用途 |
|---|---|---|
| **MY**(現用) | 1993 → 2026-05 · **33 年** | 長期趨勢、距平基準。**C3 的全球序列要的是這個** |
| **NRT** | 2024-07 → 今天 · 2.3 年 | 今天的狀態 |

**NRT 換不掉 MY** —— 它只有 2.3 年,做不了趨勢。
**MY 也當不了現況層** —— 它永遠落後半年。

**兩個都要,各司其職。** 而 `data_class` 要重新判:
現用那筆標 `REANALYSIS`(對),NRT 是觀測基礎的 L4 分析,
**不是 FORECAST 也不完全是 REANALYSIS** —— 這一格要 GPT 裁示,我不自己填。

**現在最該改的其實不是來源,是畫面:**
那一層在正式站上可勾選、未停用,使用者看到的是 175 天前的資料而不知道。
**`time_basis` 與落後天數該顯示出來。**

---

## 二 · `satellite-observations` 的 403 —— 是 PCS 自己在假冒瀏覽器

`layers.js:15` 的 adapter:

```js
user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36"
```

**PCS 對 CelesTrak 送的是一個假冒 Chrome 的 UA。**

我實測 CelesTrak 同一個端點:

```
curl 的預設 UA                               200   6,893,636 B(30 秒還沒下載完)
"PCS-Backend/1.0"                            403   141 B
"Mozilla/5.0 (compatible; PCS observatory)"  403   141 B
```

**而我沒有繼續試第四個 UA** —— 那已經是在試誰過得去,
而不是在診斷。**正確的方向不是找一個能穿過去的 UA,是照 CelesTrak 的
使用條款取得正式存取。** 假冒瀏覽器本身就是他們在擋的那件事。

### 而且 403 不是唯一的失敗,timeout 是另一件

```
回應大小      6.9 MB(curl 跑 30 秒還在下載)
adapter 設定  timeout_ms: 20000
```

**20 秒的預算接不住 6.9 MB。** 這解釋了 11-05 量到的 `provider_timeout`,
也解釋了為什麼兩次失敗理由不同(403 與 timeout)——
**是兩個獨立的問題,不是一個設定錯。**

修法有兩層,都不是換來源:

1. **UA 誠實化 + 依條款取得存取**(`gp.php` 有 `GROUP` 參數可縮小範圍)
2. **別一次抓 active 全組** —— 6.9 MB 對 Worker 太大

---

## 三 · `shipping` / AISstream —— 金鑰早就設了

清單裡我寫「可能只差一把金鑰」。**查了:金鑰在。**

```
wrangler secret list  →  AISSTREAM_API_KEY | secret_text
```

而 `/api/maritime` 回 `status: ERROR` / `auth_status: NOT_CONFIRMED`。
`aisstream.js:99` 決定那個字串:

```js
const authStatus = /key|auth/i.test(error?.message || "") ? "ERROR" : "NOT_CONFIRMED";
```

**`NOT_CONFIRMED` 的意思是錯誤訊息裡沒有 key 或 auth 字樣** ——
也就是**它在認證之前就失敗了**,不是金鑰被拒。

### 不是 Workers 不支援 WebSocket

我本來以為是這個。查了 Cloudflare 官方文件,**`new WebSocket(url)` 在 Worker 裡是支援的**
(文件明寫它會自動帶上 `Sec-WebSocket-Extensions`)。所以構造函式不是阻礙。

### 真正可疑的是它跑在哪裡

`index.js:642`,每小時那個 cron:

```js
ctx.waitUntil(Promise.all([
  refreshEra5, refreshSentinel, refreshMarine, refreshWorldPop,
  refreshWildfireLayer, refreshCwaObservations, refreshTdxMobility,
  refreshTicketmasterEvents, refreshGdeltProtestEvents, refreshAcledEvents,
  refreshResidualState, refreshAdsbSnapshot, captureAisSnapshot   ← 第 13 個
]));
```

**一個需要「開著連線收一段時間訊息」的擷取,
被放在 13 個 provider 的 `Promise.all` 裡,擠在同一次排程執行的預算內。**

**這跟歷史重建死在第三個 provider 是同一個形狀的問題。**

### 下一步是便宜的:看它實際報什麼錯

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler tail --format pretty
```

在整點(`0 * * * *`)前開著,就能抓到 `error.message` 的原文。
**在那之前所有關於原因的說法都是推測** —— 包括我上面那一段。

---

## 這三筆的共同點

**三筆我原本都歸錯了:**

| | 我原本以為 | 實際 |
|---|---|---|
| sea-level | 排程沒跑 | 排程在跑,**產品本身就落後半年** |
| satellite | 403 可能是 UA 問題,換個 UA 試試 | **是 PCS 在假冒瀏覽器**,而且 timeout 是另一個獨立問題 |
| shipping | 可能只差一把金鑰 | **金鑰早就在**,失敗發生在認證之前 |

**三筆都不是「沒資料所以要撤掉」。** 一筆是產品性質被誤讀,
兩筆是 PCS 自己這邊的工程問題。

**撤掉任何一個都會是錯的決定。**
