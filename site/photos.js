import {onlineLinks} from './online.js';
import {identity,mountAvatars,portraitThumb,xAccounts} from './x-avatars.js';
import {mergeImages} from './updates.js';
import { $,html,icon,refs } from './ui.js';
import { byLabel,fold,photoZone,photoCrossDay,fmt,lastMedia } from './guide.js';
import { LAYOUTS,dayTwoPhotoIndex } from './atlas.js';
import {searchBooths} from './search.js';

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
    '<nav aria-label="切换写真日期"><button data-day-two aria-pressed="'+(day===2)+'"><span>12/30</span> 第二日专区</button>'+
    '<button data-photos aria-pressed="'+(day===3)+'"><span>12/31</span> 第三日预告</button></nav>'+closeIcon+'</header>'+body;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.pb-close').focus({preventScroll:true});
}
function sources(){
  return '<div class="pb-sources">'+refs(photoZone.zone.sources)+'</div>';
}
function catalog(){
  return loading??=loadDayTwo().then(data=>index=data).catch(err=>{loading=null;throw err});
}
function counts(data){
  return fmt(data.seats.size)+' 条社团记录 · '+fmt(data.desks.size)+' 张桌';
}
export function openPhotos(){
  const records=Object.keys(photoZone.booths).map(label=>byLabel.get(label)).filter(r=>r&&!r.extra?.xNews?.absent);
  const announced=records.filter(r=>r.photoBook.confirmed),pending=records.filter(r=>!r.photoBook.confirmed);
  const card=r=>'<button class="pb-card" data-pb-d3="'+html(r.label)+'">'+
    '<span class="pb-id">'+html(r.area.name)+' <b>'+html(r.label)+'</b></span>'+
    '<strong>'+html(r.name)+'</strong>'+icon('arrow')+
    '<span class="pb-text">'+html(r.photoBook.note)+'</span></button>';
  panel(3,'<div class="pb-body">'+
    '<button class="pb-callout" data-day-two>'+icon('map')+'<span><strong>12/30 · 西 1 馆　911 Cosplay 专区</strong>'+
    '<span data-pb-counts>第二日社团目录和摊位地图</span></span><b>查看地图'+icon('arrow')+'</b></button>'+
    '<h3>12/31 · 已预告写真集 <span>'+announced.length+' 个摊位</span></h3>'+
    '<p class="pb-intro-text">第三日西 1 馆已换展。当天的写真集分散在不同展馆，点摊号查看地图和发售详情。</p>'+
    '<div class="pb-cards">'+join(announced,card)+'</div>'+
    '<h3>第三日发售待确认 <span>'+pending.length+' 个摊位</span></h3>'+
    '<div class="pb-cards pb-pending">'+join(pending,card)+'</div>'+
    sources()+'</div>');
  const counter=dialog.querySelector('[data-pb-counts]');
  catalog().then(data=>counter.textContent=counts(data)).catch(()=>{ /* Keep the map entry available for retry. */ });
}

