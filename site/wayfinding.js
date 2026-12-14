import {Vector3} from './three-lib.js';
import {sitePoint} from './architecture.js';
import {approach} from './approach.js';

// A lazily sampled walking grid, in metres. Floors share x/z coordinates,
// but only real ramps link the grids. Keep the narrow flight at each end.
const pitch=.66, step=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const id=(i,j,h)=>(h*4096+i)*4096+j;
const floors=[0,7,12,17];
const nearest=y=>floors.reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a);
const grid=a=>Math.round(a/pitch);
const flat=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function push(heap,n){
  let i=heap.length;
  while(i>0&&heap[(i-1)>>1].f>n.f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
  heap[i]=n;
}
function pop(heap){
  const n=heap[0],last=heap.pop();
  if(!heap.length)return n;
  let i=0;
  while(i*2+1<heap.length){
    let j=i*2+1;
    if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
    if(last.f<=heap[j].f)break;
    heap[i]=heap[j];i=j;
  }
  heap[i]=last;return n;
}

// Link the published promenades at shared junctions, including the stair
// down from the U11 footbridge. A point partway along a street can leave
// in either direction without going back to the entrance plaza.
function stationNetwork(nav){
  const nodes=new Map(),roads=[],links=new Map();
  function vertex(x,z,y){
    const key=x+','+z+','+y;
    if(!nodes.has(key)){
      const p=sitePoint(x,z,y);
      links.set(p,new Set());nodes.set(key,p);
    }
    return nodes.get(key);
  }
  const lines=[];
  for(const station of ['walk-rinkai','walk-ariake','walk-bigsight']){
    for(const gate of ['west','east']){
      const line=[];
      for(const [x,z,y] of approach({station,gate,group:'walk'})){
        line.push(vertex(x,z,y));
        if(gate==='east'&&x===830&&z===1024)break;
      }
      lines.push(line);
    }
  }
  const park=approach({station:'walk-bigsight',gate:'west',group:'am'});
  lines.push(park.slice(0,-1).map(p=>vertex(...p)));
  for(const line of lines)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],len=a.distanceTo(b);
    // A turn on one route can be in the middle of another's long segment.
    const on=[...nodes.values()].filter(p=>a.distanceTo(p)+p.distanceTo(b)<len+.00001);
    on.sort((p,q)=>a.distanceTo(p)-a.distanceTo(q));
    for(let j=1;j<on.length;j++){
      const u=on[j-1],v=on[j];
      if(links.get(u).has(v))continue;
      links.get(u).add(v);links.get(v).add(u);
      roads.push({u,v,dir:v.clone().sub(u)});
    }
  }
  const plaza=lines[0].at(-1);
  function locate(p){
    if(p.z<plaza.z-.1||p.x<0)return null;
    let best=20,hit=null;
    for(const road of roads){
      const {u,dir}=road;
      const t=Math.max(0,Math.min(1,p.clone().sub(u).dot(dir)/dir.lengthSq()));
      const q=u.clone().addScaledVector(dir,t),d=q.distanceTo(p);
      if(d<best&&Math.abs(p.y-q.y)<.65){best=d;hit={road,q}}
    }
    // Do not snap across a wall, a missing deck or a change of floor.
    if(hit&&!nav.segment(p,hit.q,.22))return null;
    return hit;
  }
  function walk(a,b){
    if(a.road===b.road)return [a.q,b.q];
    const queue=[],visited=new Set();
    for(const p of [a.road.u,a.road.v])push(queue,{p,f:p.distanceTo(a.q),via:null});
    while(queue.length){
      const n=pop(queue);
      if(n.p===b.q){
        const route=[];
        for(let t=n;t;t=t.via)route.push(t.p);
        return [a.q,...route.reverse()];
      }
      if(visited.has(n.p))continue;
      visited.add(n.p);
      if(n.p===b.road.u||n.p===b.road.v)push(queue,{p:b.q,f:n.f+b.q.distanceTo(n.p),via:n});
      for(const p of links.get(n.p)){
        if(!visited.has(p))push(queue,{p,f:n.f+p.distanceTo(n.p),via:n});
      }
    }
    return null;
  }
  return {locate,walk,entrance:locate(plaza)};
}

