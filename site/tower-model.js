// Conference Tower. Drawing references: Tokyo Big Sight, Facility_all_page pp. 1–2,
// C_layout pp. 1, 12, 16–20 and the venue's frontal exterior photographs.
// Dimensions are metres; levels between the entrance and the roof are interpolated.
const heights={1:0,2:7,6:35,7:41,8:47};
const stone='#d8dedb', ivory='#eee9df', steel='#84989f', silver='#c8d2d4';
const glass='#608597', night='#385568', ink='#273c50', oak='#c0946c';
const coral='#be634d', indigo='#485973', gold='#ddae72';
const axis=23.75, pierHalf=5.55, skirt=28.5, crown=52;
const signs=[-1,1];
const panel=['#ddd3c0','#e9dfcc','#d9cdb8','#e5daca','#ece4d7','#d4cbb8'];
const half=y=>pierHalf+(axis-pierHalf)*(y-skirt)/(crown-skirt);
const edge=y=>axis+half(y);
const across=(side,u,v)=>side%2===0?[u,(1-side)*v]:[(2-side)*v,u];
const point=(side,u,y,v)=>{const [x,z]=across(side,u,v);return [x,y,z]};

export function buildTower(kit){
  const g=kit.frame('tower',1058.8,816);
  g.layer(7);
  g.anchor('tower',0,42.6,0);
  reception(kit.frame('tower',983,845));
  shafts(g);
  skywalk(g);
  lantern(g);
  upperRooms(g);
  auditorium(g);
  restaurant(g);
  roof(g);
}

function shafts(g){
  for(const sx of signs)for(const sz of signs){
    const x=sx*axis,z=sz*axis;
    g.layer(1);
    g.box(x,3.45,z,11.05,6.9,11.05,stone);
    g.box(x,.32,z,11.28,.64,11.28,steel);
    for(let i=-1;i<=1;i++)g.box(x+2.25*i,1.62,z-sz*5.58,1.75,2.9,.09,night);
    g.layer(2);
    g.box(x,8.5,z,10.98,3,10.98,glass);
    g.box(x,7.16,z,11.32,.32,11.32,night);
    g.box(x,8.38,z-sz*5.55,2.45,2.76,.11,ink);
    for(const u of signs)g.box(x+u*.58,8.31,z-sz*5.65,1.1,2.6,.1,silver);
    g.layer(2,'shell');
    g.box(x,19.17,z,10.86,18.42,10.86,night);
    for(let side=0;side<4;side++){
      const at=(u,y,v=5.55)=>{
        const [a,b]=across(side,u,v);return [a+x,y,b+z];
      };
      for(let j=0;j<3;j++){
        const y=7.3+j*6.98;
        for(const t of signs)g.beam(at(t*5.2,y),at(-t*5.2,y+6.98),.43,'#b5c2c8');
      }
      for(let j=0;j<4;j++)g.beam(at(-5.52+3.68*j,7,5.74),at(-5.52+3.68*j,28.46,5.74),.19,silver);
      for(let j=0;j<21;j++){
        const y=7.34+j;
        g.beam(at(-5.6,y,5.72),at(5.6,y,5.72),.09,j%7===0?ivory:'#8fadb9');
      }
    }
    g.box(x,27.98,z,11.72,.56,11.72,silver);
    g.box(x,28.36,z,11.42,.27,11.42,ivory);
  }
}

