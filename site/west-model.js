// West and South exhibition buildings. Ground plans registered against the
// overall plan in TBS Facility_all_page.pdf, pp. 1–2, 23–36 and 37–46.
// Heights above 1F in metres. The roof profiles, bays and finishes are
// reconstructed from plan outlines, the public panoramas and GSI aerial views.
const plaster='#eeeae0', concrete='#cfceca', limestone='#dedcd6', steel='#98a7b2',
  white='#fafaf4', ink='#354653', glass='#6b95a8', window='#487080', warm='#f6efdb',
  iron='#566775', titanium='#bcc9d0', blue='#244879', green='#007969', wood='#af7844',
  porcelain='#ebe7dd', sun='#fffce0', slate='#49616a', pale='#d6e0df', grille='#788995';
const k=.95, pi=Math.PI, right=pi/2;
const line=(n,f)=>{for(let i=0;i<n;i++)f(i)};
const pt=([x,y,z])=>[k*x,y,k*z];

function tools(g) {
  const box=(x,y,z,w,h,d,color,yaw=0)=>g.box(x*k,y,z*k,w*k,h,d*k,color,yaw);
  const post=(x,y,z,r,h,c)=>g.column(x*k,y,z*k,r,h,c,10);
  const beam=(a,b,w,c,d=w)=>g.beam(pt(a),pt(b),w,c,d);
  const slab=(coords,y,h,c)=>g.slab(coords.map(([x,z])=>[x*k,z*k]),y,h,c);
  const deck=(x0,z0,x1,z1,y,h,c)=>box((x0+x1)/2,y-h/2,(z0+z1)/2,x1-x0,h,z1-z0,c);
  const sign=(str,x,y,z,w,h,r,c,fg=white)=>g.sign(str,x*k,y,z*k,w,h,r,c,fg);
  const panel=(a,b,c,d,color)=>g.quad(pt(a),pt(b),pt(c),pt(d),color);
  const tri=(a,b,c,color)=>g.tri(pt(a),pt(b),pt(c),color);
  const anchor=(id,x,y,z)=>g.anchor(id,x*k,y+1.6,z*k);
  // Horizontal face local coordinates. Positive offset projects out of the wall.
  function facade(x,z,yaw){
    const dx=Math.cos(yaw),dz=-Math.sin(yaw);
    const point=(s,u=0)=>[x+s*dx-u*dz,z+s*dz+u*dx];
    function part(s,y,offset,w,h,d,c){
      const [a,b]=point(s,offset);
      box(a,y,b,w,h,d,c,yaw);
    }
    function glazing(s,y,len,h,count,tint=glass){
      part(s,y+h/2,0,len,h,.23,tint);
      for(let i=0;i<=count;i++)part(s-len*.5+i*len/count,y+h/2,0,.14,h,.48,white);
      for(const j of [0,.58,1])part(s,y+j*h,0,len,.16,.44,pale);
      part(s,y-.11,0,len,.25,.72,titanium);
    }
    function balustrade(s,y,len){
      part(s,y+.56,0,len,.89,.11,'glass:#739da6');
      part(s,y+1.1,0,len,.11,.16,iron);
      part(s,y+.13,0,len,.13,.16,titanium);
      const n=Math.ceil(len/3);
      for(let i=0;i<=n;i++)part(s-len/2+len*i/n,y+.56,0,.07,1.1,.12,steel);
    }
    // Keep access openings physically clear. Shutters are inset in service bays.
    function bays(s,t,y,h,doors,w,hh,trim,shutter=false){
      let start=s;
      for(const m of [...doors,t+w/2]){
        const end=m-w/2;
        if(end-start>.05)part((start+end)/2,y+h/2,0,end-start,h,.62,limestone);
        if(m>=t)break;
        if(h>hh)part(m,y+(h+hh)/2,0,w,h-hh,.62,plaster);
        for(const side of [-1,1])part(m+side*(w/2+.07),y+hh/2,0,.25,hh,.89,iron);
        part(m,y+hh+.28,0,w+.65,.62,.95,trim);
        if(shutter){
          part(m,y+hh/2,-.28,w,hh,.18,steel);
          line(8,j=>part(m,y+hh*(j+.5)/8,-.15,w,.05,.1,titanium));
        }else{
          part(m,y+hh-.2,.58,w+.5,.24,1.4,white);
          part(m,y+hh-.35,.71,1,.29,.12,'#189a78');
          for(const edge of [-1,1])part(m+edge*w*.39,y+hh*.43,0,w*.18,hh*.86,.15,glass);
        }
        start=m+w/2;
      }
    }
    return {part,glazing,balustrade,bays};
  }

  // Parallel moving stairs, with separate landings, stringers and paired handrails.
  function escalator(x0,z0,x1,z1,y0,y1,w,count=2){
    const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),vx=dz/len,vz=-dx/len;
    const at=(t,v,dy)=>[x0+t*dx+v*vx,y0+(y1-y0)*t+dy,z0+t*dz+v*vz];
    g.ramp(pt([x0,y0,z0]),pt([x1,y1,z1]),k*w*count);
    const stepCount=Math.ceil((y1-y0)/.18);
    const yaw=Math.atan2(dx,dz);
    line(count,j=>{
      const off=(j-(count-1)*.5)*w;
      const edge=(a,b,c)=>at(a,off+b,c);
      // Individual treads remain legible in an eye-level view.
      line(stepCount,i=>{
        const [x,y,z]=edge((i+.5)/stepCount,0,-.09);
        box(x,y,z,w-.24,.21,len/stepCount+.02,i%2?'#6d7a83':'#88969c',yaw);
      });
      for(const end of [0,1]){
        // Project the flat landing past the last step at the exact deck height.
        const [x,,z]=edge(end?1+1/len:-1/len,0,0);
        const y=(end?y1:y0)-.12;
        box(x,y,z,w+.15,.24,2.1,titanium,yaw);
      }
      for(const sign of [-1,1]){
        const d=sign*(w/2-.06);
        beam(edge(0,d,-.47),edge(1,d,-.47),.4,titanium,.49);
        panel(edge(0,d,-.12),edge(1,d,-.12),edge(1,d,.88),edge(0,d,.88),'glass:#80acb8');
        beam(edge(0,d,.91),edge(1,d,.91),.13,ink);
        for(let t=0;t<=1;t+=.125)beam(edge(t,d,.02),edge(t,d,.91),.055,white);
      }
      panel(edge(0,-w/2,-.65),edge(1,-w/2,-.65),edge(1,w/2,-.65),edge(0,w/2,-.65),pale);
    });
  }

  function lift(x,z,y,h,yaw=0){
    box(x,y+h/2,z,5,h,4.4,limestone,yaw);
    const a=facade(x,z,yaw);
    for(const i of [-1,1])a.part(.57*i,y+1.25,2.24,1.1,2.5,.19,steel);
    a.part(0,y+2.7,2.33,2.4,.26,.14,ink);
    a.part(1.57,y+1.22,2.28,.3,.48,.18,grille);
    a.part(0,y+h-.13,0,5.3,.34,4.7,white);
  }
  return {box,post,beam,slab,deck,sign,panel,tri,anchor,facade,escalator,lift,layer:(...args)=>g.layer(...args)};
}

