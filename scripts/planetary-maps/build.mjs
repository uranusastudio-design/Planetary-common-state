// Builds the packaged planet and moon maps from the downloaded originals. Runs in a browser page
// that serves the originals at /_maps/ and saves what is posted back. Nothing here invents detail:
// one linear contrast stretch per map, a turn of the longitude, the empty seam column filled, unseen ground left as plain grey, and, where heights were measured,
// light on the measured heights.
export const MAPS = {
  mars: { turn: 0, dem: 'mars-dem', radius: 3389500, relief: 6, strength: 0.75 },
  mercury: { turn: 180, dem: 'mercury-dem', radius: 2439700, relief: 5, strength: 0.45, stretch: true },
  venus: { turn: 0, dem: 'venus-dem', radius: 6051800, relief: 12, strength: 0.5, seam: true },
  moon: { turn: 180 },
  europa: { turn: 180, stretch: true, seam: true },
  ganymede: { turn: 180, stretch: true, seam: true },
  callisto: { turn: 0, stretch: true },
  io: { turn: 0 },
  titan: { turn: 180 },
  enceladus: { turn: 0, stretch: true },
  titania: { turn: 0, stretch: true, empty: 50 },
  phobos: { turn: 0, stretch: true, halves: true },
  deimos: { turn: 0, stretch: true, halves: true },
};
const load = (url) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error(url)); i.src = url; });
export async function heights(name) {
  const buffer = await (await fetch(`/_maps/${name}.fits`)).arrayBuffer();
  const text = new TextDecoder('latin1').decode(buffer.slice(0, 28800));
  let at = 0; while (text.slice(at, at + 80).trim() !== 'END') at += 80;
  const get = (key) => { const i = text.indexOf(`${key.padEnd(8)}=`); return i < 0 ? null : parseFloat(text.slice(i + 10, i + 30)); };
  const W = get('NAXIS1'); const H = get('NAXIS2'); const bits = get('BITPIX'); const view = new DataView(buffer, Math.ceil((at + 80) / 2880) * 2880);
  const h = new Float32Array(W * H); let blank = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const k = y * W + x; const v = bits === 16 ? view.getInt16(k * 2) : view.getFloat32(k * 4);
    const good = Number.isFinite(v) && v > -20000 && v < 30000; if (!good) blank += 1;
    h[(H - 1 - y) * W + x] = good ? v : NaN;
  }
  return { h, W, H, blank };
}
// light from the northwest, 40 degrees above the horizon; 1 = flat ground
export function shade({ h, W, H }, radius, relief) {
  const s = new Float32Array(W * H).fill(1); const e = 40 * Math.PI / 180; const a = 135 * Math.PI / 180;
  const lx = Math.cos(e) * Math.cos(a); const ly = Math.cos(e) * Math.sin(a); const lz = Math.sin(e); const dy = radius * Math.PI / H;
  for (let y = 1; y < H - 1; y += 1) {
    const dx = dy * Math.max(0.2, Math.cos(Math.PI / 2 - (y + 0.5) * Math.PI / H));
    for (let x = 0; x < W; x += 1) {
      const p = relief * (h[y * W + (x + 1) % W] - h[y * W + (x + W - 1) % W]) / (2 * dx);
      const q = relief * (h[(y - 1) * W + x] - h[(y + 1) * W + x]) / (2 * dy);
      const v = (-p * lx - q * ly + lz) / Math.sqrt(1 + p * p + q * q) / lz;
      if (Number.isFinite(v)) s[y * W + x] = Math.min(1.7, Math.max(0.25, v));
    }
  }
  return s;
}
// Phobos and Deimos come from the USGS map server as two lossless halves, west and east of longitude 0
async function join(name) {
  const canvas = new OffscreenCanvas(4096, 2048); const g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(await load(`/_maps/${name}-w.png`), 0, 0, 2048, 2048); g.drawImage(await load(`/_maps/${name}-e.png`), 2048, 0, 2048, 2048); return canvas;
}
export async function build(name) {
  const { turn, dem, radius, relief, strength, stretch, seam, halves, empty = 2 } = MAPS[name]; const image = halves ? await join(name) : await load(`/_maps/${name}-4096.jpg`);
  const W = image.width; const H = image.height; const canvas = new OffscreenCanvas(W, H); const g = canvas.getContext('2d', { willReadFrequently: true });
  const shift = Math.round(turn / 360 * W); g.drawImage(image, shift, 0); if (shift) g.drawImage(image, shift - W, 0);
  const pixels = g.getImageData(0, 0, W, H); const d = pixels.data; let lo = 0; let hi = 255; let blank = 0;
  // the originals end at longitude 180; empty (much darker) pixels at that edge are filled from both sides
  const edge = (shift + W) % W; let filled = 0;
  if (seam) for (let y = 0; y < H; y += 1) {
    const at = (x) => (y * W + (x + W) % W) * 4; const a = at(edge - 4); const b = at(edge + 3);
    for (let x = -3; x < 3; x += 1) { const k = at(edge + x); const f = (x + 4) / 7;
      if (d[k] + d[k + 1] + d[k + 2] < (x === -1 || x === 0 ? 0.93 : 0.7) * ((d[a] + d[a + 1] + d[a + 2]) * (1 - f) + (d[b] + d[b + 1] + d[b + 2]) * f)) { filled += 1; for (let q = 0; q < 3; q += 1) d[k + q] = d[a + q] * (1 - f) + d[b + q] * f; } }
  }
  // pixels that no spacecraft saw are empty; they get the mean grey of the map, and are counted
  let unseen = 0;
  if (stretch) {
    let sum = 0; let all = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > empty) { sum += d[k]; all += 1; }
    const grey = Math.round(sum / all); for (let k = 0; k < d.length; k += 4) if (d[k] <= empty) { unseen += 1; d[k] = grey; d[k + 1] = grey; d[k + 2] = grey; }
  }
  if (stretch) {
    const n = new Uint32Array(256); let all = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > empty) { n[d[k]] += 1; all += 1; }
    let sum = 0; lo = -1; for (let v = 0; v < 256; v += 1) { sum += n[v]; if (lo < 0 && sum >= all * 0.005) lo = v; if (sum <= all * 0.995) hi = v; }
  }
  let s = null; let map = null; if (dem) { map = await heights(dem); blank = map.blank; s = shade(map, radius, relief); }
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const k = (y * W + x) * 4; let m = 1;
    if (s) { const X = (x - shift + W) % W * map.W / W; const Y = Math.min(map.H - 1, y * map.H / H); const i = Math.floor(Y); const j = Math.floor(X); const u = X - j; const v = Y - i; const i2 = Math.min(map.H - 1, i + 1); const j2 = (j + 1) % map.W;
      m = 1 + strength * ((s[i * map.W + j] * (1 - u) + s[i * map.W + j2] * u) * (1 - v) + (s[i2 * map.W + j] * (1 - u) + s[i2 * map.W + j2] * u) * v - 1); }
    for (let q = 0; q < 3; q += 1) d[k + q] = (stretch ? 12 + (d[k + q] - lo) / (hi - lo) * 226 : d[k + q]) * m;
  }
  g.putImageData(pixels, 0, 0); const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 });
  await fetch(`/${name}-map.jpg`, { method: 'POST', body: blob }); return { name, size: blob.size, lo, hi, blank, filled, unseen: unseen / W / H };
}
