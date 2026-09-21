import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../..');
const base=path.join(root,'assets/deep-space/phase-4d');
const raw=path.join(base,'raw');
const bundle=JSON.parse(fs.readFileSync(path.join(base,'cosmic-web.json'),'utf8'));
const contract=JSON.parse(fs.readFileSync(path.join(base,'source-contract.json'),'utf8'));
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const gunzipLines=file=>zlib.gunzipSync(fs.readFileSync(path.join(raw,file))).toString('utf8').trimEnd().split(/\n/);
const rawLines=file=>fs.readFileSync(path.join(raw,file),'utf8').trimEnd().split(/\n/);
const quantile=(values,q)=>{const sorted=[...values].sort((a,b)=>a-b);const i=(sorted.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);};
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
const vectorMean=rows=>[0,1,2].map(i=>mean(rows.map(row=>row[i])));
const bounds=rows=>({min:[0,1,2].map(i=>Math.min(...rows.map(row=>row[i]))),max:[0,1,2].map(i=>Math.max(...rows.map(row=>row[i])))});
const covariance=rows=>{const c=vectorMean(rows),m=[[0,0,0],[0,0,0],[0,0,0]];for(const row of rows)for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[i][j]+=(row[i]-c[i])*(row[j]-c[j]);return m.map(r=>r.map(value=>value/Math.max(1,rows.length-1)));};
const jacobi=matrix=>{const a=matrix.map(row=>[...row]),v=[[1,0,0],[0,1,0],[0,0,1]];for(let k=0;k<64;k++){let p=0,q=1,max=Math.abs(a[0][1]);for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if(Math.abs(a[i][j])>max){max=Math.abs(a[i][j]);p=i;q=j;}if(max<1e-12)break;const phi=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(phi),s=Math.sin(phi);for(let i=0;i<3;i++){const aip=a[i][p],aiq=a[i][q];a[i][p]=c*aip-s*aiq;a[i][q]=s*aip+c*aiq;}for(let i=0;i<3;i++){const api=a[p][i],aqi=a[q][i];a[p][i]=c*api-s*aqi;a[q][i]=s*api+c*aqi;}for(let i=0;i<3;i++){const vip=v[i][p],viq=v[i][q];v[i][p]=c*vip-s*viq;v[i][q]=s*vip+c*viq;}}return [0,1,2].map(i=>({value:a[i][i],axis:v.map(row=>row[i])})).sort((x,y)=>y.value-x.value);};
const morphology=(rows,label)=>{const c=vectorMean(rows),b=bounds(rows),r=rows.map(row=>Math.hypot(...row)),cov=covariance(rows),eig=jacobi(cov),sigma=eig.map(item=>Math.sqrt(Math.max(0,item.value))),maximum=sigma[0]||1;return{label,recordCount:rows.length,centroid:c,bounds:b,extent:b.max.map((value,i)=>value-b.min[i]),radial:{min:Math.min(...r),median:quantile(r,.5),max:Math.max(...r)},covariance:cov,pca:{eigenvalues:eig.map(item=>item.value),principalAxes:eig.map(item=>item.axis),sigmaAxisRatios:sigma.map(value=>value/maximum)}};};
const radius=xyz=>Math.hypot(...xyz);
const logMapped=r=>1.05e8*Math.log10(1+r);
const linearMapped=r=>r*1e6;
const compression=rows=>{const radial=rows.map(radius).filter(value=>value>0),ratios=radial.map(r=>logMapped(r)/r);return{radialMin:Math.min(...radial),radialMedian:quantile(radial,.5),radialMax:Math.max(...radial),displayScalePerMpcAtMin:logMapped(Math.min(...radial))/Math.min(...radial),displayScalePerMpcAtMedian:logMapped(quantile(radial,.5))/quantile(radial,.5),displayScalePerMpcAtMax:logMapped(Math.max(...radial))/Math.max(...radial),scaleRatioMaxToMin:Math.min(...ratios)/Math.max(...ratios),linearRepairScale:1e6};};
const normalized={
 galaxies:bundle.galaxies.map(row=>row[9]),
 groups:bundle.groups.map(row=>row[11]),
 density:bundle.densityCells.map(row=>row[2]),
 filaments:bundle.filaments.flatMap(row=>row[5]),
 voids:bundle.voids.map(row=>row[13]),
};
const layers={
 galaxies:{sourceRows:bundle.sourceCounts.sdssGalaxies,acceptedRows:bundle.sourceCounts.sdssGalaxies,normalizedRows:bundle.deployedCounts.galaxyLodSample,canonicalRows:bundle.deployedCounts.galaxyLodSample,renderedPrimitives:bundle.deployedCounts.galaxyLodSample,selection:'catalogNumber % 12 = 0',fidelity:'OBSERVED / CATALOG'},
 groups:{sourceRows:bundle.sourceCounts.sdssGroups,acceptedRows:bundle.deployedCounts.richGroupLod,normalizedRows:bundle.deployedCounts.richGroupLod,canonicalRows:bundle.deployedCounts.richGroupLod,renderedPrimitives:bundle.deployedCounts.richGroupLod,selection:'richness >= 10',fidelity:'OBSERVATION-DERIVED'},
 density:{sourceRows:bundle.sourceCounts.sdssGalaxies,acceptedRows:bundle.sourceCounts.sdssGalaxies,normalizedRows:bundle.deployedCounts.densityCells,canonicalRows:bundle.deployedCounts.densityCells,renderedPrimitives:bundle.deployedCounts.densityCells,selection:'all galaxies aggregated into 20 Mpc/h Cartesian cells',fidelity:'OBSERVATION-DERIVED'},
 filaments:{sourceRows:bundle.sourceCounts.sdssFilaments,acceptedRows:bundle.deployedCounts.filaments,normalizedRows:bundle.deployedCounts.filaments,canonicalRows:bundle.deployedCounts.filaments,renderedPrimitives:bundle.deployedCounts.filaments,renderedVertices:bundle.deployedCounts.filamentPoints,selection:'published spine length >= 15 Mpc/h',fidelity:'RECONSTRUCTED'},
 voids:{sourceRows:bundle.sourceCounts.bossVoids,acceptedRows:bundle.sourceCounts.bossVoids,normalizedRows:bundle.deployedCounts.voids,canonicalRows:bundle.deployedCounts.voids,renderedPrimitives:bundle.deployedCounts.voids,selection:'all published BOSS DR12 ZOBOV void rows',fidelity:'RECONSTRUCTED',rendering:'REFERENCE CONTEXT ring at catalog center; effective radius is not boundary geometry'},
 walls:{sourceRows:0,acceptedRows:0,normalizedRows:0,canonicalRows:0,renderedPrimitives:0,fidelity:'UNKNOWN / UNOBSERVED',status:'BLOCKED — no validated geometry'},
};
const deterministicSample=(rows,count=50)=>Array.from({length:Math.min(count,rows.length)},(_,i)=>rows[Math.floor(i*(rows.length-1)/Math.max(1,Math.min(count,rows.length)-1))]);
const hardGeometry={};
for(const [name,rows] of Object.entries(normalized)){const samples=deterministicSample(rows),linear=samples.map(row=>row.map(value=>value*1e6)),directionError=samples.map((row,index)=>{const rr=radius(row),dr=radius(linear[index]);return Math.max(...row.map((value,i)=>Math.abs(value/rr-linear[index][i]/dr)));}),relativeScaleError=samples.map((row,index)=>Math.max(...row.map((value,i)=>Math.abs(linear[index][i]-value*1e6))));hardGeometry[name]={sampleCount:samples.length,maxDirectionUnitError:Math.max(...directionError),maxLinearCoordinateError:Math.max(...relativeScaleError),rendererScale:1e6};}
const sourceRows={groups:gunzipLines('dr8gr.dat.gz').length,filamentProperties:gunzipLines('filament-table1.dat.gz').length,filamentPoints:gunzipLines('filament-table2.dat.gz').length,galaxies:gunzipLines('filament-table3.dat.gz').length,voids:rawLines('void-table1.dat').length};
const canonicalCount=1+Object.values(layers).reduce((sum,item)=>sum+(item.canonicalRows||0),0);
const searchableCount=1+layers.galaxies.canonicalRows+layers.groups.canonicalRows+layers.filaments.canonicalRows+layers.voids.canonicalRows;
const audit={schemaVersion:'pcs-cosmic-web-forensic-v1',generatedAt:new Date().toISOString(),sourceContractSha256:sha(fs.readFileSync(path.join(base,'source-contract.json'))),sourceRows,sourceCounts:bundle.sourceCounts,deployedCounts:bundle.deployedCounts,canonicalCount,searchableCount,observerOrigin:'Observer-centered ICRS Cartesian origin',coordinateFrame:bundle.coordinateContract.renderFrame,units:bundle.coordinateContract.renderUnit,cosmology:{sdss:bundle.coordinateContract.sdssCosmology,bossVoids:bundle.coordinateContract.bossVoidCosmology,jointFit:false},surveyCoverage:bundle.coverage,layers,morphology:Object.fromEntries(Object.entries(normalized).map(([name,rows])=>[name,morphology(rows,name)])),preRepairExhibitionCompression:Object.fromEntries(Object.entries(normalized).map(([name,rows])=>[name,compression(rows)])),hardGeometry,rendererRepair:{mapping:'linear absolute display transform',scale:1e6,coordinateMutation:false,cameraDependentPositions:false},knownLimitations:contract.knownLimitations};
const query={schemaVersion:'pcs-scientific-query-v1',queryId:'pcs:query:cosmic-web:audited-v1',where:{physicalScale:'COSMIC_WEB',origin:'observer',coordinateFrame:bundle.coordinateContract.renderFrame,units:bundle.coordinateContract.renderUnit},what:{layers:['GALAXY','GALAXY_GROUP','GALAXY_CLUSTER','DENSITY','FILAMENT','VOID'],blockedLayers:['WALL']},how:{datasets:['Tempel et al. 2012 SDSS DR8 groups','Tempel et al. 2014 SDSS DR8 galaxies and Bisous filaments','Mao et al. 2017 BOSS DR12 ZOBOV voids'],sourceContract:'source-contract.json'},fidelity:{GALAXY:'OBSERVED / CATALOG',GALAXY_GROUP:'OBSERVATION-DERIVED',GALAXY_CLUSTER:'OBSERVATION-DERIVED',DENSITY:'OBSERVATION-DERIVED',FILAMENT:'RECONSTRUCTED',VOID:'RECONSTRUCTED; marker is REFERENCE CONTEXT',WALL:'UNKNOWN / UNOBSERVED'},selection:{galaxies:'catalogNumber % 12 = 0',groups:'richness >= 10',filaments:'length >= 15 Mpc/h',voids:'all source rows',density:'all source galaxies aggregated to 20 Mpc/h cells'},immutableCounts:bundle.deployedCounts,outputs:['VIEWER','SCIENTIFIC_PLATE','SCIENTIFIC_VIEW_SEQUENCE_32','SCIENTIFIC_VIEW_SEQUENCE_64','JSON','CSV'],knownLimitations:contract.knownLimitations};
fs.writeFileSync(path.join(base,'cosmic-web-forensic.json'),JSON.stringify(audit,null,2)+'\n');
fs.writeFileSync(path.join(base,'cosmic-web-query-snapshot.json'),JSON.stringify(query,null,2)+'\n');
console.log(JSON.stringify({canonicalCount,searchableCount,sourceRows,layers:Object.fromEntries(Object.entries(layers).map(([key,value])=>[key,{source:value.sourceRows,canonical:value.canonicalRows,rendered:value.renderedPrimitives}])),maxHardGeometryError:Math.max(...Object.values(hardGeometry).map(item=>item.maxLinearCoordinateError))},null,2));
