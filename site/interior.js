import {dial} from './rotation.js';
import {searchBooths} from './search.js';
import {imageScale} from './artwork.js';
import {heatBounds,heatLabel} from './heat.js';
import {byKey,byHall,cosZones} from './guide.js';
import {setupLayer,setFocus} from './plan-layers.js';
import {renderRecord,clearRecord} from './profiles.js';
import { $,icon,html,refs,pressed } from './ui.js';
import { LAYOUTS,matchStall,parseQuery,rectangleFor,sidesFor,status,objectId } from './atlas.js';

const dialog=$('interior'),stage=$('plan-stage'),content=$('plan-content'),image=$('plan-image'),regions=$('regions'),pin=$('plan-pin'),input=$('booth-search');
const pointers=new Map();
let area,layout,photo,ready,z,dx,dy,baseW,baseH,pointer,distance,chosen,side,activeNode,results=[];
let filterBooks=null,roomBooks={};
const circle=()=>area.category==='circle';
const enterprise=()=>area.category==='corporate';
const booth=()=>circle()||enterprise();
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const dims=()=>[stage.clientWidth,stage.clientHeight];
const canMeasure=()=>stage.clientWidth>56&&stage.clientHeight>56&&image.naturalWidth>0&&image.naturalHeight>0;
// Pixel dimensions refer to the plan before rotation. Keep its centre in
// screen space so that zooming at the pointer works at any heading.
let heading=0,cs=1,sn=0;
const controls=dial('plan-angle',turn);
function setHeading(value){
  heading=((value%360)+360)%360;
  const rad=heading*Math.PI/180;
  cs=Math.cos(rad);sn=Math.sin(rad);
  content.style.transformOrigin='50% 50%';
  content.style.transform='rotate('+heading+'deg)';
  content.style.setProperty('--plan-counterturn',-heading+'deg');
  // The selected badge rotates back around the exact point of its pointer.
  pin.style.transformOrigin='0 0';
  pin.style.transform='rotate(var(--plan-counterturn)) translate(-50%,calc(-100% - var(--shift,16px)))';
  controls.set(heading);
}
function project({x,y}){
  const u=(x-.5)*baseW*z,v=(y-.5)*baseH*z;
  return {x:dx+baseW*z/2+cs*u-sn*v,y:dy+baseH*z/2+sn*u+cs*v};
}
function fromScreen(x,y){
  const u=x-dx-baseW*z/2,v=y-dy-baseH*z/2;
  return [.5+(cs*u+sn*v)/(baseW*z),.5+(cs*v-sn*u)/(baseH*z)];
}
function centre(x,y){
  const [w,h]=dims(),pt=project({x,y});
  dx+=w/2-pt.x;dy+=h/2-pt.y;
}
function footprint(w,h){
  return [Math.abs(cs)*w+Math.abs(sn)*h,Math.abs(cs)*h+Math.abs(sn)*w];
}
function pinShift(box){
  const height=box?footprint((box[2]-box[0])*baseW*z,(box[3]-box[1])*baseH*z)[1]:14;
  pin.style.setProperty('--shift',(height/2+9)+'px');
}
function redraw(){
  if(!ready||!canMeasure()||!(baseW>0&&baseH>0))return;
  const [w,h]=dims(),ww=baseW*z,hh=baseH*z;
  if(chosen)pinShift(rectangleFor(chosen,side));
  const [rw,rh]=footprint(ww,hh);
  const clampAxis=(left,length,rotated,space)=>{
    const pad=Math.min(48,space/2,rotated/2);
    return clamp(left+length/2,pad-rotated/2,space-pad+rotated/2)-length/2;
  };
  dx=clampAxis(dx,ww,rw,w);
  dy=clampAxis(dy,hh,rh,h);
  regions.classList.toggle('detail',z>1.6);
  content.style.width=ww+'px';content.style.height=hh+'px';
  content.style.left=dx+'px';content.style.top=dy+'px';
  heatBounds(project);imageScale(z);
}
function fit(){
  if(!ready||!canMeasure())return;
  const [w,h]=dims(),[rw,rh]=footprint(image.naturalWidth,image.naturalHeight);
  const scale=Math.min((w-20)/rw,(h-20)/rh);
  baseW=image.naturalWidth*scale;baseH=image.naturalHeight*scale;
  dx=(w-baseW)/2;dy=(h-baseH)/2;z=1;
  redraw();
}
function resetPlan(){setHeading(0);fit()}
function turn(degrees){
  if(!ready||!canMeasure()||!baseW){setHeading(degrees);return}
  const [w,h]=dims();
  const anchor=fromScreen(w/2,h/2),ratio=z;
  setHeading(degrees);fit();
  z=ratio;centre(...anchor);redraw();
}
function zoom(f,x=stage.clientWidth/2,y=stage.clientHeight/2){
  if(!ready||!canMeasure()||!baseW)return;
  const next=clamp(z*f,0.8,24);
  dx=x-(x-dx)*next/z;dy=y-(y-dy)*next/z;z=next;
  redraw();
}
function pictureZoom(){
  if(!ready||!canMeasure()||!dialog.classList.contains('pictures-view')||z>=3)return;
  const first=$('art-side').querySelector('[data-record]');
  const spot=byKey.get(first?.dataset.record);
  if(!spot)return;
  z=clamp(65/Math.max((spot.bbox[2]-spot.bbox[0])*baseW,(spot.bbox[3]-spot.bbox[1])*baseH),4,14);
  centre(spot.x,spot.y);redraw();
}
window.addEventListener('picture-zoom',pictureZoom);
function photoNote(record){
  const {photoBook:book,dayTwoPhoto:other}=record;
  if(!book&&!other)return;
  const notice=book?'<div class="pb-note-top"><b>'+html(book.confirmed?'第三日 · 写真集预告':'第三日 · 写真集待确认')+'</b><button data-photos>全部写真'+icon('arrow')+'</button></div>'+
    '<p>'+html(book.note)+'</p>'+refs([{label:book.url.includes('/status/')?'查看原告知':'查看作者主页',url:book.url}]):'';
  const cross=other?'<button class="pb-cross" data-day-two="'+html(other)+'">'+icon('map')+'同一账号 · 第二日西 1 馆 '+html(other)+icon('arrow')+'</button>':'';
  $('stall-info').querySelector('.x-identity')?.insertAdjacentHTML('afterend','<section class="pb-note">'+notice+cross+'</section>');
}
function aim(m,part='',move=true){
  chosen=m;
  side=circle() && status(area.id,m)==='whole'?'ab':circle()&&sidesFor(area.id,m).includes(part)?part:'';
  const box=rectangleFor(m,side);
  const x=box?(box[0]+box[2])/2:m.x,y=box?(box[1]+box[3])/2:m.y;
  if(move && ready && canMeasure()&&baseW>0) {
    const [w,h]=dims();
    const size=box?Math.max((box[2]-box[0])*baseW,(box[3]-box[1])*baseH):0;
    const unit=enterprise()?Math.max(44,Math.min(w,h)*.16):Math.min(w,h)*.095;
    z=size?clamp(unit/size,1.2,11):1.75;
    centre(x,y);
    redraw();
  }
  regions.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));
  activeNode=regions.querySelector('[data-i="'+layout.markers.indexOf(m)+'"][data-side="'+side+'"]')||regions.querySelector('[data-i="'+layout.markers.indexOf(m)+'"]');
  if(!side&&circle())regions.querySelectorAll('[data-i="'+layout.markers.indexOf(m)+'"]').forEach(n=>n.classList.add('selected'));
  else activeNode?.classList.add('selected');
  pin.hidden=false;
  pin.style.left=x*100+'%';pin.style.top=y*100+'%';
  pin.textContent=m.label+side;
  const matchKey=objectId(area.id,m,side);
  const chosenScore=byKey.get(matchKey);
  if(chosenScore?.score!=null)pin.insertAdjacentHTML('beforeend',heatLabel(chosenScore));
  pinShift(box);
  pin.classList.toggle('point',!box);
  const target=chosenScore;
  setFocus(target);
  if(target){renderRecord(target,input.value.trim()?roomBooks:filterBooks);photoNote(target);return}
  clearRecord();
  if(booth()&&circle()&&byHall[area.id]){
    const options=byHall[area.id].filter(r=>r.marker===m);
    $('selected-booth').innerHTML='<strong>'+html(m.label)+' · 选择社团</strong>'+options.map(r=>'<button class="choose-half" data-record="'+html(r.key)+'">'+html(r.label)+'　'+html(r.name)+icon('arrow')+'</button>').join('')+(m.aSide?'':'<small>两侧方向待核，图中标记整桌。</small>');
    $('selected-booth').hidden=false;$('room-info').scrollTop=0;return;
  }
  const current=booth()&&(!circle()||side)?objectId(area.id,m,side):'';
  const sides=circle()?sidesFor(area.id,m):[];
  $('selected-booth').innerHTML='<strong>'+html(m.label+side)+(m.name?' · '+html(m.name):'')+'</strong>'+
    (circle()?'<div class="sides">'+sides.map(s=>'<button data-key="'+html(objectId(area.id,m,s))+'" data-side="'+s+'" aria-pressed="'+(s===side)+'">'+html(m.label+s)+'</button>').join('')+'</div>':'')+
    (current?'<button class="copy" title="复制摊位 ID" id="copy-id">'+icon('copy')+html(current)+'</button>':'')+
    (circle()?'<small>'+(sides[0]==='ab'?'整桌参展。':m.aSide?'a / b 按通道朝向推算，以桌贴为准。':'两侧方向待核，按整桌标出。')+(status(area.id,m)==='unknown'?' 分区为位置索引，参展状态待核。':'')+'</small>':'');
  document.querySelectorAll('.sides [data-side]').forEach(btn=>btn.onclick=()=>aim(m,btn.dataset.side));
  if(current)$('copy-id').onclick=async e=>{
    const btn=e.currentTarget;
    try{await navigator.clipboard.writeText(current);btn.textContent='已复制 '+current}
    catch{const selection=window.getSelection();selection.selectAllChildren(btn)}
  };
  if(m.detail)$('selected-booth').innerHTML+='<p>'+html(m.detail)+'</p>';
  $('selected-booth').hidden=false;
  $('room-info').scrollTop=0;
}
function showResults(){
  const parsed=parseQuery(input.value);
  if(input.value.trim()&&byHall[area.id]){
    roomBooks={};
    results=searchBooths(input.value,byHall[area.id],roomBooks);
    $('matches').innerHTML=results.slice(0,150).map((r,i)=>'<button data-m="'+i+'"><b>'+html(r.label)+'</b> '+html(r.name)+(roomBooks.intent?'<small class="room-work">'+html(roomBooks.evidence.get(r)[0].title)+'</small>':'')+icon('arrow')+'</button>').join('')||'<p>本馆没有匹配项。</p>';
    return;
  }
  results=layout.markers.filter(m=>matchStall(m,parsed));
  const first=results.slice(0,enterprise()?150:60);
  const blocks=circle()&&!parsed.q?[...new Set(first.length?results.map(m=>m.label.replace(/\d+$/,'')):[])]:null;
  $('matches').innerHTML=blocks?'<div class="blocks">'+blocks.map(b=>'<button data-block="'+html(b)+'">'+html(b)+'</button>').join('')+'</div>'
    : first.map((m,i)=>'<button data-m="'+i+'"><b>'+html(m.label)+'</b> '+html(m.name)+icon('arrow')+'</button>').join('')||'<p>本馆没有匹配项。请核对片假名、平假名及字母大小写。</p>';
}
function hitboxes(){
  // Transparent SVG regions share the plan's coordinate system at every zoom.
  regions.innerHTML=layout.markers.map((m,i)=>{
    if(!m.bbox)return '<circle data-i="'+i+'" cx="'+m.x*10000+'" cy="'+m.y*10000+'" r="82"/>';
    const parts=circle()&&m.aSide&&status(area.id,m)!=='whole'?sidesFor(area.id,m):[''];
    return parts.map(s=>{
      const [l,t,r,b]=rectangleFor(m,s);
      const key=objectId(area.id,m,s||(circle()&&status(area.id,m)==='whole'?'ab':''));
      return '<rect data-key="'+html(key)+'" data-i="'+i+'" data-side="'+s+'" x="'+l*10000+'" y="'+t*10000+'" width="'+(r-l)*10000+'" height="'+(b-t)*10000+'"><title>'+html(m.label+s)+' '+html(m.name)+'</title></rect>';
    }).join('');
  }).join('');
}
function view(usePhoto=false,preselect=null,part=''){
  clearRecord();photo=usePhoto;ready=false;chosen=activeNode=null;side='';
  pointers.clear();pointer=null;setHeading(0);controls.hide(photo&&!layout.features);
  $('selected-booth').hidden=true;
  $('plan-message').textContent='载入中…';
  content.style.visibility='hidden';
  pin.hidden=true;regions.style.display=photo?'none':'';
  $('locate').hidden=photo;
  document.querySelectorAll('[data-view]').forEach(btn=>pressed(btn,(btn.dataset.view==='photo')===photo));
  $('plan-hint').textContent=photo&&layout.features?'官方区域图':photo?'场馆官网实景 · 非活动当日':booth()?'点选摊位 · 拖动平移 · 双击放大':'点选设施 · 拖动平移 · 双击放大';
  const links=[...area.links];
  if(photo)links.unshift({url:layout.photoSource,label:layout.features?'区域图参考':'场馆实景来源'});
  else if(layout.source&&!links.some(l=>l.url===layout.source))links.unshift({url:layout.source,label:'查看原图'});
  if(layout.features)layout.sources.forEach((url,i)=>{if(!links.some(l=>l.url===url))links.push({url,label:'区域参考图 '+(i+1)})});
  $('room-sources').innerHTML=refs(links);
  image.onload=()=>{
    ready=true;baseW=baseH=0;prevW=stage.clientWidth;prevH=stage.clientHeight;fit();
    $('plan-message').textContent='';content.style.visibility='visible';
    if(preselect)aim(preselect,part);else pictureZoom();
  };
  image.onerror=()=>$('plan-message').textContent='图片暂时无法载入，请通过下方资料查看官方原图。';
  image.alt=area.name+(photo?'实景':'馆内平面示意图');
  image.src=photo?layout.photo:layout.image;
  $('room-info').scrollTop=0;
}
export const openTrail=a=>openArea(a,null,'',true);
export function openArea(a,m=null,s='',route=false,layer='',scope=null){
  if(dialog.open&&a===area&&m&&ready&&!photo&&layer!=='filter'){
    aim(m,s,true);return
  }
  area=a;layout=LAYOUTS[a.id];input.value='';filterBooks=scope?.books||null;roomBooks={};
  const zone=cosZones[a.id];
  if(zone)layout={...layout,...zone,markers:zone.features,image:zone.diagram,photo:layout.image,photoSource:zone.sources[0],note:zone.summary};
  $('room-tabs').querySelector('[data-view="plan"]').textContent=zone?'结构图':'平面图';
  $('room-tabs').querySelector('[data-view="photo"]').textContent=zone?'原图':'实景';
  dialog.style.setProperty('--accent',area.color);
  $('room-code').textContent=area.code;
  $('room-name').textContent=area.name;
  $('room-topic').textContent=area.theme;
  $('room-tabs').hidden=!layout.photo;
  $('room-summary').innerHTML=(area.hours?'<b>'+html(area.hours)+'</b>':'')+
    '<p>'+html(area.description)+'</p><small>'+html(layout.note)+(circle()?' 浅绿虚线为桌间通道示意，通行方向请看现场标识。':'')+'</small>';
  $('locate-title').textContent=booth()?(circle()?layout.markers.reduce((n,m)=>n+sidesFor(area.id,m).length,0)+' 个社团 · '+layout.markers.length+' 张桌':layout.markers.length+' 个企业展位'):'图中设施';
  $('locate-form').hidden=!booth();
  $('locate').classList.toggle('facility-info',!booth());
  input.placeholder=circle()?'摊号、作者、IP 或作品描述':'搜展位号、企业、IP 或 Coser';
  hitboxes();showResults();
  if(!dialog.open)dialog.showModal();
  view(false,m,s);setupLayer(a,route,layer,scope);
}
$('matches').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.block){input.value=b.dataset.block;showResults();input.focus();return}
  const r=results[+b.dataset.m];if(r)aim(r.marker||r,r.side||parseQuery(input.value).side);
};
$('locate-form').onsubmit=e=>{e.preventDefault();if(results.length){input.blur();aim(results[0].marker||results[0],results[0].side||parseQuery(input.value).side)}};
input.oninput=showResults;
$('interior-zoom-in').onclick=()=>zoom(1.5);
$('interior-zoom-out').onclick=()=>zoom(1/1.5);
$('interior-reset').onclick=resetPlan;
document.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>view(btn.dataset.view==='photo'));
function pos(e){const rect=stage.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
function pinch(){
  const [[x,y],[xx,yy]]=[...pointers.values()];
  return [Math.hypot(x-xx,y-yy),(x+xx)/2,(y+yy)/2];
}
stage.onpointerdown=e=>{
  if(!ready||e.button!==0||e.target.closest('button'))return;
  const coords=pos(e);
  pointers.set(e.pointerId,coords);stage.setPointerCapture(e.pointerId);
  pointer=pointers.size===1?{coords,moved:false,hit:e.target.closest('[data-i]')}:null;
  if(pointers.size===2)distance=pinch()[0];
};
stage.onpointermove=e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  const [x,y]=pos(e);pointers.set(e.pointerId,[x,y]);
  if(pointers.size===2){const [d,mx,my]=pinch();if(distance)zoom(d/distance,mx,my);distance=d}
  else if(pointer){
    pointer.moved ||= Math.hypot(x-pointer.coords[0],y-pointer.coords[1])>4;
    if(pointer.moved){dx+=x-last[0];dy+=y-last[1];redraw()}
  }
};
stage.onpointerup=e=>{
  if(pointer&&!pointer.moved&&!photo&&pointer.hit){
    const {i,side}=pointer.hit.dataset;
    aim(layout.markers[+i],side,z<1.6);
  }
  pointer=null;pointers.delete(e.pointerId);
};
stage.onpointercancel=e=>{pointer=null;pointers.delete(e.pointerId)};
stage.ondblclick=e=>{if(!e.target.closest('button'))zoom(1.6,...pos(e))};
dialog.addEventListener('click',e=>{
  if(e.target.closest('[data-back-hall]')){
    clearRecord();$('selected-booth').hidden=true;$('room-info').scrollTop=0;
    setFocus(null);pin.hidden=true;chosen=null;regions.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));fit();
  }
});
stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),...pos(e))},{passive:false});
stage.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(1.35);
  else if(e.key==='-')zoom(.75);
  else if(e.key==='0')resetPlan();
  else if(e.key.startsWith('Arrow')){
    dx+=({ArrowLeft:50,ArrowRight:-50})[e.key]||0;
    dy+=({ArrowUp:50,ArrowDown:-50})[e.key]||0;
    redraw();e.preventDefault();
  }
};
let prevW=0,prevH=0;
new ResizeObserver(()=>{if(ready&&dialog.open&&canMeasure()){
   if(!(baseW>0)){fit();return}
   if(prevW===stage.clientWidth&&prevH===stage.clientHeight)return;
   const ratio=z,anchor=fromScreen((prevW||stage.clientWidth)/2,(prevH||stage.clientHeight)/2);
   prevW=stage.clientWidth;prevH=stage.clientHeight;
   fit();if(ratio>1){z=ratio;centre(...anchor);redraw()}
  }}).observe(stage);

window.addEventListener('heat-change',()=>{
  if(!dialog.open||!chosen||pin.hidden)return;
  const r=byKey.get(objectId(area.id,chosen,side));
  pin.querySelector('.heat-score')?.remove();
  if(r?.score!=null)pin.insertAdjacentHTML('beforeend',heatLabel(r));
});
