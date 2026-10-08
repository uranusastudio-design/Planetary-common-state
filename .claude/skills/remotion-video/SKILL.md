---
name: remotion-video
description: 用程式（Remotion + React）製作有原創配樂的動態影片，例如 PCS 介紹片、《出林記》章節短片、YouTube 長片與 Shorts。使用時機：使用者要「做影片」、「動畫」、「片頭」、「Shorts／Reels」、「影片配樂」，或要修改 media/pcs-intro-video 裡的影片。
---

# Remotion 程式化影片

範本專案：`media/pcs-intro-video/`（請先讀它的 README.md）。
- `src/PcsIntro.jsx`：28 秒英文版短片（6 幕）
- `src/PcsFeature.jsx` + `src/content.js` + `src/FeatureScenes.jsx`：4 分鐘繁體中文長片（17 幕、5 章）
- `scripts/make_music*.py`：只用 numpy 合成的原創配樂

新影片優先複製 `PcsFeature` 的架構：**內容與時間軸寫在 content.js，畫面元件寫在 Scenes 檔，主檔只負責串接**。

## 工作流程（照順序，省額度）

1. **先定腳本與時間軸**：在 content.js 列出每一幕的 `id / dur / pal / globe`。
   120 BPM 下 1 拍 = 15 格、1 小節 = 60 格（30 fps），**每幕長度必須是 60 的倍數**，轉場才會落在拍點上。
2. **再寫配樂**：照 `make_music_feature.py` 的 `SECTIONS / HITS / RISERS` 寫段落表，時間（秒）要和第 1 步的章節起點一致。重拍（HITS）對準需要強調的畫面，例如標語逐句出現。
3. **寫畫面**：共用 `Header / Card / Wrap / Kicker`，每幕都用 `Wrap` 淡入淡出。
4. **檢查靜態截圖，再渲染全片**（最重要的省時步驟）：
   ```bash
   npx remotion bundle src/index.jsx --out-dir <scratch>/bundle
   npx remotion still <scratch>/bundle <CompId> out.jpg --frame=<每幕結束前 40 格> --scale=0.4 --image-format=jpeg --browser-executable=<見下>
   ffmpeg -pattern_type glob -i '*.jpg' -vf tile=3x3 sheet%d.jpg   # 拼成總覽圖再用 Read 檢視
   ```
   要檢查：文字有沒有溢出、換行、被裁切；全形標點（。，）在大字級時是否突兀；地球或背景是否壓到文字。
5. **全片渲染放背景執行**（4 分鐘片約 10 分鐘），完成後執行 `finalize` 轉成 yuv420p + faststart（Remotion 的輸出是 yuvj420p，部分手機播不了）。
6. 原始碼 commit；`out/`、`public/*.wav`、`node_modules/` 都在 .gitignore，可以重新產生。
7. **寫工作紀錄（每出一支影片都要寫，使用者指定）**：
   - 本機工作階段：寫到 `/Users/alvin/社群/工作紀錄/`
   - 雲端工作階段（讀不到 Mac）：寫到 repo 的 `社群/工作紀錄/` 並 commit，使用者會用 git pull 同步
   - 檔名：`YYYY-MM-DD_影片名稱_長度.md`。格式照 `社群/工作紀錄/` 裡現有的檔案：規格、原始碼位置、重新產生指令、內容大綱（含時間點）、素材與授權、YouTube 標題／章節／說明欄建議、可剪成的 Shorts、營利策略備註、下一步。

## 環境

- 雲端工作階段：`--browser-executable=/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`
  （package.json 已經寫好）。本機請拿掉這個參數，讓 Remotion 自己下載。
- YouTube、Google Blog 在雲端環境通常被網路政策擋住，無法讀取。

## 繁體中文字型

