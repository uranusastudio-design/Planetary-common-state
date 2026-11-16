#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import vm from "node:vm";

const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),"../..");
const RAW=path.join(ROOT,"assets/deep-space/canonical-search/raw");
const OUT=path.join(ROOT,"assets/deep-space/canonical-search/derived");
const GENERATED_AT=process.env.SOURCE_DATE_EPOCH
  ? new Date(Number(process.env.SOURCE_DATE_EPOCH)*1000).toISOString()
  : "2026-11-16T00:00:00.000Z";
const readJson=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),"utf8"));
const number=v=>v==null||String(v).trim()===""||!Number.isFinite(Number(v))?null:Number(v);
const unique=values=>[...new Set(values.filter(Boolean).map(v=>String(v).trim()).filter(Boolean))];
const token=v=>String(v||"").normalize("NFKD").toLowerCase().replace(/[‐‑‒–—−]/g,"-").replace(/[^a-z0-9]+/g,"");
const checksums=new Map();
const checksum=p=>{if(!checksums.has(p))checksums.set(p,crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"));return checksums.get(p);};
const record=(r)=>({
  pcsObjectId:r.pcsObjectId,canonicalName:r.canonicalName,aliases:unique(r.aliases||[]),
  objectClass:r.objectClass,objectSubclass:r.objectSubclass||null,raDeg:number(r.raDeg),decDeg:number(r.decDeg),
  distance:number(r.distance),distanceUncertainty:number(r.distanceUncertainty),distanceUnit:r.distanceUnit||null,distanceMethod:r.distanceMethod||null,
  redshift:number(r.redshift),redshiftUncertainty:number(r.redshiftUncertainty),hostObjectId:r.hostObjectId||null,parentStructureId:r.parentStructureId||null,
  physicalScale:r.physicalScale||null,sourceRecords:r.sourceRecords||[],observationSources:unique(r.observationSources||[]),
  positionPrecision:r.positionPrecision||null,positionFidelity:r.positionFidelity||null,provenance:r.provenance||[],references:unique(r.references||[]),
  searchTokens:unique([r.canonicalName,...(r.aliases||[]),...(r.searchTokens||[])].flatMap(v=>[v,token(v)])),
  identityStatus:r.identityStatus||"CANONICAL",focusCapability:r.focusCapability||((number(r.raDeg)!=null&&number(r.decDeg)!=null)?"FOCUS_READY":"FOCUS_DATA_NOT_YET_DEPLOYED"),
  rendererPresent:Boolean(r.rendererPresent),sourceFamily:r.sourceFamily||null
});

function harris(){
  const p=path.join(RAW,"heasarc_globclust.tdat.gz");
  const text=zlib.gunzipSync(fs.readFileSync(p)).toString("utf8");
  const expandedAliases={"NGC 104":["47 Tucanae"]};
  return text.split(/\r?\n/).filter(line=>line&&!line.startsWith("<")&&!line.startsWith("#")&&!line.includes(" = ")).map(line=>line.split("|")).filter(v=>v.length>20).map(v=>{
    const name=v[0].trim(),alt=v[1].trim();
    return record({pcsObjectId:`pcs:globular-cluster:${token(name)}`,canonicalName:alt||name,aliases:[name,alt,...(expandedAliases[name]||[])],objectClass:"GLOBULAR_CLUSTER",objectSubclass:"MILKY_WAY_GLOBULAR_CLUSTER",raDeg:v[2],decDeg:v[3],distance:v[6],distanceUnit:"kpc",distanceMethod:"Harris heliocentric distance",parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"HARRIS",sourceRecords:[{catalog:"HARRIS_2010",sourceRecordId:name,metallicity:number(v[11]),galactocentricDistanceKpc:number(v[7]),galactocentricCartesianKpc:{x:number(v[8]),y:number(v[9]),z:number(v[10])}}],observationSources:["HARRIS"],positionPrecision:"CATALOG",positionFidelity:"OBSERVATION_DERIVED",provenance:[{source:"Harris 1996 (2010 edition)",snapshot:"HEASARC GLOBCLUST",sha256:checksum(p)},{source:"IAU constellation-name expansion",aliasExpansion:expandedAliases[name]||[]}],references:["1996AJ....112.1487H","2010arXiv1012.3224H"],rendererPresent:false});
  });
}

function openClusters(){
  const p=path.join(RAW,"cantat-gaudin-2020-table1.dat");
  return fs.readFileSync(p,"utf8").split(/\r?\n/).filter(Boolean).map(line=>({line, v:[line.slice(0,17).trim(),line.slice(18,25).trim(),line.slice(26,33).trim(),line.slice(34,41).trim(),line.slice(42,49).trim(),line.slice(50,55).trim(),line.slice(56,60).trim(),line.slice(61,68).trim(),line.slice(68,75).trim(),line.slice(76,83).trim(),line.slice(84,90).trim(),line.slice(91,97).trim(),line.slice(98,103).trim(),line.slice(104,118).trim(),line.slice(119,123).trim(),line.slice(124,129).trim(),line.slice(130,135).trim(),line.slice(136,142).trim(),line.slice(143,150).trim(),line.slice(151,158).trim(),line.slice(159,165).trim(),line.slice(166,172).trim()]})).map(({v})=>record({pcsObjectId:`pcs:open-cluster:${token(v[0])}`,canonicalName:v[0].replaceAll("_"," "),aliases:[v[0]],objectClass:"OPEN_CLUSTER",objectSubclass:"GAIA_DR2_OPEN_CLUSTER",raDeg:v[1],decDeg:v[2],distance:v[17],distanceUnit:"pc",distanceMethod:number(v[17])==null?null:"ANN distance modulus converted to parsecs",parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"CANTAT_GAUDIN_2020",sourceRecords:[{catalog:"J/A+A/640/A1",sourceRecordId:v[0],galacticLonDeg:number(v[3]),galacticLatDeg:number(v[4]),halfMemberRadiusDeg:number(v[5]),highProbabilityMemberCount:number(v[6]),parallaxMas:number(v[11]),parallaxScatterMas:number(v[12]),parameterFlag:v[13]||null,ageLogYears:number(v[14]),extinctionAvMag:number(v[15]),distanceModulusMag:number(v[16]),galactocentricDistancePc:number(v[21])}],observationSources:["GAIA_DR2"],positionPrecision:"CATALOG_MEAN",positionFidelity:"OBSERVATION_DERIVED",provenance:[{source:"Cantat-Gaudin et al. 2020",catalog:"J/A+A/640/A1",sha256:checksum(p)}],references:["2020A&A...640A...1C"],rendererPresent:false}));
}

const OPENNGC_TYPES={"*Ass":"STELLAR_ASSOCIATION",G:"GALAXY",GPair:"GALAXY_GROUP",GTrpl:"GALAXY_GROUP",GGroup:"GALAXY_GROUP",Cl:"OPEN_CLUSTER",OCl:"OPEN_CLUSTER",GCl:"GLOBULAR_CLUSTER",PN:"PLANETARY_NEBULA",HII:"HII_REGION","Cl+N":"HII_REGION",SNR:"SUPERNOVA_REMNANT",RfN:"REFLECTION_NEBULA",EmN:"EMISSION_NEBULA",DrkN:"DARK_NEBULA",Neb:"NEBULA",Nova:"NOVA","**":"STAR",Other:"OTHER"};
const openNgcDuplicateStats={rows:0,resolved:0,unresolved:0};
const openNgcNonMergingAliasTokens=new Map();
function sexa(value,isRa){const m=String(value||"").match(/^([+-]?\d+):(\d+):(\d+(?:\.\d+)?)$/);if(!m)return null;const sign=m[1].startsWith("-")?-1:1;const n=Math.abs(Number(m[1]))+Number(m[2])/60+Number(m[3])/3600;return sign*n*(isRa?15:1);}
function parseCsv(line){const out=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){cur+='"';i++;}else quoted=!quoted;}else if(c===';'&&!quoted){out.push(cur);cur="";}else cur+=c;}out.push(cur);return out;}
function openNgc(){
  const files=["openngc-NGC.csv","openngc-addendum.csv"], rows=[],duplicates=[];
  for(const file of files){const p=path.join(RAW,file),lines=fs.readFileSync(p,"utf8").split(/\r?\n/).filter(Boolean),headers=parseCsv(lines.shift());for(const line of lines){const v=parseCsv(line),o=Object.fromEntries(headers.map((h,i)=>[h,v[i]||""]));if(o.Type==="Dup"){duplicates.push({o,file,sha256:checksum(p)});continue;}const cls=OPENNGC_TYPES[o.Type]||"OTHER";const aliases=unique([o.Name,o.M&&`M ${Number(o.M)}`,o.NGC&&`NGC ${Number(o.NGC)}`,o.IC&&`IC ${Number(o.IC)}`,...String(o["Common names"]||"").split(","),...String(o.Identifiers||"").split(",")]);rows.push(record({pcsObjectId:`pcs:openngc:${token(o.Name)}`,canonicalName:o.Name.replace(/^(NGC|IC)(\d+)/,"$1 $2"),aliases,objectClass:cls,objectSubclass:o.Type||null,raDeg:sexa(o.RA,true),decDeg:sexa(o.Dec,false),redshift:o.Redshift,physicalScale:cls==="STELLAR_ASSOCIATION"?null:["OPEN_CLUSTER","GLOBULAR_CLUSTER","PLANETARY_NEBULA","HII_REGION","SUPERNOVA_REMNANT","REFLECTION_NEBULA","EMISSION_NEBULA","DARK_NEBULA","NEBULA","STAR"].includes(cls)?"MILKY_WAY":"COSMIC_WEB",sourceFamily:"OPENNGC",sourceRecords:[{catalog:"OPENNGC",sourceRecordId:o.Name,ngc:o.NGC||null,ic:o.IC||null,messier:o.M||null,sourceType:o.Type||null,angularExtent:{majorArcmin:number(o.MajAx),minorArcmin:number(o.MinAx),positionAngleDeg:number(o.PosAng),definition:"Catalog angular axes, not a physical boundary or 3D shape",columnSources:o.Sources||null}}],observationSources:["OPENNGC"],positionPrecision:"CATALOG",positionFidelity:"CATALOG_INTEGRATION",provenance:[{source:"OpenNGC",commit:"da90466031b0372c896588b85be6016c617e205b",license:"CC-BY-SA-4.0",sha256:checksum(p)}],references:["https://github.com/mattiaverga/OpenNGC"],rendererPresent:false}));}}
  const byAlias=new Map();for(const row of rows)for(const alias of [row.canonicalName,...row.aliases]){const key=token(alias);if(!byAlias.has(key))byAlias.set(key,[]);byAlias.get(key).push(row);}
  openNgcDuplicateStats.rows=duplicates.length;
  for(const {o,file,sha256} of duplicates){const targetKeys=unique([o.M&&`m${Number(o.M)}`,o.NGC&&`ngc${Number(o.NGC)}`,o.IC&&`ic${Number(o.IC)}`].map(token)),targets=unique(targetKeys.flatMap(key=>(byAlias.get(key)||[]).map(row=>row.pcsObjectId))).map(id=>rows.find(row=>row.pcsObjectId===id));if(targets.length!==1){openNgcDuplicateStats.unresolved++;continue;}const target=targets[0],duplicateAliases=unique([o.Name,...String(o["Common names"]||"").split(","),...String(o.Identifiers||"").split(",")]),existingTokens=new Set([target.canonicalName,...target.aliases].map(token));target.aliases=unique([...target.aliases,...duplicateAliases]);target.searchTokens=unique([...target.searchTokens,...target.aliases.flatMap(alias=>[alias,token(alias)])]);const searchOnlyTokens=duplicateAliases.map(token).filter(aliasToken=>aliasToken&&!existingTokens.has(aliasToken)),excluded=openNgcNonMergingAliasTokens.get(target.pcsObjectId)||new Set();for(const aliasToken of searchOnlyTokens)excluded.add(aliasToken);if(excluded.size)openNgcNonMergingAliasTokens.set(target.pcsObjectId,excluded);target.sourceRecords.push({catalog:"OPENNGC",sourceRecordId:o.Name,sourceType:"Dup",duplicateTarget:{messier:o.M||null,ngc:o.NGC||null,ic:o.IC||null},identificationNote:o["OpenNGC notes"]||o["NED notes"]||null});target.provenance.push({source:"OpenNGC duplicate identity",asset:file,sha256,note:o["OpenNGC notes"]||o["NED notes"]||null});openNgcDuplicateStats.resolved++;}
  return rows;
}

