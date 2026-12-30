import {MAX_HEAT,heatBands} from './scoring.js';
import {openWeights,weightsButton,weightSummary,method,periodOptions} from './score-editor.js';
import {drawPicks,pickList,pickModes,shuffleIcon,catalogTitle} from './picks.js';
import {searchBooths} from './search.js';
import {thumb} from './artwork.js';
import {portraitThumb,xAccounts} from './x-avatars.js';
import {platforms,renderPlatform} from './social.js';
import {heatLabel} from './heat.js';
import {salePictures,saleImage} from './sale-pictures.js';
import {onlineLinks,orderableProducts} from './online.js';
import {evidenceLine,matchHeading} from './book-search.js';
import {bookContext,matchChips,initFacets,updateFacets,resetFilters,addFilter,matches,snapshot,countFilters,countQuery} from './facets.js';
import {$,icon,html,pressed} from './ui.js';
import {halls,objectId} from './atlas.js';
import {records,byKey,ready,originCounts,user,guide,ipName,genreName,descriptor,accent,fmt,fold,selected,rankOrder,persist,toggleSaved,routePrefs,setRoutePrefs} from './guide.js';
import {renderTrip,setupRouteEditor} from './route-editor.js';
import {emptyFavorites,favorites,purchases,fundsView,setupShopping,readFunds,editPriority} from './shopping.js';
import {quantity,validYen,orderedStops} from './itinerary.js';
import {openings} from './routes.js';

