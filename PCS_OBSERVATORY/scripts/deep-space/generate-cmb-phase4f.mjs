/**
 * generate-cmb-phase4f.mjs
 * Generates a synthetic CMB temperature representative dataset for PCS Observatory Phase 4F.
 *
 * Method: isotropic Gaussian random field with angular correlation scale matching
 * the CMB first acoustic peak (l ≈ 200, θ ≈ 1°). Amplitude normalized to the
 * Planck18 CMB temperature fluctuation RMS (≈ 110 μK).
 *
 * Output:
 *   assets/deep-space/phase-4f/cmb-map.json  — point-cloud CMB dataset
 *   assets/deep-space/phase-4f/source-contract.json — checksum lock
 *
 * This is a SYNTHETIC REPRESENTATIVE VISUALIZATION, not measured CMB data.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(root, "assets/deep-space/phase-4f");

// ── Reproducible seeded LCG RNG ──────────────────────────────────────────────

function makeLCG(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function boxMuller(rng) {
  return Math.sqrt(-2 * Math.log(rng() + 1e-15)) * Math.cos(2 * Math.PI * rng());
}

// ── Uniform sphere point distribution (Fibonacci spiral) ─────────────────────

function fibonacciSphere(n) {
  const phi = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = phi * i;
    return [
      parseFloat((Math.cos(angle) * r).toFixed(6)),
      parseFloat(y.toFixed(6)),
      parseFloat((Math.sin(angle) * r).toFixed(6)),
    ];
  });
}

// ── Angular distance between unit vectors ─────────────────────────────────────

function angDist(a, b) {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.acos(Math.max(-1, Math.min(1, d)));
}

// ── Synthetic CMB temperature field ──────────────────────────────────────────
// Angular correlation via sum of N_SEEDS isotropic Gaussian blobs on the sphere.
// Correlation scale θ_c ≈ 2.5° (visually represents l ≈ 70 onset toward first peak).

function generateCmbField(points, rng) {
  const N_SEEDS = 512;
  const THETA_C_RAD = 2.5 * (Math.PI / 180);

  const seeds = Array.from({ length: N_SEEDS }, () => {
    const z = rng() * 2 - 1;
    const phi = rng() * 2 * Math.PI;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    return { pos: [Math.cos(phi) * r, z, Math.sin(phi) * r], amp: boxMuller(rng) };
  });

  const temps = points.map((p) => {
    let T = 0;
    for (const s of seeds) {
      const d = angDist(p, s.pos);
      T += s.amp * Math.exp(-0.5 * (d / THETA_C_RAD) ** 2);
    }
    return T;
  });

  // Normalize to Planck18 CMB RMS ≈ 110 μK
  const rms = Math.sqrt(temps.reduce((acc, t) => acc + t * t, 0) / temps.length);
  const TARGET_RMS_UK = 110;
  const scale = rms > 1e-10 ? TARGET_RMS_UK / rms : 1;
  return temps.map((t) => t * scale);
}

// ── CMB temperature colormap (Planck-inspired diverging palette) ─────────────
// blue (cold) → cyan → white → yellow/orange → red (hot)

function cmbColor(deltaT, rangeUK = 320) {
  const t = Math.max(-1, Math.min(1, deltaT / rangeUK));
  let r, g, b;
  if (t < -0.6) {
    const u = (t + 1) / 0.4;
    r = 0; g = Math.round(u * 100); b = Math.round(140 + u * 115);
  } else if (t < -0.2) {
    const u = (t + 0.6) / 0.4;
    r = 0; g = Math.round(100 + u * 155); b = 255;
  } else if (t < 0.2) {
    const u = (t + 0.2) / 0.4;
    r = Math.round(u * 255); g = 255; b = Math.round(255 - u * 255);
  } else if (t < 0.6) {
    const u = (t - 0.2) / 0.4;
    r = 255; g = Math.round(255 - u * 190); b = 0;
  } else {
    const u = (t - 0.6) / 0.4;
    r = 255; g = Math.round(65 - u * 65); b = 0;
  }
  return [r, g, b];
}

// ── Main ─────────────────────────────────────────────────────────────────────

const N_POINTS = 3072;
const RANGE_UK = 320;
const RNG_SEED = 0xC0FFEE42;

console.log(`Phase 4F CMB — generating ${N_POINTS} representative temperature points (seed 0x${RNG_SEED.toString(16).toUpperCase()})…`);

const rng = makeLCG(RNG_SEED);
const directions = fibonacciSphere(N_POINTS);
const temps = generateCmbField(directions, rng);

const rmsActual = Math.sqrt(temps.reduce((s, t) => s + t * t, 0) / temps.length);
const tMin = Math.min(...temps);
const tMax = Math.max(...temps);

// Build compact flat arrays
const xyzFlat = [];
const dtInt = [];
const rgbFlat = [];

for (let i = 0; i < N_POINTS; i++) {
  xyzFlat.push(directions[i][0], directions[i][1], directions[i][2]);
  dtInt.push(Math.round(temps[i]));
  rgbFlat.push(...cmbColor(temps[i], RANGE_UK));
}

const bundle = {
  schemaVersion: "pcs-deep-space-phase4f-v1",
  model: {
    id: "pcs-cmb-synthetic-planck18-seeds-v1",
    description:
      "Synthetic CMB temperature realization using an isotropic Gaussian random field with angular correlation scale θ_c = 2.5°, normalized to Planck18 CMB temperature fluctuation RMS ≈ 110 μK.",
    baseTemperatureK: 2.7255,
    targetRmsUK: 110,
    correlationScaleDeg: 2.5,
    seedCount: 512,
    generatorSeed: `0x${RNG_SEED.toString(16).toUpperCase()}`,
    planck18Doi: "10.1051/0004-6361/201833910",
  },
  visualizationStatus:
    "Synthetic representative realization of CMB temperature anisotropy. The spatial pattern is generated from a reproducible isotropic Gaussian random field, NOT from measured CMB data. Temperature amplitude represents the Planck18 best-fit ΛCDM CMB RMS (≈ 110 μK over the last-scattering surface at z ≈ 1089.8, comoving 13,884 Mpc). This is a visualization aid only; no claim is made about the actual sky pattern.",
  dataStatus: "Synthetic Representative Visualization — not measured CMB data",
  nPoints: N_POINTS,
  coordinateFrame: "ICRS unit vectors (J2000 equatorial) — not rotated to Galactic frame",
  lastScatteringComovingMpc: 13884.382223236,
  lastScatteringRedshift: 1089.8,
  stats: {
    rmsUK: parseFloat(rmsActual.toFixed(2)),
    minUK: parseFloat(tMin.toFixed(1)),
    maxUK: parseFloat(tMax.toFixed(1)),
  },
  colormap: {
    rangeUK: RANGE_UK,
    unit: "μK",
    label: "Temperature deviation ΔT from mean CMB blackbody; ΔT/T ≈ 10⁻⁵",
    coldHex: "#00008C",
    hotHex: "#FF0000",
  },
  xyz: xyzFlat,
  deltaTUK: dtInt,
  rgb: rgbFlat,
};

const outPath = path.join(outDir, "cmb-map.json");
fs.writeFileSync(outPath, JSON.stringify(bundle));

const sizeKB = (fs.statSync(outPath).size / 1024).toFixed(1);
const checksum = crypto.createHash("sha256").update(fs.readFileSync(outPath)).digest("hex");

const contract = {
  schemaVersion: "pcs-deep-space-phase4f-v1",
  generatedAt: new Date().toISOString(),
  generatorVersion: "generate-cmb-phase4f.mjs@v1",
  rawChecksums: { "cmb-map.json": checksum },
};
fs.writeFileSync(path.join(outDir, "source-contract.json"), JSON.stringify(contract, null, 2));

console.log(`  → ${outPath} (${sizeKB} KB)`);
console.log(`  RMS=${rmsActual.toFixed(1)} μK  range=[${tMin.toFixed(0)}, ${tMax.toFixed(0)}] μK`);
console.log(`  SHA256: ${checksum.slice(0, 32)}…`);
console.log("Phase 4F CMB generation complete.");