// Long glazed incline on the reception side of the entrance hall.
function skywalk(g){
  const x0=-83.4,x1=-30.5,z=17.4,y0=7,y1=35;
  g.layer(2);
  g.box(x0-1.2,y0-.27,z,2.8,.54,5.4,silver);
  g.layer(2,'shell');
  // Close the low end of the incline with a stepped plinth and a continuous
  // side skirt. Walkers can pass underneath once the soffit clears 2.3 m.
  const grade=(y1-y0)/(x1-x0),run=6.84,bay=run/8;
  for(let n=1;n<8;n++){
    const h=n*bay*grade-.2;
    g.box(x0+(n+.5)*bay,y0+(h-.24)/2,z,bay,h+.24,5.08,steel);
  }
  for(const side of signs){
    const lane=z+side*1.23;
    g.beam([x0,y0-.57,lane],[x1,y1-.57,lane],1.12,steel,2.55);
    for(let i=0;i<144;i++){
      const f=i/144;
      g.box(x0+(x1-x0)*f,y0+(y1-y0)*f-.11,lane,.39,.24,1.47,i%2?'#486377':'#597689');
    }
    for(const t of signs)g.beam([x0,y0+.92,lane+t*.86],[x1,y1+.92,lane+t*.86],.105,ink);
    const v=z+side*2.6;
    g.tri([x0,y0,v],[x0+run,y0,v],[x0+run,y0+grade*run,v],silver);
    for(let n=1;n<=4;n++){
      const h=grade*run*n/4;
      g.box(x0+run*n/4,y0+h/2,v,.056,h,.055,steel);
    }
    g.quad([x0,y0,v],[x1,y1,v],[x1,y1+4.3,v],[x0,y0+4.3,v],'glass:#689aaf');
    for(const h of [0,1.05,3.37,4.3])g.beam([x0,y0+h,v],[x1,y1+h,v],.14,silver);
    for(let i=0;i<=22;i++){
      const f=i/22,x=x0+(x1-x0)*f;
      g.box(x,y0+(y1-y0)*f+2.15,v,.09,4.3,.12,silver);
    }
  }
  g.beam([x0,y0+4.35,z],[x1,y1+4.35,z],.27,silver,5.48);
  g.box(-29.4,y1-.55,z,5.21,1.04,5.8,steel);
}

// The four inverted frusta are separate, with recessed glazing between each pair.
// Nine horizontal joints subdivide the champagne-coloured triangular rainscreen.
function lantern(g){
  g.layer(6,'shell');
  g.box(0,29.12,0,53.5,1.16,53.5,'#91a2ac');
  for(const s of signs)for(const u of signs)g.beam([0,28.47,0],[s*26,28.47,u*26],.21,night);
  g.column(0,28.44,0,3.6,.3,night,8);
  for(let side=0;side<4;side++){
    for(const s of signs){
      const at=(u,y)=>point(side,s*axis+u,y,edge(y));
      const inner=(u,y)=>point(side,s*(axis-half(y)),y,u);
      for(let row=0;row<9;row++){
        const y0=skirt+(crown-skirt)*row/9,y1=skirt+(crown-skirt)*(row+1)/9;
        const a=half(y0),b=half(y1), count=row+3;
        g.layer(y0<35?6:y0<41?7:8,'shell');
        // One more span on the upper seam gives the straight alternating lattice.
        for(let j=0;j<=count;j++){
          const lo=at(-a+2*a*j/count,y0);
          const l=at(-b+2*b*j/(count+1),y1);
          const r=at(-b+2*b*(j+1)/(count+1),y1);
          const k=(row*7+j*2+side)%6;
          g.tri(l,r,lo,panel[k]);
          if(j<count){
            const next=at(-a+2*a*(j+1)/count,y0);
            g.tri(lo,r,next,panel[(k+3)%6]);
          }
          g.beam(lo,l,.095,'#9e988d');
          g.beam(lo,r,.095,'#9e988d');
        }
        g.beam(at(-b,y1),at(b,y1),.135,'#a69f92');
        g.beam(at(-s*a,y0),at(-s*b,y1),.35,ivory);
        g.beam(at(s*a,y0),at(s*b,y1),.27,ivory);
        g.quad(inner(26.6,y0),inner(edge(y0),y0),inner(edge(y1),y1),inner(26.6,y1),'#82929b');
        g.beam(inner(26.6,y1),inner(edge(y1),y1),.09,steel);
      }
    }
    for(const [f,y0,y1] of [[6,28.5,41],[7,41,47],[8,47,52]]){
      g.layer(f,'shell');
      const a=axis-half(y0),b=axis-half(y1);
      const at=(u,y)=>point(side,u,y,26.7);
      const lo=at(-a,y0),ro=at(a,y0),hi=at(-b,y1),ri=at(b,y1);
      if(b<.001)g.tri(lo,ro,hi,glass);
      else g.quad(lo,ro,ri,hi,glass);
      for(const d of signs)g.beam(at(d*a,y0),at(-d*b,y1),.31,silver);
      for(let u=-16;u<=16;u+=2){
        if(Math.abs(u)>=a)continue;
        const stop=Math.min(y1,crown-Math.abs(u)*(crown-skirt)/(axis-pierHalf));
        g.beam(at(u,y0),at(u,stop),.12,silver);
      }
      for(let h=y0;h<y1;h+=1.65)g.beam(at(half(h)-axis,h),at(axis-half(h),h),.12,silver);
    }
  }
  g.layer(6,'shell');
  g.box(0,33.32,27.07,24.7,2.57,.76,stone);
  g.sign('TOKYO BIG SIGHT',0,33.35,27.49,22.3,2.21,0,stone,ink);
}

