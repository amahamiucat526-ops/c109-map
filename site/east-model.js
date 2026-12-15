// Local metres, +x along the Galleria from Hall 1 toward the Link Space.
// Big Sight Facility_all_page.pdf pp. 3–6, 17–22 and E_E1/E_E7/E_E8 floor plans.
// The stepped roof folds follow the GSI aerial view. The lattice, finishes and
// lighting are a visual reconstruction, not structural or building-services data.
import {bridges,landing,spine} from './east-plan.js';
import {escalator} from './escalator.js';
const pi=Math.PI;
const concrete='#c0c8c9', plaster='#edf0ed', metal='#f4f6f1', post='#adb8bc';
const section='#637885', frame='#536671', glass='#7296a5', smoke='glass:#9ac7d3';
const red='#bf4441', graphite='#334855';
const signs=['','東 1','東 2','東 3','東 4','東 5','東 6'];
const panels=['#ddded9','#e5e5df','#ced3d2','#e9e8e1'];

export function buildEast(kit){
  const g=kit.frame('east',793,816,pi);
  // Floor plates are modelled separately from roofs so a cut exposes the real bays.
  function strip(x1,x2,z1,z2,top,h,color){
    g.box((x1+x2)/2,top-h/2,(z1+z2)/2,Math.abs(x2-x1),h,Math.abs(z2-z1),color);
  }
  function edge(a,b,y,height,depth,c){
    const dx=b[0]-a[0],dz=b[1]-a[1];
    g.box((a[0]+b[0])/2,y+height/2,(a[1]+b[1])/2,Math.hypot(dx,dz),height,depth,c,-Math.atan2(dz,dx));
  }
  function edges(poly,y,h,d,c){
    poly.forEach((p,i)=>edge(p,poly[(i+1)%poly.length],y,h,d,c));
  }
  function rail(x1,x2,z,y){
    strip(x1,x2,z-.055,z+.055,y+1,.96,smoke);
    g.box((x1+x2)/2,y+1.04,z,x2-x1,.09,.13,frame);
    for(let x=x1;x<x2;x+=3)g.box(x,y+.51,z,.075,1.02,.075,section);
  }

  // The six original halls have column-free centres. Their roofs step from a
  // square to alternating 45° diamonds and finish in a shallow pyramidal crown.
  function foldedRoof(x,z,w,d,closed){
    const top=[x,33.5,z];
    const ring=(rx,rz,y,diamond)=>Array.from({length:4},(_,i)=>{
      const a=i*pi/2+(diamond?pi:pi*1.25);
      const k=diamond?1:Math.SQRT2;
      return [x+rx*k*Math.cos(a),y,z+rz*k*Math.sin(a)];
    });
    const corners=ring(w/2,d/2,20.6,false),outer=ring(w/2,d/2,20.6,true);
    const mid=ring(w*.24,d*.24,25.7,false),inner=ring(w*.24,d*.24,25.7,true);
    const lip=ring(w*.24,d*.24,26.6,true);
    const crown=closed?'#a4afb5':'#e2e5e3';
    const face=closed?'#b6bec2':'#ecebe5';
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const a=outer[i],b=outer[j],u=mid[i],v=mid[(i+3)%4];
      g.tri(a,corners[i],b,closed?'#a9b4bb':panels[i]);
      g.tri(a,b,u,crown);
      g.tri(a,v,u,face);
      g.tri(inner[i],mid[i],inner[j],closed?'#b1b8bc':'#e8e9e4');
      g.quad(inner[i],lip[i],lip[j],inner[j],glass);
      g.tri(lip[i],lip[j],top,crown);
      for(const [start,end,r,c] of [
        [a,b,.38,post],[u,v,.31,post],[lip[i],lip[j],.27,metal],
        [lip[i],top,.2,metal],[corners[i],corners[j],.43,section]
      ])g.beam(start,end,r,c);
      // Faint standing seams on the outer hip.
      for(let n=1;n<9;n++){
        const t=n/9;
        const on=(p,q)=>p.map((k,m)=>k+(q[m]-k)*t);
        g.beam(on(corners[i],a),on(b,a),.095,closed?'#a4afb6':'#ccd3d3');
      }
    }
    if(closed)return;
    // Open-web roof structure. The bottom chords rise from 17 m at each
    // corner to 31 m at midspan, leaving the full hall free of interior posts.
    const N=12;
    function node(i,j,extra=0){
      const u=i/N-.5,v=j/N-.5;
      const h=17+14*Math.pow(Math.max(0,1-2*Math.abs(u)-2*Math.abs(v)),1.4);
      return [x+u*(w-1.5),h+extra,z+v*(d-1.5)];
    }
    for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
      const p=node(i,j);
      if(i<N)g.beam(p,node(i+1,j),.23,frame);
      if(j<N)g.beam(p,node(i,j+1),.23,frame);
      if(i===N||j===N)continue;
      const high=node(i+.5,j+.5,1.55);
      for(const [dx,dz] of [[0,0],[1,0],[1,1],[0,1]])g.beam(node(i+dx,j+dz),high,.14,section);
      if((i%2===0)&&(j%2===0)){
        g.box(p[0]+2,p[1]-.2,p[2]+2,2.3,.22,2.3,section);
        for(const dx of [1.42,2.58])for(const dz of [1.42,2.58])
          g.box(p[0]+dx,p[1]-.37,p[2]+dz,.83,.12,.83,'#fff9df');
      }
    }
  }

  // Broad portals on each side of a concrete core. Two shuttered truck bays
  // opposite and extra shutters in the two external end walls.
  function originalHall(id,x0,x1,s){
    const closed=s<0, c=(x0+x1)*.5,w=x1-x0;
    const near=27.5*s,far=116.5*s;
    g.layer(1);
    if(!closed)g.anchor('e'+id,c,1.6,72);
    strip(x0,x1,near,far,0,.38,closed?'#bbc4c8':'#d2d1c8');
    strip(x0,x1,far,s*129.2,0,.38,concrete);
    // Exposed service channels in the floor, at a 6 m pitch.
    if(!closed){
      for(let x=c-42;x<x1-2;x+=6)strip(x-.21,x+.21,near+1,far-1,.009,.014,'#b8bcb9');
      for(let z=45;z<109;z+=18)strip(x0,x1,z-.32,z+.32,.016,.02,'#a1acae');
    }
    for(const k of [-1,1]){
      const x=c+k*8.3;
      const outer=c+k*28.6;
      strip(outer-15,outer+15,far,128*s,6.6,6.6,concrete);
      strip(outer-14.6,outer+14.6,128.2*s,129*s,1.1,1.1,frame);
      // Keep the projecting lintel above eye level along the truck-yard walk.
      strip(outer-14.7,outer+14.7,115.9*s,116.7*s,5.8,3.45,plaster);
      for(let i=0;i<4;i++)g.box(outer-10.6+i*7,3.05,115.7*s,2.6,3.9,.3,section);
      // Side wings leave two clear 7.2 m service bays in the centre.
      g.box(x,3.05,127.7*s,8.1,6.1,.75,frame);
      g.box(x,2.9,128.2*s,7.2,5.8,.2,post);
      for(let y=.8;y<5.5;y+=.78)g.box(x,y,128.35*s,7.2,.055,.1,section);
      g.box(x,6.25,128*s,8.3,.25,2.5,metal);
      // 1F service flanks on the Galleria side.
      strip(outer-15,outer+15,11.9*s,near,6.53,6.53,concrete);
      for(let i=0;i<3;i++){
        const door=outer+(i-1)*8.7;
        g.box(door,1.64,11.73*s,2.3,3.3,.25,frame);
        g.box(door,1.5,11.55*s,2.05,2.92,.16,glass);
        g.box(door,3.8,11.55*s,2.44,.63,.14,metal);
      }
      if(!closed){
        strip(x-4.25,x+4.25,12,27.5,.015,.04,'#dcded9');
        g.box(x,4.7,19,8.5,.26,11,'#fff3d9');
        for(const offset of [-3.9,3.9])g.box(x+offset,2.45,18,.54,4.9,11.7,post);
        g.box(x,4.46,13,1.7,.56,.16,'#3c876b');
      }
    }
    // Heavy piers at the four corners carry the lattice. No post across
    // the operable divider line, except the faces of the enclosed centre core.
    for(const x of [x0+1.25,x1-1.25])for(const z of [near+1.25*s,far-1.25*s])
      g.box(x,3.5,z,2.45,7,2.45,post);
    for(const z of [21.4,122.3])g.box(c,3.35,z*s,7,6.7,12,post);
    if(!closed){
      g.sign(signs[id],c,5,15.31,6,2.5,pi,red);
      g.sign(signs[id],c,4.7,27.58,5.8,2.6,0,red);
    }else{
      strip(x0,x1,-12,-13,5.35,5.35,'#9faeb6');
      for(let x=x0+3;x<x1;x+=6)g.box(x,2.8,-11.4,.16,5.6,.25,'#e9eeee');
      g.sign(signs[id]+'   工事中',c,3.35,-11.31,14,2.6,0,section);
    }
    // Truss pockets above the loading bays and a characteristic row of
    // paired dark ventilation grilles under the angled inner fascia.
    g.layer(1,'shell');
    for(const z of [near,far]){
      const q=z===near?s:-s;
      g.box(c,13.4,z,w,14,.78,closed?'#abb6bb':'#c6cecb');
      // The fascia ends at the sign pier instead of passing through the lettering.
      const half=(w-.5-7.4)/2;
      for(const d of [-1,1])g.box(c+d*(3.7+half/2),11.85,z+q*1.22,half,.42,2.45,graphite);
      g.box(c,9.05,z+q*.88,w-.5,4.95,1.83,post);
      g.box(c,9,z+q*1.85,7.4,11.7,.58,section);
      if(!closed){
        for(let x=c-40;x<=c+40;x+=5){
          if(Math.abs(x-c)<4)continue;
          g.box(x,8.15,z+q*1.93,.51,1.22,.16,frame);
          for(const shift of [-.46,.46])g.box(x+shift,10.26,z+q*1.93,.56,.61,.19,graphite);
        }
        g.sign(signs[id],c,12.3,z+q*2.2,6.25,3.7,q>0?0:pi,'#f5f5ed',graphite);
      }
      for(const x of [x0+1.25,x1-1.25])g.box(x,12.3,z+1.25*q,2.45,10.6,2.45,post);
    }
    if(id===1||id===4||id===3||id===6){
      const k=id===1||id===4?-1:1,x=k<0?x0:x1;
      g.box(x,13.9,s*72,.78,13.35,89,concrete);
      g.layer(1);
      for(const side of [-1,1]){
        const door=s*(72+side*22);
        g.box(x,3.9,door,.82,7.8,10.05,frame);
        g.box(x+k*.53,3.8,door,.26,7.6,9.2,post);
        for(let j=1;j<8;j++)g.box(x+.69*k,j,door,.13,.085,9.2,section);
        g.box(x+k*1.8,8.1,door,4.4,.38,11,metal);
        for(const offset of [-11,11])g.box(x,3.64,door+offset,1.06,7.28,12,concrete);
      }
      for(let z=29;z<116;z+=11)g.box(x+k*.68,4.2,z*s,1.43,8.4,1,post);
      g.layer(1,'shell');
      for(let z=29;z<116;z+=11)g.box(x+k*.68,14.4,z*s,1.43,12.4,1,post);
      g.sign(signs[id],x+1.6*k,15.5,72*s,11,5.2,pi/2*k,closed?section:red);
    }else{
      for(const x of [x0,x1]){
        g.box(x,16.45,72*s,1.3,7.8,87,plaster);
        g.box(x,12.55,72*s,2.2,.48,87,frame);
        g.box(x,6.25,72*s,1.4,12.5,2.6,post);
        for(let k=0;k<4;k++)g.beam([x+.62,3*k,70.85*s],[x+.62,3*k+3,73.15*s],.21,section);
      }
    }
    g.layer(1,'roof');
    foldedRoof(c,72*s,w,89,closed);
    // Service apron canopies are lower than the clear span.
    strip(x0+.65,x1-.65,far,129.4*s,7.3,.56,'#d2dbdd');
    for(let x=x0+3;x<x1-3;x+=8)g.box(x,7.76,122.8*s,4.1,1.04,3.65,post);
  }
  const bounds=[0,92.5,188.5,281];
  for(let i=0;i<3;i++){
    originalHall(i+1,bounds[i],bounds[i+1],1);
    originalHall(i+4,bounds[i]+48,bounds[i+1]+48,-1);
  }
  function escalators(x,z,toward){
    escalator(g,[x,0,z],[x+13.4*toward,7,z],3.75,2,1);
  }

  function galleria(){
    g.layer(1);
    g.anchor('galleria',118,8.6,0);
    strip(-18,327,-12.4,12.4,0,.46,'#e2e2db');
    strip(-18,0,12.4,26,0,.49,'#d9dcd7');
    strip(-18,48,-12.4,-27.5,0,.49,'#d9dcd7');
    strip(281,327,12.4,27.5,0,.49,concrete);
    for(const s of [-1,1]){
      for(const z of [3,9.5])strip(-18,327,s*z-.21,s*z+.21,.015,.025,post);
      for(let x=7;x<327;x+=12)g.column(x,3.36,5.2*s,.39,6.72,post);
    }
    for(let x=0;x<328;x+=6)g.box(x,.013,0,.07,.02,23.1,post);
    for(const {head,s} of bridges)escalators(head-13.4*s,s*8,s);
    // The last pair rises in the opposite lane to the preceding return flight.
    escalators(289,8,1);
    g.layer(2);
    // Open arrival plaza. The diagonal bridge used to finish in the
    // back of FamilyMart. Fill its outside corner and join both parapets.
    const {lip,left:mouth,backX,backZ,right:corner}=landing;
    strip(-17,18,-lip,21,7,.72,plaster);
    const wedge=[[corner,-lip],[backX,backZ],[18,backZ],[18,-lip]];
    g.slab(wedge,7,.72,plaster);
    strip(18,48,-22,-18,7,.72,plaster);
    strip(18,321,-spine,spine,7,.72,plaster);
    // Close the exterior edge above the diagonal seam, without adding
    // any cross-wall between the link and the pedestrian route.
    g.layer(2,'shell');
    g.box((backX+18)/2,9.25,backZ,18-backX,4.5,.16,smoke);
    g.box(18,9.25,(backZ-22)/2,.16,4.5,-22-backZ,smoke);
    for(const [x,z] of [[backX,backZ],[18,backZ],[18,-22]])g.box(x,9.2,z,.18,4.4,.18,metal);
    g.box(33,9.25,-22,30,4.5,.2,post);
    for(let x=18;x<=48;x+=3)g.box(x,9.2,-21.88,.13,4.4,.15,metal);
    g.box((mouth+corner)/2,11.55,-lip,corner-mouth,.44,.55,metal);
    g.box((-16+mouth)/2,9.25,-lip,16+mouth,4.5,.22,post);
    g.box(-8,9.25,lip,16,4.5,.22,smoke);
    for(let x=-16;x<=0;x+=4)g.box(x,9.25,lip,.17,4.5,.32,metal);
    g.layer(2,'roof');
    // The link ceiling is higher than the soffit over the corner.
    for(const [y,h,c] of [[11.48,.37,metal],[11.85,1.8,post],[13.65,.32,metal]])
      edge([corner,-lip],[backX,backZ],y,h,.26,c);
    g.slab(wedge,11.84,.47,concrete);
    strip(18,48,-22,-17.84,11.85,.48,concrete);
    g.layer(2);
    // Diamond stone inlays are flush at each open junction. Mark the
    // pedestrian lane with paired dark tiles as in the venue photograph.
    for(const {x} of bridges){
      g.box(x,7.004,0,9.3,.012,12,'#d8cbb7');
      for(const s of [-1,1])g.box(x,7.014,0,12.8,.01,.56,plaster,s*pi/4);
      g.box(x,7.022,0,1.17,.01,1.17,frame,pi/4);
      g.box(x,7.03,0,.88,.009,.88,'#8c9694',pi/4);
    }
    for(let x=18;x<299;x+=2){
      if(bridges.some(b=>x>b.left&&x<b.right))continue;
      for(const z of [-1.25,1.25])g.box(x,7.012,z,.17,.024,.17,post);
    }
    function endRail(x,s,a=spine,b=12){
      const z=(a+b)*s/2;
      g.box(x,7.54,z,.082,1.07,b-a,smoke);
      g.box(x,8.09,z,.1,.1,b-a,frame);
      for(let t=a;t<b;t+=2.8)g.box(x,7.54,t*s,.06,1.08,.06,section);
    }
    function belt(start,end,s){
      // A complete moving walk between adjacent landings. Even the
      // curved handrail returns stop short of the crossing.
      const z=2.73*s;
      strip(start,end,s*1.965,s*3.495,7.065,.08,'#788389');
      for(let n=start+.6;n<end-.4;n+=.8)g.box(n,7.069,z,.021,.012,1.37,frame);
      for(const t of [-1,1]){
        const edgeZ=z+t*.764;
        g.box((start+end)/2,7.17,edgeZ,end-start,.31,.12,frame);
        g.box((start+end)/2,7.622,edgeZ,end-start,.65,.059,'glass:#b9d1d5');
        g.box((start+end)/2,7.976,edgeZ,end-start,.073,.088,'#3b4e51');
        for(const [a,dir] of [[start,-1],[end,1]]){
          const arc=k=>[a+dir*.35*Math.sin(k*pi/8),7.625+.35*Math.cos(k*pi/8),edgeZ];
          for(let k=0;k<8;k++)g.beam(arc(k),arc(k+1),.08,'#3b4e51');
        }
      }
      for(const a of [start,end]){
        g.box(a,7.037,z,.71,.08,1.4,post);
        g.box(a,7.084,z,.097,.015,1.375,'#f1bd4f');
      }
    }
    function bench(x,z){
      g.box(x,7.405,z,4.7,.132,.72,'#ba9168');
      for(const a of [-1.86,1.86])g.box(x+a,7.19,z,.25,.38,.69,section);
    }
    for(const s of [-1,1]){
      strip(0,303,12*s,18*s,7,.74,plaster);
      // Guard the exposed edges only. All six transverse routes, including
      // the arrival landing, are clear on both sides of the central path.
      endRail(18,s);
      let last=18;
      for(const [i,{x,left,right,s:flight}] of bridges.entries()){
        strip(left,right,spine*s,12*s,7,.72,'#dbdfdc');
        rail(last,left,s*12,7);
        const start=i===1?left-25:last+.6;
        if(i)belt(start,left-.6,s);
        rail(last,i?start:left,s*(spine-.055),7);
        if(i)rail(left-.6,left,s*(spine-.055),7);
        for(const [k,d] of [[left,-1],[right,1]]){
          if(s===flight&&d===-flight){
            endRail(k,s,spine,6.11);
            endRail(k,s,9.89,12);
          }else endRail(k,s);
        }
        if(s===flight){
          const id=s>0?1+Math.floor(i/2):4+Math.floor(i/2);
          const base=x+s*3.88;
          g.box(base,9.2,12.87*s,1.40,4.4,.71,graphite);
          g.box(base,11.48,12.87*s,1.4,.19,.71,red);
          g.sign(signs[id],base,10.25,12.455*s,1.38,1.08,s>0?pi:0,graphite);
          for(const d of [-1,1])g.sign(signs[id],base+.71*d,10.38,12.87*s,.69,.72,pi/2*d,graphite);
        }
        for(const t of [9,21,32])if(x+t<300)bench(x+t,12.89*s);
        last=right;
      }
      rail(last,300,12*s,7);
      rail(last,300,(spine-.055)*s,7);
      for(const x of [282,289,296])bench(x,3.1*s);
      for(let i=0;i<3;i++){
        const x0=bounds[i]+(s<0?48:0),x1=bounds[i+1]+(s<0?48:0);
        const x=(x0+x1)/2,w=x1-x0;
        strip(x0,x1,18*s,27.5*s,7,.67,concrete);
        // Segmented restaurant and meeting-room frontages, with inset glazing.
        for(let b=0;b<10;b++){
          const xpos=x0+(b+.5)*w/10;
          g.box(xpos,9.1,22.8*s,w/10-.16,4.2,8.5,plaster);
          g.box(xpos,9.18,18.45*s,w/10-.82,3.62,.19,b===0||b>7?glass:'#8aa5ae');
          g.box(xpos,8.7,18.25*s,.13,3.4,.14,metal);
          g.box(xpos,10.66,18.13*s,w/10-.75,.2,.66,metal);
        }
      }
      // Curved flanks and regularly spaced concrete posts at the shops.
      for(let x=1;x<=298;x+=8){
        if(s===-1&&(x<corner+1||Math.abs(x-29)<6.5))continue;
        g.column(x,9.1,17.72*s,.35,4.2,post,8);
        g.box(x,11.3,17.85*s,7.9,.44,1.76,post);
      }
    }
    // The east end of the gallery wraps around the last inclined run. The
    // original rectangular floor intersected the final 2.4 m of moving steps.
    endRail(300,-1);
    endRail(300,1,spine,5.94);
    endRail(300,1,10.06,12);
    strip(300,323,-12,-spine,7,.73,plaster);
    strip(321,323,-spine,spine,7,.73,plaster);
    strip(302.4,323,spine,12,7,.73,plaster);
    for(const [a,b] of [[spine,5.94],[10.06,12]]){
      strip(300,302.4,a,b,7,.73,plaster);
      rail(300,302.4,a===spine?b:a,7);
    }
    for(const s of [-1,1]){
      g.layer(2,'shell');
      g.box(153.5,15.28,17.85*s,339,7.5,.24,smoke);
      for(let x=-16;x<323;x+=4){
        g.box(x,15.3,17.81*s,.14,7.65,.49,metal);
        if((x+16)%12===0)g.beam([x,11.45,17.51*s],[x+12,19,17.51*s],.34,metal);
      }
      for(const h of [11.6,18.92])g.box(153.5,h,17.75*s,339,.52,.68,metal);
      g.layer(2,'roof');
      const apron=s===1?0:48;
      strip(apron,apron+281,s*17.84,s*27.5,11.85,.48,'#d1d9d8');
      for(let i=0;i<35;i++)g.box(apron+4+i*8,11.94,22.7*s,.12,.19,9.6,post);
      const slope=(x,z)=>[x,23-z*.226,s*z];
      for(const [z1,z2,c] of [[0,14,'#dce3e2'],[14,17.6,'glass:#97c2d0'],[17.6,18.5,metal]])
        g.quad(slope(-16,z1),slope(323,z1),slope(323,z2),slope(-16,z2),c);
      for(let x=-16;x<=323;x+=4)g.beam(slope(x,0),slope(x,18.5),.2,section);
      for(const z of [0,4,8,12,14,17.6])g.beam(slope(-16,z),slope(323,z),.22,post);
      for(let x=-16;x<323;x+=12){
        g.beam([x,18,s*17.75],[x,18,0],.27,section);
        for(let z=0;z<=15;z+=3){
          g.beam([x,18,s*z],slope(x,z+1.5),.15,frame);
          g.beam(slope(x,z+1.5),[x,18,s*(z+3)],.15,frame);
        }
      }
    }
    for(const x of [-16,323]){
      g.layer(2,'shell');
      g.tri([x,18.97,-17.8],[x,23,0],[x,18.97,17.8],smoke);
      g.box(x,13,0,.42,11.9,35.5,smoke);
      for(let z=-17;z<18;z+=3.4)g.box(x,13,z,.58,11.9,.22,metal);
      g.layer(1);
      for(const side of [-1,1]){
        g.box(x,3.5,side*8.83,.4,7,7.3,glass);
        for(const q of [5.15,8.8,12.5])g.box(x,3.5,q*side,.6,7,.29,metal);
      }
      g.box(x,5.92,0,.65,2.2,10.32,graphite);
      g.sign('GALLERIA',x+(x<0?-1:1)*.41,5.92,0,8.8,1.7,x<0?-pi/2:pi/2,graphite);
    }
  }
  galleria();

  // East annex. The diagonal quay trims both halls. 7 and 8 look into a
  // common link room that joins the end of the Galleria across the service lane.
  const hall7=[[365,-13],[426,-13],[490,-115],[490,-141],[365,-141]];
  const hall8=[[346,13],[399,13],[363,78],[324,78]];
  function span(poly,z){
    const ends=[];
    poly.forEach(([a,b],i)=>{
      const [c,d]=poly[(i+1)%poly.length];
      if((b<=z&&z<d)||(d<=z&&z<b))ends.push(a+(z-b)*(c-a)/(d-b));
    });
    return ends.sort((a,b)=>a-b);
  }
  function annex(id,points,lo,hi,clear,opening){
    const seven=id===7;
    g.layer(1);
    g.slab(points,0,.44,'#cec9be');
    g.anchor('e'+id,seven?414:361,1.6,seven?-74:41);
    for(let z=lo+6;z<hi-2;z+=6){
      const [a,b]=span(points,z);
      strip(a+1,b-1,z-.18,z+.18,.008,.02,'#aeb6b5');
    }
    for(let j=0;j<points.length;j++){
      const a=points[j],b=points[(j+1)%points.length];
      if(j===0){
        // Leave the link room open between jambs.
        edge(a,[opening[0],a[1]],0,4.6,.62,plaster);
        edge([opening[1],a[1]],b,0,4.6,.62,plaster);
        edge(a,b,4.6,1,.74,graphite);
        for(const x of opening)g.box(x,2.4,a[1],.65,4.8,1,section);
      }else{
        edge(a,b,0,5.6,.62,plaster);
      }
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const count=Math.round(length/6);
      g.layer(1,'shell');
      edge(a,b,5.6,clear-4.15,.55,post);
      edge(a,b,5.65,1.5,.65,glass);
      edge(a,b,7.2,.95,.86,section);
      edge(a,b,clear+.4,.55,.91,metal);
      for(let i=0;i<count;i++){
        const [x,z]=p(i/count);
        g.box(x,clear/2+3.4,z,.3,clear-4.4,.3,metal);
      }
      if(j===0){
        const x=(opening[0]+opening[1])/2;
        g.sign('東 '+id,x,7,a[1]+(seven?-1:1),6.5,2.8,seven?pi:0,red);
      }
      g.layer(1);
      if(j>0&&length>39)for(const pos of [.32,.68]){
        const d=3.7/length;
        edge(p(pos-d),p(pos+d),0,5.5,.85,frame);
        edge(p(pos-d+.007),p(pos+d-.007),0,5,.96,post);
        edge(p(pos-d),p(pos+d),5.4,.49,2.64,metal);
        for(let y=1;y<5;y++)edge(p(pos-d+.007),p(pos+d-.007),y,.085,1.03,section);
      }
    }
    // Solid square columns on the E_E7_c / E_E8_c plans. Hollow circles
    // and squares on the ducts are service ports. Register rows to the
    // vacant table positions in the J/F, T/P and B aisles on the event map.
    const posts=seven?[
      [396,-112.7],[426.3,-112.7],[455.3,-112.7],
      [396,-86.1],[426.3,-86.1],[455.3,-86.1],
      [396,-58.9],[426.3,-58.9],
      [396,-33],[426.3,-33]
    ]:[[362,41]];
    for(const [x,z] of posts){
      const [a,b]=span(points,z);
      if(x<a||x>b)continue;
      g.box(x,2.65,z,1.03,5.3,1.03,'#a39c8f');
      g.layer(1,'shell');
      g.box(x,(5.3+clear)/2,z,1.03,clear-5.3,1.03,'#a39c8f');
      g.box(x,clear-.5,z,1.65,.85,1.65,post);
      g.layer(1);
    }
    g.layer(1,'roof');
    // Shallow metal roof with industrial long-span joists underneath.
    g.slab(points,clear+1.62,.45,'#d9e1e2');
    edges(points,clear+1.47,.51,.51,post);
    for(let z=lo+3;z<hi-1;z+=3){
      const [a,b]=span(points,z);
      g.box((a+b)/2,clear+1.69,z,b-a,.18,.18,metal);
      g.box((a+b)/2,clear+.87,z,b-a,.48,.22,section);
      if((z-lo)%12===3){
        g.box((a+b)/2,clear,z,b-a,.27,.29,frame);
        for(let x=a;x<b-2.5;x+=2.5){
          g.beam([x,clear,z],[x+1.25,clear+1,z],.12,section);
          g.beam([x+1.25,clear+1,z],[x+2.5,clear,z],.12,section);
        }
        for(let x=a+4;x<b-2;x+=8){
          g.box(x,clear-.18,z,2.55,.3,1.07,section);
          g.box(x,clear-.36,z,2.35,.14,.88,'#fff8db');
        }
      }
    }
  }
  annex(7,hall7,-141,-13,12.3,[373,404]);
  annex(8,hall8,13,78,10.7,[373,396]);
  g.layer(1);
  strip(323,356,-5.9,5.9,0,.32,'#c8d2d4');
  for(const z of [-5.88,5.88]){
    for(let x=325;x<=355;x+=6)g.box(x,2.7,z,.32,5.4,.32,post);
    g.box(339.5,5.12,z,33,.45,.4,section);
    g.box(339.5,.17,z,33,.34,.34,post);
  }
  const room=[[354,-13],[426,-13],[410,13],[354,13]];
  g.slab(room,0,.38,'#d8d8d2');
  edge(room[1],room[2],0,5.6,.59,glass);
  for(const side of [-1,1]){
    strip(354,371,6.2*side,12.97*side,5.15,5.15,post);
    strip(405,411,2*side,12.8*side,4.6,4.6,concrete);
    g.box(362,2.1,5.97*side,7.1,3.97,.67,glass);
    g.sign('東 '+(side>0?'8':'7')+'  →',371.15,3.35,side*9.23,5,1.43,pi/2,red);
    // Offices against the outer ends of the annex.
    const z=side<0?-144.2:81.4;
    for(let i=0;i<(side<0?8:3);i++){
      const x=(side<0?375:328)+i*14;
      g.box(x,2.88,z,13.74,5.76,6.4,concrete);
      g.box(x,3.17,z+side*3.21,10.13,1.84,.28,glass);
      g.box(x,5.98,z,14,.43,6.89,metal);
    }
  }
  g.layer(1,'shell');
  edge(room[1],room[2],5.6,6.4,.64,post);
  edge(room[3],room[0],5,7,.63,post);
  g.layer(1,'roof');
  strip(323,354,-6.5,6.5,5.52,.33,'#dbe5e6');
  for(let x=325;x<354;x+=3)g.box(x,5.59,0,.18,.23,13.1,post);
  g.slab(room,12.23,.36,metal);
  for(let x=355;x<410;x+=4)g.box(x,12.34,0,.19,.24,26,post);
}