function adaptGalaxies(){
  const specs=[
    ["assets/deep-space/phase-3/local-group-galaxies.json","records","MCCONNACHIE_2012","LOCAL_GROUP",true],
    ["assets/deep-space/phase-4a/nearby-galaxy-groups.json","galaxies","KARACHENTSEV_2013","NEARBY_GALAXY_GROUPS",true],
    ["assets/deep-space/phase-4b/virgo-cluster.json","galaxies","EVCC","VIRGO_CLUSTER",true]
  ],out=[];
  for(const [file,key,catalog,scale,renderer] of specs){for(const o of readJson(file)[key]){const id=o.id||o.pcsObjectId||`${catalog}:${o.sourceRecordId||o.canonicalName||o.name}`,name=o.canonicalName||o.name||o.displayName||id,isMagellanic=/^(?:LMC|SMC)$/i.test(name);out.push(record({pcsObjectId:id,canonicalName:name,aliases:o.aliases||o.identifiers||[],objectClass:"GALAXY",objectSubclass:o.morphology||o.objectType||null,raDeg:o.raDeg,decDeg:o.decDeg,distance:o.distanceMpc??o.distanceKpc,distanceUnit:o.distanceMpc!=null?"Mpc":o.distanceKpc!=null?"kpc":null,distanceMethod:o.distanceMethod||o.distanceConvention,redshift:o.redshift,hostObjectId:o.hostObjectId,parentStructureId:isMagellanic?"pcs:structure:magellanic-system":o.parentStructure||o.parentStructureId||o.groupId,physicalScale:isMagellanic?"MAGELLANIC_SYSTEM":scale,sourceFamily:catalog,sourceRecords:[{catalog,sourceRecordId:o.sourceRecordId||id}],observationSources:[catalog],positionPrecision:o.positionPrecision||"CATALOG",positionFidelity:o.scientificDataCategory||"OBSERVATION_DERIVED",provenance:o.provenance||[{source:catalog,asset:file}],references:o.references||[],rendererPresent:renderer}));}}
  return out;
}

