import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
export const ROOT=resolve(here,'..');
export const sha=value=>createHash('sha256').update(value).digest('hex');
export const readJson=async path=>JSON.parse(await readFile(resolve(ROOT,path),'utf8'));

const p=(id,scale,product,sourceFile,count,frame,units,epoch,fidelity,selector,extra={})=>Object.freeze({id,scale,product,sourceFile,count,frame,units,epoch,fidelity,selector,...extra});

export const PRODUCTS=Object.freeze([
 p('local-group-galaxies','LOCAL_GROUP','GALAXY_CATALOG','assets/deep-space/phase-3/local-group-galaxies.json',102,'ICRS/J2000 + heliocentric Galactic Cartesian','kpc','J2000','OBSERVED / CATALOG','records',{objectId:'pcs:local-group:catalog',objectName:'Local Group galaxy catalog',objectClass:'GALAXY'}),
 p('nearby-galaxy-groups','NEARBY_GALAXY_GROUPS','GALAXY_GROUP_CATALOG','assets/deep-space/phase-4a/nearby-galaxy-groups.json',77,'Supergalactic Cartesian','Mpc','J2000','OBSERVED / CATALOG + DERIVED DISTANCE','groups',{objectId:'pcs:nearby-galaxy-groups:catalog',objectName:'Nearby Galaxy Groups',objectClass:'GALAXY_GROUP'}),
 p('nearby-group-galaxies','NEARBY_GALAXY_GROUPS','GROUP_MEMBER_CATALOG','assets/deep-space/phase-4a/nearby-galaxy-groups.json',456,'ICRS/J2000 + Supergalactic Cartesian','Mpc','J2000','OBSERVED / CATALOG','galaxies',{objectId:'pcs:nearby-galaxy-groups:catalog',objectName:'Nearby Galaxy Groups',objectClass:'GALAXY_GROUP'}),
 p('virgo-cluster-members','VIRGO_CLUSTER','CLUSTER_MEMBER_CATALOG','assets/deep-space/phase-4b/virgo-cluster.json',1589,'ICRS/J2000','deg; km/s','J2000','OBSERVED / CATALOG; MEMBERSHIP MODEL CLASSIFICATION','galaxies',{objectId:'pcs:galaxy-cluster:virgo',objectName:'Virgo Cluster',objectClass:'GALAXY_CLUSTER'}),
 p('laniakea-cf2-groups','LANIAKEA','CF2_RADIAL_VELOCITY_CONTEXT','assets/deep-space/phase-4c/laniakea-context.json',2387,'Supergalactic Cartesian','Mpc; km/s','Cosmicflows-2 / J2000 angular context','OBSERVED / CATALOG + OBSERVATION-BASED RECONSTRUCTION','groups',{objectId:'pcs:reconstructed-structure:laniakea-context',objectName:'Laniakea CF2 context',objectClass:'WATERSHED_STRUCTURE'}),
 p('laniakea-cf4-watershed','LANIAKEA','CF4_WATERSHED_VOXELS','assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json',4079,'Supergalactic Cartesian','Mpc/h','CF4 reconstruction snapshot','RECONSTRUCTED','voxels',{objectId:'pcs:watershed:laniakea',objectName:'Laniakea watershed',objectClass:'WATERSHED_STRUCTURE'}),
 p('local-web-watersheds','LOCAL_COSMIC_WEB','WATERSHED_BOUNDARY_SAMPLES','assets/deep-space/local-cosmic-web/local-cosmic-web.json',6,'Supergalactic Cartesian','Mpc/h','CF4 reconstruction snapshot','RECONSTRUCTED BOUNDARY SAMPLES','watersheds',{objectId:'pcs:local-cosmic-web:context',objectName:'Local Cosmic Web',objectClass:'WATERSHED_STRUCTURE'}),
 p('local-web-repellers','LOCAL_COSMIC_WEB','REPELLER_BOUNDARY_SAMPLES','assets/deep-space/local-cosmic-web/local-cosmic-web.json',3,'Supergalactic Cartesian','Mpc/h','CF4 reconstruction snapshot','RECONSTRUCTED BOUNDARY SAMPLES','repellers',{objectId:'pcs:local-cosmic-web:context',objectName:'Local Cosmic Web',objectClass:'WATERSHED_STRUCTURE'}),
 p('local-web-groups','LOCAL_COSMIC_WEB','CF4_GROUP_CATALOG','assets/deep-space/local-cosmic-web/local-cosmic-web.json',7924,'Supergalactic Cartesian','Mpc; km/s','CF4 catalog snapshot','OBSERVED / CATALOG','render.groups',{objectId:'pcs:local-cosmic-web:context',objectName:'Local Cosmic Web',objectClass:'WATERSHED_STRUCTURE'}),
 p('local-web-velocity','LOCAL_COSMIC_WEB','CF4_RECONSTRUCTED_VELOCITY','assets/deep-space/local-cosmic-web/local-cosmic-web.json',512,'Supergalactic Cartesian','Mpc/h; km/s','CF4 reconstruction snapshot','RECONSTRUCTED VELOCITY FIELD','render.velocity',{objectId:'pcs:local-cosmic-web:context',objectName:'Local Cosmic Web',objectClass:'WATERSHED_STRUCTURE'}),
 p('cosmic-web-galaxies','COSMIC_WEB','SDSS_GALAXY_LOD','assets/deep-space/phase-4d/cosmic-web.json',48041,'Observer-centered ICRS Cartesian','comoving Mpc/h','SDSS DR8','OBSERVED / CATALOG; DETERMINISTIC LOD','galaxies',{objectId:'pcs:survey-region:cosmic-web-context',objectName:'Cosmic Web survey context',objectClass:'SURVEY_REGION'}),
 p('cosmic-web-groups','COSMIC_WEB','SDSS_RICH_GROUPS','assets/deep-space/phase-4d/cosmic-web.json',2686,'Observer-centered ICRS Cartesian','comoving Mpc/h','SDSS DR8','OBSERVATION-DERIVED GROUP CATALOG','groups',{objectId:'pcs:survey-region:cosmic-web-context',objectName:'Cosmic Web survey context',objectClass:'SURVEY_REGION'}),
 p('cosmic-web-density','COSMIC_WEB','DENSITY_CELLS','assets/deep-space/phase-4d/cosmic-web.json',18054,'Observer-centered ICRS Cartesian','comoving Mpc/h','SDSS DR8','DERIVED MEASUREMENT','densityCells',{objectId:'pcs:survey-region:cosmic-web-context',objectName:'Cosmic Web survey context',objectClass:'SURVEY_REGION'}),
 p('cosmic-web-filaments','COSMIC_WEB','FILAMENT_SPINES','assets/deep-space/phase-4d/cosmic-web.json',2306,'Observer-centered ICRS Cartesian','comoving Mpc/h','SDSS DR8','OBSERVATION-DERIVED RECONSTRUCTION','filaments',{objectId:'pcs:survey-region:cosmic-web-context',objectName:'Cosmic Web survey context',objectClass:'SURVEY_REGION'}),
 p('cosmic-web-zobov-centres','COSMIC_WEB','ZOBOV_CENTRE_MARKERS','assets/deep-space/phase-4d/cosmic-web.json',1228,'Observer-centered ICRS Cartesian','comoving Mpc/h','BOSS DR12','OBSERVATION-DERIVED VOID CENTRES; NOT RADIUS / BOUNDARY / VOLUME','voids',{objectId:'pcs:survey-region:cosmic-web-context',objectName:'Cosmic Web survey context',objectClass:'SURVEY_REGION'}),
 p('observable-universe-epochs','OBSERVABLE_UNIVERSE','COSMIC_EPOCH_RADIAL_MARKERS','assets/deep-space/phase-4e/observable-universe.json',6,'Observer-centered ICRS radial context','comoving Mpc; Gyr','Planck18 present-day model','MODEL-DERIVED','epochMarkers',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION'}),
 p('observable-universe-horizons','OBSERVABLE_UNIVERSE','COSMOLOGICAL_HORIZON_MARKERS','assets/deep-space/phase-4e/observable-universe.json',2,'Observer-centered ICRS radial context','comoving Mpc; Gyr','Planck18 present-day model','MODEL-DERIVED','horizons',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION'}),
 p('observable-universe-landmarks','OBSERVABLE_UNIVERSE','HIGH_REDSHIFT_LANDMARKS','assets/deep-space/phase-4e/observable-universe.json',2,'ICRS/J2000 direction + model-derived radius','comoving Mpc; redshift','Published observation epoch / J2000 direction','OBSERVED DIRECTION/REDSHIFT + MODEL-DERIVED DISTANCE','catalogLandmarks',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION'}),
 p('representative-cmb','OBSERVABLE_UNIVERSE','REPRESENTATIVE_CMB','assets/deep-space/phase-4f/cmb-map.json',3072,'ICRS unit vectors','unit vector; microK','Planck18 representative model','REPRESENTATIVE / SYNTHETIC','xyz',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION',freezeEligible:false}),
 p('planck-143-frequency-map','OBSERVABLE_UNIVERSE','PLANCK_FREQUENCY_MAP_143_GHZ','assets/deep-space/planck/derived/frequency-143-pr3-i_stokes/layer.json',49152,'Galactic HEALPix NESTED','K_CMB','Planck PR3','OBSERVED / CALIBRATED PLANCK FREQUENCY MAP','planck-frequency',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION',assetRoot:'assets/deep-space/planck/derived/frequency-143-pr3-i_stokes/nside-64'}),
 p('planck-857-frequency-map','OBSERVABLE_UNIVERSE','PLANCK_FREQUENCY_MAP_857_GHZ','assets/deep-space/planck/derived/frequency-857-pr3-i_stokes/layer.json',49152,'Galactic HEALPix NESTED','MJy/sr (IRAS convention)','Planck PR3','OBSERVED / CALIBRATED PLANCK FREQUENCY MAP','planck-frequency',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION',assetRoot:'assets/deep-space/planck/derived/frequency-857-pr3-i_stokes/nside-64'}),
 p('planck-smica','OBSERVABLE_UNIVERSE','COMPONENT_SEPARATED_CMB_SMICA','assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json',786432,'Galactic HEALPix NESTED','K_CMB','Planck PR3','OBSERVATION-DERIVED / COMPONENT-SEPARATED CMB','smica',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION'}),
 ...['TT','TE','EE'].map(name=>p(`planck-${name.toLowerCase()}-spectrum`,'OBSERVABLE_UNIVERSE',`ANGULAR_POWER_SPECTRUM_${name}`,`assets/deep-space/planck/derived/cosmology/${name.toLowerCase()}.json`,name==='TT'?2507:1995,'Multipole space','D_l','Planck PR3','OBSERVED / DERIVED ANGULAR POWER SPECTRUM','rows',{objectId:'pcs:observable-universe:context',objectName:'Observable Universe',objectClass:'SURVEY_REGION'}))
]);

const at=(value,path)=>path.split('.').reduce((node,key)=>node?.[key],value);
export async function loadProduct(def){
 const source=await readJson(def.sourceFile);
 if(def.selector==='planck-frequency'){
  const chunks=[];for(let index=0;index<12;index++)chunks.push(await readJson(`${def.assetRoot}/chunk-${String(index).padStart(4,'0')}.json`));
  const records=chunks.flatMap(chunk=>chunk.values.map((value,index)=>({pixel:chunk.startPixel+index,value,galactic:chunk.unitVectorsGalactic[index],icrs:chunk.unitVectorsIcrs[index]})));return {source,records,recordCount:records.length,canonicalMaterial:chunks};
 }
 if(def.selector==='smica')return {source,records:source.orientationAnchors,recordCount:source.numerical.npix,canonicalMaterial:source.numerical.assets};
 if(def.id==='representative-cmb'){const records=Array.from({length:source.nPoints},(_,index)=>({index,coordinate:source.xyz.slice(index*3,index*3+3),temperatureUK:source.temperatureUK?.[index]??null}));return {source,records,recordCount:records.length,canonicalMaterial:records};}
 const selected=at(source,def.selector);const records=Array.isArray(selected)?selected:[];return {source,records,recordCount:records.length,canonicalMaterial:records};
}

const coord=(def,record,index)=>{
 if(def.selector==='planck-frequency')return record.icrs;
 if(def.selector==='smica')return [record.icrs.raDeg,record.icrs.decDeg,record.runtimePixel];
 if(def.id==='representative-cmb')return record.coordinate;
 if(Array.isArray(record)){
  if(def.id==='local-web-groups')return record[15];
  if(def.id==='local-web-velocity')return record[0];
  if(def.id.startsWith('cosmic-web-'))return def.id==='cosmic-web-filaments'?record[5]?.[0]:record.at(-1);
  return record;
 }
 return record.heliocentricGalacticCartesianKpc||record.supergalacticCartesianMpc||record.positionIcrsComovingHinvMpc||record.positionIcrsComovingMpc||record.supergalacticHinvMpc||[record.raDeg,record.decDeg,record.distanceMpc??record.redshift??null];
};

export function deterministicIndices(length){if(!length)return[];const base=[0,Math.floor((length-1)/2),length-1];for(let i=1;i<=7;i++)base.push(Math.floor((length-1)*i/8));return [...new Set(base)].sort((a,b)=>a-b).slice(0,10);}
export function canonicalSample(def,records){return deterministicIndices(records.length).map(index=>({index,coordinate:coord(def,records[index],index),record:records[index]}));}
export const viewerCanonical=(def,records)=>canonicalSample(def,records);
export const cartographyCanonical=(def,records)=>canonicalSample(def,records);
