import {byKey} from './guide.js';
import {diagramHeight,sketch,shapeFor,miniLine,purposes} from './formation.js';
import {$,html} from './ui.js';
import {queueOrder} from './forecast.js';

let source=[],rows=[],active='',viewport,frame=0,enabled=false;
export function queueMarkers(list){
  source=list||[];
  rows=source.filter(r=>r.enterprise||r.queue.listed).sort(queueOrder);
  enabled=!!list;
  $('queue-map').hidden=!enabled;
  if(!enabled)$('queue-map').replaceChildren();
  draw();
}
export function focusPin(key){
  active=key;
  $('plan-pin').classList.toggle('queue-selected',enabled&&!!key);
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
    const picked=byKey.get(active);
    const pool=picked&&!rows.includes(picked)&&source[0]?.hall===picked.hall?[picked,...rows]:rows;
    const candidates=pool.map(r=>({r,x:r.x*ww+dx,y:r.y*hh+dy,selected:r.key===active}))
      .filter(b=>b.x>0&&b.y>0&&b.x<w&&b.y<h)
      .sort((a,b)=>Number(b.selected)-Number(a.selected));
    const limit=Math.min(22,Math.max(4,Math.floor(w*h/22000)));
    for(const {r,x,y,selected} of candidates){
      const kind=r.enterprise?'rule':r.queue.kind;
      const k=' data-kind="'+kind+'"';
      const label=r.label,desc=label+' '+r.name+' · '+shapeFor(r)+' · '+purposes(r);
      const css='left:'+x+'px;top:'+y+'px';
      const attrs=k+' data-queue-key="'+html(r.key)+'" title="'+html(desc)+'" aria-label="'+html(desc)+'"';
      const busy=(a,b,width,height)=>placed.some(p=>Math.abs(p.u-a)<(width+p.width)/2+5&&Math.abs(p.v-b)<(height+p.height)/2+5);
      if(selected){
        const width=Math.min(w-20,compact?222:284),body=sketch(r);
        const height=Math.ceil((width-20)*diagramHeight(r)/288)+46;
        // Prefer unused space around the selected booth, especially the apron of wall booths.
        const gap=Math.min(66,Math.max(16,(r.bbox[3]-r.bbox[1])*hh/2))+14;
        const across=Math.min(100,Math.max(16,(r.bbox[2]-r.bbox[0])*ww/2))+14;
        const slots=[[x,y-height-gap],[x,y+gap],[x+across+width/2,y-height/2],[x-across-width/2,y-height/2]];
        const proposals=slots.map(([cx,cy])=>{
          const u=Math.max(width/2+6,Math.min(w-width/2-6,cx));
          const v=Math.max(6,Math.min(h-height-6,cy));
          let cost=Math.hypot(cx-u,cy-v);
          if(u+width/2>w-47&&v+height>h-120)cost+=180;
          for(const p of candidates)if(Math.abs(p.x-u)<width/2+12&&Math.abs(p.y-v-height/2)<height/2+12)cost+=p.selected?10000:65;
          return {u,v,cost};
        });
        const {u,v}=proposals.sort((a,b)=>a.cost-b.cost)[0];
        placed.push({u,v:v+height/2,width,height});
        lines+='<path d="M'+x+' '+y+' L'+u+' '+(v+height/2)+'"'+k+'/>';
        dots+='<button class="q-dot current" style="'+css+'"'+attrs+'></button>';
        buttons+='<button class="flow-map" style="left:'+(u-width/2)+'px;top:'+v+'px;width:'+width+'px"'+attrs+'><span><b>'+html(r.label)+'</b> '+shapeFor(r)+'<small>队形示意</small></span>'+body+'</button>';
        continue;
      }
      if(busy(x,y,22,22))continue;
      const pinWidth=(compact?74:96)+Math.max(0,label.length-5)*7;
      const pinHeight=45;
      let winner=null;
      const dist=Math.max(26,Math.min(60,(r.bbox[3]-r.bbox[1])*hh/2+15))+pinHeight/2;
      const offsets=[[0,-1],[0,1],[.65,-.63],[-.65,-.63],[.65,.63],[-.65,.63],[.87,0],[-.87,0],[0,-1.75],[0,1.75]];
      if(!selected&&x>w*.74)offsets.unshift([-.94,0],[-.9,-.57],[-.9,.57]);
      if(!selected&&x<w*.26)offsets.unshift([.94,0],[.9,-.57],[.9,.57]);
      if(placed.length<limit)for(const [sx,sy] of offsets){
        const u=Math.max(pinWidth/2+4,Math.min(w-pinWidth/2-4,x+sx*pinWidth));
        const v=y+sy*dist;
        if(v<pinHeight/2+4||v>h-pinHeight/2-4||busy(u,v,pinWidth,pinHeight)||u+pinWidth/2>w-44&&v+pinHeight/2>h-120)continue;
        if(candidates.some(p=>{
          const protect=p.selected||p.r.queue.level===3;
          if((selected||r.queue.level===3)&&!protect)return false;
          return (protect&&Math.hypot(p.x-u,p.y-v)<36)||(Math.abs(p.x-u)<pinWidth/2+4&&Math.abs(p.y-v)<pinHeight/2+5);
        }))continue;
        winner={u,v,width:pinWidth,height:pinHeight};break;
      }
      dots+='<button class="q-dot'+(selected?' current':'')+'" style="'+css+'"'+attrs+(winner?' aria-hidden="true" tabindex="-1"':'')+'></button>';
      if(!winner)continue;
      const {u,v}=winner;placed.push(winner);
      lines+='<path d="M'+x+' '+y+' L'+u+' '+v+'"'+k+'/>';
      const brief=r.enterprise?(shapeFor(r)==='按目的分流'?'分流':purposes(r)):r.queue.title;
      buttons+='<button class="q-pin line-pin" style="left:'+u+'px;top:'+v+'px;width:'+pinWidth+'px;height:'+pinHeight+'px"'+attrs+'><span>'+html(label)+(compact?'':' · '+html((r.enterprise?brief:r.queue.level===3?'长队':r.queue.fans?'50万+':r.queue.level===2?'关注':'记录')))+'</span>'+miniLine(r)+'</button>';

    }
    $('queue-map').innerHTML='<svg class="q-lines" width="'+w+'" height="'+h+'">'+lines+'</svg>'+dots+buttons;
  });
}

