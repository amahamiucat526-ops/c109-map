// Local coordinate (0, 0) = NW corner of GSI standard tile 16/58216/25817.
const TILE=256, COL=58216, ROW=25817;
const source='https://maps.gsi.go.jp/development/ichiran.html';
const tiles='https://cyberjapandata.gsi.go.jp/xyz/std/16/';
const views=new WeakMap();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const paths={
  station:'M5 15V6Q5 3 12 3T19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 11H19M12 4V11M8 14.5H9M15 14.5H16M9 18L6 21M15 18L18 21',
  place:'M3 21H21M5 21V9H19V21M2 9L12 3L22 9ZM9 21V13H15V21',
  food:'M4 3V9Q4 12 8 12T12 9V3M8 3V21M19 3Q15 6 15 13H19ZM19 3V21',
  plus:'M5 12H19M12 5V19', minus:'M5 12H19',
  fit:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15M10 10H14V14H10Z'
};
const icon=key=>'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
const texts={station:'车站',place:'地点',food:'餐饮',shop:'店铺'};

export function drawGeo(container,points,selectedId,onSelect){
  let view=views.get(container);
  if(!view||view.root.parentNode!==container){
    view?.destroy();
    view=createView(container);
    views.set(container,view);
  }
  view.replace(points,selectedId,onSelect);
}

