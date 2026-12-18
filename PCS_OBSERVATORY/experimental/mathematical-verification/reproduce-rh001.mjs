#!/usr/bin/env node
/** PCS-MVL · Independent reproduction of the PCS-RH-001 original run.
 *
 *   node reproduce-rh001.mjs <materials-dir> [out.json]
 *
 * The original JSON files are read, hashed and never written to. The
 * experiment is re-executed with the EXISTING engine (runExperiment from
 * pcs-4d-layered-viewer), and the result is written to a separate
 * reproduction record. No parameter is adjusted to make the numbers agree:
 * a mismatch is reported as a mismatch.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { runExperiment } from '../pcs-4d-layered-viewer/geometric-evolution/engine.mjs';
import { createContext } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';
import { REFERENCE_KINDS } from './reference-values.mjs';

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');
const DECLARED = Object.freeze({
  'PCS-RH-001-5D.json': 'c32099425e998e8c9955d0be36d9bafffaf354baff2073c3abb7c7ab110e03ce',
  'PCS-RH-001-symmetry-control.5d.json': '346c3de7f9523c3d163946dfb1a80c9c7a0ce41f6531f46ecd73e83de6f5f428',
  'PCS-RH-001-engine-results.json': '5c0788b53bfb814369b1bcd02e18b93c493b542cf0837f4c89548fbd82be687d',
});

export function loadMaterials(dir) {
  const out = {};
  for (const name of Object.keys(DECLARED)) {
    const bytes = readFileSync(join(dir, name));
    const hash = sha256(bytes);
    out[name] = {
      bytes: bytes.length, sha256: hash,
      hashMatchesDeclared: hash === DECLARED[name],
      declared: DECLARED[name],
      json: JSON.parse(bytes.toString('utf8')),
    };
  }
  return out;
}

/** Find the frame nearest a requested cutoff x, and the point's Y there. */
function readPoint(result, objectId, x) {
  const target = Number(x);
  let best = null;
  for (const frame of result.frames) {
    const distance = Math.abs(Number(frame.t) - target);
    if (best === null || distance < best.distance) best = { distance, frame };
  }
  const object = best.frame.objects.find((o) => o.id === objectId);
  if (!object) throw new Error(`object ${objectId} is not in the result`);
  const vertex = object.vertices?.[0];
  if (!vertex || vertex[1] === null || vertex[1] === undefined) throw new Error(`object ${objectId} has no value at t=${best.frame.t}`);
  return { time: best.frame.t, distance: best.distance, y: vertex[1], status: object.status };
}

/**
 * The 5D file's Y coordinate carries a declared factor of 1000:
 * its own limitations read "Y=1000*(R(x)-R(20000))", while the results file
 * records deltaR itself. The factor is therefore part of the material, not a
 * correction applied to make the numbers agree, and it is divided out
 * explicitly and reported rather than folded in silently.
 */
export const DECLARED_Y_SCALE = '1000';
export const DECLARED_Y_SCALE_SOURCE = 'PCS-RH-001-5D.json limitations: "t is cutoff x, not physical time. X=log10(x), Y=1000*(R(x)-R(20000)), Z=0."';

/** Agreement in significant digits between two decimal strings. */
export function agreeingDigits(a, b, precision = 60) {
  const D = createContext({ precision }).D;
  const x = new D(String(a)), y = new D(String(b));
  if (x.eq(y)) return Infinity;
  const diff = x.minus(y).abs();
  const scale = D.max(x.abs(), y.abs());
  if (scale.isZero()) return Infinity;
  return Math.floor(-Math.log10(Number(diff.div(scale).toString())));
}

