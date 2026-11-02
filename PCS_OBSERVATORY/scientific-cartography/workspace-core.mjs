const HALLEY_ID="sbdb:1000036";
const HALE_BOPP_ID="sbdb:1000132";
const LANIAKEA_ID="pcs:watershed:laniakea";

export const SUPPORTED_CONTEXTS=Object.freeze({
  [HALLEY_ID]:Object.freeze({objectId:HALLEY_ID,trackAContext:"solar",productId:"pcs-cartography:composite:halley-showers:phase-1",frame:"HELIOCENTRIC_ECLIPTIC_J2000",epoch:"2026-09-07T00:00:00.000Z",sources:Object.freeze(["NASA/JPL Horizons","NASA/JPL SBDB","IMO 2026"])}),
  [HALE_BOPP_ID]:Object.freeze({objectId:HALE_BOPP_ID,trackAContext:"solar",productId:"pcs-cartography:c-1995-o1-hale-bopp:solar-system-context:sequence-32:v1",frame:"HELIOCENTRIC_ECLIPTIC_J2000",epoch:"2026-09-07T00:00:00.000Z",sources:Object.freeze(["NASA/JPL Horizons","NASA/JPL SBDB"])}),
  [LANIAKEA_ID]:Object.freeze({objectId:LANIAKEA_ID,trackAContext:"laniakea",productId:"pcs-cartography:sequence:laniakea-diagnostic-8",frame:"SUPERGALACTIC_CARTESIAN",epoch:"SOURCE_SNAPSHOT",sources:Object.freeze(["Cosmicflows-4"]),diagnostic:true}),
});

const text=value=>String(value??"").trim();
const safeRelativeReturn=value=>{
  const candidate=text(value);
  if(!candidate)return "../";
  if(candidate.startsWith("../")||candidate.startsWith("./")||candidate.startsWith("?"))return candidate;
  return "../";
};

export function readBridgeContext(search=""){
  const params=new URLSearchParams(String(search).replace(/^\?/,""));
  const objectId=text(params.get("object"));
  const supported=SUPPORTED_CONTEXTS[objectId]||null;
  if(!objectId)return Object.freeze({state:"NO_SELECTION",objectId:null,supported:null,returnHref:safeRelativeReturn(params.get("return"))});
  if(!supported)return Object.freeze({state:"NO_COMPATIBLE_LAYER",objectId,supported:null,returnHref:safeRelativeReturn(params.get("return"))});
  const requestedFrame=text(params.get("frame")),requestedEpoch=text(params.get("epoch")),requestedSource=text(params.get("source"));
  const frameCompatible=!requestedFrame||requestedFrame===supported.frame;
  const sourceCompatible=!requestedSource||supported.sources.includes(requestedSource);
  return Object.freeze({
    state:frameCompatible&&sourceCompatible?"COMPATIBLE":"CONTEXT_MISMATCH",
    objectId,
    supported,
    requestedFrame:requestedFrame||null,
    requestedEpoch:requestedEpoch||null,
    requestedSource:requestedSource||null,
    frameCompatible,
    sourceCompatible,
    returnHref:safeRelativeReturn(params.get("return")),
  });
}

export function productMatches(product,filters={}){
  const wanted=Object.fromEntries(Object.entries(filters).map(([key,value])=>[key,text(value)]));
  if(wanted.object&&wanted.object!=="ALL"&&product.objectId!==wanted.object)return false;
  if(wanted.source&&wanted.source!=="ALL"&&!product.sourceDatasets?.includes(wanted.source))return false;
  if(wanted.type&&wanted.type!=="ALL"&&product.productType!==wanted.type)return false;
  if(wanted.fidelity&&wanted.fidelity!=="ALL"&&product.scientificFidelity!==wanted.fidelity)return false;
  if(wanted.scale&&wanted.scale!=="ALL"&&product.physicalScale!==wanted.scale)return false;
  return true;
}

export function trackAReturnHref(context){
  const selected=context?.supported;
  if(!selected)return context?.returnHref||"../";
  const params=new URLSearchParams({cartographyReturn:"1",context:selected.trackAContext,object:selected.objectId});
  if(context.requestedEpoch)params.set("epoch",context.requestedEpoch);
  return `../?${params.toString()}`;
}
