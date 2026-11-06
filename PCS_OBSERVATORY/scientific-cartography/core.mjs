import {createHash} from "node:crypto";

export const CARTOGRAPHY_VERSION="pcs-scientific-cartography-1.0.0";
export const FRAME=Object.freeze({id:"HELIOCENTRIC_ECLIPTIC_J2000",referenceSystem:"ICRF",referencePlane:"Earth mean ecliptic at J2000.0",origin:"Sun",units:"AU"});
export const PALETTE_MODES=Object.freeze(["FULL","INDEXED_256","INDEXED_16","GRAY_256","GRAY_16"]);
export const ALL_PALETTE_MODES=Object.freeze(["FULL","INDEXED_256","INDEXED_128","INDEXED_64","INDEXED_32","INDEXED_16","INDEXED_8","GRAY_256","GRAY_16","BINARY"]);
export const J2000_OBLIQUITY_DEG=23.439291111;

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function utcToJulianDateUtc(value){const date=value instanceof Date?new Date(value):new Date(value);if(!Number.isFinite(date.getTime()))throw new RangeError("Invalid UTC epoch");return date.getTime()/86400000+2440587.5;}
export function eclipticToEquatorial([x,y,z]){const e=J2000_OBLIQUITY_DEG*Math.PI/180,c=Math.cos(e),s=Math.sin(e);return [x,y*c-z*s,y*s+z*c];}
export function transformPosition(position,{from="HELIOCENTRIC_ECLIPTIC_J2000",to="HELIOCENTRIC_ECLIPTIC_J2000",earthHeliocentricEclipticAu=null}={}){
  if(from!=="HELIOCENTRIC_ECLIPTIC_J2000")throw new RangeError(`Unsupported source frame: ${from}`);
  if(to==="HELIOCENTRIC_ECLIPTIC_J2000")return [...position];
  if(to==="HELIOCENTRIC_EQUATORIAL_J2000"||to==="ICRF_J2000_HELIOCENTRIC")return eclipticToEquatorial(position);
  if(to==="GEOCENTRIC_EQUATORIAL_J2000"){
    if(!earthHeliocentricEclipticAu)throw new RangeError("Earth heliocentric state required for geocentric transform");
    return eclipticToEquatorial(position.map((v,i)=>v-earthHeliocentricEclipticAu[i]));
  }
  throw new RangeError(`Unsupported target frame: ${to}`);
}
export function project([x,y,z],projection="XY"){
  if(projection==="XY")return [x,y];
  if(projection==="XZ")return [x,z];
  if(projection==="YZ")return [y,z];
  if(projection==="ORTHOGRAPHIC")return [0.866*x-0.5*y,0.25*x+0.433*y-z];
  throw new RangeError(`Unsupported projection: ${projection}`);
}
export function scalePosition(position,scale){
  if(scale.mode==="PHYSICAL")return position;
  if(scale.mode!=="SCHEMATIC_ASINH")throw new RangeError(`Unsupported scale mode: ${scale.mode}`);
  const radius=Math.hypot(...position);if(radius===0)return [...position];
  const mapped=Math.asinh(radius/scale.softeningAu)*scale.softeningAu;
  return position.map(value=>value*mapped/radius);
}
export function projectRaDec(raDeg,decDeg,{width=1440,height=720}={}){
  if(!Number.isFinite(raDeg)||!Number.isFinite(decDeg))throw new RangeError("Finite RA/Dec required");
  return [((360-((raDeg%360+360)%360))/360)*width,((90-clamp(decDeg,-90,90))/180)*height];
}
export function normalize(values,{mode="linear",range=null,percentile=[2,98]}={}){
  const finite=values.filter(Number.isFinite);if(!finite.length)return {values:values.map(()=>null),metadata:{mode,range:null}};
  const sorted=[...finite].sort((a,b)=>a-b),pick=p=>sorted[Math.round((sorted.length-1)*p/100)];
  let lo=range?.[0]??Math.min(...finite),hi=range?.[1]??Math.max(...finite),transform=x=>x;
  if(mode==="log"){transform=x=>Math.log10(Math.max(Number.MIN_VALUE,x));lo=transform(lo);hi=transform(hi);}
  else if(mode==="sqrt"){transform=x=>Math.sqrt(Math.max(0,x));lo=transform(lo);hi=transform(hi);}
  else if(mode==="percentile"){lo=pick(percentile[0]);hi=pick(percentile[1]);}
  else if(mode==="z-score"){const mean=finite.reduce((a,b)=>a+b,0)/finite.length,sd=Math.sqrt(finite.reduce((s,x)=>s+(x-mean)**2,0)/finite.length)||1;transform=x=>(x-mean)/sd;lo=-3;hi=3;}
  else if(!["linear","physical-range"].includes(mode))throw new RangeError(`Unsupported normalization: ${mode}`);
  const span=hi-lo||1;return {values:values.map(x=>Number.isFinite(x)?clamp((transform(x)-lo)/span,0,1):null),metadata:{mode,range:[lo,hi],percentile:mode==="percentile"?percentile:null}};
}
export function quantize(normalizedValues,levels){const count=Math.floor(Number(levels));if(count<2||count>256)throw new RangeError("Quantization levels must be 2–256");return {indices:normalizedValues.map(x=>x===null?null:Math.round(clamp(x,0,1)*(count-1))),metadata:{levels:count,inputRange:[0,1],affectsScientificData:false}};}
export function palette(mode){
  const shared={background:"#101315",paper:"#e6e0ce",grid:"#626a69",minor:"#39403f",sun:"#f4d35e",planet:"#d8d2be",earth:"#75a9c9",halley:"#e4774f",stream:"#9abf88",accent:"#b9a66a"};
  if(mode==="FULL"||["INDEXED_256","INDEXED_128","INDEXED_64","INDEXED_32"].includes(mode))return shared;
  if(mode==="INDEXED_16"||mode==="INDEXED_8")return {...shared,background:"#111513",paper:"#ded8c4",grid:"#606864",minor:"#383f3c",sun:"#d7c35e",planet:"#c9c4b3",earth:"#78a5b6",halley:"#c66d50",stream:"#8eaa80",accent:"#ae9e68"};
  if(mode==="GRAY_256")return {background:"#111",paper:"#e5e5e0",grid:"#777",minor:"#3d3d3d",sun:"#f0f0e8",planet:"#c8c8c2",earth:"#aaa",halley:"#ddd",stream:"#999",accent:"#bbb"};
  if(mode==="GRAY_16")return {background:"#111",paper:"#ddd",grid:"#777",minor:"#333",sun:"#eee",planet:"#bbb",earth:"#999",halley:"#ccc",stream:"#888",accent:"#aaa"};
  if(mode==="BINARY")return {background:"#000",paper:"#fff",grid:"#fff",minor:"#fff",sun:"#fff",planet:"#fff",earth:"#fff",halley:"#fff",stream:"#fff",accent:"#fff"};
  throw new RangeError(`Unsupported palette: ${mode}`);
}
export function geometryHash(value){return createHash("sha256").update(JSON.stringify(value)).digest("hex");}
export function svgEscape(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}
export function pathD(points,map){return points.map((point,index)=>{const [x,y]=map(point);return `${index?"L":"M"}${x.toFixed(3)},${y.toFixed(3)}`;}).join(" ");}