- `@fontsource/noto-sans-tc`、`@fontsource/noto-serif-tc`：在主檔 `import '@fontsource/noto-sans-tc/900.css'`。
- 字型依 unicode-range 拆成許多子集，**一定要先預載**，否則前幾格會用到替代字型：
  在主檔最上層用 `delayRender`，對所有畫面文字（`JSON.stringify(content)`）呼叫 `document.fonts.load(font, text)`，完成後再 `continueRender`。新增畫面文字時，要確認文字有包含在預載字串裡。
- 搭配方式：`SANS = 'Inter, "Noto Sans TC"'`（英數用 Inter），大標題用 Noto Serif TC 900。

## 視覺手法（PcsFeature 已實作）

- 每章一組色盤 `{a, b, c, hue}`；背景用三團 radial-gradient 極光（不要用 blur filter，渲染很慢）。
- **真實地球**：`src/RealEarth.jsx` 用 canvas 逐像素把 NASA Blue Marble（白天）、Black Marble（夜燈）和雲層材質（`public/earth-*.jpg`，2048×1024 等距圓柱投影）投影成球體，包含晨昏線、雲層漂移和邊緣大氣光；每個像素的幾何只算一次並快取，每格只做材質查表，所以很快。大氣光暈用該章主色（`atmo` prop）。不要對真實地球用 hue-rotate，海陸顏色會失真。位置和大小在幕與幕之間 ease 過渡。
- 舊的向量經緯網格地球在 `src/Earth.jsx`（`PcsIntro` 使用），適合比較抽象的科技風。
- 文字入場用 `spring`（damping 200 = 不彈跳）加 translateY；強調句用 scale 1.4→1 搭配全畫面閃光，並對準配樂重拍。
- 數值長條差距太大時改用平方根比例，並在旁邊標上實際數值。

## 規格

| 用途 | 尺寸 | 長度 |
|---|---|---|
| YouTube 長片 | 1920×1080、16:9 | 8～12 分鐘，切成章節，每章 30～60 秒為一個單元 |
| Shorts／Reels | 1080×1920、9:16 | 30～60 秒，從長片章節改成直式版面 |
| 片頭／預告 | 16:9 | 15～30 秒 |

做 Shorts 時，新增一個 1080×1920 的 Composition，重用 content.js，只換版面（Header 往上、卡片改成直向排列、字級加大）。

## YouTube 營利策略（使用者指定，所有影片規劃都要依此）

- 現行門檻：1,000 訂閱 + 12 個月內 4,000 小時，或 90 天內 1,000 萬次 Shorts 觀看。
- 依使用者提供的公告，**2027/2/1 起改為 8,000 小時，或 90 天內 2,000 萬次 Shorts 觀看**（請以 YouTube 官方說明為準）。
- Shorts 的觀看時間不算進長片的觀看時數，所以採**長短搭配**：**PCS 頻道每週 1 支長片 + 2 支 Shorts**（使用者定案），主題跟著 PCS 的實際開發進度走（PCS 還在建構中，影片要反映當週真實完成的東西）。
- 分工：PCS 影片在本 repo 的工作階段製作；《出林記》與《消失的十億年地層資料》交給使用者另外開的本機工作階段處理。
- 8,000 小時 ≈ 平均每位觀眾看 4 分鐘時需要 12 萬次觀看，所以**提高平均觀看時長**比衝觀看次數更重要：每章開頭要有懸念，章節要明確。
- **避開「重複／大量製作內容」政策**：每支片的內容必須實質不同，不可以只換字套模板。長片要保留使用者本人旁白或觀點的位置。配樂一律原創合成，避免 Content ID 認領。
- 旁白：先寫旁白稿，再依旁白長度調整每幕的 dur；同時輸出 .srt 字幕。

## 內容原則

- PCS：只用 README／ROADMAP 等文件中的真實資訊；示意用的動畫（例如儀表動畫）不可以假裝成真實數據。
- 《出林記》：科學敘述與作者的原創假設要分開，假設一定要標明「假設，不是定論」；可以用書中的文言句作為每段的收尾。
- 畫面文字以繁體中文為主，英文縮成輔助小字。