function roof(g){
  g.layer(8,'roof');
  // Broad eaves wrap the central service deck. A diagonal central roof serves the hall.
  g.box(0,51.96,0,95,.65,95,'#d9d9d1');
  for(let side=0;side<4;side++){
    const at=(u,y,v)=>point(side,u,y,v);
    for(const v of [46.64,47.42])g.beam(at(-47.42,52.47,v),at(47.42,52.47,v),.39,ivory);
    g.beam(at(-46,52.4,46),at(-30,52.4,30),.5,silver);
    for(let u=-42;u<44;u+=3)g.beam(at(u,52.31,46),at(u,52.31,Math.max(Math.abs(u),32)),.09,'#bac4c6');
    const left=at(-18,52.42,29),right=at(18,52.42,29),tip=at(0,53.5,46);
    g.tri(left,right,tip,'#c8cfd1');
    for(const corner of [left,right])g.beam(corner,tip,.35,ivory);
  }
  g.box(0,52.55,0,43.6,.8,43.6,steel,Math.PI/4);
  g.box(0,53.61,0,41.7,1.42,41.7,'#b5c1c6',Math.PI/4);
  g.box(0,54.4,0,37.9,.31,37.9,'#9cb9b2',Math.PI/4);
  for(const sx of signs)for(const sz of signs){
    const x=sx*axis,z=sz*axis;
    g.box(x,54.73,z,10.16,4.75,10.34,'#b0bdc5');
    g.box(x,57.36,z,10.55,.54,10.67,ivory);
    g.box(x,57.76,z,8.97,.31,8.97,silver);
    for(let i=-4;i<=4;i++){
      g.box(x+i,55.1,z+sz*5.2,.11,4.15,.21,steel);
      g.box(x+sx*5.1,55.1,z+i,.21,4.15,.11,steel);
    }
  }
}


