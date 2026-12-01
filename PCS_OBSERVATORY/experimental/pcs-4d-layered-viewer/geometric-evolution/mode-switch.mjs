// Each independent 5D data domain is loaded only when explicitly selected.
const buttons=[...document.querySelectorAll('[data-workspace-mode]')];
const four=document.querySelector('#four-d-workspace'),five=document.querySelector('#five-d-workspace'),status=document.querySelector('#workspace-mode-status');
const laboratories={celestial:null,mathematics:null},loading={celestial:null,mathematics:null};
let generation=0,mode='4d',domain='celestial',initialized=false;
function initialize(){
  if(initialized)return;initialized=true;
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./astronomy.css',import.meta.url);document.head.append(css);
  five.innerHTML='<nav class="five-d-domains" aria-label="5D data domain"><button data-five-d-domain="celestial" data-5d-source-mode="astronomy" aria-pressed="true">Celestial data / 天體資料</button><button data-five-d-domain="mathematics" data-5d-source-mode="mathematics" aria-pressed="false">Pure mathematics / 純數學</button></nav><section class="five-d-domain" data-five-d-host="celestial"></section><section class="five-d-domain" data-five-d-host="mathematics" hidden></section>';
  five.querySelectorAll('[data-five-d-domain]').forEach(button=>button.addEventListener('click',()=>setDomain(button.dataset.fiveDDomain)));
}
function updateButtons(){for(const button of buttons){const selected=button.dataset.workspaceMode===mode;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));}for(const button of five.querySelectorAll('[data-five-d-domain]'))button.setAttribute('aria-pressed',String(button.dataset.fiveDDomain===domain));}
function stopLaboratories(){Object.values(laboratories).forEach(lab=>lab?.deactivate());}
async function activateDomain(next,request){
  initialize();loading[next] ||= next==='celestial'?import('./astronomy-lab.mjs'):import('./lab.mjs');
  const module=await loading[next];if(request!==generation)return false;
  const host=five.querySelector(`[data-five-d-host="${next}"]`);
  laboratories[next] ||= next==='celestial'?module.createAstronomyLaboratory(host):module.createLaboratory(host);
  stopLaboratories();domain=next;
  for(const section of five.querySelectorAll('[data-five-d-host]'))section.hidden=section.dataset.fiveDHost!==domain;
  four.hidden=true;five.hidden=false;mode='5d';laboratories[domain].activate();
  status.textContent=domain==='celestial'?'EPHEMERIS_MODEL · 既有天體樣本的幾何演化 / Celestial geometry at verified stored epochs':'PURE_MATHEMATICS · PCS 自定義研究架構，非物理第五維 / Not a fifth physical spacetime dimension';
  updateButtons();return true;
}
async function setDomain(next){if(next==='astronomy')next='celestial';if(!['celestial','mathematics'].includes(next))return false;const request=++generation;try{return await activateDomain(next,request);}catch(error){loading[next]=null;status.textContent='資料模式未載入 / Data domain unavailable: '+error.message;return false;}}
async function setMode(next){
  if(!['4d','5d'].includes(next))return false;const request=++generation;
  if(next==='4d'){stopLaboratories();four.hidden=false;five.hidden=true;mode=next;status.textContent='4D SPACETIME · 原始天文樣本與圖層保留 / Astronomical sources preserved';updateButtons();return true;}
  window.PCS4DDebug?.stop();status.textContent='正在開啟幾何演化實驗室 / Opening geometry laboratory…';
  try{return await activateDomain(domain,request);}catch(error){loading[domain]=null;stopLaboratories();four.hidden=false;five.hidden=true;mode='4d';updateButtons();status.textContent='實驗室未載入 / Laboratory unavailable: '+error.message;return false;}
}
buttons.forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.workspaceMode)));
window.addEventListener('pagehide',stopLaboratories);
window.PCSWorkspaceModes=Object.freeze({setMode,setDomain,snapshot:()=>({mode,domain,laboratoryLoaded:Object.values(laboratories).some(Boolean)})});