async function loadDayTwo(){
  const res=await fetch('./data/d2-cos.json?v=1227art24');
  if(!res.ok)throw Error('d2-cos');
  const catalog=await res.json();
  mergeImages(lastMedia,catalog,null,null,null,null,2);
  const data=dayTwoPhotoIndex(catalog);
  const reverse=new Map(Object.entries(photoCrossDay).map(([d3,d2])=>[d2,d3]));
  for(const row of data.seats.values()){
    row.cross=reverse.get(row.label);
    row.url='https://webcatalog.circle.ms/circle/'+row.uid;
    row.notices=row.absent?[]:photoZone.other.filter(o=>o.day===2&&o.label===row.label&&o.name===row.name);
    row.hasMarket||=!!row.notices.length;
    row.menus=row.adult?[]:(row.menus||[]).map((entry,i)=>typeof entry==='string'?{url:entry,label:'目录附图 '+(i+1)}:entry)
      .filter(entry=>entry&&!entry.adult&&!entry.url.includes("comicmarket-labo.com")&&/^https:\/\//i.test(entry.url));
    for(const entry of row.menus)if(entry.url.includes('636bc3ba-1a6b-4ea2-eda3-08df3edabfb1'))entry.label='C108 往届参考';
    row.hall='w1';
    row.handle=row.x;
    row.search=[...(row.salesPosts||[]).flatMap(p=>[p.type,p.note]),...(row.sales||[]).flatMap(o=>[o.title,o.detail]),...row.notices.map(o=>o.note),...row.menus.map(o=>o.label)].join('•');
  }
  return data;
}
export async function openDayTwo(label=''){
  panel(2,'<div class="pb-status" role="status">正在读取第二日西 1 馆目录…</div>');
  const id=revision;
  try{
    await catalog();
    if(id!==revision||!dialog.open)return;
    mountDayTwo(label);
  }catch(err){
    if(id!==revision||!dialog.open)return;
    console.error(err);
    panel(2,'<div class="pb-status" role="status">第二日目录暂时无法读取。<button data-day-two>重新载入</button>'+sources()+'</div>');
  }
}
function rect(bounds,key,title,announced){
  const [x,y,x1,y1]=bounds;
  return '<rect data-seat="'+key+'"'+(announced?' class="pb-announced"':'')+' x="'+x*10000+'" y="'+y*10000+'" width="'+(x1-x)*10000+'" height="'+(y1-y)*10000+'"><title>'+html(title+(announced?' · 已预告写真集':''))+'</title></rect>';
}
function planBoxes(){
  return join([...index.desks],([code,rows])=>{
    const marker=rows[0].marker;
    // At corners and walls, the printed desk is known but the two sides are not.
    if(rows.length>1&&!marker.aSide)return rect(marker.bbox,code,code+' · 选择 a / b',rows.some(r=>r.notices.length));
    return join(rows,r=>rect(r.bbox,r.label,r.label+' '+r.name,r.notices.length));
  });
}
function mountDayTwo(initial){
  const {seats,desks}=index;
  const rows=[...seats.values()].sort((a,b)=>b.notices.length-a.notices.length||Number(b.hasMarket)-Number(a.hasMarket));
  const blocks=photoZone.zone.blocks;
  const pick=rows.filter(r=>r.notices.length);
  const other=photoZone.other.filter(o=>o.day!==2||seats.get(o.label)?.name!==o.name);
  const filters=[
    ['all','全部',()=>true],
    ['market','场贩',r=>r.hasMarket],
    ['announced','写真',r=>r.notices.length],
    ['menus','附图',r=>r.menus.length],
    ['cross','跨日',r=>r.cross]
  ];
  dialog.querySelector('.pb-status').outerHTML=
    '<div class="pb-grid"><section class="pb-map">'+
      '<div class="pb-belt"><b>12/30 · 西 1 馆 · 911 Cosplay</b><span>'+counts(index)+'</span></div>'+
      '<div id="pb-stage" tabindex="0" aria-label="第二日西 1 馆平面图，方向键平移，加减号缩放，0 复位。也可用旁边的目录选择摊位。">'+
        '<div id="pb-canvas"><img src="'+hall.image+'" draggable="false" alt="第二日西 1 馆桌号">'+
        '<svg viewBox="0 0 10000 10000" preserveAspectRatio="none">'+planBoxes()+'</svg>'+
        '<span id="pb-pin" hidden></span></div></div>'+
      '<div class="pb-controls">'+[['in','plus','放大'],['out','minus','缩小'],['reset','reset','复位']].map(([action,symbol,title])=>
        '<button aria-label="'+title+'" title="'+title+'" data-pb-zoom="'+action+'">'+icon(symbol)+'</button>').join('')+'</div>'+
      '<small class="pb-hint">点桌号查看社团 · 拖动平移 · 双指缩放</small></section>'+
    '<aside class="pb-index"><form id="pb-search" role="search">'+icon('search')+
      '<input type="search" id="pb-query" aria-label="第二日摊位、社团、作者、作品或 X 账号" placeholder="摊号、社团、作者、作品或 @账号" autocomplete="off">'+
      '<button type="submit" aria-label="定位第一个结果">'+icon('arrow')+'</button></form>'+
    '<div class="pb-filters">'+join(filters,([key,name,accept])=>'<button data-pb-filter="'+key+'" aria-pressed="false">'+name+'<b>'+fmt(rows.filter(accept).length)+'</b></button>')+'</div>'+
    '<div id="pb-scroll"><div id="pb-selection" aria-live="polite"></div>'+
    '<div id="pb-intro"><p class="pb-notice"><strong>已预告写真集 · '+pick.length+' 个摊位</strong>绿色表示已有第二日写真集预告。选择「场贩」查看品书、价格和临时变更，也包括服装、道具及摄影教程。</p>'+
    '<details class="pb-about"><summary>按区块查找 · '+blocks.length+' 区</summary><div class="pb-blocks">'+join(blocks,k=>'<button data-pb-block="'+k+'">'+k+'</button>')+'</div></details>'+
    '<details class="pb-about"><summary>专区范围与来源</summary><p>'+html(photoZone.zone.description)+'</p>'+
    '<p>全馆按第二日名单分桌。a / b 朝向根据通道推算，方向不明时标出整桌，请以现场桌贴为准。</p>'+sources()+'</details>'+
    '<details class="pb-about"><summary>其他展馆的写真预告</summary>'+
    join(other,o=>'<p>第'+o.day+'日 · '+html(o.label)+' '+external(o.url,o.name)+'<br>'+html(o.note)+'</p>')+'</details></div>'+
    '<div id="pb-count" role="status"></div><div id="pb-list"></div></div></aside></div>';
  const query=$('pb-query'),chosen=$('pb-selection'),list=$('pb-list'),intro=$('pb-intro'),scroll=$('pb-scroll');
  const plan=photoMap(key=>select(key,false));
  let matches=rows,mode='all',backScroll=0;
  function searchDayTwo(text){
    const term=fold(text).replace(/^c109d2w1/,'').replace(/^(?:西1|w1)(?:ホール|館)?/,'').replace(/^西(?=[つてとなにぬねのはひふへほまみむめ]\d)/,'');
    if(!term)return rows;
    if(text.startsWith('@')){
      const handle=text.slice(1).toLowerCase();
      const exact=rows.filter(r=>xAccounts(r).some(h=>h.toLowerCase()===handle));
      if(exact.length)return exact;
    }
    if(blocks.includes(term))return rows.filter(r=>r.label.startsWith(term));
    const seat=term.match(/^([つてとなにぬねのはひふへほまみむめ])(\d{1,2})(a|b|ab)?$/);
    if(seat){
      const desk=desks.get(seat[1]+seat[2].padStart(2,'0'))||[];
      return desk.filter(r=>!seat[3]||seat[3]==='ab'||r.side==='ab'||r.side===seat[3]);
    }
    return searchBooths(text,rows);
  }
  const renderRows=()=>{
    const term=query.value.trim();
    const [,name,accept]=filters.find(([key])=>mode===key);
    matches=searchDayTwo(term).filter(accept);
    for(const b of dialog.querySelectorAll('[data-pb-filter]'))b.setAttribute('aria-pressed',String(mode===b.dataset.pbFilter));
    intro.hidden=!!term||mode!=='all';
    const tips={market:'第二日已有品书或现场公告，已排除确认缺席的摊位。',menus:'目录附图含宣传图和往届品书，未必是本届写真。',cross:'同一账号也参加第三日，两天的商品可能不同。',announced:'仅含明确预告第二日发售写真集的摊位。'};
    $('pb-count').textContent=(term?'匹配':name)+' '+fmt(matches.length)+' 个摊位'+(tips[mode]?' · '+tips[mode]:intro.hidden?'':' · 写真预告优先');
    list.innerHTML=join(matches,r=>'<button data-pb-seat="'+r.label+'"><b>'+r.label+'</b>'+portraitThumb(r.handle)+'<span>'+html(r.name)+
      (r.absent?'<span class="pb-badge pb-withdrawn">缺席</span>':r.notices.length?'<span class="pb-badge">写真预告</span>':r.hasMarket?'<span class="pb-badge pb-market">场贩</span>':'')+
      (r.author?'<small>'+html(r.author)+'</small>':'')+
      join(r.notices,n=>'<small class="pb-summary">'+html(n.note.replace(/^西 1 馆。/,''))+'</small>')+
      (r.salesPosts?.length?'<small class="pb-summary">'+html(r.salesPosts[0].type+' · '+r.salesPosts[0].date.slice(5).replace('-','/')+(r.salesPosts[0].note?'　'+r.salesPosts[0].note:''))+'</small>':'')+
      '</span>'+icon('arrow')+'</button>')||'<p>第二日西 1 馆没有匹配的摊位。</p><button data-pb-reset>清除搜索和筛选</button>';
    plan.filter(intro.hidden?matches:null);
  };
  function refresh(){
    chosen.replaceChildren();plan.clear();renderRows();scroll.scrollTop=0;
  }
  function select(key,move=true){
    const r=seats.get(key),options=desks.get(r?.marker.label||key);
    if(!options)return;
    if(!chosen.childElementCount)backScroll=scroll.scrollTop;
    const place=r?.label||key;
    const pair=options.length<2?'':'<div class="pb-pair">'+join(options,o=>'<button data-pb-seat="'+o.label+
      '" aria-pressed="'+(o===r)+'">'+o.label+' · '+html(o.name)+'</button>')+'</div>';
    const back='<button class="pb-back" data-pb-back>'+icon('back')+'返回第二日目录</button>';
    if(!r)chosen.innerHTML=back+'<h3>西 1 馆 · '+html(place)+' 号桌</h3><p>请选择社团。a / b 的位置以现场桌贴为准。</p>'+pair;
    else{
      const links=[{label:'社团目录',url:r.url}];
      for(const {handle,evidence} of r.extra?.saleAccounts||[]){
        if(!r.salesPosts?.some(post=>post.url===evidence))links.push({label:'@'+handle+' 本届公告',url:evidence});
      }
      if(r.pixiv)links.push({label:'Pixiv',url:'https://www.pixiv.net/users/'+r.pixiv});
      for(const [i,menu] of r.menus.entries())links.push({label:menu.label||'目录附图 '+(i+1),url:menu.url});
      const note=r.notices.length?'<div class="pb-notice"><strong>第二日已预告写真集</strong>'+join(r.notices,o=>'<p>'+html(o.note.replace(/^西 1 馆。/,''))+' '+external(o.url,'公告')+'</p>')+'</div>':
        (r.salesPosts?.length||r.sales?.length||r.menus.length?'':'<p class="pb-none">该社团在 911 专区参展，暂未收录第二日写真集发售预告。</p>');
      const pics=r.menus.filter(m=>m.reviewed).map(m=>'<button class="pb-preview" data-picture="'+html(m.url)+'" data-title="'+html(m.label)+'" data-ref="'+html(m.source||r.url)+'"><img alt="'+html(m.label)+'" loading="lazy" referrerpolicy="no-referrer" src="'+html(m.url)+'"></button>').join('');
      const third=r.cross&&byLabel.get(r.cross);
      chosen.innerHTML=back+'<div class="pb-location">第二日 · 西 1 馆　'+r.label+(r.adult?' · 18+':'')+'</div>'+
        identity(r)+pair+
        '<small>'+(r.side==='ab'?'整桌参展':r.marker.aSide?'a / b 朝向为推算，以桌贴为准':'左右待核实，图中标出整桌')+'</small>'+
        note+join(r.salesPosts||[],p=>'<div class="pb-notice'+(p.kind==='notice'?' pb-alert':'')+'"><strong>'+html(p.type)+' · '+html(p.date.slice(5).replace('-','/'))+'</strong><p>'+html(p.note||'')+' '+external(p.url,'原始公告')+'</p></div>')+
        pics+join(r.sales||[],o=>'<div class="web-offer"><b>'+html(o.title)+'</b><p>'+(o.soldOut?'会场份额已售罄'+(Number.isFinite(o.price)?' · 原价 ¥'+fmt(o.price):''):o.price===0?'免费配布':Number.isFinite(o.price)?'会场 ¥'+fmt(o.price):o.proposedPrice?'预定价 ¥'+fmt(o.proposedPrice):'会场价待核')+' · '+external(o.url,'原始公告')+'</p>'+(o.detail?'<p>'+html(o.detail)+'</p>':'')+onlineLinks(o,true)+'</div>')+'<div class="pb-contacts">'+refs(links)+'</div>'+
        (third?'<button class="pb-cross" data-pb-d3="'+third.label+'">'+icon('map')+'同一账号 · 第三日 '+html(third.area.name)+' '+third.label+icon('arrow')+'</button>':'');
    }
    mountAvatars(chosen);
    scroll.scrollTop=0;intro.hidden=true;
    plan.select(r||options[0],place,move);
  }
  dialog.querySelector('.pb-grid').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.pbSeat)select(d.pbSeat);
    if(d.pbFilter){mode=d.pbFilter;refresh();plan.fit()}
    if(d.pbBlock){query.value=d.pbBlock;refresh()}
    if('pbBack'in d){refresh();plan.fit();scroll.scrollTop=backScroll}
    if('pbReset'in d){mode='all';query.value='';refresh();plan.fit()}
    if(d.pbZoom)plan.control(d.pbZoom);
  };
  query.oninput=()=>{refresh();if(!query.value)plan.fit()};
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
    canvas.classList.toggle('pb-filtered',!!rows);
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