export function navigatorFor(nav){
  const cells=new Map(),links=new Map(),edges=[];
  const flights=nav.ramps.map(r=>({...r,mx:r.x+r.dx*r.len/2,mz:r.z+r.dz*r.len/2}));
  function clear(x,z,y,pad=.28){
    if(x< -554||x>415||z< -320||z>797)return false;
    if(nav.blocked(x,z,y,pad)||Math.abs(nav.deck(x,z,y)-y)>.24)return false;
    // Do not trim a corner over a gap between two elevated decks.
    if(y>0)for(const side of [-.16,.16]){
      if(Math.abs(nav.deck(x+side,z,y)-y)>.24||Math.abs(nav.deck(x,z+side,y)-y)>.24)return false;
    }
    for(const r of flights){
      if(y!==r.y&&y!==r.v||Math.abs(x-r.mx)>r.len*.5+r.width+1||Math.abs(z-r.mz)>r.len*.5+r.width+1)continue;
      const u=(x-r.x)*r.dx+(z-r.z)*r.dz;
      if(u>-.95&&u<r.len+.95&&Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx)<r.width+.19)return false;
    }
    return true;
  }
  function cell(i,j,y){
    const k=id(i,j,y);
    if(cells.has(k))return cells.get(k);
    const x=i*pitch,z=j*pitch;
    const c=clear(x,z,y)?{i,j,x,y,z,k,open:0,tested:0}:null;
    cells.set(k,c);
    return c;
  }
  function snap(p,radius=3,walkFrom=false){
    const y=nearest(p.y);
    if(Math.abs(y-p.y)>1)return null;
    const i=grid(p.x),j=grid(p.z);
    let best,d=radius;
    for(let r=0;r<=Math.ceil(radius/pitch)&&r*pitch<d+pitch;r++){
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
        if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;
        const c=cell(i+a,j+b,y);
        if(c&&flat(c,p)<d&&(!walkFrom||nav.segment(p,c,.22))){best=c;d=flat(c,p)}
      }
    }
    return best;
  }
  function point(r,h,extension=0,lane=0){
    const d=h===r.y?-extension:r.len+extension;
    return new Vector3(r.x+r.dx*d+r.dz*lane,h,r.z+r.dz*d-r.dx*lane);
  }
  // Leave each handrail behind before turning onto the flat landing.
  // Both lanes have a separate approach and departure, including on the roof.
  for(const r of flights)for(const lane of r.lanes===2?[-r.width/2,r.width/2]:[0]){
    const ends=[r.y,r.v].map(h=>{
      const p=point(r,h,0,lane),landing=point(r,h,1.45,lane);
      return {p,landing,node:snap(landing,1.45,true)};
    });
    if(!ends.every(e=>e.node&&nav.segment(e.p,e.landing))||!nav.segment(ends[0].p,ends[1].p))continue;
    for(const [a,b] of [ends,ends.slice().reverse()]){
      const link={a:a.node,b:b.node,path:[a.landing,a.p,b.p,b.landing],cost:r.len+4};
      edges.push(link);
      if(!links.has(a.node.k))links.set(a.node.k,[]);
      links.get(a.node.k).push(link);
    }
  }
  function visible(a,b){
    const n=Math.ceil(flat(a,b)/.075);
    for(let i=1;i<n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,a.y,.29))return false;
    return true;
  }
  function simplify(tail){
    const items=[];
    for(let n=tail;n;n=n.prev)items.push(n);
    items.reverse();
    const pts=[];
    for(let i=0;i<items.length;){
      const {c,via}=items[i];
      if(via)pts.push(...via.path);
      pts.push(new Vector3(c.x,c.y,c.z));
      let j=i+1;
      while(j+1<items.length&&!items[j].via&&!items[j+1].via&&j-i<160)j++;
      while(j>i+1&&!visible(c,items[j].c))j--;
      i=j;
    }
    return pts;
  }
  let searchId=0;
  function connect(start,end){
    searchId++;
    if(!start||!end)return null;
    const todo=[],seen=new Map(),candidates=edges.filter(e=>e.a.y!==end.y);
    // Potential at each landing includes other flights needed to reach 3F.
    for(const e of candidates)e.rem=e.b.y===end.y?flat(e.b,end):Infinity;
    for(let n=0;n<3;n++)for(const e of candidates)for(const t of candidates){
      if(e.b.y===t.a.y)e.rem=Math.min(e.rem,flat(e.b,t.a)+t.cost+t.rem);
    }
    const byFloor=floors.map(y=>candidates.filter(e=>e.a.y===y&&Number.isFinite(e.rem)));
    function relax(c,g,prev,via){
      if(!c||c.closed===searchId||seen.get(c.k)?.g<=g)return;
      let h=flat(c,end);
      if(c.y!==end.y){
        h=Infinity;
        for(const e of byFloor[floors.indexOf(c.y)])h=Math.min(h,flat(c,e.a)+e.cost+e.rem);
      }
      if(!Number.isFinite(h))return;
      const next={c,g,prev,via,f:g+1.46*h};
      seen.set(c.k,next);push(todo,next);
    }
    relax(start,0);
    let best,dist=Infinity;
    while(todo.length&&seen.size<180000){
      const top=pop(todo),{c,g}=top;
      if(seen.get(c.k)!==top||c.closed===searchId)continue;
      if(c===end)return simplify(top);
      if(c.y===end.y&&flat(c,end)<dist){dist=flat(c,end);best=top}
      c.closed=searchId;
      for(let i=0;i<step.length;i++){
        const [a,b]=step[i];
        const n=cell(c.i+a,c.j+b,c.y);
        if(!n||n.closed===searchId)continue;
        if(a&&b&&(!cell(c.i+a,c.j,c.y)||!cell(c.i,c.j+b,c.y)))continue;
        const bit=1<<i;
        if(!(c.tested&bit)){
          if(visible(c,n))c.open|=bit;
          c.tested|=bit;
        }
        if(!(c.open&bit))continue;
        relax(n,g+(a&&b?1.4142:1)*pitch,top);
      }
      for(const e of links.get(c.k)||[])relax(e.b,g+e.cost,top,e);
    }
    return dist<3.2?simplify(best):null;
  }
  const streets=stationNetwork(nav);
  function compact(points){
    const out=[points[0]];
    for(const p of points.slice(1))if(p.distanceTo(out.at(-1))>.005)out.push(p);
    for(let i=1;i<out.length;i++)if(!nav.segment(out[i-1],out[i],.22))return null;
    return out;
  }
  return (from,to,radius=3)=>{
    if(from.distanceTo(to)<.16)return [from.clone()];
    const a=streets.locate(from),b=streets.locate(to);
    if(a&&b){
      const route=streets.walk(a,b);
      return route&&compact([from.clone(),...route,to.clone()]);
    }
    const prefix=a?streets.walk(a,streets.entrance):[];
    const suffix=b?streets.walk(b,streets.entrance):[];
    if(!prefix||!suffix)return null;
    if(b)suffix.unshift(to.clone());
    if(!prefix.length){
      const r=nav.stair(from.x,from.z,from.y);
      if(r){
        const h=Math.abs(r.y-to.y)<Math.abs(r.v-to.y)?r.y:r.v;
        const lane=(from.x-r.x)*r.dz-(from.z-r.z)*r.dx;
        prefix.push(point(r,h,0,lane),point(r,h,1.45,lane));
      }
    }
    const start=snap(prefix.at(-1)||from,3,true),end=snap(suffix.at(-1)||to,radius,!!suffix.length);
    if(!start||!end)return null;
    const region=c=>c.x<0?'east':c.z< -82?'south':c.z>132?'north':'west';
    const via=[];
    if(region(start)!==region(end)){
      const zones=[region(start),region(end)];
      if(zones.includes('east'))via.push(snap(sitePoint(787,819,7)));
      else if(start.y===0&&end.y===0)via.push(snap(sitePoint(...(zones.includes('south')?[1173,591]:[978,816]),7)));
    }
    let path=[],cursor=start;
    for(const point of [...via,end]){
      const chunk=connect(cursor,point);
      if(!chunk){path=null;break}
      path.push(...chunk);cursor=point;
    }
    if(!path)return null;
    return compact([from.clone(),...prefix,...path,...suffix.reverse()]);
  };
}