// 1F and 4F span the atrium at different widths. The gallery slabs are
// separate strips, so the skylight is visible all the way down to the tiles.
function westAtrium(a){
  const {layer,box,post,beam,deck,sign,panel,anchor,facade,escalator,lift}=a;
  layer(1);
  anchor('atrium',0,0,94);
  deck(-46,51,46,151,.014,.04,porcelain);
  // Dark and green terrazzo inlays. The central diamond grid is rotated 45°.
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const x=i*10.6,z=94+j*10.6;
    if((i+j)%2===0){
      box(x,.032,z,13,.028,13,slate,pi/4);
      box(x,.052,z,11.4,.022,11.4,porcelain,pi/4);
      box(x,.069,z,7.9,.018,7.9,i*j===0?'#74897e':'#91a197',pi/4);
      box(x,.084,z,4.9,.018,4.9,porcelain,pi/4);
    }else box(x,.044,z,3.9,.03,3.9,steel,pi/4);
  }
  for(const [x,z] of [[-23,70],[23,70],[-23,118],[23,118],[-23,94],[23,94],[0,70]]){
    post(x,8.48,z,.74,16.96,plaster);
    post(x,.53,z,.84,1.05,iron);
    post(x,15.7,z,.9,.9,titanium);
    for(const h of [5.5,14.5])post(x,h,z,.8,.24,steel);
    for(const dir of [-1,1]){
      box(x+dir*.72,15.27,z,.26,1.55,.36,'#cead7e');
      box(x+dir*.79,15.38,z,.24,1.37,.33,sun);
    }
  }
  lift(-9,139,0,7,pi);
  lift(-3,139,0,7,pi);
  for(const s of [-1,1]){
    box(s*12,2.65,54.7,13,5.3,5.9,limestone);
    facade(s*12,57.8,0).glazing(0,.7,11,2.4,5);
    box(s*42.6,2.65,87.5,5,5.3,13,plaster);
    facade(s*40,87.5,-s*right).glazing(0,.7,12,2.6,5);
    // Dark wayfinding banners on the two media pillars face the atrium.
    const f=facade(s*23,94,-s*right);
    f.part(0,10.45,0,4.6,7.8,1.7,ink);
    sign(s<0?'西 1':'西 2',s*22.08,11.85,94,4.25,2.6,-s*right,ink);
    f.part(0,9.8,.9,3.55,.18,.2,blue);
    f.part(0,9.15,.9,2.1,.09,.15,white);
  }
  box(0,10.48,70,7,4.7,2,limestone);
  sign('Tokyo Big Sight',0,10.45,71.12,6.8,1.92,0,ink);
  for(const s of [-1,1]){
    escalator(s*7,74,s*19,62,0,7,1.85,1);
    const foot=[s*6.26,.04,73.26],base=[s*18.26,.04,61.26],top=[s*18.26,6.98,61.26];
    a.tri(foot,base,top,limestone);
    beam(foot,top,.25,white);
    box(s*2.67,4.4,70,.51,8.8,1.6,plaster);
    box(s*.78,1.65,71.07,1.54,3.3,.21,steel);
  }
  box(0,4,70,4.8,8,1.68,window);
  box(0,3.51,71,4.7,.39,.3,white);
  escalator(-17,111,-31,125,0,7,1.95,2);

  layer(2);
  for(const s of [-1,1]){
    const x=39.8*s;
    deck(x-6.7,50,x+6.7,150,7,.62,limestone);
    facade(33*s,92,-s*right).balustrade(0,7,s===-1?60:66);
    deck(x-6.7,120,x+6.7,144,7.02,.22,porcelain);
  }
  deck(-33.1,50,33.1,62,7,.62,limestone);
  deck(-33.1,125,33.1,145,7,.62,limestone);
  facade(0,125,pi).balustrade(-7,7,51);
  facade(0,62,0).balustrade(0,7,16);
  facade(0,62,0).balustrade(-28,7,10);
  facade(0,62,0).balustrade(28,7,10);
  deck(-48,145,-30,154,7.01,.68,limestone);
  // 1F → 4F escalators to one side of the central opening.
  escalator(19,110,19,69,0,17,1.9,2);
  escalator(-43,147,-24,128,7,17,1.95,2);

  layer(4);
  deck(-45,54,61,69,17,.83,plaster);
  deck(-45,69,-24,119,17,.83,plaster);
  deck(24,69,61,119,17,.83,plaster);
  // Cut the diagonal stairwell out of the gallery, including its approach.
  a.slab([[-45,143],[-45,119],[61,119],[61,143],[-35,143],[-22,130],[-26,126],[-43,143]],17,.83,plaster);
  for(const t of [-2,2])facade(-30.5+t,134.5+t,pi/4).balustrade(0,17,18.4);
  for(const s of [-1,1]){
    facade(s*24,94,0).part(0,16.2,0,.62,1.4,51,white);
    facade(s*24,94,-s*right).balustrade(0,17,50);
    facade(0,94+s*25,s>0?pi:0).balustrade(0,17,s<0?31:48);
    box(0,16.15,94+s*25,48,.95,.62,white);
    const side=facade(s*24,94,-s*right),end=facade(0,94+s*25,s>0?pi:0);
    for(const f of [side,end]){
      f.part(0,15.55,.35,48,.19,.24,ink);
      f.part(0,15.36,.37,48,.13,.22,sun);
      line(10,i=>f.part(-21.6+i*4.8,16.41,.39,.55,.27,.21,iron));
    }
  }
  // 4F clerestory walls and diagonally screened skylight.
  layer(4,'shell');
  for(const s of [-1,1]){
    // The clerestory faces span the public 4F landing. Keep the upper
    // glass and mullion grid clear of the walking surface below.
    facade(s*28,94,right).glazing(0,20,58,4,16,'glass:#87aeb9');
    facade(0,94+s*29,0).glazing(0,20,56,4,16,'glass:#87aeb9');
    for(let j=-1;j<=1;j++){
      const p=[s*27.6,17,94+j*15];
      for(const dz of [-6,6])beam(p,[s*27.6,24,94+j*15+dz],.36,white);
    }
  }
  layer(4,'roof');
  for(let i=-1;i<=1;i+=2){
    panel([-29,24.1,94+30*i],[29,24.1,94+30*i],[29,26.6,94],[-29,26.6,94],'glass:#b3d9dd');
    beam([-29,24.12,94+30*i],[29,24.12,94+30*i],.67,white);
    line(14,j=>{
      const x=-29+j*58/13;
      beam([x,24.2,94+30*i],[x,26.7,94],.25,white);
      beam([x,22.9,94+30*i],[x,25.2,94],.14,steel);
      line(6,n=>beam([x,22.9+n*.38,94+i*(30-n*5)],[x,24.7+n*.42,94+i*(25-n*5)],.1,pale));
    });
    line(7,j=>beam([-29,26.68-j*.405,94+5*j*i],[29,26.68-j*.405,94+5*j*i],.15,plaster));
    for(let j=-20;j<=20;j++){
      const v=j*2.9, x0=Math.max(-29,-v-29),x1=Math.min(29,29-v);
      if(x1<=x0)continue;
      // Two diagonal families, each split at the ridge.
      const p=x=>[x,26.34-Math.abs(x+v)*.084,94+i*(x+v)];
      const m=Math.max(x0,Math.min(x1,-v));
      if(m>x0)beam(p(x0),p(m),.28,white);
      if(x1>m)beam(p(m),p(x1),.28,white);
    }
    line(21,j=>beam([-29,26.51-j*.121,94+i*j*1.44],[29,26.51-j*.121,94+i*j*1.44],.105,warm));
  }
}

