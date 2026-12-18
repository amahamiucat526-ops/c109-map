import {authorProfiles} from './x-counts.js';
import {initializeScores,MAX_HEAT} from './scoring.js';
export {rankOrder} from './scoring.js';
import {xHandle} from './x-avatars.js';
import {sheets,covers} from './sale-data.js';
import {social,weekly,announcements,appearances,brandPhotos} from './social-data.js';
import {currentImages,mergeImages} from './updates.js';
import {classify,brandIPs} from './subjects.js';
import {halls,LAYOUTS,sidesFor,objectId,rectangleFor,clean} from './atlas.js';
import {passage} from './passages.js';
import {openings} from './routes.js';
import {orderedStops,totals} from './itinerary.js';
export {visitSegments,moveStops} from './itinerary.js';

export const records=[], byKey=new Map(),byHall={}, byLabel=new Map(),originCounts=new Map();
export let lastMedia=null;
export let guide,cosZones={},ready=false;
export let photoZone,photoCrossDay={};
export const localKey='C109.atlas.v3';
function fromStorage(){
  if(typeof window==='undefined')return {saved:{},items:{},notes:{},visited:{}};
  try{const obj=JSON.parse(localStorage.getItem(localKey));if(obj?.saved&&obj.items&&obj.notes)return obj}catch{}
  return {saved:{},items:{},notes:{},visited:{}};
}
export const user=fromStorage();
user.visited??={};
if(!Array.isArray(user.order))user.order=[];
const prefsKey='C109.D3.route';
const validStart=id=>openings.has(id)||id==='entrance'||id==='rooftop'||halls.some(a=>a.id===id);
const validMode=m=>['balanced','popular','walk','heat','manual'].includes(m);
export const routePrefs={start:'early-east',mode:'balanced'};
try{
  const pref=typeof window!=='undefined'&&JSON.parse(localStorage.getItem(prefsKey));
  if(validStart(pref?.start))routePrefs.start=pref.start;
  if(validMode(pref?.mode))routePrefs.mode=pref.mode;
}catch{}
export function setRoutePrefs(start,mode=routePrefs.mode){
  if(!validStart(start)||!validMode(mode))return;
  if(mode==='manual'&&!user.order.length&&ready){
    const list=selected();
    user.order=orderedStops(list,planTrip(list).map(r=>r.key)).map(r=>r.key);
    saveList();
  }
  Object.assign(routePrefs,{start,mode});
  try{if(typeof window!=='undefined')localStorage.setItem(prefsKey,JSON.stringify(routePrefs))}catch{}
}
export const selected=()=>Object.keys(user.saved).map(id=>byKey.get(id)).filter(Boolean);
// Visited booths keep their slots so unchecking one restores it in context.
export function saveSequence(trip){
  const pending=trip.map(r=>r.key);
  let index=0;
  user.order=orderedStops(selected(),user.order).map(r=>user.visited[r.key]?r.key:pending[index++]);
  setRoutePrefs(routePrefs.start,'manual');
  persist();
}
// Existing lists and imports may contain a price saved before the artist's announcement.
// Require a matching title as well as the position to avoid repricing a different book.
function refreshSavedPrices(){
  for(const [id,items] of Object.entries(user.items)){
    const r=byKey.get(id);
    if(!r||r.enterprise||!items)continue;
    for(const [index,saved] of Object.entries(items)){
      const item=r.products[index];
      if(!item?.date||item.event!=='C109'||!saved||typeof saved.title!=='string')continue;
      if(saved.title!==item.title&&saved.title!==item.previousTitle)continue;
      if(!item.url?.startsWith('https://x.com/'))continue;
      saved.title=item.title;
      if(Number.isFinite(item.price))saved.price=item.price;
    }
  }
}
function saveList(){
  if(ready&&(user.order.length||routePrefs.mode==='manual')){
    user.order=orderedStops(selected(),user.order).map(r=>r.key);
  }
  refreshSavedPrices();
  try{localStorage.setItem(localKey,JSON.stringify(user))}catch{document.getElementById('storage-note').textContent='浏览器不允许保存，请在关闭前导出。'}
}
export function persist(){
  saveList();
  window.dispatchEvent(new CustomEvent('atlas-change'));
}
export function toggleSaved(id){
  if(!byKey.has(id))return;
  if(user.saved[id]){delete user.saved[id];delete user.items[id];delete user.visited[id]}
  else user.saved[id]=1;
  persist();
}
export const colors=['#2c73da','#ad5aca','#e16643','#078787','#d94b86','#74912a','#5760cd','#b88315','#2c8ba7','#c45257','#7d4cbb','#008666','#986238','#5e7799','#d362a8','#267c65'];
export const genreColor={111:'#5273d8',112:'#d35d99',114:'#907052',115:'#bb7828',211:'#9055c1',600:'#4d8191',611:'#008470',912:'#788399'};
export const genreName=a=>guide?.genres[a.genre]||'企业展位';
const zh=['蔚蓝档案','偶像大师','Fate / TYPE-MOON','赛马娘','东方 Project','舰队收藏','Love Live!','胜利女神 NIKKE','原神','学园偶像大师','hololive','高达','碧蓝航线','绝区零','崩坏：星穹铁道','明日方舟','超时空辉夜姬！','少女与战车','刀剑乱舞','彩虹社','宝可梦','克苏鲁神话 TRPG','光之美少女','偶像大师 灰姑娘女孩','鸣潮','VOCALOID','偶像大师 闪耀色彩','碧蓝幻想','初音未来','明日方舟：终末地','魔法少女小圆','魔法少女奈叶','少女前线'];
export const ipName=ip=>zh[guide?.origins?.indexOf(ip)]||ip;
export const colorForIP=ip=>{const idx=[...originCounts.keys()].indexOf(ip);return colors[idx]||'hsl('+Math.round(idx*137.5%360)+' 64% 42%)'};
export const accent=r=>r.ips?.length?colorForIP(r.ips[0]):genreColor[r.genre]||'#c66c1e';
export const profileURL=r=>'https://comicmarket-labo.com/c109/circle/'+r.uid+'/';
export const fmt=n=>Number(n).toLocaleString('zh-CN');
export const price=n=>typeof n==='number'?'¥'+fmt(n):'价格待核';
export const popularityText=r=>r.score==null?'暂无可比数据':r.score+' / '+MAX_HEAT;
export const fold=v=>clean(v).toLowerCase();
export const lookupName=(r,q)=>r.search.includes(q)||(user.notes[r.key]?.text&&fold(user.notes[r.key].text).includes(q));
export const descriptor=r=>r.ips?.length?r.ips.map(ipName).join(' / '):genreName(r);
const versions={corp:'1218x',extra:'1218x','photo-zone':'1218x'};
const read=async fn=>{const res=await fetch('./data/'+fn+'.json'+(versions[fn]?'?v='+versions[fn]:''));if(!res.ok)throw Error(fn);return res.json()};
// The live feed can supply a new thumbnail URL for the same Pixiv work.
const hiddenWorks=new Set(['148333958','139215084','148339741','148315518','148452536','139215628','148370574','148332057','148168677']);
const workID=url=>url?.match(/(?:\/artworks\/|[?&]illust_id=)(\d+)/)?.[1];
function portfolioFor(r,images){
  if(!images?.length)return [];
  const used=new Set();
  for(const s of r.sheets||[]){
    for(const url of [s.url,s.image,s.post,...(s.replaces||[]),...(s.photos||[]).flatMap(p=>[p.image,p.url]),...s.items.flatMap(p=>[p.image,p.url])]){
      if(url)used.add(workID(url)||url);
    }
  }
  return images.filter(p=>{
    if(r.enterprise&&/标志|标识|图标|分享图|logo/i.test(p.title))return false;
    const ids=[workID(p.image),workID(p.url)].filter(Boolean);
    if(ids.some(id=>hiddenWorks.has(id)||used.has(id))||used.has(p.image)||used.has(p.url))return false;
    ids.forEach(id=>used.add(id));
    return true;
  });
}
// Product descriptions are from the Day 3 announcements. Never add Day 2
// releases or projected prices to the Day 3 shopping list.
const photoTitles={
  'あ08ab':['《千恋＊万花》丛雨 · Cosplay 写真集'],
  'ユ47a':['トキワ · 主题写真集'],
  'ユ47b':['《ストロベリー・ノワール》剧情写真集'],
  'ユ51b':['西装主题写真集','长裙女仆主题写真集'],
  'ユ52a':['「武装×FASHION」造型写真集']
};
function attachPhotoBooks(r){
  r.photoBook=photoZone?.booths?.[r.label];
  r.dayTwoPhoto=photoCrossDay[r.label];
  if(!r.photoBook?.confirmed)return;
  if(!r.tags.includes('写真集'))r.tags.push('写真集');
  if(!r.products.some(o=>o.event==='C109'&&o.title.includes('写真集'))){
    for(const title of photoTitles[r.label]||[]){
      r.products.push({event:'C109',kind:'item',title,price:null,detail:r.photoBook.note,url:r.photoBook.url});
    }
  }
  if(r.label==='あ08ab')r.verifiedIPs.push('千恋＊万花');
}
export async function loadCatalog(fetchPart=read) {
  const live=fetchPart===read?currentImages():null;
  const [circles,companies,more,flagships,previews,guideData,cos,menuFacts,owners,portfolios,subjects,zone,cross]=await Promise.all(
    ['circles','corp','extra','flagships','previews','guide','cos','menu-facts','owners','portfolios','subjects','photo-zone','cross-day'].map(fetchPart));
  lastMedia=await live;
  mergeImages(lastMedia,circles,companies,flagships,previews,portfolios);
  for(const [label,photo] of Object.entries(brandPhotos)){
    if(!flagships[label]?.image)flagships[label]={...photo,kind:label==='1353'?'product':'logo'};
  }
  photoZone=zone;photoCrossDay=cross||{};
  guide=guideData;cosZones=cos;
  const originTotals={};
  for(const area of halls){
    const enterprise=area.category==='corporate',hall=area.id;
    byHall[hall]=[];
    for(const marker of LAYOUTS[hall].markers){
      for(const side of enterprise?['']:sidesFor(hall,marker)){
        const label=marker.label+side,key=objectId(hall,marker,side);
        const raw=enterprise?companies[label]:circles[label];
        const extra=more[label]||{};
        const facts=menuFacts[label]||{};
        const bbox=rectangleFor(marker,side);
        const r={...raw,owner:owners[label],key,label,side,marker,area,hall,enterprise,extra,bbox,
          x:(bbox[0]+bbox[2])/2,y:(bbox[1]+bbox[3])/2,
          name:raw?.name||marker.name||label,avatar:flagships[label]?.image,flagship:flagships[label],previews:previews[label]||[],
          verifiedIPs:[...new Set([...(Array.isArray(extra.ip)?extra.ip:extra.ip?[extra.ip]:[]),...(facts.ips||[])])],
          tags:[...new Set([...(raw?.tags||[]),...(facts.tags||[]),...(extra.tags||[])])],
          products:[...(extra.offerings||[]),...(facts.offerings||[])]};
        if(!enterprise){
          attachPhotoBooks(r);
          r.sheets=r.adult?[]:sheets[label]||[];
          // Preserve every existing shopping-list index. Only C109 entries can be bought.
          if(!r.adult)r.products=r.products.map(o=>{
            if(o.event==='C109'||o.image)return o;
            const id=o.url?.match(/^https:\/\/www\.melonbooks\.co\.jp\/detail\/detail\.php\?product_id=(\d+)$/)?.[1];
            return covers[id]?{...o,image:covers[id]}:o;
          });
          r.cuts=announcements[label]||[];
          r.audience=social[label];
          r.weekly=weekly[label]?.user===String(r.pixiv)?weekly[label]:null;
          if(label==='A21ab'&&r.uid==='24012320'){
            for(const title of ['《同人作家ちゃん》新刊','《同人作家ちゃん》周边','uimm 合集','豪华套装']){
              r.products.push({event:'C109',kind:title==='豪华套装'?'set':'item',title,price:null,detail:'据 11 月 6 日参展公告。具体规格、套装内容和会场售价待品书确认。',url:r.cuts[0].url});
            }
          }
        }else if(r.guests){
          r.guests=r.guests.map(g=>({...g,look:appearances[label]?.[g.name]}));
        }
        // Shopping lists store product positions. Add new announcements after the
        // original products, including the photo zone and Frenchletter entries.
        if(!enterprise){
          if(extra.xNews?.absent)r.products=r.products.map(o=>o.event==='C109'?{...o,event:'网店参考'}:o);
          for(const item of extra.xOffers||[])r.products.push(item);
          if(extra.xNews?.image&&!r.adult){
            const n=extra.xNews;
            r.previews=[{image:n.image,url:n.url,title:'C109 · '+(n.title||n.type),kind:'event'},...r.previews];
          }
        }
        const productNames=[...r.products.filter(p=>p.event==='C109').map(o=>o.title),...(r.items||[]).map(o=>o.name)];
        const derived=[[/アクリルスタンド|アクスタ|亚克力立牌/,'亚克力立牌'],[/アクリルキーホルダー|アクキー|亚克力挂件/,'亚克力挂件'],[/タペストリー|挂画/,'挂画'],[/ステッカー|贴纸/,'贴纸'],[/クリアファイル|文件夹/,'文件夹'],[/缶バッジ|徽章/,'徽章'],[/ぬいぐるみ|毛绒/,'毛绒'],[/ポストカード|明信片/,'明信片'],[/抱き枕|抱枕/,'抱枕套'],[/セット|套装|\bset\b/i,'套装'],[/Tシャツ|パーカー|服饰/,'服饰布艺'],[/写真集/,'写真集']];
        for(const [pat,tag] of derived)if(productNames.some(t=>pat.test(t))&&!r.tags.includes(tag))r.tags.push(tag);
        if(r.products.some(o=>o.event==='C109'&&o.kind==='set')&&!r.tags.includes('套装'))r.tags.push('套装');
        const canonical=ip=>guide.origins.find(i=>fold(i)===fold(ip))||ip;
        if(enterprise)r.verifiedIPs=brandIPs(r,guide.origins,ipName,[...productNames,...(r.offerings||[])]);
        r.verifiedIPs=r.verifiedIPs.map(canonical);
        r.ips=[...new Set([...r.verifiedIPs,...(r.ips||[])])];
        classify(r,genreName(r),[...productNames,...(r.offerings||[])],subjects[label]);
        r.portfolio=portfolioFor(r,portfolios[label]);
        if(r.sheets?.length){
          for(const s of r.sheets)for(const item of s.items){
            r.products.push({...item,event:s.event,fromSheet:true,url:item.url||s.url});
          }
        }
        if(!enterprise)for(const ip of r.ips)originTotals[ip]=(originTotals[ip]||0)+1;
        r.handle=raw?.x||r.audience?.handle||xHandle(extra.links?.find(l=>l.label==='X')?.url);
        if(!enterprise&&!r.handle&&authorProfiles[r.uid]){
          [r.handle,r.profileProof]=authorProfiles[r.uid];
        }
        r.search=fold([r.name,r.flagship?.title,r.author,r.extra?.author,r.handle,r.extra.xNews?.title,genreName(r),...r.themes,...r.tags,...r.ips,...r.ips.map(ipName),
          ...r.products.flatMap(o=>[o.title,...(o.contents||[])]),...productNames,r.best?.title,...(r.offerings||[]),...(r.guests||[]).map(g=>g.name)].join('•'));
        records.push(r);byKey.set(key,r);byLabel.set(label,r);byHall[hall].push(r);
      }
    }
  }
  guide.tags=[...new Set(records.flatMap(r=>r.tags))];
  Object.entries(originTotals).sort((a,b)=>b[1]-a[1]).forEach(([k,n])=>originCounts.set(k,n));
  refreshSavedPrices();
  initializeScores(records);
  ready=true;return records;
}
const distances=new Map();
export function hallDistance(a,b){
  if(a===b)return 0;
  const key=a+'>'+b;
  if(!distances.has(key)){
    const path=passage(a,b);
    let d=0;
    for(let i=1;i<path.points.length;i++){
      const [x,y,h]=path.points[i],p=path.points[i-1];
      d+=Math.hypot(x-p[0],y-p[1])+Math.abs(h-p[2])*1.7;
    }
    distances.set(key,d);
  }
  return distances.get(key);
}
export const walkingCost=(a,b)=>a.hall===b.hall?(Math.abs(a.x-b.x)+Math.abs(a.y-b.y))*18:
     hallDistance(a.hall,b.hall)+16;
