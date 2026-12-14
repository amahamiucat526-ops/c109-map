import {dressMaterial} from './surface-shader.js';
import * as T from './three-lib.js';

// The master 1F drawing uses 101 pixels per 96 m bay at 1440 px width.
// Coordinates are measured from this plan, keeping height independent of map zoom.
export const pitch=.95;
export const sitePoint=(u,v,y=0)=>new T.Vector3((u-810)*pitch,y,(v-640)*pitch);
export const floorY=[-.3,0,7,12,17,27,35,41,47];
const up=new T.Vector3(0,1,0);
const temp=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),pos=new T.Vector3();

export function makeKit(scene,nav,repaint=()=>{}){
  const batches=new Map(),colors=new Map(),atlas=new Map(),anchors=new Map(),layers=[];
  const unit=new T.BoxGeometry(1,1,1);
  const opaque=new T.MeshLambertMaterial({side:T.DoubleSide});
  const glazed=new T.MeshLambertMaterial({transparent:true,opacity:.48,side:T.DoubleSide,depthWrite:false});
  dressMaterial(opaque,false);dressMaterial(glazed,true);
  const glow=new T.MeshBasicMaterial({color:new T.Color().setRGB(3.2,3.2,3.2),side:T.DoubleSide});
  const material=[opaque,glazed,glow];
  const sheets=new Map();
  const pages=[];
  function art(src){
    if(sheets.has(src))return sheets.get(src);
    const map=new T.CanvasTexture();
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    mat.visible=false;
    const index=material.push(mat)-1;
    sheets.set(src,index);
    if(typeof Image!=='undefined'){
      const photo=new Image();
      photo.decoding='async';
      photo.onload=()=>{map.image=photo;map.needsUpdate=true;mat.visible=true;repaint()};
      photo.src=src;
    }
    return index;
  }
  function page(){
    const el=document.createElement('canvas');
    el.width=2048;el.height=1024;
    const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,alphaTest:.1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const sheet={ctx:el.getContext('2d'),tex,index:material.push(mat)-1,count:0};
    pages.push(sheet);return sheet;
  }
  function glyph(text,w,h,bg,fg){
    const key=[text,bg,fg,Math.round(4*w/h)].join('|');
    if(atlas.has(key))return atlas.get(key);
    const sheet=pages.at(-1)?.count<128?pages.at(-1):page();
    const c=sheet.ctx,x=sheet.count%8*256,y=Math.floor(sheet.count++/8)*64;
    c.save();c.translate(x+128,y+32);
    c.fillStyle=bg||'#29475e';c.fillRect(-128,-32,256,64);
    c.font='bold 48px system-ui, sans-serif';c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    c.scale(Math.min(4*h/w,232/Math.max(1,c.measureText(text).width)),1);
    c.fillText(String(text),0,0);c.restore();
    const cell={index:sheet.index,uv:[(x+2)/2048,1-(y+62)/1024,(x+254)/2048,1-(y+2)/1024]};
    atlas.set(key,cell);return cell;
  }
  function color(s){
    if(!colors.has(s))colors.set(s,new T.Color(typeof s==='string'?s.replace('glass:',''):s));
    return colors.get(s);
  }
  function frame(wing,px,pz,turn=0){
    const origin=sitePoint(px,pz),cs=Math.cos(turn),sn=Math.sin(turn);
    const point=([x,y,z])=>[origin.x+x*cs+z*sn,y,origin.z+z*cs-x*sn];
    let floor=1,kind='body';
    function layer(level,type='body'){floor=Number(level);kind=type}
    function get(s,index=String(s).startsWith('glass:')?1:kind==='glow'?2:0,tile=''){
      const key=[wing,floor,kind,index,tile].join('|');
      let b=batches.get(key);
      if(!b){
        b={wing,floor,kind,index,verts:[],rgb:[],uv:[],matrix:[],colors:[]};
        batches.set(key,b);
      }
      return b;
    }
    function instance(w,h,d,s){
      if(!(w>0&&h>0&&d>0))return;
      const cell=kind==='detail'?32:kind==='booth'?54:0;
      const sector=cell?Math.floor(pos.x/cell)*1000+Math.floor(pos.z/cell):'';
      const b=get(s,undefined,sector);
      temp.compose(pos,q,v.set(w,h,d)).toArray(b.matrix,b.matrix.length);
      color(s).toArray(b.colors,b.colors.length);
    }
    function box(x,y,z,w,h,d,s,yaw=0){
      pos.set(origin.x+x*cs+z*sn,y,origin.z+z*cs-x*sn);
      if(nav&&kind!=='roof'&&kind!=='detail'&&kind!=='glow')nav.box(pos.x,y,pos.z,w,h,d,turn+yaw,kind,wing);
      q.setFromAxisAngle(up,turn+yaw);
      instance(w,h,d,s);
    }
    function beam(a,b,w,s,d=w){
      const [x,y,z]=point(a),[u,k,r]=point(b);
      pos.set((x+u)/2,(y+k)/2,(z+r)/2);
      v.set(u-x,k-y,r-z);
      const len=v.length();
      if(len<.0001)return;
      q.setFromUnitVectors(up,v.normalize());instance(w,len,d,s);
    }
    function tri(a,b,c,s){
      const t=get(s),col=color(s);
      t.verts.push(...point(a),...point(b),...point(c));
      for(let i=0;i<3;i++)col.toArray(t.rgb,t.rgb.length);
    }
    function quad(a,b,c,d,s){tri(a,b,c,s);tri(a,c,d,s)}
    function slab(poly,y,h,s){
      if(nav&&kind!=='roof'&&h>.07&&y>0)nav.surface(poly.map(([x,z])=>point([x,y,z])),y);
      const p=poly.map(([x,z])=>[x,y,z]),u=poly.map(([x,z])=>[x,y-h,z]);
      for(const [i,j,k] of T.ShapeUtils.triangulateShape(poly.map(([x,z])=>new T.Vector2(x,z)),[])){
        tri(p[k],p[j],p[i],s);if(h>0)tri(u[i],u[j],u[k],s);
      }
      if(h>0)p.forEach((a,i)=>{const j=(i+1)%p.length;quad(a,p[j],u[j],u[i],s)});
    }
    function column(x,y,z,r,h,s,n=10){
      if(nav&&kind!=='roof'&&kind!=='detail'&&kind!=='glow'&&r>.18&&h>1){
        const p=point([x,y,z]);nav.box(p[0],p[1],p[2],r*1.7,h,r*1.7,0,kind,wing);
      }
      const at=(i,t)=>[x+Math.cos(2*Math.PI*i/n)*r,y+t,z+Math.sin(2*Math.PI*i/n)*r];
      for(let i=0;i<n;i++){
        const a=at(i,h/2),b=at(i+1,h/2);
        quad(a,b,at(i+1,-h/2),at(i,-h/2),s);
        tri(a,[x,y+h/2,z],b,s);
      }
    }
    function sign(text,x,y,z,w,h,angle=0,bg='#274564',fg='#ffffff',flat=false){
      const {index,uv}=glyph(text,w,h,bg,fg);
      decal(index,uv,x,y,z,w,h,angle,flat);
    }
    function poster(src,uv,x,y,z,w,h,yaw=0,flat=false){decal(art(src),uv,x,y,z,w,h,yaw,flat)}
    function ramp(a,b,width,lanes=1){nav?.ramp(point(a),point(b),width,lanes)}
    function decal(index,[l,b,r,t],x,y,z,w,h,angle,flat){
      const batch=get('',index),cs=Math.cos(angle),sn=Math.sin(angle);
      const corner=(u,v)=>point([x+u*w*cs-(flat?v*h*sn:0),y+(flat?0:v*h),z-u*w*sn-(flat?v*h*cs:0)]);
      const A=corner(-.5,-.5),B=corner(.5,-.5),C=corner(.5,.5),D=corner(-.5,.5);
      batch.verts.push(...A,...B,...C,...A,...C,...D);
      batch.uv.push(l,b,r,b,r,t,l,b,r,t,l,t);
    }
    function floorText(text,x,y,z,w,h,angle,bg,fg){sign(text,x,y,z,w,h,angle,bg,fg,true)}
    function anchor(id,x,y,z){anchors.set(id,new T.Vector3(...point([x,y,z])))}
    return {layer,box,beam,column,slab,quad,tri,sign,floorText,anchor,ramp,poster};
  }
  function finish(){
    const materials=new Map();
    let instances=0,faces=0;
    for(const b of batches.values()){
      const {index,wing,floor,kind}=b;
      const add=mesh=>{
        mesh.userData={wing,floor,kind};
        mesh.name=wing+' / '+floor+'F / '+kind;
        mesh.castShadow=!index&&kind!=='detail'&&kind!=='ground';
        mesh.receiveShadow=!index;
        mesh.matrixAutoUpdate=false;
        scene.add(mesh);layers.push(mesh);
      };
      if(b.matrix.length){
        const count=b.matrix.length/16;
        const mesh=new T.InstancedMesh(unit,material[index],count);
        mesh.instanceMatrix.array.set(b.matrix);
        mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colors),3);
        mesh.computeBoundingSphere();add(mesh);instances+=count;
      }
      if(b.verts.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(b.verts,3));g.computeVertexNormals();
        if(b.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
        if(b.rgb.length){
          g.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
          if(!materials.has(index)){
            const m=material[index].clone();m.vertexColors=true;
            if(index<2)dressMaterial(m,index===1);
            materials.set(index,m);
          }
        }
        g.computeBoundingSphere();add(new T.Mesh(g,materials.get(index)||material[index]));
        faces+=b.verts.length/9;
      }
    }
    for(const {tex} of pages)tex.needsUpdate=true;
    batches.clear();
    nav?.indexMeshes?.(layers);
    return {layers,anchors,instances,faces};
  }
  return {frame,finish};
}
