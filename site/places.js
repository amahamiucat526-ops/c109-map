import {eventFood} from './event-food.js';
import {$,html,icon,pressed} from './ui.js';
import {AREAS} from './venue-data.js';
import {drawGeo} from './geo.js';
import {dining} from './dining.js';
import {stationPixels,shopPixels,googlePlace,model,metersPerUnit} from './location.js';
const venue='https://www.bigsight.jp',facilities=venue+'/organizer/facilities/';
const shop=venue+'/visitor/shop/pdf/', near=venue+'/download/pdf/moyorimap.pdf';
const areaById=Object.fromEntries(AREAS.map(a=>[a.id,a]));
const shops=dining.map(({area,name,time,level},index)=>{
 const [x,y]=shopPixels[index],number=String(index+1).padStart(2,'0');
 return {id:'shop-'+index,type:'shop',x,y,index,number,area,closed:!time.length,label:name+' · '+level+'F'};
});
const popups=eventFood.map(d=>({
 id:'shop-'+d.index,type:'shop',x:d.pixels[0],y:d.pixels[1],number:d.number,area:d.area,index:d.index,
 label:d.short+' · '+d.level+'F',event:d,closed:false
}));
const allShops=[...shops,...popups];
const districts=Object.entries({
 'meals-east':'东馆餐饮','meals-main':'会议栋','meals-lane':'餐厅街','meals-south':'南馆餐饮','meals-west':'西馆餐饮'
}).map(([id,label])=>{
 const members=shops.filter(p=>p.area===id);
 const mean=k=>members.reduce((n,p)=>n+p[k],0)/members.length;
 return {id,label,type:'food',x:mean('x'),y:mean('y')};
});
const stations=[
 ['sta-rinkai','R03 国际展示场','walk-rinkai'],['sta-sight','U11 东京 Big Sight','walk-bigsight'],['sta-ariake','U12 有明','walk-ariake']
].map(([id,label,route])=>{
 const [x,y]=stationPixels[id];
 return {id,x,y,label,route,type:'station'};
});
// Local GSI pixels. Cross-checks for the square, TFT, hotel and pier:
// https://mapcarta.com/W1117829654  https://www.navitime.co.jp/poi?spot=02301-14402354
// https://www.navitime.co.jp/poi?spot=01140-RK1177  https://mapcarta.com/ja/N730688999
const nearby=[
  ['square',159,261,'入口广场','从车站步行到会场的地标。提前入场、上午票和下午票的入场位置不同，请先查看对应票种。'],
  ['promenade',77,132,'步行公园','シンボルプロムナード公園 · 石と光の広場。连接国际展示场站与入口广场。'],
  ['tft',26,244,'TFT 大楼','东京时尚城，位于东京 Big Sight 站西北侧。可从这里辨认通往会场的步行平台。'],
  ['washington',137,134,'有明华盛顿酒店','东京湾有明华盛顿酒店，位于国际展示场站与会场之间。'],
  ['wharf',117,321,'有明客船码头','海滨平台附近的地标。航班需另查当日时刻表。'],
  ['east7',436,85,'东 7 馆','社团区。入场请跟随当天引导。'],
  ['east8',445,153,'东 8 馆','Cosplay 相关区域。入场请跟随当天引导。']
].map(([id,x,y,label,note])=>({id,x,y,label,note,type:'place'}));
const all=[...districts,...stations,...nearby];
const match=id=>all.find(p=>p.id===id);
const photos=[
 ['入口与连廊',[['entrance','入口大厅'],['east-bridge','东馆连廊'],['south-bridge','南馆连廊']]],
 ['东馆',[[1,'东馆位置示意'],[3,'东 1–3 馆'],[4,'东 3 馆内部'],[5,'东馆中央通道']],'east'],
 ['西馆',[[1,'西馆位置示意'],[3,'西 2 馆'],[4,'西 3–4 馆'],[5,'西 4 馆'],[6,'西馆中庭'],[7,'屋顶展示场']],'west'],
 ['南馆',[[1,'南馆位置示意'],[3,'南馆门厅'],[4,'大厅接待台'],[5,'南馆连廊'],[6,'南 1–2 馆'],[8,'南 3–4 馆']],'south']
];
const anchor=(url,text)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(text)+icon('link')+'</a>';
const tabs=[['food','餐饮','food'],['station','车站与周边','route'],['photo','实景','camera']];
let tab='food',id='',openOnly=false,via='all',activeShop=null;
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
 const [x,z]=model(stationPixels['sta-rinkai']);
 const distance=id=>{const [u,v]=model(stationPixels[id]);return Math.round(Math.hypot(u-x,v-z)*metersPerUnit)};
 return '<div class="place-intro"><h3>3 座车站</h3>'+anchor(venue+'/visitor/access/','会场交通图')+'</div>'+
 '<p>从 R03 站中心到 U12 直线约 '+distance('sta-ariake')+' 米，到 U11 约 '+distance('sta-sight')+' 米。步行时间按平日到主入口估算，活动当天请按票种选择入场路线。</p>'+
 stations.map(p=>{
   const a=areaById[p.id];
   return '<article class="station-card" data-card="'+p.id+'" aria-current="'+(p.id===id)+'"><button data-focus-place="'+p.id+'"><b>'+a.code+'</b><span><strong>'+a.name+'</strong><small>'+a.theme+'</small></span></button><div class="station-actions"><button data-walk="'+p.route+'">'+icon('nodes')+'看路线</button>'+anchor(googlePlace(p.id),'Google 地图')+'</div></article>';
 }).join('')+
 '<div class="place-intro"><h3>周边地标</h3>'+anchor(near,'周边详图')+'</div>'+
 nearby.map(p=>'<button class="landmark" data-card="'+p.id+'" aria-current="'+(p.id===id)+'" data-focus-place="'+p.id+'">'+icon('city')+'<span><strong>'+p.label+'</strong><small>'+p.note+'</small></span></button>').join('');
}
function eventCard(p){
 const d=p.event,zone=d.type==='catering',gift=d.type==='gift';
 const type=zone?'临时餐饮区':gift?'有条件赠品':'企业食品';
 return '<article class="restaurant event-card '+d.type+'" data-card="'+p.id+'" aria-current="'+(p===activeShop)+'">'+
   '<div><button data-focus-shop="'+p.index+'"><b>'+d.number+'</b><strong>'+html(d.name)+'</strong></button>'+
   '<small>'+type+' · '+(d.hall?d.hall+' 馆 · ':'')+d.level+'F</small>'+
   '<div class="event-menu">'+(zone?'示例餐品　':'')+html(d.kind)+'</div>'+
   '<div class="open-hours">'+(zone?'预计 ':'企业展区 ')+d.time.join(' – ')+'</div>'+
   '<div class="food-links"><button data-visit="'+p.index+'">'+icon('box')+' 3D 看位置</button>'+
   '<button data-food-nav="'+p.index+'">'+icon('navigate')+'导航</button>'+
   (d.hall?'<button data-food-booth="'+d.number+'">看摊位</button>':'')+
   anchor(d.url,zone?'场刊 p.32':gift?'领取条件':'企业手册')+'</div></div></article>';
}
function foodCards(list){
 const active=list.filter(p=>!p.closed&&!p.event).length,events=list.filter(p=>p.event);
 return '<div class="place-intro"><h3>12 月 31 日 · '+[active?active+' 家营业':'',events.length?events.length+' 处摊位餐饮':''].filter(Boolean).join(' / ')+'</h3>'+anchor(shop+'shops_openhours.pdf','官方营业表')+'</div>'+
 regionButtons([['','全部'],['stalls','摊位餐饮'],['catering','临时餐区'],['snacks','企业食品'],...districts.map(p=>[p.id,p.label.replace(/馆餐饮$/,'馆')])],id)+
 '<div class="open-only"><label><input type="checkbox" id="open-only" '+(openOnly?'checked':'')+'>只看当天营业</label>'+anchor(shop+'restaurant_g.pdf','馆内餐饮图')+'</div>'+
 (events.length?'<p>橙色 C1–C5 为临时餐饮区示意编号。紫色为企业食品，玫红色为赠品。企业展区时段不代表全程有货，实际位置和供应以当天为准。</p>':'<p>点店名定位，灰色为当天休业，预算为平日参考。</p>')+
 list.map(p=>{
  if(p.event)return eventCard(p);
  const d=dining[p.index],[start,end,last]=d.time;
  return '<article class="restaurant '+(!start?'shut':'')+'" data-card="'+p.id+'" aria-current="'+(p===activeShop)+'"><button data-picture="'+html(d.image)+'" data-title="'+html(d.name)+'" data-ref="'+html(d.url)+'"><img loading="lazy" referrerpolicy="no-referrer" src="'+html(d.image)+'" alt="'+html(d.kind)+'"></button>'+
  '<div><button data-focus-shop="'+p.index+'" aria-label="定位 '+html(p.label)+'"><b>'+p.number+'</b><strong>'+html(d.name)+'</strong></button><small>'+html(d.kind)+' · '+match(d.area).label.replace('餐饮','')+' '+d.level+' 层'+(d.seats?' · '+html(d.seats):'')+(d.price?' · ¥'+d.price:'')+'</small>'+
  '<div class="open-hours">'+(start?start+' – '+end+(last?' <em>最后点单 '+last+'</em>':''):'当天休业')+'</div><div class="food-links">'+anchor(d.map,'店铺平面图')+anchor(d.url,'店铺详情')+'</div></div></article>';
 }).join('');
}
function render(){
 $('place-main').classList.toggle('show-photos',tab==='photo');
 for(const b of $('place-tabs').children)pressed(b,b.dataset.nearTab===tab);
 const list=tab==='food'?[...popups,...shops].filter(p=>
   (!id||p.area===id||id==='stalls'&&p.event||id==='catering'&&p.event?.type==='catering'||id==='snacks'&&p.event?.hall)&&(!openOnly||!p.closed)):[];
 side.innerHTML=tab==='photo'?photoGrid():tab==='station'?stationCards():foodCards(list);
 side.scrollTop=0;
 if(tab!=='photo'){
   drawGeo($('place-geo'),all.concat(list),activeShop?.id||id,pick);
   const current=side.querySelector('[aria-current=true]');
   if(current&&(activeShop||current.offsetTop+current.offsetHeight>side.clientHeight))side.scrollTop=Math.max(0,current.offsetTop-12);
 }
}
function pick(key){
 const point=allShops.find(p=>p.id===key);
 if(point){openShop(point.index);return}
 activeShop=null;id=key;tab=!id||['stalls','catering','snacks'].includes(id)||match(id)?.type==='food'?'food':'station';render();
}
export function openPlaces(which='',view=''){
 activeShop=null;id=which;tab=view||(id&&match(id)?.type!=='food'?'station':'food');openOnly=false;via='all';
 if(!popup.open)popup.showModal();
 render();
}
export function openShop(index){
 if(!Number.isInteger(index)||!allShops[index])return;
 activeShop=allShops[index];
 if(!popup.open||tab!=='food'||activeShop.closed)openOnly=false;
 tab='food';id=activeShop.event?(activeShop.event.hall?'snacks':'catering'):activeShop.area;
 if(!popup.open)popup.showModal();
 render();
}
side.addEventListener('change',e=>{
 if(e.target.id!=='open-only')return;
 openOnly=e.target.checked;
 if(openOnly&&activeShop?.closed)activeShop=null;
 render();
});
side.addEventListener('error',e=>{if(e.target.tagName==='IMG'){e.target.closest('button').innerHTML='<small>请从原文查看图片</small>'}},true);
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(popup.open&&('visit' in d||d.foodBooth))popup.close();
 if('places' in d)openPlaces('',d.places);
 if(d.nearTab)openPlaces('',d.nearTab);
 if(d.focusPlace)pick(d.focusPlace);
 if('focusShop' in d)openShop(Number(d.focusShop));
 if('district' in d){if(tab==='photo'){via=d.district;render()}else pick(d.district)}
 if(d.walk){popup.close();window.dispatchEvent(new CustomEvent('station-route',{detail:d.walk}))}
});