// Truncate the four mid-façade recesses at the glass bridge. Leave an actual
// double-height void above the octagonal international auditorium on 8F.
function deck(g,floor){
  const y=heights[floor],r=edge(y-.6)-.18,gap=2*axis-r;
  g.layer(floor);
  if(floor!==8){
    const notch=[[-r,r],[-gap,r],[-gap,26.5],[gap,26.5],[gap,r],[r,r]];
    const path=[];
    for(let n=0;n<4;n++){
      for(const [x,z] of notch.slice(0,-1)){
        path.push([[x,z],[z,-x],[-x,-z],[-z,x]][n]);
      }
    }
    g.slab(path,y,.46,stone);
  }else{
    for(let n=0;n<4;n++){
      const corner=[[-r,r],[-gap,r],[-gap,26.5],[gap,26.5],[gap,r],[r,r],
        [15,15],[10.5,18],[-10.5,18],[-15,15]].map(([x,z])=>across(n,x,z));
      g.slab(corner,y,.42,stone);
      const opening=[[-15,15],[-10.5,18],[10.5,18],[15,15]];
      for(let k=1;k<opening.length;k++){
        const [a,b]=opening.slice(k-1,k+1);
        const low=([u,v])=>point(n,u,y,v),high=([u,v])=>point(n,u,y+1.22,v);
        g.quad(low(a),low(b),high(b),high(a),ivory);
        g.beam(high(a),high(b),.09,oak);
      }
    }
  }
  // Lift and stair towers sit over the four braced piers.
  for(const sx of signs)for(const sz of signs){
    const x=sx*axis,z=sz*axis;
    g.box(x,y+1.73,z,9,3.46,9.46,steel);
    g.box(x,y+3.51,z,9.1,.13,9.57,ivory);
    for(let j=-1;j<=1;j++){
      g.box(x+2.47*j,y+1.26,z-sz*4.81,2.06,2.5,.14,night);
      for(const s of signs)g.box(x+2.47*j+s*.43,y+1.19,z-sz*4.92,.81,2.37,.14,silver);
    }
    for(let i=0;i<10;i++)g.box(x-sx*2.15,y+3.63,z-3.56+i*.78,3.5,.05,.73,glass);
  }
}

function room(g,y,x,z,w,d,code,side=1){
  const h=3.22,c=code<200?'#c6ccc5':code<700?'#bbc9cf':'#d3c6b5';
  const face=z+side*d/2;
  g.box(x,y+.026,z,w,.05,d,c);
  g.box(x,y+h/2,z-side*d/2,w,h,.18,ivory);
  for(const s of signs){
    g.box(x+s*w/2,y+h/2,z,.18,h,d,ivory);
    g.box(x+s*(w/4+.53),y+h/2,face,w/2-1.03,h,.2,ivory);
    g.box(x+s*w/2,y+h+.05,z,.21,.1,d,steel);
  }
  g.box(x,y+2.87,face,2.1,.7,.23,night);
  g.sign(String(code),x,y+2.86,face+side*.14,1.83,.56,side===1?0:Math.PI,night);
  g.box(x,y+1.88,z-side*(d/2-.13),Math.min(w*.7,5),1.64,.12,night);
  g.box(x,y+1.88,z-side*(d/2-.24),Math.min(w*.65,4.72),1.49,.1,'#ecf6fb');
  const cols=Math.max(1,Math.floor((w-1.8)/2.15));
  const rows=Math.max(1,Math.floor((d-2.55)/1.32));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const tx=x+(i-(cols-1)/2)*2.17,tz=z+side*(j-(rows-1)/2)*1.32;
    g.box(tx,y+.72,tz,1.8,.09,.45,'#f6ecdc');
    g.box(tx,y+.37,tz,1.27,.64,.16,steel);
    for(const u of [-.6,0,.6])g.box(tx+u,y+.47,tz+.5*side,.44,.57,.48,indigo);
  }
}

