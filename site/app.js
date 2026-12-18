import {HOT_HEAT} from './scoring.js';
import {dial} from './rotation.js';
import {loadPersonal} from './personal-art.js';
import {diningPins as shopPins} from './shop-layer.js';
import {openPlaces,openShop} from './places.js';
import {initPhotos,openPhotos,openDayTwo} from './photos.js';
import { loadCatalog,lastMedia,ready,byLabel,byKey,byHall,routePrefs,setRoutePrefs } from './guide.js';
import { openSearch,openCatalog,tune,initDiscover,globalMatches,row } from './discover.js';
import { AREAS,CATEGORIES,FLOORS,SOURCES,isCity } from './venue-data.js';
import { createVenueMap } from './map-renderer.js';
import { ROUTES,ROUTE_GROUPS,routeVariant,openings } from './routes.js';
import { stops,passage,links } from './passages.js';
import { counts,lookup } from './atlas.js';
import { openArea, openTrail } from './interior.js';
import { $,icon,html,refs,pressed } from './ui.js';

const byId=Object.fromEntries(AREAS.map(a=>[a.id,a]));
const models=AREAS.filter(a=>a.category!=='food');
const buildingLinks=new Map([['3d','outside'],['walk3d','walk'],['cut3d','inside']]);
const initialHash=location.hash.slice(1);
let requestedModel=buildingLinks.get(initialHash)||'outside';
const initialOpening=ROUTES.find(r=>r.id===routePrefs.start)||ROUTES[0];
const ui={food:false,gate:initialOpening.gate,station:'walk-rinkai',detour:false,view:'venues',mode:['map2d','east','west','dining'].includes(initialHash)?'2d':'3d',floor:'all',category:null,q:'',selected:null,route:initialOpening,from:'e7',to:'w1'};
let visible=[],route=null;
const search=$('area-search');
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('source-list').innerHTML=refs([...SOURCES,...links.slice(0,2),
  {label:'社团整桌与分桌核对 · コミケラボ（非官方）',url:'https://comicmarket-labo.com/c109/genre/'},
  {label:'社团壁位与布局依据 · コミケラボ',url:'https://comicmarket-labo.com/articles/c109-kabe/'},
  {label:'东京 Big Sight · 展示设施全图与尺寸',url:'https://www.bigsight.jp/organizer/download/pdf/Facility_all_page.pdf'},
  {label:'会议塔各层布局',url:'https://www.bigsight.jp/organizer/download/pdf/C_layout.pdf'},
  {label:'分层图和实景全景',url:'https://www.bigsight.jp/organizer/floormap/'},
  {label:'国土地理院 · 地图与航空照片（简化绘制）',url:'https://maps.gsi.go.jp/development/ichiran.html'},
  {label:'东京 Big Sight · 餐饮楼层图',url:'https://www.bigsight.jp/visitor/shop/pdf/restaurant_g.pdf'},
  {label:'会场餐饮营业表 · 12 月',url:'https://www.bigsight.jp/visitor/shop/pdf/shops_openhours.pdf'},
  {label:'公园步道与やぐら桥 · 海上公園なび',url:'https://www.tptc.co.jp/park/01_04/point'},
  {label:'东京 Big Sight 周边图',url:'https://www.bigsight.jp/download/pdf/moyorimap.pdf'},
  {label:'第二日 · Cosplay 写真专区',url:'https://comicmarket-labo.com/c109/genre/911/'},
  {label:'题材分类参考 · DLsite 全年龄',url:'https://www.dlsite.com/home/genre/list/'},
  {label:'第三日各票种入场时间',url:'https://www.comiket.co.jp/info-a/C109/C109EntryTicket2.html'},
  {label:'作品与销售数据 · コミケラボ',url:'https://comicmarket-labo.com/c109/gallery/'},
  {label:'参展历史 · コミケラボ',url:'https://comicmarket-labo.com/labo/veterans/'},
  {label:'社团桌位与现场桌贴',url:'https://www.comiket.co.jp/info-c/C109/C109Appeal.pdf#page=6'},
  {label:'a / b 方位参考 · 历届官方说明',url:'https://www2.comiket.co.jp/info-c/C95/C95Appeal.pdf#page=16'}]);
