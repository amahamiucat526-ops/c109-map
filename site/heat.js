import {weightsButton} from './score-editor.js';
import {$,html,icon} from './ui.js';
import {rankOrder} from './guide.js';
import {MAX_HEAT,HOT_HEAT,heatBands} from './scoring.js';
export const band=s=>s==null?'unknown':heatBands.find(b=>s>=b.min)?.id||'low';
const title={...Object.fromEntries(heatBands.map(b=>[b.id,b.title])),unknown:'暂无数据'};
export const heatLabel=(r,words=false)=>r.score==null?'':'<span class="heat-score" data-band="'+band(r.score)+'" title="当前热度 '+(r.scoreRaw??r.score).toFixed(2)+' / '+MAX_HEAT+'">'+icon('flame')+r.score+(words?' <small>'+title[band(r.score)]+'</small>':'')+'</span>';
let ranked=[],selected='',full=false,frame=0;
export function hotList(area,rows,range){
  if(range==='unknown')return '<div class="heat-description"><h3>暂无数据 <small>'+rows.length+' 摊</small></h3><p>当前权重下缺少可比数据，灰色不代表低人气。</p>'+weightsButton(area.id)+
    rows.slice(0,30).map(r=>'<button class="hot-link" data-record="'+html(r.key)+'"><span>'+html(r.label)+'　'+html(r.name)+'</span></button>').join('')+'</div>';
  const measured=rows.filter(r=>r.score!=null).sort(rankOrder);
  return '<div class="heat-description"><h3>'+(range?title[range]+' · '+rows.length+' 摊':'本馆热度 <small>'+measured.length+' / '+rows.length+' 有记录</small>')+'</h3>'+
    '<p>满分 '+MAX_HEAT+'。按分数段筛选，放大看更多摊位。</p>'+weightsButton(area.id)+
    measured.slice(0,12).map((r,i)=>'<button class="hot-link" data-record="'+html(r.key)+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+html(r.label)+'　'+html(r.name)+'</span>'+heatLabel(r)+'</button>').join('')+
    (measured.length?'<button class="more-heat" data-rank-hall="'+area.id+'">完整排行 '+icon('arrow')+'</button>':'<p>当前范围缺少可比数据。</p>')+'</div>';
}
export function heatLayer(list,mode,target=''){
  selected=target;
  full=mode==='heat';
  ranked=list?list.filter(r=>!r.enterprise&&r.score!=null&&(full||r.score>=HOT_HEAT)).sort(rankOrder):[];
  $('heat-map').hidden=!ranked.length;
  $('heat-scale').hidden=!full;
  if(!ranked.length)$('heat-map').replaceChildren();
  schedule();
}
export function heatFocus(key){selected=key;schedule()}
// Use the same plan-to-stage projection as the SVG instead of its
// axis-aligned bounding rectangle, which changes when the plan is turned.
let toStage;
export function heatBounds(project){toStage=project;schedule()}
function schedule(){
  if(frame||!ranked.length)return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    const stage=$('plan-stage').getBoundingClientRect();
    const {width:w,height:h}=stage;
    if(!toStage||!ranked.length||!w||!h)return;
    const used=[],small=w<600;
    const pin=$('plan-pin');
    const bounds=pin.hidden?null:pin.getBoundingClientRect();
    const box=stage;
    const max=full?Math.max(7,Math.min(74,Math.floor(w*h/(small?7200:9800)))):small?4:9;
    let tags='',lines='';
    const project=r=>({r,...toStage(r)});
    const points=ranked.map(project).filter(p=>p.x>=1&&p.y>=0&&p.x<w&&p.y<h);
    const target=points.find(p=>p.r.key===selected);
    for(const {r,x,y} of points){
      if(used.length>=max)break;
      if(selected===r.key)continue;
      const pad=(full?(small?26:30):24)+(r.score===MAX_HEAT?4:0),half=full?12:10;
      const mk=band(r.score);
      let spot=null;
      const step=half+9;
      for(const [a,b] of [[0,-1],[0,1],[1.29,0],[-1.29,0],[1,-1],[-1,-1],[1,1],[-1,1]]){
        const u=x+pad*a,v=y+step*b;
        if(u<pad+2||v<half+2||u>w-pad-2||v>h-half-4||u>w-42-pad&&v>h-125)continue;
        if(bounds&&u+pad+5>bounds.left-box.left&&u-pad-5<bounds.right-box.left&&v+half+5>bounds.top-box.top&&v-half-10<bounds.bottom-box.top)continue;
        if(used.some(o=>Math.abs(o.u-u)<pad+o.pad+6&&Math.abs(o.v-v)<half*2+6||
          Math.abs(o.x-u)<pad+3&&Math.abs(o.y-v)<half+3||Math.hypot(o.x-x,o.y-y)<(full?20:42)))continue;
        if(target&&Math.abs(target.x-u)<74&&v>target.y-80&&v<target.y+26)continue;
        spot={u,v,x,y,pad};break;
      }
      if(!spot)continue;
      used.push(spot);
      const {u,v}=spot;
      const pk=' data-band="'+mk+'"';
      const tip=r.label+' '+r.name+' · 热度 '+r.score;
      lines+='<g'+pk+'><path d="M'+x+' '+y+'L'+u+' '+v+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(full?4:3)+'"/></g>';
      tags+='<button class="heat-pin"'+pk+' data-record="'+html(r.key)+'" style="left:'+u+'px;top:'+v+'px" aria-label="'+html(tip)+'" title="'+html(tip)+'">'+icon('flame')+r.score+'</button>';
    }
    $('heat-map').innerHTML='<svg class="heat-lines" width="'+w+'" height="'+h+'">'+lines+'</svg>'+tags;
  });
}
