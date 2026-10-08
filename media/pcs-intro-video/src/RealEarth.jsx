import {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {OrbitRing, PITCH, SITES, TILT, project} from './Earth';

// Photoreal globe: NASA Blue Marble day map, Black Marble city lights and a
// cloud layer (public/earth-*.jpg, 2048x1024 equirectangular), orthographically
// projected per pixel on a canvas. Same spin/tilt/pitch as the vector Earth.

const RES = 720; // internal canvas resolution; CSS scales it to `size`
const TW = 2048;
const TH = 1024;
const SUN = (() => {
  const v = [-0.55, 0.42, 0.72]; // screen space: x right, y up, z towards viewer
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();

let texPromise = null;
const loadTextures = () => {
  if (!texPromise) {
    const load = (name) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = TW;
          c.height = TH;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, TW, TH);
          resolve(ctx.getImageData(0, 0, TW, TH).data);
        };
        img.onerror = reject;
        img.src = staticFile(name);
      });
    texPromise = Promise.all(['earth-day.jpg', 'earth-night.jpg', 'earth-clouds.jpg'].map(load)).then(
      ([day, night, clouds]) => ({day, night, clouds}),
    );
  }
  return texPromise;
};

// Per-pixel geometry is independent of spin, so compute it once.
let geo = null;
const geometry = () => {
  if (geo) return geo;
  const n = RES * RES;
  const row = new Int32Array(n).fill(-1);
  const baseU = new Float32Array(n);
  const light = new Float32Array(n);
  const limb = new Float32Array(n);
  const cT = Math.cos(TILT);
  const sT = Math.sin(TILT);
  const cP = Math.cos(PITCH);
  const sP = Math.sin(PITCH);
  for (let py = 0; py < RES; py++) {
    for (let px = 0; px < RES; px++) {
      const x = ((px + 0.5) / RES) * 2 - 1;
      const y = 1 - ((py + 0.5) / RES) * 2;
      const r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      // Undo tilt (in-plane rotation), then pitch, to get the body-frame point.
      const x0 = x * cT + y * sT;
      const y1 = -x * sT + y * cT;
      const y0 = y1 * cP + z * sP;
      const z0 = -y1 * sP + z * cP;
      const lat = Math.asin(Math.max(-1, Math.min(1, y0)));
      const lon = Math.atan2(x0, z0); // spin is subtracted per frame
      const i = py * RES + px;
      row[i] = Math.min(TH - 1, Math.floor(((Math.PI / 2 - lat) / Math.PI) * TH)) * TW;
      baseU[i] = ((lon + Math.PI) / (2 * Math.PI)) * TW;
      light[i] = x * SUN[0] + y * SUN[1] + z * SUN[2];
      limb[i] = z;
    }
  }
  geo = {row, baseU, light, limb};
  return geo;
};

const NIGHT_BASE = [4, 8, 22]; // deep blue so the night side is not pure black

const hexRgb =(h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));

const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const RealEarth = ({size, frame, atmo = '#38bdf8'}) => {
  const canvas = useRef(null);
  const [handle] = useState(() => delayRender('Loading Earth textures'));
  const [tex, setTex] = useState(null);

  useLayoutEffect(() => {
    loadTextures().then(setTex).catch((e) => {
      throw e;
    });
  }, []);

  useLayoutEffect(() => {
    if (!tex || !canvas.current) return;
    const {row, baseU, light, limb} = geometry();
    const ctx = canvas.current.getContext('2d');
    const out = ctx.createImageData(RES, RES);
    const o = out.data;
    const spin = frame * 0.007;
    const off = (-spin / (2 * Math.PI)) * TW;
    const cloudOff = off * 1.06 + 300; // clouds drift slightly faster
    const atmoRgb = hexRgb(atmo);
    for (let i = 0; i < row.length; i++) {
      if (row[i] < 0) continue;
      let u = Math.floor(baseU[i] + off) % TW;
      if (u < 0) u += TW;
      let uc = Math.floor(baseU[i] + cloudOff) % TW;
      if (uc < 0) uc += TW;
      const t = (row[i] + u) * 4;
      const c = tex.clouds[(row[i] + uc) * 4] / 255;
      const l = light[i];
      const lam = Math.max(0, l);
      const dayF = smooth(-0.12, 0.22, l);
      const sh = 0.3 + 0.95 * lam;
      const ck = c * 0.9;
      const nightK = 1.25 * (1 - c * 0.75) * (1 - dayF);
      const rim = Math.pow(1 - limb[i], 3) * 0.75;
      const z = 0.55 + 0.45 * Math.sqrt(limb[i]);
      for (let k = 0; k < 3; k++) {
        const day = (tex.day[t + k] * (1 - ck) + 255 * ck) * sh;
        const night = tex.night[t + k] * nightK + NIGHT_BASE[k] * (1 - dayF);
        o[i * 4 + k] = (day * dayF + night) * z * (1 - rim) + atmoRgb[k] * rim;
      }
      o[i * 4 + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    continueRender(handle);
  }, [tex, frame, atmo, handle]);

  const R = size / 2;
  const pad = R * 0.45;
  const box = size + pad * 2;
  const orbitAngle = frame * 0.035;
  const spin = frame * 0.007;
  const vb = `${-R - pad} ${-R - pad} ${box} ${box}`;
  const layer = {position: 'absolute', left: 0, top: 0, overflow: 'visible'};

  return (
    <div style={{position: 'relative', width: box, height: box}}>
      <svg width={box} height={box} viewBox={vb} style={layer}>
        <defs>
          <radialGradient id="atmoReal" cx="50%" cy="50%" r="50%">
            <stop offset="76%" stopColor={atmo} stopOpacity="0" />
            <stop offset="80%" stopColor={atmo} stopOpacity="0.55" />
            <stop offset="88%" stopColor={atmo} stopOpacity="0.18" />
            <stop offset="100%" stopColor={atmo} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle r={R * 1.3} fill="url(#atmoReal)" />
        <OrbitRing R={R} angle={orbitAngle} front={false} />
      </svg>
      <canvas
        ref={canvas}
        width={RES}
        height={RES}
        style={{position: 'absolute', left: pad, top: pad, width: size, height: size, borderRadius: '50%'}}
      />
      <svg width={box} height={box} viewBox={vb} style={layer}>
        {SITES.map((s, i) => {
          const p = project(s.lat, s.lon, spin);
          if (p.z <= 0.1) return null;
          const pulse = 0.5 + 0.5 * Math.sin(frame / 10 + s.phase);
          const r = R * 0.008 * (0.6 + p.z * 0.6);
          return (
            <g key={i} opacity={Math.min(0.9, p.z * 1.4)}>
              <circle cx={p.x * R} cy={p.y * R} r={r * (2 + pulse * 3)} fill={s.hue} opacity={0.18 * (1 - pulse)} />
              <circle cx={p.x * R} cy={p.y * R} r={r} fill={s.hue} />
            </g>
          );
        })}
        <OrbitRing R={R} angle={orbitAngle} front />
      </svg>
    </div>
  );
};
