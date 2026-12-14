// Landscaping is seeded per site point. Geometry stays stable when another
// avenue is added. Heights are metres, plan coordinates use the master grid.
import {pitch as m} from './architecture.js';

const palettes=[
  ['#284b42','#42634f','#54745a','#74865c','#889766'],
  ['#354e39','#54673e','#6a814e','#829657','#a0a867'],
  ['#294845','#365b53','#507762','#65866e','#72977a'],
  ['#704c37','#8c6144','#ae7249','#c38a4b','#e7ad60'],
  ['#554735','#785e3f','#9e804e','#b99e54','#d5b867']
];
function seeded(x,z){
  let state=(x*63983 ^ z*135791)^179;
  return ()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
}
const point=(x,y,z)=>[x*m,y,z*m];
const tau=2*Math.PI;
export function garden(g){
  function crown(x,h,z,r,dy,p,random,n){
    const phase=random()*tau;
    const ring=(i,k,y,turn)=>{
      const t=phase+tau*(i+turn)/n,reach=r*k*(.76+.46*random());
      return point(x+Math.cos(t)*reach,h+dy*(y+.35*(random()-.5)),z+Math.sin(t)*reach);
    };
    const base=point(x,h-dy,z),peak=point(x+.16*r,h+dy,z-.16*r);
    const low=[],high=[];
    for(let i=0;i<n;i++){
      low.push(ring(i,.94,-.38,0));
      high.push(ring(i,.87,.41,.41));
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      g.tri(base,low[i],low[j],p[0]);
      g.tri(low[i],high[i],low[j],p[1+(random()>.55?1:0)]);
      g.tri(low[j],high[i],high[j],p[2+(random()>.8?1:0)]);
      g.tri(high[i],peak,high[j],p[3+(random()>.74?1:0)]);
    }
  }
  function tree(x,z,r=2.65,near=false,base=-.25){
    const random=seeded(x,z),size=r*(.82+.41*random()),h=2.63+size*.93;
    const dormant=near&&random()<.24,p=palettes[Math.floor(random()*(near?5:3.65))];
    const bark=dormant?'#605046':'#635549';
    const trunk=point(x+size*.04,h*.71,z-size*.04);
    g.beam(point(x,base,z),trunk,.10+size*.056,bark);
    const count=dormant?7:near?5:3,start=random()*tau;
    if(!dormant)crown(x,h+size*.51,z,size*.8,size,p,random,near?8:6);
    for(let i=0;i<count;i++){
      const angle=start+2.4*i,co=Math.cos(angle),si=Math.sin(angle),d=size*(.49+.29*random());
      const xx=x+d*co,zz=z+d*si,y=h+size*(i/count-.63)*.85;
      const fork=point(xx,y,zz);
      g.beam(point(x+.02*size,h*(.46+.2*random()),z-.02*size),fork,.075+size*.015,bark);
      if(!dormant)crown(xx,y+.3*size,zz,size*.54,size*(.42+.4*random()),p,random,near?6:4);
      if(!dormant&&!near)continue;
      for(const s of [-1,1]){
        const reach=d*(.39+random()*.51);
        const a=xx+co*reach-si*s*.42,b=zz+si*reach+co*s*.42,top=y+.6+size*.43*random();
        g.beam(fork,point(a,top,b),.064,bark);
        if(!dormant)continue;
        for(const k of [-1,1]){
          const end=point(a+k*(random()-.42),top+random()*1.03+.31,b+random()-.52);
          g.beam(point(a,top,b),end,.036,bark);
          g.beam(end,[end[0]+.79*co,end[1]+.65,end[2]+.79*si],.022,bark);
        }
      }
    }
  }
  function bush(x,z,r=.61,y=.23){
    const rng=seeded(x,z);
    crown(x,y,z,r,r*(.63+.31*rng()),palettes[Math.floor(rng()*3)],rng,7);
  }
  return {tree,bush};
}

// Vehicles are street furniture, never route or live traffic information.
export function vehicle(kit,x,z,a,paint,bus=false,road=-.22){
  const f=kit.frame('vehicles',x,z,a);
  f.layer(0,'ground');
  const box=(u,y,v,w,h,d,c)=>f.box(u,y+road,v,w,h,d,c);
  const tire='#27333a',tint='#294756',chrome='#a7b8bb',white='#faf9ed';
  const w=bus?2.53:1.86,d=bus?10.8:4.51;
  box(0,.37,0,w-.26,.34,d-.27,tire);
  box(0,bus?.84:.67,0,w,bus?1.07:.56,d,paint);
  if(bus){
    box(0,2.07,0,w-.018,1.4,d-.03,tint);
    box(0,2.89,0,w,.27,d,paint);
    box(0,3.1,-.8,w-.57,.23,5.63,chrome);
    box(0,1.08,0,w+.06,.34,d+.03,'#008684');
    box(0,.82,0,w+.04,.09,d+.06,'#ed9028');
    for(let i=-4;i<=4;i++)box(0,2.05,i*1.16,w+.01,1.35,.09,tire);
    box(-w/2,1.09,4.18,.045,1.6,1.34,tire);
    box(-w/2,1.09,-.8,.045,1.6,1.67,tire);
    f.sign('都営バス',0,2.53+road,5.405,1.94,.38,0,'#1f3333','#ffc55b');
  }else{
    box(0,1.49,-.11,1.56,.095,2.17,paint);
    const glass=(...points)=>f.quad(...points.map(([i,j,k])=>[i,j+road,k]),tint);
    for(const s of [-1,1]){
      glass([-.9,.93,1.65*s],[.9,.93,1.65*s],[.76,1.46,1.04*s-.11],[-.76,1.46,1.04*s-.11]);
      glass([.9*s,.93,-1.65],[.9*s,.93,1.65],[.76*s,1.46,.93],[.76*s,1.46,-1.15]);
      f.beam([.89*s,.93+road,-.2],[.75*s,1.46+road,-.2],.082,tire);
    }
  }
  for(const s of [-1,1]){
    box(s*w*.34,.68,d*.5,.34,.14,.06,white);
    box(s*w*.34,.69,-d*.5,.38,.19,.06,'#c7362f');
    for(const t of [-1,1]){
      const r=bus?.47:.32,xc=s*(w*.5-.08),zc=t*d*.31;
      // A short transversely oriented octagonal wheel.
      const at=(i,offset)=>[xc+s*offset,road+r+r*Math.cos(i*tau/8),zc+r*Math.sin(i*tau/8)];
      for(let i=0;i<8;i++){
        f.quad(at(i,-.15),at(i,.14),at(i+1,.14),at(i+1,-.15),tire);
        f.tri(at(i,.14),at(i+1,.14),[xc+s*.14,road+r,zc],tire);
      }
      box(xc+s*.15,r,zc,.025,r,r,chrome);
    }
  }
}