$('data-export').innerHTML='<b>'+counts.circle.toLocaleString('zh-CN')+' 个社团桌号 · 10,059 个社团 · '+counts.corporate+' 个企业展位</b><p>场刊核对表含社团、作者、IP、标签、人气、价格条数和来源，空白表示未核到。复制完整 ID 可定位摊位。</p><a href="./data/C109-D3-catalog.csv?v=1218x" download>下载场刊核对表 · CSV</a><br><a href="./data/C109-D3.zip" download>全部底图与分层 SVG · ZIP</a><br><a href="./data/booths.json" download="C109-D3-booths.json">摊位边界 · JSON</a> <a href="./data/booths.csv" download="C109-D3-booths.csv">CSV</a>';
$('open-sources').onclick=()=>$('sources').showModal();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}}));

function enterArea(id){
  if(id.startsWith('shop:')){tip.hidden=true;openShop(Number(id.slice(5)));return}
  const match=visible.find(m=>m.area.id===id);
  ui.selected=id;paintMap();$('map-tooltip').hidden=true;
  if(isCity(byId[id])){openPlaces(id);return}
  const preset=ui.view==='venues'&&match?.marker&&(match.exact||match.marker.name);
  const result=ui.view==='venues'&&hits.find(r=>r.hall===id);
  if(result)openHit(result);else openArea(byId[id],preset?match.marker:null,preset?match.side:'');
}
const tip=$('map-tooltip');
let model,modelPending=false,modelFailed=false,pendingVisit;
function play3D(method,arg){
  if(modelFailed)return;
  ui.mode='3d';ui.view='venues';ui.floor='all';ui.category=null;ui.q=search.value='';
  if(document.body.classList.contains('map-large')&&method==='trip')toggleFull();
  refresh();
  if(model)model[method](arg);
  else pendingVisit=m=>m[method](arg);
}
function returnRoutes(){
  ui.mode='2d';ui.view='routes';refresh();map.reset(true);
}

