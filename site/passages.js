import {openings} from './routes.js';
import {model} from './location.js';
import {AREAS, SOURCES,isCity} from './venue-data.js';

// Schematic connections. Costs are for choosing a clear sequence of corridors, not distance or time.
const locations = Object.fromEntries(AREAS.map(a=>[a.id, a]));
export const stops = AREAS.filter(a=>!isCity(a)&&a.id!=='garden');
const nodes = new Map();
const edges = new Map();
function node(id,x,z,floor,name){
  nodes.set(id,{id,x,z,floor,name});
  edges.set(id,[]);
}
for(const a of stops) node(a.id,a.x,a.z,a.floor,a.name);
node('east-access',...model([456,121]),'1','东区入口通道');
node('link',...model([426,128]),'1','东7、8馆连接处');
node('east3',...model([394,160]),'1','东3馆前');
node('east2',...model([354,185]),'1','东2馆前');
node('east1',...model([314,210]),'1','东1馆前');
node('galleria',...model([288,220]),'1','东馆中央通道');
node('galleria2',...model([288,220]),'2','东馆连廊口');
node('event',...model([170,286]),'2','活动广场');
node('west-atrium',...model([223,344]),'1','西馆中庭');
node('west-landing',...model([223,344]),'4','西馆中庭上层');
node('west',...model([211,319]),'1','西馆中庭入口');
node('south-plaza',...model([179,308]),'2','南广场楼梯');
node('west-upper',...model([179,308]),'4','西馆上层通道');
node('west-gate',...model([249,353]),'4','西3、4馆前');
node('join1',...model([236,394]),'1','西南连接通道');
node('join4',...model([236,394]),'4','西南连接通道');
node('south1',...model([256,440]),'1','南馆中央通道');
node('south2',...model([229,420]),'2','南馆入口');
node('south4',...model([256,440]),'4','南馆中央通道');
function chain(...ids){
  for(let i=1;i<ids.length;i++){
    const a=ids[i-1],b=ids[i];
    const A=nodes.get(a),B=nodes.get(b);
    const cost=Math.hypot(A.x-B.x,A.z-B.z)+(A.floor===B.floor?0:32)+3;
    edges.get(a).push({id:b,cost});
    edges.get(b).push({id:a,cost});
  }
}
chain('east-access','link');
for(const g of openings.values()){
  node(g.id,g.x,g.z,g.floor,g.name);
  chain(g.id,g.join);
}
chain('east7-outside','e7','link','e8');
chain('link','east3','east2','east1','galleria','galleria2','east-bridge','entrance');
for(const n of [1,2,3])chain('e'+n,'east'+n);
chain('entrance','west','west-atrium');
chain('w1','west-atrium','w2');
chain('west-atrium','join1','south1');
chain('entrance','event','south-bridge','south2');
chain('event','south-plaza','west-upper','west-gate','join4','south4');
chain('w3','west-gate','w4');
chain('west-gate','west-landing','west-atrium');
chain('rooftop','west-gate');
chain('s1','south1','s2');
chain('s3','south4','s4');
chain('south1','south2','south4');
export const links=[
  {label:'Comiket 馆内通行指南',url:'https://harenohi.comiket.co.jp/index.php/beginnersguide/generals/guideonsite/'},
  {label:'南馆各楼层连接图',url:'https://www.bigsight.jp/organizer/facilities/south.html'},SOURCES[1],SOURCES[6],
];
export function passage(from,to){
  const queue=new Set(nodes.keys()), costs={[from]:0},prev={};
  while(queue.size){
    const current=[...queue].sort((a,b)=>(costs[a]??Infinity)-(costs[b]??Infinity))[0];
    queue.delete(current);
    if(current===to)break;
    for(const {id,cost} of edges.get(current)){
      if(costs[current]+cost < (costs[id]??Infinity)){
        costs[id]=costs[current]+cost;
        prev[id]=current;
      }
    }
  }
  const path=[];
  for(let id=to;id;id=prev[id])path.unshift(nodes.get(id));
  const opening=openings.get(from),start=nodes.get(from),end=nodes.get(to);
  const steps=[],markers=[],points=[];
  path.forEach((p,i)=>{
    const before=path[i-1],next=path[i+1];
    const switched=before&&before.floor!==p.floor;
    const hall=locations[p.id];
    const external=i===0||i===path.length-1;
    const level = hall ? ({1:8.3,2:12.3,4:27.6}[p.floor]) : ({1:3.5,2:11,4:23}[p.floor]);
    points.push([p.x,p.z,level]);
    if(external||switched){
      const label=external? (i===0?'从 ':'到 ')+p.name : (Number(p.floor)>Number(before.floor)?'上':'下')+'至 '+p.floor+'F';
      markers.push({...p, level, label,align:i===0?'bottom':'top'});
    }
    if(!i&&opening)steps.push(opening.step);
    else if(external)steps.push((i===0?'从 ':'到达 ')+p.floor+'F '+p.name+(i===0?' 出发':''));
    else if(switched&&[p.id,before.id].includes('west-landing'))steps.push('在西馆中庭按换层指引'+(+p.floor>+before.floor?'上':'下')+'至 '+p.floor+'F。如直达通道关闭，请按现场指示经 2F 绕行。');
    else if(switched)steps.push('在'+before.name+'附近'+(+p.floor>+before.floor?'上':'下')+'至 '+p.floor+'F，前往'+p.name+'。');
    else if(/^east\d$/.test(p.id)&&/^east\d$/.test(before.id))return;
    else if(/^east\d$/.test(p.id))steps.push('沿 1F 东馆中央通道行走，留意沿途馆号。');
    else if(next.floor===p.floor)steps.push('经过 '+p.floor+'F '+p.name);
    else steps.push('前往 '+p.floor+'F '+p.name+'，按换层指引通行。');
  });
  return {id:'path-'+from+'-'+to,from,to,label:start.name+' → '+end.name,color:'#007c71',points,markers,steps,links:opening?.links||links,
    levels:[...new Set(path.map(p=>p.floor))],nodes:path.map(p=>p.id),
    description:opening?'起点为'+opening.place+'。路线按待机区和馆内通道估算，放行位置和方向请听从现场引导。':'示意路线只表示场馆之间的连接关系。单向限行、楼梯开放及排队分流以当日现场指引为准。'};
}