function upperRooms(g){
  const y=heights[6];
  deck(g,6);
  // Rooms 605–608 form two pairs with sliding centre partitions.
  for(const [code,x,z] of [[605,-7,7],[606,7,7],[607,-7,-7],[608,7,-7]]){
    room(g,y,x,z,13.85,13.88,code,Math.sign(z));
  }
  const cols=[[-10.89,8.36],[-3.73,5.92],[2.68,6.04],[10.2,8.8]];
  for(let i=0;i<4;i++){
    const [x,w]=cols[i];room(g,y,x,22.84,w,7.05,601+i,-1);
  }
  room(g,y,-7.42,-22.48,14.64,7.82,609);
  room(g,y,7.42,-22.48,14.64,7.82,610);
  for(const s of signs)for(let j=-2;j<3;j++)g.column(19.6*s,y+1.97,j*5.5,.31,3.94,silver);
  for(let i=0;i<17;i++){
    const t=(i-8)*.07;
    g.box(23.5*Math.cos(t)-.3,y+.45,23.5*Math.sin(t),1.44,.9,1.65,indigo,-t);
  }
  deck(g,7);
  const h=heights[7];
  room(g,h,-34.25,34.04,7.8,8.7,701,-1);
  room(g,h,-25.94,34.04,7.95,8.7,702,-1);
  room(g,h,-30.21,-34.04,16.06,8.7,703);
  for(const s of signs){
    g.box(26.05*s,h+1.57,0,.55,3.14,7.7,night);
    for(let i=0;i<6;i++){
      const z=s*(13.25+i*3.04);
      g.box(34.34,h+.022,z,8.66,.04,2.9,'#bdcacc');
      g.box(34.34,h+1.48,z+1.5*s,8.68,2.96,.13,ivory);
      g.box(34.53,h+.68,z,5,.8,.64,steel);
    }
    for(let j=-1;j<=1;j++)g.box(6.62*j,h+.42,24.1*s,4.6,.84,.87,oak);
  }
}

function restaurant(g){
  deck(g,8);
  const y=heights[8];
  // The small meeting rooms on two sides span the recess at this level.
  g.box(0,y-.22,-32.95,8.7,.44,13,stone);
  g.box(32.95,y-.22,0,13,.44,8.7,stone);
  room(g,y,0,-23.38,10.82,5.85,801);
  room(g,y,0,-34.86,10.78,8.94,802);
  room(g,y,9.52,-33.15,7.66,6.04,803);
  room(g,y,34.42,3.09,8.85,5.92,804,-1);
  room(g,y,34.42,-3.09,8.85,5.92,805);
  // 8F Al Porto restaurant, centred above the forecourt.
  const fp=[[-14,24.2],[-14,30],[-5.4,39.4],[5.4,39.4],[14,30],[14,24.2]];
  // The middle bay crosses the recessed façade at the top storey.
  g.slab(fp,y+.06,.34,steel);
  for(let j=1;j<fp.length;j++){
    const [x,z]=fp[j-1],[u,v]=fp[j];
    g.quad([x,y,z],[x,y+3.12,z],[u,y+3.12,v],[u,y,v],'glass:#749aab');
    g.beam([x,y+3.15,z],[u,y+3.15,v],.19,ivory);
    const count=Math.ceil(Math.hypot(u-x,v-z)/1.65);
    for(let i=0;i<count;i++)g.box(x+(u-x)*i/count,y+1.62,z+(v-z)*i/count,.1,3.24,.1,steel);
  }
  for(let j=0;j<4;j++)for(let i=-3;i<=3;i++){
    if(j>=2&&Math.abs(i)>4-j)continue;
    const x=i*3.36,z=26.62+3.32*j;
    g.column(x,y+.79,z,.78,.09,ivory,12);g.column(x,y+.43,z,.11,.68,steel,6);
    for(const s of signs)for(const t of signs)g.box(x+s*.72,y+.48,z+t*.72,.46,.81,.52,coral);
  }
  g.sign('Al Porto',0,y+2.51,24,6.8,1.1,Math.PI,ink,'#f5d99a');
}


