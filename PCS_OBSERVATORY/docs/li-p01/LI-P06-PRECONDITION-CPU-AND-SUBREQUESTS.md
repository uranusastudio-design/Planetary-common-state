# LI-P06 前置量測 · Cron CPU 與 D1 子請求計數

> 2026-11-19(台北)。**隔離量測 + 官方文件確認。**
> 未改擷取程式、未部署、未寫入 D1、未切換取樣政策。
> 腳本:`cloudflare/scripts/measure-ingest-cpu.mjs`(可重跑)。

GPT 2026-11-19 的前置條件:
> 「在變更擷取政策之前,先完成 246 筆 bounded window 的 Cron CPU 實測與 D1 `batch()` 子請求計數確認。」

---

> **狀態標籤(GPT 2026-11-19 要求)**
> Cron CPU 模型 = `ISOLATED_ESTIMATE`;`batch()` 計數 = `DOCUMENTED_NOT_RUNTIME_VERIFIED`;
> 每筆 3 句與 741 / 1,509 = `MEASURED_ON_PRODUCTION_DATA`。
> 「不能把『使用 batch 就能解決全部限制』當成已驗證事實」—— `rows_read`、`rows_written`、
> 批次大小上限、交易失敗處理仍未獨立檢查。

## 結論先講

**兩項都過,但卡住的不是我原本擔心的那一項。**

| | 量到 / 查到 | 上限 | 結果 |
|---|---|---|---|
| 246 筆的 Cron CPU | **≈ 1.7 ms** | 10 ms(免費方案) | 餘裕 6 倍 |
| 246 筆的 D1 子請求 | **741** | 1,000(對 Cloudflare 服務) | 過,但**只剩 26%** |
| `batch()` 算幾個子請求 | **1 個,不論裡面幾句** | —— | 官方文件明定 |

**CPU 從來不是瓶頸。** 真正的天花板是每次執行 1,000 個內部子請求 ——
以現行「每筆發三句、逐句 await」的寫法,**一次最多只能處理約 332 筆**。
246 筆過得去,502 筆(完整活躍清單)會是 1,509 句,**直接撞牆**。

而 `batch()` 把這個天花板整個拿掉。**不需要升級付費方案。**

---

## 一、官方限制(查證來源)

Cloudflare Workers 免費方案(`wrangler.toml` 沒有 `[limits]` 區塊,套用預設):

| 項目 | 免費方案 |
|---|---|
| **Cron Trigger 每次 CPU 時間** | **10 ms** |
| 外部子請求(`fetch`) | 50 / 次 |
| **對 Cloudflare 服務的子請求(D1、KV、R2)** | **1,000 / 次** |
| Cron Trigger 牆鐘時間 | 15 分鐘 |

來源:`developers.cloudflare.com/workers/platform/limits/`。
**CPU 時間不含等待 I/O** —— 等 D1 回應不算 CPU。這一點決定了下面的量法。

### `batch()` 的計數,文件寫得很明確

> 「The Queries per Worker invocation limit is an exception: a `db.batch()` call counts as a **single query** against it, not one query per statement. For example, a batch containing 2,000 statements executes in a single Worker invocation, while issuing 2,000 individual queries in one invocation fails with `Too many API requests by single Worker invocation`.」
>
> —— `developers.cloudflare.com/d1/platform/limits/`

**這一項是文件確認,不是實驗。** 要實測得部署一個 Worker,而 GPT 本輪禁止部署。
文件同時說明 `batch()` **只減少往返次數,不減少讀寫列數** —— 配額上的 rows_read / rows_written 不變。

---

## 二、Cron CPU 實測

### 方法

錄下一個**真實的封閉窗口**:

```
GET /alerts?status=actual&start=2026-11-17T00:00:00Z&end=2026-11-17T06:00:00Z
HTTP 200   296 筆   1.47 MB   1.84 秒
```

把這份回應餵進**真正的** `runScheduledJobs('0 */6 * * *')`,
搭配一個「立刻回答」的假資料庫。這不是作弊:
**Cloudflare 的 CPU 計時本來就不含等待 D1**,所以假資料庫瞬間回應正是對的模型。

