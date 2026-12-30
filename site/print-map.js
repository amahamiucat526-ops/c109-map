import {LAYOUTS} from './atlas.js';
import {aislePath} from './aisle-route.js';

// All coordinates below are print points, independent of the export resolution.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const font='-apple-system,BlinkMacSystemFont,"Helvetica Neue","PingFang SC",sans-serif';
function baseImage(plan){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(Error('摊位底图加载失败，请检查网络后重试。'));
    img.src=new URL(plan.image,import.meta.url).href;
  });
}
function backdrop(ctx,img,box,map,mono){
  const {x,y,w,h}=box;
  // Use a bounded bitmap and make the conversion explicitly. Safari versions
  // without canvas filters must still print a neutral black-and-white floor plan.
  const scale=Math.min(4,Math.max(2,ctx.getTransform().a));
  const layer=document.createElement('canvas');
  layer.width=Math.ceil(w*scale);layer.height=Math.ceil(h*scale);
  const c=layer.getContext('2d',{willReadFrequently:true});
  c.fillStyle='white'; c.fillRect(0,0,layer.width,layer.height);
  c.imageSmoothingQuality='high';
  c.drawImage(img,(map.x-x)*scale,(map.y-y)*scale,map.w*scale,map.h*scale);
  const data=c.getImageData(0,0,layer.width,layer.height),p=data.data;
  for(let i=0;i<p.length;i+=4){
    const grey=(p[i]*54+p[i+1]*183+p[i+2]*19)/256;
    // Reduce broad areas of pale ink but retain small booth numbers.
    const tone=grey>176 ? 176+(grey-176)*1.24 : grey;
    if(mono)p[i]=p[i+1]=p[i+2]=tone;
    else for(let j=i;j<i+3;j++)p[j]=tone*.65+p[j]*.35;
  }
  c.putImageData(data,0,0);
  ctx.drawImage(layer,x,y,w,h);
  layer.width=layer.height=1;
}