// Rhomboidal standing-seam bays over the Western L. The soffit is
// carried on curved open-web ribs rather than flat underside panels.
function foldedRoof(a,alongX,x,z,length,width,n){
  const {layer,beam,tri,panel}=a;
  const p=(u,v,h)=>alongX?[x+u,h,z+v]:[x+v,h,z+u];
  const peak=36.7, edge=31.4, W=width/2, span=length/n;
  layer(4,'roof');
  for(let i=0;i<n;i++){
    const b=i*span,mid=b+span/2,end=b+span;
    const apex=p(mid,0,peak);
    const V=[p(b,-W,edge),p(b,0,peak-.6),p(b,W,edge),p(end,W,edge),p(end,0,peak-.6),p(end,-W,edge)];
    const colors=['#ccd4da','#bac7d0','#e9edf0','#d5dfe4','#cfd6db','#ecf0f0'];
    for(let j=0;j<6;j++){
      const q=V[j],r=V[(j+1)%6];
      tri(q,r,apex,colors[j]);
      beam(q,apex,j%3===1?.24:.46,j%3===1?titanium:white);
      beam(q,r,.24,white);
    }
    for(let j=0;j<4;j++){
      const u=b+j*span/4;
      const rib=(t,dy)=>p(u,t*W,edge+4.65*(1-t*t)+dy);
      line(10,k=>{
        const t=k/5-1;
        beam(rib(t,-2.3),rib(t+.2,-2.3),.23,steel);
        beam(rib(t,-.61),rib(t+.2,-.61),.19,white);
        beam(rib(t,k%2?-2.3:-.61),rib(t+.2,k%2?-.61:-2.3),.14,pale);
      });
      for(const d of [-.55,0,.55])beam(rib(d,-2.49),p(u+2.1,d*W,edge+4.65*(1-d*d)-2.49),.29,sun);
    }
  }
  for(const end of [0,length]){
    tri(p(end,-W,edge),p(end,W,edge),p(end,0,peak-.6),glass);
    for(let v=-W;v<W;v+=3)beam(p(end,v,edge-.4),p(end,v,edge+.22+(peak-edge-.85)*(1-Math.abs(v)/W)),.17,white);
    for(const d of [-W,W])beam(p(end,d,edge),p(end,0,peak-.6),.6,white);
  }
  for(const d of [-W,W]){
    beam(p(0,d,edge),p(length,d,edge),.69,white);
    panel(p(0,d,edge-.84),p(0,d,edge),p(length,d,edge),p(length,d,edge-.84),steel);
  }
}