每個樣本先跑 3 次暖機(模擬重複使用的 isolate),再取 9 次的中位數。

### 結果

```
k= 10     32 KiB  cpu=0.53ms  d1_statements=33
k= 25     84 KiB  cpu=0.44ms  d1_statements=78
k= 50    193 KiB  cpu=0.68ms  d1_statements=153
k= 75    274 KiB  cpu=0.93ms  d1_statements=228
k=100    357 KiB  cpu=0.87ms  d1_statements=303

擬合:cpu_ms = 0.423 + 0.0052 × 筆數
      D1 語句 = 每筆 3 句,逐句送出
```

| 筆數 | CPU | 內部子請求 |
|---:|---:|---:|
| **246**(GPT 指定) | **1.69 ms** | **741** |
| 296(實測窗口) | 1.95 ms | 891 |
| 502(完整活躍清單) | 3.01 ms | **1,509 ← 超過** |

```
10 ms CPU 容得下:            約 1,858 筆
1,000 子請求逐句送容得下:      約   332 筆   ← 真正的天花板
```

### 這推翻了我先前的擔憂

LI-P05 交付 1 裡我寫過「1,506 次循序往返,即使每次 5 ms 也要 7.5 秒」。
那句話量的是**牆鐘時間**,而 Cron 的牆鐘上限是 **15 分鐘** —— 7.5 秒從來不是問題。
**真正會讓它失敗的是子請求計數,不是時間。** 這一點我先前沒講對。

---

## 三、順帶查到的:分頁游標不能當作結束訊號

```
第 1 頁: 296 筆,pagination.next 存在
第 2 頁:   0 筆,pagination.next 不存在
```

**即使已經給完,NWS 仍然回一個 `next` 游標。**
要知道取完了,必須再跟一次拿到 0 筆。
每個窗口因此固定多一次外部子請求(免費方案 50 個,無壓力),
但任何「看到 `next` 就繼續抓」的迴圈都會多跑一輪,而且不能用它判斷完整性。

---

## 四、尚未確認事項

- **絕對毫秒數不可直接外推到 production。** 這是開發機上 Node 的 V8,不是 Cloudflare 硬體上的 workerd。
  可以外推的是**形狀**(固定成本 + 每筆成本),不是數字本身。
- 假資料庫瞬間回應,真 D1 的 promise 解析本身也耗一點 CPU,這份量測沒有涵蓋。
- 文件說 isolate 對「偶爾超過」有彈性(built-in flexibility),10 ms 不是硬斷崖。餘裕 6 倍,這一點不影響結論。
- `batch()` 的計數是文件確認,**沒有在 production 上實測過**。
- 帳號方案依本專案既有認定為免費方案(`wrangler.toml` 無 `[limits]`)。若實為付費,上限遠高於此,結論只會更寬鬆。

## 五、科學及工程限制

- 本量測只回答「**跑不跑得動**」,不回答「**該不該跑**」。
  即使 246 筆跑得動,切換取樣政策仍會產生一條與現有 125 天**不可比**的序列。
- 一個封閉窗口的回應是可重現的,但**窗口之間的覆蓋仍由 cron 間隔決定**。
- 本輪不碰 `ACTIVE_SAMPLING_POLICY`、不碰 `L_I`、不碰 `F_theta`。

## 六、測試結果

`scripts/measure-ingest-cpu.mjs` 可重跑,輸出如上。全套 `npm test` 466 通過 / 0 失敗 / 2 跳過。

## 七、是否需要人工授權

**本量測不需要** —— 它沒有改任何東西。

接下來若要依此結論動手,需要授權的是:
1. 把 `insertOfficialEvent` 改成 `batch()`(改擷取程式)。
2. 切換 `ACTIVE_SAMPLING_POLICY`(GPT 目前明文禁止)。
3. 部署。

> 本輪為量測完成,**不是 production implementation completed**。