// Approximate side of approach on each normalized booth map. Used only
// to compare stops, never to draw an unverified path through the hall.
const approachSide={
  e1:[.5,1],e2:[.5,1],e3:[.5,1],e7:[.62,.97],
  w1:[.96,.32],w2:[.04,.32],w3:[.98,.5],w4:[.5,.98],
  s1:[.5,.98],s2:[.5,.98],s3:[.5,.98],s4:[.5,.98]
};
function firstLeg(start,r){
  const [x,y]=r.hall==='e7'&&start==='am-east'?[.95,.61]:approachSide[r.hall];
  return hallDistance(start,r.hall)+16+18*(Math.abs(x-r.x)+Math.abs(y-r.y));
}
export function planTrip(list,start=routePrefs.start,mode=routePrefs.mode){
  const todo=list.filter(r=>!user.visited[r.key]);
  if(mode==='manual')return orderedStops(todo,user.order);
  if(mode==='heat')return todo.sort((a,b)=>(b.score??-1)-(a.score??-1));
  let current={hall:start,x:.5,y:.5};
  const result=[],opening=openings.get(start);
  const urgency=mode==='walk'?0:mode==='popular'?180:42;
  while(todo.length){
    let lowest=Infinity,index=0,bestTier=Infinity;
    const first=opening&&!result.length;
    todo.forEach((r,i)=>{
      const priority=+user.saved[r.key]===2;
      // An explicit must-visit outranks a regular stop. Among equal
      // priorities start on the selected side, then allow normal transfers.
      const across=first&&((opening.gate==='east')!==r.hall.startsWith('e'));
      const tier=(priority?0:2)+(across?1:0);
      if(tier>bestTier)return;
      const cost=first?firstLeg(start,r):walkingCost(current,r);
      const value=cost-urgency*((r.score||0)/MAX_HEAT)**3;
      if(tier<bestTier||value<lowest){bestTier=tier;lowest=value;index=i}
    });
    current=todo.splice(index,1)[0];result.push(current);
  }
  return result;
}
export const budget=()=>totals(Object.values(user.items).flatMap(o=>Object.values(o)));
