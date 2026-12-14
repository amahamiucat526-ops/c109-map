import {searchBooths} from './search.js';
import {thumb} from './artwork.js';
import {platforms,renderPlatform} from './social.js';
import {heatLabel} from './heat.js';
import {queueList,queueModes} from './queues.js';
import {matchChips,initFacets,updateFacets,resetFilters,addFilter,matches,snapshot,countFilters} from './facets.js';
import {$,icon,html,pressed} from './ui.js';
import {halls,objectId} from './atlas.js';
import {byLabel,records,byKey,ready,originCounts,user,guide,ipName,genreName,descriptor,accent,fmt,selected,rankOrder,persist,planTrip,budget,toggleSaved,routePrefs} from './guide.js';
import {passage,stops} from './passages.js';

const dlg=$('catalog'),results=$('results'),filters=$('filters');
const options=(items,current)=>items.map(([v,t])=>'<option value="'+html(v)+'"'+(current===v?' selected':'')+'>'+html(t)+'</option>').join('');
const on=(s)=>' aria-pressed="'+Boolean(s)+'"';
export const heart=id=>'<button class="save" data-favorite="'+html(id)+'" '+on(user.saved[id])+' aria-label="'+(user.saved[id]?'取消收藏':'收藏')+' '+html(byKey.get(id)?.label)+'">'+icon('heart')+'</button>';
export function meter(r){
  return r.score==null?'':'<span class="meter" title="数字作品历史热度"><i style="width:'+r.score+'%"></i></span>';
}
export function row(r,number=0,kind='browse',value='',desc=''){
  const saved=kind==='plan';
  const avatar=r.avatar?'<img src="'+html(r.avatar)+'" alt="" loading="lazy">':'';
  return '<article class="result-row" style="--accent:'+accent(r)+'">'+
    (number?'<strong class="rank-no">'+String(number).padStart(2,'0')+'</strong>':'')+
    '<button class="record-link" data-record="'+html(r.key)+'">'+
      '<span class="result-code">'+avatar+html(r.area.code)+'<b>'+html(r.label)+'</b></span>'+
      (!r.enterprise?thumb(r):'')+'<span class="result-label"><strong>'+html(r.name)+'</strong><small>'+html(desc||[r.author,descriptor(r)].filter(Boolean).join(' · '))+'</small>'+(kind==='match'&&countFilters()?matchChips(r):'')+'</span>'+
      (value||heatLabel(r))+
    '</button>'+(saved?'<button class="done" title="标记已去" aria-label="到过 '+html(r.label)+'" data-done="'+r.key+'"'+on(user.visited[r.key])+'>'+icon('check')+'</button>':heart(r.key))+'</article>';
}
const state={section:'hall',inside:'',platform:'x',socialHall:'',hall:'e1',ip:'',browseHall:'',query:'',qHall:'',qMode:'',mode:'balanced',start:'entrance',withMenu:false,withImage:false};
let shown=70;
function head(){
  const plan=state.section==='plan';
  $('browse-title').textContent=plan?'收藏与路线':state.section==='queues'?'排队指南':state.section==='tags'?'搜索与筛选':'逛展索引';
  const choices=[['hall','分馆排行'],['ip','IP 榜'],['social','平台榜'],['tags','搜索'],['queues','排队'],['plan','路线']];
  const tabs='<div class="explore-tabs">'+choices.map(([v,t])=>'<button data-section="'+v+'"'+on(state.section===v)+'>'+t+'</button>').join('')+'</div>';
  const hallOptions=halls.map(a=>[a.id,a.name]);
  const circleOptions=[['','全部社团馆'],...hallOptions.filter(([id])=>halls.find(a=>a.id===id).category==='circle')];
  let controls='';
  if(state.section==='social')controls='<div class="platform-tabs">'+platforms.map(([k,n])=>'<button data-platform="'+k+'"'+on(state.platform===k)+'>'+n+'</button>').join('')+'</div><select aria-label="平台排行场馆" data-setting="socialHall">'+options(circleOptions,state.socialHall)+'</select>';
  if(state.section==='hall')controls='<select aria-label="排行场馆" data-setting="hall">'+options(hallOptions.slice(0,8),state.hall)+'</select>';
  if(state.section==='ip'){
    if(!state.ip)state.ip=originCounts.keys().next().value;
    controls='<select aria-label="排行 IP" data-setting="ip">'+options([...originCounts].map(([ip,n])=>[ip,ipName(ip)+' · '+n+' 个关联摊位']),state.ip)+'</select>';
  }
  if(state.section==='queues')controls='<div class="tag-controls"><select data-setting="qHall" aria-label="排队场馆">'+options(circleOptions,state.qHall)+'</select><select data-setting="qMode" aria-label="排队资料类型">'+options(queueModes,state.qMode)+'</select></div>';
  if(state.section==='tags')controls='<div class="facet-query"><label class="search">'+icon('search')+'<input type="search" aria-label="模糊搜索摊位" placeholder="摊号、社团、作者、IP、Coser" id="tag-keyword" value="'+html(state.query)+'"></label>'+
   '<select data-setting="browseHall" aria-label="筛选场馆">'+options([['','全场'],...hallOptions],state.browseHall)+'</select></div>'+
   '<div class="search-guide">可混用中日文、账号和摊号，支持近似拼写。试试 <button data-example="东7 A21">东7 A21</button> <button data-example="绝区零">绝区零</button></div><div id="facets"></div><div class="filter-extras"><label class="menu-only"><input type="checkbox" id="menu-only" '+(state.withMenu?'checked':'')+'>有本届商品或品书</label><label class="menu-only"><input type="checkbox" id="image-only" '+(state.withImage?'checked':'')+'>有图可看</label></div>';
  if(plan)controls='<div class="tag-controls"><select aria-label="路线起点" data-setting="start">'+options([['entrance','从主入口出发'],['e7','从东7馆出发'],['rooftop','从屋顶出发'],...hallOptions.filter(([v])=>v!=='e7').map(([v,t])=>[v,'从'+t+'出发'])],state.start)+'</select>'+
   '<select aria-label="规划偏好" data-setting="mode">'+options([['balanced','兼顾距离和热度'],['walk','少走路优先'],['popular','热门优先']],state.mode)+'</select></div>';
  if(['queues','social'].includes(state.section))controls+='<label class="search within-search">'+icon('search')+'<input type="search" id="within-keyword" aria-label="在当前列表中搜索" placeholder="在当前列表中模糊搜索" value="'+html(state.inside)+'"></label>';
  filters.innerHTML=tabs+'<div class="browse-controls">'+controls+'</div>';
  if($('within-keyword'))$('within-keyword').oninput=e=>{state.inside=e.target.value;shown=70;render();results.scrollTop=0};
  if($('facets'))initFacets(state,()=>{shown=70;render();results.scrollTop=0});
  if($('tag-keyword'))$('tag-keyword').oninput=e=>{state.query=e.target.value;shown=70;updateFacets();render();results.scrollTop=0};
  if($('image-only'))$('image-only').onchange=e=>{state.withImage=e.target.checked;updateFacets();render();results.scrollTop=0};
  if($('menu-only'))$('menu-only').onchange=e=>{state.withMenu=e.target.checked;updateFacets();render();results.scrollTop=0};
  $('storage-note').innerHTML=plan?'<span>收藏与笔记保存在此浏览器。</span><button data-export>导出</button><button data-import>导入</button><input hidden type="file" id="read-list" accept=".json,application/json">':'';
  if(plan)$('read-list').onchange=importList;
}
function render(){
  if(!dlg.open)return;
  if(state.section==='plan'){renderPlan();return}
  if(state.section==='social'){results.innerHTML=renderPlatform(state,shown,row);return}
  if(state.section==='queues'){results.innerHTML=queueList(state,shown);return}
  const browsing=state.section==='tags';
  let list=records,summary='',tip='';
  if(browsing){
    list=matches();
    summary=fmt(list.length)+' 个匹配摊位';
    tip='按摊位匹配，含过往作品与题材推定。';
    if(list.length&&(countFilters()||state.query||state.withMenu||state.withImage||state.browseHall)){
      const tally=new Map();
      list.forEach(r=>tally.set(r.hall,(tally.get(r.hall)||0)+1));
      tip+='<div class="map-matches">'+[...tally].map(([id,n])=>'<button data-highlight="'+id+'">'+icon('map')+halls.find(a=>a.id===id).code+' · '+n+'</button>').join('')+'</div>';
    }
  }else{
    const perHall=state.section==='hall';
    const total=records.filter(r=>perHall?r.hall===state.hall:r.ips.includes(state.ip));
    const pool=total.filter(r=>r.score!=null).sort(rankOrder);
    list=pool.slice(0,perHall?30:10);
    summary=(perHall?byKey.get(total[0]?.key)?.area.name:ipName(state.ip))+' · '+(list.length?'前 '+list.length+' 名':'暂无可比数据');
    tip=fmt(total.length)+' 个'+(perHall?'':'关联')+'摊位中 '+fmt(pool.length)+' 个有线上记录。'+(perHall?'':'IP 可能来自过往作品。');
  }
  results.innerHTML='<div class="summary"><b>'+html(summary)+'</b><small>'+tip+'</small></div>'+
    (!browsing?'<details class="explain"><summary>热度怎么算？</summary><p>在 2,615 个有记录的社团中，按 DLsite 和 FANZA 累计销量、平台收藏量、单作最高销量三个百分位加权，权重依次为 50%、30%、20%。未收录的社团不参与排名。历史数据截至 2026 年 11 月 21 日，不能代表现场销量或排队时长。</p><a href="https://comicmarket-labo.com/c109/gallery/" target="_blank" rel="noopener">查看统计来源 ↗</a></details>':'')+
    list.slice(0,shown).map((r,i)=>row(r,browsing?0:i+1,browsing?'match':'rank')).join('')+(list.length>shown?'<button data-more class="see-more">显示更多</button>':'')+
    (!list.length?'<p class="empty-guide">暂无匹配记录，可调整条件或查看其他分类。</p>':'');
}
function renderPlan(){
  Object.assign(routePrefs,{start:state.start,mode:state.mode});
  const favs=selected(),done=favs.filter(r=>user.visited[r.key]),trip=planTrip(favs,state.start,state.mode),b=budget();
  const text='<div class="summary"><b>'+trip.length+' 个待逛 · 已去 '+done.length+' 个</b><small>已选 '+b.n+' 件商品，已知合计 ¥'+fmt(b.sum)+(b.pending?' · 另有 '+b.pending+' 件待核价':'')+'</small></div>';
  if(!favs.length){
    results.innerHTML=text+'<div class="empty-guide">'+icon('heart')+'<h3>先收藏想逛的摊位</h3><p>点开社团或企业展位，按爱心加入路线。</p><button class="primary" data-section="tags">按商品找摊位</button></div>';return;
  }
  let prev=state.start;
  results.innerHTML=text+'<details class="explain"><summary>路线依据与注意事项</summary><p>先考虑标记为必去的摊位，按馆间通道、换层和馆内图上距离逐站选择。热门优先模式会提前考虑往届出现长队的摊位，再结合热度与可能排队的线索。发券及活动时间需另行核对。路线是顺序建议，没有实时队列或步行分钟数。限行以当天现场为准。</p></details>'+
    trip.map((r,i)=>{
      const transfer=prev!==r.hall?passage(prev,r.hall):null;
      const segment=transfer?'<details class="leg"><summary>'+icon('nodes')+html(transfer.label)+'</summary><ol>'+transfer.steps.map(t=>'<li>'+html(t)+'</li>').join('')+'</ol><button data-jump-path="'+prev+','+r.hall+'">查看这段通路 '+icon('arrow')+'</button></details>':'';
      prev=r.hall;
      const list=Object.values(user.items[r.key]||{});
      return segment+row(r,i+1,'plan')+
      '<div class="plan-actions"><button data-priority="'+r.key+'"'+on(user.saved[r.key]===2)+'>'+(user.saved[r.key]===2?'★ 必去':'☆ 设为必去')+'</button>'+
      '<button data-trail="'+r.hall+'">馆内顺序</button>'+(r.queue.listed?'<button class="plan-q" data-queue-key="'+r.key+'">'+r.queue.title+'</button>':'')+'<button data-favorite="'+r.key+'">移出收藏</button></div>'+
      (list.length?'<div class="pick-list">'+list.map(v=>'<span>'+html(v.title)+'<b>'+(v.price==null?'待核价':'¥'+fmt(v.price))+'</b></span>').join('')+'</div>':'')+
      (user.notes[r.key]?.text?'<p class="line-note">'+html(user.notes[r.key].text)+'</p>':'')
    }).join('')+(done.length?'<h3 class="done-title">已去过</h3>'+done.map(r=>row(r,0,'plan')).join(''):'');
}
let lastScroll=0,lastShown=70,origin='';
export function openCatalog(section='hall',props={}){
  if(!ready)return;
  if(section!==state.section||!dlg.open)state.inside='';
  Object.assign(state,props,{section});shown=70;
  if(!dlg.open)dlg.showModal();
  head();render();results.scrollTop=0;
}
function exportList(){
  const data=JSON.stringify({version:1,event:'C109-D3',...user},null,2);
  const blob=new Blob([data],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='C109-D3-我的路线.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2500);
}
async function importList(e){
  const file=e.target.files[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(data.event!=='C109-D3'||!data.saved||file.size>12000000)throw Error();
    for(const [key,r] of byKey){
      if(data.saved[key]){
        user.saved[key]=data.saved[key]===2?2:1;
        if(data.visited?.[key])user.visited[key]=true;
        const items=data.items?.[key];
        if(items)for(const [k,v] of Object.entries(items)){
          if(!/^\d+$/.test(k)||typeof v?.title!=='string'||(v.price!=null&&!Number.isFinite(v.price)))continue;
          (user.items[key]??={})[k]={title:v.title.slice(0,300),price:v.price};
        }
      }
      if(typeof data.notes?.[key]?.text==='string')user.notes[key]={text:data.notes[key].text.slice(0,2000)};
    }
    persist();$('storage-note').querySelector('span').textContent='已合并有效记录';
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
export function initDiscover(openRecord,showPath){
  $('open-search').disabled=false;
  $('open-search').onclick=()=>openSearch($('area-search').value);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.defaultPrevented||$('zoom-card')?.open)return;
    const hot=(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k';
    if(!hot&&(e.key!=='/'||e.target.closest('input,textarea,select,[contenteditable]')))return;
    e.preventDefault();openSearch();
  });
  $('open-explore').onclick=()=>openCatalog('hall');
  $('open-bag').onclick=()=>openCatalog('plan');
  window.addEventListener('atlas-change',updateCount);updateCount();
  filters.onchange=e=>{
    const key=e.target.dataset.setting;
    if(!key)return;
    state[key]=e.target.value;shown=70;updateFacets();render();results.scrollTop=0;
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.example){openSearch(d.example);return}
    if(d.flow||d.flowLabel){openRecord(d.flow?byKey.get(d.flow):byLabel.get(d.flowLabel),'queue');return}
    if(d.platform){openCatalog('social',{platform:d.platform,socialHall:dlg.open?state.socialHall:''});return}
    if('fanMode' in d){openCatalog('queues',{qMode:state.qMode==='fans'?'':'fans'});return}
    if(d.record||d.queueKey||d.highlight){
      const selected=byKey.get(d.record||d.queueKey);
      const browsing=dlg.open&&state.section==='tags';
      const queueJump=dlg.open&&d.queueKey;
      if(dlg.open){lastScroll=results.scrollTop;lastShown=shown;origin=state.section;dlg.close()}
      const scope=browsing?snapshot():null;
      if(d.highlight){
        window.dispatchEvent(new CustomEvent('map-filter',{detail:{id:d.highlight,scope}}));
      }else openRecord(selected,queueJump?'queue':d.queueKey?'pin':browsing?'filter':'',scope);
    }
    if('resumeBrowse' in d){openCatalog(origin||'tags');shown=lastShown;render();results.scrollTop=lastScroll}
    if(d.hallFilter)openCatalog('tags',{browseHall:d.hallFilter});
    if('openQueues'in d)openCatalog('queues',{qHall:'',qMode:''});
    if('openFilters'in d)openCatalog('tags',{browseHall:''});
    if(d.favorite)toggleSaved(d.favorite);
    if(d.section)openCatalog(d.section,d.section==='queues'?{qHall:'',qMode:''}:{});
    if(d.filterTag||d.filterTheme||d.filterIp){
      addFilter(d.filterTheme?'themes':d.filterIp?'ips':'tags',d.filterTag||d.filterTheme||d.filterIp);
      openCatalog('tags',{browseHall:'',query:'',withMenu:false,withImage:false});
    }
    if(d.rankIp)openCatalog('ip',{ip:d.rankIp});
    if(d.rankHall)openCatalog('hall',{hall:d.rankHall});
    if(d.findAll){resetFilters();openCatalog('tags',{browseHall:'',query:d.findAll,withMenu:false,withImage:false})}
    if('more' in d){const top=results.scrollTop;shown+=70;render();results.scrollTop=top}
    if(d.priority){user.saved[d.priority]=user.saved[d.priority]===2?1:2;persist()}
    if(d.done){user.visited[d.done]=!user.visited[d.done];persist()}
    if('export'in d)exportList();
    if('import'in d)$('read-list').click();
    if(d.trail){dlg.close();window.dispatchEvent(new CustomEvent('show-trail',{detail:d.trail}))}
    if(d.jumpPath){dlg.close();if($('interior').open)$('interior').close();showPath(...d.jumpPath.split(','))}
  });
}
export function globalMatches(raw){
  if(!raw||!ready||/^(?:[EWSews]|[东東西南])\d(?:号?[馆館])?$/.test(raw.normalize('NFKC')))return [];
  return searchBooths(raw);
}
export function openSearch(query=''){
  resetFilters();
  openCatalog('tags',{query,browseHall:'',withMenu:false,withImage:false});
  const input=$('tag-keyword');
  if(input){input.focus();input.select()}
}
