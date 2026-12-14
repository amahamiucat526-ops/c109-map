import {posters,posterURL} from './poster-art.js';
import {exhibit} from './expo-model.js';
import {LAYOUTS,halls} from './atlas.js';

// The crops in interiors/ use local normalized coordinates. The original East
// halls face the other way in east-model.js. E7's crop follows the diagonal
// edge of the quay and has a different border than E1–3.
const artByTable=new Map();
for(const p of posters){
  const id=p.hall+'/'+p.label;
  if(!artByTable.has(id))artByTable.set(id,[]);
  artByTable.get(id).push(p);
}
const pi=Math.PI;
export const frames={
  east:[793,816,pi], west:[1058,590,0], south:[1124,442,0]
};
const maps={
  e1:['east',92.5,116.5,-92.5,-89],e2:['east',188.5,116.5,-96,-89],
  e3:['east',281,116.5,-92.5,-89],e7:['east',364,-141,100.8,128.65],
  w1:['west',-98,0,96,152],w2:['west',2,0,96,152],
  w3:['west',-101,54,56,98],w4:['west',-101,-3,162,57],
  s1:['south',-36,0,72,77],s2:['south',-36,-77,72,77],
  s3:['south',-36,0,72,77],s4:['south',-36,-77,72,77]
};
export function placement(id,m){
  const [wing,x0,z0,sx,sz]=maps[id];
  const k=wing==='east'?1:.95;
  let x=x0+m.x*sx,z=z0+m.y*sz;
  // The side-wall row in the West 1–2 drawings is inside the recess of the L.
  if((id==='w1'||id==='w2')&&z>52&&Math.abs(x)<48.25)x=Math.sign(x)*48.25;
  if((id==='w1'||id==='w2')&&z>50&&Math.abs(x)<46)z=50.2;
  if(id==='e7')x=Math.min(425+(-13-z)*64/102,x);
  const [l,t,r,b]=m.bbox;
  return {x:x*k,z:z*k,w:Math.abs((r-l)*sx*k),d:Math.abs((b-t)*sz*k)};
}

const metal='#8a9da7',ivory='#f1eee7',black='#33454e',paper='#fff8e6';
const cloth=['#819bb8','#c0ac96','#94b1ad','#687d9b','#ad9caa','#789aa0','#a59d88','#a2aec4'];
const covers=['#8a9db1','#bc7d71','#475d77','#a09cbb','#bf9c5f','#eeeae1','#559889','#5b788c'];

export function facing(id,m,prev,next){
  // aSide encodes the presentation side of back-to-back tables.
  let yaw=({top:-pi/2,bottom:pi/2,right:pi,left:0})[m.aSide];
  if(yaw!==undefined)return id[0]==='e'&&id!=='e7'?yaw+pi:yaw;
  if(id==='e7'&&Number(m.label.slice(1))<=18&&m.label.startsWith('A'))return -pi+Math.atan2(102,64);
  const neighbors=[prev,next].filter(n=>n&&n.label.slice(0,-2)===m.label.slice(0,-2));
  const [,,,sx,sz]=maps[id];
  const dx=neighbors.map(n=>(n.x-m.x)*sx),dz=neighbors.map(n=>(n.y-m.y)*sz);
  const i=dx.length===2&&Math.hypot(dx[1],dz[1])<Math.hypot(dx[0],dz[0])?1:0;
  const vertical=dx.length?Math.abs(dx[i])<Math.abs(dz[i]):Math.abs(m.x-.5)>Math.abs(m.y-.5);
  const axis=id==='w1'?.28:id==='w2'?.72:.5;
  return vertical?((m.x-axis)*sx<0?pi/2:-pi/2):((m.y-.5)*sz<0?0:pi);
}

// Scene dressing is illustrative. All desks and company footprints, including
// wall tables and the triangular annex, come from the actual day-three markers.
function desk(g,id,m,i,markers){
  const {x,z,w,d}=placement(id,m);
  const yaw=facing(id,m,markers[i-1],markers[i+1]),c=Math.cos(yaw),s=Math.sin(yaw);
  const span=Math.min(1.78,(Math.abs(s)>.6?d:w)*.996);
  const seed=(m.label.codePointAt(0)*53+Number(m.label.slice(-2))*17+i*11)>>>0;
  const fabric=cloth[(m.label.codePointAt(0)+Math.floor(i/14))%cloth.length];
  const item=(u,y,v,width,h,depth,color)=>g.box(x+u*c+v*s,y,z-u*s+v*c,width,h,depth,color,yaw);
  g.layer(1,'booth');
  item(0,.72,0,span,.08,.5,fabric);
  item(0,.43,.228,span,.54,.043,fabric);
  g.layer(1,'detail');
  for(const t of [-1,1])item(span*.41*t,.355,0,.047,.704,.42,metal);
  for(const t of [-1,1]){
    const h=.05+(seed+(t>0?0:5))%7*.014;
    const u=span*.244*t;
    item(u,.757+h/2,-.018,.35,h,.31,paper);
    item(u,.768+h,-.018,.354,.019,.31,covers[(seed+(t>0?2:5))%8]);
  }
  const media=artByTable.get(id+'/'+m.label);
  if(media){
    const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const width=Math.min(.81,span/(media[0].side==='ab'?1:2)-.046),height=width*1.5;
    for(const work of media){
      const u=work.side==='ab'?-.18:work.side==='a'?-span/4:span/4;
      const [px,pz]=at(u,-.186);
      const y=2.39-height/2;
      item(u,1.62,-.23,.035,1.76,.039,metal);
      item(u,2.414,-.218,width+.074,.035,.045,black);
      item(u,y,-.217,width+.026,height+.026,.035,ivory);
      g.poster(posterURL,work.uv,px,y,pz,width,height,yaw);
      const [a,b]=at(u,.258);
      g.sign((m.label+(work.side||''))+'  '+work.name,a,.722,b,width+.035,.14,yaw,'#293852');
    }
  }else if(seed%5<2){
    item(-span*.41,1.27,-.23,.031,1.09,.038,metal);
    item(-span*.41,1.62,-.23,.39,.55,.044,ivory);
    item(-span*.41,1.655,-.201,.355,.423,.022,covers[(seed+1)%8]);
  }else{
    item(span*.059,.857,.08,.24,.185,.025,ivory);
  }
  // Reuse the same block letters and 2-digit numbers in the sign atlas
  // rather than allocating a high-resolution texture tile for each table.
  g.sign(m.label[0],x+.263*s-.13*c,.55,z+.263*c+.13*s,.205,.183,yaw,black,ivory);
  g.sign(m.label.slice(1),x+.263*s+.102*c,.55,z+.263*c-.102*s,.26,.183,yaw,ivory,black);
}

function company(g,id,m){
  exhibit(g,m,placement(id,m));
}

export function buildBooths(kit){
  const groups=Object.fromEntries(Object.entries(frames).map(([k,p])=>[k,kit.frame(k,...p)]));
  for(const {id,category} of halls){
    const g=groups[maps[id][0]],markers=LAYOUTS[id].markers;
    markers.forEach((m,i)=>category==='circle'?desk(g,id,m,i,markers):company(g,id,m,i));
  }
}
