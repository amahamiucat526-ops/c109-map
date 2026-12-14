import {mergeImages} from './updates.js';
import {lastMedia} from './guide.js';
import { $,html,icon,refs } from './ui.js';
import { byLabel,fold,photoZone,photoCrossDay,fmt } from './guide.js';
import { LAYOUTS,dayTwoPhotoIndex,parseQuery } from './atlas.js';

const approved=new Set([
  "https://comicmarket-labo.com/promo/24012888/88f09e91-7ba1-45d2-8919-08df56200186.webp",
  "https://comicmarket-labo.com/promo/24025128/4b553667-ff75-4773-7d28-08df44892beb.webp",
  "https://comicmarket-labo.com/promo/24018925/4e9b2460-e05d-4efd-2e66-08df4aba989c.webp"
]);
const hall=LAYOUTS.w1;
let openRecord,dialog,index,loading,dispose,revision=0;
const external=(url,label)=>refs([{url,label}]);
const join=(arr,fn)=>arr.map(fn).join('');
const closeIcon='<button class="pb-close" data-pb-close aria-label="关闭写真专区">'+icon('close')+'</button>';
function panel(day,body){
  dispose?.();dispose=null;revision++;
  dialog.dataset.pbDay=day;
  dialog.setAttribute('aria-labelledby','pb-title');
  dialog.innerHTML='<header class="pb-head"><span class="pb-emblem">'+icon('camera')+'</span>'+
    '<h2 id="pb-title">Cosplay 与主题写真</h2>'+
    '<nav aria-label="切换写真日期"><button data-photos aria-pressed="'+(day===3)+'">第三日 <span>12/31</span></button>'+
    '<button data-day-two aria-pressed="'+(day===2)+'">第二日 <span>12/30</span></button></nav>'+closeIcon+'</header>'+body;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.pb-close').focus({preventScroll:true});
}
function sources(){
  return '<div class="pb-sources">'+refs(photoZone.zone.sources)+'</div>';
}
export function openPhotos(){
  const records=Object.keys(photoZone.booths).map(label=>byLabel.get(label)).filter(Boolean);
  const announced=records.filter(r=>r.photoBook.confirmed),pending=records.filter(r=>!r.photoBook.confirmed);
  const card=r=>'<button class="pb-card" data-pb-d3="'+html(r.label)+'">'+
    '<span class="pb-id">'+html(r.area.name)+' <b>'+html(r.label)+'</b></span>'+
    '<strong>'+html(r.name)+'</strong>'+icon('arrow')+
    '<span class="pb-text">'+html(r.photoBook.note)+'</span></button>';
  panel(3,'<div class="pb-body">'+
    '<button class="pb-callout" data-day-two>'+icon('map')+'<span><strong>找 Cosplay 专区？</strong> 12 月 30 日在西 1 馆，第三日已换展。</span>'+
    '<b>第二日地图'+icon('arrow')+'</b></button>'+
    '<h3>第三日已预告 <span>'+announced.length+' 个摊位</span></h3>'+
    '<div class="pb-cards">'+join(announced,card)+'</div>'+
    '<h3>第三日发售待确认 <span>'+pending.length+' 个摊位</span></h3>'+
    '<div class="pb-cards pb-pending">'+join(pending,card)+'</div>'+
    '<p class="pb-muted">点击摊位查看第三日位置与作品来源。不同日期的社团配置和销售内容可能不同。</p>'+sources()+'</div>');
}

