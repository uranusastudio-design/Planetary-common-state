# 第 ④ 步 · 套用 0008 · 操作手冊

> 2026-11-03 備好。**這份文件不執行任何變更**,指令由 Alvin 自己跑。
> 前三步(Secret、Backend、Observatory 上線)都已完成並驗證。

## 路徑

Backend 的 clone 在 `~/Desktop/-PCS-Backend`,但它停在 `main`,
**只有 0001–0005**。0008 在 `claude/knowledge-acquisition-v2` 上。

那條分支原本被上一個 session 的暫存 worktree 佔著,而那個目錄早就不在了
(`prunable`)。已經 `git worktree prune` 清掉死掉的登記,並開了一個固定路徑的
工作目錄:

```
/Users/alvin/Desktop/-PCS-Backend-knowledge-v2        a337a57(detached)
```

`a337a57` 比交接文件記的凍結點 `8bfa952` 多一個 commit:
「re-vendor the comparator, and move the form-key pin it changed」——
那是把 Observatory 側修好的比較器同步進 Backend,**沒有動 migrations**。

工作目錄裡的 migrations 是齊的:

```
0001 … 0005   0006_fix_d1_quota_missing_indexes   0007_event_id_and_brief_indexes
0008_knowledge_acquisition_candidates   0008_rollback
```

---

## 執行前要知道的一件事:它不會只套 0008

正式庫的 `d1_migrations` 裡,repo 的 `0006`/`0007` **沒有記錄** ——
它們當初是用 `d1 execute --file` 套的,那個方式不寫 `d1_migrations`
(產物已確認:十個具名索引全在正式庫)。

所以 `migrations apply` 會把這兩個也當成「沒套過」,**連同 0008 一起跑**。

**這是安全的,而且已經逐行確認:**

```
0006  CREATE INDEX IF NOT EXISTS × 5   裸的 CREATE:無
0007  CREATE INDEX IF NOT EXISTS × 5   裸的 CREATE:無
```

十個全部帶 `IF NOT EXISTS`,索引已經存在,所以重跑是**空操作**,
不會報錯、不會重建、不會鎖表。

如果其中任何一個是裸的 `CREATE INDEX`,整個 apply 會失敗 —— 這就是
為什麼要先查再跑。

---

## 0008 做什麼

```
CREATE TABLE IF NOT EXISTS  × 8
CREATE INDEX IF NOT EXISTS  × 9
INSERT OR IGNORE            × 1
```

八張表,全部是新的 `knowledge_*`:

```
knowledge_schema_version      knowledge_candidates
knowledge_candidate_sources   knowledge_submission_rate
knowledge_submission_repeats  knowledge_submission_total
knowledge_submission_audit    knowledge_review_audit
```

那一筆 `INSERT OR IGNORE` 只是往 `knowledge_schema_version` 寫一行版本註記。

**它不碰任何現有物件。** 2026-10-29 查過正式庫:
`SELECT type, name FROM sqlite_master WHERE name LIKE 'knowledge%'`
沒有傳回任何資料 —— 一張同名的表都沒有。

---

## 指令(依序,從第 1 步開始)

### 1 · 先看它打算做什麼(唯讀,不改任何東西)

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 migrations list pcsbackend --remote
```

**預期輸出:列出 `0006`、`0007`、`0008` 三個待套用。**

如果列出的不只這三個,或出現你不認得的名字 —— **停下來,先跟我說**,
不要往下跑。

### 2 · 套用

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 migrations apply pcsbackend --remote
```

wrangler 會先印出清單並要你確認。**那個確認請你自己看過再按** ——
這一條是上次 `d1 export` 的教訓:它問「資料庫將會無法使用」的時候,
自動回答了 yes。

預期:新增 **21 個物件**(8 表 + 9 具名索引 + 4 個 SQLite 自動索引)。
這個數字是 2026-10-28 在一份從 repo 檔案重建的代表性複本上實測出來的。

### 3 · 驗證(唯讀)

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 execute pcsbackend --remote --command "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'knowledge%' ORDER BY name;"
```

預期:**8 行**,就是上面那八張表。

### 4 · 看畫面

打開 <https://pcs-observatory.pages.dev/PCS_OBSERVATORY/paper-analysis.html>

現在應該**不再**是「共享候選庫還沒有開放」。`SCHEMA_NOT_READY` 應該消失,
面板會顯示空的共享彙總(0 筆候選),而不是「沒有開放」。

**那一句話換掉,就是整條線通了。**

---

## 出事怎麼辦

### 如果第 2 步失敗

0008 的每一個動作都帶 `IF NOT EXISTS`,失敗不會留下半套的東西。
把完整錯誤訊息給我,**不要重跑第二次**。

### 如果 0008 成功、但第 4 步的畫面不對

**優先回滾應用程式版本,不要碰資料庫。** 這是 GPT 2026-10-29 的指示,
理由是資料庫裡可能已經有使用者送進來的候選,DROP 掉就沒了。

回滾方式:在 Cloudflare Pages 的 Deployments 把前一版 rollback。
新的 `knowledge_*` 表留在那裡不會影響舊版 —— 舊版根本不讀它們。

### `0008_rollback.sql` 是最後手段,不是首選

它只 DROP `knowledge_*` 與 `idx_knowledge_*`,逐行確認過**沒有碰到任何
其他東西**。2026-10-28 在複本上驗過回滾乾淨(knowledge 物件歸 0,
總數回到 96,無殘留)。

但它會刪掉表裡的全部內容。只有在確定沒有任何使用者資料、而且確定要
整個撤回的時候才用。

### 備份

```
~/Downloads/pcs-d1-backup-20261029.sql       263 MB · 104,837 行
```

已實際還原驗證過(`integrity_check` ok、`foreign_key_check` 無違反、
39 表 75 索引)。**它含有全部正式資料包括 `visitor_events`,
永遠不要放進任何 repo。**

---

## 做完之後

把第 1–3 步的輸出給我,我更新交接文件、把第 ④ 步標成完成,
並重新驗一次正式站的面板。
