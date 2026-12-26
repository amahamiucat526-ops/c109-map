import {diningPins} from './shop-layer.js';
import {eventFood,eventStops} from './event-food.js';
import {records,selected,fold,planTrip,user,withdrawn} from './guide.js';
import {visitSegments} from './itinerary.js';
import {frames,placement,facing} from './booth-model.js';
import {exhibitionFront} from './expo-model.js';
import {sitePoint} from './architecture.js';
import {LAYOUTS} from './atlas.js';
import {navigatorFor} from './wayfinding.js';

const $=id=>document.getElementById(id);
const levels=y=>[0,7,12,17].indexOf(Math.round(y))+1+'F';
const guideText='模型内步行预览 · 当天入场请按票种和现场指引';
const group=[0,5,3,1,2,4,7,8,6,14];
const more=[
  ['东 1 馆','1F',744,783],['东 3 馆','1F',543,782],['东 8 馆','1F',413,775],
  ['西 1 馆','1F',1008,685],['西 2 馆','1F',1108,683],['西 3 馆','4F',1008,686],
  ['西 4 馆','4F',1059,640],['南 1 馆','1F',1154,481],['南 2 馆','1F',1154,403],
  ['南 4 馆','4F',1154,403],['屋顶展示场','4F',1140,690]
];
// Walk to the public side of a counter, not its solid centre.
export function boothGoal(r){
  const id=r.hall,m=r.marker,list=LAYOUTS[id].markers,i=list.indexOf(m);
  const [u,v,turn]=frames[id[0]==='e'?'east':id[0]==='w'?'west':'south'];
  const box=placement(id,m),front=r.enterprise?exhibitionFront(m,box):null;
  const {x,z}=front||box,yaw=front?.yaw??facing(id,m,list[i-1],list[i+1]);
  const p=sitePoint(u,v,r.enterprise?17:0);
  p.x+=x*Math.cos(turn)+z*Math.sin(turn);
  p.z+=z*Math.cos(turn)-x*Math.sin(turn);
  const face=p.clone(),d=(front?front.D/2:0)+1.52;
  p.x+=d*Math.sin(turn+yaw);p.z+=d*Math.cos(turn+yaw);
  return {name:r.label+' · '+r.name,sub:r.area.name+' · '+(r.enterprise?'4F':'1F'),p,face,radius:front?6:2.6};
}

function savedGoals(){
  const saved=selected(),trip=planTrip(saved);
  const goals=trip.map((r,i)=>{
    const goal=boothGoal(r);
    goal.name=String(i+1).padStart(2,'0')+'　'+goal.name;
    return goal;
  });
  for(const {start,visit} of visitSegments(trip)){
    if(visit>1)goals[start].sub='返回'+goals[start].sub;
  }
  // Keep completed stops available for a return trip, outside the numbered route.
  for(const r of saved)if(user.visited[r.key]&&!withdrawn(r)){
    const goal=boothGoal(r);
    goal.sub='已去 · '+goal.sub;
    goals.push(goal);
  }
  return goals;
}

