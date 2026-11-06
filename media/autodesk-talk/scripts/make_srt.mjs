// Writes subtitles/cold-open-v1.2.{en,zh-Hant}.srt from the same timeline the video uses.
import {writeFileSync} from 'node:fs';
import {BEATS, FPS} from '../src/content.js';

const stamp = (frames) => {
  const ms = Math.round((frames / FPS) * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

for (const [lang, key] of [['en', 'en'], ['zh-Hant', 'zh']]) {
  let start = 0;
  const cues = BEATS.map((b, i) => {
    const cue = `${i + 1}\n${stamp(start + 8)} --> ${stamp(start + b.dur - 6)}\n${b[key]}\n`;
    start += b.dur;
    return cue;
  });
  writeFileSync(new URL(`../subtitles/cold-open-v1.2.${lang}.srt`, import.meta.url), cues.join('\n'));
}