function pointDistance(p,a,b){
  const x=b.x-a.x,y=b.y-a.y;
  const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
const turn=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
const crosses=(a,b,c,d)=>turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0;

// Spread close a/b seats outward first. Penalize covering a selected table,
// crossing another pointer, or obscuring part of the suggested aisle path.
function position(pins,segments,box){
  for(const pin of pins){
    pin.dx=pin.dy=0;
    for(const other of pins)if(pin!==other){
      const a=pin.x-other.x,b=pin.y-other.y;
      const weight=1/(a*a+b*b+1);
      pin.dx+=a*weight; pin.dy+=b*weight;
    }
  }
  const power=p=>Math.hypot(p.dx,p.dy);
  const order=[...pins].sort((a,b)=>power(b)-power(a));
  // A refinement pass lets the first labels make room for later neighbours.
  for(const p of order.concat(order)){
    const rad=p.rad,margin=rad+2;
    const angle=power(p)>.02?Math.atan2(p.dy,p.dx):-Math.PI/4;
    let best=Infinity;
    for(let radius=rad+8;radius<160;radius+=7){
      if(radius>best)break;
      for(let step=0;step<24;step++){
        const a=angle+step*Math.PI/12;
        const b={x:p.x+Math.cos(a)*radius,y:p.y+Math.sin(a)*radius};
        if(b.x<box.x+margin||b.x>box.x+box.w-margin||b.y<box.y+margin||b.y>box.y+box.h-margin)continue;
        let cost=radius+6*(1-Math.cos(a-angle));
        for(const other of pins){
          if(other.bounds){
            const {l,t,r,b:bottom}=other.bounds;
            if(b.x>l-rad&&b.x<r+rad&&b.y>t-rad&&b.y<bottom+rad)cost+=other===p?140:70;
          }
          if(other===p)continue;
          if(Math.hypot(b.x-other.x,b.y-other.y)<rad+4)cost+=500;
          if(pointDistance(other,p,b)<2)cost+=38;
        }
        for(const o of pins)if(o!==p&&o.badge){
          if(Math.max(Math.abs(b.x-o.badge.x),Math.abs(b.y-o.badge.y))<o.rad+rad+2)cost+=9000;
          if(pointDistance(b,o,o.badge)<rad+2||pointDistance(o.badge,p,b)<o.rad+2)cost+=950;
          if(crosses(p,b,o,o.badge))cost+=100;
        }
        if(cost>=best)continue;
        if(segments.some(([a,z])=>pointDistance(b,a,z)<rad+1))cost+=12;
        if(cost<best){best=cost;p.badge=b}
      }
    }
  }
}
function drawPins(ctx,pins,ink){
  ctx.lineCap='round';
  for(const p of pins){
    const b=p.badge;
    if(p.r.enterprise){
      const {l,t,r,b:bottom}=p.bounds;
      ctx.strokeStyle=ink;ctx.lineWidth=1.25;
      ctx.strokeRect(l,t,r-l,bottom-t);
      // Terminate the leader on the outline, not over a company's name.
      const u=b.x-p.x,v=b.y-p.y;
      const f=Math.min((r-l)/(2*Math.abs(u)),(bottom-t)/(2*Math.abs(v)));
      if(f<1){p.x+=u*f;p.y+=v*f}
    }
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(b.x,b.y);
    ctx.lineWidth=2.5;ctx.strokeStyle='#fff';ctx.stroke();
    ctx.lineWidth=1;ctx.strokeStyle=ink;ctx.stroke();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const {x,y,n,done,must,badge,rad} of pins){
    ctx.beginPath();ctx.arc(x,y,1.75,0,2*Math.PI);
    ctx.lineWidth=.8;ctx.strokeStyle='#fff';ctx.stroke();ctx.fillStyle=ink;ctx.fill();
    ctx.beginPath();
    if(must&&!done)ctx.rect(badge.x-rad,badge.y-rad,rad*2,rad*2);
    else ctx.arc(badge.x,badge.y,rad,0,Math.PI*2);
    ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();
    ctx.fillStyle=done?'#fff':ink;ctx.fill();
    ctx.lineWidth=1.25;ctx.strokeStyle=ink;ctx.stroke();
    ctx.font='700 9.5px '+font;
    ctx.fillStyle=done?ink:'#fff';ctx.fillText(String(n),badge.x,badge.y+.45,rad*2-3);
  }
}

function panel(ctx,img,box,map,entries,routes,mono){
  ctx.save();
  ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
  backdrop(ctx,img,box,map,mono);
  const transform=([x,y])=>({x:map.x+x*map.w,y:map.y+y*map.h});
  const segments=[];
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const path of routes){
    const pts=path.map(transform);
    ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++){
      ctx.lineTo(pts[i].x,pts[i].y);
      segments.push([pts[i-1],pts[i]]);
    }
    ctx.setLineDash([]);ctx.strokeStyle='#fff';ctx.lineWidth=3.2;ctx.stroke();
    ctx.setLineDash([3.5,2.2]);ctx.strokeStyle=mono?'#111':'#ae3c10';ctx.lineWidth=1.65;ctx.stroke();
  }
  ctx.setLineDash([]);
  const pins=entries.map(e=>{
    const pin={...e,...transform([e.r.x,e.r.y]),rad:8+Math.max(0,String(e.n).length-2)*2.5};
    const [l,t,r,b]=e.r.marker.bbox;
    if(e.r.enterprise||(r-l)*map.w>14){
      pin.bounds={l:map.x+l*map.w,t:map.y+t*map.h,r:map.x+r*map.w,b:map.y+b*map.h};
    }
    return pin;
  });
  position(pins,segments,box);
  drawPins(ctx,pins,mono?'#111':'#12385a');
  ctx.restore();
}

// Tall west halls and the broad W4 plan leave a margin. Use this for the
// densest groups of selected tables, preserving the orientation of the main map.
function details(ctx,img,space,main,entries,routes,mono){
  const tall=space.h>space.w;
  const factor=entries[0].r.enterprise?2.05:3.1;
  const mw=main.w*factor,mh=main.h*factor;
  const span=k=>Math.max(...entries.map(e=>e.r[k]))-Math.min(...entries.map(e=>e.r[k]));
  const split=span('x')*mw>space.w*.8||span('y')*mh>space.h*.8;
  const w=tall||!split?space.w:(space.w-10)/2,h=(!tall||!split?space.h:(space.h-10)/2)-16;
  let rest=entries;
  for(let i=0;i<(split?2:1)&&rest.length;i++){
    const x=space.x+(!tall?i*(w+10):0),y=space.y+16+(tall?i*(h+26):0);
    const close=(e,c)=>Math.abs(e.r.x-c.r.x)*mw<w*.36&&Math.abs(e.r.y-c.r.y)*mh<h*.36;
    const group=split?rest.map(c=>rest.filter(e=>close(e,c))).sort((a,b)=>b.length-a.length)[0]:rest;
    const mid=key=>{
      const a=group.map(e=>e.r[key]);
      return (Math.max(...a)+Math.min(...a))/2;
    };
    const map={x:x+clamp(w/2-mw*mid('x'),w-mw,0),y:y+clamp(h/2-mh*mid('y'),h-mh,0),w:mw,h:mh};
    const visible=entries.filter(e=>{
      const u=map.x+mw*e.r.x-x,v=map.y+mh*e.r.y-y;
      return u>=1&&u<=w-1&&v>=1&&v<=h-1;
    });
    rest=rest.filter(e=>!visible.includes(e));
    panel(ctx,img,{x,y,w,h},map,visible,routes,mono);
    ctx.lineWidth=.6;ctx.strokeStyle=mono?'#999':'#acc0d1';ctx.strokeRect(x,y,w,h);
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='600 9px '+font;
    ctx.fillStyle=mono?'#333':'#12385a';
    ctx.fillText('局部放大   /   '+group[0].r.label+' 附近',x,y-9,w);
  }
}

