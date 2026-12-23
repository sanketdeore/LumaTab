// Local browser tools shared by the new-tab screen and tests.
import * as store from './store.js';
export const scripts = [
  {
    "id": "bt-prime",
    "matches": [
      "https://*.primevideo.com/*",
      "https://*.amazon.in/gp/video/*",
      "https://*.amazon.com/gp/video/*",
      "https://*.amazon.co.uk/gp/video/*",
      "https://*.amazon.de/gp/video/*",
      "https://*.amazon.ca/gp/video/*",
      "https://*.amazon.com.au/gp/video/*",
      "https://*.amazon.com.mx/gp/video/*",
      "https://*.amazon.co.jp/gp/video/*",
      "https://*.amazon.fr/gp/video/*",
      "https://*.amazon.es/gp/video/*",
      "https://*.amazon.it/gp/video/*"
    ],
    "js": [
      "js/watch-prime.js"
    ],
    "runAt": "document_idle"
  },
  {
    "id": "bt-netflix",
    "matches": [
      "https://www.netflix.com/*"
    ],
    "js": [
      "js/watch-core.js",
      "js/watch-netflix.js"
    ],
    "runAt": "document_idle"
  },
  {
    "id": "bt-hotstar",
    "matches": [
      "https://*.hotstar.com/*",
      "https://*.jiohotstar.com/*"
    ],
    "js": [
      "js/watch-core.js",
      "js/watch-hotstar.js"
    ],
    "runAt": "document_idle"
  }
];
export const sources={
  gmail:['Gmail accounts','Read account addresses from signed-in inbox feeds.',['https://mail.google.com/*']],
  netflix:['Netflix','Save your latest episode and position.',scripts[1].matches],
  prime:['Prime Video','Save playback on Prime Video and Amazon video pages. Chrome grants access to the listed Amazon domains.',scripts[0].matches],
  hotstar:['JioHotstar','Save progress and poster images.',scripts[2].matches],
  icons:['Online icons','Look up icons via websites, Apple and Google. Brandfetch is optional.',['https://itunes.apple.com/*','https://www.google.com/*']],
  github:['GitHub','Load public contribution charts.',['https://github.com/*']],
  calendar:['Calendar events','Read your linked calendar feed.',['https://calendar.google.com/*']],
  pinterest:['Pinterest','Allow pin and board requests.',['https://api.pinterest.com/*','https://*.pinterest.com/*','https://*.pinimg.com/*']],
  gitlab:['GitLab.com','Load projects and merge requests.',['https://gitlab.com/*']],
  tabs:['Tab access','Read tabs in this window when you choose Save.',[]],
};
const api=globalThis.chrome;
let access={};
const rule=id=>scripts.find(s=>s.id==='bt-'+id);
function scope(id) {
  if(id==='tabs')return {permissions:['tabs']};
  const origins=sources[id]?.[2]||[id];
  return rule(id)?{origins,permissions:['scripting']}:{origins};
}
export const accessAllowed=k=>access[k]===true;
export async function readAccess(){
  access=(await store.get('btAccess')).btAccess||{};
  if(!api?.permissions){access={};return}
  const retained={};
  const wanted=Object.keys(access).filter(k=>Object.hasOwn(sources,k)||validOrigin(k));
  await Promise.all([...new Set(['tabs',...wanted])].map(async k=>{
    const granted=await api.permissions.contains(scope(k)).catch(()=>false);
    if(granted && (access[k] || k==='tabs'))retained[k]=true;
  }));
  access=retained;
}
function validOrigin(key){
  try{return key.startsWith('https://') && new URL(key).origin+'/*'===key && !key.includes('*.')}catch{return false}
}
export const extraSites=()=>Object.keys(access).filter(validOrigin);
export async function setAccess(id,on){
  if(!Object.hasOwn(sources,id)&&!validOrigin(id))throw Error('Use a specific HTTPS site.');
  if(!api?.permissions)throw Error('Load the extension in Chrome to manage access.');
  const ask=scope(id),script=rule(id);
  if(on){
    if(!await api.permissions.request(ask))return false;
    if(script){
      try{
        const old=await api.scripting.getRegisteredContentScripts({ids:[script.id]});
        if(old.length)await api.scripting.unregisterContentScripts({ids:[script.id]});
        await api.scripting.registerContentScripts([script]);
      }catch(e){await api.permissions.remove({origins:ask.origins});throw e}
    }
    access[id]=true;
  }else{
    delete access[id];
    await store.set({btAccess:access});
    if(script && api.scripting)await api.scripting.unregisterContentScripts({ids:[script.id]}).catch(()=>{});
    await api.permissions.remove(script?{origins:ask.origins}:ask);
    if(script&&!scripts.some(s=>access[s.id.slice(3)]))await api.permissions.remove({permissions:['scripting']}).catch(()=>{});
    if(id==='gmail')await store.remove(['gacc:list','gacc:at','gacc:seen']);
    if(script)await store.remove(['watch:'+id,'watch:'+id+'-art','watch:'+id+'-cards']);
  }
  await store.set({btAccess:access});return true
}
export async function forgetAccess(){
  for(const k of Object.keys(access))await setAccess(k,false);
}
export function webOnly(url){
  try{const u=new URL(url);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u.href}catch{}
  return '';
}
export function uniqueSites(tabs){
  const seen=new Set(),result=[];
  for(const t of tabs){
    const url=webOnly(t.url);
    if(!url||seen.has(url)||t.incognito)continue;
    seen.add(url);result.push({url,title:String(t.title||new URL(url).hostname).slice(0,110)});
  }
  return result
}
export const remaining=(s,now=Date.now())=>Math.max(0,s.until?Math.ceil((s.until-now)/1000):s.left);
export const formatTime=sec=>Math.floor(sec/60).toString().padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
export function changeTimer(s,cmd,now=Date.now()){
  const left=remaining(s,now);
  if(cmd==='reset')return {...s,until:0,left:s.minutes*60};
  if(cmd==='pause')return {...s,left,until:0};
  if(cmd==='start')return {...s,until:now+1000*(left||s.minutes*60)};
  return s;
}
export function clip(action,id,file){
  return new Promise((resolve,reject)=>{
    const db=indexedDB.open('bt-local-scenes',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('clips');
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{
      const handle=db.result, tx=handle.transaction('clips',action==='get'?'readonly':'readwrite'),bucket=tx.objectStore('clips');
      const request=action==='put'?bucket.put(file,id):action==='clear'?bucket.clear():bucket[action](id);
      tx.oncomplete=()=>{handle.close();resolve(request.result)};
      tx.onabort=()=>{handle.close();reject(tx.error)};
    }
  })
}
