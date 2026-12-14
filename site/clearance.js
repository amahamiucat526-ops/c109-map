// Static geometry is baked in world coordinates by makeKit. Test a walker's
// vertical clearance even when a mesh is hidden by distance or a floor cut.
const size=4,margin=.45,head=1.90;
const key=(x,z,y)=>x*65536+z*64+y;
const cell=x=>Math.floor(x/size);
const {abs,min,max}=Math;

// Intersect the upright body segment with each expanded local slab of a
// transformed unit box. This also covers diagonal banisters and lintels.
function boxHit({data:m,i},x,z,lo,hi,r){
  x-=m[i+12];z-=m[i+14];lo-=m[i+13];hi-=m[i+13];
  for(let j=i;j<i+12;j+=4){
    const a=m[j],b=m[j+1],c=m[j+2],p=a*x+c*z;
    const d=.5*(a*a+b*b+c*c)+r*Math.sqrt(a*a+c*c);
    if(abs(b)<1e-8){if(abs(p)>d)return false}
    else{
      const u=(-d-p)/b,v=(d-p)/b;
      lo=max(lo,min(u,v));hi=min(hi,max(u,v));
      if(lo>hi)return false;
    }
  }
  return true;
}

// Triangle vs upright prism, using separating axes. The grid lookup has
// already checked the three world axes. The remaining axes are the normal
// and the cross products of each edge with the three world axes.
function triHit({data:m,i},x,z,lo,hi,r){
  const y=(lo+hi)/2,h=(hi-lo)/2;
  const ax=m[i]-x,ay=m[i+1]-y,az=m[i+2]-z;
  const bx=m[i+3]-x,by=m[i+4]-y,bz=m[i+5]-z;
  const cx=m[i+6]-x,cy=m[i+7]-y,cz=m[i+8]-z;
  function apart(u,v,w){
    const d=r*(abs(u)+abs(w))+h*abs(v);
    const a=ax*u+ay*v+az*w,b=bx*u+by*v+bz*w,c=cx*u+cy*v+cz*w;
    return min(a,b,c)>d||max(a,b,c)<-d;
  }
  function edge(u,v,w){return apart(0,w,-v)||apart(-w,0,u)||apart(v,-u,0)}
  const u=bx-ax,v=by-ay,w=bz-az,p=cx-ax,q=cy-ay,s=cz-az;
  return !apart(v*s-w*q,w*p-u*s,u*q-v*p)&&!edge(u,v,w)&&!edge(p,q,s)&&!edge(cx-bx,cy-by,cz-bz);
}

export function clearanceIndex(layers){
  const grid=new Map();
  function insert(mesh,data,i,left,right,low,high,back,front,box){
    if(high<.29||low>53)return;
    const item={mesh,data,i,left,right,low,high,back,front,box};
    for(let a=cell(left-margin);a<=cell(right+margin);a++)
      for(let b=cell(back-margin);b<=cell(front+margin);b++)
        for(let c=cell(low-head);c<=cell(high-.29);c++){
          const k=key(a,b,c);
          let list=grid.get(k);
          if(!list)grid.set(k,list=[]);
          list.push(item);
        }
  }
  for(const mesh of layers){
    if(mesh.isInstancedMesh){
      const m=mesh.instanceMatrix.array;
      for(let i=0;i<m.length;i+=16){
        const x=m[i+12],y=m[i+13],z=m[i+14];
        const u=.5*(abs(m[i])+abs(m[i+4])+abs(m[i+8]));
        const v=.5*(abs(m[i+1])+abs(m[i+5])+abs(m[i+9]));
        const w=.5*(abs(m[i+2])+abs(m[i+6])+abs(m[i+10]));
        insert(mesh,m,i,x-u,x+u,y-v,y+v,z-w,z+w,true);
      }
    }else{
      const m=mesh.geometry.attributes.position.array;
      for(let i=0;i<m.length;i+=9){
        insert(mesh,m,i,min(m[i],m[i+3],m[i+6]),max(m[i],m[i+3],m[i+6]),
          min(m[i+1],m[i+4],m[i+7]),max(m[i+1],m[i+4],m[i+7]),
          min(m[i+2],m[i+5],m[i+8]),max(m[i+2],m[i+5],m[i+8]),false);
      }
    }
  }
  return function hit(x,z,y,r,step){
    const list=grid.get(key(cell(x),cell(z),cell(y)));
    if(!list)return;
    const lo=y+step,hi=y+head;
    for(const p of list){
      if(lo>p.high||hi<p.low||x+r<p.left||x-r>p.right||z+r<p.back||z-r>p.front)continue;
      if(p.box?boxHit(p,x,z,lo,hi,r):triHit(p,x,z,lo,hi,r))return p;
    }
  };
}
