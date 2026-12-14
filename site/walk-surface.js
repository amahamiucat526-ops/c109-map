import {clearanceIndex} from './clearance.js';

// World-space height and collision index, independent of render LOD.
const cell=(x,z)=>Math.floor(x/6)*2000+Math.floor(z/6);
export function makeSurface(){
  const tiles=new Map(),ramps=[];
  function spread(x,z,dx,dz,p){
    for(let i=Math.floor((x-dx-.38)/6);i<=Math.floor((x+dx+.38)/6);i++)
      for(let j=Math.floor((z-dz-.38)/6);j<=Math.floor((z+dz+.38)/6);j++){
        const k=i*2000+j;
        if(!tiles.has(k))tiles.set(k,[]);
        tiles.get(k).push(p);
      }
  }
  function box(x,y,z,w,h,d,a,kind,wing){
    if(w<=0||d<=0||h<=0||kind==='ground')return;
    const top=y+h/2,lo=y-h/2;
    const deck=w>.98&&d>.98&&top>1&&h>=.14&&(h<=1.55||wing==='tower'&&y>41&&y<42.5&&w<1.6&&d>5&&h<2.6)&&kind!=='booth';
    const wall=h>.53&&top>.58&&lo<55&&Math.max(w,d)>.45&&Math.min(w,d)>.038;
    const desk=kind==='booth'&&Math.abs(y-.72)<.01;
    if(!deck&&!wall&&!desk)return;
    const c=Math.cos(a),s=Math.sin(a),u=w/2,v=d/2;
    spread(x,z,Math.abs(c*u)+Math.abs(s*v),Math.abs(s*u)+Math.abs(c*v),
      {x,z,u,v,c,s,top,lo,deck,wall:(wall||desk)&&!deck,wing});
  }
  function surface(poly,top){
    const X=poly.map(a=>a[0]),Z=poly.map(a=>a[2]);
    const x=(Math.min(...X)+Math.max(...X))/2,z=(Math.min(...Z)+Math.max(...Z))/2;
    spread(x,z,Math.max(...X)-x,Math.max(...Z)-z,{poly,top,deck:true});
  }
  function ramp([x,y,z],[u,v,w],width,lanes=1){
    const dx=u-x,dz=w-z,len=Math.hypot(dx,dz);
    ramps.push({x,y,z,dx:dx/len,dz:dz/len,len,v,width:width/2,lanes});
  }
  function contains(p,x,z,r){
    if(!p.poly){
      const dx=x-p.x,dz=z-p.z;
      return Math.abs(dx*p.c-dz*p.s)<p.u+r&&Math.abs(dz*p.c+dx*p.s)<p.v+r;
    }
    let hit=false;
    for(let i=0,j=p.poly.length-1;i<p.poly.length;j=i++){
      const a=p.poly[i],b=p.poly[j];
      if((a[2]>z)!==(b[2]>z)&&x<(b[0]-a[0])*(z-a[2])/(b[2]-a[2])+a[0])hit=!hit;
    }
    return hit;
  }
  function stair(x,z,y){
    for(const r of ramps){
      const dx=x-r.x,dz=z-r.z;
      if(Math.abs(dx*r.dz-dz*r.dx)>r.width)continue;
      const t=(dx*r.dx+dz*r.dz)/r.len;
      if(t<-.45/r.len||t>1+.45/r.len)continue;
      const h=r.y+Math.min(1,Math.max(0,t))*(r.v-r.y);
      if(Math.abs(h-y)<.68)return r;
    }
  }
  function slope(x,z,y){
    const r=stair(x,z,y);
    if(r)return r.y+Math.min(1,Math.max(0,((x-r.x)*r.dx+(z-r.z)*r.dz)/r.len))*(r.v-r.y);
  }
  function floor(x,z,y=60,range=100){
    const on=slope(x,z,y);
    if(on!==undefined)return on;
    return deck(x,z,y,range);
  }
  function deck(x,z,y,range=.48){
    let h=y<range?0:-Infinity;
    for(const p of tiles.get(cell(x,z))||[]){
      if(p.deck&&p.top>h&&p.top<=y+range&&p.top>=y-range&&contains(p,x,z,.14))h=p.top;
    }
    return h;
  }
  let geometry;
  function indexMeshes(layers){geometry=clearanceIndex(layers)}
  function hit(x,z,y,r=.22){
    const obstacle=geometry(x,z,y,r,.29);
    if(!obstacle||obstacle.high>y+.43||!stair(x,z,y))return obstacle;
    // The walk surface interpolates the stair nosings. The next riser can
    // touch the front of the footprint even though our centre is clear.
    return geometry(x,z,y,r,.43);
  }
  function blocked(x,z,y,r=.22){
    if(geometry&&hit(x,z,y,r))return true;
    for(const p of tiles.get(cell(x,z))||[]){
      if(p.wall&&p.top>y+.44&&p.lo<y+1.69&&contains(p,x,z,r))return true;
    }
    return false;
  }
  function stand(x,z,y,r=.22){
    const h=floor(x,z,y,.32);
    return Math.abs(h-y)<=.24&&!blocked(x,z,y,r);
  }
  function segment(a,b,r=.24){
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.08));
    for(let i=0;i<=n;i++){
      const t=i/n;
      if(!stand(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,a.y+(b.y-a.y)*t,r))return false;
    }
    return true;
  }
  function move(pos,dx,dz){
    // Swept short steps stop fast motion crossing a thin booth panel.
    const n=Math.ceil(Math.hypot(dx,dz)/.085);
    if(!n)return;
    function advance(x,z){
      const h=floor(x,z,pos.y,.49);
      if(!Number.isFinite(h)||Math.abs(h-pos.y)>.31||blocked(x,z,h))return false;
      pos.set(x,h,z);return true;
    }
    dx/=n;dz/=n;
    for(let k=0;k<n;k++)if(!advance(pos.x+dx,pos.z+dz)){
      if(dx)advance(pos.x+dx,pos.z);
      if(dz)advance(pos.x,pos.z+dz);
    }
  }
  return {box,ramp,surface,floor,deck,stair,blocked,stand,segment,move,ramps,indexMeshes,hit};
}
