// Writes subtitles/pcs-autodesk-master-v0.2.{en,zh-Hant}.srt for the whole 45-minute working master, from the
// same timelines the cuts use. Cue timing mirrors <Subtitles>: each segment's lines share its length
// evenly; Cold Open uses its own beats, as make_srt.mjs does.
import {writeFileSync} from 'node:fs';
import {BEATS, COLD_OPEN_DURATION} from '../src/content.js';
import {SEGMENTS as S1} from '../src/s1content.js';
import {SEGMENTS as S2} from '../src/s2content.js';
import {SEGMENTS_V2 as S3} from '../src/s3content.js';
import {SEGMENTS as S4} from '../src/s4content.js';
import {SEGMENTS as S5TO7} from '../src/s5to7content.js';
import {ZH} from '../subtitles/zh-Hant.claude-draft.mjs';

const FPS = 30;
const stamp = (frames) => {
  const ms = Math.round((frames / FPS) * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const cues = [];
let at = 0;
for (const b of BEATS) { cues.push([at + 8, at + b.dur - 6, b.en, b.zh]); at += b.dur; }
if (at !== COLD_OPEN_DURATION) throw new Error(`cold open beats ${at} ≠ ${COLD_OPEN_DURATION}`);
for (const segs of [S1, S2, S3, S4, S5TO7]) for (const seg of segs) {
  const each = seg.dur / seg.lines.length;
  seg.lines.forEach((line, i) => cues.push([Math.round(at + i * each + 4), Math.round(at + (i + 1) * each - 2), line, ZH[line]]));
  at += seg.dur;
}
const missing = cues.filter((c) => !c[3]).map((c) => c[2]);
if (missing.length) throw new Error(`no zh-Hant for ${missing.length} line(s):\n${missing.join('\n')}`);
for (const [lang, k] of [['en', 2], ['zh-Hant', 3]])
  writeFileSync(new URL(`../subtitles/pcs-autodesk-master-v0.2.${lang}.srt`, import.meta.url),
    cues.map((c, i) => `${i + 1}\n${stamp(c[0])} --> ${stamp(c[1])}\n${c[k]}\n`).join('\n'));
console.log(cues.length, 'cues ·', (at / FPS / 60).toFixed(2), 'min');