const inModel=()=>ui.mode==='3d'&&ui.view==='venues';
const bearing=dial('map-angle',degrees=>map.setBearing(degrees));
const map=createVenueMap($('venue-canvas'),{onBearing:bearing.set,onSelect:enterArea,onHover:id=>{
  const a=byId[id]||shopPins.find(p=>p.id===id);tip.hidden=!a||$('interior').open;
  if(a)tip.innerHTML='<b>'+html(a.name)+'</b>'+html(a.theme);
  document.querySelectorAll('[data-area]').forEach(b=>b.classList.toggle('hover',b.dataset.area===id));
}});
$('venue-canvas').addEventListener('pointermove',e=>{
  if(tip.hidden||e.pointerType==='touch')return;
  tip.style.left=Math.max(4,Math.min(e.offsetX+15,$('venue-canvas').clientWidth-tip.offsetWidth-8))+'px';
  tip.style.top=Math.max(4,e.offsetY-tip.offsetHeight-12)+'px';
});
$('venue-canvas').addEventListener('pointerdown',()=>tip.hidden=true);
const currentMap=()=>inModel()?model:map;
$('map-zoom-in').onclick=()=>currentMap()?.zoom(1.3);
$('map-zoom-out').onclick=()=>currentMap()?.zoom(1/1.3);
$('map-reset').onclick=()=>currentMap()?.reset();
const expand=$('view-expand');
function toggleFull(){
  const flag=document.body.classList.toggle('map-large');
  pressed(expand,flag);expand.setAttribute('aria-label',expand.title=flag?'收起地图':'展开地图');
}
expand.onclick=toggleFull;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&document.body.classList.contains('map-large')&&!e.defaultPrevented)toggleFull();
});
function updateModel(){
  const on=inModel();
  document.querySelector('.workspace').classList.toggle('building',on);
  document.querySelector('.index').setAttribute('aria-label',on?'参展工具':'区域与路线');
  document.querySelector('section.map').classList.toggle('architecture',on);
  $('model-mode').hidden=$('model-wrap').hidden=!on;
  $('venue-canvas').hidden=$('base-credit').hidden=on;
  bearing.hide(on);
  if(model){model.show(on,ui.food);return}
  if(!on||modelPending||modelFailed)return;
  modelPending=true;
  import('./museum.js').then(({createModel})=>{
    model=createModel({openShop,initialMode:requestedModel,back:returnRoutes});
    model.show(inModel(),ui.food);
    if(inModel())pendingVisit?.(model);
    pendingVisit=null;
  }).catch(err=>{
    console.error(err);modelFailed=true;ui.mode='2d';
    const b=document.querySelector('[data-mode="3d"]');
    b.disabled=true;b.title='当前设备无法载入 WebGL 2，请用支持硬件加速的浏览器打开。';
    refresh();
  });
}
$('floor-tabs').innerHTML=FLOORS.map(f=>'<button data-floor="'+f.id+'">'+f.label+'</button>').join('');
$('legend').innerHTML=Object.entries(CATEGORIES).map(([key,o])=>'<button style="--accent:'+o.color+'" data-category="'+key+'"><i></i>'+o.label+'</button>').join('');
$('route-groups').innerHTML=ROUTE_GROUPS.map(g=>'<button data-group="'+g.id+'">'+g.label+'</button>').join('');
const opts=stops.map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join('');
$('walk-to').innerHTML=opts;
$('walk-from').innerHTML='<optgroup label="开场入场">'+[...openings.values()].map(g=>'<option value="'+g.id+'">'+g.name+'</option>').join('')+'</optgroup><optgroup label="已在馆内">'+opts+'</optgroup>';
function paintMap(focus=null){
  if(inModel())return;
  const ids=visible.map(m=>m.area.id);
  const pins=ui.food&&!route?shopPins.filter(p=>ids.includes(p.area)&&(ui.floor==='all'||ui.floor===p.floor)):[];
  map.update({areas:models,diningPins:pins,visibleIds:ids,selectedId:focus||ui.selected,mode:ui.mode,
    floor:route?'all':ui.floor,routes:route?[route]:[],showRoutes:!!route,activeRoute:route?.id||null});
}
let hits=[];
function listAreas(){
  hits=globalMatches(ui.q).filter(r=>(!ui.category||r.area.category===ui.category)&&(ui.floor==='all'||r.area.floor===ui.floor));
  const areaIds=new Set(hits.map(r=>r.hall));
  visible=AREAS.filter(a=>a.category!=='food'||ui.food).map(a=>lookup(a,ui.q)).filter(m=>{
    if(!m||ui.category&&m.area.category!==ui.category)return false;
    if(ui.floor==='all')return true;
    return m.area.category==='food'?shopPins.some(p=>p.area===m.area.id&&p.floor===ui.floor):m.area.floor===ui.floor;
  });
  const matchingIds=new Set(visible.map(m=>m.area.id));
  for(const id of areaIds)if(!matchingIds.has(id)){
    const r=hits.find(item=>item.hall===id);visible.push({area:r.area,marker:r.marker,side:r.side,exact:true});
  }
  $('quick-results').hidden=!hits.length;
  $('quick-results').innerHTML=hits.length?'<div class="quick-head">匹配 '+hits.length+' 个摊位 '+(hits.length>5?'<button data-find-all="'+html(ui.q)+'">查看全部 '+icon('arrow')+'</button>':'')+'</div>'+hits.slice(0,5).map(r=>row(r)).join(''):'';
  if(ui.q)visible.sort((a,b)=>Number(!!b.exact)-Number(!!a.exact));
  const grouped=new Map();
  const shops=ui.food?shopPins.filter(p=>visible.some(m=>m.area.id===p.area)&&(ui.floor==='all'||ui.floor===p.floor)):[];
  shops.sort((a,b)=>Number(!!b.type)-Number(!!a.type));
  $('food-index').hidden=!shops.length;
  $('food-index').innerHTML=shops.length?'<div><b>餐饮 · '+shops.length+' 处</b><button data-food-guide>摊位餐饮 ›</button><small>'+(inModel()?'橙色餐区 · 紫色食品 · 玫红赠品 · 灰色休业':'餐区为示意位置 · 灰色休业')+'</small></div><nav>'+shops.map(p=>'<button '+(inModel()?'data-visit="'+shopPins.indexOf(p)+'"':'data-enter="'+p.id+'"')+' class="'+(p.closed?'closed':p.type||'')+'"><b>'+p.number+'</b>'+html(p.short)+' <small>'+p.floor+'F</small></button>').join('')+'</nav>':'';
  for(const item of visible){
    const key=item.area.category;
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(item);
  }
  $('area-total').textContent=visible.length+' 个区域';
  $('area-list').innerHTML=[...grouped].map(([key,items])=>{
    const cat=CATEGORIES[key];
    return '<section style="--accent:'+cat.color+'"><h3><i></i>'+cat.label+'<span>'+items.length+'</span></h3>'+items.map(({area:a,marker,exact,side})=>{
      const detail=marker&&(marker.name||exact)?marker.label+(side||'')+' '+(marker.name||''):a.theme;
      const hot=byHall[a.id]?.filter(r=>r.score>=HOT_HEAT).length;
      const shortcut=ready&&a.category==='circle'?'<button data-hottest="'+a.id+'" title="打开'+a.name+'热度图" aria-label="'+a.name+'热度图，'+hot+' 个摊位达到 '+HOT_HEAT+' 分">'+icon('flame')+'<span>热度图<small>'+HOT_HEAT+'+ 分 · '+hot+' 摊</small></span></button>':'';
      return '<div class="area-line"><button data-area="'+a.id+'"><span class="area-icon">'+a.code+'</span><span class="area-description"><b>'+a.name+'</b><span>'+html(detail)+'</span></span>'+(shortcut?'':icon('arrow'))+'</button>'+shortcut+'</div>';
    }).join('')+'</section>'
  }).join('')||'<div class="no-areas">没有匹配的区域<button data-clear>重置筛选</button></div>';
  if(ui.q)$('hall-index').scrollTop=0;
}
function routeCard(r){
  return '<div class="route-body" style="--accent:'+r.color+'">'+
    (r.station&&!modelFailed?'<button id="preview-route" data-travel>'+icon('box')+' 3D 走一遍</button>':'')+
    (r.time?'<b>'+html(r.time)+'</b>':'')+
    '<p>'+html(r.description)+'</p><ol>'+r.steps.map(s=>'<li>'+html(s)+'</li>').join('')+'</ol>'+
    (openings.has(r.from||r.id)?'<div class="inspect-stops"><button data-back-plan="'+(r.from||r.id)+'">'+icon('heart')+'收藏与路线</button></div>':'')+
    (r.from?'<div class="inspect-stops">'+[r.from,r.to].filter(id=>byId[id]).map(id=>'<button data-enter="'+id+'">查看'+byId[id].name+icon('arrow')+'</button>').join('')+'</div>':'')+
    '<div class="reference-links">'+refs(r.links)+'</div></div>';
}
function listRoute(){
  const isWalk=ui.view==='passages';
  route=isWalk?passage(ui.from,ui.to):routeVariant(ui.route,ui.gate,ui.station,ui.detour);
  if(isWalk){
    $('swap').hidden=openings.has(ui.from);
    $('walk-from').value=ui.from;$('walk-to').value=ui.to;
    $('walk-description').innerHTML=routeCard(route);
  }else{
    document.querySelectorAll('[data-group]').forEach(b=>pressed(b,b.dataset.group===route.group));
    const exit=route.group==='exit';
    $('gate-choice').hidden=exit;
    document.querySelectorAll('[data-gate]').forEach(b=>{
      pressed(b,b.dataset.gate===route.gate);
      b.disabled=route.group==='pm'&&b.dataset.gate==='east';
    });
    const stations={'walk-rinkai':'R03 · 国际展示场站','walk-ariake':'U12 · 有明站','walk-bigsight':'U11 · 东京 Big Sight 站'};
    const options=exit?ROUTES.filter(r=>r.group==='exit').map(r=>[r.id,r.label]):Object.entries(stations);
    $('route-choice').innerHTML=options.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
    $('route-choice').value=exit?route.id:ui.station;
    $('detour-row').hidden=exit||route.gate!=='east';
    $('east-detour').checked=ui.detour;
    $('route-description').innerHTML=routeCard(route);
  }
  $('route-label').textContent=route.label;
  $('route-label').style.setProperty('--accent',route.color);
  const levels=isWalk?route.levels:['1','2'];
  visible=AREAS.filter(a=>{
    if(isCity(a))return !isWalk&&a.category==='station';
    if(!isWalk)return levels.includes(a.floor)||(route.id==='early-west'&&a.id==='rooftop');
    if(route.nodes.includes(a.id))return true;
    if(!levels.includes(a.floor)||a.id==='tft'||a.id.startsWith('conference')||a.id==='garden')return false;
    if(a.floor==='1'&&levels.includes('4')&&/^[ws][12]$/.test(a.id))return false;
    return true;
  }).map(area=>({area}));
}
function refresh(){
  ui.selected=null;route=null;tip.hidden=true;
  const halls=ui.view==='venues';
  for(const [name,section] of [['venues','hall'],['routes','route'],['passages','passage']]){
    $(section+'-index').hidden=ui.view!==name;
    pressed($('view-'+name),ui.view===name);
  }
  $('legend').hidden=$('floor-tabs').hidden=!halls||inModel();
  document.querySelector('[data-mode="3d"]').title=halls?'建筑模型':'返回会场建筑模型';
  $('route-label').hidden=halls;
  $('show-food').hidden=!halls;pressed($('show-food'),ui.food);
  for(const f of FLOORS.filter(f=>f.dining))document.querySelector('[data-floor="'+f.id+'"]').hidden=!ui.food;
  document.querySelectorAll('[data-mode]').forEach(b=>pressed(b,b.dataset.mode===ui.mode));
  document.querySelectorAll('[data-floor]').forEach(b=>pressed(b,b.dataset.floor===ui.floor));
  document.querySelectorAll('[data-category]').forEach(b=>pressed(b,b.dataset.category===ui.category));
  if(halls)listAreas();else listRoute();
  $('empty-map').hidden=inModel()||!!visible.length;
  if(!inModel())$('map-hint').textContent=(modelFailed?'3D 暂不可用 · ':'')+'拖动平移 · 点击角度微调'+(halls?(ui.food?' · 点店名查看营业时间':' · 点击区域查看内部'):' · 路线示意，以现场为准');
  updateModel();
  paintMap();
}
function clear(){
  ui.floor='all';ui.category=null;search.value=ui.q='';refresh();map.reset();
}
search.oninput=()=>{ui.q=search.value.trim();refresh()};
search.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&visible.length){e.preventDefault();search.blur();if(hits.length)openHit(hits[0]);else enterArea(visible[0].area.id)}};
$('area-list').onpointerover=e=>{const id=e.target.closest('[data-area]')?.dataset.area;if(id&&e.pointerType!=='touch')paintMap(id)};
$('area-list').onpointerleave=()=>paintMap();
$('route-choice').onchange=e=>{
  if(ui.route.group==='exit')ui.route=ROUTES.find(r=>r.id===e.target.value);
  else ui.station=e.target.value;
  refresh();map.reset(true);
};
$('east-detour').onchange=e=>{ui.detour=e.target.checked;refresh();map.reset(true)};
$('show-food').onclick=()=>{
  ui.food=!ui.food;$('hall-index').scrollTop=0;
  if(ui.category==='food'||(ui.food&&ui.category))ui.category=null;
  if(ui.food)search.value=ui.q='';
  if(!ui.food&&FLOORS.find(f=>f.id===ui.floor)?.dining)ui.floor='all';
  refresh();
};
for(const end of ['from','to'])$('walk-'+end).onchange=e=>{
  const opposite=end==='from'?'to':'from';
  if(ui[opposite]===e.target.value)ui[opposite]=ui[end];
  ui[end]=e.target.value;refresh();
};
$('swap').onclick=()=>{[ui.from,ui.to]=[ui.to,ui.from];refresh()};
for(const view of ['venues','routes','passages'])$('view-'+view).onclick=()=>{if(view!=='venues')ui.mode='2d';ui.view=view;refresh();map.reset(true)};
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  const d=button.dataset;
  if('foodNav' in d||'boothNav' in d){
    const goal='foodNav' in d?Number(d.foodNav)-shopPins.filter(p=>!p.type).length:byKey.get(d.boothNav);
    if(goal===undefined||modelFailed)return;
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    play3D('navigate',goal);return;
  }
  if('foodGuide' in d)openPlaces('stalls','food');
  if(d.foodBooth)openHit(byLabel.get(d.foodBooth));
  if(d.hottest)openArea(byId[d.hottest],null,'',false,'heat');
  if(d.area||d.enter)enterArea(d.area||d.enter);
  if('clear' in d)clear();
  if(d.floor){ui.floor=d.floor;$('hall-index').scrollTop=0;refresh()}
  if(d.category){
    $('hall-index').scrollTop=0;ui.category=ui.category===d.category?null:d.category;
    if(d.category==='food'){ui.food=true;search.value=ui.q=''}
    else if(FLOORS.find(f=>f.id===ui.floor)?.dining)ui.floor='all';
    refresh();
  }
  if(d.backPlan&&ready){
    setRoutePrefs(d.backPlan);
    window.dispatchEvent(new CustomEvent('route-change'));
    openCatalog('plan');return;
  }
  if(d.gate){ui.gate=d.gate;rememberAdmission();refresh();map.reset(true)}
  if(d.visit!==undefined){if($('places').open)$('places').close();play3D('visit',+d.visit);return}
  if((d.travel!==undefined||d.mode==='3d')&&ui.view==='routes'&&route?.station){play3D('trip',route);return}
  if(d.mode){
    ui.mode=d.mode;
    if(ui.mode==='3d'){
      ui.view='venues';ui.category=null;ui.floor='all';ui.q=search.value='';
    }
    refresh();
  }
  if(d.group){ui.route=ROUTES.find(r=>r.group===d.group);rememberAdmission();refresh();map.reset(true)}
});
refresh();

