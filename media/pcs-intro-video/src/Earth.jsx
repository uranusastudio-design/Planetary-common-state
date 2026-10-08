import {random} from 'remotion';

const DEG = Math.PI / 180;
export const TILT = 23.4 * DEG; // axial tilt, rotates the globe in the image plane
export const PITCH = 18 * DEG; // viewer sits slightly above the equator

// Unit-sphere point for (lat, lon) after spin, pitch and tilt.
// Returns screen offsets in units of the radius plus a depth (z > 0 is visible).
export const project = (lat, lon, spin) => {
  const l = lon * DEG + spin;
  const x0 = Math.cos(lat * DEG) * Math.sin(l);
  const y0 = Math.sin(lat * DEG);
  const z0 = Math.cos(lat * DEG) * Math.cos(l);
  const y1 = y0 * Math.cos(PITCH) - z0 * Math.sin(PITCH);
  const z1 = y0 * Math.sin(PITCH) + z0 * Math.cos(PITCH);
  const x2 = x0 * Math.cos(TILT) - y1 * Math.sin(TILT);
  const y2 = x0 * Math.sin(TILT) + y1 * Math.cos(TILT);
  return {x: x2, y: -y2, z: z1};
};

// SVG path through the visible (front-facing) part of a list of (lat, lon).
const visiblePath = (coords, spin, R) => {
  let d = '';
  let pen = false;
  for (const [lat, lon] of coords) {
    const p = project(lat, lon, spin);
    if (p.z > 0) {
      d += `${pen ? 'L' : 'M'}${(p.x * R).toFixed(1)},${(p.y * R).toFixed(1)}`;
      pen = true;
    } else {
      pen = false;
    }
  }
  return d;
};

const range = (a, b, step) => {
  const out = [];
  for (let v = a; v <= b + 1e-9; v += step) out.push(v);
  return out;
};

const MERIDIANS = range(0, 345, 15).map((lon) => range(-90, 90, 3).map((lat) => [lat, lon]));
const PARALLELS = range(-75, 75, 15).map((lat) => range(0, 360, 3).map((lon) => [lat, lon]));

// Observation sites: deterministic pseudo-random, denser at mid-latitudes.
export const SITES = Array.from({length: 140}, (_, i) => ({
  lat: Math.asin(2 * random(`lat${i}`) - 1) / DEG * 0.9,
  lon: random(`lon${i}`) * 360,
  phase: random(`ph${i}`) * Math.PI * 2,
  hue: random(`hue${i}`) < 0.7 ? '#5eead4' : '#7dd3fc',
}));

export const Earth = ({size, frame, glow = 1}) => {
  const R = size / 2;
  const spin = frame * 0.007;
  const pad = R * 0.45;
  const box = size + pad * 2;
  // Satellite on an inclined orbit, drawn as a ring around the globe.
  const orbitAngle = frame * 0.035;

  return (
    <svg
      width={box}
      height={box}
      viewBox={`${-R - pad} ${-R - pad} ${box} ${box}`}
      style={{overflow: 'visible'}}
    >
      <defs>
        <radialGradient id="ocean" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#1e6fa8" />
          <stop offset="45%" stopColor="#0d3b66" />
          <stop offset="100%" stopColor="#04152b" />
        </radialGradient>
        <radialGradient id="atmo" cx="50%" cy="50%" r="50%">
          <stop offset="78%" stopColor="#38bdf8" stopOpacity="0" />
          <stop offset="86%" stopColor="#38bdf8" stopOpacity={0.35 * glow} />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="shade" cx="30%" cy="25%" r="85%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={R * 0.012} />
        </filter>
      </defs>

      <circle r={R * 1.3} fill="url(#atmo)" />

      {/* Back half of the orbit ring sits behind the globe. */}
      <OrbitRing R={R} angle={orbitAngle} front={false} />

      <circle r={R} fill="url(#ocean)" />
      <g stroke="#7dd3fc" fill="none" strokeWidth={Math.max(0.8, R * 0.004)}>
        {MERIDIANS.map((c, i) => (
          <path key={`m${i}`} d={visiblePath(c, spin, R)} opacity={0.28} />
        ))}
        {PARALLELS.map((c, i) => (
          <path key={`p${i}`} d={visiblePath(c, spin, R)} opacity={i === 5 ? 0.5 : 0.22} />
        ))}
      </g>

      {SITES.map((s, i) => {
        const p = project(s.lat, s.lon, spin);
        if (p.z <= 0.05) return null;
        const pulse = 0.5 + 0.5 * Math.sin(frame / 10 + s.phase);
        const r = R * 0.011 * (0.6 + p.z * 0.6);
        return (
          <g key={i} opacity={Math.min(1, p.z * 1.6)}>
            <circle cx={p.x * R} cy={p.y * R} r={r * (2 + pulse * 2.5)} fill={s.hue} opacity={0.15 * (1 - pulse)} />
            <circle cx={p.x * R} cy={p.y * R} r={r} fill={s.hue} filter="url(#soft)" />
          </g>
        );
      })}

      <circle r={R} fill="url(#shade)" />
      <circle r={R} fill="none" stroke="#7dd3fc" strokeOpacity={0.45} strokeWidth={R * 0.006} />

      <OrbitRing R={R} angle={orbitAngle} front />
    </svg>
  );
};

export const OrbitRing = ({R, angle, front}) => {
  const rx = R * 1.32;
  const ry = R * 0.32;
  const rot = -16;
  // Satellite position on the ellipse; front when sin(angle) > 0.
  const sx = rx * Math.cos(angle);
  const sy = ry * Math.sin(angle);
  const satFront = Math.sin(angle) > 0;
  // Half of the ellipse: lower half (front) or upper half (back).
  const arc = front
    ? `M${-rx},0 A${rx},${ry} 0 0,0 ${rx},0`
    : `M${-rx},0 A${rx},${ry} 0 0,1 ${rx},0`;
  return (
    <g transform={`rotate(${rot})`}>
      <path d={arc} fill="none" stroke="#a78bfa" strokeOpacity={front ? 0.55 : 0.2} strokeWidth={R * 0.006} strokeDasharray={`${R * 0.03} ${R * 0.02}`} />
      {satFront === front && (
        <g transform={`translate(${sx},${sy})`}>
          <circle r={R * 0.05} fill="#a78bfa" opacity={0.25} />
          <circle r={R * 0.018} fill="#ede9fe" />
        </g>
      )}
    </g>
  );
};
