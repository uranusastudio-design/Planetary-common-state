// Writes subtitles/pcs-autodesk-master-v0.2.zh-Hant-reading.html: every subtitle line of the 45-minute
// working master, Traditional Chinese first and the English beneath, grouped by section and segment, for
// reading the whole film's meaning on paper. The PDF is printed from it with headless Chrome.
import {writeFileSync} from 'node:fs';
import {BEATS} from '../src/content.js';
import {SEGMENTS as S1} from '../src/s1content.js';
import {SEGMENTS as S2} from '../src/s2content.js';
import {SEGMENTS_V2 as S3} from '../src/s3content.js';
import {SEGMENTS as S4} from '../src/s4content.js';
import {SEGMENTS as S5TO7} from '../src/s5to7content.js';
import {ZH} from '../subtitles/zh-Hant.claude-draft.mjs';

const FPS = 30;
const mmss = (frames) => {
  const s = Math.floor(frames / FPS);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Who wrote the English narration, from LIMITATIONS-master-v0.2.md §1.
const SECTIONS = [
  ['Cold Open', '00:00–00:20', '旁白 GPT · 中文 GPT · 已凍結', null],
  ['§1 起源', '00:20–04:00', '旁白 GPT · 已凍結 · 中文為 Claude 草稿，經 GPT 校訂', S1],
  ['§2 讓看不見的變得可觀測', '04:00–09:00', '旁白 GPT（Alvin 選的 B 版）· 已凍結 · 中文為 Claude 草稿，經 GPT 校訂', S2],
  ['§3 幾何、尺度與科學製圖', '09:00–17:00', '旁白 GPT（一句事實更正）· 中文為 Claude 草稿，經 GPT 校訂', S3],
  ['§4 AI 輔助研究工具', '17:00–27:00', '旁白 GPT（含 26:00–27:00 研究邊界）· 中文為 Claude 草稿，經 GPT 校訂', S4],
  ['§5 統一狀態', '27:00–37:00', '旁白與中文為 Claude 草稿，已依 GPT 11/02 審查修訂', S5TO7.filter((s) => s.section === '§5')],
  ['§6 Hilbert 與千禧年問題', '37:00–42:00', '旁白與中文為 Claude 草稿，已依 GPT 11/02 審查修訂', S5TO7.filter((s) => s.section === '§6')],
  ['§7 合作與邀請', '42:00–45:00', '旁白與中文為 Claude 草稿，已依 GPT 11/02 審查修訂', S5TO7.filter((s) => s.section === '§7')],
];

let at = 0;
let count = 0;
const body = [];
for (const [name, range, who, segs] of SECTIONS) {
  body.push(`<section><h2>${esc(name)} <span class="range">${range}</span></h2><p class="who">${esc(who)}</p>`);
  if (!segs) {
    for (const b of BEATS) {
      body.push(`<div class="cue"><span class="t">${mmss(at)}</span><div><p class="zh">${esc(b.zh)}</p><p class="en">${esc(b.en)}</p></div></div>`);
      at += b.dur;
      count++;
    }
  } else {
    for (const seg of segs) {
      body.push(`<h3><span class="t">${seg.talk}</span>${esc(seg.title)}</h3>`);
      const each = seg.dur / seg.lines.length;
      seg.lines.forEach((line, i) => {
        if (!ZH[line]) throw new Error(`no zh-Hant for: ${line}`);
        body.push(`<div class="cue"><span class="t">${mmss(at + i * each)}</span><div><p class="zh">${esc(ZH[line])}</p><p class="en">${esc(line)}</p></div></div>`);
        count++;
      });
      at += seg.dur;
    }
  }
  body.push('</section>');
}
if (at !== 45 * 60 * FPS) throw new Error(`timeline ${at} frames ≠ 45:00`);

const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>PCS × Autodesk 字幕全文</title>
<style>
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
body { font-family: "PingFang TC", "Noto Sans CJK TC", sans-serif; color: #111; font-size: 10.5pt; line-height: 1.55; }
h1 { font-size: 18pt; margin: 0 0 4pt; }
.lede { color: #444; font-size: 9.5pt; margin: 0 0 14pt; }
section { break-before: page; }
section:first-of-type { break-before: auto; }
h2 { font-size: 14pt; border-bottom: 1.5pt solid #111; padding-bottom: 3pt; margin: 0 0 3pt; }
.range { font-weight: normal; color: #666; font-size: 10pt; margin-left: 6pt; }
.who { color: #8a5a00; font-size: 9pt; margin: 0 0 8pt; }
h3 { font-size: 11pt; margin: 12pt 0 4pt; break-after: avoid; }
h3 .t { color: #888; font-weight: normal; margin-right: 8pt; }
.cue { display: grid; grid-template-columns: 34pt 1fr; gap: 6pt; margin: 0 0 6pt; break-inside: avoid; }
.cue .t { color: #999; font-size: 8.5pt; padding-top: 2pt; font-variant-numeric: tabular-nums; }
.zh { margin: 0; }
.en { margin: 1pt 0 0; color: #666; font-size: 8.5pt; line-height: 1.4; }
</style></head><body>
<h1>PCS × Autodesk 字幕全文</h1>
<p class="lede">工作母片 v0.2 · 45:00 · ${count} 句 · 每句上面是中文字幕，下面是英文旁白原文，左邊是片中時間。<br>
WORKING MASTER · NOT FOR RELEASE · v0.2 已套用 GPT 11/02 審查 · 印於 2026-11-02</p>
${body.join('\n')}
</body></html>`;
writeFileSync(new URL('../subtitles/pcs-autodesk-master-v0.2.zh-Hant-reading.html', import.meta.url), html);
console.log(count, 'lines');
