import {createHash} from 'node:crypto';
import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {basename,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const input=process.argv[2];
if(!input)throw Error('Usage: node sync-phase8-kepler-quarters.mjs /path/to/MAST/FITS/directory');
const sourceBase='https://archive.stsci.edu/missions/kepler/lightcurves/0007/000757450';
const expectedQ2='291bb81584632d1a8ca0c3940d9357a49bce15df6f6478b001c49e15780d1ecf';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

function headerAt(bytes,offset){
  const cards=[];let cursor=offset;
  while(cursor+80<=bytes.length){const card=bytes.subarray(cursor,cursor+80).toString('ascii');cards.push(card);cursor+=80;if(card.startsWith('END '))break;}
  if(!cards.some(card=>card.startsWith('END ')))throw Error(`Incomplete FITS header at ${offset}`);
  const size=Math.ceil((cursor-offset)/2880)*2880,values={};
  for(const card of cards){if(card[8]!=='=')continue;const key=card.slice(0,8).trim();let raw=card.slice(10).split(' / ')[0].trim();if(raw.startsWith("'"))raw=raw.slice(1,raw.lastIndexOf("'")).trim();else if(raw==='T'||raw==='F')raw=raw==='T';else if(raw!=='')raw=Number(raw);values[key]=raw;}
  return {values,size};
}

function parseFits(filename,bytes){
  const primary=headerAt(bytes,0),table=headerAt(bytes,primary.size),h=table.values;
  if(h.EXTNAME!=='LIGHTCURVE'||primary.values.KEPLERID!==757450||primary.values.DATA_REL!==25)throw Error(`Unexpected DR25 light-curve contract: ${filename}`);
  const widths={D:8,E:4,J:4},columns=[];let rowOffset=0;
  for(let index=1;index<=h.TFIELDS;index++){const type=h[`TFORM${index}`],width=widths[type];if(!width)throw Error(`Unsupported FITS column format ${type}`);columns.push({name:h[`TTYPE${index}`],type,offset:rowOffset});rowOffset+=width;}
  if(rowOffset!==h.NAXIS1)throw Error(`FITS row-width mismatch ${rowOffset} != ${h.NAXIS1}`);
  const wanted=['TIME','CADENCENO','SAP_FLUX','SAP_FLUX_ERR','PDCSAP_FLUX','PDCSAP_FLUX_ERR','SAP_QUALITY'],byName=Object.fromEntries(columns.map(column=>[column.name,column]));
  if(wanted.some(name=>!byName[name]))throw Error(`Required light-curve columns missing: ${filename}`);
  const dataOffset=primary.size+table.size,expectedBytes=dataOffset+h.NAXIS1*h.NAXIS2;
  if(bytes.length<expectedBytes)throw Error(`Truncated FITS ${filename}: ${bytes.length} < ${expectedBytes}`);
  const readValue=(offset,type)=>type==='D'?bytes.readDoubleBE(offset):type==='E'?bytes.readFloatBE(offset):bytes.readInt32BE(offset),rows=[];
  for(let index=0;index<h.NAXIS2;index++){
    const base=dataOffset+index*h.NAXIS1,row={};
    for(const name of wanted){const column=byName[name],value=readValue(base+column.offset,column.type);row[name]=Number.isFinite(value)?value:null;}
    rows.push({index,timeBkjd:row.TIME,cadenceNo:row.CADENCENO,sapFlux:row.SAP_FLUX,sapFluxError:row.SAP_FLUX_ERR,pdcsapFlux:row.PDCSAP_FLUX,pdcsapFluxError:row.PDCSAP_FLUX_ERR,sapQuality:row.SAP_QUALITY});
  }
  const finite=rows.filter(row=>Number.isFinite(row.timeBkjd)&&Number.isFinite(row.sapFlux)&&Number.isFinite(row.pdcsapFlux));
  return {primary:primary.values,table:h,rows,finite};
}

const files=(await readdir(input)).filter(name=>name.endsWith('_llc.fits')).sort(),snapshots=[];
for(const filename of files){
  const bytes=await readFile(resolve(input,filename)),sha256=hash(bytes),parsed=parseFits(filename,bytes),quarter=parsed.primary.QUARTER;
  if(quarter===2&&sha256!==expectedQ2)throw Error(`Phase 7 Q2 changed: ${sha256}`);
  const snapshot={
    schemaVersion:'pcs-kepler-lightcurve-source-snapshot-v1',datasetId:`mast-kepler-dr25-kic757450-q${quarter}-long-cadence`,retrievedAt:'2026-10-28T01:15:00+08:00',
    source:{institution:'MAST / STScI',mission:'Kepler',product:'DR25 long-cadence light curve FITS',url:`${sourceBase}/${filename}`,filename,sha256,licenseStatus:'Public NASA mission archive data; MAST acknowledgment required.'},
    target:{kepid:757450,canonicalName:'Kepler-75',object:'KIC 757450',raDeg:parsed.primary.RA_OBJ,decDeg:parsed.primary.DEC_OBJ,frame:'ICRS',equinox:'J2000',quarter,season:parsed.primary.SEASON,dataRelease:parsed.primary.DATA_REL,observingMode:'long cadence'},
    time:{column:'TIME',unit:'BJD - 2454833',system:'TDB',reference:'SOLARSYSTEM barycentric correction',bjdReference:2454833,timeResolutionDays:parsed.table.TIMEDEL,startBkjd:parsed.table.TSTART,stopBkjd:parsed.table.TSTOP,dateObs:parsed.table['DATE-OBS'],dateEnd:parsed.table['DATE-END'],relativeTimeErrorDays:parsed.table.TIERRELA,absoluteTimeErrorDays:parsed.table.TIERABSO||null},
    variables:{sapFlux:{sourceColumn:'SAP_FLUX',definition:'Simple Aperture Photometry flux',unit:'e-/s'},sapFluxError:{sourceColumn:'SAP_FLUX_ERR',uncertainty:'1-sigma',unit:'e-/s'},pdcsapFlux:{sourceColumn:'PDCSAP_FLUX',definition:'Pre-search Data Conditioning SAP flux',unit:'e-/s'},pdcsapFluxError:{sourceColumn:'PDCSAP_FLUX_ERR',uncertainty:'1-sigma',unit:'e-/s'},sapQuality:{sourceColumn:'SAP_QUALITY',definition:'Kepler pipeline bitmask; 0 means no flagged condition'}},
    processing:{adapter:'pcs-kepler-fits-lightcurve-v1',rowSelection:`All ${parsed.rows.length.toLocaleString('en-US')} source binary-table rows retained in original order.`,nullPolicy:'FITS NaN values become JSON null; no interpolation or filling.',fluxTransformation:'NONE',timeTransformation:'Column TIME preserved as BKJD; BJD = BKJD + 2454833.',qualityTransformation:'NONE'},
    rowCount:parsed.rows.length,finitePairedFluxCount:parsed.finite.length,qualityZeroFiniteCount:parsed.finite.filter(row=>row.sapQuality===0).length,rows:parsed.rows
  };
  snapshots.push(snapshot);
}
snapshots.sort((a,b)=>a.target.quarter-b.target.quarter);
if(new Set(snapshots.map(item=>item.target.quarter)).size!==snapshots.length)throw Error('Duplicate quarter in MAST audit');
if(!snapshots.find(item=>item.target.quarter===2))throw Error('Phase 7 Q2 absent from MAST audit');
const out=resolve(here,'source-snapshots/phase8'),catalog=[];await mkdir(out,{recursive:true});
for(const snapshot of snapshots){
  const quarter=snapshot.target.quarter;
  if(quarter===2){catalog.push({quarter,path:'source-snapshots/phase7/mast-kepler-dr25-kic757450-q2.json',sourceFitsSha256:snapshot.source.sha256,rowCount:snapshot.rowCount,finitePairedFluxCount:snapshot.finitePairedFluxCount,qualityZeroFiniteCount:snapshot.qualityZeroFiniteCount,time:snapshot.time});continue;}
  const name=`mast-kepler-dr25-kic757450-q${quarter}.json`,body=`${JSON.stringify(snapshot,null,2)}\n`;await writeFile(resolve(out,name),body);catalog.push({quarter,path:`source-snapshots/phase8/${name}`,sourceFitsSha256:snapshot.source.sha256,sourceSnapshotSha256:hash(Buffer.from(body)),rowCount:snapshot.rowCount,finitePairedFluxCount:snapshot.finitePairedFluxCount,qualityZeroFiniteCount:snapshot.qualityZeroFiniteCount,time:snapshot.time});
}
await writeFile(resolve(out,'catalog.json'),`${JSON.stringify({schemaVersion:'pcs-kepler-multi-quarter-source-catalog-v1',retrievedAt:'2026-10-28T01:15:00+08:00',canonicalObjectId:'kepler-target:757450',quarters:catalog},null,2)}\n`);
console.log(JSON.stringify({quarterCount:catalog.length,totalRows:catalog.reduce((sum,item)=>sum+item.rowCount,0),quarters:catalog},null,2));
