import {LAYOUTS} from './atlas.js';
import {foodPoints,floorPlans} from './indoor-food.js';
import {foodColors,eventFood} from './event-food.js';
import {diningPins} from './shop-layer.js';
import {html,icon} from './ui.js';

const notes='https://www.comiket.co.jp/info-a/C109/C109CtlgNotes.pdf#page=';
const company='https://www.comiket.co.jp/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf';
// Coordinates for the label ends of the leaders only. The other ends are
// always derived from the exact booth footprints on the exhibition plan.
const offsets={
  911:[.125,.82],912:[.265,.97],913:[.46,.82],2234:[.45,.51],2235:[.708,.69],
  2915:[.825,.36],2916:[.835,.127],2411:[.26,.234],1161:[.18,.125]
};
// Temporary concessions are areas in the visitor notes, not numbered booths.
const zones={
  C1:['east',564,100],C5:['east',166,256],C4:['west',300,102],C3:['west',626,296],C2:['garden',286,393]
};
export const groups=[
  ['shops','馆内餐饮',[['1f','1F'],['2f','2F'],['3f','3F'],['4f','4F'],['8f','8F']]],
  ['booths','食品摊位',[['s3','南 3 馆 · 4F'],['w4','西 4 馆 · 4F']]],
  ['zones','临时餐区',[['east','东馆 · 1F'],['west','西馆 · 4F'],['garden','会议栋 · 1F']]]
];
export const planKey=i=>{
  const pin=diningPins[i];
  if(!pin.type)return pin.floor+'f';
  return pin.type==='catering'?zones[pin.number][0]:eventFood.find(d=>d.index===i).hall==='西 4'?'w4':'s3';
};
export const groupFor=key=>groups.find(([,,options])=>options.some(([k])=>k===key));
const howMany=key=>diningPins.filter((p,i)=>planKey(i)===key).length;
export function switches(key){
  const [group,,maps]=groupFor(key);
  const option=(k,name,n,active)=>'<button data-dine="'+k+'" aria-pressed="'+active+'">'+name+'<span>'+n+'</span></button>';
  return '<div>'+groups.map(([g,t,items])=>option(items[0][0],t,items.reduce((n,[k])=>n+howMany(k),0),g===group)).join('')+
    '</div><div>'+maps.map(([k,t])=>option(k,t,howMany(k),k===key)).join('')+'</div>';
}
export function mapData(key){
  const [group,,options]=groupFor(key),title=options.find(([k])=>k===key)[1];
  if(group==='shops')return {...floorPlans[key==='2f'||key==='3f'?'2-3f':key],group,title,source:'东京 Big Sight 楼层图'};
  if(group==='booths'){
    const {image,width,height}=LAYOUTS[key];
    return {group,title,image,width,height,view:[0,0,width,height],url:company,source:'C109 企业摊位图'};
  }
  return {group,title,image:'./dine-'+key+'.svg',width:800,height:500,view:[0,0,800,500],
    url:notes+({east:10,west:15,garden:16})[key],source:'C109 场刊 · 区域示意'};
}
export function pinData(i){
  const pin=diningPins[i],key=planKey(i);
  if(!pin.type)return {...pin,...foodPoints[i]};
  if(pin.type==='catering'){
    const [,x,y]=zones[pin.number];
    return {...pin,x,y,ax:x,ay:y};
  }
  const {width,height,markers}=LAYOUTS[key];
  const [l,t,r,b]=markers.find(m=>m.label===pin.number).bbox;
  const [u,v]=offsets[pin.number];
  return {...pin,x:(l+r)*width/2,y:(t+b)*height/2,ax:u*width,ay:v*height,
    box:[l*width,t*height,(r-l)*width,(b-t)*height]};
}