async function loadDayTwo(){
  const res=await fetch('./data/d2-cos.json');
  if(!res.ok)throw Error('d2-cos');
  const catalog=await res.json();
  mergeImages(lastMedia,catalog,null,null,null,null,2);
  const data=dayTwoPhotoIndex(catalog);
  const reverse=new Map(Object.entries(photoCrossDay).map(([d3,d2])=>[d2,d3]));
  for(const row of data.seats.values()){
    row.cross=reverse.get(row.label);
    row.notices=photoZone.other.filter(o=>o.day===2&&o.label===row.label&&o.name===row.name);
    row.menus=row.adult?[]:(row.menus||[]).map((entry,i)=>typeof entry==='string'?{url:entry,label:'品书 '+(i+1)}:entry)
      .filter(entry=>entry&&!entry.adult&&/^https:\/\//i.test(entry.url));
    for(const entry of row.menus)if(entry.url.includes('636bc3ba-1a6b-4ea2-eda3-08df3edabfb1'))entry.label='C108 往届参考';
    row.term=fold([row.name,row.author,row.x,...row.notices.map(o=>o.note),...row.menus.map(o=>o.label)].join('·'));
  }
  return data;
}
export async function openDayTwo(label=''){
  panel(2,'<div class="pb-status" role="status">正在读取第二日西 1 馆目录…</div>');
  const id=revision;
  try{
    if(!index)index=await (loading??=loadDayTwo());
    if(id!==revision||!dialog.open)return;
    mountDayTwo(label);
  }catch(err){
    loading=null;
    if(id!==revision||!dialog.open)return;
    console.error(err);
    dialog.querySelector('.pb-status').innerHTML='第二日目录暂时无法读取。<button data-day-two>重新载入</button>'+sources();
  }
}
function rect(bounds,key,title){
  const [x,y,x1,y1]=bounds;
  return '<rect data-seat="'+key+'" x="'+x*10000+'" y="'+y*10000+'" width="'+(x1-x)*10000+'" height="'+(y1-y)*10000+'"><title>'+html(title)+'</title></rect>';
}
function planBoxes(){
  return join([...index.desks],([code,rows])=>{
    const marker=rows[0].marker;
    // At corners and walls, the printed desk is known but the two sides are not.
    if(rows.length>1&&!marker.aSide)return rect(marker.bbox,code,code+' · 选择 a / b');
    return join(rows,r=>rect(r.bbox,r.label,r.label+' '+r.name));
  });
}
function mountDayTwo(initial){
  const {seats,desks}=index;
  const rows=[...seats.values()];
  const blocks=photoZone.zone.blocks;
  const pick=rows.filter(r=>r.notices.length);
  const other=photoZone.other.filter(o=>!seats.get(o.label)?.notices.includes(o));
  const meta='西 1 馆 · 911 コスプレ';
  const compact=r=>'<button type="button" data-pb-seat="'+r.label+'"><b>'+r.label+'</b>'+html(r.name)+'</button>';
  dialog.querySelector('.pb-status').outerHTML=
    '<div class="pb-grid"><section class="pb-map">'+
      '<div class="pb-belt"><b>12/30 · '+meta+'</b><span>'+fmt(rows.length)+' 个摊位 · '+fmt(desks.size)+' 张桌</span></div>'+
      '<div id="pb-stage" tabindex="0" aria-label="第二日西 1 馆平面图，方向键平移，加减号缩放，0 复位。也可用旁边的目录选择摊位。">'+
        '<div id="pb-canvas"><img src="'+hall.image+'" draggable="false" alt="第二日西 1 馆桌号">'+
        '<svg viewBox="0 0 10000 10000" preserveAspectRatio="none">'+planBoxes()+'</svg>'+
        '<span id="pb-pin" hidden></span></div></div>'+
      '<div class="pb-controls">'+[['in','plus','放大'],['out','minus','缩小'],['reset','reset','复位']].map(([action,symbol,title])=>
        '<button aria-label="'+title+'" title="'+title+'" data-pb-zoom="'+action+'">'+icon(symbol)+'</button>').join('')+'</div>'+
      '<small class="pb-hint">点选桌号 · 拖动平移 · 双指缩放</small></section>'+
    '<aside class="pb-index"><form id="pb-search" role="search">'+icon('search')+
      '<input type="search" id="pb-query" aria-label="第二日摊位、社团、作者或 X 账号" placeholder="第二日摊位、社团、作者或 X" autocomplete="off">'+
      '<button type="submit" aria-label="定位第一个结果">'+icon('arrow')+'</button></form>'+
    '<div class="pb-filters"><button data-pb-filter="all" aria-pressed="true">全部</button>'+
      '<button data-pb-filter="menus" aria-pressed="false">有品书 '+rows.filter(r=>r.menus.length).length+'</button>'+
      '<button data-pb-filter="cross" aria-pressed="false">跨日账号 '+rows.filter(r=>r.cross).length+'</button></div>'+
    '<div id="pb-scroll"><div id="pb-selection" aria-live="polite"></div>'+
    '<div id="pb-intro"><h3>按区查找</h3><div class="pb-blocks">'+join(blocks,k=>'<button data-pb-block="'+k+'">'+k+'</button>')+'</div>'+
    '<h3>已发布写真预告</h3><div class="pb-picks">'+join(pick,compact)+'</div>'+
    '<details class="pb-about"><summary>专区范围与来源</summary><p>'+html(photoZone.zone.description)+'</p>'+
    '<p>全馆按第二日名单分桌。a / b 朝向根据通道推算，方向不明时标出整桌，请以现场桌贴为准。</p>'+sources()+'</details>'+
    '<details class="pb-about"><summary>其他展馆的写真预告</summary>'+
    join(other,o=>'<p>第'+o.day+'日 · '+html(o.label)+' '+external(o.url,o.name)+'<br>'+html(o.note)+'</p>')+'</details></div>'+
    '<div id="pb-count"></div><div id="pb-list"></div></div></aside></div>';
  const query=$('pb-query'),chosen=$('pb-selection'),list=$('pb-list'),intro=$('pb-intro'),scroll=$('pb-scroll');
  const plan=photoMap(key=>select(key,false));
  let matches=rows,mode='all';
  const renderRows=()=>{
    const parsed=parseQuery(query.value.replace(/^C109-D2-W1-/i,'').replace(/^@/,''));
    const term=fold(query.value.replace(/^@/,''));
    const direct=seats.get(parsed.q);
    const specific=/^[つてとなにぬねのはひふへほまみむめ]\d/.test(parsed.q);
    matches=!term?rows:direct?[direct]:rows.filter(r=>specific?
      r.marker.label===parsed.number&&(!parsed.side||r.side==='ab'||r.side===parsed.side):
      (r.term.includes(term)||r.label.startsWith(parsed.number)||(/^\d+$/.test(parsed.q)&&r.label.includes(parsed.q))));
    if(mode==='menus')matches=matches.filter(r=>r.menus.length);
    if(mode==='cross')matches=matches.filter(r=>r.cross);
    for(const b of dialog.querySelectorAll('[data-pb-filter]'))b.setAttribute('aria-pressed',String(mode===b.dataset.pbFilter));
    intro.hidden=!!term||mode!=='all';
    $('pb-count').textContent=intro.hidden?'匹配 '+fmt(matches.length)+' 个摊位':'全部 '+fmt(rows.length)+' 个摊位';
    list.innerHTML=join(matches,r=>'<button data-pb-seat="'+r.label+'"><b>'+r.label+'</b><span>'+html(r.name)+
      (r.author?'<small>'+html(r.author)+'</small>':'')+'</span>'+icon('arrow')+'</button>')||'<p>第二日西 1 馆没有匹配的摊位。</p>';
    plan.filter(intro.hidden?matches:null);
  };
  const reset=()=>{
    chosen.replaceChildren();query.value='';renderRows();scroll.scrollTop=0;plan.clear();plan.fit();
  };
  function select(key,move=true){
    const r=seats.get(key),options=desks.get(r?.marker.label||key);
    if(!options)return;
    const place=r?.label||key;
    const pair=options.length<2?'':'<div class="pb-pair">'+join(options,o=>'<button data-pb-seat="'+o.label+
      '" aria-pressed="'+(o===r)+'">'+o.label+' · '+html(o.name)+'</button>')+'</div>';
    const back='<button class="pb-back" data-pb-back>'+icon('back')+'返回第二日目录</button>';
    if(!r)chosen.innerHTML=back+'<h3>西 1 馆 · '+html(place)+' 号桌</h3><p>请选择社团。a / b 的位置以现场桌贴为准。</p>'+pair;
    else{
      const links=[{label:'社团目录',url:r.url}];
      if(r.x)links.push({label:'X · @'+r.x,url:'https://x.com/'+r.x});
      if(r.pixiv)links.push({label:'Pixiv',url:'https://www.pixiv.net/users/'+r.pixiv});
      for(const [i,menu] of r.menus.entries())links.push({label:menu.label||'品书 '+(i+1),url:menu.url});
      const note=join(r.notices,o=>'<p>'+html(o.note)+' '+external(o.url,'公告')+'</p>');
      const pics=r.menus.filter(m=>approved.has(m.url)||m.reviewed).map(m=>'<button class="pb-preview" data-picture="'+html(m.url)+'" data-title="'+html(m.label)+'" data-ref="'+html(m.source||r.url)+'"><img alt="'+html(m.label)+'" loading="lazy" referrerpolicy="no-referrer" src="'+html(m.url)+'"></button>').join('');
      const third=r.cross&&byLabel.get(r.cross);
      chosen.innerHTML=back+'<div class="pb-location">第二日 · 西 1 馆　'+r.label+(r.adult?' · 18+':'')+'</div>'+
        '<h3>'+html(r.name)+'</h3>'+(r.author?'<p>作者　'+html(r.author)+'</p>':'')+pair+
        '<small>'+(r.side==='ab'?'整桌参展':r.marker.aSide?'a / b 朝向为推算，以桌贴为准':'左右待核实，图中标出整桌')+'</small>'+
        pics+note+'<div class="pb-contacts">'+refs(links)+'</div>'+
        (third?'<button class="pb-cross" data-pb-d3="'+third.label+'">'+icon('map')+'同一账号 · 第三日 '+html(third.area.name)+' '+third.label+icon('arrow')+'</button>':'');
    }
    scroll.scrollTop=0;intro.hidden=true;
    plan.select(r||options[0],place,move);
  }
  dialog.querySelector('.pb-grid').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.pbSeat)select(d.pbSeat);
    if(d.pbFilter){mode=d.pbFilter;chosen.replaceChildren();plan.clear();renderRows();scroll.scrollTop=0}
    if(d.pbBlock){query.value=d.pbBlock;chosen.replaceChildren();renderRows();scroll.scrollTop=0;plan.fit()}
    if('pbBack'in d)reset();
    if(d.pbZoom)plan.control(d.pbZoom);
  };
  query.oninput=()=>{chosen.replaceChildren();plan.clear();renderRows();scroll.scrollTop=0};
  $('pb-search').onsubmit=e=>{e.preventDefault();if(matches.length){query.blur();select(matches[0].label)}};
  dispose=plan.destroy;
  renderRows();
  if(initial)select(initial);
}

