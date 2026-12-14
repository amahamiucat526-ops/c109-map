// An illustrative orthogonal path in a hall image. Only booth footprints and drawn aisles
// are known. Doors, partitions, queues and one-way changes require on-site confirmation.
import {LAYOUTS} from './atlas.js';
const cache=new Map();
function gridFor(hall) {
  if(cache.has(hall))return cache.get(hall);
  const plan=LAYOUTS[hall],ratio=plan.height/plan.width;
  const w=Math.round(215/Math.sqrt(ratio)),h=Math.round(w*ratio);
  const blocked=new Uint8Array(w*h);
  function obstacle(l,t,r,b){
    for(let y=Math.max(0,Math.floor(t*h));y<Math.min(h,Math.ceil(b*h));y++){
      blocked.fill(1,y*w+Math.max(0,Math.floor(l*w)),y*w+Math.min(w,Math.ceil(r*w)));
    }
  }
  for(const m of plan.markers)obstacle(...m.bbox);
  for(let i=0;i<blocked.length;i++)if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)blocked[i]=1;
  const grid={w,h,blocked};
  cache.set(hall,grid);return grid;
}
function nearest(grid,r){
  const {w,h,blocked}=grid;
  const x=Math.floor(r.x*w),y=Math.floor(r.y*h);
  const [left,top,right,bottom]=r.marker.bbox;
  // In paired rows the opposite side of a table is occupied. Prefer the open long edge.
  const starts=[[Math.floor(left*w)-1,y],[Math.ceil(right*w),y],[x,Math.floor(top*h)-1],[x,Math.ceil(bottom*h)]];
  const ordered=starts.filter(([a,b])=>a>=1&&b>=1&&a<w-1&&b<h-1&&!blocked[b*w+a])
    .sort(([a,b],[c,d])=>Math.hypot(a-x,b-y)-Math.hypot(c-x,d-y));
  if(ordered.length)return ordered[0][1]*w+ordered[0][0];
  for(let k=1;k<12;k++)for(let yy=y-k;yy<=y+k;yy++)for(let xx=x-k;xx<=x+k;xx++){
    if(xx<1||yy<1||xx>=w-1||yy>=h-1||blocked[yy*w+xx])continue;
    return yy*w+xx;
  }
  return null;
}
export function aislePath(first,last){
  if(first.hall!==last.hall)return [];
  const grid=gridFor(first.hall),{w,h,blocked}=grid;
  const a=nearest(grid,first),b=nearest(grid,last);
  if(a==null||b==null||a===b)return [];
  const q=new Int32Array(w*h),prev=new Int32Array(w*h).fill(-1);
  let head=0,tail=1;
  q[0]=a;prev[a]=a;
  while(head<tail&&prev[b]===-1){
    const p=q[head++],step=p-prev[p];
    for(const d of [step,w,-w,1,-1]){
      const i=p+d;
      if(!blocked[i]&&prev[i]===-1){prev[i]=p;q[tail++]=i}
    }
  }
  if(prev[b]===-1)return [];
  const points=[];
  for(let i=b,next=-1;;next=i,i=prev[i]){
    if(i===a||i===b||next-i!==i-prev[i])points.push([(i%w+.5)/w,(Math.floor(i/w)+.5)/h]);
    if(i===a)break;
  }
  return points.reverse();
}
export function trail(trip,hall){
  const entries=trip.map((r,i)=>({r,i})).filter(v=>v.r.hall===hall);
  const paths=[],numbers=[];
  for(const {r,i} of entries){
    const p=trip[i-1];
    if(p&&p.hall===r.hall&&paths.length<80){
      const points=aislePath(p,r);
      if(points.length)paths.push('<polyline points="'+points.map(a=>a.map(n=>Math.round(n*10000)).join(',')).join(' ')+'"/>');
    }
    numbers.push('<i style="left:'+(100*r.x)+'%;top:'+(100*r.y)+'%">'+(i+1)+'</i>');
  }
  return '<svg class="walk-lines" viewBox="0 0 10000 10000" preserveAspectRatio="none">'+paths.join('')+'</svg><div class="walk-numbers">'+numbers.join('')+'</div>';
}