function adaptKepler(){
  const stars=readJson("assets/deep-space/milky-way-kepler/kepler-observed-stars.json"),k1=readJson("assets/deep-space/milky-way-kepler/kepler-k1.json"),out=[];
  const starByKepid=new Map();
  for(const o of stars.records){starByKepid.set(String(o.kepid),o);const hostAliases=(o.aliases||[]).filter(a=>!/^K\d{5}\.\d{2}$/i.test(a)&&!/^KOI\s*[- ]?\d/i.test(a)&&!/^Kepler-\d+\s+[b-z]$/i.test(a));out.push(record({pcsObjectId:o.id,canonicalName:o.canonicalName,aliases:hostAliases,objectClass:"KEPLER_TARGET",objectSubclass:"KIC_STAR",raDeg:o.raDeg,decDeg:o.decDeg,distance:o.distancePc,distanceUncertainty:o.distanceErrorPlusPc,distanceUnit:"pc",distanceMethod:o.distanceMethod,parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"KEPLER",sourceRecords:[{catalog:"KIC_DR25_STELLAR",sourceRecordId:String(o.kepid)}],observationSources:["KEPLER"],positionPrecision:"KIC_ICRS_J2000",positionFidelity:o.scientificDataCategory,provenance:[{source:o.sourceCatalog,asset:"kepler-observed-stars.json"}],references:stars.sources?.map(s=>s.url||s.reference).filter(Boolean),rendererPresent:true,focusCapability:"FOCUS_READY"}));}
  const relationshipTargetIds=new Set([...Object.values(k1.koiByName).map(o=>String(o.kepid)),...Object.keys(k1.tceByKepid)]);
  for(const kepid of [...relationshipTargetIds].filter(id=>id&&!starByKepid.has(id)).sort((a,b)=>Number(a)-Number(b))){out.push(record({pcsObjectId:`kepler-target:${kepid}`,canonicalName:`KIC ${kepid}`,aliases:[`KIC ${kepid}`],objectClass:"KEPLER_TARGET",objectSubclass:"KIC_RELATIONSHIP_TARGET",parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"KEPLER",sourceRecords:[{catalog:"KEPLER_RELATIONSHIP_INDEX",sourceRecordId:kepid}],observationSources:["KEPLER"],positionPrecision:"UNAVAILABLE",positionFidelity:"OBSERVATION_RELATIONSHIP",provenance:[{source:"PCS normalized KOI/TCE relationship assets",asset:"kepler-k1.json"}],rendererPresent:false,focusCapability:"FOCUS_DATA_NOT_YET_DEPLOYED"}));}
  for(const [name,o] of Object.entries(k1.koiByName)){const host=starByKepid.get(String(o.kepid)),koiAlias=`KOI ${name.replace(/^K0*/,"")}`;const cls=o.disposition==="CONFIRMED"?"CONFIRMED_PLANET":o.disposition==="FALSE POSITIVE"?"FALSE_POSITIVE":"PLANET_CANDIDATE";out.push(record({pcsObjectId:`pcs:kepler:koi:${token(name)}`,canonicalName:o.keplerName||name,aliases:[name,koiAlias,o.keplerName],objectClass:cls,objectSubclass:"KOI",raDeg:host?.raDeg,decDeg:host?.decDeg,distance:host?.distancePc,distanceUnit:host?"pc":null,distanceMethod:host?.distanceMethod,hostObjectId:`kepler-target:${o.kepid}`,parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"KEPLER",sourceRecords:[{catalog:"KOI_CUMULATIVE",sourceRecordId:name,historicalDisposition:o.disposition,pipelineDisposition:o.pdisposition}],observationSources:["KEPLER","NASA_EXOPLANET_ARCHIVE"],positionPrecision:host?"HOST_POSITION":"UNAVAILABLE",positionFidelity:"OBSERVATION_RELATIONSHIP",provenance:[{source:"NASA Exoplanet Archive KOI cumulative",asset:"kepler-k1.json"}],rendererPresent:Boolean(host),focusCapability:host?"FOCUS_READY":"FOCUS_DATA_NOT_YET_DEPLOYED"}));}
  for(const [kepid,items] of Object.entries(k1.tceByKepid))for(const o of items){const host=starByKepid.get(String(kepid));out.push(record({pcsObjectId:`pcs:kepler:tce:${kepid}-${o.num}`,canonicalName:`KIC ${kepid} TCE ${o.num}`,aliases:[`TCE ${kepid}-${o.num}`,`${kepid}.${String(o.num).padStart(2,"0")}`],objectClass:"TCE",objectSubclass:"DR25_TCE",raDeg:host?.raDeg,decDeg:host?.decDeg,distance:host?.distancePc,distanceUnit:host?"pc":null,distanceMethod:host?.distanceMethod,hostObjectId:`kepler-target:${kepid}`,parentStructureId:"pcs:galaxy:milky-way",physicalScale:"MILKY_WAY",sourceFamily:"KEPLER",sourceRecords:[{catalog:"Q1_Q17_DR25_TCE",sourceRecordId:`${kepid}-${o.num}`}],observationSources:["KEPLER"],positionPrecision:host?"HOST_POSITION":"UNAVAILABLE",positionFidelity:"OBSERVATION_RELATIONSHIP",provenance:[{source:"NExScI DR25 TCE",asset:"kepler-k1.json"}],rendererPresent:Boolean(host),focusCapability:host?"FOCUS_READY":"FOCUS_DATA_NOT_YET_DEPLOYED"}));}
  return out;
}

