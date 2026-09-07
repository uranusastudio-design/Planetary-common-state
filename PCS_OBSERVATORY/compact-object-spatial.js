(function exposeCompactObjectSpatial(global){
  "use strict";

  const FIDELITY=Object.freeze({
    OBSERVED:"POSITION_3D_OBSERVED",
    OBSERVATION_DERIVED:"POSITION_3D_OBSERVATION_DERIVED",
    MODEL_DERIVED:"POSITION_3D_MODEL_DERIVED",
    ANGULAR_ONLY:"POSITION_ANGULAR_ONLY",
    LOCALIZATION_REGION:"POSITION_LOCALIZATION_REGION",
    UNKNOWN:"POSITION_UNKNOWN",
  });
  const MODES=Object.freeze({PHYSICAL:"PHYSICAL_3D",ANGULAR:"ANGULAR_SKY"});
  const finite=value=>value!==null&&value!==""&&value!==undefined&&Number.isFinite(Number(value));
  const text=record=>[record?.canonicalName,...(record?.aliases||[]),record?.assocObject||""].join(" ");
  const explicitMagellanic=record=>/EXGAL:(?:LMC|SMC)\b/i.test(record?.assocObject||"")||/^SN\s*1987A$/i.test(record?.canonicalName||"");
  const explicitGalacticCenter=record=>/(?:Sagittarius\s*A\*|Sgr\s*A\*|Galactic\s+Center)/i.test(text(record));

  function classify(record){
    const hasDirection=finite(record?.raDeg)&&finite(record?.decDeg),hasDistance=finite(record?.distanceKpc);
    if(!hasDirection)return Object.freeze({positionFidelity:FIDELITY.UNKNOWN,distanceMethod:record?.distanceMethod||null,distanceApplied:false,reason:"sky-direction-unavailable"});
    if(record?.sourceType==="PULSAR"&&hasDistance&&record.distanceMethod==="DM_BASED")return Object.freeze({positionFidelity:FIDELITY.MODEL_DERIVED,distanceMethod:"DM MODEL",distanceApplied:true,reason:"atnf-dm-distance"});
    if(record?.sourceType==="PULSAR"&&hasDistance&&record.distanceMethod==="LITERATURE")return Object.freeze({positionFidelity:FIDELITY.UNKNOWN,distanceMethod:"METHOD_UNRESOLVED",distanceApplied:false,reason:"literature-distance-method-not-machine-readable"});
    if(record?.sourceType==="GW_EVENT")return Object.freeze({positionFidelity:FIDELITY.LOCALIZATION_REGION,distanceMethod:null,distanceApplied:false,reason:"sky-probability-region"});
    return Object.freeze({positionFidelity:FIDELITY.ANGULAR_ONLY,distanceMethod:null,distanceApplied:false,reason:hasDistance?"distance-method-unsupported":"distance-unavailable"});
  }

  function membership(record,classification=classify(record)){
    if(explicitGalacticCenter(record))return Object.freeze({physicalScale:"GALACTIC_CENTER",method:"EXPLICIT_ASSOCIATION"});
    if(explicitMagellanic(record))return Object.freeze({physicalScale:"MAGELLANIC_SYSTEM",method:"EXPLICIT_ASSOCIATION"});
    if(record?.sourceType==="PULSAR"&&classification.distanceApplied&&finite(record.distanceKpc)&&Number(record.distanceKpc)<=30)return Object.freeze({physicalScale:"MILKY_WAY",method:"DISTANCE_BOUNDED_GALACTIC_CONTEXT"});
    if(record?.sourceType==="SUPERNOVA"&&finite(record.redshift))return Object.freeze({physicalScale:"OBSERVABLE_UNIVERSE",method:"REDSHIFT_OUTWARD_ONLY"});
    return Object.freeze({physicalScale:null,method:"MEMBERSHIP_UNRESOLVED"});
  }

  function enrich(record,source=null){const position=classify(record),where=membership(record,position);return Object.freeze({...record,_pcsObservationSource:record._pcsObservationSource||source,_pcsSpatial:Object.freeze({...position,physicalScale:where.physicalScale,membershipMethod:where.method})});}
  const mergeKey=value=>String(value||"").trim().toUpperCase().replaceAll(" ","");
  function canonicalize(entries){
    const output=[],byId=new Map(),authoritative=new Map();let duplicatesSuppressed=0;
    for(const entry of entries){const record=enrich(entry.record,entry.record?._pcsObservationSource),id=record.id||record.canonicalName;if(byId.has(id)){duplicatesSuppressed++;continue;}const keys=[record.canonicalName,...(record.aliases||[])].map(mergeKey).filter(key=>/^(?:PSR[JB]?|SN|SGR|AXJ|CXOU|1E|1H|2S|3A|4U|XTE|SAX|IGR)[A-Z0-9+.-]+$/.test(key));const match=keys.map(key=>authoritative.get(key)).find(Boolean);if(match&&match.record.sourceType===record.sourceType){match.record=Object.freeze({...match.record,aliases:Object.freeze([...new Set([...(match.record.aliases||[]),...(record.aliases||[])])]),_pcsSourceRecords:Object.freeze([...(match.record._pcsSourceRecords||[match.record]),record])});duplicatesSuppressed++;continue;}const item={...entry,record:Object.freeze({...record,_pcsSourceRecords:Object.freeze([record])})};output.push(item);byId.set(id,item);for(const key of keys)if(!authoritative.has(key))authoritative.set(key,item);}
    return Object.freeze({entries:Object.freeze(output),duplicatesSuppressed,sourceRecords:entries.length,canonicalObjects:output.length});
  }

  function physicalPosition(record,phase3,mode="exhibition"){
    if(record?._pcsSpatial?.distanceApplied!==true||!finite(record.distanceKpc))return null;
    const heliocentric=phase3.icrsToHeliocentricGalactic(Number(record.raDeg),Number(record.decDeg),Number(record.distanceKpc));
    const galactocentric=phase3.heliocentricGalacticToGalactocentric(heliocentric);
    return Object.freeze({heliocentricGalacticCartesianKpc:Object.freeze(heliocentric),galactocentricCartesianKpc:Object.freeze(galactocentric),displayCartesian:Object.freeze(phase3.scenePosition(galactocentric,mode,"milky-way"))});
  }
  function angularPosition(record,phase3,mode="exhibition",angularSkyDisplayRadiusKpc=4){
    if(!finite(record?.raDeg)||!finite(record?.decDeg))return null;
    const direction=phase3.icrsToHeliocentricGalactic(Number(record.raDeg),Number(record.decDeg),1),sun=phase3.scenePosition(phase3.FRAME.sun,mode,"milky-way"),radius=phase3.sceneRadiusKpc(angularSkyDisplayRadiusKpc,mode,"milky-way");
    return Object.freeze({galacticDirection:Object.freeze(direction),observerDisplayOrigin:Object.freeze(sun),angularSkyDisplayRadius:radius,displayCartesian:Object.freeze(direction.map((value,index)=>sun[index]+value*radius))});
  }
  const matchesWhere=(record,scaleId)=>record?._pcsSpatial?.physicalScale===scaleId;
  function select(entries,{scaleId,positionMode}){return entries.filter(entry=>{const record=entry.record,spatial=record._pcsSpatial;if(positionMode===MODES.PHYSICAL)return spatial.distanceApplied&&matchesWhere(record,scaleId);if(![FIDELITY.ANGULAR_ONLY,FIDELITY.UNKNOWN,FIDELITY.LOCALIZATION_REGION].includes(spatial.positionFidelity))return false;if(record.sourceType==="SUPERNOVA"||scaleId==="MAGELLANIC_SYSTEM"||scaleId==="GALACTIC_CENTER")return matchesWhere(record,scaleId);return spatial.physicalScale==null||matchesWhere(record,scaleId);});}

  global.PCSCompactObjectSpatial=Object.freeze({FIDELITY,MODES,finite,classify,membership,enrich,canonicalize,physicalPosition,angularPosition,matchesWhere,select,explicitMagellanic,explicitGalacticCenter});
})(typeof window==="undefined"?globalThis:window);
