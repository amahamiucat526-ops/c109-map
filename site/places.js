import {$,html,icon,pressed} from './ui.js';
import {AREAS} from './venue-data.js';
import {drawGeo} from './geo.js';
import {dining} from './dining.js';
const venue='https://www.bigsight.jp',facilities=venue+'/organizer/facilities/';
const shop=venue+'/visitor/shop/pdf/', near=venue+'/download/pdf/moyorimap.pdf';
const coords={
 'meals-east':[368,188,'东馆餐饮'],'meals-main':[161,262,'会议栋'],'meals-lane':[133,294,'餐厅街'],
 'meals-south':[264,464,'南馆餐饮'],'meals-west':[203,347,'西馆餐饮'],
 'sta-rinkai':[66,26,'R03 国际展示场','walk-rinkai'],'sta-sight':[45,270,'U11 东京 Big Sight','walk-bigsight'],'sta-ariake':[149,18,'U12 有明','walk-ariake']
};
const areaById=Object.fromEntries(AREAS.map(a=>[a.id,a]));
const places=Object.entries(coords).map(([id,[x,y,label,route]])=>({id,x,y,label,route,type:areaById[id].category}));
const nearby=[
  ['square',142,229,'入口广场','从车站步行到会场的地标。提前入场、上午票和下午票的排队位置不同，请先查看对应票种。'],
  ['promenade',65,142,'步行公园','シンボルプロムナード公園 · 连接国际展示场站与入口广场的步行轴线。'],
  ['tft',-15,203,'TFT 大楼','东京时尚城，位于东京 Big Sight 站北侧。可从这里辨认通往会场的步行平台。'],
  ['washington',150,127,'有明华盛顿酒店','东京湾有明华盛顿酒店，位于国际展示场站与会场之间。'],
  ['wharf',107,303,'有明客船码头','海滨平台附近的地标。航班需另查当日时刻表。'],
  ['east7',438,316,'东 7・8 馆','东 7 馆为社团区，东 8 馆为 Cosplay 相关区域。入场请跟随当天引导。']
].map(([id,x,y,label,note])=>({id,x,y,label,note,type:'place'}));
const all=places.concat(nearby);
const match=id=>all.find(p=>p.id===id);
const photos=[
 ['入口与连廊',[['entrance','入口大厅'],['east-bridge','东馆连廊'],['south-bridge','南馆连廊']]],
 ['东馆',[[1,'东馆位置示意'],[3,'东 1–3 馆'],[4,'东 3 馆内部'],[5,'东馆中央通道']],'east'],
 ['西馆',[[1,'西馆位置示意'],[3,'西 2 馆'],[4,'西 3–4 馆'],[5,'西 4 馆'],[6,'西馆中庭'],[7,'屋顶展示场']],'west'],
 ['南馆',[[1,'南馆位置示意'],[3,'南馆门厅'],[4,'大厅接待台'],[5,'南馆连廊'],[6,'南 1–2 馆'],[8,'南 3–4 馆']],'south']
];
const anchor=(url,text)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(text)+icon('link')+'</a>';
const tabs=[['food','餐饮','food'],['station','车站与周边','route'],['photo','实景','camera']];
let tab='food',id='',openOnly=false,via='all';
const popup=$('places'), side=$('place-side');
$('place-tabs').innerHTML=tabs.map(([k,t,ic])=>'<button data-near-tab="'+k+'">'+icon(ic)+t+'</button>').join('');
const regionButtons=(options,selected)=>'<div class="food-choices">'+options.map(([k,t])=>'<button data-district="'+k+'" aria-pressed="'+(k===selected)+'">'+t+'</button>').join('')+'</div>';
function photoGrid(){
 return '<div class="scenes">'+regionButtons([['all','全部'],...photos.map(([n,,k])=>[k||'main',n])],via)+
 '<p>东京 Big Sight 场馆实景与位置示意 · 点图放大。活动期间的隔断和人流会随现场调整。</p><div class="scene-grid">'+
 photos.filter(([,,k])=>via==='all'||via===(k||'main')).flatMap(([n,entries,k])=>entries.map(([idx,title])=>{
   const img=k?facilities+'img/img-'+k+'-'+String(idx).padStart(2,'0')+'.jpg':'./interiors/'+idx+'.jpg';
   const src=facilities+(k?k+'.html':'');
   return '<button data-picture="'+img+'" data-ref="'+src+'" data-title="'+title+'"><img loading="lazy" referrerpolicy="no-referrer" src="'+img+'" alt="'+title+'"><span>'+title+icon('expand')+'</span></button>';
 })).join('')+'</div></div>';
}
function stationCards(){
 const list=places.filter(p=>p.type==='station');
 return '<div class="place-intro"><h3>3 座车站</h3>'+anchor(venue+'/visitor/access/','会场交通图')+'</div>'+
 '<p>步行时间按平日到会场估算，不含活动排队。地图标注为大致位置。</p>'+
 list.map(p=>{
   const a=areaById[p.id];
   return '<article class="station-card" data-card="'+p.id+'" aria-current="'+(p.id===id)+'"><button data-focus-place="'+p.id+'"><b>'+a.code+'</b><span><strong>'+a.name+'</strong><small>'+a.theme+'</small></span></button><button data-walk="'+p.route+'">'+icon('nodes')+'看路线</button></article>';
 }).join('')+
 '<div class="place-intro"><h3>周边地标</h3>'+anchor(near,'周边详图')+'</div>'+
 nearby.map(p=>'<button class="landmark" data-card="'+p.id+'" aria-current="'+(p.id===id)+'" data-focus-place="'+p.id+'">'+icon('city')+'<span><strong>'+p.label+'</strong><small>'+p.note+'</small></span></button>').join('');
}
function foodCards(){
 const list=dining.filter(d=>!id||d.area===id),active=list.filter(d=>d.time.length).length;
 return '<div class="place-intro"><h3>12 月 31 日 · '+active+' 家营业</h3>'+anchor(shop+'shops_openhours.pdf','官方营业表')+'</div>'+
 regionButtons([['','全部'],...places.filter(p=>p.type==='food').map(p=>[p.id,p.label.replace(/馆餐饮$/,'馆')])],id)+
 '<div class="open-only"><label><input type="checkbox" id="open-only" '+(openOnly?'checked':'')+'>只看当天营业</label>'+anchor(shop+'restaurant_g.pdf','馆内餐饮图')+'</div>'+
 '<p>标注为餐饮区。点「店铺位置」查看具体位置，预算为平日参考。活动当日以场内通行和营业安排为准。</p>'+
 list.filter(d=>!openOnly||d.time.length).map(d=>{
  const [start,end,last]=d.time;
  return '<article class="restaurant '+(!start?'shut':'')+'"><button data-picture="'+html(d.image)+'" data-title="'+html(d.name)+'" data-ref="'+html(d.url)+'"><img loading="lazy" referrerpolicy="no-referrer" src="'+html(d.image)+'" alt="'+html(d.kind)+'"></button>'+
  '<div><strong>'+html(d.name)+'</strong><small>'+html(d.kind)+' · '+match(d.area).label.replace('餐饮','')+' '+d.level+' 层'+(d.seats?' · '+html(d.seats):'')+(d.price?' · ¥'+d.price:'')+'</small>'+
  '<div class="open-hours">'+(start?start+' – '+end+(last?' <em>最后点单 '+last+'</em>':''):'当天休业')+'</div><div class="food-links">'+anchor(d.map,'店铺位置')+anchor(d.url,'店铺详情')+'</div></div></article>';
 }).join('');
}
function render(){
 $('place-main').classList.toggle('show-photos',tab==='photo');
 for(const b of $('place-tabs').children)pressed(b,b.dataset.nearTab===tab);
 side.innerHTML=tab==='photo'?photoGrid():tab==='station'?stationCards():foodCards();
 side.scrollTop=0;
 if(tab!=='photo'){
   drawGeo($('place-geo'),all,id,pick);
   const current=side.querySelector('[aria-current=true]');
   if(current&&current.offsetTop+current.offsetHeight>side.clientHeight)side.scrollTop=Math.max(0,current.offsetTop-12);
 }
}
function pick(key){
 id=key;tab=match(id)?.type==='food'?'food':'station';render();
}
export function openPlaces(which='',view=''){
 id=which;tab=view||(match(id)?.type==='station'?'station':'food');openOnly=false;via='all';
 if(!popup.open)popup.showModal();
 render();
}
side.addEventListener('change',e=>{if(e.target.id==='open-only'){openOnly=e.target.checked;render()}});
side.addEventListener('error',e=>{if(e.target.tagName==='IMG'){e.target.closest('button').innerHTML='<small>请从原文查看图片</small>'}},true);
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if('places' in d)openPlaces('',d.places);
 if(d.nearTab)openPlaces('',d.nearTab);
 if(d.focusPlace)pick(d.focusPlace);
 if('district' in d){if(tab==='photo')via=d.district;else id=d.district;render()}
 if(d.walk){popup.close();window.dispatchEvent(new CustomEvent('station-route',{detail:d.walk}))}
});
