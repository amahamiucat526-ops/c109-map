import {$,icon,html} from './ui.js';
import {queueOrder} from './forecast.js';

let rows=[],active='',viewport,frame=0,enabled=false;
export function queueMarkers(list){
  rows=(list||[]).filter(r=>r.queue.listed).sort(queueOrder);
  enabled=!!list;
  $('queue-map').hidden=!enabled;
  if(!enabled)$('queue-map').replaceChildren();
  draw();
}
export function focusPin(key){
  active=key;
  $('plan-pin').classList.toggle('queue-selected',enabled&&rows.some(r=>r.key===key));
  draw();
}
export function movePins(dx,dy,ww,hh,w,h){
  viewport={dx,dy,ww,hh,w,h};draw();
}
function draw(){
  if(!enabled||!viewport||frame)return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    if(!enabled)return;
    const {dx,dy,ww,hh,w,h}=viewport;
    const placed=[],compact=w<550;
    let dots='',buttons='',lines='';
    const candidates=rows.map(r=>({r,x:r.x*ww+dx,y:r.y*hh+dy,selected:r.key===active}))
      .filter(b=>b.x>0&&b.y>0&&b.x<w&&b.y<h)
      .sort((a,b)=>Number(b.selected)-Number(a.selected));
    const limit=Math.min(22,Math.max(4,Math.floor(w*h/22000)));
    for(const {r,x,y,selected} of candidates){
      const kind=r.queue.kind;
      const k=' data-kind="'+kind+'"';
      const label=r.label,desc=label+' '+r.name+' · '+r.queue.title;
      const css='left:'+x+'px;top:'+y+'px';
      const tag=selected||(!compact&&candidates.length<8);
      const pinWidth=(tag?(compact?108:123):compact?63:80)+Math.max(0,label.length-5)*8;
      const pinHeight=tag?40:27;
      let winner=null;
      const busy=(a,b)=>placed.some(p=>Math.abs(p.u-a)<(pinWidth+p.width)/2+5&&Math.abs(p.v-b)<(pinHeight+p.height)/2+5);
      const dist=Math.max(26,Math.min(60,(r.bbox[3]-r.bbox[1])*hh/2+15))+pinHeight/2;
      const offsets=[[0,-1],[0,1],[.65,-.63],[-.65,-.63],[.65,.63],[-.65,.63],[.87,0],[-.87,0],[0,-1.75],[0,1.75]];
      if(!selected&&x>w*.74)offsets.unshift([-.94,0],[-.9,-.57],[-.9,.57]);
      if(!selected&&x<w*.26)offsets.unshift([.94,0],[.9,-.57],[.9,.57]);
      if(placed.length<limit)for(const [sx,sy] of offsets){
        const u=Math.max(pinWidth/2+4,Math.min(w-pinWidth/2-4,x+sx*pinWidth));
        const v=y+sy*dist;
        if(v<pinHeight/2+4||v>h-pinHeight/2-4||busy(u,v)||u+pinWidth/2>w-44&&v+pinHeight/2>h-120)continue;
        if(candidates.some(p=>{
          const protect=p.selected||p.r.queue.level===3;
          if((selected||r.queue.level===3)&&!protect)return false;
          return (protect&&Math.hypot(p.x-u,p.y-v)<36)||(Math.abs(p.x-u)<pinWidth/2+4&&Math.abs(p.y-v)<pinHeight/2+5);
        }))continue;
        winner={u,v,width:pinWidth,height:pinHeight};break;
      }
      const attrs=k+' data-queue-key="'+html(r.key)+'" title="'+html(desc)+'" aria-label="'+html(desc)+'"';
      dots+='<button class="q-dot'+(selected?' current':'')+'" style="'+css+'"'+attrs+(winner?' aria-hidden="true" tabindex="-1"':'')+'></button>';
      if(!winner)continue;
      const {u,v}=winner;placed.push(winner);
      lines+='<path d="M'+x+' '+y+' L'+u+' '+v+'"'+k+'/>';
      buttons+='<button class="q-pin'+(selected?' current':'')+'" style="left:'+u+'px;top:'+v+'px;width:'+pinWidth+'px;height:'+pinHeight+'px"'+attrs+'>'+icon(kind==='note'?'info':'queue')+'<span>'+html(label)+(tag?'<small>'+r.queue.title+'</small>':'')+'</span></button>';
    }
    $('queue-map').innerHTML='<svg class="q-lines" width="'+w+'" height="'+h+'">'+lines+'</svg>'+dots+buttons;
  });
}

