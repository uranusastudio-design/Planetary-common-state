-- ─────────────────────────────────────────────────────────────────────────────
-- history_frames —— 從正式 D1 讀回來的「目前結構」
--
-- 這不是 0006_observation_timeline_frames.sql。
--
-- 那個檔案的內容沒有人找得到:它記在正式庫的 `d1_migrations` 第 6 筆
-- (2026-08-26 04:43:14 套用),但檔名在 PCS Backend 的整個版控歷史裡從來
-- 沒有出現過。下面這段是 2026-10-28 用唯讀查詢從 `sqlite_master` 讀回來的
-- **現況**,也就是資料庫自己對這張表的記錄。
--
-- 兩者的差別要一直保持清楚:
--
--   * 這份檔案說的是「現在長這樣」—— 由資料庫作證,可複查。
--   * 它**不能**說「當年執行的就是這一段」。中間可能有過 ALTER、可能原始
--     檔寫法不同、可能還做了別的這裡看不見的事。
--
-- 把一份重建出來的 SQL 放進 migrations/ 並編號,就是在版控裡寫下一句沒有
-- 根據的話。下一個人會相信它。所以這份檔案放在 docs/,不放進 migrations/,
-- 也不帶編號。
--
-- 來源:Cloudflare D1 Console · pcsbackend · 2026-10-28
-- 查詢:SELECT type, name, sql FROM sqlite_master WHERE tbl_name = 'history_frames';
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE history_frames (
  frame_id                TEXT    PRIMARY KEY,
  schema_version          TEXT    NOT NULL,
  observed_at             TEXT    NOT NULL,
  archived_at             TEXT    NOT NULL,
  date_utc                TEXT    NOT NULL,
  region_id               TEXT    NOT NULL DEFAULT 'global',
  source_status_json      TEXT    NOT NULL DEFAULT '{}',
  observations_json       TEXT    NOT NULL DEFAULT '[]',
  events_json             TEXT    NOT NULL DEFAULT '[]',
  layers_json             TEXT    NOT NULL DEFAULT '[]',
  provenance_json         TEXT    NOT NULL DEFAULT '[]',
  completeness_score      REAL,
  expected_source_count   INTEGER NOT NULL DEFAULT 0,
  available_source_count  INTEGER NOT NULL DEFAULT 0,
  archive_status          TEXT    NOT NULL DEFAULT 'AVAILABLE',
  created_at              TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(archived_at, region_id)
);

CREATE INDEX idx_history_frames_date_time
  ON history_frames(date_utc, region_id, archived_at);

CREATE INDEX idx_history_frames_archive_health
  ON history_frames(archive_status, archived_at DESC);

-- 另有兩個 SQLite 自動建立的索引,由 PRIMARY KEY 與 UNIQUE 約束產生,
-- 不需要也不應該手寫:
--   sqlite_autoindex_history_frames_1
--   sqlite_autoindex_history_frames_2
