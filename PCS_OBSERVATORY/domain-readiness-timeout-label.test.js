// A Domain Readiness probe that timed out is labelled as a connection timeout,
// not "delayed", which read as data waiting for its time (2026-11-10).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");

test("a timed-out probe gets the connection-timeout label in the dataset list", () => {
  assert.match(app, /dataset\.validation_status === "timeout" \? pcsStatusLabel\("probe_timeout"\) : pcsStatusLabel\(dataset\.status\)/);
});

test("every language names the timeout", async () => {
  const expected = { en: "CONNECTION TIMEOUT", "zh-TW": "連線逾時", ja: "接続タイムアウト", ko: "연결 시간 초과" };
  for (const [lang, text] of Object.entries(expected)) {
    const dictionary = JSON.parse(await readFile(new URL(`./i18n/${lang}.json`, import.meta.url), "utf8"));
    assert.equal(dictionary.status_probe_timeout, text, lang);
  }
});
