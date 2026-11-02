import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const sourceUrl='https://archive.stsci.edu/missions/kepler/lightcurves/0007/000757450/kplr000757450-2009259160929_llc.fits';
const localPath=process.argv[2];
if(!localPath)throw Error('Usage: node sync-phase7-kepler-lightcurve.mjs /path/to/kplr000757450-2009259160929_llc.fits');
const bytes=await readFile(localPath);
const sha256=createHash('sha256').update(bytes).digest('hex');
if(sha256!=='291bb81584632d1a8ca0c3940d9357a49bce15df6f6478b001c49e15780d1ecf')throw Error(`Unexpected MAST FITS SHA-256: ${sha256}`);

function headerAt(offset){
  const cards=[];let cursor=offset;
  while(cursor+80<=bytes.length){const card=bytes.subarray(cursor,cursor+80).toString('ascii');cards.push(card);cursor+=80;if(card.startsWith('END '))break;}
  const size=Math.ceil((cursor-offset)/2880)*2880,values={};
  for(const card of cards){if(card[8]!=='=')continue;const key=card.slice(0,8).trim();let raw=card.slice(10).split(' / ')[0].trim();if(raw.startsWith("'"))raw=raw.slice(1,raw.lastIndexOf("'")).trim();else if(raw==='T'||raw==='F')raw=raw==='T';else if(raw!=='')raw=Number(raw);values[key]=raw;}
  return {values,size,cards};
}
const primary=headerAt(0),table=headerAt(primary.size),h=table.values;
if(h.EXTNAME!=='LIGHTCURVE'||h.NAXIS1!==100||h.NAXIS2!==4354||primary.values.QUARTER!==2||primary.values.DATA_REL!==25)throw Error('Unexpected Kepler LIGHTCURVE contract');
const widths={D:8,E:4,J:4},columns=[];let rowOffset=0;
for(let index=1;index<=h.TFIELDS;index++){const type=h[`TFORM${index}`];const width=widths[type];if(!width)throw Error(`Unsupported FITS column format ${type}`);columns.push({name:h[`TTYPE${index}`],type,offset:rowOffset,unit:h[`TUNIT${index}`]||null});rowOffset+=width;}
if(rowOffset!==h.NAXIS1)throw Error(`FITS row-width mismatch ${rowOffset} != ${h.NAXIS1}`);
const wanted=['TIME','CADENCENO','SAP_FLUX','SAP_FLUX_ERR','PDCSAP_FLUX','PDCSAP_FLUX_ERR','SAP_QUALITY'];
const byName=Object.fromEntries(columns.map(column=>[column.name,column]));
if(wanted.some(name=>!byName[name]))throw Error('Required light-curve columns missing');
const dataOffset=primary.size+table.size,readValue=(offset,type)=>type==='D'?bytes.readDoubleBE(offset):type==='E'?bytes.readFloatBE(offset):bytes.readInt32BE(offset);
const rows=[];
for(let index=0;index<h.NAXIS2;index++){
  const base=dataOffset+index*h.NAXIS1,row={};
  for(const name of wanted){const column=byName[name],value=readValue(base+column.offset,column.type);row[name]=Number.isFinite(value)?value:null;}
  rows.push({index,timeBkjd:row.TIME,cadenceNo:row.CADENCENO,sapFlux:row.SAP_FLUX,sapFluxError:row.SAP_FLUX_ERR,pdcsapFlux:row.PDCSAP_FLUX,pdcsapFluxError:row.PDCSAP_FLUX_ERR,sapQuality:row.SAP_QUALITY});
}
const finiteRows=rows.filter(row=>Number.isFinite(row.timeBkjd)&&Number.isFinite(row.sapFlux)&&Number.isFinite(row.pdcsapFlux));
const snapshot={
  schemaVersion:'pcs-kepler-lightcurve-source-snapshot-v1',datasetId:'mast-kepler-dr25-kic757450-q2-long-cadence',retrievedAt:'2026-10-27T19:50:00+08:00',
  source:{institution:'MAST / STScI',mission:'Kepler',product:'DR25 long-cadence light curve FITS',url:sourceUrl,filename:'kplr000757450-2009259160929_llc.fits',sha256,licenseStatus:'Public NASA mission archive data; MAST acknowledgment required.'},
  target:{kepid:757450,canonicalName:'Kepler-75',object:'KIC 757450',raDeg:291.137591,decDeg:36.577380,frame:'ICRS',equinox:'J2000',quarter:2,season:0,dataRelease:25,observingMode:'long cadence'},
  time:{column:'TIME',unit:'BJD - 2454833',system:'TDB',reference:'SOLARSYSTEM barycentric correction',bjdReference:2454833,timeResolutionDays:h.TIMEDEL,startBkjd:h.TSTART,stopBkjd:h.TSTOP,dateObs:h['DATE-OBS'],dateEnd:h['DATE-END'],relativeTimeErrorDays:h.TIERRELA,absoluteTimeErrorDays:h.TIERABSO||null},
  variables:{sapFlux:{sourceColumn:'SAP_FLUX',definition:'Simple Aperture Photometry flux',unit:'e-/s'},sapFluxError:{sourceColumn:'SAP_FLUX_ERR',unit:'e-/s'},pdcsapFlux:{sourceColumn:'PDCSAP_FLUX',definition:'Pre-search Data Conditioning SAP flux',unit:'e-/s'},pdcsapFluxError:{sourceColumn:'PDCSAP_FLUX_ERR',unit:'e-/s'},sapQuality:{sourceColumn:'SAP_QUALITY',definition:'Kepler pipeline bitmask; 0 means no flagged condition'}},
  processing:{adapter:'pcs-kepler-fits-lightcurve-v1',rowSelection:'All 4,354 source binary-table rows retained in original order.',nullPolicy:'FITS NaN values become JSON null; no interpolation or filling.',fluxTransformation:'NONE',timeTransformation:'Column TIME preserved as BKJD; BJD = BKJD + 2454833.',qualityTransformation:'NONE'},
  rowCount:rows.length,finitePairedFluxCount:finiteRows.length,qualityZeroFiniteCount:finiteRows.filter(row=>row.sapQuality===0).length,rows
};
const out=resolve(here,'source-snapshots/phase7');await mkdir(out,{recursive:true});
await writeFile(resolve(out,'mast-kepler-dr25-kic757450-q2.json'),`${JSON.stringify(snapshot,null,2)}\n`);
console.log(JSON.stringify({out:resolve(out,'mast-kepler-dr25-kic757450-q2.json'),sha256,rowCount:rows.length,finitePairedFluxCount:snapshot.finitePairedFluxCount,qualityZeroFiniteCount:snapshot.qualityZeroFiniteCount},null,2));