// Fixed auditorium seating. The 24 centre rows and the two angled side banks
// follow the arrangement in C_layout p.12, including 22 movable chairs.
function auditorium(g){
  const y=heights[7];
  const outline=[[17.4,-7],[7.2,-17.4],[-10,-17.4],[-17.45,-10],[-17.45,10],[-10,17.4],[7.2,17.4],[17.4,7]];
  g.slab(outline,y+.055,.08,'#776e72');
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[a,b]=outline[(i+1)%outline.length];
    const p=(t,h)=>[x+(a-x)*t,y+h,z+(b-z)*t];
    const door=[2,4,6].includes(i);
    for(const [u,v] of door?[[0,.31],[.63,1]]:[[0,1]]){
      g.quad(p(u,0),p(v,0),p(v,4.5),p(u,4.5),'#aa8d75');
      g.beam(p(u,4.55),p(v,4.55),.22,oak);
      g.beam(p(u,1.1),p(v,1.1),.12,gold);
    }
    for(let j=0;j<12;j++){
      const t=j/12;
      if(!door||t<.31||t>.63)g.beam(p(t,0),p(t,4.5),.085,'#cbb8a0');
    }
  }
  // The stage is 20.5 metres wide at its lip and tapers toward the back wall.
  g.slab([[11,-10.25],[16.83,-6.84],[16.83,6.84],[11,10.25]],y+.97,.93,'#e4b076');
  g.box(16.61,y+3.65,0,.24,4.36,13.7,ink);
  g.box(16.44,y+3.63,0,.12,3.96,13.05,'#dfedeb');
  g.box(11.9,y+1.5,-7.33,.71,1.12,.86,oak);
  g.box(13.34,y+1.4,0,.8,.88,10.88,oak);
  for(let i=-3;i<=3;i++)g.box(14.48,y+1.61,1.55*i,.7,1.31,.64,indigo);
  // Seats in the source drawing are measured from the centre of the room.
  function seat(u,v,rot=0,elev=0){
    const x=(465-v)*.0755,z=(u-337)*.0755,h=y+elev+.05;
    g.box(x,h+.37,z,.44,.31,.53,indigo,rot);
    g.box(x-.205*Math.cos(rot),h+.65,z+.205*Math.sin(rot),.102,.72,.53,'#334563',rot);
  }
  const counts=[4,5,6,8,10,11,11,...new Array(13).fill(11),9,7,5,3];
  for(let row=0;row<24;row++){
    const v=346+14.2*row+(row>6?12:0),elev=Math.max(0,row-4)*.124;
    const x=(465-v)*.0755;
    const zlen=7.7+counts[row]*1.4;
    g.box(x,y+.05+elev*.5,0,row===7?1.54:1.08,elev+.035,zlen,'#77808c');
    for(let j=-5;j<=5;j++)seat(337+j*8.27,v,0,elev);
    for(const s of signs)for(let j=0;j<counts[row];j++)seat(337+s*(66+j*8.32),v,0,elev);
  }
  for(const s of signs){
    for(let r=0;r<7;r++)for(let j=0;j<8;j++){
      seat(337+s*(155+r*10.6-j*5.94),306+r*10.6+j*5.94,s*Math.PI/4,.04*r);
    }
    for(let r=0;r<12;r++){
      const n=r<10?8:r===10?6:4;
      for(let j=0;j<n;j++)seat(337+s*(223-j*5.95),390+r*14.7+j*5.95,s*Math.PI/4,.13+r*.067);
    }
  }
  g.layer(8,'roof');
  for(let i=-7;i<=7;i++){
    const length=16.7-Math.max(0,Math.abs(i)*2.2-7);
    for(const s of signs)g.beam([-length,49.65,i*2.2],[length,49.65,i*2.2+s*.08],.11,gold);
  }
}