function westHalls(a){
  const {layer,box,post,beam,deck,facade,sign,anchor}=a;
  layer(1);
  deck(-103,-7,103,153,0,.34,'#d6d2c7');
  for(const s of [-1,1]){
    const n=s<0?1:2;
    anchor('w'+n,72*s,0,78);
    const long=facade(98*s,75,s*right);
    const short=facade(50*s,0,pi);
    const atrium=facade(46*s,100,-s*right);
    const back=facade(24*s,52,0);
    const end=facade(72*s,152,0);
    long.bays(-75,77,0,6.8,[-48,0,48],7.8,6,steel,true);
    short.bays(-48,48,0,6.8,[-20,20],7.8,6,steel,s<0);
    atrium.bays(-48,52,0,6.4,[-27,23],11.6,4.25,blue);
    back.bays(-22,22,0,6.4,[0],10.5,4.25,blue);
    end.bays(-26,26,0,6.8,[-13,13],6.3,4.9,steel,true);
    for(const d of [-27,23]){
      const [x,z]=[44.95*s,100+s*d];
      sign('西 '+n,x,5.14,z,5.7,1.4,-s*right,blue);
    }
    sign('西 '+n,24*s,5.12,53.04,5.7,1.4,0,blue);
    for(const z of [11,44,107,142]){
      box(101*s,3.36,z,5.6,6.7,13,concrete);
      long.part(s*(75-z),3.3,6,9,3,.22,grille);
      line(5,t=>long.part(s*(75-z),2.2+.56*t,6.15,9,.12,.24,white));
    }
    for(const z of [97,141])box(42*s,2.93,z,7.7,5.87,10,limestone);
    layer(1,'shell');
    for(const [f,width] of [[long,152],[short,98],[end,52]]){
      f.part(0,11.55,0,width,9.6,.72,plaster);
      f.part(0,9.15,0,width,2.38,.87,glass);
      f.part(0,7.78,0,width,.36,1,steel);
      for(let t=-width/2;t<=width/2;t+=4)f.part(t,9.15,0,.17,2.5,1.04,white);
      f.part(0,12.7,0,width,.66,1.7,titanium);
      f.part(0,15.35,0,width,1.8,1.4,steel);
    }
    atrium.part(0,11.56,0,100,10.3,.63,limestone);
    back.part(0,11.56,0,44,10.3,.63,limestone);
    layer(2);
    for(const [f,len,count] of [[atrium,92,6],[back,40,3]]){
      f.part(0,8.95,2.4,len,3.95,5,limestone);
      for(let j=0;j<count;j++){
        const t=len*((j+.5)/count-.5);
        f.part(t,8.97,5.05,len/count-1.1,2.6,.29,glass);
        f.part(t,8.95,5.24,.13,2.6,.15,plaster);
      }
      f.part(0,10.95,2.8,len,.45,5.7,white);
    }
    layer(1);
    // Interior piers line up on a 24 m bay. The heavy roof web lives on
    // the roof layer so selecting a floor leaves a clear view of the aisles.
    for(const x of [7,20,33,46,59,72,85,96])for(const z of [4,46.3]){
      if(x===46&&z>40)continue;
      box(x*s,6,z,1,12,1,titanium);
    }
    for(const z of [12,30,58,87,112,132,146])for(const x of [50,94])box(x*s,6,z,1.15,12,1.15,titanium);
    for(const z of [26,76,126])post(72*s,6,z,.59,12,plaster);
    for(const x of [24,50.5])post(x*s,6,26,.59,12,plaster);
    layer(1,'roof');
    for(let z=0;z<=150;z+=6){
      const length=z<52?97:52;
      box(s*(98-length/2),12.42,z,length,.82,.5,steel);
      if(z%12===0)for(const x of [60,84])box(s*x,11.93,z,3,.18,.46,sun);
    }
    for(let x=2;x<98;x+=6){
      const length=x<46?52:152;
      box(x*s,12.74,length/2,.48,1.12,length,steel);
    }
    layer(1);
  }
  for(const x of [-2,2]){
    for(const z of [4,47])box(x,6,z,1.24,12,1.24,steel);
    box(x,11.36,26,1.32,1.32,52,concrete);
  }
  layer(4);
  anchor('w3',-73,17,95);
  anchor('w4',1,17,26);
  anchor('rooftop',82,17,100);
  deck(-122,-28,61,54,17,1.5,porcelain);
  deck(-122,54,-45,152,17,1.5,porcelain);
  deck(61,-12,106,149,17.005,1.52,'#e7e6e2');
  a.slab([[-35,143],[-26,143],[-35,152],[-44,152]],17,1.5,limestone);
  a.slab([[-45,143],[-43,143],[-45,145]],17,1.5,limestone);
  // Truck aprons and the rooftop terrace have different parapets.
  for(const z of [-28,152]){
    const len=z<0?183:74;
    facade(-122+len/2,z,0).balustrade(0,17,len);
  }
  facade(-122,62,right).balustrade(0,17,180);
  facade(106,68,right).balustrade(0,17,161);
  facade(84,149,0).balustrade(-13,17,9);
  facade(84,149,0).balustrade(14,17,13);
  a.slab([[72,149],[90,149],[81,158]],17,1.25,limestone);
  for(let z=2;z<150;z+=14){
    post(103,19.33,z,.18,4.66,steel);
    post(103,21.83,z,1.58,.21,white);
    for(const dir of [-1,1])beam([103,20.7,z],[103,21.75,z+1.44*dir],.12,iron);
    box(101,17.38,z,1.95,.76,3.5,concrete);
    box(101,17.87,z,1.73,.51,3.13,'#85a597');
    for(let x=68;x<=96;x+=7)box(x,17.04,z,.91,.035,.91,titanium);
  }
  const w3=facade(-45,101,right), w4=facade(9,54,0);
  w3.bays(-49,47,17,6.3,[-24,25],11,4.27,blue);
  w4.bays(-54,52,17,6.3,[-17,32],11,4.27,blue);
  for(const t of [-24,25])sign('西 3',-44,22.1,101-t,5.2,1.39,right,blue);
  for(const t of [-17,32])sign('西 4',9+t,22.1,55,5.2,1.39,0,blue);
  const f1=facade(-101,73,-right),f2=facade(-20,-3,pi);
  f1.bays(-76,79,17,6.3,[-50,-2,48],7.8,4.7,steel,true);
  f2.bays(-81,81,17,6.3,[-48,0,48],7.8,4.7,steel,true);
  const f3=facade(-73,152,0),f4=facade(61,25,right);
  f3.glazing(0,17,56,6.3,12);
  f4.glazing(0,17,57,6.3,12);
  layer(4,'shell');
  for(const [f,len] of [[f1,155],[f2,162],[w3,96],[w4,106],[f3,56],[f4,57]]){
    f.part(0,25.9,0,len,5.22,.77,plaster);
    f.glazing(0,28.48,len,2.96,Math.round(len/3.5),window);
    f.part(0,23.25,0,len,.58,1.24,steel);
    f.part(0,26.98,0,len,.28,1.08,titanium);
  }
  layer(4);
  for(const z of [0,51])for(let x=-96;x<61;x+=12)box(x,23.5,z,1.1,13,1.1,titanium);
  for(const x of [-96,-49])for(let z=62;z<=148;z+=12)box(x,23.5,z,1.1,13,1.1,titanium);
  foldedRoof(a,true,-104,25,169,60,3);
  foldedRoof(a,false,-73,55,100,60,2);
}


