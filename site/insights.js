import {halls,LAYOUTS,sidesFor,objectId} from './atlas.js';

// Production only. Forks, previews, exports, and local builds never report here.
const service='https://c109-map-insights.ochre-ox-6834.chatgpt.site/collect/';
const live=location.origin==='https://amahamiucat526-ops.github.io'&&location.pathname.startsWith('/c109-map/');
const storeKey='C109.insights.v1', atlasKey='C109.atlas.v3';
export const available=live&&typeof crypto?.getRandomValues==='function';
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const privateMode=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
const countKey='C109.boothCounts.v1';
let booths,delay,retry,lastSelection,failedTicket,view;
function read(){
  try{
    const s=JSON.parse(localStorage.getItem(storeKey));
    if(s&&typeof s.visits==='boolean'&&typeof s.sharing==='boolean'&&/^[a-f0-9]{32}$/.test(s.token))return s;
  }catch{}
  // New browsers count favorites anonymously. Don't override an old browser's
  // stored opt-out or turn its past local list into a shared one.
  return {visits:!privateMode(),counting:!privateMode(),sharing:false,pending:false,rev:0};
}
function save(s){
  try{localStorage.setItem(storeKey,JSON.stringify(s))}
  catch{throw new Error('此浏览器未允许本地存储。')}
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
async function sync(opening=false,withdraw=false){
  if(!available)return;
  clearTimeout(delay);clearTimeout(retry);
  const payload=await exclusive(()=>{
    const state=read();
    if(!state.pending&&!state.visits&&!state.sharing)return;
    if(!opening&&!state.pending&&!state.sharing&&!view)return;
    const visits=!privateMode()&&state.visits,sharing=!privateMode()&&!withdraw&&state.sharing;
    const saved=sharing?selection():[];
    const snapshot=saved.join('|');
    if(!withdraw&&!opening&&!state.pending&&!view&&snapshot===lastSelection)return;
    if(!visits)view=null;
    else if(opening||!state.visits)view=nonce();
    const rev=Math.max(Date.now()*1000,(state.rev||0)+1);
    const token=state.token||nonce();
    save({visits,sharing,counting:!!state.counting&&!privateMode()&&!sharing,pending:true,token,rev});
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
  }
}
const quiet=(opening=false)=>sync(opening).catch(()=>{});

// Never send a visit ID with a tally. Independent random tickets allow a
// bookmark to be removed without building a list tied to a visitor. '*' counts
// browsers with at least one bookmark and uses its own unrelated ticket.
let tallyDelay,tallyRetry;
const ledger=()=>JSON.parse(localStorage.getItem(countKey)||'null');
const putLedger=data=>localStorage.setItem(countKey,JSON.stringify(data));
function prepareCounts(){
  const state=read(),enabled=state.counting&&!state.sharing&&!privateMode();
  let data=ledger();
  if(!enabled&&!data)return [];
  const saved=new Set(enabled?selection():[]);
  if(!data){
    // A pre-existing offline list may predate even the visit counter.
    data={local:[...saved],rows:{}};
    putLedger(data);
  }
  const oldSize=data.local.length;
  data.local=data.local.filter(k=>saved.has(k));
  for(const k of data.local)saved.delete(k);
  if(saved.size)saved.add('*');
  const now=Date.now(),pending=[];
  let changed=oldSize!==data.local.length;
  for(const booth of new Set([...Object.keys(data.rows),...saved])){
    const row=data.rows[booth],active=saved.has(booth);
    if(!row||row.active!==active||(!row.pending&&active&&now-row.at>=86400000)){
      data.rows[booth]={ticket:row?.ticket||nonce(),rev:(row?.rev||0)+1,active,pending:true,at:now};
      changed=true;
    }
    const entry=data.rows[booth];
    if(entry.pending)pending.push({ticket:entry.ticket,booth,rev:entry.rev,active:entry.active});
  }
  if(changed)putLedger(data);
  return pending;
}
async function countFavorites(){
  clearTimeout(tallyDelay);clearTimeout(tallyRetry);
  try{
    const pending=await exclusive(prepareCounts);
    for(let i=0;i<pending.length;i+=80){
      const entries=pending.slice(i,i+80);
      await post('count',{entries});
      await exclusive(()=>{
        const data=ledger();
        if(!data)return;
        for(const {booth,ticket,rev,active} of entries){
          const row=data.rows[booth];
          if(row?.ticket!==ticket||row.rev!==rev)continue;
          if(active)row.pending=false;
          else delete data.rows[booth];
        }
        putLedger(data);
      });
    }
  }catch{tallyRetry=setTimeout(countFavorites,60000)}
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
  const start=()=>{quiet(true);countFavorites()};
  if(document.prerendering)document.addEventListener('prerenderingchange',start,{once:true});
  else start();
  window.addEventListener('atlas-change',()=>{
    const state=read();
    if(state.sharing){clearTimeout(delay);delay=setTimeout(()=>quiet(),320)}
    if(state.counting){clearTimeout(tallyDelay);tallyDelay=setTimeout(countFavorites,250)}
  });
  const previous=document.getElementById('legacy-share');
  const legacy=()=>{previous.hidden=!read().sharing};
  legacy();
  previous.querySelector('button').onclick=async()=>{
    const button=previous.querySelector('button');
    button.disabled=true;
    try{await sync(false,true);previous.textContent='已撤回共享清单，本机收藏已保留。'}
    catch{button.disabled=false;button.textContent='撤回未完成，重试'}
  };
  window.addEventListener('storage',e=>{
    if(e.key===storeKey){if(!read().visits)view=null;legacy()}
  });
  function flush(){
    const state=read();
    if(state.pending||state.sharing)quiet();
    if(state.counting||tallyRetry)countFavorites();
  }
  window.addEventListener('online',flush);
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden||read().pending||tallyRetry)flush();
  });
}