export function renderOrbitSvg(figure,mode="FULL"){
  const p=palette(mode),W=1600,H=1200,cx=800,cy=615,plot=500,extent=figure.scale.renderExtent,map=point=>{const [x,y]=project(scalePosition(point,figure.scale),figure.projection);return [cx+x/extent*plot,cy-y/extent*plot];};
  const ticks=[];for(let i=-5;i<=5;i++){const x=cx+i*plot/5,y=cy+i*plot/5;ticks.push(`<line x1="${x}" y1="${cy-plot}" x2="${x}" y2="${cy+plot}" class="grid ${i===0?"axis":""}"/>`,`<line x1="${cx-plot}" y1="${y}" x2="${cx+plot}" y2="${y}" class="grid ${i===0?"axis":""}"/>`);}
  const orbits=figure.orbits.map(o=>`<path d="${pathD(o.points,map)}" class="orbit ${o.kind}"/><text x="${map(o.labelPoint)[0]+5}" y="${map(o.labelPoint)[1]-5}" class="small">${svgEscape(o.label)}</text>`).join("");
  const bodies=figure.bodies.map(b=>{const [x,y]=map(b.positionAu),[dx,dy]=b.labelOffset||[9,-8];return `<g><circle cx="${x}" cy="${y}" r="${b.id==='sun'?7:4}" class="body ${b.kind}"/><line x1="${x-7}" y1="${y}" x2="${x+7}" y2="${y}" class="cross"/><line x1="${x}" y1="${y-7}" x2="${x}" y2="${y+7}" class="cross"/><text x="${x+dx}" y="${y+dy}" class="label">${svgEscape(b.label)}</text></g>`;}).join("");
  const marks=figure.markers.map(m=>{const [x,y]=map(m.positionAu),[dx,dy]=m.labelOffset||[9,16];return `<g><circle cx="${x}" cy="${y}" r="5" class="marker ${m.kind}"/><text x="${x+dx}" y="${y+dy}" class="small">${svgEscape(m.label)}</text></g>`;}).join("");
  const directions=(figure.directionMarkers||[]).map(d=>{const [x1,y1]=map(d.from),[x2,y2]=map(d.to);return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="direction" marker-end="url(#arrowhead)"/>`;}).join("");
  const rel=(figure.relationships||[]).map(r=>`<path d="${pathD(r.points,map)}" class="relationship ${r.kind}"/><text x="${map(r.labelPoint)[0]+7}" y="${map(r.labelPoint)[1]}" class="small">${svgEscape(r.label)}</text>`).join("");
  const legend=figure.legend.map((x,i)=>`<text x="1160" y="${244+i*27}" class="legend">${svgEscape(x)}</text>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc"><title id="title">${svgEscape(figure.title)}</title><desc id="desc">Scientific orbit chart. Geometry is computed before palette application.</desc><style>
  svg{background:${p.background};color:${p.paper};font-family:"IBM Plex Mono","Courier New",monospace}.frame{fill:none;stroke:${p.paper};stroke-width:1}.grid{stroke:${p.minor};stroke-width:.7;stroke-dasharray:2 7}.axis{stroke:${p.grid};stroke-dasharray:none}.orbit{fill:none;stroke:${p.planet};stroke-width:1}.orbit.halley{stroke:${p.halley};stroke-width:1.8;stroke-dasharray:11 5}.body{fill:${p.planet};stroke:${p.background};stroke-width:1}.body.sun{fill:${p.sun}}.body.earth{fill:${p.earth}}.cross{stroke:${p.paper};stroke-width:.7}.marker{fill:${p.background};stroke:${p.accent};stroke-width:1.8}.marker.perihelion{stroke:${p.halley}}.relationship{fill:none;stroke:${p.stream};stroke-width:4;stroke-dasharray:3 8;opacity:.85}.label,.small,.legend,.meta{fill:${p.paper}}.label{font-size:14px}.small{font-size:12px}.legend{font-size:14px}.meta{font-size:15px}.heading{fill:${p.paper};font-size:28px;font-weight:700;letter-spacing:2px}.sub{fill:${p.paper};font-size:14px;letter-spacing:1px}.rule{stroke:${p.paper};stroke-width:1}.arrow{fill:${p.halley}}
  .direction{stroke:${p.halley};stroke-width:1.6}.node{stroke:${p.stream}}
  </style><defs><marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" class="arrow"/></marker></defs><rect x="28" y="28" width="1544" height="1144" class="frame"/><text x="70" y="78" class="heading">${svgEscape(figure.title)}</text><text x="70" y="108" class="sub">FRAME: ${svgEscape(figure.frame.id)} · EPOCH: ${svgEscape(figure.epoch)}</text><text x="70" y="132" class="sub">PROJECTION: ${figure.projection} · ${svgEscape(figure.scale.label)} · PALETTE: ${mode}</text><line x1="70" y1="154" x2="1530" y2="154" class="rule"/><g>${ticks.join("")}${orbits}${rel}${directions}${bodies}${marks}</g><g><text x="1160" y="205" class="sub">LEGEND / DATA NOTES</text>${legend}</g><text x="70" y="1120" class="meta">SOURCE: ${svgEscape(figure.sourceFooter)}</text><text x="70" y="1144" class="meta">RENDERER: ${CARTOGRAPHY_VERSION} · GEOMETRY SHA-256: ${figure.geometryHash}</text></svg>`;
}

export function renderSkySvg(figure,mode="FULL"){
  const p=palette(mode),W=1600,H=900,map=point=>projectRaDec(point.raDeg,point.decDeg,{width:1400,height:620}).map((v,i)=>v+(i?170:100));
  const grid=[];for(let ra=0;ra<=360;ra+=30){const x=100+(360-ra)/360*1400;grid.push(`<line x1="${x}" y1="170" x2="${x}" y2="790" class="grid"/><text x="${x}" y="812" text-anchor="middle" class="small">${ra}°</text>`);}for(let dec=-60;dec<=60;dec+=30){const y=170+(90-dec)/180*620;grid.push(`<line x1="100" y1="${y}" x2="1500" y2="${y}" class="grid"/><text x="80" y="${y+4}" text-anchor="end" class="small">${dec}°</text>`);}
  const radiants=figure.radiants.map(r=>{const [x,y]=map(r);return `<g><circle cx="${x}" cy="${y}" r="9" class="radiant"/><line x1="${x-15}" y1="${y}" x2="${x+15}" y2="${y}" class="cross"/><line x1="${x}" y1="${y-15}" x2="${x}" y2="${y+15}" class="cross"/><text x="${x+18}" y="${y-12}" class="label">${svgEscape(r.name)}</text><text x="${x+18}" y="${y+8}" class="small">RA ${r.raDeg}° · DEC ${r.decDeg}° · ${r.velocityKmS} km/s</text></g>`;}).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>svg{background:${p.background};font-family:"IBM Plex Mono","Courier New",monospace}.frame{fill:none;stroke:${p.paper}}.grid{stroke:${p.minor};stroke-width:.7;stroke-dasharray:2 7}.radiant{fill:${p.background};stroke:${p.stream};stroke-width:2}.cross{stroke:${p.paper};stroke-width:.8}.heading,.sub,.label,.small,.meta{fill:${p.paper}}.heading{font-size:28px;font-weight:700;letter-spacing:2px}.sub,.meta{font-size:14px}.label{font-size:16px}.small{font-size:12px}</style><rect x="28" y="28" width="1544" height="844" class="frame"/><text x="70" y="75" class="heading">${svgEscape(figure.title)}</text><text x="70" y="108" class="sub">FRAME: ICRF / J2000 · PROJECTION: EQUIRECTANGULAR RA/DEC · EPOCH: ${svgEscape(figure.epoch)}</text><text x="70" y="132" class="sub">CONSTELLATION BOUNDARIES: NOT DEPLOYED · RADIANT COORDINATES REMAIN PRIMARY</text>${grid.join("")}${radiants}<text x="70" y="855" class="meta">${svgEscape(figure.sourceFooter)} · PALETTE ${mode}</text></svg>`;
}
