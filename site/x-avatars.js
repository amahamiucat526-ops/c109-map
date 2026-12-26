import {html,icon} from './ui.js';
import {portraits,portraitDate,portraitUpdates} from './x-portraits.js';

const valid=/^[A-Za-z0-9_]{1,15}$/;
const profile=/^https:\/\/(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]{1,15})\/?(?:[?#][^\s]*)?$/i;
const cdn='https://pbs.twimg.com/profile_images/';
// Some older X photos have a size suffix but no filename extension.
const imagePath=/^\d{2,22}\/(?:[\w.-]+\.(?:jpe?g|png|gif|webp)|[\w-]+_(?:normal|bigger|mini|200x200|400x400))$/i;
const resolved=new Map();

export function xHandle(url){
  return profile.exec(url||'')?.[1]||'';
}

// The public image ID changes when someone updates their X profile photo.
// Always resolve by account, never by booth number, author name or day.
export function localPortrait(handle){
  if(!handle||!valid.test(handle))return '';
  const key=handle.toLowerCase();
  const path=Object.hasOwn(portraits,key)?portraits[key]:'';
  const id=path.split('/')[0];
  return /^\d{2,22}$/.test(id)?'./x-faces/'+id.slice(-2)+'/'+id+'.webp':'';
}

// Seat numbers can identify different circles on different days. Only use
// the account published by the exhibitor, never a guest or a quoted post.
export function xAccounts(r){
  const seen=new Map();
  const handles=r.enterprise?(r.social||[]).map(xHandle):
    [r.handle,...(r.extra?.xMembers||[]).map(m=>m.handle),...(r.extra?.saleAccounts||[]).map(m=>m.handle)];
  for(const h of handles){
    if(typeof h==='string'&&valid.test(h)&&!seen.has(h.toLowerCase()))seen.set(h.toLowerCase(),h);
  }
  return [...seen.values()];
}

const homepage=h=>'https://x.com/'+h;
const label=h=>'X · @'+h+' 的头像';
// Passive lists never make requests to an external profile service.
export function portraitThumb(h){
  const src=localPortrait(h);
  return src?'<img class="x-thumb" alt="" title="'+html(label(h))+'" src="'+src+
    '" loading="lazy" decoding="async" width="40" height="40">':'';
}
function face(h){
  const src=localPortrait(h);
  const hint=src?'放大查看 '+label(h):'加载 '+label(h);
  const photo=src?'<img src="'+src+'" alt="'+html(label(h))+'" decoding="async">':'';
  const zoom=src?' data-picture="'+src+'" data-title="'+html(label(h))+'" data-ref="'+homepage(h)+'"':'';
  return '<button class="x-face" data-x-face="'+html(h)+'" title="'+html(hint)+'" aria-label="'+html(hint)+'"'+zoom+'>'+
    '<b aria-hidden="true">'+html(h[0].toUpperCase())+'</b>'+
    photo+
    '<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h6.2l4.9 6.5L18.8 3H21l-6.9 7.8L22 21h-6.2l-5.4-7.1L4.2 21H2l7.4-8.5zm3.3 1.6L16.6 19.4h2.1L7.4 4.6z"/></svg></i></button>';
}
export function portraitCheck(h){
  if(!localPortrait(h))return '';
  const checked=portraitUpdates.has(h.toLowerCase())?'2026-12-27':portraitDate;
  return '<small class="x-check">'+checked+' 核对</small>';
}
function accountLink(h){
  return '<a class="x-link" aria-label="打开 X 主页 @'+html(h)+'" href="'+homepage(h)+'" target="_blank" rel="noopener noreferrer">@'+html(h)+icon('link')+'</a>';
}
// A search is only a lead. It must never be treated as an account or used for scoring.
function missingAccount(r){
  const query=(r.author||r.name||'').trim();
  if(!query||!r.label)return '';
  const day=r.area?'第三日 · '+r.area.name:'第二日 · 西1馆';
  const context=day+' '+r.label+' · '+r.name;
  return '<a class="x-link" href="https://x.com/search?f=user&amp;q='+encodeURIComponent(query)+'" target="_blank" rel="noopener noreferrer">在 X 查找'+icon('link')+'</a>'+
    '<button type="button" class="x-suggest" data-x-suggest="'+html(context)+'" aria-haspopup="dialog" aria-controls="feedback">补充账号</button>';
}
export function identity(r){
  const accounts=xAccounts(r),h=accounts[0];
  if(accounts.length>1){
    return '<div class="x-identity"><div><h3>'+html(r.name)+'</h3><div class="x-brands x-authors" aria-label="社团作者">'+
      accounts.map(h=>'<div>'+face(h)+'<span>'+html(r.extra.xMembers?.find(m=>m.handle===h)?.author||
        (r.extra.saleAccounts?.some(m=>m.handle===h)?'本届公告':r.author||'目录账号'))+
        accountLink(h)+'</span></div>').join('')+'</div></div></div>';
  }
  return '<div class="x-identity">'+(h?face(h):'')+'<div><h3>'+html(r.name)+'</h3>'+
    '<p class="x-byline">'+(r.author?'<b>作者　'+html(r.author)+'</b>':h?'':'作者待核实')+
    (h?accountLink(h):missingAccount(r))+'</p></div></div>';
}
export function brandAccounts(r){
  const accounts=xAccounts(r);
  if(!accounts.length)return '<div class="x-byline">'+missingAccount(r)+'</div>';
  return '<div class="x-brands" aria-label="展位关联账号">'+accounts.map(h=>
    '<div>'+face(h)+accountLink(h)+'</div>').join('')+'</div>';
}

// Only public, handle-matched profile images on X's image host qualify.
// Never use the banner, an arbitrary picture in a post or the booth artwork.
export function profilePath(data,h){
  const u=data?.user;
  if(data?.code!==200||u?.protected!==false||typeof u.screen_name!=='string'||
    u.screen_name.toLowerCase()!==h.toLowerCase()||typeof u.avatar_url!=='string'||!u.avatar_url.startsWith(cdn))return '';
  const path=u.avatar_url.slice(cdn.length);
  return imagePath.test(path)?path:'';
}
async function lookup(h){
  // One of the two public profile routes can intermittently return 404
  // for an active account. Never retry a private or mismatched profile.
  for(const route of ['','2/profile/']){
    try{
      const response=await fetch('https://api.fxtwitter.com/'+route+h,{
        referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(3650)
      });
      if(response.status===403||response.status===401)return '';
      if(response.status===429)break;
      if(response.ok)return profilePath(await response.json(),h);
    }catch{ /* Timeout or transient connection failure. */ }
  }
  throw Error('X profile unavailable');
}
function photo(url){
  return new Promise(resolve=>{
    const img=new Image();
    img.decoding='async';img.referrerPolicy='no-referrer';
    const done=value=>{clearTimeout(timer);img.onload=img.onerror=null;resolve(value)};
    const timer=setTimeout(()=>done(null),6500);
    img.onload=()=>done(img.naturalWidth>1?img:null);
    img.onerror=()=>done(null);
    img.src=url;
  });
}
async function fromPath(path){
  if(!imagePath.test(path))return null;
  const big=path.replace(/_(?:normal|bigger|mini|200x200)(?=\.[^.]+$|$)/,'_400x400');
  return await photo(cdn+big)||(big!==path?await photo(cdn+path):null);
}
async function load(h){
  const key=h.toLowerCase();
  const saved=Object.hasOwn(portraits,key)?portraits[key]:'';
  if(saved){
    const img=await fromPath(saved);
    if(img)return img;
  }
  try{
    const path=await lookup(h);
    // A mismatched, protected or default profile has no displayable image.
    if(!path)return null;
    if(path!==saved){
      const img=await fromPath(path);
      if(img)return img;
    }
  }catch{ /* An unavailable profile must not be replaced with unrelated art. */ }
  return null;
}
async function attach(button){
  const h=button.dataset.xFace;
  if(!valid.test(h))return;
  const key=h.toLowerCase();
  button.title='正在加载 '+label(h);
  button.setAttribute('aria-label',button.title);
  button.disabled=true;button.setAttribute('aria-busy','true');
  if(!resolved.has(key))resolved.set(key,load(h).catch(()=>null));
  const request=resolved.get(key),result=await request;
  const ready=typeof result==='string'?await photo(result):result;
  if(ready)resolved.set(key,ready.src);
  else if(resolved.get(key)===request)resolved.delete(key);
  if(!button.isConnected||button.dataset.xFace!==h)return;
  button.disabled=false;button.removeAttribute('aria-busy');
  function failed(){
    if(ready&&resolved.get(key)===ready.src)resolved.delete(key);
    delete button.dataset.picture;
    button.title='头像暂不可用，点击重试';
    button.setAttribute('aria-label','重新加载 @'+h+' 的 X 头像');
    button.onclick=()=>attach(button);
  }
  if(!ready){failed();return}
  const img=ready.isConnected?ready.cloneNode():ready;
  img.alt=label(h);
  img.onerror=()=>{img.remove();failed()};
  button.onclick=null;button.prepend(img);
  button.title='放大查看 '+label(h);
  button.setAttribute('aria-label',button.title);
  Object.assign(button.dataset,{picture:img.src,title:label(h),ref:homepage(h)});
}

// Opening the map or a search result list must not contact any profile service.
export function mountAvatars(host){
  for(const button of host.querySelectorAll('[data-x-face]')){
    const image=button.querySelector('img');
    if(!image){attach(button);continue}
    // If a local asset is unavailable during deployment, try the same
    // verified account on X's image host before offering a manual retry.
    const retry=()=>{
      if(!button.contains(image))return;
      image.remove();
      delete button.dataset.picture;
      attach(button);
    };
    image.onerror=retry;
    if(image.complete&&!image.naturalWidth)retry();
  }
}