// 1F room numbers and the paired reception hall follow the floor plan.
// The classroom arrangement represents the venue's standard configuration.
function reception(g){
  g.layer(1);
  g.box(9.2,-.12,-22.11,70.8,.24,44.5,'#d4d7d6');
  g.slab([[-27,0],[27,0],[27,47],[20,47],[0,50],[-20,47],[-27,47]],0,.24,'#d9dbd4');
  for(const s of signs){
    const x=s*9.58;
    g.box(x,.025,21.34,19.04,.045,41.26,'#bbb9b1');
    g.box(s*19.26,2.8,21,.29,5.6,41.96,ivory);
    g.box(s*23.14,2.75,29.95,7.55,5.46,25.93,silver);
    g.box(s*23.15,2.2,9.35,7.55,4.36,14.84,stone);
    g.box(s*23.15,4.44,9.35,7.62,.16,14.84,steel);
    g.box(s*24.24,3.14,44.88,5.5,6.21,4.61,silver);
    g.box(x,2.74,41.99,19.1,5.48,.24,ivory);
    g.box(x,1.61,.51,11.42,3.22,.27,oak);
    g.box(x,1.63,.36,4.6,3.2,.09,glass);
    g.sign('Reception '+(s===1?'A':'B'),x,3.5,.31,6.7,.58,Math.PI,night);
    for(let j=0;j<5;j++)g.column(s*(3.55+3.58*j),2.9,45.2-j*.32,.33,5.8,silver);
    g.quad([0,0,49.5],[s*21,0,47],[s*21,6.7,47],[0,6.7,49.5],glass);
    for(let j=0;j<=12;j++)g.box(s*21*j/12,3.35,49.5-2.5*j/12,.1,6.7,.17,silver);
    g.beam([0,3.35,49.5],[s*21,3.35,47],.12,silver);
    g.beam([0,6.67,49.5],[s*21,6.67,47],.26,ivory);
    g.box(s*26.84,3.58,21.47,.31,7.16,41.8,ivory);
  }
  g.box(0,.38,38.88,27.54,.76,5.44,'#d9a267');
  for(const x of [-8.78,0,8.78])g.box(x,3.03,41.64,7.12,3.69,.16,'#afc1c5');
  for(let col=-3;col<=3;col++)for(let row=0;row<21;row++){
    const x=col*4.72,z=3.8+row*1.35+Math.floor(row/7)*1.65;
    g.box(x,.71,z,3.58,.095,.48,'#f2ebe0');
    for(const s of signs)g.box(x+s*1.48,.35,z,.15,.7,.4,steel);
    for(let j=0;j<6;j++)g.box(x+(j-2.5)*.59,.405,z-.54,.46,.69,.46,'#536c81');
  }
  room(g,0,-9.3,-34,17.78,10.3,101);
  room(g,0,9.3,-34,17.78,10.3,102);
  room(g,0,30.96,-34.65,8.91,4.18,103);
  room(g,0,30.96,-39.33,8.91,4.17,104);
  for(const s of signs){
    g.box(s*10.41,1.44,-3.48,11.3,2.88,5.63,stone);
    g.box(s*10.41,2.94,-3.49,11.4,.16,5.71,silver);
  }
  g.box(28.78,.62,-29.78,18.2,1.25,2.1,oak);
  for(const x of [-25,25]){
    g.box(x,2.74,-3.62,7.14,5.48,6.13,steel);
    for(let i=-1;i<=1;i++)g.box(x+i*1.95,1.38,-6.74,1.64,2.74,.22,glass);
  }
  for(const x of [-9.54,0,9.54])for(const z of [-15.12,-8.82])g.box(x,3.4,z,.85,6.8,.85,steel);
  g.box(-22.02,1.97,-18.69,7.85,3.94,16.74,silver);
  for(const s of signs)g.box(s===1?44.23:-26.18,2.55,-34,.5,5.03,20.68,ivory);
  g.box(9.22,2.58,-44.18,70.8,5.16,.31,ivory);
  g.layer(2);
  // Roof with repeated shallow ridges and a central expansion strip.
  g.box(0,7.2,23.87,53.39,.67,47.74,stone);
  for(const s of signs){
    g.box(25.05*s,7.82,23.6,3.23,.76,46.67,silver);
    for(let j=0;j<11;j++){
      const z=.2+j*4.18,x=23.22*s;
      g.quad([0,7.61,z],[x,7.61,z],[x,8.5,z+2.09],[0,8.5,z+2.09],ivory);
      g.quad([0,8.5,z+2.09],[x,8.5,z+2.09],[x,7.61,z+4.18],[0,7.61,z+4.18],silver);
    }
  }
  g.box(0,8.25,23.76,.56,.97,46.4,steel);
}