function createView(container){
  const root=document.createElement('div');
  root.className='c109-geo';
  root.tabIndex=0;
  root.setAttribute('role','region');
  root.setAttribute('aria-label','周边地图。拖动平移，双指或滚轮缩放。键盘方向键平移，加减号缩放，Home 显示全部。');
  root.innerHTML='<div class="cg-tiles" aria-hidden="true"></div><div class="cg-pins"></div>'+
    '<div class="cg-tools">'+[['plus','放大地图'],['minus','缩小地图'],['fit','显示全部地点']].map(([action,name])=>
    '<button type="button" data-action="'+action+'" title="'+name+'" aria-label="'+name+'">'+icon(action)+'</button>').join('')+'</div>'+
    '<div class="cg-scale" aria-hidden="true"></div><a class="cg-source" href="'+source+'" target="_blank" rel="noopener noreferrer">国土地理院 ↗</a>'+
    '<button class="cg-retry" type="button" hidden>底图未载入 · 重试</button>';
  container.replaceChildren(root);
  const layer=root.querySelector('.cg-tiles'),pins=root.querySelector('.cg-pins');
  const scale=root.querySelector('.cg-scale'),retry=root.querySelector('.cg-retry');
  const camera={x:214,y:240,z:1,auto:true};
  const images=new Map(),touches=new Map();
  let width=0,height=0,min=0.35,frame=0,items=[],selected,select,detailZoom=1;
  let expandedAreas=new Set();
  let start,dragged=false;
  function replace(points,id,callback){
    selected=id;select=callback;
    expandedAreas=new Set(points.filter(p=>p.type==='shop').map(p=>p.area));
    const old=new Map(items.map(it=>[it.point.id,it]));
    items=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).map(point=>{
      const type=Object.hasOwn(texts,point.type)?point.type:'place';
      let item=old.get(point.id);
      if(!item){
        const el=document.createElement('button');
        el.type='button';el.className='cg-pin';
        el.innerHTML='<i aria-hidden="true"></i><b></b><span></span>';
        item={el,label:el.lastChild,mark:el.children[1],line:el.firstChild};
        el.addEventListener('click',event=>{
          if(dragged&&event.detail)return;
          select?.(item.point.id);
        });
        pins.append(el);
      }
      old.delete(point.id);
      if(type==='shop'){
        item.mark.textContent=point.number;
        item.el.classList.toggle('cg-closed',point.closed);
        item.el.dataset.food=point.event?.type||'';
      }else if(item.type!==type)item.mark.innerHTML=icon(type);
      item.type=type;item.point=point;
      item.el.dataset.type=type;
      item.el.setAttribute('aria-label',texts[type]+(point.number||'')+' · '+point.label+(point.closed?' · 当天休业':''));
      item.el.setAttribute('aria-pressed',String(point.id===selected));
      item.el.title=point.label;
      item.label.textContent=point.label;
      item.label.dataset.short=type==='station'?(point.label.match(/^[A-Z][0-9]{1,2}/)?.[0]||''):'';
      return item;
    });
    for(const it of old.values())it.el.remove();
    const priority=i=>i.point.id===id?0:i.type==='shop'?1:i.type==='station'?2:i.type==='food'?3:4;
    items.sort((a,b)=>priority(a)-priority(b));
    camera.auto=true;
    measure();
  }
  function measure(){
    width=root.clientWidth;height=root.clientHeight;
    if(!width||!height)return;
    const xs=items.length?items.map(i=>i.point.x):[0,450],ys=items.length?items.map(i=>i.point.y):[0,500];
    const x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys);
    const fit=Math.min(1.3,(width-82)/Math.max(110,x2-x1),(height-65)/Math.max(100,y2-y1));
    min=Math.max(.18,Math.min(.48,fit*.82));
    detailZoom=Math.max(min,fit)*1.35;
    if(camera.auto){
      const target=items.find(i=>i.point.id===selected)?.point;
      if(target?.type==='shop'||expandedAreas.has(selected)){
        // Keep every member in view around the district centroid, even on a short phone viewport.
        const members=items.filter(i=>i.point.area===selected);
        const radius=k=>Math.max(1,...members.map(i=>Math.abs(i.point[k]-target[k])));
        camera.z=clamp(Math.min((width-96)/(2*radius('x')),(height-70)/(2*radius('y'))),detailZoom,4);
        camera.x=target.x+18/camera.z;
        camera.y=target.y+8/camera.z;
      }else{
        camera.z=Math.max(min,fit);
        camera.x=(x1+x2)/2+18/camera.z;
        camera.y=(y1+y2)/2+8/camera.z;
      }
    }else camera.z=Math.max(min,camera.z);
    for(const it of items){it.el.hidden=false;it.label.classList.remove('cg-short')}
    for(const it of items)it.w=Math.min(width*.54,it.label.offsetWidth);
    update();
  }
  function update(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(!width||!height||!root.isConnected)return;
      const z=camera.z;
      camera.x=clamp(camera.x,-125,580);camera.y=clamp(camera.y,-130,590);
      const tx=width/2-camera.x*z,ty=height/2-camera.y*z;
      paintTiles(tx,ty,z);paintPins(tx,ty,z);
      // Web Mercator ground resolution at the centre of this view.
      const mpp=40075016.686/(TILE*65536)/Math.cosh(Math.PI*(1-2*(ROW+camera.y/TILE)/65536))/z;
      const metres=[10,20,50,100,200,500,1000].find(d=>d/mpp>=32)||1000;
      scale.style.width=metres/mpp+'px';scale.textContent=metres+' 米';
      root.querySelector('[data-action=plus]').disabled=z>=4;
      root.querySelector('[data-action=minus]').disabled=z<=min;
    });
  }
  function loadStatus(){
    retry.hidden=![...images.values()].some(img=>!img.hidden&&img.dataset.failed);
  }
  function paintTiles(tx,ty,z){
    const w=TILE*z;
    const firstX=Math.floor(-tx/w),lastX=Math.ceil((width-tx)/w);
    const firstY=Math.floor(-ty/w),lastY=Math.ceil((height-ty)/w);
    for(const img of images.values())img.hidden=true;
    for(let y=firstY;y<lastY;y++)for(let x=firstX;x<lastX;x++){
      const key=(COL+x)+'/'+(ROW+y)+'.png';
      let img=images.get(key);
      if(!img){
        img=document.createElement('img');img.alt='';img.draggable=false;
        img.onload=loadStatus;
        img.onerror=()=>{img.dataset.failed='1';loadStatus()};
        img.src=tiles+key;images.set(key,img);layer.append(img);
      }
      img.hidden=false;
      const l=Math.round(tx+x*w),t=Math.round(ty+y*w);
      img.style.cssText='left:'+l+'px;top:'+t+'px;width:'+(Math.round(tx+(x+1)*w)-l)+'px;height:'+(Math.round(ty+(y+1)*w)-t)+'px';
    }
    loadStatus();
  }
  retry.onclick=()=>{
    for(const [key,img] of images)if(img.dataset.failed){img.remove();images.delete(key)}
    update();
  };
  function paintPins(tx,ty,z){
    const compact=width<425,step=compact?23:28,anchors=[];
    const detailed=z>=detailZoom;
    const visible=items.filter(it=>{
      it.el.hidden=it.type==='shop'?!detailed&&!it.point.event:detailed&&expandedAreas.has(it.point.id);
      return !it.el.hidden;
    });
    const busy=[[width-46,0,width,120],[width-98,height-24,width,height],[0,height-24,84,height]];
    const free=(x,y,w,h)=>x>=3&&x+w<=width-3&&y>=3&&y+h<=height-3&&!busy.some(b=>x<b[2]&&x+w>b[0]&&y<b[3]&&y+h>b[1]);
    const reserve=(x,y,w,h)=>busy.push([x,y,x+w,y+h]);
    function caption({it,x,y,active}){
      const h=22,gap=(compact?14:17)+(active?4:0);
      const findBox=w=>[
        [x+gap,y-h/2],[x-gap-w,y-h/2],[x-w/2,y-gap-h],[x-w/2,y+gap],
        [x+gap-2,y-h],[x-gap-w+2,y-h],[x+gap-2,y],[x-gap-w+2,y],
        [x-10,y-gap-h],[x-w+10,y-gap-h],[x-10,y+gap],[x-w+10,y+gap],
        [x+gap-4,y-gap-h+4],[x-gap-w+4,y-gap-h+4],[x+gap-4,y+gap-4],[x-gap-w+4,y+gap-4]
      ].filter(([l,t])=>free(l,t,w,h)).map(([l,t])=>{
        const collisions=active?visible.filter(n=>n!==it&&
          Math.abs(tx+n.point.x*z-l-w/2)<w/2+step/2&&Math.abs(ty+n.point.y*z-t-h/2)<h/2+step/2).length:0;
        return [l,t,collisions];
      }).sort((a,b)=>a[2]-b[2])[0];
      let w=it.w,box=findBox(w);
      const abbreviated=!box&&!active&&!!it.label.dataset.short;
      if(abbreviated){w=42;box=findBox(w)}
      it.label.classList.toggle('cg-short',abbreviated);
      it.el.classList.toggle('cg-muted',!box&&!active);
      if(box)reserve(box[0]-1,box[1]-1,w+2,h+2);
      else{
        const bx=x<width/2?x+gap:x-gap-it.w;
        box=[clamp(bx,3,width-it.w-3),clamp(y-h/2,3,height-h-25)];
      }
      it.label.style.left=(box[0]-x+18)+'px';it.label.style.top=(box[1]-y+18)+'px';
    }
    for(const it of visible){
      const ax=Math.round(tx+it.point.x*z),ay=Math.round(ty+it.point.y*z);
      const active=it.point.id===selected;
      it.el.hidden=ax<0||ax>width||ay<0||ay>height;
      if(it.el.hidden)continue;
      let x=ax,y=ay;
      // Fan out nearby POIs with a leader ending at the actual coordinate.
      if(!free(x-step/2,y-step/2,step,step)){
        for(let n=1;n<=96;n++){
          const a=n*2.4,r=step*.64*Math.sqrt(n);
          const cx=Math.round(ax+r*Math.cos(a)),cy=Math.round(ay+r*Math.sin(a));
          if(free(cx-step/2,cy-step/2,step,step)){x=cx;y=cy;break}
        }
      }
      reserve(x-step/2,y-step/2,step,step);
      it.el.style.left=x+'px';it.el.style.top=y+'px';
      it.line.hidden=x===ax&&y===ay;
      it.line.style.width=Math.hypot(ax-x,ay-y)+'px';
      it.line.style.transform='rotate('+Math.atan2(ay-y,ax-x)+'rad)';
      if(active)caption({it,x,y,active});
      else anchors.push({it,x,y,active});
    }
    anchors.forEach(caption);
  }
  function zoom(factor,ax=width/2,ay=height/2){
    const previous=camera.z,next=clamp(previous*factor,min,4);
    camera.x+=(ax-width/2)*(1/previous-1/next);
    camera.y+=(ay-height/2)*(1/previous-1/next);
    camera.z=next;camera.auto=false;update();
  }
  function reset(){
    if(expandedAreas.size&&selected){select?.('');return}
    camera.auto=true;measure();
  }
  root.querySelector('[data-action=plus]').onclick=()=>zoom(1.5);
  root.querySelector('[data-action=minus]').onclick=()=>zoom(1/1.5);
  root.querySelector('[data-action=fit]').onclick=reset;
  const position=e=>{const box=root.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top}};
  root.addEventListener('wheel',e=>{
    if(e.target.closest('.cg-tools,.cg-source,.cg-retry'))return;
    e.preventDefault();
    const a=position(e);zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-240,240)*.0025),a.x,a.y);
  },{passive:false});
  function gesture(){
    const [a,b]=touches.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))}:{...a,d:1};
  }
  root.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('.cg-tools,.cg-source,.cg-retry'))return;
    touches.set(e.pointerId,position(e));
    dragged=touches.size>1;start=gesture();
    (e.target.closest('.cg-pin')||root).setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId))return;
    touches.set(e.pointerId,position(e));
    const cur=gesture(),dx=cur.x-start.x,dy=cur.y-start.y;
    if(!dragged&&Math.hypot(dx,dy)<5)return;
    dragged=true;root.classList.add('cg-drag');
    camera.auto=false;
    camera.x-=dx/camera.z;camera.y-=dy/camera.z;
    if(touches.size===2)zoom(cur.d/start.d,cur.x,cur.y);
    else update();
    start=cur;
  });
  function release(e){
    if(!touches.delete(e.pointerId))return;
    if(touches.size)start=gesture();
    else root.classList.remove('cg-drag');
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(evt,release);
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const delta={ArrowLeft:[-48,0],ArrowRight:[48,0],ArrowUp:[0,-48],ArrowDown:[0,48]}[e.key];
    if(delta){camera.auto=false;camera.x+=delta[0]/camera.z;camera.y+=delta[1]/camera.z;update()}
    else if(e.key==='+'||e.key==='=')zoom(1.5);
    else if(e.key==='-')zoom(1/1.5);
    else if(e.key==='Home')reset();
    else return;
    e.preventDefault();
  });
  const observer=new ResizeObserver(measure);
  observer.observe(root);
  return {root,replace,destroy(){observer.disconnect();cancelAnimationFrame(frame)}};
}

