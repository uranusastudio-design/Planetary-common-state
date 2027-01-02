/* PCS VISTA VHS DR5 v3: isolated ESO TAP keyset paging. No credentials or fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VHS_LIVE=api;})(globalThis,function(){
'use strict';
const ENDPOINT='https://archive.eso.org/tap_cat/sync', TABLE='safcat.VHS_CAT_V3';
const COLUMNS=Object.freeze(['SOURCENAME','SOURCEID','RA2000','DEC2000','MERGEDCLASS','PRIMARY_SOURCE',...['Y','J','H','KS'].flatMap(b=>['APERMAG3','APERMAG3ERR','MJD','ERRBITS','PPERRBITS'].map(c=>b+c))]);
const MAX_BYTES=1024*1024, ID_MAX=9223372036854775807n;
function id(v){const s=String(v);if(!/^[1-9][0-9]{0,18}$/.test(s)||BigInt(s)>ID_MAX)throw Error('invalid ID');return s}
function number(v,min,max){if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()===''||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][-+]?\d+)?$/.test(String(v).trim()))throw Error('invalid coordinate');const n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw Error('invalid coordinate');return n}
function canonical(input){if(!input||typeof input!=='object')throw Error('invalid query');const limit=Number(input.limit);if(![25,50,100].includes(limit))throw Error('invalid page size');const band=String(input.band??'all').toUpperCase();if(!['ALL','Y','J','H','KS'].includes(band))throw Error('invalid band');const primary=String(input.primary??'all');if(!['all','0','1'].includes(primary))throw Error('invalid primary');
 const q={mode:input.mode,limit,band,primary};
 if(q.mode==='cone'){q.ra=number(input.ra,0,360);if(q.ra===360)throw Error('RA must be <360');q.dec=number(input.dec,-90,90);q.radius=number(input.radius,0.000001,0.5);}
 else if(q.mode==='id')q.id=id(input.id);
 else if(q.mode==='name'){const n=String(input.name).trim();if(!/^VHS J[0-9]{6}\.[0-9]{2}[+-][0-9]{6}\.[0-9]$/.test(n))throw Error('invalid VHS name');q.name=n;}
 else throw Error('invalid query mode');return Object.freeze(q);
}
function query(input,cursor=null){const q=canonical(input);const clauses=[];
 if(q.mode==='cone')clauses.push(`1=CONTAINS(POINT('ICRS',RA2000,DEC2000),CIRCLE('ICRS',${q.ra},${q.dec},${q.radius}))`);
 if(q.mode==='id')clauses.push('SOURCEID='+q.id);
 if(q.mode==='name')clauses.push("SOURCENAME='"+q.name+"'");
 if(q.band!=='ALL')clauses.push(q.band+'APERMAG3 IS NOT NULL');
 if(q.primary!=='all')clauses.push('PRIMARY_SOURCE='+q.primary);
 if(cursor!==null)clauses.push('SOURCEID>'+id(cursor));
 return `SELECT TOP ${q.limit+1} ${COLUMNS.join(',')} FROM ${TABLE} WHERE ${clauses.join(' AND ')} ORDER BY SOURCEID`;
}
function requestURL(input,cursor){const u=new URL(ENDPOINT);u.search=new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'csv',QUERY:query(input,cursor)});return u.toString()}
function csv(text){if(typeof text!=='string'||text.length>MAX_BYTES)throw Error('oversize or invalid response');text=text.replace(/^\uFEFF/,'');const records=[];let record=[],field='',quoted=false,closed=false;
 function commitField(){record.push(field);field='';closed=false}
 function commitRow(){commitField();records.push(record);record=[]}
 for(let i=0;i<text.length;i++){let ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=ch;continue}
 if(closed&&ch!==','&&ch!=='\n'&&ch!=='\r')throw Error('invalid quote terminator');
 if(ch==='"'){if(field||closed)throw Error('invalid CSV quote');quoted=true}
 else if(ch===',')commitField();else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;commitRow()}else field+=ch;
 }if(quoted)throw Error('unterminated CSV quote');if(field||record.length||closed)commitRow();return records}
function separation(a,d,b,e){const k=Math.PI/180, h=Math.sin((e-d)*k/2)**2+Math.cos(d*k)*Math.cos(e*k)*Math.sin((b-a)*k/2)**2;return 2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))/k}
function parse(text,input,cursor=null){const q=canonical(input), records=csv(text);const header=records.shift();if(!header||header.length!==COLUMNS.length||header.some((x,i)=>x!==COLUMNS[i]))throw Error('ESO response schema mismatch');
 if(records.length>q.limit+1)throw Error('ESO row limit mismatch');let previous=cursor===null?0n:BigInt(id(cursor));const result=records.map(row=>{
 if(row.length!==COLUMNS.length)throw Error('ESO row width mismatch');
 const r=Object.fromEntries(COLUMNS.map((c,i)=>[c,row[i]===''?null:row[i]]));
 if(!r.SOURCENAME||r.SOURCEID===null)throw Error('missing source identity');
 let current=BigInt(id(r.SOURCEID));if(current<=previous)throw Error('non-increasing source ID');previous=current;
 const ra=number(r.RA2000,0,360),dec=number(r.DEC2000,-90,90);if(ra===360)throw Error('invalid source RA');
 if(q.mode==='cone'&&separation(q.ra,q.dec,ra,dec)>q.radius+1e-8)throw Error('row outside cone');
 if(q.mode==='id'&&r.SOURCEID!==q.id)throw Error('ID mismatch');if(q.mode==='name'&&r.SOURCENAME!==q.name)throw Error('name mismatch');
 if(r.PRIMARY_SOURCE===null||!['0','1','0.0','1.0'].includes(r.PRIMARY_SOURCE))throw Error('invalid primary flag');
 if(q.primary!=='all'&&Number(r.PRIMARY_SOURCE)!==Number(q.primary))throw Error('primary filter mismatch');
 if(r.MERGEDCLASS!==null&&![-9,-3,-2,-1,0,1].includes(number(r.MERGEDCLASS,-9,1)))throw Error('invalid morphology flag');
 for(const key of COLUMNS.slice(6)){if(r[key]===null)continue;const n=number(r[key],-Number.MAX_VALUE,Number.MAX_VALUE);if(key.endsWith('APERMAG3ERR')&&n<0)throw Error('negative uncertainty');if(key.endsWith('MJD')&&(n<55138||n>57845))throw Error('epoch outside release');if(key.endsWith('ERRBITS')&&!Number.isInteger(n))throw Error('invalid flags');}
 if(q.band!=='ALL'&&r[q.band+'APERMAG3']===null)throw Error('band filter mismatch');return Object.freeze(r);
 });
 const rows=result.slice(0,q.limit);return Object.freeze({rows:Object.freeze(rows),hasMore:result.length>q.limit,nextCursor:result.length>q.limit?rows.at(-1).SOURCEID:null,query:q});
}
async function fetchPage(input,cursor,signal,fetcher=fetch){const url=requestURL(input,cursor);const response=await fetcher(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal,headers:{Accept:'text/csv'}});
 if(!response.ok)throw Error('ESO HTTP '+response.status);
 const type=response.headers.get('content-type')||'';if(!/(?:csv|text\/plain|octet-stream)/i.test(type))throw Error('ESO content type mismatch');
 const length=response.headers.get('content-length');if(length!==null&&Number(length)>MAX_BYTES)throw Error('ESO response too large');
 const reader=response.body?.getReader();if(!reader)throw Error('ESO response missing body');let size=0,text='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw Error('ESO size limit')}text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}
 return {...parse(text,input,cursor),source:ENDPOINT,table:TABLE,retrievedAt:new Date().toISOString(),adql:query(input,cursor)};
}
return Object.freeze({ENDPOINT,TABLE,COLUMNS,MAX_BYTES,canonical,query,requestURL,csv,parse,separation,fetchPage});
});
