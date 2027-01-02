(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.APEXCore=api})(globalThis,function(){
'use strict';
const columns='dp_id,instrument,febe,object,project_id,prog_id,date_obs,release_date,ra,dec,exposure,dp_type,dp_tech,scannum,line,freq,restfreq,skyfreq,bwid,freqres,channels,npols,lambda_min,lambda_max'.split(',');
const units={date_obs:'TAI',release_date:'UTC',ra:'deg · FK5 J2000',dec:'deg · FK5 J2000',exposure:'s',freq:'GHz',restfreq:'Hz',skyfreq:'Hz',bwid:'GHz',freqres:'— (TAP schema: unspecified)',channels:'count',npols:'count',lambda_min:'nm',lambda_max:'nm'};
const numeric=new Set(['ra','dec','exposure','scannum','freq','restfreq','skyfreq','bwid','freqres','channels','npols','lambda_min','lambda_max']);
const endpoint='https://archive.eso.org/tap_obs/sync', cutoff='2027-01-02',cap=100;
const instruments=['APEXBOL','APEXHET'];
function csv(text){
 if(typeof text!=='string'||text.length>2000000)throw Error('CSV size');
 let out=[],row=[],v='',quoted=false,closed=false,start=true;
 const push=()=>{row.push(v);v='';start=true;closed=false};const line=()=>{push();out.push(row);row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){v+='"';i++}else{quoted=false;closed=true}}else v+=c;continue}
 if(c===',' ){push()}else if(c==='\n'){line()}else if(c==='\r'&&text[i+1]==='\n'){i++;line()}else if(c==='"'&&start){quoted=true;start=false}else{if(closed||c==='"')throw Error('CSV quoting');v+=c;start=false}}
 if(quoted)throw Error('CSV incomplete');if(row.length||v||closed)line();return out
}
function validate(row){
 if(!Array.isArray(row)||row.length!==columns.length)throw Error('column count');
 const r=row.map((x,i)=>{if(x===null||x==='')return null;if(typeof x!=='string'&&typeof x!=='number')throw Error('value type');if(numeric.has(columns[i])){if(typeof x==='string'&&!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(x))throw Error('non-numeric value');const n=Number(x);if(!Number.isFinite(n))throw Error('nonfinite');return n}return String(x)});
 if(!/^APEX(?:HET|BOL)\.\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(r[0]||'')||!instruments.includes(r[1])||!r[0].startsWith(r[1]+'.'))throw Error('identifier');
 if(!/^\d{4}-\d{2}-\d{2}T/.test(r[6]||'')||!/^\d{4}-\d{2}-\d{2}T/.test(r[7]||'')||!(r[7]<cutoff))throw Error('release date');
 return r
}
function parse(text){const [head,...rows]=csv(text.replace(/^\uFEFF/,''));if(JSON.stringify(head)!==JSON.stringify(columns))throw Error('unexpected schema');if(rows.length>cap+1)throw Error('row limit');return rows.map(validate)}
function coord(r){return Number.isFinite(r[8])&&r[8]>=0&&r[8]<360&&Number.isFinite(r[9])&&r[9]>=-90&&r[9]<=90}
const rad=Math.PI/180;
function dist(r,ra,dec){if(!coord(r))return Infinity;const a=(r[9]-dec)*rad,b=(r[8]-ra)*rad;return 2*Math.asin(Math.min(1,Math.sqrt(Math.sin(a/2)**2+Math.cos(dec*rad)*Math.cos(r[9]*rad)*Math.sin(b/2)**2)))/rad}
function normalize(o){const inst=o.instrument||'all';if(inst!=='all'&&!instruments.includes(inst))throw Error('instrument');const q={mode:o.mode,instrument:inst};
 if(o.mode==='id'){q.id=String(o.id||'').trim();if(!/^APEX(?:HET|BOL)\.\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(q.id))throw Error('exact APEX ID')}
 else if(o.mode==='cone'){for(const k of ['ra','dec','radius']){if(o[k]===''||o[k]===null||o[k]===undefined||!Number.isFinite(Number(o[k])))throw Error('coordinate');q[k]=Number(o[k])}if(q.ra<0||q.ra>=360||q.dec< -90||q.dec>90||q.radius<0.001||q.radius>2)throw Error('bounded cone')}
 else throw Error('query mode');return q}
function matches(r,q){return (q.instrument==='all'||r[1]===q.instrument)&&(q.mode==='id'?r[0]===q.id:dist(r,q.ra,q.dec)<=q.radius+1e-6)}
function adql(q){let p=["telescope='APEX-12m'","dp_cat='SCIENCE'","release_date < '"+cutoff+"'"];if(q.instrument!=='all')p.push("instrument='"+q.instrument+"'");if(q.mode==='id')p.push("dp_id='"+q.id+"'");else p.push("ra >= 0","ra < 360","dec >= -90","dec <= 90","dec >= "+Math.max(-90,q.dec-q.radius),"dec <= "+Math.min(90,q.dec+q.radius),"SIN(dec * "+rad+") * "+Math.sin(q.dec*rad)+" + COS(dec * "+rad+") * "+Math.cos(q.dec*rad)+" * COS((ra - "+q.ra+") * "+rad+") >= "+Math.cos(q.radius*rad));return 'SELECT TOP '+(cap+1)+' '+columns.join(',')+' FROM ist.apex WHERE '+p.join(' AND ')+' ORDER BY dp_id,febe,restfreq,skyfreq'}
function url(q){return endpoint+'?'+new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'csv',QUERY:adql(q)})}
function decode(text,q){const rows=parse(text);if(rows.some(r=>!matches(r,q)))throw Error('out-of-scope row');return {rows:rows.slice(0,cap),truncated:rows.length>cap}}
function mapPoint(r,w,h){return coord(r)?[40+(360-r[8])*(w-64)/360,24+(90-r[9])*(h-62)/180]:null}
return{columns,units,cutoff,cap,endpoint,csv,validate,parse,coord,dist,normalize,matches,adql,url,decode,mapPoint}
});
