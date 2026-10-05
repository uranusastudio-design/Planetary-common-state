(function exposeDeepSpaceTemporalEvolution(global) {
  "use strict";

  const CLASSES = Object.freeze({
    EPHEMERIS_PROPAGATED:"EPHEMERIS_PROPAGATED",
    MEASURED_KINEMATIC:"MEASURED_KINEMATIC",
    MODEL_EVOLVED:"MODEL_EVOLVED",
    STATIC_REFERENCE:"STATIC_REFERENCE",
    PAST_LIGHT_CONE_ONLY:"PAST_LIGHT_CONE_ONLY",
    INSUFFICIENT_TEMPORAL_DATA:"INSUFFICIENT_TEMPORAL_DATA",
    UNKNOWN:"UNKNOWN"
  });
  const MODES = Object.freeze({ OBSERVED:"OBSERVED", SYNCHRONIZED:"SYNCHRONIZED", EVOLVED:"EVOLVED" });
  const MAJOR = new Set(["sun","mercury","venus","earth","moon","mars","jupiter","saturn","uranus","neptune"]);
  const PROMOTED_DWARFS = new Set(["sbdb:20000001","sbdb:20134340","sbdb:20136199","sbdb:20136108","sbdb:20136472"]);
  const STATIC_FAMILIES = new Set(["MILKY_WAY_RECONSTRUCTION","LANIAKEA","LOCAL_COSMIC_WEB"]);
  const LIGHT_CONE_FAMILIES = new Set(["COSMIC_WEB","PLANCK","OBSERVABLE_UNIVERSE"]);
  const INSUFFICIENT_FAMILIES = new Set(["NEARBY_STARS","LOCAL_GROUP","GALAXY_GROUPS","VIRGO_CLUSTER"]);

  function iso(value) {
    const date=value instanceof Date?new Date(value.getTime()):new Date(value);
    if(!Number.isFinite(date.getTime())) throw new TypeError("A valid epoch is required");
    return date.toISOString();
  }
  function clone(values){return Object.freeze(values.map(Number));}
  function refusal(reason, extra={}){return Object.freeze({available:false,status:reason,...extra});}
  function classify(product={}) {
    const objectId=String(product.objectId||"").toLowerCase(),family=String(product.family||"").toUpperCase();
    if(MAJOR.has(objectId)) return CLASSES.EPHEMERIS_PROPAGATED;
    if(objectId.startsWith("interstellar:")||PROMOTED_DWARFS.has(objectId)) return CLASSES.EPHEMERIS_PROPAGATED;
    if(objectId.startsWith("sbdb:")||family==="SMALL_BODY") return CLASSES.MODEL_EVOLVED;
    if(STATIC_FAMILIES.has(family)) return CLASSES.STATIC_REFERENCE;
    if(LIGHT_CONE_FAMILIES.has(family)) return CLASSES.PAST_LIGHT_CONE_ONLY;
    if(INSUFFICIENT_FAMILIES.has(family)) return CLASSES.INSUFFICIENT_TEMPORAL_DATA;
    return CLASSES.UNKNOWN;
  }
  function authoritativeDomain(){
    const coverage=global.PCSSolarSystemMajorBodyDataset?.coverage;
    return coverage?Object.freeze({start:iso(coverage.start),end:iso(coverage.end),source:global.PCSSolarSystemMajorBodyDataset.datasetId}):null;
  }
  function inDomain(epoch,domain){const time=Date.parse(epoch);return domain&&time>=Date.parse(domain.start)&&time<=Date.parse(domain.end);}
  function majorState(objectId,epoch){
    const at=iso(epoch),classification=classify({objectId}),domain=authoritativeDomain();
    if(!inDomain(at,domain)) return refusal("OUTSIDE VALIDATED TEMPORAL DOMAIN",{objectId,epoch:at,classification,validatedDomain:domain});
    const ephemeris=global.PCSDeepSpaceEphemeris,solution=objectId==="sun"?ephemeris?.createDisplaySolution(at):ephemeris?.createDisplaySolution(at,[objectId]);
    if(!solution?.authoritative) return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{objectId,epoch:at,classification,validatedDomain:domain});
    const raw=ephemeris.getStateFromSolution(solution,objectId,at);
    if(!raw?.positionAu) return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{objectId,epoch:at,classification,validatedDomain:domain});
    const velocity=raw.velocityAuPerDay||(objectId==="sun"?[0,0,0]:null);
    if(!velocity) return refusal("INSUFFICIENT TEMPORAL DATA",{objectId,epoch:at,classification,validatedDomain:domain});
    return Object.freeze({available:true,objectId,epoch:at,timeMode:MODES.EVOLVED,classification,
      frame:raw.coordinateFrame,timeStandard:solution.ephemerisTimeScale||"TDB",positionAu:clone(raw.positionAu),velocityAuPerDay:clone(velocity),
      fidelity:raw.dataStatus,provenance:Object.freeze({source:raw.source,solutionId:raw.solutionId,sourceEpochTdb:raw.sourceEpochTdb||null,method:solution.positionMode}),
      validatedDomain:domain,status:"SUPPORTED PHYSICAL STATE AT SCIENTIFIC EPOCH"});
  }
  function interstellarState(objectId,epoch){const id=objectId.slice("interstellar:".length),api=global.PCSInterstellarObjects,record=api?.dataset?.records?.find(item=>String(item.id).toLowerCase()===id);if(!record)return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{objectId,classification:CLASSES.EPHEMERIS_PROPAGATED});const raw=api.stateAt(record,epoch);if(!raw)return refusal("OUTSIDE VALIDATED TEMPORAL DOMAIN",{objectId,classification:CLASSES.EPHEMERIS_PROPAGATED});return Object.freeze({available:true,objectId,epoch:raw.epoch,timeMode:MODES.EVOLVED,classification:CLASSES.EPHEMERIS_PROPAGATED,frame:raw.coordinateFrame,timeStandard:"TDB",positionAu:clone(raw.positionAu),velocityAuPerDay:clone(raw.velocityAuPerDay),fidelity:raw.dataStatus,provenance:Object.freeze({source:raw.source,solutionId:raw.catalogEphemeris,sourceEpochTdb:null,method:raw.positionMode}),status:"SUPPORTED PHYSICAL STATE AT SCIENTIFIC EPOCH"});}
  function smallBodyState(objectId,epoch){const spkid=objectId.slice("sbdb:".length),api=global.PCSSmallBodies,groups=api?.dataset?[api.dataset.dwarfPlanets,api.dataset.mainBelt?.records]:[],record=groups.flat().find(item=>String(item?.spkid)===spkid),classification=classify({objectId});if(!record)return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{objectId,classification});const raw=api.stateAt(record,epoch);if(!raw)return refusal("OUTSIDE VALIDATED TEMPORAL DOMAIN",{objectId,classification});return Object.freeze({available:true,objectId,epoch:raw.epoch,timeMode:MODES.EVOLVED,classification,frame:raw.coordinateFrame,timeStandard:"TDB",positionAu:clone(raw.positionAu),velocityAuPerDay:raw.velocityAuPerDay?clone(raw.velocityAuPerDay):null,fidelity:raw.dataStatus,provenance:Object.freeze({source:raw.source,solutionId:raw.catalogEphemeris,sourceEpochTdb:String(raw.solutionEpochJdTdb),method:raw.positionMode}),status:classification===CLASSES.EPHEMERIS_PROPAGATED?"SUPPORTED PHYSICAL STATE AT SCIENTIFIC EPOCH":"SUPPORTED MODEL STATE AT SCIENTIFIC EPOCH"});}
  function stateAt(request={}){
    const classification=classify(request),objectId=String(request.objectId||"").toLowerCase();
    if(classification===CLASSES.EPHEMERIS_PROPAGATED&&MAJOR.has(objectId)) return majorState(objectId,request.epoch);
    if(classification===CLASSES.EPHEMERIS_PROPAGATED&&objectId.startsWith("interstellar:")) return interstellarState(objectId,request.epoch);
    if(objectId.startsWith("sbdb:")&&(classification===CLASSES.EPHEMERIS_PROPAGATED||classification===CLASSES.MODEL_EVOLVED)) return smallBodyState(objectId,request.epoch);
    if(classification===CLASSES.STATIC_REFERENCE) return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{classification,geometryMotion:false});
    if(classification===CLASSES.PAST_LIGHT_CONE_ONLY) return refusal("PAST LIGHT CONE ONLY",{classification,geometryMotion:false});
    if(classification===CLASSES.INSUFFICIENT_TEMPORAL_DATA) return refusal("INSUFFICIENT TEMPORAL DATA",{classification,geometryMotion:false});
    if(classification===CLASSES.UNKNOWN) return refusal("UNKNOWN",{classification,geometryMotion:false});
    return refusal("TEMPORAL EVOLUTION UNAVAILABLE",{classification,geometryMotion:false});
  }
  function trajectory(request={}){
    const start=iso(request.startEpoch),end=iso(request.endEpoch),count=Math.max(2,Math.min(2048,Math.trunc(Number(request.samples)||64)));
    if(Date.parse(end)<Date.parse(start)) return refusal("INVALID TEMPORAL DOMAIN",{startEpoch:start,endEpoch:end});
    const states=[];
    for(let index=0;index<count;index+=1){const fraction=index/(count-1),epoch=new Date(Date.parse(start)+(Date.parse(end)-Date.parse(start))*fraction).toISOString(),state=stateAt({...request,epoch});if(!state.available)return state;states.push(state);}
    const first=states[0];
    return Object.freeze({available:true,objectId:request.objectId,classification:first.classification,startEpoch:start,endEpoch:end,frame:first.frame,timeStandard:first.timeStandard,
      sampleCount:states.length,samples:Object.freeze(states),provenance:Object.freeze({source:first.provenance.source,solutionId:first.provenance.solutionId,method:first.provenance.method,fidelity:first.fidelity}),
      status:"DERIVED TRAJECTORY — CANONICAL SOURCE STATE UNCHANGED"});
  }
  function displacement(a,b){if(!a?.available||!b?.available)return null;return Object.freeze(b.positionAu.map((value,index)=>value-a.positionAu[index]));}

  global.PCSDeepSpaceTemporalEvolution=Object.freeze({version:"phase-2",CLASSES,MODES,classify,authoritativeDomain,stateAt,trajectory,displacement});
})(window);
