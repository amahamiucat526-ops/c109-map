import {strict as assert} from 'node:assert';
import {existsSync,readFileSync} from 'node:fs';
import {LAYOUTS,lookup,counts} from '../site/atlas.js';
import {AREAS,FLOORS,isCity} from '../site/venue-data.js';
import {stationPixels,model,metersPerUnit} from '../site/location.js';
import {shopPins} from '../site/shop-layer.js';
import {ROUTES,routeVariant} from '../site/routes.js';
import {stops,passage} from '../site/passages.js';
const {booths,plans}=JSON.parse(readFileSync('./site/data/booths.json'));
assert.equal(AREAS.length,27);
assert.equal(AREAS.filter(isCity).length,8);
assert(AREAS.every(a=>!['changing','service'].includes(a.category)));
assert.equal(Object.keys(plans).length,12);
assert.equal(counts.circle,5461);
assert.equal(counts.corporate,127);
assert.equal(booths.length,10186);
assert.equal(new Set(booths.map(b=>b.id)).size,booths.length);
assert.equal(new Set(booths.map(b=>b.label)).size,booths.length);
for(const a of AREAS){
  if(isCity(a)){assert(a.links.length&&a.theme);continue}
  const l=LAYOUTS[a.id];
  assert(l&&l.markers.length&&existsSync('site/'+l.image));
  if(l.photo)assert(existsSync('site/'+l.photo));
  assert(FLOORS.some(f=>f.id===a.floor));
  for(const m of l.markers){
    assert(m.x>=0&&m.x<=1&&m.y>=0&&m.y<=1);
    if(m.bbox){
      const [l,t,r,b]=m.bbox;
      assert(m.x>=l&&m.x<=r&&m.y>=t&&m.y<=b);
    }
  }
}
for(const b of booths){
  const a=AREAS.find(a=>a.code===b.hall);
  for(const query of [b.id,b.label]){
    const m=lookup(a,query);
    assert(m?.exact,query);
    assert.equal(m.marker.label+m.side,b.label);
  }
}
let pairs=0;
for(const a of stops)for(const b of stops)if(a!==b){
  const r=passage(a.id,b.id);
  assert.equal(r.nodes[0],a.id);
  assert.equal(r.nodes.at(-1),b.id);
  assert(r.points.every(p=>p.every(Number.isFinite)));
  assert(r.markers.length>=2&&r.steps.length>=2);
  pairs++;
}
assert.equal(ROUTES.length,11);
assert(ROUTES.every(r=>r.markers.length>=2&&r.steps.length>0));
console.log('Verified',AREAS.length,'areas,',booths.length,'individual booths,',pairs,'routes between stops and',ROUTES.length,'entry, exit and station routes.');

// Guard against moving stations independently of the model, or scaling one axis twice.
const stations={'walk-rinkai':'sta-rinkai','walk-ariake':'sta-ariake','walk-bigsight':'sta-sight'};
const coords=id=>model(stationPixels[id]);
for(const station of Object.values(stations)){
  const area=AREAS.find(a=>a.id===station);
  const [x,z]=coords(station);
  assert(Math.hypot(x-area.x,z-area.z)<1e-6);
}
for(const [id,distance] of [['sta-ariake',150],['sta-sight',472]]){
  const [x,z]=coords(id),[u,v]=coords('sta-rinkai');
  assert(Math.abs(Math.hypot(x-u,z-v)*metersPerUnit-distance)<1);
}
for(const r of ROUTES)for(const gate of ['east','west']){
  for(const station of Object.keys(stations))for(const detour of [false,true]){
    const v=routeVariant(r,gate,station,detour);
    assert(v.points.every(([x,z,f])=>Number.isFinite(x+z)&&FLOORS.some(a=>a.id===f)));
    const atStation=v.group==='exit'?v.points.at(-1):v.points[0];
    assert.deepEqual(atStation.slice(0,2),coords(stations[v.station]));
    if(v.group==='pm')assert.equal(v.gate,'west');
    if(v.gate==='west')assert(!v.detour);
  }
}
assert.equal(new Set(shopPins.map(p=>p.id)).size,20);
for(const p of shopPins){
  assert(Number.isFinite(p.x+p.z)&&p.short);
  assert(FLOORS.some(f=>f.id===p.floor));
  assert(AREAS.some(a=>a.id===p.area&&a.category==='food'));
}

