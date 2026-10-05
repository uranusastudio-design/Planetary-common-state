(function exposeDeepSpaceTemporalState(global) {
  "use strict";

  const AU_KM = 149597870.7;
  const C_KM_S = 299792.458;
  const DAY_SECONDS = 86400;
  const MODES = Object.freeze({ OBSERVED:"OBSERVED", SYNCHRONIZED:"SYNCHRONIZED" });
  const CLASSIFICATIONS = Object.freeze({
    READY:"4D_READY", POSITION_ONLY:"POSITION_ONLY", ANGULAR_ONLY:"ANGULAR_ONLY",
    STATIC_RECONSTRUCTION:"STATIC_RECONSTRUCTION", EPOCH_UNKNOWN:"EPOCH_UNKNOWN",
    TIME_NOT_APPLICABLE:"TIME_NOT_APPLICABLE"
  });

  function iso(value) {
    const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    if (!Number.isFinite(date.getTime())) throw new TypeError("A valid epoch is required");
    return date.toISOString();
  }
  function cloneVector(value) { return Array.isArray(value) ? Object.freeze(value.map(Number)) : null; }
  function immutableSourceState(state) {
    if (!state) return null;
    return Object.freeze({
      positionAu:cloneVector(state.positionAu), velocityAuPerDay:cloneVector(state.velocityAuPerDay),
      frame:state.coordinateFrame || null, epoch:state.epoch || null, source:state.source || null,
      solutionId:state.solutionId || null, fidelity:state.dataStatus || null
    });
  }
  function refusal(reason, extra={}) {
    return Object.freeze({ available:false, synchronizationStatus:reason, ...extra });
  }
  function synchronizedSolarState(bodyId, referenceEpoch) {
    if (!Object.values(MODES).includes(MODES.SYNCHRONIZED)) throw new Error("Temporal mode invariant failed");
    const epoch = iso(referenceEpoch), eph = global.PCSDeepSpaceEphemeris;
    if (!eph) return refusal("TEMPORAL ENGINE UNAVAILABLE", { bodyId, referenceEpoch:epoch });
    const solution = eph.createDisplaySolution(epoch);
    if (!solution?.authoritative) return refusal("NOT SYNCHRONIZABLE FROM AVAILABLE DATA", { bodyId, referenceEpoch:epoch });
    const state = eph.getStateFromSolution(solution, bodyId, epoch);
    if (!state?.positionAu || (bodyId !== "sun" && !state.velocityAuPerDay)) return refusal("NOT SYNCHRONIZABLE FROM AVAILABLE DATA", { bodyId, referenceEpoch:epoch });
    return Object.freeze({
      available:true, objectId:bodyId, classification:CLASSIFICATIONS.READY, timeMode:MODES.SYNCHRONIZED,
      catalogEpoch:null, observationEpoch:null, sourceEpoch:null, arrivalEpoch:null,
      referenceEpoch:epoch, timeStandard:solution.ephemerisTimeScale || "TDB",
      frame:state.coordinateFrame, positionAu:cloneVector(state.positionAu), velocityAuPerDay:cloneVector(state.velocityAuPerDay),
      provenance:Object.freeze({ source:state.source, solutionId:state.solutionId, sourceEpochTdb:state.sourceEpochTdb || null }),
      fidelity:state.dataStatus, synchronizationStatus:"SYNCHRONIZED TO COMMON REFERENCE EPOCH",
      timeSemantics:"Geometric ephemeris state at common reference epoch; not a received signal and not a future prediction.",
      sourceState:immutableSourceState(state)
    });
  }
  function observedArrivalState(bodyId, observerId, arrivalEpoch) {
    const arrival = iso(arrivalEpoch), eph = global.PCSDeepSpaceEphemeris;
    if (!eph) return refusal("TEMPORAL ENGINE UNAVAILABLE", { bodyId, observerId, arrivalEpoch:arrival });
    const observer = synchronizedSolarState(observerId, arrival);
    if (!observer.available) return refusal(observer.synchronizationStatus, { bodyId, observerId, arrivalEpoch:arrival });
    let sourceEpochMs = Date.parse(arrival), source = null, lightTimeSeconds = null;
    for (let iteration=0; iteration<8; iteration+=1) {
      source = synchronizedSolarState(bodyId, new Date(sourceEpochMs));
      if (!source.available) return refusal(source.synchronizationStatus, { bodyId, observerId, arrivalEpoch:arrival });
      const distanceAu = Math.hypot(...source.positionAu.map((value,index)=>value-observer.positionAu[index]));
      lightTimeSeconds = distanceAu * AU_KM / C_KM_S;
      const next = Date.parse(arrival) - lightTimeSeconds * 1000;
      if (Math.abs(next-sourceEpochMs) < 0.001) { sourceEpochMs=next; break; }
      sourceEpochMs=next;
    }
    const sourceEpoch = new Date(sourceEpochMs).toISOString();
    return Object.freeze({
      available:true, objectId:bodyId, observerId, classification:CLASSIFICATIONS.READY, timeMode:MODES.OBSERVED,
      catalogEpoch:null, observationEpoch:arrival, sourceEpoch, arrivalEpoch:arrival, referenceEpoch:null,
      timeStandard:"UTC display; state interpolation in TDB", frame:source.frame,
      positionAu:source.positionAu, velocityAuPerDay:source.velocityAuPerDay,
      observerPositionAu:observer.positionAu, lightTravelTimeSeconds:lightTimeSeconds,
      provenance:source.provenance, fidelity:source.fidelity,
      synchronizationStatus:"PAST-LIGHT-CONE ARRIVAL STATE",
      timeSemantics:"Source state is evaluated at retarded emission time for a signal arriving at the observer epoch.",
      sourceState:source.sourceState
    });
  }
  function transformLinear(record, referenceEpoch) {
    const epoch=iso(referenceEpoch);
    if (!record?.position || !record?.velocity || !record?.referenceEpoch || !record?.frame) return refusal("NOT SYNCHRONIZABLE FROM AVAILABLE DATA", { referenceEpoch:epoch });
    const sourceEpoch=iso(record.referenceEpoch), dtDays=(Date.parse(epoch)-Date.parse(sourceEpoch))/86400000;
    return Object.freeze({ available:true, timeMode:MODES.SYNCHRONIZED, referenceEpoch:epoch, sourceEpoch,
      frame:record.frame, position:Object.freeze(record.position.map((v,i)=>Number(v)+Number(record.velocity[i])*dtDays)),
      velocity:Object.freeze(record.velocity.map(Number)), synchronizationStatus:"SYNCHRONIZED TO COMMON REFERENCE EPOCH",
      sourceState:Object.freeze({ position:Object.freeze(record.position.map(Number)), velocity:Object.freeze(record.velocity.map(Number)), referenceEpoch:sourceEpoch, frame:record.frame }) });
  }
  function derive(request={}) {
    if (request.mode === "FUTURE" || request.prediction === true) return refusal("FUTURE PREDICTION UNAVAILABLE IN PHASE 1");
    if (request.mode === MODES.OBSERVED) return observedArrivalState(request.objectId, request.observerId || "earth", request.arrivalEpoch || request.epoch);
    if (request.mode === MODES.SYNCHRONIZED) return synchronizedSolarState(request.objectId, request.referenceEpoch || request.epoch);
    return refusal("UNSUPPORTED TIME MODE");
  }

  global.PCSDeepSpaceTemporalState = Object.freeze({ AU_KM, C_KM_S, DAY_SECONDS, MODES, CLASSIFICATIONS,
    immutableSourceState, synchronizedSolarState, observedArrivalState, transformLinear, derive });
})(window);