function adaptCompact(){
  const specs=[["pulsars.json",null],["xrb-catalog.json","X_RAY_BINARY"],["supernovae.json","SUPERNOVA"],["swift-grb-catalog.json","GRB"],["fermi-grb-catalog.json","GRB"],["frb-chime-catalog1.json","FRB"],["gw-events.json","GRAVITATIONAL_WAVE_EVENT"]],out=[];
  for(const [file,fixedClass] of specs){const bundle=readJson(`assets/deep-space/compact-transient/${file}`);for(const o of bundle.records||[]){const cls=fixedClass||(o.sourceClass==="MAGNETAR"?"MAGNETAR":"PULSAR"),ra=number(o.raDeg),dec=number(o.decDeg),distance=number(o.distanceKpc??o.distanceMpc??o.luminosityDistanceMpc),unit=o.distanceKpc!=null?"kpc":distance!=null?"Mpc":null,gw=cls==="GRAVITATIONAL_WAVE_EVENT",isPulsar=cls==="PULSAR"||cls==="MAGNETAR",isMagellanic=/EXGAL:(?:LMC|SMC)\b/i.test(o.assocObject||"")||/^SN\s*1987A$/i.test(o.canonicalName||""),method=o.distanceMethod||o.distanceConvention||null,methodResolved=!isPulsar||method==="DM_BASED",focus=!gw&&ra!=null&&dec!=null&&distance!=null&&methodResolved,positionFidelity=gw?"POSITION_LOCALIZATION_REGION":isPulsar&&method==="DM_BASED"?"POSITION_3D_MODEL_DERIVED":isPulsar&&method==="LITERATURE"?"POSITION_UNKNOWN":distance==null?"POSITION_ANGULAR_ONLY":"CATALOG_OBSERVATION",physicalScale=isMagellanic?"MAGELLANIC_SYSTEM":isPulsar?(methodResolved&&unit==="kpc"&&distance<=30?"MILKY_WAY":null):cls==="SUPERNOVA"&&number(o.redshift??o.redshiftEstimate)!=null?"COSMIC_WEB":distance==null?null:unit==="kpc"?"MILKY_WAY":distance<2?"LOCAL_GROUP":distance<30?"NEARBY_GALAXY_GROUPS":"COSMIC_WEB";out.push(record({pcsObjectId:o.id||`pcs:${token(cls)}:${token(o.canonicalName||o.catalogId||o.triggerId)}`,canonicalName:o.canonicalName||o.name||o.catalogId||o.triggerId,aliases:o.aliases||[o.catalogId,o.triggerId],objectClass:cls,objectSubclass:o.sourceClass||o.sourceType||null,raDeg:ra,decDeg:dec,distance,distanceUnit:unit,distanceMethod:method,redshift:o.redshift??o.redshiftEstimate,hostObjectId:o.hostObjectId,parentStructureId:isMagellanic?/EXGAL:SMC\b/i.test(o.assocObject||"")?"mcconnachie2012:012:SMC":"mcconnachie2012:011:LMC":o.hostGalaxy||null,physicalScale,sourceFamily:"COMPACT_TRANSIENT",sourceRecords:[{catalog:o.catalog||bundle.datasetId||file,sourceRecordId:o.catalogId||o.triggerId||o.id}],observationSources:[o.instrument,o.provenance?.provider,bundle.datasetId].filter(Boolean),positionPrecision:o.positionPrecision||o.localizationUncertainty||null,positionFidelity,provenance:[o.provenance||{source:bundle.datasetId,asset:file}],references:o.references||[],rendererPresent:true,focusCapability:focus?"FOCUS_READY":"FOCUS_DATA_NOT_YET_DEPLOYED"}));}}
  return out;
}

