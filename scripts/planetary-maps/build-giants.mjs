// Builds the maps of the four giant planets from the colour maps of the Hubble OPAL programme
// (https://archive.stsci.edu/hlsp/opal). Runs in a browser page that serves /_maps/opal-<name>.png and
// saves what is posted back. The originals start at longitude 0; they are turned so that 0 is in the middle.
// Cloud details are never invented: the coloured noise at the edge of the view is cut, and what the
// telescope could not see gets one plain colour, blended in over a few degrees. Its share is reported.
// Colour. The programme's colour maps have stretched contrast. Saturn: one gain per channel, so that the mean
// is that of the natural-colour Cassini photo PIA05389 (disc, x 520-670, y 450-640: 205/178/150).
// Uranus and Neptune: one gain per channel, so that the mean between the two latitudes has the colour that
// Hubble measured there (brightness in F657N, F547M and F467M from the FITS maps, as sRGB, strongest channel 1).
export const GIANTS = {
  jupiter: { north: 14, south: 14 },
  saturn: { north: 16, south: 0, rings: 6, gains: [1, 0.7928, 0.7415] },
  uranus: { cutSouthOf: 5, color: { south: 15, north: 85, rgb: [0.5709, 0.9188, 1] } },
  neptune: { north: 8, fringe: true, depth: 40, color: { south: -70, north: 25, rgb: [0.5669, 0.8619, 1] } },
};
const load = (url) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error(url)); i.src = url; });
const smoothMax = (a, r, f) => a.map((_, x) => { let m = a[x]; for (let k = -r; k <= r; k += 1) m = f(m, a[(x + k + a.length) % a.length]); return m; });
export async function build(name, options = GIANTS[name]) {
  const image = await load(`/_maps/opal-${name}.png`); const H = 2 * Math.floor(image.height / 4) * 2; const W = 2 * H;
  const canvas = new OffscreenCanvas(W, H); const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, W, H, W / 2, 0, W, H); g.drawImage(image, 0, 0, W, H, -W / 2, 0, W, H);
  const pixels = g.getImageData(0, 0, W, H); const d = pixels.data; const dark = (x, y) => { const k = (y * W + x) * 4; return d[k] + d[k + 1] + d[k + 2] < 40; };
  const row = (lat) => Math.round((90 - lat) / 180 * H);
  let top = []; let bottom = []; let ringTop = []; let ringBottom = []; const filled = new Uint8Array(W * H);
  for (let x = 0; x < W; x += 1) {
    let y = 0; while (y < H / 2 && dark(x, y)) y += 1; top.push(y); y = H - 1; while (y > H / 2 && dark(x, y)) y -= 1; bottom.push(y);
    if (options.rings) { let a = row(30); while (a < row(-5) && !dark(x, a)) a += 1; let b = row(-5); while (b > a && !dark(x, b)) b -= 1; ringTop.push(a); ringBottom.push(b); }
  }
  // Neptune's edge of view is coloured noise that reaches deep into the map: go down from 35 degrees north
  // to the pole until a pixel is no longer the pale blue-green of the planet or the white of a cloud
  if (options.fringe) top = top.map((_, x) => { let y = row(35); const good = (k) => d[k] > 45 && d[k + 1] > 140 && d[k + 2] > 105 && Math.abs(d[k + 1] - d[k + 2]) < 95; while (y > 0 && good((y * W + x) * 4)) y -= 1; return y + 1; });
  const reach = Math.round(W / 60);
  if (options.north) top = smoothMax(top, reach, Math.max).map((y) => y + options.north); else top = top.map(() => 0);
  if (options.south) bottom = smoothMax(bottom, reach, Math.min).map((y) => y - options.south); else bottom = bottom.map(() => H - 1);
  if (options.cutNorthOf) top = top.map(() => row(options.cutNorthOf)); if (options.cutSouthOf !== undefined) bottom = bottom.map(() => row(options.cutSouthOf));
  const px = (x, y, q) => d[(y * W + x) * 4 + q]; const depth = options.depth ?? 8; const mean = (edge, step) => [0, 1, 2].map((q) => { let s = 0; for (let x = 0; x < W; x += 1) for (let j = 0; j < depth; j += 1) s += px(x, edge[x] + step * j, q); return s / W / depth; });
  const soft = Math.round(H / 30); // six degrees
  const cap = (edge, step) => { const plain = mean(edge, step);
    for (let x = 0; x < W; x += 1) { const from = [0, 1, 2].map((q) => { let s = 0; for (let j = 0; j < 4; j += 1) s += px(x, edge[x] + step * j, q); return s / 4; });
      for (let y = edge[x] - step; y >= 0 && y < H; y -= step) { const t = Math.min(1, Math.abs(y - edge[x]) / soft); const w = t * t * (3 - 2 * t); for (let q = 0; q < 3; q += 1) d[(y * W + x) * 4 + q] = from[q] * (1 - w) + plain[q] * w; filled[y * W + x] = 1; } }
    return plain.map(Math.round); };
  const report = { name, W, H };
  if (top.some((y) => y > 0)) report.north = cap(top, 1); if (bottom.some((y) => y < H - 1)) report.south = cap(bottom, -1);
  if (options.rings) { ringTop = smoothMax(ringTop, reach, Math.min).map((y) => y - options.rings); ringBottom = smoothMax(ringBottom, reach, Math.max).map((y) => y + options.rings);
    for (let x = 0; x < W; x += 1) for (let y = ringTop[x] + 1; y < ringBottom[x]; y += 1) { const t = (y - ringTop[x]) / (ringBottom[x] - ringTop[x]); for (let q = 0; q < 3; q += 1) d[(y * W + x) * 4 + q] = px(x, ringTop[x], q) * (1 - t) + px(x, ringBottom[x], q) * t; filled[y * W + x] = 1; }
    report.ringBand = [90 - Math.min(...ringTop) / H * 180, 90 - Math.max(...ringBottom) / H * 180].map((v) => +v.toFixed(1)); }
  // share of the sphere without data; and the mean colour of what was seen, weighted by area
  let area = 0; let none = 0; const seen = [0, 0, 0]; for (let y = 0; y < H; y += 1) { const c = Math.cos((90 - (y + 0.5) / H * 180) * Math.PI / 180); for (let x = 0; x < W; x += 1) { area += c; if (filled[y * W + x]) none += c; else for (let q = 0; q < 3; q += 1) seen[q] += c * px(x, y, q); } }
  report.notSeen = +(none / area).toFixed(4); report.mean = seen.map((v) => +(v / (area - none)).toFixed(1));
  let { gains } = options;
  if (options.color) { const { south, north, rgb } = options.color; const sum = [0, 0, 0];
    for (let y = row(north); y < row(south); y += 1) { const c = Math.cos((90 - (y + 0.5) / H * 180) * Math.PI / 180); for (let x = 0; x < W; x += 1) if (!filled[y * W + x]) for (let q = 0; q < 3; q += 1) sum[q] += c * px(x, y, q); }
    const raw = rgb.map((v, q) => v / sum[q]); gains = raw.map((v) => +(v / Math.max(...raw)).toFixed(4)); }
  if (gains) { for (let k = 0; k < d.length; k += 4) for (let q = 0; q < 3; q += 1) d[k + q] = d[k + q] * gains[q]; report.gains = gains; }
  g.putImageData(pixels, 0, 0); const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  await fetch(`/${name}-opal-map.jpg`, { method: 'POST', body: blob }); report.size = blob.size; return report;
}
