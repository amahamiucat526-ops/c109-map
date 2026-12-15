import {halls,LAYOUTS,sidesFor,objectId} from './atlas.js';

// Production only. Forks, previews, exports, and local builds never report here.
const service='https://c109-map-insights.ochre-ox-6834.chatgpt.site/collect/';
const live=location.origin==='https://amahamiucat526-ops.github.io'&&location.pathname.startsWith('/c109-map/');
const storeKey='C109.insights.v1', atlasKey='C109.atlas.v3';
const available=live&&typeof crypto?.getRandomValues==='function';
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const notify=()=>window.dispatchEvent(new Event('insights-change'));
let defaults={visits:navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl,sharing:false,pending:false,rev:0};
let booths,delay,retry,lastSelection,failedTicket,view;
function read(){
  try{
    const s=JSON.parse(localStorage.getItem(storeKey));
    if(s&&typeof s.visits==='boolean'&&typeof s.sharing==='boolean'&&/^[a-f0-9]{32}$/.test(s.token))return s;
  }catch{}
  return {...defaults};
}
function save(s){
  try{localStorage.setItem(storeKey,JSON.stringify(s))}
  catch{throw new Error('浏览器不允许保存统计设置，已暂停同步。')}
}
function selection(){
  if(!booths){
    booths=new Set();
    for(const hall of halls)for(const marker of LAYOUTS[hall.id].markers){
      for(const side of hall.category==='corporate'?['']:sidesFor(hall.id,marker))booths.add(objectId(hall.id,marker,side));
    }
  }
  const data=JSON.parse(localStorage.getItem(atlasKey));
  return Object.keys(data?.saved||{}).filter(k=>booths.has(k)&&data.saved[k]).sort();
}
export function getSettings(){
  const {visits,sharing,pending}=read();
  return {visits,sharing,pending:!!pending,available};
}
async function post(path,payload){
  if(!available)throw new Error('请在正式地图页面使用此功能。');
  const body=JSON.stringify(payload);
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
    const reply=await fetch(service+path,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},body,cache:'no-store',redirect:'error',
      keepalive:new Blob([body]).size<55000,signal:controller.signal});
    if(reply.status===429)return Promise.reject(new Error('提交较频繁，请稍后再试。'));
    if(!reply.ok||!(await reply.json()).ok)throw Error();
  }catch{throw new Error('暂时无法连接，请检查网络后再试。')}
  finally{clearTimeout(timer)}
}
// Assign a revision under a cross-tab lock. Never keep the lock during network I/O.
// Only a random capability and a minimal list of catalogue keys leave the device.
const exclusive=f=>navigator.locks?.request?navigator.locks.request(storeKey,f):Promise.resolve().then(f);
async function sync(settings=null,opening=false){
  if(!available)return;
  clearTimeout(delay);clearTimeout(retry);
  const payload=await exclusive(()=>{
    const state=read();
    if(!settings&&!state.pending&&!state.visits&&!state.sharing)return;
    if(!settings&&!opening&&!state.pending&&!state.sharing&&!view)return;
    const visits=settings?.visits??state.visits,sharing=settings?.sharing??state.sharing;
    const saved=sharing?selection():[];
    const snapshot=saved.join('|');
    if(!settings&&!opening&&!state.pending&&!view&&snapshot===lastSelection)return;
    if(!visits)view=null;
    else if(opening||!state.visits)view=nonce();
    const rev=Math.max(Date.now()*1000,(state.rev||0)+1);
    const token=state.token||nonce();
    save({visits,sharing,pending:true,token,rev});
    lastSelection=snapshot;
    return {token,rev,visits,sharing,saved,...(view?{view}:{})};
  });
  if(!payload)return;
  try{
    await post('state',payload);
    if(view===payload.view)view=null;
    await exclusive(()=>{
      const current=read();
      if(current.rev===payload.rev&&current.token===payload.token)save({...current,pending:false});
    });
  }catch(e){
    if(read().rev===payload.rev)retry=setTimeout(()=>quiet(),60000);
    throw e;
  }finally{notify()}
}
const quiet=(opening=false)=>sync(null,opening).catch(()=>{});
export async function setSettings({visits,sharing}){
  if(!available)throw new Error('此处无法同步。');
  return sync({visits:visits===true,sharing:sharing===true});
}
export async function submitFeedback(category,message){
  const text=message.trim();
  if(!text||text.length>1000)throw new Error('请填写 1 到 1000 字的反馈。');
  const ticket=failedTicket?.message===text&&failedTicket.category===category?failedTicket.ticket:nonce();
  failedTicket={ticket,category,message:text};
  await post('feedback',failedTicket);
  failedTicket=null;
}
if(available){
  const start=()=>quiet(true);
  if(document.prerendering)document.addEventListener('prerenderingchange',start,{once:true});
  else start();
  window.addEventListener('atlas-change',()=>{
    if(!read().sharing)return;
    clearTimeout(delay);delay=setTimeout(()=>quiet(),320);
  });
  window.addEventListener('storage',e=>{
    if(e.key===storeKey){if(!read().visits)view=null;notify()}
  });
  window.addEventListener('online',()=>{if(read().pending)quiet()});
  window.addEventListener('pagehide',()=>{if(read().sharing)quiet()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&read().sharing)quiet();
    else if(read().pending)quiet();
  });
}