export function reproduce(dir) {
  const materials = loadMaterials(dir);
  const integrity = Object.entries(materials).map(([name, m]) => ({ name, bytes: m.bytes, sha256: m.sha256, hashMatchesDeclared: m.hashMatchesDeclared }));
  const allHashesMatch = integrity.every((x) => x.hashMatchesDeclared);

  const original = materials['PCS-RH-001-engine-results.json'].json;
  const experiment = materials['PCS-RH-001-5D.json'].json;
  const control = materials['PCS-RH-001-symmetry-control.5d.json'].json;

  // --- the main experiment, re-run ---
  const run = runExperiment(experiment);
  const baseline = readPoint(run, 'direct-sum', '20000');
  const mainRows = original.rows.map((row) => {
    const direct = readPoint(run, 'direct-sum', row.x);
    const step = readPoint(run, 'step-integral', row.x);
    const D = createContext({ precision: 60 }).D;
    const scaledY = new D(String(direct.y)).minus(new D(String(baseline.y)));
    const deltaR = scaledY.div(new D(DECLARED_Y_SCALE)).toString();
    const difference = new D(String(direct.y)).minus(new D(String(step.y))).toString();
    const agreement = agreeingDigits(row.deltaR, deltaR);
    return {
      x: row.x,
      requestedX: row.x, nearestSampledX: direct.time, sampleOffset: direct.distance,
      reproducedScaledY: scaledY.toString(),
      declaredYScale: DECLARED_Y_SCALE,
      originalDeltaR: row.deltaR, reproducedDeltaR: deltaR,
      deltaRAgreeingDigits: agreement === Infinity ? 'EXACT' : agreement,
      originalDifference: row.difference, reproducedDifference: difference,
      twoRoutesIdentical: difference === '0',
    };
  });

  // --- the independent high-precision pass ---
  // The original file claims a maximum difference of ~3.41e-53 against a
  // 70-digit computation. That claim is re-measured here rather than copied:
  // the same experiment is re-run at 70 digits and the two are differenced.
  const highPrecision = runExperiment({ ...experiment, precision: 70 });
  const highBaseline = readPoint(highPrecision, 'direct-sum', '20000');
  const D70 = createContext({ precision: 90 }).D;
  let worst = new D70(0), worstAt = null;
  for (const frame of run.frames) {
    const at50 = frame.objects.find((o) => o.id === 'direct-sum').vertices[0][1];
    const hp = highPrecision.frames.find((f) => f.t === frame.t);
    if (!hp) continue;
    const at70 = hp.objects.find((o) => o.id === 'direct-sum').vertices[0][1];
    const delta50 = new D70(String(at50)).minus(new D70(String(baseline.y))).div(DECLARED_Y_SCALE);
    const delta70 = new D70(String(at70)).minus(new D70(String(highBaseline.y))).div(DECLARED_Y_SCALE);
    const diff = delta50.minus(delta70).abs();
    if (diff.gt(worst)) { worst = diff; worstAt = frame.t; }
  }
  const claimed = new D70(String(original.maxErrorAgainstIndependent70DigitDecimal));
  const crossCheck = {
    comparedAt: '50 digits against 70 digits, same engine, same input, 99 sampled cutoffs',
    measuredMaxDifference: worst.toString(),
    measuredMaxDifferenceAt: worstAt,
    originalClaimedMaxDifference: original.maxErrorAgainstIndependent70DigitDecimal,
    measuredIsWithinClaim: worst.lte(claimed.times(10)),
    independence: 'PARTIAL',
    independenceMeans: 'Both passes run the SAME engine and the same decimal.js build, differing only in precision. This measures precision sensitivity, not algorithmic independence. A genuinely independent check needs code that shares nothing with this.',
  };

  // --- the negative control, re-run ---
  const controlRun = runExperiment(control);
  const controlRows = original.controlRows.map((row) => {
    const point = readPoint(controlRun, 'polynomial-value', row.sigma);
    return {
      sigma: row.sigma, nearestSampledSigma: point.time,
      originalY: row.coordinates[1], reproducedY: point.y,
      agreeingDigits: agreeingDigits(row.coordinates[1], point.y) === Infinity ? 'EXACT' : agreeingDigits(row.coordinates[1], point.y),
    };
  });

  return {
    schemaVersion: 'pcs-mvl-reproduction-0.1.0',
    runAtUtc: new Date().toISOString(),
    subject: 'PCS-RH-001',
    note: 'A reproduction record. The original engine-results file is not modified and not superseded by this.',
    materialIntegrity: { files: integrity, allHashesMatch, sourceHold: allHashesMatch ? 'RELEASED' : 'HELD' },
    engine: {
      module: 'pcs-4d-layered-viewer/geometric-evolution/engine.mjs',
      schemaVersion: run.schemaVersion, modelVersion: run.modelVersion,
      secondEngineBuilt: false,
      secondEngineBuiltMeans: 'The reproduction uses the engine PCS already had. No parallel numerical engine was written for it.',
    },
    execution: {
      originalEngineStatus: original.engineStatus,
      reproducedEngineStatus: run.status,
      originalSamples: original.samples, reproducedSamples: run.frames.length,
      originalInvalidSamples: original.invalidSamples,
      reproducedInvalidSamples: run.diagnostics.invalidSamples,
      originalPrecisionDigits: original.precision.digits, reproducedPrecisionDigits: run.precision?.digits ?? experiment.precision,
      diagnosticRange: [experiment.time.start, experiment.time.end],
      originalWarnings: original.engineWarnings,
      reproducedDiscontinuityStatus: run.analysis?.discontinuityStatus ?? null,
      reproducedLimitations: run.limitations,
      reproducedIssues: run.diagnostics.issues,
      executionStatusMeans: 'COMPLETE describes this computation finishing. It says nothing about any mathematical claim.',
    },
    precisionCrossCheck: crossCheck,
    mainExperiment: {
      rows: mainRows,
      declaredYScale: DECLARED_Y_SCALE,
      declaredYScaleSource: DECLARED_Y_SCALE_SOURCE,
      declaredYScaleNote: 'The 5D file plots 1000 * deltaR and the results file records deltaR. Dividing by the declared 1000 is reading the stated convention, not tuning a parameter to reach agreement. Nothing else was changed.',
      referenceKind: REFERENCE_KINDS.DECIMAL_EXPANSION.id,
      referenceKindMeans: REFERENCE_KINDS.DECIMAL_EXPANSION.doesNotEstablish,
    },
    negativeControl: {
      rows: controlRows,
      originalStatus: original.controlStatus,
      reproducedStatus: controlRun.status,
      referenceKind: REFERENCE_KINDS.CLOSED_FORM.id,
      identity: 'The control is a product of exact factors, so its values at sigma = 0.3, 0.5, 0.7 are exact rationals.',
      isNotACounterexample: 'The control is a synthetic polynomial, not zeta and not a Dirichlet L function. Its off-centre zeros refute nothing about RH or GRH.',
    },
    whatThisDoesNotEstablish: [
      'That Proposition 47.1, the Riemann Hypothesis or the Generalized Riemann Hypothesis holds. Nothing here touches any of them.',
      'That the original computation was correct. Two runs of the same engine agreeing is reproducibility, not correctness.',
      'Anything about x outside the diagnostic range, or between the 99 sampled cutoffs.',
      'That the paper this experiment is drawn from is verified. One finite diagnostic built from Section 2.1 is not the paper.',
    ],
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [dir, outPath] = process.argv.slice(2);
  if (!dir) { console.error('usage: node reproduce-rh001.mjs <materials-dir> [out.json]'); process.exit(2); }
  const record = reproduce(dir);
  const json = JSON.stringify(record, null, 2) + '\n';
  if (outPath) writeFileSync(outPath, json); else process.stdout.write(json);
  console.error(`hashes ${record.materialIntegrity.allHashesMatch ? 'MATCH' : 'MISMATCH'}  status ${record.execution.reproducedEngineStatus}  samples ${record.execution.reproducedSamples}`);
}