const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function createFoodMap(root){
  root.innerHTML='<div class="dine-view" tabindex="0" aria-label="餐饮地图，方向键平移，加减键缩放，Home 复位">'+
    '<img draggable="false" alt=""><svg aria-hidden="true"></svg><div class="dine-markers"></div></div>'+
    '<div class="dine-caption"><span></span><a target="_blank" rel="noopener noreferrer"></a><div>'+
    [['minus','缩小'],['plus','放大'],['reset','复位']].map(([k,t])=>'<button data-dine-zoom="'+k+'" aria-label="'+t+'餐饮地图">'+icon(k)+'</button>').join('')+'</div></div>';
  const view=root.firstChild,img=view.firstChild,lines=img.nextSibling,layer=view.lastChild;
  const caption=root.lastChild,source=caption.querySelector('a');
  let plan,pins=[],active,signature='',zoom=1,cx,cy,scale,frame;
  function reset(){
    const [x,y,w,h]=plan.view;
    zoom=1;cx=x+w/2;cy=y+h/2;paint();
  }
  function paint(){
    const w=view.clientWidth,h=view.clientHeight;
    if(!plan||!w||!h)return;
    const [,,vw,vh]=plan.view;
    const fit=Math.min((w-20)/vw,(h-20)/vh);
    scale=fit*zoom;
    const shops=plan.group==='shops',area=plan.group==='zones';
    const compact=area?scale<.63:pins.length>1&&(w<490||h<310||pins.length>8&&w<760);
    const minW=Math.min(w*.36/scale,plan.width/2),minH=Math.min(h*.36/scale,plan.height/2);
    cx=clamp(cx,minW,plan.width-minW);cy=clamp(cy,minH,plan.height-minH);
    const left=w/2-cx*scale,top=h/2-cy*scale;
    img.style.transform='translate('+left+'px,'+top+'px) scale('+scale+')';
    view.classList.toggle('dine-compact',compact);
    view.classList.toggle('dine-tiny',w<340||h<215);
    const occupied=[],output=[];
    const projected=pins.map(p=>({...p,X:left+p.x*scale,Y:top+p.y*scale,selected:p.i===active}));
    // Select the active label first. Keep labels screen-sized while zooming.
    for(const p of projected.sort((a,b)=>Number(b.selected)-Number(a.selected))){
      const {X,Y,el,selected}=p;
      el.hidden=X<0||Y<0||X>w||Y>h;
      el.setAttribute('aria-pressed',selected);
      if(el.hidden)continue;
      const half=el.offsetWidth/2+4,gap=el.offsetHeight/2+4;
      const len=Math.hypot(p.ax-p.x,p.ay-p.y)||1;
      const ratio=Math.min(scale,(compact?48:98)/len);
      // On wide screens put the east-wall labels in the free margin,
      // leaving adjacent booth numbers and the restroom signs visible.
      const edge=plan.group==='booths'&&['2915','2916'].includes(p.number)&&w-X>half*2+55;
      const a=clamp(edge?X+half+53:X+(p.ax-p.x)*ratio,half,w-half);
      const b=clamp(Y+(edge?(p.number==='2915'?25:-25):(p.ay-p.y)*ratio),gap,h-gap);
      let ax=a,ay=b;
      const conflict=(x,y)=>occupied.some(o=>Math.abs(x-o.x)<half+o.half&&Math.abs(y-o.y)<gap+o.gap);
      if(conflict(ax,ay)){
        let best=Infinity;
        for(const dy of [0,1,-1,2,-2,3,-3])for(const dx of [0,1,-1,2,-2]){
          const u=clamp(a+dx*half*2,half,w-half),v=clamp(b+dy*gap*2,gap,h-gap);
          const dist=Math.hypot(u-a,v-b);
          if(dist<best&&!conflict(u,v)){best=dist;ax=u;ay=v}
        }
      }
      occupied.push({x:ax,y:ay,half,gap});
      el.style.left=ax+'px';el.style.top=ay+'px';
      if(area)continue;
      let shape='';
      if(p.box){
        const [x,y,bw,bh]=p.box;
        shape='<rect x="'+(left+x*scale-1)+'" y="'+(top+y*scale-1)+'" width="'+(bw*scale+2)+'" height="'+(bh*scale+2)+'" rx="3" fill-opacity=".20" stroke-width="'+(selected?3:1.6)+'"/>';
      }
      const line='M'+X+' '+Y+'L'+ax+' '+ay;
      output.push('<g stroke="'+p.color+'" fill="'+p.color+'">'+shape+'<path d="'+line+'" stroke="white" stroke-width="4"/><path d="'+line+'" stroke-width="2"/>'+
        '<circle cx="'+X+'" cy="'+Y+'" r="'+(selected?6:4)+'" stroke="#fff" stroke-width="2"/></g>');
    }
    lines.innerHTML=output.reverse().join('');
    caption.querySelector('[data-dine-zoom=minus]').disabled=zoom<=(shops ? .45 : 1);
    caption.querySelector('[data-dine-zoom=plus]').disabled=zoom>=5;
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)};
  new ResizeObserver(schedule).observe(view);
  function magnify(factor,x=0,y=0){
    if(!scale)return;
    const next=clamp(zoom*factor,plan.group==='shops' ? .45 : 1,5);
    const change=(1-zoom/next)/scale;
    cx+=x*change;cy+=y*change;zoom=next;paint();
  }
  function stepZoom(factor){
    const pin=pins.find(p=>p.i===active);
    if(pin&&factor>1){cx=pin.x;cy=pin.y}
    if(factor<1&&zoom>1&&zoom*factor<=1){reset();return}
    magnify(factor);
  }
  caption.addEventListener('click',e=>{
    const op=e.target.closest('button')?.dataset.dineZoom;
    if(op==='reset')reset();
    else if(op)stepZoom(op==='plus'?1.4:1/1.4);
  });
  view.addEventListener('wheel',e=>{
    e.preventDefault();
    const r=view.getBoundingClientRect();
    magnify(Math.exp(-clamp(e.deltaY,-160,160)*.0026),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  view.addEventListener('keydown',e=>{
    if(e.key==='Home')reset();
    else if(['+','=','-'].includes(e.key))stepZoom(e.key==='-'?1/1.4:1.4);
    else{
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta)return;
      cx+=delta[0]*48/scale;cy+=delta[1]*48/scale;paint();
    }
    e.preventDefault();
  });
  // Dialog close/reopen starts from the complete plan, not a previous pan.
  root.closest('dialog').addEventListener('close',()=>{signature=''});
  const touches=new Map();
  function gesture(){
    const [a,b]=touches.values();
    return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1];
  }
  view.addEventListener('pointerdown',e=>{
    if(e.button||e.target.closest('button'))return;
    touches.set(e.pointerId,[e.clientX,e.clientY]);view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId))return;
    const [x,y,d]=gesture();touches.set(e.pointerId,[e.clientX,e.clientY]);
    const [u,v,n]=gesture(),r=view.getBoundingClientRect();
    cx-=(u-x)/scale;cy-=(v-y)/scale;
    magnify(n/d,u-r.left-r.width/2,v-r.top-r.height/2);
  });
  for(const key of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(key,e=>touches.delete(e.pointerId));
  return (key,list,selected)=>{
    active=selected;
    const next=key+'|'+list.map(p=>p.index).join(',');
    if(next!==signature){
      signature=next;
      plan=mapData(key);root.dataset.plan=plan.group;
      img.width=plan.width;img.height=plan.height;img.src=plan.image;img.alt=plan.title+' · '+plan.source;
      source.href=plan.url;source.innerHTML=plan.source+icon('link');
      layer.replaceChildren();
      pins=list.map(({index:i})=>{
        const p=pinData(i),color=p.closed?'#596a81':foodColors[p.type]||'#00765d';
        const el=document.createElement('button');
        el.dataset.focusShop=i;el.style.setProperty('--pin',color);
        el.title=p.name;el.setAttribute('aria-label','定位 '+p.number+' '+p.short);
        el.innerHTML='<b>'+p.number+'</b><span>'+html(p.short)+'</span>';
        layer.append(el);
        return {...p,i,el,color};
      });
      reset();
    }
    const target=pins.find(p=>p.i===active);
    if(target&&scale&&(Math.abs(target.x-cx)*scale>view.clientWidth/2-24||Math.abs(target.y-cy)*scale>view.clientHeight/2-24)){
      cx=target.x;cy=target.y;
    }
    caption.firstChild.textContent=target?target.number+' · '+target.short:
      plan.group==='zones'?'橙色虚线标示餐饮区域':plan.group==='shops'?'编号对应楼层图 · 灰色休业':'紫色售卖 · 玫红赠品';
    paint();
  };
}
