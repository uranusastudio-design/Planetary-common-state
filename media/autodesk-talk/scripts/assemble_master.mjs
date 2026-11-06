// Joins the finished section cuts into the 45-minute working master and writes a production manifest.
// Every section must exist at its timeline length; the joined file must be 45:00 exactly.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';

const SECTIONS = [
  {id: 'cold-open', file: 'out/cold-open-v1.2-preview.mp4', talk: '00:00', seconds: 20, status: 'FROZEN (Alvin)'},
  {id: '§1 Origin', file: 'out/s1-rough-v0.1.mp4', talk: '00:20', seconds: 220, status: 'FROZEN (Alvin)'},
  {id: '§2 Making the Invisible Observable', file: 'out/s2-rough-v0.1.mp4', talk: '04:00', seconds: 300, status: 'FROZEN (Alvin)'},
  {id: '§3 Geometry, Scale and Scientific Cartography', file: 'out/s3-rough-v0.2.mp4', talk: '09:00', seconds: 480, status: 'v0.2 · first half = v0.1 unchanged · narration GPT'},
  {id: '§4 AI-Assisted Research Tools', file: 'out/s4-rough-v0.2.mp4', talk: '17:00', seconds: 600, status: 'v0.2 · narration GPT, including 26:00–27:00 Research Boundaries'},
  {id: '§5–§7 Unified State · Open Problems · Collaboration', file: 'out/s5to7-rough-v0.2.mp4', talk: '27:00', seconds: 1080, status: 'v0.2 · Claude draft revised per GPT review of 2026-11-02'},
];
const OUT = 'out/pcs-autodesk-master-v0.2.mp4';
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

for (const s of SECTIONS) {
  if (!existsSync(s.file)) throw new Error(`missing ${s.file}`);
  s.measured = dur(s.file);
  if (Math.abs(s.measured - s.seconds) > 0.05) throw new Error(`${s.file} is ${s.measured}s, timeline says ${s.seconds}s`);
}
writeFileSync('out/master-concat.txt', SECTIONS.map((s) => `file '${process.cwd()}/${s.file}'`).join('\n') + '\n');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'out/master-concat.txt',
  '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', '-an', OUT], {stdio: 'inherit'});
const total = dur(OUT);
if (Math.abs(total - 2700) > 0.1) throw new Error(`master is ${total}s, expected 2700s`);

const head = execFileSync('git', ['rev-parse', 'HEAD']).toString().trim();
const manifest = {
  title: 'Planetary Common State — From Scientific Observation to Mathematical Exploration',
  audience: 'Autodesk Research Connections (prerecorded talk, followed by live Q&A)',
  version: 'working master v0.2', status: 'WORKING MASTER · NOT FOR RELEASE · awaiting Alvin\'s review',
  builtAt: new Date().toISOString(), gitCommit: head,
  video: {file: OUT, sha256: sha(OUT), seconds: total, format: '1920×1080 · 30 fps · H.264 · no audio'},
  subtitles: ['subtitles/pcs-autodesk-master-v0.2.en.srt', 'subtitles/pcs-autodesk-master-v0.2.zh-Hant.srt'].map((f) => ({file: f, sha256: sha(f)})),
  narrationAudio: 'none yet — Alvin records the narration himself (decided 2026-11-02); subtitles carry it until then. Script: narration/recording-script-v0.2.md',
  sections: SECTIONS.map(({id, file, talk, seconds, status}) => ({id, talk, seconds, status, file, sha256: sha(file)})),
};
writeFileSync('out/pcs-autodesk-master-v0.2.manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('master', total, 's ·', manifest.video.sha256.slice(0, 16));