// Existing admitted source snapshots also back the frozen Cartography inspector.
// Keep their source IDs and classification evidence; an angular position is not
// a distance, a physical focus target, or proof that a candidate is confirmed.
function adaptSupplementalCompact(){
  return [["neutron-stars.json","NEUTRON_STAR"],["snr-green-catalog.json","SUPERNOVA_REMNANT"]].flatMap(([file,objectClass])=>{
    const asset=`assets/deep-space/compact-transient/${file}`,bundle=readJson(asset),hash=checksum(path.join(ROOT,asset));
    return bundle.records.map(o=>record({
      pcsObjectId:o.id,canonicalName:o.canonicalName,aliases:o.aliases||[],objectClass,
      objectSubclass:o.sourceClass,raDeg:o.raDeg,decDeg:o.decDeg,
      distance:null,distanceUnit:null,distanceMethod:o.distanceMethod||"NOT_PROVIDED",
      physicalScale:objectClass==="SUPERNOVA_REMNANT"?"MILKY_WAY":null,
      sourceFamily:"COMPACT_TRANSIENT",
      sourceRecords:[{...o,catalog:bundle.datasetId,sourceRecordId:o.catalogId||o.id,
        coordinateFrame:o.coordinateFrame||(String(o.referenceEpoch||"").startsWith("J2000")?"Equatorial J2000":null),
        referenceEpoch:o.referenceEpoch||null,
        angularExtent:objectClass==="SUPERNOVA_REMNANT"?{majorArcmin:o.angularSizeMajArcmin,minorArcmin:o.angularSizeMinArcmin,positionAngleDeg:null,definition:"Catalog angular extent; not a measured 3D boundary"}:null}],
      observationSources:[bundle.datasetId],positionPrecision:o.positionPrecision||null,
      positionFidelity:"POSITION_ANGULAR_ONLY",
      provenance:[{...(o.provenance||{}),source:bundle.sources,sourceSnapshot:bundle.sourceSnapshot||null,
        license:bundle.license||null,asset,sha256:hash,knownLimitations:bundle.knownLimitations}],
      references:o.references||[bundle.sources?.url].filter(Boolean),
      rendererPresent:true,focusCapability:"FOCUS_DATA_NOT_YET_DEPLOYED"
    }));
  });
}