export function makeDirections(nav,spots,foot,begin){
  const modal=$('destinations'),q=$('dest-query'),list=$('dest-list'),hint=$('dest-message');
  const tabs=[...$('dest-tabs').children],solve=navigatorFor(nav);
  const places=[...spots,...more].map(([name,f,x,z,h,tx,tz,ty],i)=>({
    name,sub:f,p:sitePoint(x,z,h==null?f==='1F'?0:17:h-1.66),
    face:tx==null?null:sitePoint(tx,tz,ty),category:i>=spots.length-diningPins.length&&i<spots.length?2:i>=15&&i<=17?3:1,
    linked:!['7F','8F'].includes(f)&&name!=='南馆便当',radius:5
  }));
  for(const [i,d] of eventFood.entries()){
    const dest=places[spots.length-eventStops.length+i];
    dest.tags=d.name+d.kind+(d.hall||'临时餐摊')+d.number;
    dest.sub=(d.hall||'餐摊')+' · '+dest.sub;
  }
  let tab=0;
  function route(dest,auto=true){
    if(!dest.linked&&dest.linked!==undefined)return;
    const pts=solve(foot,dest.p,dest.radius);
    if(!pts){
      hint.textContent=foot.y>19?'高层电梯未接通，请先从漫游起点切换到展馆。':'未找到连通的步道。请先回到通道或切换至邻近的漫游起点。';
      return;
    }
    if(modal.open)modal.close();
    begin(navigationTrack(pts,dest),auto);
    return true;
  }
  function render(){
    hint.textContent=guideText;
    const val=fold(q.value);
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(!val&&tab===i)));
    const items=val?places.filter(d=>d.linked&&fold(d.name+d.sub+(d.tags||"")).includes(val)):
      tab===0?group.map(i=>places[i]):tab===4?savedGoals():places.filter(d=>d.category===tab&&d.linked);
    if(val){
      const matches=records.filter(r=>r.search.includes(val)||fold(r.area.name+r.label).includes(val));
      const exact=r=>fold(r.label)===val||fold(r.name)===val;
      matches.sort((a,b)=>Number(exact(b))-Number(exact(a)));
      const exactFood=new Set(items.filter(d=>d.tags).map(d=>d.name.split(' · ')[0]));
      items.push(...matches.filter(r=>!exactFood.has(r.label)).slice(0,45).map(boothGoal));
    }
    if(!val&&tab===2)items.sort((a,b)=>Number(!!b.tags)-Number(!!a.tags));
    list.replaceChildren();
    for(const dest of items){
      const el=document.createElement('button'),chip=document.createElement('small'),label=document.createElement('span');
      chip.textContent=dest.sub;label.textContent=dest.name;
      el.append(chip,label);el.title=dest.name;el.onclick=()=>route(dest);
      list.append(el);
    }
    if(!items.length)list.textContent=!val&&tab===4?'还没有收藏摊位':'没有匹配项，可尝试摊位号或名称。';
    list.scrollTop=0;
  }
  tabs.forEach((b,i)=>b.onclick=()=>{tab=i;q.value='';render()});
  q.oninput=render;
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)list.firstElementChild?.click()};
  $('dest-close').onclick=()=>modal.close();
  return {choose(){q.value='';tab=0;render();modal.showModal();q.focus()},
    guide:i=>route(places[i]),route,
    navigate(target){
      const dest=typeof target==='number'?places[spots.length-eventStops.length+target]:boothGoal(target);
      if(!route(dest)){
        const text=hint.textContent;
        tab=0;q.value='';render();modal.showModal();hint.textContent=text;
      }
    }
  };
}

export function navigationTrack(pts,dest){
  let length=0;
  const points=pts.map((p,i)=>{
    if(i)length+=p.distanceTo(pts[i-1]);
    return {p,d:length};
  });
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],dy=b.p.y-a.p.y;
    if(Math.abs(dy)>1){
      a.action=(dy>0?'上行至 ':'下行至 ')+levels(b.p.y);
      a.until=b.d;
    }else if(i){
      const u=a.p.clone().sub(pts[i-1]),v=b.p.clone().sub(a.p);
      const turn=Math.atan2(u.x*v.z-u.z*v.x,u.x*v.x+u.z*v.z);
      if(Math.abs(turn)>.61&&v.length()>2.5)a.action=Math.abs(turn)>2.67?'掉头':turn>0?'右转':'左转';
    }
  }
  function sample(d){
    if(d<=0)return pts[0].clone();
    if(d>=length)return pts.at(-1).clone();
    const i=points.findIndex(o=>o.d>=d),a=points[i-1],b=points[i];
    return a.p.clone().lerp(b.p,(d-a.d)/(b.d-a.d));
  }
  function project(p){
    if(pts.length===1)return {along:0,error:p.distanceTo(pts[0])};
    let dist=Infinity,along=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],v=b.p.clone().sub(a.p);
      const t=Math.min(1,Math.max(0,p.clone().sub(a.p).dot(v)/v.lengthSq()));
      const d=p.distanceToSquared(v.multiplyScalar(t).add(a.p));
      if(d<dist){dist=d;along=a.d+t*(b.d-a.d)}
    }
    return {along,error:Math.sqrt(dist)};
  }
  return {points,length,sample,project,dest};
}
