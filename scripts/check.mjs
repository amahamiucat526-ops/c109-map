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
