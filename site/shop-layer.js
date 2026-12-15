import {foodPoints} from './indoor-food.js';
import {eventPins,foodColors} from './event-food.js';
import {dining} from './dining.js';
import {model,shopPixels} from './location.js';

const names=['Mermaid','大吉乌冬','星巴克','松本楼','Eat iT!','Tully’s','PRONTO','7-Eleven','LAWSON','Al Porto',
  'Bay Kitchen','Royal','源ちゃん','C&C 咖喱','香港饮茶','全家','Terrace Royal','LAWSON 南','南馆便当','Food Square'];
export const shopPins=dining.map((shop,i)=>{
  const [x,z]=model(shopPixels[i]),floor=String(shop.level);
  const hours=shop.time.length?shop.time.slice(0,2).join('–'):'当日休业';
  const number=foodPoints[i].code;
  return {id:'shop:'+i,x,z,area:shop.area,floor,number,short:names[i],closed:!shop.time.length,
    name:number+' · '+shop.name,theme:floor+'F · '+hours+' · '+shop.kind};
});

export const diningPins=[...shopPins,...eventPins];

// Each leader starts on the correct floor. Only the callouts move to avoid collisions.
export function drawShops(ctx,pins,project,width,height,boxes,hovered){
  const tiny=width<510||height<360;
  const compact=tiny&&pins.length>6;
  const font=tiny?10:11, h=tiny?19:24;
  ctx.save();
  ctx.font='650 '+font+'px system-ui,sans-serif';
  ctx.textBaseline='middle';
  const list=pins.map(p=>({p,pt:project(p)})).filter(({pt:[x,y]})=>x>=0&&y>=0&&x<=width&&y<=height)
    .sort((a,b)=>a.pt[1]-b.pt[1]);
  const reserve=[{left:width-(tiny?45:73),top:height-(tiny?108:148),right:width,bottom:height},
    {left:0,right:width,top:height-(tiny?14:32),bottom:height}];
  const placed=[];
  for(const {p,pt:[x,y]} of list){
    const hue=p.closed?'#657789':foodColors[p.type]||'#00785d';
    const text=compact||p.type==='vendor'||p.type==='gift'?p.number:p.short;
    const w=Math.ceil(ctx.measureText(text).width)+(tiny?32:40);
    let best=null,cost=Infinity;
    for(let row=0;row<=14;row++){
      if(row*(h+3)>cost)break;
      for(const k of (row?[row,-row]:[0])){
        const top=Math.round(y-h/2+k*(h+3));
        if(top<2||top+h>height-2)continue;
        for(const side of (x<width*.5?[-1,1]:[1,-1]))for(let col=0;col<4;col++){
          const left=Math.max(3,Math.min(width-w-3,Math.round(x+(side===1?10:-10-w)+side*col*(w+4))));
          const right=left+w,bottom=top+h;
          const distance=Math.hypot(Math.max(0,left-x,x-right),Math.abs(top+h/2-y)*1.15);
          if(distance>=cost||[...reserve,...boxes].some(b=>left<b.right+3&&right>b.left-3&&top<b.bottom+2&&bottom>b.top-2))continue;
          best={left,top,right,bottom,id:p.id};cost=distance;
        }
      }
    }
    if(best){placed.push({...best,x,y,w,hue,p,text});boxes.push(best)}
    else boxes.push({left:x-6,top:y-6,right:x+6,bottom:y+6,id:p.id});
    if(best){
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(Math.min(best.right-4,Math.max(best.left+4,x)),best.top+h/2);
      ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke();
      ctx.strokeStyle=hue;ctx.lineWidth=1.2;ctx.stroke();
    }
    ctx.beginPath();ctx.arc(x,y,hovered===p.id?5:3.5,0,Math.PI*2);
    ctx.fillStyle=hue;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke();
  }
  for(const {left,top,right,w,hue,p,text} of placed){
    ctx.beginPath();ctx.roundRect(left,top,w,h,6);
    ctx.fillStyle=hue;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(text,left+(tiny?5:8),top+h/2);
    const band=tiny?20:23;
    ctx.beginPath();ctx.roundRect(right-band-2,top+3,band-1,h-6,3);
    ctx.fillStyle='#ffffff36';ctx.fill();
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(p.floor+'F',right-band/2-2,top+h/2);
    if(p.id===hovered){ctx.strokeStyle='#183954';ctx.beginPath();ctx.roundRect(left-1,top-1,w+2,h+2,7);ctx.stroke()}
  }
  ctx.restore();
}
