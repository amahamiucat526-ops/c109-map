import {strict as assert} from 'node:assert';
import {existsSync,readFileSync} from 'node:fs';
import {loadCatalog,records,byKey,byHall,user,guide,originCounts,planTrip,rankOrder,fold,visitSegments,moveStops,budget} from '../site/guide.js';
import {openings,ROUTES} from '../site/routes.js';
import {passage} from '../site/passages.js';
import {aislePath} from '../site/aisle-route.js';
const read=k=>JSON.parse(readFileSync('site/data/'+k+'.json'));
await loadCatalog(read);
const circles=records.filter(r=>!r.enterprise),brands=records.filter(r=>r.enterprise);
assert.equal(circles.length,10059);
assert.equal(brands.length,127);
assert.equal(byKey.size,10186);
assert.equal(new Set(circles.map(r=>r.uid)).size,10059);
for(const [key,r] of byKey){
 assert(r.name&&r.search&&r.key===key);
 assert(r.x>=0&&r.x<=1&&r.y>=0&&r.y<=1);
 if(r.metrics)assert(r.score>=0&&r.score<=1000);
 if(!r.enterprise)assert(r.genre&&r.uid);
 if(r.enterprise)assert(r.date==='2026-12-31'&&r.sources.length);
 for(const link of [r.avatar,r.image,...(r.menus||[]),...r.products.map(o=>o.image),...(r.items||[]).map(o=>o.image)].filter(Boolean)){
   if(link.startsWith('./'))assert(existsSync('site/'+link),key+' '+link);
   else assert(link.startsWith('https://'),link);
 }
 for(const o of r.products.concat(r.items||[])){
   assert(o.name||o.title);
   assert(o.price==null||(Number.isFinite(o.price)&&o.price>=0));
 }
}
for(const [hall,rows]of Object.entries(byHall)){
 const sorted=rows.filter(r=>r.metrics).sort(rankOrder);
 assert(sorted.every((r,i)=>!i||r.score<=sorted[i-1].score));
 const a=rows[0],b=rows[Math.floor(rows.length/2)];
 const path=aislePath(a,b);
 assert(path.length,hall);
 const boxes=new Set(rows.map(r=>r.marker.bbox));
 for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[xx,yy]=path[i];
   for(const [l,t,r,b] of boxes){
     assert(!(Math.min(x,xx)<r&&Math.max(x,xx)>l&&Math.min(y,yy)<b&&Math.max(y,yy)>t),hall);
   }
 }
}
// Admission is a starting point only. A release must connect to all halls
// without visiting the station, the temporary exit or another queue.
const sample=hall=>({...byHall[hall][0],x:.5,y:.5,score:500});
const mixed=['w1','w4','e7'].map(sample);
assert.equal(openings.size,4);
assert.equal(planTrip(mixed)[0].hall,'e7');
for(const [id,entry] of openings){
 const stationRoute=ROUTES.find(r=>r.id===id);
 assert.deepEqual([entry.x,entry.z,entry.floor],stationRoute.points.at(-1));
 const west=entry.gate==='west';
 assert.equal(entry.floor,west?entry.group==='early'?'4':'2':'1');
 for(const hall of Object.keys(byHall)){
  const p=passage(id,hall);
  assert.equal(p.nodes[0],id);assert.equal(p.nodes.at(-1),hall);
  assert.equal(p.nodes.filter(k=>openings.has(k)).length,1);
  assert(p.points.every(a=>a.every(Number.isFinite)));
  assert(!p.nodes.includes('east7-outside'));
  if(!west&&hall.startsWith('e')||id==='early-west'&&hall==='w1')assert(!p.nodes.includes('entrance'));
 }
 const expected=west?entry.group==='early'?'w4':'w1':'e7';
 for(const mode of ['walk','balanced','popular']){
  const plan=planTrip(mixed,id,mode);
  assert.equal(plan[0].hall,expected,id+' '+mode);
  assert.equal(new Set(plan).size,mixed.length);
 }
 const other=mixed[west?2:0],home=mixed[west?0:2];
 assert.equal(planTrip([other],id)[0],other);
 assert.equal(planTrip([{...other,score:1000},{...home,score:0}],id,'popular')[0].hall,home.hall);
 user.saved[other.key]=2;
 assert.equal(planTrip(mixed,id,'walk')[0],other);
 user.visited[other.key]=true;
 assert(!planTrip(mixed,id).includes(other));
 assert.deepEqual(planTrip([other],id),[]);
 delete user.visited[other.key];delete user.saved[other.key];
}
const near8={...sample('e7'),x:.62,y:.96},near7={...byHall.e7[1],x:.94,y:.59,score:500};
assert.equal(planTrip([near7,near8],'early-east','walk')[0],near8);
assert.equal(planTrip([near8,near7],'am-east','walk')[0],near7);
console.log('Verified four opening routes to all halls, first booth order, cross-area priorities and visited stops.');
{
 const original={...user};
 try{
  const a={...byHall.e1[0],score:850},b={...byHall.w1[0],score:980};
  const c={...byHall.e1[1],score:0},d={...byHall.w1[1],score:null};
  const stops=[a,c,b,d],keys=rows=>rows.map(r=>r.key);
  user.saved={[a.key]:1,[c.key]:2,[b.key]:1,[d.key]:1};
  user.visited={};
  // A whole hall moves as a unit. Moving just one booth can split both halls.
  const westFirst=moveStops(stops,2,4,0);
  assert.deepEqual(keys(westFirst),keys([b,d,a,c]));
  assert.deepEqual(keys(moveStops(westFirst,0,2,4)),keys(stops));
  assert.deepEqual(keys(moveStops(stops,0,2,1)),keys(stops));
  const alternating=moveStops(stops,1,2,3);
  assert.deepEqual(keys(alternating),keys([a,b,c,d]));
  assert.deepEqual(keys(stops),keys([a,c,b,d]));
  assert.deepEqual(visitSegments([]),[]);
  assert.deepEqual(visitSegments(westFirst),[
   {hall:'w1',start:0,end:2,visit:1},{hall:'e1',start:2,end:4,visit:1}
  ]);
  assert.deepEqual(visitSegments(alternating),[
   {hall:'e1',start:0,end:1,visit:1},{hall:'w1',start:1,end:2,visit:1},
   {hall:'e1',start:2,end:3,visit:2},{hall:'w1',start:3,end:4,visit:2}
  ]);
  // An old order can include stale keys and omit a newly saved booth.
  user.order=[a.key,'missing',b.key,a.key,c.key];
  const manual=()=>keys(planTrip(stops,'early-west','manual'));
  const heat=()=>keys(planTrip([d,c,a,b],'early-east','heat'));
  assert.deepEqual(manual(),keys(alternating));
  assert.deepEqual(heat(),keys([b,a,c,d]));
  user.visited[b.key]=true;
  assert.deepEqual(manual(),keys([a,c,d]));
  assert.deepEqual(heat(),keys([a,c,d]));
  delete user.visited[b.key];
  assert.deepEqual(manual(),keys(alternating));

  // Existing single-item selections, free gifts and unpriced items can coexist.
  user.items={
   [a.key]:{0:{price:500,qty:2},1:{price:200},2:{price:0,qty:2}},
   [b.key]:{0:{price:null,qty:3,estimate:750},1:{price:null}}
  };
  assert.deepEqual(budget(),{n:9,sum:1200,pending:4,estimated:2250,unknown:1,total:3450});
  user.items[b.key][0].price=800;
  assert.deepEqual(budget(),{n:9,sum:3600,pending:1,estimated:0,unknown:1,total:3600});
 }finally{
  Object.assign(user,original);
 }
}
console.log('Verified repeated hall visits, strict heat order, manual moves and quantity-aware budgets.');
const route=Object.values(byHall).flatMap(rs=>rs.slice(0,4));
for(const r of route)user.saved[r.key]=1;
for(const m of ['walk','popular','balanced']){
 const res=planTrip(route,'entrance',m);assert.equal(res.length,route.length);assert.equal(new Set(res).size,route.length)
}
user.visited[route[0].key]=true;
assert.equal(planTrip(route).length,route.length-1);
const count=f=>circles.filter(f).length;
console.log({circles:circles.length,authors:count(r=>r.author),social:count(r=>r.handle),pixiv:count(r=>r.pixiv),metrics:count(r=>r.metrics),ip:count(r=>r.ips.length),nIPs:originCounts.size,tags:count(r=>r.tags.length),best:count(r=>r.best),menu:count(r=>r.hasMenu),current:count(r=>r.products.some(o=>o.event==='C109')),profileOrMenu:count(r=>r.hasMenu||r.products.some(o=>o.event==='C109')),prices:count(r=>r.products.some(o=>o.event==='C109'&&o.price!=null)),known:circles.flatMap(r=>r.products).filter(o=>o.event==='C109'&&o.price!=null).length,cosers:count(r=>r.owner),brands:brands.length,representativeImages:brands.filter(r=>r.avatar).length,merch:brands.flatMap(r=>r.items).length,guests:brands.flatMap(r=>r.guests).length});