// Exercise the same builders as the browser. A measuring context is sufficient
// to validate every transformation without a GPU on the Pages runner.
import {Scene,Vector3} from '../site/three-lib.js';
import {bridges,eastLink} from '../site/east-plan.js';
import {makeKit,floorY,sitePoint,pitch} from '../site/architecture.js';
import {buildEast} from '../site/east-model.js';
import {buildWest} from '../site/west-model.js';
import {buildTower} from '../site/tower-model.js';
import {buildConcourse} from '../site/concourse.js';
import {buildGrounds} from '../site/grounds.js';
import {makeSurface} from '../site/walk-surface.js';
import {traceRoute} from '../site/approach.js';
import {buildStreets} from '../site/ariake.js';
import {posters} from '../site/poster-art.js';
import {buildRestaurants,diningStops} from '../site/restaurants.js';
import {buildBooths} from '../site/booth-model.js';
import {navigatorFor} from '../site/wayfinding.js';
import {navigationTrack,boothGoal} from '../site/directions.js';
import {eventFood,eventStops,eventPins} from '../site/event-food.js';
import {buildTents} from '../site/food-tents.js';
{
  const nav=makeSurface(),kit=makeKit(new Scene(),nav);
  const context={save(){},translate(){},fillRect(){},scale(){},measureText:()=>({width:100}),fillText(){},restore(){}};
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    for(const build of [buildGrounds,buildConcourse,buildEast,buildWest,buildTower,buildBooths,buildStreets,buildRestaurants,buildTents])build(kit);
  }finally{delete globalThis.document}
  const {layers,anchors}=kit.finish();
  for(const id of [...Object.keys(plans).map(s=>s.toLowerCase()),'atrium','galleria','tower','entrance']){
    assert(anchors.has(id),id);
    assert(anchors.get(id).toArray().every(Number.isFinite),id);
  }
  for(const m of layers){
    for(const attr of [...Object.values(m.geometry.attributes),m.instanceMatrix,m.instanceColor]){
      if(attr)assert(attr.array.every(Number.isFinite),m.name);
    }
    assert(Number.isFinite(floorY[m.userData.floor]),m.name);
  }
  const byLevel=f=>layers.filter(m=>m.userData.kind==='booth'&&m.userData.floor===f&&m.isInstancedMesh);
  const desks=byLevel(1).reduce((n,m)=>n+m.count,0);
  assert.equal(desks,2*counts.circle,'one top and one fabric front per desk');
  assert(byLevel(4).length>0);
  for(const f of [6,7,8])assert(layers.some(m=>m.userData.wing==='tower'&&m.userData.floor===f));
  assert.equal(diningStops.length,shopPins.length);
  for(const [name,f,x,z,h] of diningStops){
    const p=sitePoint(x,z,h-1.66);
    assert(!nav.blocked(p.x,p.z,p.y),name);
    assert(Number.isFinite(nav.floor(p.x,p.z,p.y,.5)),f+name);
  }
  for(const a of nav.ramps)for(const lane of a.lanes===2?[a.width/2,-a.width/2]:[0]){
    const at=t=>new Vector3(a.x+t*a.dx+lane*a.dz,a.y+(a.v-a.y)*t/a.len,a.z+t*a.dz-lane*a.dx);
    if(a.lanes===2){
      const centre=new Vector3(a.x+a.len*a.dx/2,(a.y+a.v)/2,a.z+a.len*a.dz/2);
      assert(nav.blocked(centre.x,centre.z,centre.y),'missing centre rail');
      const p=at(a.len/2);
      nav.move(p,-2*lane*a.dz,2*lane*a.dx);
      assert((p.x-centre.x)*a.dz*lane-(p.z-centre.z)*a.dx*lane>0,'walked across a divider');
    }
    for(const sign of [1,-1]){
      const p=at(sign>0?0:a.len);
      for(let j=0;j<Math.ceil(a.len*10);j++)nav.move(p,a.dx*sign*.1,a.dz*sign*.1);
      assert(p.distanceTo(at(sign>0?a.len:0))<.5,'unconnected ramp '+JSON.stringify(a));
    }
  }
  const paths=ROUTES.filter(r=>r.group==='exit');
  for(const station of Object.keys(stations))for(const group of ['am','early','pm','walk']){
    for(const gate of group==='pm'?['west']:['east','west']){
      for(const around of gate==='east'?[true,false]:[false]){
        paths.push(routeVariant(ROUTES.find(r=>r.group===group),gate,station,around));
      }
    }
  }
  for(const r of paths){
    const path=traceRoute(r),p=path.sample(0);
    assert(path.length>100&&path.length<2000);
    for(let d=.1;d<=path.length;d+=.1){
      const q=path.sample(d);
      if(nav.stand)assert(nav.stand(q.x,q.z,q.y),r.station+' clearance at '+d.toFixed(2));
      nav.move(p,q.x-p.x,q.z-p.z);
      assert(p.distanceTo(q)<.48&&!nav.blocked(q.x,q.z,q.y,.18),r.station+' '+r.id+' at '+d.toFixed(1));
    }
  }
  const solve=navigatorFor(nav),atrium=sitePoint(1058,710);
  // The East moving walks used to block every cross-bridge. Test the built
  // solids and walking surface as well as the navigation graph.
  const eastAt=(x,z)=>sitePoint(793-x/pitch,816-z/pitch,7);
  function directCrossing(a,b,name){
    assert(nav.segment(a,b),name+' obstructed');
    const feet=a.clone();
    for(const dest of [b,a]){
      nav.move(feet,dest.x-feet.x,dest.z-feet.z);
      assert(feet.distanceTo(dest)<.15,name+' walk');
    }
    const path=solve(a,b);
    assert(path?.length,name+' disconnected');
    const length=path.reduce((n,p,i)=>i?n+p.distanceTo(path[i-1]):0,0);
    assert(length<a.distanceTo(b)+1.5,name+' detour '+length);
  }
  assert.equal(bridges.length,6);
  for(const {x} of bridges)for(const s of [-1,1]){
    directCrossing(eastAt(x,0),eastAt(x,s*14),'East bridge '+x+'/'+s);
    for(const offset of [-2,2])assert(nav.segment(eastAt(x+offset,0),eastAt(x+offset,s*14)),'narrow crossing '+x);
  }
  const end=sitePoint(...eastLink.from,7),axis=sitePoint(...eastLink.to,7).sub(end).normalize();
  for(const side of [-6,0,6]){
    const from=end.clone().addScaledVector(axis,18);
    from.x+=axis.z*side;from.z-=axis.x*side;
    directCrossing(from,eastAt(15,0),'East entrance '+side);
  }
  directCrossing(eastAt(1,0),eastAt(295,0),'East spine');
  for(const side of [-1,1]){
    const handrail=eastAt(110,side*1.966);
    assert(nav.blocked(handrail.x,handrail.z,7),'moving walk rail missing');
    assert(!nav.segment(eastAt(110,0),eastAt(110,side*14)),'walk through atrium void');
  }
  console.log('Verified all 12 East crossings, central path, guards and diagonal entrance.');
  const foodKeys=[...shopPins,...eventPins].map(p=>p.id);
  assert.equal(new Set(foodKeys).size,foodKeys.length);
  assert.equal(eventPins.length,eventStops.length);
  function checkWalk(start,end,name){
    const path=solve(start,end);
    assert(path?.length,name+' disconnected');
    const track=navigationTrack(path,{name}),walker=start.clone();
    for(let d=.12;d<track.length+.12;d+=.12){
      const q=track.sample(d);
      nav.move(walker,q.x-walker.x,q.z-walker.z);
      if(nav.stand)assert(nav.stand(q.x,q.z,q.y),name+' clearance at '+d.toFixed(2));
      assert(walker.distanceTo(q)<.48,name+' at '+d.toFixed(2));
    }
    assert(walker.distanceTo(end)<3,name+' landing');
    assert(track.project(walker).error<.5,name+' manual handoff');
  }
  checkWalk(atrium,atrium,'same point');
  const lobby=sitePoint(928,816,7);
  checkWalk(atrium,sitePoint(991.5,637.7,17),'W4 escalator');
  checkWalk(lobby,sitePoint(344.75,956.44),'E7 escalator');
  checkWalk(lobby,sitePoint(1123.4,407.4,17),'S4 from lobby');
  checkWalk(sitePoint(1123.4,407.4,17),lobby,'lobby from S4');
  for(const [name,f,x,z,h] of diningStops)if(f!=='8F'&&name!=='南馆便当'){
    checkWalk(lobby,sitePoint(x,z,h-1.66),name);
  }
  for(const [i,d] of eventFood.entries()){
    const [name,f,x,z,h]=eventStops[i],goal=sitePoint(x,z,h-1.66),pin=eventPins[i];
    assert.equal(pin.id,'shop:'+d.index);
    assert.equal(pin.floor+'F',f);
    assert(Number.isFinite(pin.x+pin.z)&&d.kind&&d.url);
    assert(!nav.blocked(goal.x,goal.z,goal.y),name);
    if(d.hall){
      const hall=d.hall==='西 4'?'w4':'s3';
      const marker=LAYOUTS[hall].markers.find(m=>m.label===d.number);
      assert(marker,name);
      const target=boothGoal({marker,hall,area:{},enterprise:true});
      assert(goal.distanceTo(target.p)<.025,name+' moved');
    }
    checkWalk(atrium,goal,name);
  }
  checkWalk(sitePoint(1198,1013,7),sitePoint(951,1408),'U11 to R03');
  checkWalk(sitePoint(1123.4,407.4,17),sitePoint(344.75,956.44),'S4 to E7');
  console.log('Verified event food locations and routes to',eventFood.length,'zones and booths.');
  assert(existsSync('site/poster-atlas.webp')&&existsSync('site/expo-atlas.webp'));
  assert.equal(new Set(posters.map(p=>p.hall+'/'+p.label+p.side)).size,posters.length);
  for(const {hall,label,side,uv} of posters){
    assert(LAYOUTS[hall].markers.some(m=>m.label===label),label);
    assert(['a','b','ab'].includes(side));
    assert(uv.every(v=>v>=0&&v<=1)&&uv[2]>uv[0]&&uv[3]>uv[1]);
  }
  console.log('Verified',paths.length,'station paths,',nav.ramps.length,'ramps both ways,',diningStops.length,'shops and',posters.length,'posters.');
  console.log('Architecture checks passed for',anchors.size,'landmarks and',layers.length,'mesh batches.');
}
