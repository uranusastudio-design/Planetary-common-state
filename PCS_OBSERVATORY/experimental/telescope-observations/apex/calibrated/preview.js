'use strict';
(() => {
const d=window.PCS_APEX_ORION, $=id=>document.getElementById(id);
const keys=['status','title','scope','shape','channels','band','explore','pixel','chartNote','table','quality','warning','subset','total','finite','missing','all','err','source','release','original','json','processing'];
const tr={
 'zh-TW':['DS-SOUTH-09B · 限定像素樣本 · 頻段內極端值待核對','Orion 獵戶座校準光譜','一份 ESO 公開 CONCERTO 光譜立方體的六個固定像素。不是完整 APEX 星表。','原始立方體尺寸（x × y × 頻率）','公布頻段內的通道','研究團隊公布頻段','選擇觀測像素','原始 FITS 像素（從 0 開始）','頻譜為亮度溫度（K），線段為原始 RMSE；未重校準。缺值不連線。其他頻段保留於 JSON。','查看原始通道及誤差','資料品質與範圍','原始立方體存在大範圍缺值及極端值，包含公布頻段內；有限數值不代表科學品質合格。固定樣本像素，不進行天體分類或譜線識別。','範圍','總數','有限','缺值','全部通道','原始 STAT_EXT 是 RMSE（K），沒有將 FITS FLUXERR=0.15 的整體通量不確定度合併進 RMSE。','科學來源與授權','ESO 正式說明','原始 FITS（106.8 MB）','樣本 / SHA-256 / 品質 JSON','PCS 僅讀取原始 FITS、轉換 WCS、選取像素及將 NaN 轉為 null，未修改校準數值。'],
 en:['DS-SOUTH-09B · Bounded pixel samples · In-band extremes pending review','Orion calibrated spectrum','Six fixed pixels from one public ESO CONCERTO cube, not the complete APEX catalogue.','Native cube shape (x × y × frequency)','Channels in published band','Published science band','Choose observation pixel','Native FITS pixel (zero-based)','Brightness temperature (K); bars are original RMSE. No recalibration. Missing values are not connected. Other channels remain in JSON.','Native channels and errors','Data quality and scope','The cube contains extensive missing and extreme values, including within the published band. Finite values are not proof of scientific validity. Fixed sample pixels only; no object classification or line identification.','Subset','Total','Finite','Missing','All channels','STAT_EXT is RMSE (K); the FITS FLUXERR=0.15 overall flux uncertainty is not combined with RMSE.','Scientific source and licence','ESO release description','Original FITS (106.8 MB)','Samples / SHA-256 / quality JSON','PCS reads the original FITS, transforms WCS, selects pixels and maps NaN to null. Calibrated numbers are unchanged.'],
 ja:['DS-SOUTH-09B · 限定画素サンプル · 帯域内極端値は確認待ち','オリオン座の較正済みスペクトル','ESO 公開 CONCERTO キューブ1件の固定6画素。APEX 全カタログではありません。','元のキューブ寸法（x × y × 周波数）','公表帯域内のチャネル','公表科学帯域','観測画素を選択','元の FITS 画素（0 始まり）','輝度温度（K）と元の RMSE。再較正なし。欠損値は結びません。他の帯域は JSON に保存。','元のチャネルと誤差','データ品質と範囲','公表帯域内にも欠損値と極端値が多数あります。有限値は科学的妥当性を保証しません。固定画素サンプルのみ。天体分類や輝線同定は行いません。','範囲','総数','有限','欠損','全チャネル','STAT_EXT は RMSE（K）。FITS FLUXERR=0.15 の全体フラックス不確かさは加えていません。','科学的出典とライセンス','ESO 公表資料','元 FITS（106.8 MB）','サンプル / SHA-256 / 品質 JSON','元 FITS の読み取り・WCS 変換・画素選択・NaN の null 化のみ実施。較正済み数値は未変更。'],
 ko:['DS-SOUTH-09B · 제한된 픽셀 샘플 · 대역 내 극단값 검토 대기','오리온자리 보정 스펙트럼','ESO 공개 CONCERTO 큐브 1개의 고정 픽셀 6개입니다. 전체 APEX 목록은 아닙니다.','원본 큐브 크기 (x × y × 주파수)','공개 주파수 대역 내 채널','공개 과학 대역','관측 픽셀 선택','원본 FITS 픽셀 (0부터 시작)','밝기 온도(K) 및 원본 RMSE. 재보정하지 않았습니다. 결측값은 연결하지 않으며 다른 채널은 JSON에 보존합니다.','원본 채널 및 오차','데이터 품질 및 범위','공개 대역 안에도 많은 결측값과 극단값이 있습니다. 유한값이라고 과학적으로 유효한 것은 아닙니다. 고정 사례 픽셀만 표시하며 천체 분류나 스펙트럼선 식별은 하지 않습니다.','범위','전체','유한','결측','전체 채널','STAT_EXT는 RMSE(K)입니다. FITS FLUXERR=0.15 전체 플럭스 불확실도는 합산하지 않았습니다.','과학 출처 및 라이선스','ESO 공개 설명','원본 FITS (106.8 MB)','샘플 / SHA-256 / 품질 JSON','원본 FITS 읽기, WCS 변환, 픽셀 선택, NaN을 null로 변환만 수행했습니다. 보정된 수치는 변경하지 않았습니다.']
};
let lang=tr[new URLSearchParams(location.search).get('lang')]?new URLSearchParams(location.search).get('lang'):'zh-TW';
$('lang').value=lang;
d.samples.forEach((p,i)=>{let o=document.createElement('option');o.value=String(i);o.textContent='('+p.x+', '+p.y+')';$('pixel').append(o);});
const copy={
 'zh-TW': ['公布頻段內有值的通道','此像素在公布頻段內無有效數值'],
 en:['Finite channels in published band','No finite samples in the published band'],
 ja:['公表帯域内の有限値チャネル','公表帯域内に有限値なし'],
 ko:['공개 대역 유한 채널','공개 대역 내 유한값 없음']};
function draw(){
 const p=d.samples[+$('pixel').value],f=d.original_frequency_GHz,band=d.in_documented_band;
 $('coords').textContent='ICRS RA '+p.ra_deg.toFixed(6)+'° · Dec '+p.dec_deg.toFixed(6)+'°';
 const rows=[];let points=[];
 for(let i=0;i<f.length;i++)if(band[i]){
  const s=p.signal_K[i],e=p.rmse_K[i];const row=document.createElement('tr');
  for(const v of [i,f[i].toFixed(6),s===null?'—':s.toPrecision(8),e===null?'—':e.toPrecision(8)]){const td=document.createElement('td');td.textContent=v;row.append(td);}rows.push(row);
  if(s!==null&&e!==null)points.push({i,f:f[i],s,e});
 }
 $('rows').replaceChildren(...rows);
 $('result').textContent=points.length?copy[lang][0]+': '+points.length+' / 60':copy[lang][1]+' (0 / 60)';
 const c=$('plot'),r=c.getBoundingClientRect(),ratio=window.devicePixelRatio||1;
 c.width=Math.round(r.width*ratio);c.height=Math.round(r.height*ratio);
 const ctx=c.getContext('2d');ctx.scale(ratio,ratio);
 const w=r.width,h=r.height,L=56,R=16,T=24,B=40;
 const W=w-L-R,H=h-T-B;let lo=-1,hi=1;
 if(points.length){lo=Math.min(0,...points.map(v=>v.s-v.e));hi=Math.max(0,...points.map(v=>v.s+v.e));const pad=(hi-lo||1)*.05;lo-=pad;hi+=pad;}
 const x=f=>L+(f-130)/180*W,y=v=>T+(hi-v)/(hi-lo)*H;
 ctx.font='11px system-ui';ctx.textAlign='right';ctx.strokeStyle='#31425a';ctx.fillStyle='#b4c3d5';
 for(let j=0;j<=4;j++){const v=lo+(hi-lo)*j/4,yy=y(v);ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(w-R,yy);ctx.stroke();ctx.fillText(v.toPrecision(3),L-5,yy+4);}
 ctx.textAlign='center';for(const v of [130,175,220,265,310]){let xx=x(v);ctx.beginPath();ctx.moveTo(xx,T);ctx.lineTo(xx,h-B);ctx.stroke();ctx.fillText(String(v),xx,h-B+16);}
 ctx.fillText('GHz',L+W/2,h-6);ctx.textAlign='left';ctx.fillText('K',7,13);
 ctx.strokeStyle='#8799ab';ctx.lineWidth=1;for(const v of points){ctx.beginPath();ctx.moveTo(x(v.f),y(v.s-v.e));ctx.lineTo(x(v.f),y(v.s+v.e));ctx.stroke();}
 ctx.strokeStyle='#75dcf6';ctx.fillStyle='#75dcf6';ctx.lineWidth=1.5;let prev;
 for(const v of points){if(prev&&prev.i+1===v.i){ctx.beginPath();ctx.moveTo(x(prev.f),y(prev.s));ctx.lineTo(x(v.f),y(v.s));ctx.stroke();}ctx.beginPath();ctx.arc(x(v.f),y(v.s),1.8,0,Math.PI*2);ctx.fill();prev=v;}
}
function apply(){document.documentElement.lang=lang;for(const el of document.querySelectorAll('[data-t]'))el.textContent=tr[lang][keys.indexOf(el.dataset.t)];draw();}
$('lang').addEventListener('change',()=>{lang=$('lang').value;apply();});
$('pixel').addEventListener('change',draw);window.addEventListener('resize',draw);apply();
})();