function adaptMilkyWayAnchors(){const contract=readJson("assets/deep-space/milky-way-scientific-scale/source-contract.json");return Object.values(contract.anchors).filter(o=>o.id!=="milky-way:north-galactic-pole").map(o=>record({pcsObjectId:o.id,canonicalName:o.canonicalName,aliases:o.aliases||[],objectClass:o.id==="milky-way:sgr-a-star"?"BLACK_HOLE":o.objectType==="star"?"STAR":o.objectType==="galaxy"?"GALAXY":"GALACTIC_STRUCTURE",objectSubclass:o.objectType,raDeg:o.raDeg,decDeg:o.decDeg,distance:o.distanceKpc,distanceUnit:o.distanceKpc!=null?"kpc":null,distanceMethod:o.id==="milky-way:sgr-a-star"?"GRAVITY R0 adopted reference":null,parentStructureId:o.id==="milky-way:galaxy"?null:"milky-way:galaxy",physicalScale:o.id==="milky-way:sgr-a-star"?"GALACTIC_CENTER":"MILKY_WAY",sourceFamily:"PCS_MILKY_WAY_ANCHORS",sourceRecords:[{catalog:"PCS_MILKY_WAY_SOURCE_CONTRACT",sourceRecordId:o.id,galactocentricCartesianKpc:o.galactocentricCartesianKpc}],observationSources:(o.sources||[]).map(s=>s.title),positionPrecision:o.referenceEpoch||"ADOPTED_REFERENCE",positionFidelity:o.dataStatus,provenance:o.sources||[{source:contract.coordinateFrame?.id||"PCS Milky Way source contract"}],references:(o.sources||[]).map(s=>s.doi&&`https://doi.org/${s.doi}`).filter(Boolean),rendererPresent:true,focusCapability:"FOCUS_READY"}));}

function merge(records){
  const byToken=new Map(),canonical=[],merges=[],ambiguous=[];
  const explicitKeys=r=>{const searchOnlyAliasTokens=openNgcNonMergingAliasTokens.get(r.pcsObjectId)||new Set();return unique([r.canonicalName,...r.aliases].map(token)).filter(k=>/^(m\d+|ngc\d+|ic\d+|melotte\d+|collinder\d+)$/.test(k)&&!searchOnlyAliasTokens.has(k));};
  const compatible=(a,b)=>a.objectClass===b.objectClass||([a.objectClass,b.objectClass].every(x=>x==="GALAXY"));
  const structuredGalaxySources=new Set(["MCCONNACHIE_2012","KARACHENTSEV_2013","EVCC"]);
  for(const r of records){let candidates=unique(explicitKeys(r).flatMap(k=>byToken.get(k)||[])).map(i=>canonical[i]).filter(c=>compatible(c,r));
    if(candidates.length===1){const c=candidates[0],incomingCatalogs=new Set(r.sourceRecords.map(x=>x.catalog)),sameCatalogCollision=c.sourceRecords.some(x=>incomingCatalogs.has(x.catalog));if(!sameCatalogCollision){c.aliases=unique([...c.aliases,r.canonicalName,...r.aliases]);c.sourceRecords.push(...r.sourceRecords);c.observationSources=unique([...c.observationSources,...r.observationSources]);c.provenance.push(...r.provenance);c.references=unique([...c.references,...r.references]);c.searchTokens=unique([...c.searchTokens,...r.searchTokens]);c.rendererPresent||=r.rendererPresent;if(c.focusCapability!=="FOCUS_READY")c.focusCapability=r.focusCapability;
      // OpenNGC supplies the identity/cross-ID foundation.  Existing PCS
      // membership catalogs supply the more specific physical context used
      // for routing and focus; this is only applied after an explicit ID merge.
      if(structuredGalaxySources.has(r.sourceFamily)){
        c.physicalScale=r.physicalScale||c.physicalScale;
        c.parentStructureId=r.parentStructureId||c.parentStructureId;
        c.hostObjectId=r.hostObjectId||c.hostObjectId;
        if(r.distance!=null){c.distance=r.distance;c.distanceUncertainty=r.distanceUncertainty;c.distanceUnit=r.distanceUnit;c.distanceMethod=r.distanceMethod;}
      }
      merges.push({into:c.pcsObjectId,from:r.pcsObjectId,rule:"EXPLICIT_CATALOG_CROSS_ID"});continue;}r.identityStatus="IDENTITY_AMBIGUOUS";ambiguous.push({record:r.pcsObjectId,candidates:[c.pcsObjectId],rule:"SAME_CATALOG_DESIGNATION_COLLISION"});}
    if(candidates.length>1){r.identityStatus="IDENTITY_AMBIGUOUS";ambiguous.push({record:r.pcsObjectId,candidates:candidates.map(c=>c.pcsObjectId),rule:"MULTIPLE_EXPLICIT_CROSS_ID_MATCHES"});}
    const idx=canonical.push(r)-1;for(const k of explicitKeys(r)){if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(idx);}
  }
  return {canonical,merges,ambiguous};
}