// Shared podium and transfer between West 2 and the South entrance lobby.
// The approach from the main complex to the 2F Concourse is a separate model.
function westTransfer(a){
  const {deck,layer,facade,beam,box,post,sign}=a;
  layer(1);
  deck(58,-36,74,-.3,.02,.36,limestone);
  for(const x of [58,74]){
    const f=facade(x,-18,right);
    f.glazing(0,0,36,4.5,10,'glass:#80a7b6');
    f.part(0,5.32,0,36,1.6,.64,white);
    for(let z=-35;z<=-1;z+=8)box(x,3.4,z,.53,6.8,.62,steel);
  }
  sign('南展示棟　↑',64,3.86,-3,7.2,1.2,0,green);
  layer(1,'roof');
  deck(56.9,-37,75.1,0,6.64,.75,plaster);
  line(6,i=>beam([58,5.76,-32+6*i],[74,5.76,-32+6*i],.21,steel));

  // Truck deck extends round three sides of the southern wing.
  layer(4);
  deck(61,-58,100,-12,17,.96,concrete);
  deck(14,-58,61,-28,17,.96,concrete);
  deck(14,-68.9,23,-58,17,.96,concrete);
  deck(23,-68.9,87,-57.99,17.01,.96,concrete);
  for(const x of [16,97]){
    for(let z=-54;z<=-13;z+=18)post(x,8.07,z,.74,16.1,titanium);
    facade(x,-37,right).balustrade(0,17,39);
  }
  for(const x of [81,93])box(x,17.1,-28,.12,.22,30,white);
  for(const x of [81,93]){
    for(let z=-39;z<-16;z+=6)post(x,19.12,z,.19,4.24,steel);
    beam([x,21.2,-42],[x,21.2,-11],.38,steel);
  }
  layer(4,'roof');
  deck(80,-42,94,-11,21.55,.31,'glass:#acc7d1');
  for(let z=-41;z<-10;z+=3)beam([80,21.62,z],[94,21.62,z],.17,white);
}

