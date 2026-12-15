import {stationPixels,metersPerUnit} from './location.js';
import {sitePoint,pitch} from './architecture.js';

// A rigid rotation between the GSI grid and the drawing. U11 is on the
// guideway axis. The other stations keep their measured relative positions.
function project(id){
  const [x,z]=stationPixels[id], [a,b]=stationPixels['sta-sight'];
  const theta=Math.atan2(.534,.8455),c=Math.cos(theta),s=Math.sin(theta),m=metersPerUnit/2.4/pitch;
  return [1228+((a-x)*c+(z-b)*s)*m,1010+((a-x)*s+(b-z)*c)*m];
}
export const rinkai=project('sta-rinkai'),ariake=project('sta-ariake'),sight=project('sta-sight');
const main=[[951,1381,0,'站前广场'],[1008,1381,0],[1025,1362,0,'有顶步道'],[1025,1218,0],[1038,1205,0,'石与光广场'],[1038,1145,0],[1059,1124,0,'やぐら桥上行'],[1059,1108,0],[1059,1038,7,'やぐら桥'],[1059,960,7],[1059,917,7,'2F 入口广场']];
// The U11 ramp meets the park-facing edge of the diagonal bridge.
// Share its landing, width and centreline with both builders. Keep the
// turn on the flat deck, then descend only after clearing the bridge slab.
const width=14,turn=[1169,984],sideOffset=width*.5*Math.SQRT1_2/pitch;
export const u11Bridge={
  from:[1105,920],to:[1198,1013],width,turn,
  landing:[turn[0]-sideOffset,turn[1]+sideOffset],
  foot:[1139,1014],rampWidth:7
};
const deck=[[...u11Bridge.to,7,'二层连桥'],[...u11Bridge.from,7],[1059,917,7,'2F 入口广场']];
const descent=[deck[0],[...u11Bridge.turn,7],[...u11Bridge.landing,7,'下至 1F'],[...u11Bridge.foot,0],[1129,1024,0]];
const eastCorner=[[830,1024,0,'东馆外侧路口'],[777,1024,0],[426,1024,0,'东 7 馆外侧'],[304,1024,0]];
const detour=[[262,1069,0,'9 点后绕行'],[215,1069,0],[215,1018,0],[252,951,0]];
const start={
  'walk-rinkai':[...rinkai,0,'R03 国际展示场站'],
  'walk-ariake':[830,ariake[1],0,'U12 有明站出口'],
  'walk-bigsight':[...sight,7,'U11 东京 Big Sight 站']
};
export function approach({station,gate,group,detour:around}){
  const east=gate==='east',u11=station==='walk-bigsight',u12=station==='walk-ariake';
  const path=[start[station]];
  if(east){
    if(u11)path.push(...descent);
    else{
      if(u12)path.push([830,1317,0],[830,1291,0]);
      else path.push(main[0],[951,1291,0,'站前分流路口'],[830,1291,0,'百合鸥线沿线']);
      path.push([831,1138,0],[831,1024,0]);
    }
    path.push(...eastCorner);
    if(group==='exit')path.push([304,986,0,'东 7 临时出口']);
    else{
      if(around)path.push(...detour);else path.push([284,984,0]);
      path.push([264,947,0],[264,886,0,'东停车场']);
      if(group==='early')path.push([264,798,0],[321,798,0,'提前入场 · 东8侧']);
      if(group==='am')path.push([307,882,0,'上午入场 · 东7侧']);
    }
  }else{
    if(u11&&['walk','exit'].includes(group))path.push(...deck);
    else if(u11)path.push(...descent,[1090,1024,0],[1090,1170,0,'公园方向'],[1038,1170,0],...main.slice(5));
    else{
      if(u12)path.push([830,1317,0],[830,1291,0,'往国际展示场站'],[951,1291,0]);
      path.push(...main);
    }
    // Use the lane on the right of the central handrail.
    if(group==='early')path.push([1060.7,850,7,'签到后上楼'],[1060.7,833,7],[1068,822,7],[1095,822,7],[1095,790,7],[1100,783,7],[1137,746,17,'屋顶展示场']);
    if(group==='am'||group==='pm')path.push([1060.7,850,7,'西／南入口']);
  }
  if(group==='exit')path.reverse();
  return path;
}
export function traceRoute(r){
  let length=0;
  const points=approach(r).map(([x,z,h,name],i,list)=>{
    const p=sitePoint(x,z,h);
    if(i){const [a,b,c]=list[i-1];length+=p.distanceTo(sitePoint(a,b,c))}
    return {p,name,d:length};
  });
  function sample(d){
    if(d<=0)return points[0].p.clone();
    if(d>=length)return points.at(-1).p.clone();
    const i=points.findIndex(a=>a.d>=d),a=points[i-1],b=points[i];
    return a.p.clone().lerp(b.p,(d-a.d)/(b.d-a.d));
  }
  return {points,length,sample};
}