// Keep the second-day pan, search and selection independent of the route planner.
function photoMap(onSelect){
  const stage=$('pb-stage'),canvas=$('pb-canvas'),pin=$('pb-pin');
  const boxes=[...canvas.querySelectorAll('[data-seat]')];
  const pointers=new Map();
  let x=0,y=0,z=1,w=0,h=0,base=1,drag,anchor;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  function draw(){
    const width=base*hall.width*z,height=base*hall.height*z;
    x=clamp(x,Math.min((w-width)/2,48-width),Math.max((w-width)/2,w-48));
    y=clamp(y,Math.min((h-height)/2,48-height),Math.max((h-height)/2,h-48));
    canvas.style.cssText='width:'+width+'px;height:'+height+'px;transform:translate3d('+x+'px,'+y+'px,0)';
    canvas.classList.toggle('pb-detail',z>=2.5);
    if(anchor){
      const [l,t,r,b]=anchor;
      pin.style.left=clamp((l+r)*width/2,27,width-27)+'px';
      const below=y+t*height<44;
      pin.style.top=(below?b:t)*height+'px';
      pin.classList.toggle('pb-below',below);
    }
  }
  function fit(){
    w=stage.clientWidth;h=stage.clientHeight;
    base=Math.min((w-28)/hall.width,(h-24)/hall.height);
    z=1;x=(w-base*hall.width)/2;y=(h-base*hall.height)/2;
    draw();
  }
  function zoom(factor,cx=w/2,cy=h/2){
    const next=clamp(z*factor,1,30);
    if(next===1){fit();return}
    x=cx-(cx-x)*next/z;y=cy-(cy-y)*next/z;z=next;draw();
  }
  function select(row,label,move){
    anchor=row.bbox;
    const [l,t,r,b]=anchor;
    for(const box of boxes)box.classList.toggle('pb-selected',box.dataset.seat===label||box.dataset.seat===row.marker.label);
    const mx=(l+r)/2*hall.width*base,my=(t+b)/2*hall.height*base;
    if(move||z<2.5||x+mx*z<48||x+mx*z>w-48||y+my*z<45||y+my*z>h-35){
      z=clamp(39/Math.max((r-l)*base*hall.width,(b-t)*base*hall.height),2.8,17);
      x=w/2-mx*z;y=h/2-my*z;
    }
    pin.hidden=false;pin.textContent=label;draw();
  }
  function clear(){
    anchor=null;pin.hidden=true;
    canvas.querySelectorAll('.pb-selected').forEach(node=>node.classList.remove('pb-selected'));
  }
  function filter(rows){
    const highlighted=new Set(rows?.flatMap(r=>[r.label,r.marker.label]));
    for(const box of boxes)box.classList.toggle('pb-match',highlighted.has(box.dataset.seat));
    if(rows)fit();
  }
  const control=key=>key==='reset'?fit():zoom(key==='in'?1.6:1/1.6);
  const pos=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const fingers=()=>{
    const [[a,b],[c,d]]=[...pointers.values()];
    return [Math.hypot(c-a,d-b),(a+c)/2,(b+d)/2];
  };
  stage.onpointerdown=e=>{
    if(e.button!==0)return;
    const point=pos(e);
    pointers.set(e.pointerId,point);
    drag=pointers.size===1?{point,target:e.target.closest('[data-seat]')?.dataset.seat}:null;
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    const pinch=pointers.size===2?fingers():null;
    const point=pos(e);pointers.set(e.pointerId,point);
    if(pinch){
      const [distance,left,top]=fingers();
      x+=left-pinch[1];y+=top-pinch[2];
      if(pinch[0])zoom(distance/pinch[0],left,top);
    }else if(drag){
      drag.moved ||= Math.hypot(point[0]-drag.point[0],point[1]-drag.point[1])>4;
      if(drag.moved){x+=point[0]-prev[0];y+=point[1]-prev[1];draw()}
    }
  };
  stage.onpointerup=e=>{
    if(drag?.target&&!drag.moved)onSelect(drag.target);
    pointers.delete(e.pointerId);drag=null;
  };
  stage.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
  stage.ondblclick=e=>zoom(1.65,...pos(e));
  stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),...pos(e))},{passive:false});
  stage.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')control('in');
    else if(e.key==='-')control('out');
    else if(e.key==='0')fit();
    else if(e.key.startsWith('Arrow')){
      e.preventDefault();
      x+=({ArrowLeft:42,ArrowRight:-42})[e.key]||0;
      y+=({ArrowUp:42,ArrowDown:-42})[e.key]||0;
      draw();
    }
  };
  const resize=new ResizeObserver(()=>{
    if(!dialog.open||stage.clientWidth<=56||stage.clientHeight<=56)return;
    if(stage.clientWidth===w&&stage.clientHeight===h)return;
    const mx=(w/2-x)/(z*base),my=(h/2-y)/(z*base),scale=z;
    fit();if(scale>1){z=scale;x=w/2-mx*z*base;y=h/2-my*z*base;draw()}
  });
  fit();resize.observe(stage);
  canvas.querySelector('img').onerror=()=>stage.insertAdjacentHTML('afterend','<div class="pb-map-alert">底图未载入，可使用社团目录查询。</div>');
  return {select,clear,filter,fit,control,destroy:()=>resize.disconnect()};
}

export function initPhotos(openHit){
  openRecord=openHit;
  if(dialog)return;
  dialog=$('photobooks');
  dialog.addEventListener('close',()=>{if(!dialog.open){revision++;dispose?.();dispose=null;dialog.replaceChildren()}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-photos],[data-day-two],[data-pb-close],[data-pb-d3]');
    if(!b)return;
    const d=b.dataset;
    if('pbClose'in d){dialog.close();return}
    if(d.pbD3){
      const r=byLabel.get(d.pbD3);if(!r)return;
      dialog.close();openRecord(r);return;
    }
    if('dayTwo'in d||d.photos==='d2')openDayTwo(d.dayTwo||'');
    else openPhotos();
  });
}