function southRoof(a){
  const {beam,box,deck,tri,panel,layer}=a;
  layer(4,'roof');
  // Densely spaced solar-panel fields framed by diagonal white maintenance ribs.
  for(const center of [-39,39]){
    const p=(x,z,dy=0)=>[x,36.85+dy-.053*Math.abs(x),center+z];
    for(const s of [-1,1]){
      panel(p(0,-39),p(s*44,-39),p(s*44,39),p(0,39),'#8398a4');
      for(let i=0;i<11;i++){
        const x=s*(i*3.5+.72),u=x+s*3.19;
        for(let j=0;j<15;j++){
          const z=-37.2+j*4.95;
          panel(p(x,z,.08),p(u,z,.08),p(u,z+4.71,.08),p(x,z+4.71,.08),((i+j)%3)?'#526e83':'#607c90');
        }
      }
      line(6,i=>beam(p(s*7*i,-38.1,.17),p(s*7*i,38.1,.17),.16,titanium));
      beam(p(41*s,-39,.12),p(41*s,39,.12),1.05,pale);
      for(const d of [-1,1]){
        for(const [[x,z],[u,v]] of [[[0,0],[40,38]],[[0,38],[40,0]],[[0,0],[0,38]],[[0,38],[40,38]]]){
          beam(p(s*x,d*z,.48),p(s*u,d*v,.48),1.13,white,.86);
        }
      }
      for(let i=0;i<8;i++){
        const z=-34.1+9.8*i;
        beam(p(0,z,-.91),p(41*s,z,-.9),.42,plaster);
        beam(p(0,z,-4.18),p(41*s,z,-4.17),.32,titanium);
        for(let j=0;j<10;j++){
          const x=j*4.1;
          beam(p(s*x,z,j%2?-.91:-4.18),p(s*(x+4.1),z,j%2?-4.18:-.91),.2,steel);
        }
        for(const t of [7,21,35])box(s*t,32.31-.053*t,center+z,1.5,.14,.73,sun);
      }
      for(const z of [-39,39]){
        tri(p(0,z),p(44*s,z),p(0,z,-2.33),limestone);
        beam(p(0,z),p(44*s,z),.54,white);
      }
    }
  }
  for(const s of [-1,1])deck(s===-1?-48:39,-81,s===-1?-39:48,81,34.95,.72,white);
  // The small diamond lantern covers the diagonal lift lobby.
  const top=[36,33.7,105],outer=[[16,31.75,105],[36,31.75,85],[56,31.75,105],[36,31.75,125]];
  line(4,i=>{
    const A=outer[i],B=outer[(i+1)%4];
    tri(A,B,top,[titanium,limestone,'#dce6ed',white][i]);
    beam(A,B,.72,white);
  });
  box(36,34.15,105,9.8,1.2,9.8,glass,pi/4);
  box(36,34.8,105,10.1,.18,10.1,white,pi/4);
}