// Reuse the runtime adapter: IDs, units and catalog semantics stay identical.
async function adaptCosmicWeb() {
  const asset="assets/deep-space/phase-4d/cosmic-web.json";
  const sandbox={window:null, PCSPhase4Coordinates:{}, AbortController,
    fetch:async()=>({ok:true,json:async()=>readJson(asset)})};
  sandbox.window=sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT,"cosmic-web-layer.js"),"utf8"),sandbox);
  const catalog=new sandbox.PCSCosmicWeb.CosmicWebCatalog();
  await catalog.load();
  const hash=checksum(path.join(ROOT,asset));
  // Density voxels are derived bins, not additional catalog object identities.
  return [...catalog.galaxies,...catalog.groups,...catalog.filaments,...catalog.voids].map(o=>record({
    pcsObjectId:o.id,canonicalName:o.canonicalName,aliases:[...o.aliases,...o.catalogIds],
    objectClass:o.objectType.toUpperCase().replaceAll(" ","_"),raDeg:o.raDeg,decDeg:o.decDeg,
    distance:o.comovingDistanceHinvMpc,distanceUnit:o.comovingDistanceHinvMpc!=null?"Mpc/h":null,
    distanceMethod:o.distanceConvention,redshift:o.redshift,physicalScale:"COSMIC_WEB",
    sourceFamily:"COSMIC_WEB",sourceRecords:[{catalog:o.sourceCatalog,sourceRecordId:o.id,
      coordinateFrame:o.sourceFrame,positionIcrsComovingHinvMpc:o.positionIcrsComovingHinvMpc,
      cosmology:o.cosmologyAssumption,representation:o.visualizationStatus}],
    observationSources:[o.sourceId],positionPrecision:o.sourceEpoch,positionFidelity:o.dataStatus,
    provenance:[{source:o.sourceCatalog,release:o.sourceRelease,asset,sha256:hash}],
    references:[`https://doi.org/${o.sourceDoi}`],rendererPresent:true,focusCapability:"FOCUS_READY"
  }));
}