window.addEventListener('heat-change',()=>{if(ui.view==='venues')listAreas()});
function rememberAdmission(){
  const id=ui.route.group+'-'+ui.gate;
  if(openings.has(id))setRoutePrefs(id);
}
window.addEventListener('route-change',()=>{
  const next=ROUTES.find(r=>r.id===routePrefs.start);
  if(!next)return;
  ui.gate=next.gate;ui.route=next;
  if(ui.view==='routes'){refresh();map.reset(true)}
});
window.addEventListener('show-trail',e=>openTrail(byId[e.detail]));
function openHit(r,view='',scope=null){if(r)openArea(r.area,r.marker,r.side,false,view,scope)}
window.addEventListener('map-filter',e=>openArea(byId[e.detail.id],null,'',false,'filter',e.detail.scope));
function jumpPath(from,to){
  ui.mode='2d';ui.view='passages';ui.from=from;ui.to=to;refresh();map.reset(true);
}
$('open-bag').disabled=$('open-explore').disabled=true;
loadCatalog().then(()=>{
  loadPersonal(byKey);
  initDiscover(openHit,jumpPath);initPhotos(openHit,enterArea);
  $('open-bag').disabled=$('open-explore').disabled=false;
  $('catalog-state').hidden=true;
  const stamps=Object.values(lastMedia?.sources||{}).map(v=>new Date(v.checked).getTime());
  $('last-check').textContent=stamps.length===5?'品书与作品图 · 各馆最近均已核对至 '+new Date(Math.min(...stamps)).toLocaleString('zh-CN',{timeZone:'Asia/Tokyo',hour12:false})+'（东京时间）。图片能否显示取决于原站。':'目前使用 12 月 14 日的本地图片索引。';
  document.querySelectorAll('.home-tools button').forEach(b=>b.disabled=false);
  $('facet-total').textContent='IP · 题材 · 商品';
  if(ui.view==='venues')refresh();
  if($('interior').open&&ui.selected&&!isCity(byId[ui.selected]))openArea(byId[ui.selected]);
  else if(!buildingLinks.has(initialHash)||initialHash!==location.hash.slice(1))entryPoint();
}).catch(err=>{
  $('catalog-state').innerHTML='摊位资料暂时无法载入。<button id="retry-load">重新载入</button>';
  $('retry-load').onclick=()=>location.reload();
  console.error(err);
});