function southHalls(a){
  const {layer,box,beam,deck,post,anchor,sign,facade,escalator,lift}=a;
  // The partition between the two halls is retracted for C109.
  for(const floor of [1,4]){
    const high=floor===4,y=high?17:0,h=high?13:12;
    layer(floor);
    deck(-47,-80,47,79,y,high?1.5:.34,high?'#e2dfd5':'#d1cfca');
    for(const side of [-1,1]){
      const id=(high?3:1)+(side===1?0:1);
      anchor('s'+id,0,y,side*39);
      const z=side*38.5;
      for(const s of [-1,1]){
        const f=facade(s*36.5,z,s*right);
        const out=facade(s*46,z,s*right);
        const opening=high?[-10,10]:[0],w=high?7.7:10.9;
        // Service wings frame the end walls and public hall entrances.
        f.bays(-38.5,38.5,y,5.18,opening,w,high?4.55:4.12,steel,s<0);
        out.bays(-38.5,38.5,y,5.18,opening,w,high?4.55:4.12,steel,s<0);
        for(const t of [-30,26]){
          f.part(t,y+2.16,4.6,13,4.32,8.1,plaster);
          f.part(t,y+2.5,-.39,10,1.77,.16,window);
          f.part(t,y+.24,-.49,12,.45,.2,concrete);
          f.part(t,y+4.29,-.43,12,.44,.26,titanium);
        }
        for(const t of [-23,-17,17,23])box(33*s,y+h/2,z+t,1.2,h,1.2,'#c1c7cc');
        f.part(0,y+5.4,-.38,77,.42,2.9,white);
        f.part(0,y+5.75,-.14,77,.28,2.9,iron);
        layer(floor,'shell');
        f.part(0,y+8.8,0,77,6.1,.64,plaster);
        out.part(0,y+(high?11.7:11),0,77,high?13.1:11.74,.96,plaster);
        for(const level of [6.2,9.54,11.28]){
          f.part(0,y+level,-.31,77,.38,.51,grille);
          out.part(0,y+level,.46,77,.54,.57,steel);
        }
        out.part(0,y+(high?15.2:13.8),.42,77,2.22,.57,window);
        if(high)f.part(0,y+12.51,0,77,1.36,.85,white);
        for(let j=0;j<18;j++)f.part(j*4.15-35,y+10.28,-.31,.57,.29,.18,iron);
        layer(floor);
      }
      // West side of the hall opens onto the public concourse.
      sign('南 '+id,35.9,y+4.2,z+20,4.55,2.6,-right,white,green);
      sign('南 '+id,46.78,y+4.37,z+20,4.2,2.76,right,green);
      if(!high){
        escalator(39.5,z-3,39.5,z-19,0,7,1.9);
      }
      if(!high)post(0,6,z+.7,.69,12,'#b8c0c4');
      post(0,y+h/2,side*3.35,.68,h,concrete);
      for(const x of [-21,-15,15,21])box(x,y+h/2,side*74.1,1.1,h,1.1,titanium);
      const face=facade(0,side*77,side===1?0:pi);
      face.bays(-46,46,y,5.9,side===1?[-19,10]:[-19,19],7.8,4.14,steel,side===-1);
      layer(floor,'shell');
      face.part(0,y+(high?11.83:11.4),0,92,high?11.94:11.12,.78,plaster);
      face.glazing(0,y+7,92,2.8,18,window);
      face.part(0,y+11,0,92,.45,1.1,steel);
      layer(floor);
    }
    box(0,y+11.42,0,74,1.15,1.56,titanium);
    box(0,y+10.76,0,74,.21,1.02,steel);
    if(!high){
      // Warm suspended timber grid over the 1F multipurpose hall.
      layer(1,'roof');
      for(let i=-6;i<=6;i++)box(i*6,12.24,0,.39,.48,154,wood);
      for(let z=-77;z<=77;z+=6){
        box(0,12.24,z,73,.49,.42,wood);
        box(0,13.32,z,73,1.13,.52,iron);
        for(let x=-30;x<=30;x+=12)box(x+1.5,11.94,z,.9,.18,.52,sun);
      }
    }
  }
}

