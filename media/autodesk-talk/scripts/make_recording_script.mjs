// Writes narration/recording-script-v0.1.md: every narration line with its film timecode and the time
// it has on screen, grouped by segment, for Alvin to record against the working master.
import {mkdirSync, writeFileSync} from 'node:fs';
import {BEATS} from '../src/content.js';
import {SEGMENTS as S1} from '../src/s1content.js';
import {SEGMENTS as S2} from '../src/s2content.js';
import {SEGMENTS_V2 as S3} from '../src/s3content.js';
import {SEGMENTS as S4} from '../src/s4content.js';
import {SEGMENTS as S5TO7} from '../src/s5to7content.js';

const FPS = 30;
const tc = (f) => { const t = Math.round(f / FPS); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const words = (t) => t.split(/\s+/).length;
let at = 0;
const out = ['# PCS × Autodesk — narration recording script (working master v0.1)', '',
  'Each line is shown on screen for the time given; read it within that window. Pace is words per second',
  '(about 2.0–2.5 is comfortable). Lines marked ⚠ are Claude drafts not yet reviewed by GPT, or placeholders.', ''];
out.push('## Cold Open · 00:00 · FROZEN', '');
for (const b of BEATS) { out.push(`- \`${tc(at)}\` (${(b.dur / FPS).toFixed(1)} s) ${b.en}`); at += b.dur; }
for (const segs of [S1, S2, S3, S4, S5TO7]) for (const seg of segs) {
  const each = seg.dur / seg.lines.length;
  const w = seg.lines.reduce((n, l) => n + words(l), 0);
  const draft = /CLAUDE DRAFT/.test(seg.version ?? '') || seg.lines.some((l) => l.startsWith('['));
  out.push('', `## ${seg.section ?? '§1'} · ${seg.talk} · ${seg.title}${draft ? ' ⚠' : ''}`,
    `${(seg.dur / FPS).toFixed(0)} s · ${w} words · ${(w / (seg.dur / FPS)).toFixed(2)} words/s`, '');
  seg.lines.forEach((l, i) => out.push(`- \`${tc(at + i * each)}\` (${(each / FPS).toFixed(1)} s) ${l}`));
  at += seg.dur;
}
mkdirSync(new URL('../narration/', import.meta.url), {recursive: true});
writeFileSync(new URL('../narration/recording-script-v0.1.md', import.meta.url), out.join('\n') + '\n');
console.log('total', tc(at));