// With many adjacent a/b halves there isn't room for twelve legible leaders
// on the full-hall view. Show the crop frame separately from its numbered detail.
function cluster(ctx,img,rect,entries,routes,mono){
  if(entries.length<5||entries[0].r.enterprise)return false;
  const {x,y,w,h}=rect;
  const xs=entries.map(e=>e.r.x),ys=entries.map(e=>e.r.y);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  if(right-left>.14||bottom-top>.14)return false;
  const tall=(right-left)*img.width<(bottom-top)*img.height;
  const slotW=tall?w*.54:w,slotH=tall?h:h*.54;
  const s=Math.min(slotW/img.width,slotH/img.height);
  const mw=img.width*s,mh=img.height*s;
  const overview={x:x+(slotW-mw)/2,y:y+(slotH-mh)/2,w:mw,h:mh};
  const detail={x:x+(tall?slotW+8:1),y:y+(tall?0:slotH+8)+16,w:(tall?w-slotW:w)-10,h:(tall?h:h-slotH)-26};
  const zoom=Math.min(6,detail.w*.74/((right-left)*mw),detail.h*.74/((bottom-top)*mh));
  const u=clamp((left+right)*mw/2-detail.w/(2*zoom),0,mw-detail.w/zoom);
  const v=clamp((top+bottom)*mh/2-detail.h/(2*zoom),0,mh-detail.h/zoom);
  const map={x:detail.x-u*zoom,y:detail.y-v*zoom,w:mw*zoom,h:mh*zoom};
  panel(ctx,img,overview,overview,[],[],mono);
  panel(ctx,img,detail,map,entries,routes,mono);
  ctx.lineWidth=.6;ctx.strokeStyle=mono?'#999':'#acc0d1';
  ctx.strokeRect(detail.x,detail.y,detail.w,detail.h);
  ctx.lineWidth=1.7;ctx.strokeStyle=mono?'#111':'#ae3c10';
  ctx.strokeRect(overview.x+u,overview.y+v,detail.w/zoom,detail.h/zoom);
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='600 9px '+font;
  ctx.fillStyle=mono?'#333':'#12385a';
  ctx.fillText('框选区域放大   /   '+entries[0].r.label+' 附近',detail.x,detail.y-9,detail.w);
  return true;
}

export function legID(a,b){
  if(!a||!b||a.done||b.done||a.n+1!==b.n||a.r.hall!==b.r.hall)return '';
  return a.r.key+'|'+b.r.key;
}
export async function drawHallMap(ctx,rect,entries,{mono=false,hiddenLines=[]}={}){
  if(!entries.length)return;
  const {x,y,w,h}=rect,plan=LAYOUTS[entries[0].r.hall];
  const img=await baseImage(plan);
  const scale=Math.min(w/plan.width,h/plan.height),mw=plan.width*scale,mh=plan.height*scale;
  const below=h-mh>150,beside=w-mw>150;
  const main={x:beside?x:x+(w-mw)/2,y:below?y:y+(h-mh)/2,w:mw,h:mh};
  const routes=[];
  for(let i=1;i<entries.length;i++){
    const a=entries[i-1],b=entries[i];
    const id=legID(a,b);
    if(!id||hiddenLines.includes(id))continue;
    const path=aislePath(a.r,b.r);
    if(path.length>1)routes.push(path);
  }
  ctx.save();
  try{
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.setLineDash([]);
    if(!beside&&!below&&cluster(ctx,img,rect,entries,routes,mono))return;
    panel(ctx,img,beside||below?main:rect,main,entries,routes,mono);
    if(beside||below){
      const extra=beside?{x:x+mw+14,y,w:w-mw-15,h:h-1}:{x:x+1,y:y+mh+14,w:w-2,h:h-mh-15};
      details(ctx,img,extra,main,entries,routes,mono);
    }
  }finally{ctx.restore()}
}