function southConcourse(a){
  const {layer,box,post,beam,deck,slab,facade,sign,lift,escalator}=a;
  layer(1);
  deck(-47,79,47,112,0,.33,limestone);
  deck(47,-85,61,120,0,.35,concrete);
  for(const x of [-44,-23,1,21]){
    // The end wall stops short of the diagonal escalator's lower approach.
    const end=x===21?101:111;
    box(x,3.2,(end+81)/2,2.3,6.4,end-80,concrete);
    box(x,2.36,end,2.57,4.7,2.2,steel);
  }
  for(const z of [-73,-42,-11,20,51,82,112]){
    post(58,3.32,z,.53,6.65,plaster);
    box(51,3.32,z,.76,6.65,.76,concrete);
  }
  // Lobby and access to the raised public promenade.
  const corner=[[20,105],[36,87],[54,105],[36,122]];
  for(const [floor,y,h] of [[1,0,7],[2,7,10],[4,17,14.5]]){
    layer(floor);
    if(floor!==2)slab(corner,y+.023,.51,porcelain);
    lift(40,109,y,h,-pi*.75);
    lift(35.8,113.2,y,h,-pi*.75);
    for(const [x,z] of [[25,103],[36,91],[51,106],[36,120]])post(x,y+h*.5,z,.55,h,plaster);
    layer(floor,'shell');
    for(const [x,z,rot] of [[27,113,-pi*.25],[45,114,pi*.25],[46,96,pi*.75]]){
      const f=facade(x,z,rot);
      f.glazing(0,y+2.9,22,h-3,8,'glass:#80a7b9');
      f.part(0,y+h-.21,0,22,.51,.85,white);
    }
  }
  layer(2);
  // One continuous lobby floor surrounds the lifts and diagonal escalator well.
  slab([[-47,79],[59,79],[59,123],[36,123],[23,110],[28,110],[40,98],[36,94],[24,106],[-47,106]],7,.74,porcelain);
  deck(43,-85,59,79,7,.74,'#efe9de');
  for(const [u,v] of [[-85,-57.5],[-40.5,19.5],[36.5,79]])deck(36,u,43,v,7,.74,'#efe9de');
  for(const z of [-49,28]){
    for(const x of [36.5,42.5])facade(x,z,right).balustrade(0,7,17);
    facade(39.5,z+8.5,0).balustrade(0,7,6);
  }
  deck(-46,-85,36,-77,7,.72,plaster);
  // South conference rooms and partition tracks at the end of the hall.
  for(const x of [-45,-25,-6,10,22])box(x,9.72,95,.47,5.44,21.2,limestone);
  facade(-12,105,0).glazing(0,7,66,5.5,18);
  facade(-12,83,0).bays(-33,33,7,5.4,[-22,-4,17],4.85,3.42,wood);
  sign('南会議室 A・B',-20,11.5,82.45,10,1.46,pi,green);
  escalator(26,108,38,96,0,7,1.96);
  for(const t of [-2,2])facade(32+t,102+t,pi/4).balustrade(0,7,16.95);
  escalator(53,77,53,53,7,17,1.95);
  escalator(53,-2,53,-26,7,17,1.95);
  const long=facade(59,17,right);
  const inner=facade(45.6,0,right);
  for(const side of [-1,1]){
    const z=side*38.5;
    inner.bays(-z-37,-z+37,7,3.35,[-z+20],6.55,2.8,green);
    inner.part(-z,12.21,0,76.9,3.77,1.1,wood);
    line(84,i=>inner.part(-z-37.5+i*.9,12.23,.6,.22,3.65,.24,'#85572f'));
    inner.part(-z,14.32,.38,77,.14,.54,sun);
    sign('南 '+(side>0?1:2),46.55,12.18,z-20,5.35,2.32,right,green);
    for(const t of [-26,5,21]){
      box(56,7.47,z+t,1,.95,5,titanium);
      box(56,8.03,z+t,1.22,.18,5.24,warm);
    }
  }
  layer(2,'shell');
  long.glazing(0,7,204,9.73,44,'glass:#799eaf');
  long.part(0,11.25,0,204,.36,1.11,white);
  long.part(0,15.93,0,204,1.75,1.22,plaster);
  layer(3);
  deck(-44,79,22,106,12.4,.48,limestone);
  facade(-11,105,0).glazing(0,12.4,66,3.65,17,glass);
  box(7,13.71,95,11,2.62,3.7,wood);
  sign('South Bento',7,14.25,97,10.6,1.36,0,ink);
  layer(4);
  deck(-46,-86,47,-80,17,.85,plaster);
  deck(-46,79,26,94,17,.86,plaster);
  deck(26,79,47,106,17,.84,plaster);
  for(const [z1,z2] of [[-86,-26],[6,53],[85,119]])deck(47,z1,59,z2,17,.65,limestone);
  for(const z of [-10,69]){
    deck(47,z-16,49.75,z+16,17,.72,plaster);
    deck(56,z-16,59,z+16,17,.72,plaster);
    for(const x of [49.8,56])facade(x,z,right).balustrade(0,17,32);
    facade(52.9,z+16,0).balustrade(0,17,6.2);
  }
  for(const z of [-75,-41,-4,34,70,96]){
    post(58,23,z,.48,12,white);
    box(52,25.24,z,12,.34,.21,steel);
  }
  facade(-11,93,0).glazing(0,17,66,5.45,14,glass);
  for(const x of [-41,-32,-23,-14,-5,5,14,21])box(x,19.55,86,.3,5.1,13,plaster);
  sign('南展示棟',10,21.22,93.3,10,1.25,0,green);
  layer(4,'shell');
  facade(59,17,right).glazing(0,17,204,9.16,46,glass);
  facade(59,17,right).part(0,25.85,.43,204,1.1,1.23,white);
  layer(4,'roof');
  deck(46,-87,61,120,26.6,.7,limestone);
  deck(-48,78,28,96,23,.9,pale);
  for(let z=-83;z<119;z+=6)box(53,26.99,z,14,.15,.21,steel);
  // Access road and loading apron outside both levels.
  layer(4);
  deck(-62,-108,-47,88,17.04,1.14,concrete);
  deck(-47,-108,24,-86,17,1.14,concrete);
  facade(-62,-10,right).balustrade(0,17,196);
  for(let z=-98;z<80;z+=18)post(-59,8,z,.74,16,titanium);
}

export function buildWest(kit){
  const west=tools(kit.frame('west',1058,590));
  westHalls(west);
  westAtrium(west);
  westTransfer(west);
  const south=tools(kit.frame('south',1124,442));
  southHalls(south);
  southConcourse(south);
  southRoof(south);
}
