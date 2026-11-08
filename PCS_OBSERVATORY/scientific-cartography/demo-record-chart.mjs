const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const validSky = row => Number.isFinite(row?.raDeg) && row.raDeg >= 0 && row.raDeg < 360 && Number.isFinite(row.decDeg) && Math.abs(row.decDeg) <= 90;
export const longitudeDelta = (value, center) => ((value-center+180)%360+360)%360-180;
const round = value => Number(value.toFixed(5));
const width=760,height=440,left=90,right=700,top=80,bottom=335;

export function skyWindow(row, records, halfWidth=1) {
  if (!validSky(row) || !Number.isFinite(halfWidth) || halfWidth<=0 || halfWidth>10) throw Error('Valid source direction and bounded angular window required');
  const minDec=Math.max(-90,row.decDeg-halfWidth),maxDec=Math.min(90,row.decDeg+halfWidth);
  const points=records.filter(validSky).filter(r=>Math.abs(longitudeDelta(r.raDeg,row.raDeg))<=halfWidth&&r.decDeg>=minDec&&r.decDeg<=maxDec).map(r=>({id:r.id,
    x:round((left+right)/2-longitudeDelta(r.raDeg,row.raDeg)/(2*halfWidth)*(right-left)),
    y:round(top+(maxDec-r.decDeg)/(maxDec-minDec)*(bottom-top))}));
  return {points,minDec,maxDec,halfWidth,raCenter:row.raDeg};
}

function skyGeometry(row,records) {
  const view=skyWindow(row,records),ticks=[];
  for(let i=0;i<=4;i++){
    const x=left+i*(right-left)/4,ra=((row.raDeg+view.halfWidth-i*view.halfWidth/2)%360+360)%360;
    const y=top+i*(bottom-top)/4,dec=view.maxDec-i*(view.maxDec-view.minDec)/4;
    ticks.push(`<path d="M${x} ${top}V${bottom}M${left} ${y}H${right}" stroke="#274755"/><text x="${x}" y="360" text-anchor="middle">${ra.toFixed(3)}°</text><text x="80" y="${y+4}" text-anchor="end">${dec.toFixed(3)}°</text>`);
  }
  const dots=view.points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="${p.id===row.id?5:2}" fill="${p.id===row.id?'#ffbd66':'#81c6dc'}"><title>${esc(p.id)}</title></circle>`).join('');
  return {body:ticks.join('')+dots,labels:['Right ascension (degrees; increases left)','Declination (degrees)'],
    note:'Linear angular coordinate window · fixed-size markers · no object shape or physical distance implied'};
}

export function cartesianGeometry(row){
  const points=row.positionsMpcH||[row.positionMpcH];
  if(!points.length||points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('Source Cartesian coordinates required');
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const span=Math.max(xmax-xmin,ymax-ymin,1)*1.15,scale=Math.min(right-left,bottom-top)/span,cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
  const projected=points.map(([x,y])=>[round((left+right)/2+(x-cx)*scale),round((top+bottom)/2-(y-cy)*scale)]);
  let body=`<rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" fill="none" stroke="#537181"/>`;
  for(let i=0;i<=4;i++){
    const x=left+i*(right-left)/4,y=top+i*(bottom-top)/4;
    body+=`<path d="M${x} ${top}V${bottom}M${left} ${y}H${right}" stroke="#274755"/><text x="${x}" y="360" text-anchor="middle">${(cx+(x-(left+right)/2)/scale).toFixed(2)}</text><text x="80" y="${y+4}" text-anchor="end">${(cy-(y-(top+bottom)/2)/scale).toFixed(2)}</text>`;
  }
  body+=row.positionsMpcH?`<polyline points="${projected.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#ffbd66" stroke-width="2"/>`:`<circle cx="${projected[0][0]}" cy="${projected[0][1]}" r="5" fill="#ffbd66"/>`;
  return {body,projected,scale,labels:['ICRS Cartesian X (comoving Mpc/h)','ICRS Cartesian Y (comoving Mpc/h)'],
    note:row.positionsMpcH?'Source filament spine · equal axis scale · XY projection; Z retained in source data':'Source void center · equal axis scale · marker is not a void radius or boundary'};
}

export function recordChart(row,data){
  const geometry=data.kind==='sky'?skyGeometry(row,data.records):cartesianGeometry(row);
  const reference=row.sourceCoordinateFrame?`${row.sourceCoordinateFrame} · coordinate epoch: ${row.coordinateEpoch??'not supplied'}`:`${data.coordinateFrame} · ${data.referenceEpoch}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(row.name)} source coordinate chart"><title>${esc(row.name)} — ${esc(row.id)}</title><rect width="100%" height="100%" fill="#09131c"/><g font-family="sans-serif" font-size="11" fill="#abbcc5">${geometry.body}<text x="24" y="30" font-size="18" fill="#e6e0ce">${esc(row.name)}</text><text x="24" y="53">${esc(reference)}</text><text x="395" y="389" text-anchor="middle">${geometry.labels[0]}</text><text x="20" y="210" text-anchor="middle" transform="rotate(-90 20 210)">${geometry.labels[1]}</text><text x="24" y="423" font-size="10">${geometry.note}</text></g></svg>`;
}

export function recordExport(row,data){
  return {schemaVersion:'pcs-source-record-chart-v1',parentProductId:data.productId,record:row,
    coordinateFrame:data.coordinateFrame,units:data.units,referenceEpoch:data.referenceEpoch,
    scientificFidelity:data.scientificFidelity,sourceSnapshots:data.sourceSnapshots,
    limitations:data.limitations,nullPolicy:data.nullPolicy,...Object.fromEntries(['coordinateContract','sourceContract','sourceMetadata'].filter(key=>data[key]!=null).map(key=>[key,data[key]]))};
}