const sourceSets={cosmicWeb:await adaptCosmicWeb(),anchors:adaptMilkyWayAnchors(),harris:harris(),openClusters:openClusters(),openNgc:openNgc(),galaxies:adaptGalaxies(),kepler:adaptKepler(),compact:[...adaptCompact(),...adaptSupplementalCompact()]};
const merged=merge(Object.values(sourceSets).flat());
merged.canonical.sort((a,b)=>a.pcsObjectId.localeCompare(b.pcsObjectId));
fs.mkdirSync(OUT,{recursive:true});
const outputs=new Map(),segments={};
const SHARD_RECORDS=8000;
for(const family of ["CORE_P0","GALAXIES","KEPLER","COMPACT","COSMIC_WEB"]){const rows=merged.canonical.filter(r=>family==="CORE_P0"?["PCS_MILKY_WAY_ANCHORS","HARRIS","CANTAT_GAUDIN_2020","OPENNGC"].includes(r.sourceFamily):family==="GALAXIES"?["MCCONNACHIE_2012","KARACHENTSEV_2013","EVCC"].includes(r.sourceFamily):family==="KEPLER"?r.sourceFamily==="KEPLER":family==="COSMIC_WEB"?r.sourceFamily==="COSMIC_WEB":r.sourceFamily==="COMPACT_TRANSIENT"),shards=[];for(let offset=0;offset<rows.length;offset+=SHARD_RECORDS){const part=String(shards.length+1).padStart(3,"0"),file=`canonical-${family.toLowerCase().replaceAll("_","-")}-${part}.json`,partRows=rows.slice(offset,offset+SHARD_RECORDS),content=JSON.stringify({schemaVersion:"pcs-canonical-object-index-v1",segment:family,part:Number(part),recordCount:partRows.length,records:partRows});outputs.set(file,content);shards.push({path:`assets/deep-space/canonical-search/derived/${file}`,recordCount:partRows.length,sha256:crypto.createHash("sha256").update(content).digest("hex"),bytes:Buffer.byteLength(content)});}segments[family]={recordCount:rows.length,shards};}
// Validate every proposed pinned shard before writing anything. Unchanged shards
// are not rewritten, keeping Cartography's shared inputs byte-identical.
const freezePath=path.join(ROOT,"cartography-freeze.json");
if(fs.existsSync(freezePath)){
  const pins=JSON.parse(fs.readFileSync(freezePath,"utf8")).pinnedExternalInputs;
  for(const [asset,pin]of Object.entries(pins)){
    if(!asset.startsWith("PCS_OBSERVATORY/assets/deep-space/canonical-search/derived/"))continue;
    const content=outputs.get(path.basename(asset));
    if(content===undefined||Buffer.byteLength(content)!==pin.bytes||crypto.createHash("sha256").update(content).digest("hex")!==pin.sha256)throw Error(`Cartography freeze prohibits changing ${asset}; use a separate Deep Space source version.`);
  }
}
for(const [file,content]of outputs){const absolute=path.join(OUT,file);if(!fs.existsSync(absolute)||fs.readFileSync(absolute,"utf8")!==content)fs.writeFileSync(absolute,content);}
for(const file of fs.readdirSync(OUT))if(/^canonical-.*\.json$/.test(file)&&!outputs.has(file))fs.unlinkSync(path.join(OUT,file));
const countsBy=(rows,key)=>Object.fromEntries([...Map.groupBy(rows,r=>r[key]||"NULL")].map(([k,v])=>[k,v.length]).sort());
const countsBySourceRecordCatalog=Object.fromEntries([...Map.groupBy(merged.canonical.flatMap(r=>r.sourceRecords.map(s=>s.catalog||"NULL")),x=>x)].map(([k,v])=>[k,v.length]).sort());
const normalizedSourceRecordCount=Object.values(countsBySourceRecordCatalog).reduce((sum,count)=>sum+count,0);
const mergeCountByObject=new Map();for(const item of merged.merges)mergeCountByObject.set(item.into,(mergeCountByObject.get(item.into)||0)+1);
const coverageBy=(rows,key)=>Object.fromEntries([...Map.groupBy(rows,r=>r[key]||"NULL")].map(([name,records])=>[name,{searchable:records.length,focusCapable:records.filter(r=>r.focusCapability==="FOCUS_READY").length,rendererPresent:records.filter(r=>r.rendererPresent).length,identityMerged:records.reduce((sum,r)=>sum+(mergeCountByObject.get(r.pcsObjectId)||0),0),identityAmbiguous:records.filter(r=>r.identityStatus==="IDENTITY_AMBIGUOUS").length}]).sort(([a],[b])=>a.localeCompare(b)));
const keplerMeta=readJson("assets/deep-space/milky-way-kepler/kepler-observed-stars.json");
const manifest={schemaVersion:"pcs-canonical-object-index-v1",generatedAt:GENERATED_AT,pipeline:"SOURCE → RAW SNAPSHOT → NORMALIZE → IDENTITY MATCH → CANONICAL INDEX → VALIDATE → DIFF → PROMOTE → SEARCH RUNTIME",sourceCounts:Object.fromEntries(Object.entries(sourceSets).map(([k,v])=>[k,v.length])),normalizedSourceRecordCount,excludedSourceRowCount:openNgcDuplicateStats.unresolved,canonicalObjectCount:merged.canonical.length,searchableCount:merged.canonical.length,focusCapableCount:merged.canonical.filter(r=>r.focusCapability==="FOCUS_READY").length,rendererPresentCount:merged.canonical.filter(r=>r.rendererPresent).length,identityMergedCount:merged.merges.length,identityAmbiguousCount:merged.ambiguous.length,countsByClass:countsBy(merged.canonical,"objectClass"),countsByCatalog:countsBy(merged.canonical,"sourceFamily"),countsBySourceRecordCatalog,countsByScale:countsBy(merged.canonical,"physicalScale"),coverageByClass:coverageBy(merged.canonical,"objectClass"),coverageByCatalog:coverageBy(merged.canonical,"sourceFamily"),coverageByScale:coverageBy(merged.canonical,"physicalScale"),segments,merges:merged.merges,ambiguous:merged.ambiguous,sources:{HARRIS:{version:"1996 (2010 edition)",rows:157},CANTAT_GAUDIN:{version:"J/A+A/640/A1; online 2020, units correction 2022",rows:2017},OPENNGC:{commit:"da90466031b0372c896588b85be6016c617e205b",license:"CC-BY-SA-4.0",duplicateRows:openNgcDuplicateStats},KEPLER:{upstreamStellar:keplerMeta.counts.upstreamKeplerStellar,deployedStellar:keplerMeta.counts.deployedRecords}},limitations:["Searchable does not imply rendered.","No angular-proximity-only identity merges are performed.","Only OpenNGC *Ass stellar associations are admitted; dedicated membership catalogs, full SIMBAD/NED and AGN/QSO ingestion remain deferred.","Rubin hooks are reserved as an observation source; no Rubin data are ingested."]};
fs.writeFileSync(path.join(OUT,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify(manifest,null,2));