const dlg=$('catalog'),results=$('results'),filters=$('filters');
const options=(items,current)=>items.map(([v,t])=>'<option value="'+html(v)+'"'+(current===v?' selected':'')+'>'+html(t)+'</option>').join('');
const on=(s)=>' aria-pressed="'+Boolean(s)+'"';
export const heart=id=>'<button class="save" data-favorite="'+html(id)+'" '+on(user.saved[id])+' aria-label="'+(user.saved[id]?'取消收藏':'收藏')+' '+html(byKey.get(id)?.label)+'">'+icon('heart')+'</button>';
export function meter(r){
  return r.score==null?'':'<span class="meter" title="当前热度"><i style="width:'+r.score*100/MAX_HEAT+'%"></i></span>';
}
const quickBooks={};
function offersFor(r){
  const offers=orderableProducts(r),q=fold(state.query);
  if(!q||offers.length<2)return offers;
  const relevance=o=>{
    const name=fold(o.title||o.name);
    return name===q?2:name.includes(q)?1:0;
  };
  return offers.sort((a,b)=>relevance(b)-relevance(a));
}
function offerLine(o){
  return '<div class="offer-line"><span>'+html(o.title||o.name)+'</span><div class="shop-links">'+onlineLinks(o,true,true)+'</div></div>';
}
function resultOffers(r){
  const offers=offersFor(r);
  if(!offers.length)return '';
  const other=offers.length-1;
  return '<div class="result-offers">'+offerLine(offers[0])+(other?
    '<details data-offers="'+html(r.key)+'"><summary>本摊另有 '+fmt(other)+' 件可网购</summary><div></div></details>':'')+'</div>';
}
export function row(r,number=0,kind='browse',value='',desc='',rankHandle=''){
  const search=kind==='match'?bookContext:kind==='browse'?quickBooks:null;
  const evidence=search?.evidence?.get(r);
  const saved=kind==='plan';
  const offers=kind==='match'&&state.withOnline&&r.hasOnline?resultOffers(r):'';
  const pictures=kind==='match'?salePictures(r):[];
  const pictureList=state.withSales&&pictures.length?'<a class="sale-matches" href="./sales.html#booth='+encodeURIComponent(r.label)+'" target="_blank" rel="noopener noreferrer">'+
    pictures.slice(0,3).map(p=>'<img loading="lazy" src="'+html(saleImage(p.image,true))+'" alt="'+html(p.title)+'">').join('')+
    '<b>看贩卖图 · '+pictures.length+' '+icon('arrow')+'</b></a>':'';
  const avatar=r.avatar&&!rankHandle?'<img src="'+html(r.avatar)+'" alt="" loading="lazy">':'';
  const art=!rankHandle&&!r.enterprise&&!evidence?thumb(r):'';
  const handles=xAccounts(r);
  const matched=search?.account&&handles.find(h=>h.toLowerCase()===search.account);
  const face=portraitThumb(rankHandle||matched||(!r.enterprise||handles.length===1?handles[0]:''));
  const visual=face&&art?'<span class="x-with-art">'+art+face+'</span>':face||art;
  const alert=r.salesPosts.find(p=>p.kind==='notice');
  const caption=r.extra.xNews?.absent?'已缺席':alert?.type||(r.hasMenu?'本届品书':r.salesPosts[0]?.type);
  const salesBadge=caption?'<span class="order-badge '+(alert?'caution':'market')+'">'+html(caption)+'</span>':'';
  const place=kind==='rank' ||kind==='platform'?number||((state.platform==='pixiv'&&r.weekly?.rank)||0):0;
  return '<article class="result-row"'+(place?' data-place="'+place+'"':'')+' style="--accent:'+accent(r)+'">'+
    (number?'<strong class="rank-no">'+String(number).padStart(2,'0')+'</strong>':'')+
    '<button class="record-link" data-record="'+html(r.key)+'">'+
      '<span class="result-code">'+avatar+html(r.area.code)+'<b>'+html(r.label)+'</b></span>'+
      visual+'<span class="result-label"><strong>'+html(r.name)+'</strong><small>'+salesBadge+(r.hasOnline&&!offers?'<span class="order-badge">可网购</span>':'')+html(desc||[r.author,descriptor(r)].filter(Boolean).join(' · '))+'</small>'+evidenceLine(evidence)+(kind==='match'&&countFilters()?matchChips(r):'')+'</span>'+
      (value||heatLabel(r))+
    '</button>'+(saved?'<button class="done" title="标记已去" aria-label="到过 '+html(r.label)+'" data-done="'+r.key+'"'+on(user.visited[r.key])+'>'+icon('check')+'</button>':heart(r.key))+pictureList+offers+'</article>';
}
const state={bag:'route',annual:'2025',event:'',xScope:'all',top100:false,pickMin:'',pickMax:'',pickMode:'featured',section:'hall',inside:'',platform:'x',socialHall:'',hall:'e1',ip:'',browseHall:'',query:'',withMenu:false,withImage:false,withOnline:false,withSales:false};
let shown=70,batch=[],batchScroll=0,batchKey='';
export const fromBatch=r=>batchKey===r.key;
function pickRange(){
  if(state.pickMode==='company'||!state.pickMin&&!state.pickMax)return null;
  return {min:Number(state.pickMin||0),max:Number(state.pickMax||MAX_HEAT)};
}
const validRange=r=>!r||Number.isInteger(r.min)&&Number.isInteger(r.max)&&r.min>=0&&r.max<=MAX_HEAT&&r.min<=r.max;
function nextBatch(){
  const range=pickRange();
  batch=validRange(range)?drawPicks(state.pickMode,batch,range):[];
  batchKey='';batchScroll=0;
}
function rangeControls(){
  if(state.pickMode==='company')return '<small class="company-note">企业展位没有社团热度，按全部企业随机抽取。</small>';
  return '<div class="pick-bounds"><label>热度 <input aria-label="热度下限" data-bound="pickMin" type="number" inputmode="numeric" min="0" max="'+MAX_HEAT+'" placeholder="0" value="'+state.pickMin+'"></label> – '+
    '<input aria-label="热度上限" data-bound="pickMax" type="number" inputmode="numeric" min="0" max="'+MAX_HEAT+'" placeholder="'+MAX_HEAT+'" value="'+state.pickMax+'"> 分'+weightsButton()+'</div>'+
    '<div class="pick-bands">'+[['','不限'],...heatBands.slice().reverse().map(({min,max})=>[min+','+max,min+'–'+max])].map(([b,l])=>'<button data-band-pick="'+b+'">'+l+'</button>').join('')+'</div>';
}
function rankingScope(){
  if(state.section==='hall')return records.filter(r=>!r.enterprise&&(!state.hall||r.hall===state.hall));
  if(state.section==='ip')return records.filter(r=>!r.enterprise&&r.ips.includes(state.ip));
  return records.filter(r=>!r.enterprise);
}
export function tune(key){
  const booth=byKey.get(key);
  if(key&&!booth){
    const area=records.filter(r=>r.hall===key);
    return openWeights(area,area[0]?.area.name);
  }
  const list=dlg.open?rankingScope():records;
  const name=dlg.open&&state.section==='ip'?ipName(state.ip):dlg.open&&state.section==='hall'&&state.hall?list[0]?.area.name:'全部社团';
  openWeights(list,name,booth);
}
let lastGate=openings.get(routePrefs.start)?.gate||'east',indoorStart=openings.has(routePrefs.start)?'entrance':routePrefs.start;
function planControls(hallOptions){
  const {start,mode}=routePrefs,opening=openings.get(start);
  const ticket=[['early','提前票 · 10:30 起'],['am','上午手环 · 约 11:00'],['inside','已在馆内']];
  const modes=[['balanced','兼顾距离和热度'],['walk','少走路优先'],['popular','热门优先 · 兼顾距离'],['heat','按热度降序'],['manual','手动排序']];
  const top='<div class="tag-controls plan-selects"><select aria-label="入场时段" data-plan-ticket>'+options(ticket,opening?.group||'inside')+'</select>'+
    '<select aria-label="规划偏好" data-plan-mode>'+options(modes,mode)+'</select></div>';
  if(!opening){
    const locations=[['entrance','主入口大厅'],['rooftop','西馆屋顶'],...hallOptions].map(([v,label])=>[v,'从'+label+'出发']);
    return top+'<select aria-label="馆内起点" data-plan-start>'+options(locations,start)+'</select>';
  }
  const gates=['east','west'].map(gate=>{
    const g=openings.get(opening.group+'-'+gate);
    return '<button data-opening="'+g.id+'"'+on(start===g.id)+'><span><b>'+(gate==='east'?'东区':'西南区')+'</b><small>'+g.place+'</small></span><i>'+icon('check')+'</i></button>';
  }).join('');
  const tip=opening.group==='early'?'按票面选区，08:00–10:00 签到。':'持手环可选两区，满员时听从分流。';
  return top+'<div class="opening-gates" role="group" aria-label="开场入场区">'+gates+'</div>'+
    '<div class="opening-tip"><span>'+tip+'</span><button data-arrival="'+start+'">'+icon('route')+'车站到入口</button></div>';
}
function head(){
  const plan=state.section==='plan';
  dlg.dataset.catalogView=state.section;
  $('browse-title').innerHTML=catalogTitle(state.section);
  const choices=[['hall','分馆榜'],['ip','IP 榜'],['social','平台榜'],['random','随机'],['tags','搜索'],['plan','路线']];
  const tools=[['saved','收藏列表'],['route','路线'],['shop','购买清单'],['budget','预算']];
  const tabs=plan?'<div class="explore-tabs bag-tabs" role="group" aria-label="我的清单">'+tools.map(([v,t])=>'<button data-bag="'+v+'"'+on(state.bag===v)+'>'+t+'</button>').join('')+'</div>':'<div class="explore-tabs">'+choices.map(([v,t])=>'<button data-section="'+v+'"'+on(state.section===v)+'>'+t+'</button>').join('')+'</div>';
  const hallOptions=halls.map(a=>[a.id,a.name]);
  const circleOptions=[['','全部社团馆'],...hallOptions.filter(([id])=>halls.find(a=>a.id===id).category==='circle')];
  const platformOptions=state.platform==='x'?[['','全部账号 · 社团与企业'],['brands','企业账号'],['circles','全部社团馆'],...circleOptions.slice(1)]:circleOptions;
  let controls='';
  if(state.section==='random')controls='<div class="pick-controls"><select aria-label="随机范围" data-setting="pickMode">'+options(pickModes,state.pickMode)+'</select><button data-next-picks>'+shuffleIcon+'换一批</button></div>'+rangeControls();
  if(state.section==='social')controls='<div class="platform-tabs">'+platforms.map(([k,n])=>'<button data-platform="'+k+'"'+on(state.platform===k)+'>'+n+'</button>').join('')+'</div><div class="platform-choice"><select aria-label="平台排行场馆" data-setting="socialHall">'+options(platformOptions,state.socialHall)+'</select>'+
    (['annual','event'].includes(state.platform)?'<select aria-label="平台榜范围" data-setting="'+state.platform+'">'+periodOptions(state.platform,state[state.platform])+'</select>':'')+'</div>';
  if(state.section==='hall')controls='<select aria-label="排行场馆" data-setting="hall">'+options(circleOptions,state.hall)+'</select>';
  if(state.section==='ip'){
    if(!state.ip)state.ip=originCounts.keys().next().value;
    controls='<select aria-label="排行 IP" data-setting="ip">'+options([...originCounts].map(([ip,n])=>[ip,ipName(ip)+' · '+n+' 个关联摊位']),state.ip)+'</select>';
  }
  if(state.section==='ip'||state.section==='hall')controls='<div class="rank-control">'+controls+weightsButton()+'</div>';
  if(state.section==='tags')controls='<div class="facet-query"><label class="search">'+icon('search')+'<input type="search" aria-label="模糊搜索摊位" placeholder="摊号、作者、IP，或描述剧情和角色" id="tag-keyword" value="'+html(state.query)+'"></label>'+
   '<select data-setting="browseHall" aria-label="筛选场馆">'+options([['','全场'],...hallOptions],state.browseHall)+'</select></div>'+
   '<div class="search-guide" id="query-guide"></div><div id="facets"></div><div class="filter-extras"><label class="menu-only"><input type="checkbox" id="menu-only" '+(state.withMenu?'checked':'')+'><span id="menu-hint">有本届场贩信息</span></label><label class="menu-only"><input type="checkbox" id="sales-only" '+(state.withSales?'checked':'')+'>有贩卖图</label><label class="menu-only"><input type="checkbox" id="image-only" '+(state.withImage?'checked':'')+'>有图可看</label><label class="menu-only"><input type="checkbox" id="shop-only" '+(state.withOnline?'checked':'')+'>本届可网购</label></div>';
  if(plan&&state.bag==='route')controls=planControls(hallOptions);
  if(state.section==='social')controls+='<label class="search within-search">'+icon('search')+'<input type="search" id="within-keyword" aria-label="在当前列表中搜索" placeholder="在当前列表中模糊搜索" value="'+html(state.inside)+'"></label>';
  filters.innerHTML=tabs+(controls?'<div class="browse-controls">'+controls+'</div>':'');
  if($('within-keyword'))$('within-keyword').oninput=e=>{state.inside=e.target.value;shown=70;render();results.scrollTop=0};
  if($('facets'))initFacets(state,()=>{shown=70;render();results.scrollTop=0});
  if($('tag-keyword'))$('tag-keyword').oninput=e=>{state.query=e.target.value;shown=70;updateFacets();render();results.scrollTop=0};
  if($('image-only'))$('image-only').onchange=e=>{state.withImage=e.target.checked;updateFacets();render();results.scrollTop=0};
  if($('sales-only'))$('sales-only').onchange=e=>{state.withSales=e.target.checked;updateFacets();render();results.scrollTop=0};
  if($('shop-only'))$('shop-only').onchange=e=>{state.withOnline=e.target.checked;updateFacets();render();results.scrollTop=0};
  if($('menu-only'))$('menu-only').onchange=e=>{state.withMenu=e.target.checked;updateFacets();render();results.scrollTop=0};
  $('storage-note').innerHTML=plan?'<span role="status">清单保存在此浏览器。</span><button data-export>导出</button><button data-import>导入</button><input hidden type="file" id="read-list" accept=".json,application/json">':'';
  if(plan)$('read-list').onchange=importList;
}
const examples=['东7 A21','黄发蓝眼睛','白毛猫耳','青梅竹马','女仆 双马尾'];
function queryGuide(list){
  const {intent,evidence}=bookContext;
  const query=state.query.trim();
  let label='试试',buttons=[];
  function suggest(text,value,n){
    if(n&&value.length<=120)buttons.push('<button data-refine="'+html(value)+'">'+html(text)+' <span>'+n+' 摊</span></button>');
  }
  if(intent&&list.length){
    // Count distinct booths, only using tags from the very same matched work.
    const counts=new Map();
    for(const r of list){
      const seen=new Set();
      for(const w of evidence.get(r))for(const t of w.tags)seen.add(t);
      for(const t of seen){
        if(intent.include.includes(t)||['原创','萝莉','NTR'].includes(t))continue;
        counts.set(t,(counts.get(t)||0)+1);
      }
    }
    label='加个描述';
    for(const [t,n] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,5)){
      suggest('＋'+t,query+' '+t,n);
    }
  }else if(intent&&!state.withMenu&&!intent.rest.length&&intent.include.length>=2&&intent.include.length<=4){
    label='放宽条件';
    for(const drop of [...intent.include].reverse()){
      if(drop==='萝莉')continue;
      const terms=intent.include.filter(t=>t!==drop);
      const value=[intent.prefix,intent.thisEvent?'C109':'',...terms,...intent.exclude.map(t=>'-'+t)].filter(Boolean).join(' ');
      suggest('去掉'+drop,value,countQuery(value));
    }
  }
  if(!buttons.length){
    if(intent)return '';
    label='试试';
    buttons=examples.map(q=>'<button data-example="'+q+'">'+q+'</button>');
  }
  return label+' '+buttons.join('');
}
function render(){
  if(!dlg.open)return;
  if(state.section==='random'){
    const range=pickRange(),valid=validRange(range);
    for(const b of filters.querySelectorAll('[data-band-pick]'))pressed(b,b.dataset.bandPick===(range?range.min+','+range.max:''));
    if(valid&&!batch.length)nextBatch();
    results.innerHTML=valid?pickList(state.pickMode,batch,heart,range):'<p class="range-error" role="alert">请输入 0 到 '+MAX_HEAT+' 的整数，下限不能高于上限。</p>';
    filters.querySelector('[data-next-picks]').disabled=!valid||!batch.length;
    return;
  }
  if(state.section==='plan'){renderPlan();return}
  if(state.section==='social'){results.innerHTML=renderPlatform(state,shown,row);return}
  const browsing=state.section==='tags';
  let list=records,summary='',tip='';
  if(browsing){
    list=matches();
    const guide=$('query-guide');
    guide.innerHTML=queryGuide(list);
    guide.scrollLeft=0;
    summary=fmt(list.length)+' 个匹配摊位';
    const {intent,evidence}=bookContext;
    $('menu-hint').textContent=intent?'只看命中的本届商品':'有本届场贩信息';
    if(intent){
      const count=list.reduce((n,r)=>n+evidence.get(r).length,0);
      summary=fmt(list.length)+' 个摊位 · '+fmt(count)+' 条匹配';
      const note=state.withMenu?'仅显示有本届贩售信息的匹配商品。':
        intent.include.includes('萝莉')?'仅查全年龄投稿。作者作品供参考，本届贩售以品书为准。':
        intent.include.length>1?'同一作品须符合全部描述。投稿和过往作品仅供参考。':
        '按标题和标签匹配。投稿、过往作品和摊位线索仅供参考。';
      tip=matchHeading(bookContext)+'<span class="query-note">'+note+'</span>';
    }else tip='按摊位匹配，含过往作品与题材推定。';
    if(list.length&&(countFilters()||state.query||state.withMenu||state.withImage||state.withOnline||state.withSales||state.browseHall)){
      const tally=new Map();
      list.forEach(r=>tally.set(r.hall,(tally.get(r.hall)||0)+1));
      tip+='<div class="map-matches">'+[...tally].map(([id,n])=>'<button data-highlight="'+id+'">'+icon('map')+halls.find(a=>a.id===id).code+' · '+n+'</button>').join('')+'</div>';
    }
  }else{
    const perHall=state.section==='hall';
    const total=rankingScope();
    const pool=total.filter(r=>r.score!=null).sort(rankOrder);
    list=pool.slice(0,perHall?30:10);
    summary=(perHall?(state.hall?total[0]?.area.name:'全部社团馆'):ipName(state.ip))+' · '+(list.length?'前 '+list.length+' 名':'暂无可比数据');
    tip='热度满分 '+MAX_HEAT+' · '+fmt(total.length)+' 个'+(perHall?'':'关联')+'摊位中 '+fmt(pool.length)+' 个可评分。'+(perHall?'':'IP 可能来自过往作品。');
  }
  results.innerHTML='<div class="summary"><b>'+html(summary)+'</b><small>'+tip+'</small></div>'+
    (!browsing?'<details class="explain"><summary>热度怎么算？</summary><p>'+weightSummary()+'</p><p>'+method+' 同分按未取整分数排序。各项出处见热度权重和摊位详情。</p></details>':'')+
    list.slice(0,shown).map((r,i)=>row(r,browsing?0:i+1,browsing?'match':'rank')).join('')+(list.length>shown?'<button data-more class="see-more">显示更多</button>':'')+
    (!list.length?'<p class="empty-guide">'+(browsing&&bookContext.intent?
      (state.withMenu?'没有符合描述的本届商品。取消上方勾选，可查看投稿和过往作品。':'已收录的标题和标签里没有符合全部条件的记录。可减少描述词，或换个说法。'):
      '暂无匹配记录，可调整条件或查看其他分类。')+'</p>':'');
}
let clearUndo=()=>{},noticeTimer;
function announce(text){
  const status=$('storage-note').querySelector('span');
  if(!status)return;
  status.textContent=text;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{status.textContent='清单保存在此浏览器。'},3000);
}
function renderPlan(){
  const list=selected();
  dlg.dataset.bagView=state.bag;
  const mode=filters.querySelector('[data-plan-mode]');
  if(mode)mode.value=routePrefs.mode;
  results.innerHTML=state.bag==='saved'?favorites(list,row):
    state.bag==='shop'?purchases():state.bag==='budget'?fundsView():
    list.length?renderTrip(list,row):emptyFavorites();
}
let lastScroll=0,lastShown=70,origin='';
export function openCatalog(section='hall',props={}){
  if(!ready)return;
  if(section!==state.section||!dlg.open)state.inside='';
  if(section==='plan')state.bag=props.bag||'route';
  Object.assign(state,props,{section});shown=70;
  if(!dlg.open)dlg.showModal();
  head();render();results.scrollTop=0;
}
function exportList(){
  const data=JSON.stringify({version:2,event:'C109-D3',...user,route:{...routePrefs}},null,2);
  const blob=new Blob([data],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='C109-D3-我的路线.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2500);
}
async function importList(e){
  const file=e.target.files[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(data.event!=='C109-D3'||!data.saved||file.size>12000000)throw Error();
    for(const key of new Set([...Object.keys(data.saved),...Object.keys(data.notes||{})])){
      if(!byKey.has(key))continue;
      if(data.saved[key]){
        user.saved[key]=data.saved[key]===2?2:1;
        if([1,2,3].includes(data.importance?.[key]))user.importance[key]=data.importance[key];
        else if(data.importance)delete user.importance[key];
        if(data.visited?.[key])user.visited[key]=true;
        const items=data.items?.[key];
        if(items)for(const [k,v] of Object.entries(items)){
          if(!/^(?:\d{1,6}|manual-[1-9]\d{0,5})$/.test(k)||typeof v?.title!=='string'||(v.price!=null&&!validYen(v.price)))continue;
          (user.items[key]??={})[k]={title:v.title.slice(0,300),price:k.startsWith('manual-')?null:v.price??null,qty:quantity(v),
            ...(validYen(v.estimate)?{estimate:v.estimate}:{})};
        }
      }
      if(typeof data.notes?.[key]?.text==='string')user.notes[key]={text:data.notes[key].text.slice(0,2000)};
    }
    if(Array.isArray(data.order)&&data.order.length){
      const keys=data.order.filter(k=>typeof k==='string'&&byKey.has(k)&&data.saved[k]);
      user.order=orderedStops(selected(),keys.concat(user.order)).map(r=>r.key);
    }
    if(data.funds)user.funds={...readFunds(user.funds),...readFunds(data.funds)};
    if(data.route)setRoutePrefs(data.route.start,data.route.mode);
    clearUndo();head();persist();announce('已合并有效记录');
    window.dispatchEvent(new CustomEvent('route-change'));
  }catch{$('storage-note').querySelector('span').textContent='请选择从本站导出的路线 JSON 文件'}
}
export function updateCount(){
  $('fav-count').textContent=Object.keys(user.saved).length;
  document.querySelectorAll('.save[data-favorite]').forEach(btn=>{
    const id=btn.dataset.favorite;pressed(btn,user.saved[id]);
    const r=byKey.get(id);if(r)btn.setAttribute('aria-label',(user.saved[id]?'取消收藏 ':'收藏 ')+r.label);
  });
  if(dlg.open&&state.section==='plan')renderPlan();
}
// Keep this separate from filter and random history. The map can switch to a
// neighbouring booth while the original list is closed.
const interior=$('interior'),backToList=$('back-to-list');
function rememberList(button){
  const labels={saved:'返回收藏',route:'返回路线',shop:'返回购买清单'};
  const bag=state.bag,key=button?.dataset.record;
  backToList.hidden=!key||!labels[bag];
  backToList.onclick=null;
  if(backToList.hidden)return;
  const top=results.scrollTop,offset=button.getBoundingClientRect().top-results.getBoundingClientRect().top;
  backToList.lastElementChild.textContent=labels[bag];
  backToList.onclick=()=>{
    interior.close();
    openCatalog('plan',{bag});
    const row=results.querySelector('[data-record="'+CSS.escape(key)+'"]');
    // Keep the same booth in view even if a purchase changed the row heights.
    results.scrollTop=row?results.scrollTop+row.getBoundingClientRect().top-results.getBoundingClientRect().top-offset:top;
    (row||filters.querySelector('[data-bag="'+bag+'"]'))?.focus({preventScroll:true});
  };
}
export function initDiscover(openRecord,showPath){
  $('home-pdf').disabled=false;
  $('home-pdf').onclick=$('print-plan').onclick=async({currentTarget:button})=>{
    button.disabled=true;
    try{
      const {openPrint}=await import('./print.js');
      if(button.id==='home-pdf'?!document.querySelector('dialog[open]'):dlg.open&&state.section==='plan')openPrint();
    }catch(error){
      console.error(error);
      alert('暂时无法加载打印预览，请刷新页面后重试。');
    }finally{button.disabled=false}
  };
  window.addEventListener('heat-change',()=>{
    if(pickRange()){batch=[];batchKey=''}
    if(!dlg.open)return;
    head();render();results.scrollTop=0;
  });
  $('open-search').disabled=false;
  $('open-search').onclick=()=>openSearch($('area-search').value);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.defaultPrevented||$('zoom-card')?.open||$('score-editor').open||$('feedback')?.open||$('print-panel').open)return;
    const hot=(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k';
    if(!hot&&(e.key!=='/'||e.target.closest('input,textarea,select,[contenteditable]')))return;
    e.preventDefault();openSearch();
  });
  $('open-explore').onclick=()=>openCatalog('hall');
  interior.addEventListener('close',()=>{
    if(!interior.open){batchKey='';rememberList(null)}
  });
  results.addEventListener('error',e=>{
    if(e.target.matches?.('.pick-preview img'))e.target.parentElement.replaceChildren(e.target.parentElement.firstElementChild);
  },true);
  // Large exhibitors can have hundreds of items. Build their extra links on demand.
  results.addEventListener('toggle',e=>{
    const el=e.target;
    if(!el.open||!el.matches('details[data-offers]')||el.lastElementChild.childElementCount)return;
    const r=byKey.get(el.dataset.offers);
    if(r)el.lastElementChild.innerHTML=offersFor(r).slice(1).map(offerLine).join('');
  },true);
  $('open-bag').onclick=()=>openCatalog('plan',{bag:'saved'});
  clearUndo=setupRouteEditor(results,renderPlan,announce);
  setupShopping(results,announce);
  window.addEventListener('atlas-change',updateCount);updateCount();
  function showXPage(n){shown=Number(n)*70;render();results.scrollTop=0}
  results.addEventListener('change',e=>{
    if(e.target.matches('[data-x-jump]'))showXPage(e.target.value);
  });
  filters.oninput=e=>{
    const key=e.target.dataset.bound;
    if(!key)return;
    state[key]=e.target.value;
    nextBatch();render();results.scrollTop=0;
  };
  function changePlan(start,mode,focus){
    if(routePrefs.mode!==mode)clearUndo();
    setRoutePrefs(start,mode);
    if(openings.has(start))lastGate=openings.get(start).gate;
    else indoorStart=start;
    if(focus){head();filters.querySelector(focus)?.focus({preventScroll:true})}
    renderPlan();results.scrollTop=0;
    window.dispatchEvent(new CustomEvent('route-change'));
  }
  filters.onchange=e=>{
    const t=e.target;
    if(t.matches('[data-plan-ticket]')){
      lastGate=openings.get(routePrefs.start)?.gate||lastGate;
      return changePlan(t.value==='inside'?indoorStart:t.value+'-'+lastGate,routePrefs.mode,'[data-plan-ticket]');
    }
    if(t.matches('[data-plan-start]'))return changePlan(t.value,routePrefs.mode);
    if(t.matches('[data-plan-mode]'))return changePlan(routePrefs.start,t.value);
    const key=e.target.dataset.setting;
    if(!key)return;
    state[key]=e.target.value;
    if(key==='pickMode'){nextBatch();head()}
    shown=70;updateFacets();render();results.scrollTop=0;
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.bag){
      if(b.closest('#stall-info')&&dlg.open)dlg.close();
      openCatalog('plan',{bag:d.bag});
      if(d.shopKey){
        const group=results.querySelector('[data-shop="'+CSS.escape(d.shopKey)+'"]');
        // Keep the budget visible when the selected booth already fits below it.
        if(group&&(!b.closest('#stall-info .venue-sales')||group.getBoundingClientRect().bottom>results.getBoundingClientRect().bottom)){
          group.scrollIntoView({block:'start'});
        }
      }
      else filters.querySelector('[data-bag="'+d.bag+'"]')?.focus({preventScroll:true});
      return;
    }
    if(d.opening)return changePlan(d.opening,routePrefs.mode,'[data-opening="'+d.opening+'"]');
    if(d.arrival){
      dlg.close();if($('interior').open)$('interior').close();
      window.dispatchEvent(new CustomEvent('station-route',{detail:d.arrival}));return;
    }
    if('tune'in d){tune(d.tune);return}
    if('bandPick'in d){
      [state.pickMin,state.pickMax]=d.bandPick?d.bandPick.split(','):['',''];
      nextBatch();head();render();results.scrollTop=0;return;
    }
    if('random' in d){nextBatch();openCatalog('random');return}
    if('nextPicks' in d){nextBatch();render();results.scrollTop=0;return}
    if('returnPicks' in d){
      openCatalog('random');
      results.scrollTop=batchScroll;
      Array.from(results.querySelectorAll('.pick-open')).find(t=>t.dataset.record===batchKey)?.focus({preventScroll:true});
      return;
    }
    if(d.refine){
      state.query=$('tag-keyword').value=d.refine;
      shown=70;updateFacets();render();results.scrollTop=0;return;
    }
    if(d.example){openSearch(d.example);return}
    if(d.xPage){showXPage(d.xPage);return}
    if(d.xScope||d.bookCap){
      if(d.xScope)state.xScope=d.xScope;
      if(d.bookCap)state.top100=d.bookCap==='100';
      showXPage(1);return;
    }
    if(d.edition){
      openCatalog('social',{platform:'event',event:d.edition,top100:true,socialHall:'',inside:''});return;
    }
    if(d.platform){
      if(d.accountQuery){
        openCatalog('social',{platform:'x',socialHall:'',inside:d.accountQuery,xScope:'all'});return;
      }
      const hall=dlg.open&&state.section==='social'?state.socialHall:'';
      openCatalog('social',{platform:d.platform,socialHall:['brands','circles'].includes(hall)?'':hall,xScope:'all'});return;
    }
    if(d.record||d.highlight){
      const selected=byKey.get(d.record);
      const browsing=dlg.open&&state.section==='tags';
      if(dlg.open&&state.section==='random'){
        batchKey=d.record;batchScroll=results.scrollTop;
      }else batchKey='';
      if(dlg.open){
        rememberList(state.section==='plan'&&results.contains(b)?b:null);
        lastScroll=results.scrollTop;lastShown=shown;origin=state.section;dlg.close();
      }
      const scope=browsing?snapshot():b.closest('#quick-results')?{books:quickBooks}:null;
      if(d.highlight){
        window.dispatchEvent(new CustomEvent('map-filter',{detail:{id:d.highlight,scope}}));
      }else openRecord(selected,browsing?'filter':'',scope);
      return;
    }
    if('resumeBrowse' in d){openCatalog(origin||'tags');shown=lastShown;render();results.scrollTop=lastScroll}
    if(d.hallFilter)openCatalog('tags',{browseHall:d.hallFilter});
    if('openFilters'in d)openCatalog('tags',{browseHall:''});
    if(b.closest('.favorite-entry')&&(d.favLevel||'favMust'in d)){
      const key=b.closest('[data-rank-key]').dataset.rankKey,top=results.scrollTop;
      const target=d.favLevel?'[data-fav-level="'+d.favLevel+'"]':'[data-fav-must]';
      if(editPriority(b)){
        results.scrollTop=top;
        results.querySelector('[data-rank-key="'+CSS.escape(key)+'"] '+target)?.focus({preventScroll:true});
      }
      return;
    }
    if(d.favorite)toggleSaved(d.favorite);
    if(d.section)openCatalog(d.section);
    if(d.filterTag||d.filterTheme||d.filterIp){
      addFilter(d.filterTheme?'themes':d.filterIp?'ips':'tags',d.filterTag||d.filterTheme||d.filterIp);
      openCatalog('tags',{browseHall:'',query:'',withMenu:false,withImage:false,withOnline:false,withSales:false});
    }
    if(d.rankIp)openCatalog('ip',{ip:d.rankIp});
    if(d.rankHall)openCatalog('hall',{hall:d.rankHall});
    if(d.findAll){resetFilters();openCatalog('tags',{browseHall:'',query:d.findAll,withMenu:false,withImage:false,withOnline:false,withSales:false})}
    if('more' in d){const top=results.scrollTop;shown+=70;render();results.scrollTop=top}
    if(d.priority){user.saved[d.priority]=user.saved[d.priority]===2?1:2;persist()}
    if(d.done){user.visited[d.done]=!user.visited[d.done];persist()}
    if('export'in d)exportList();
    if('import'in d)$('read-list').click();
    if(d.trail){rememberList(null);dlg.close();window.dispatchEvent(new CustomEvent('show-trail',{detail:d.trail}))}
    if(d.jumpPath){dlg.close();if($('interior').open)$('interior').close();showPath(...d.jumpPath.split(','))}
  });
}
export function globalMatches(raw){
  if(!raw||!ready||/^(?:[EWSews]|[东東西南])\d(?:号?[馆館])?$/.test(raw.normalize('NFKC')))return [];
  return searchBooths(raw,records,quickBooks);
}
export function openSearch(query=''){
  resetFilters();
  openCatalog('tags',{query,browseHall:'',withMenu:false,withImage:false,withOnline:false,withSales:false});
  const input=$('tag-keyword');
  if(input){input.focus();input.select()}
}
