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
const cloth=['#62839e','#c8937d','#759d96','#3a4e72','#b78294','#427b89','#9e886d','#958eaf'];
const covers=['#486487','#bb4e47','#29334a','#7c6597','#c58636','#cc746e','#277b79','#38536c'];
// Each local print tile has a hall header and a caption around its illustration.
// Crop only the centre of that very same tile for the sample on the table.
function coverArt([l,b,r,t]){
  const dx=(r-l)/156,dy=(t-b)/236;
  return [l+33*dx,b+70*dy,r-33*dx,t-37*dy];
}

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
  const fabric=cloth[(seed+Math.floor(i/5))%cloth.length];
  const item=(u,y,v,width,h,depth,color,turn=0)=>g.box(x+u*c+v*s,y,z-u*s+v*c,width,h,depth,color,yaw+turn);
  const at=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
  const media=artByTable.get(id+'/'+m.label);
  g.layer(1,'booth');
  item(0,.72,0,span,.08,.5,fabric);
  item(0,.43,.228,span,.54,.043,fabric);
  g.layer(1,'detail');
  // The narrow hem sits proud of the skirt. Keep these and all stock in the
  // proximity-culled detail tiles, independent of walkable table footprints.
  item(0,.184,.251,span-.012,.021,.008,media?paper:ivory);
  for(const t of [-1,1]){
    item(span*.41*t,.355,0,.047,.704,.42,metal);
    const h=.044+(seed+(t>0?0:5))%7*.014;
    const u=span*.237*t,v=.021,col=covers[(seed+(t>0?2:5))%8];
    const work=media?.find(p=>p.side==='ab'||p.side===(t<0?'a':'b'));
    item(u,.76+h/2,v,.218,h,.295,paper);
    item(u,.764+h,v,.224,.009,.303,col);
    item(u-.109,.76+h/2,v,.01,h,.297,col);
    if(work){
      g.poster(posterURL,coverArt(work.uv),...at(u,.771+h,v),.214,.299,yaw,true);
      for(let j=1;j<4;j++)item(u,.76+h*j/4,v+.147,.218,.003,.004,'#b9b4a8');
      // Let the sample stand between the stacks and the print,
      // leaving the sign and the real circle name fully legible from the aisle.
      const a=work.side==='ab'?(t>0?span*.405:-span*.07):span*.07*t;
      const w=.224,H=w*1.42;
      item(a,.774,-.091,w+.051,.024,.182,black);
      item(a,.783+H/2,-.047,w+.02,H+.014,.034,paper);
      item(a,.783+H/2,-.027,w+.027,H+.019,.009,col);
      g.poster(posterURL,coverArt(work.uv),...at(a,.783+H/2,-.019),w,H,yaw);
      item(a,.798,-.011,w+.029,.031,.023,black);
      g.sign('見本',...at(a,.795,.003),.09,.038,yaw,'#ac3641');
      // Clip-on identification card. No price or stock is inferred.
      item(u,.8,.201,.154,.085,.009,ivory);
      g.sign('SAMPLE',...at(u,.8,.208),.144,.069,yaw,ivory,black);
      item(u,.763,.197,.18,.011,.045,black);
    }else{
      // Embossed paper band on otherwise anonymous book stacks.
      g.sign('SAMPLE',...at(u,.771+h,.096),.215,.053,yaw,ivory,black,true);
    }
  }
  if(media){
    for(const side of [-1,1]){
      // Alternating fabric pleats at the corners and a weighted lower seam.
      for(let j=0;j<4;j++){
        const a=side*(span*.5-.03-.047*j);
        item(a,.449,.251,.057,.57,.012,fabric,(j%2?1:-1)*.48);
      }
      item(side*(span*.5-.234),.451,.252,.012,.573,.009,paper);
    }
    item(0,.722,.253,span-.022,.086,.006,'#293852');
    const width=Math.min(.81,span/(media[0].side==='ab'?1:2)-.046),height=width*1.5;
    for(const work of media){
      const u=work.side==='ab'?-.18:work.side==='a'?-span/4:span/4;
      const y=2.39-height/2;
      item(u,1.62,-.23,.035,1.76,.039,metal);
      item(u,2.414,-.218,width+.074,.035,.045,black);
      item(u,y,-.217,width+.026,height+.026,.035,ivory);
      item(u,2.37-height,-.214,width+.055,.024,.041,black);
      item(u,.793,-.22,.103,.062,.058,black);
      for(const t of [-1,1]){
        item(u+t*width*.395,2.401,-.191,.042,.063,.029,metal);
        item(u+t*width*.395,2.424,-.191,.027,.023,.031,black);
      }
      g.poster(posterURL,work.uv,...at(u,y,-.193),width,height,yaw);
      g.sign((m.label+(work.side||''))+'  '+work.name,...at(u,.722,.259),width+.035,.14,yaw,'#293852');
      // A single double space has room for a narrow cloth banner and a
      // stack of flat paper bags, separate from the printed books.
      if(work.side==='ab'){
        const a=span*.248;
        item(a,.414,.259,.343,.478,.011,ivory);
        g.poster(posterURL,coverArt(work.uv),...at(a,.414,.267),.328,.463,yaw);
        item(a,.649,.266,.357,.021,.013,black);
        const bag=-span*.402;
        item(bag,.804,-.01,.197,.086,.283,'#d8b591');
        item(bag,.851,-.01,.199,.011,.288,'#e9ccb1');
        for(const t of [-1,1])item(bag+t*.042,.86,-.159,.008,.007,.071,ivory);
        item(bag,.86,-.194,.087,.007,.008,ivory);
      }
    }
  }else if(seed%5<2){
    const a=-span*.36,y=1.385+(seed%4)*.097;
    item(a,(y+.76)/2,-.23,.031,y-.76,.038,metal);
    item(a,y,-.23,.39,.55,.044,ivory);
    const ink=covers[(seed+1)%8];
    item(a,y+.033,-.201,.355,.423,.022,ink);
    g.sign('C109',...at(a,y+.131,-.186),.319,.085,yaw,ink);
    g.sign(m.label[0],...at(a-.092,y-.037,-.186),.136,.128,yaw,black,ivory);
    g.sign(m.label.slice(1),...at(a+.077,y-.037,-.186),.18,.127,yaw,ivory,black);
  }else{
    item(0,.857,.08,.24,.185,.025,ivory);
    g.sign('見本',...at(0,.857,.096),.222,.115,yaw,black);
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
