import {strict as assert} from 'node:assert';
import {existsSync,readFileSync} from 'node:fs';
import {loadCatalog,records,byKey,byHall,user,guide,originCounts,planTrip,rankOrder,fold} from '../site/guide.js';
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
 if(r.metrics)assert(r.score>=0&&r.score<=100);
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
const route=Object.values(byHall).flatMap(rs=>rs.slice(0,4));
for(const r of route)user.saved[r.key]=1;
for(const m of ['walk','popular','balanced']){
 const res=planTrip(route,'entrance',m);assert.equal(res.length,route.length);assert.equal(new Set(res).size,route.length)
}
user.visited[route[0].key]=true;
assert.equal(planTrip(route).length,route.length-1);
const count=f=>circles.filter(f).length;
console.log({circles:circles.length,authors:count(r=>r.author),social:count(r=>r.handle),pixiv:count(r=>r.pixiv),metrics:count(r=>r.metrics),ip:count(r=>r.ips.length),nIPs:originCounts.size,tags:count(r=>r.tags.length),best:count(r=>r.best),menu:count(r=>r.hasMenu),current:count(r=>r.products.some(o=>o.event==='C109')),profileOrMenu:count(r=>r.hasMenu||r.products.some(o=>o.event==='C109')),prices:count(r=>r.products.some(o=>o.event==='C109'&&o.price!=null)),known:circles.flatMap(r=>r.products).filter(o=>o.event==='C109'&&o.price!=null).length,queue:count(r=>r.queue.listed),cosers:count(r=>r.owner),brands:brands.length,representativeImages:brands.filter(r=>r.avatar).length,merch:brands.flatMap(r=>r.items).length,guests:brands.flatMap(r=>r.guests).length});