function entryPoint(){
  const hash=location.hash.slice(1);
  if(buildingLinks.has(hash)&&!modelFailed){
    requestedModel=buildingLinks.get(hash);
    ui.mode='3d';ui.view='venues';ui.q=search.value='';ui.category=null;ui.floor='all';
    refresh();model?.choose(requestedModel);return;
  }
  const start=hash.match(/^from-(rinkai|ariake|bigsight)-(east|west)$/);
  if(start){
    ui.station='walk-'+start[1];ui.gate=start[2];ui.detour=false;
    ui.route=ROUTES.find(r=>r.id===ui.station);
    play3D('trip',routeVariant(ui.route,ui.gate,ui.station));return;
  }
  if(hash.startsWith('food=')){openShop(shopPins.findIndex(p=>p.number===hash.slice(5)));return}
  if(hash==='stalls'){openPlaces('stalls','food');return}
  if(hash==='guide3d'){play3D('guide',5);return}
  const spot=new Map([['expo3d',3],['cafe3d',6],['wall3d',1],['galleria3d',8],['bridge3d',18],['east2sign3d',19]]);
  if(spot.has(hash)){ui.food=false;play3D('stop',spot.get(hash));return}
  if(!ready)return;
  if(hash==='plan')openCatalog('plan');
  else if(hash==='favorites')openCatalog('plan',{bag:'saved'});
  else if(hash==='shopping')openCatalog('plan',{bag:'shop'});
  else if(hash==='budget')openCatalog('plan',{bag:'budget'});
  else if(hash==='random')openCatalog('random');
  else if(hash==='weights'){openCatalog('hall');tune('')}
  else if(hash==='rank')openCatalog('hall');
  else if(hash==='map2d'||hash==='dining'){
    ui.mode='2d';ui.view='venues';ui.food=hash==='dining';clear();
  }
  else if(['east','west'].includes(hash)){
    ui.view='routes';ui.mode='2d';ui.gate=hash;ui.route=ROUTES.find(r=>r.group==='walk');refresh();map.reset(true);
  }
  else if(hash==='photos')openPhotos();
  else if(hash==='day2')openDayTwo();
  else if(['food','station','photo'].includes(hash))openPlaces('',hash);
  else if(hash==='heat'||hash.startsWith('heat=')){
    const h=byId[hash.slice(5)];
    openArea(h?.category==='circle'?h:byId.e7,null,'',false,'heat');
  }
  else if(hash.startsWith('pictures=')){
    const h=byId[hash.slice(9)];
    openArea(h?.category==='circle'?h:byId.e7,null,'',false,'pictures');
  }
  else if(/^melonC10[67]$/.test(hash))openCatalog('social',{platform:'event',event:hash.slice(5),top100:true,socialHall:'',inside:''});
  else if(hash==='melon2025')openCatalog('social',{platform:'annual',annual:'2025',socialHall:'',inside:''});
  else if(hash==='followers'||hash==='fans'||hash==='pixiv')openCatalog('social',{platform:hash==='pixiv'?'pixiv':'x',socialHall:'',xScope:'all',inside:''});
  else if(hash.startsWith('line=')){
    const r=byLabel.get(new URLSearchParams(hash).get('line'));
    if(r){if($('catalog').open)$('catalog').close();openHit(r)}
  }
  else if(hash==='search'||hash.startsWith('search='))openSearch(new URLSearchParams(hash).get('search')||'');
  else if(hash==='filters')openCatalog('tags');
  else if(hash.startsWith('booth=')){
    const r=byLabel.get(new URLSearchParams(hash).get('booth'));
    if(r){if($('catalog').open)$('catalog').close();openHit(r,'')}
  }
}
window.addEventListener('hashchange',entryPoint);

window.addEventListener('station-route',e=>{
  ui.view='routes';ui.mode='2d';ui.route=ROUTES.find(r=>r.id===e.detail)||ROUTES[0];
  if(openings.has(ui.route.id))ui.gate=ui.route.gate;
  if(ui.route.group==='walk'){
    ui.station=ui.route.id;
    ui.gate=ui.station==='walk-bigsight'?'west':'east';
  }
  refresh();map.reset(true);
});
