import {eastLink,landing} from './east-plan.js';
import {u11Bridge} from './approach.js';
import {pitch as m} from './architecture.js';
import {escalator} from './escalator.js';
const tile='#e3d4bd',joint='#566966',white='#f2f3ef',steel='#93a5af',dark='#3a5260',blue='#254b85',glazing='#86adbf';
const ground='#dae1df',rail='#697f88',wood='#bba284';
const origin=(kit,name,a,b)=>kit.frame(name,a,b);
// The diagonal bridge enters the entrance plaza at 45 degrees. Measure
// both handrail cuts from their common intersection on the plaza edge.
const plazaX=1059,plazaZ=816,plazaEdge=48.6;
const overlapX=plazaEdge-(u11Bridge.from[0]-plazaX)*m;
const junction=(u11Bridge.from[1]-plazaZ)*m+overlapX;
const openingHalf=u11Bridge.width*Math.SQRT1_2;
// Master plan pp. 1–2. Frames use the centre of each pair of landings.
function segment(kit,name,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)*m;
  const g=kit.frame(name,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dx,dz));
  return [g,length];
}
function passage(kit,a,b,width,type,bridge){
  const [g,L]=segment(kit,'link',a,b),outer=width/2,open=type==='deck';
  const {box,beam,column,layer}=g;
  layer(1);
  const bays=Math.max(2,Math.ceil(L/18));
  for(let i=0;i<bays;i++){
    const z=L*((i+.5)/bays-.5);
    for(const s of [-1,1]){
      column(s*width*.32,3,z,.72,6,'#c6ced0',10);
      box(s*width*.32,.16,z,2.6,.68,2.6,steel);
    }
    box(0,5.85,z,width,.85,1.35,steel);
  }
  layer(2);
  const east=type==='east';
  // Keep the level landing on top where the two floor plates overlap.
  box(0,east?6.608:6.62,0,width,.76,L,open?'#dbd9d2':type==='south'?'#e4e4df':tile);
  box(0,6.22,0,width+.1,.18,L,steel);
  for(const s of [-1,1]){
    const x=s*outer;
    // Leave the 1F Restaurant Avenue escalator landing open on the North
    // Concourse. Its centre is 7.11 m beyond the midpoint of this deck.
    const north=type==='north'&&a[0]===865;
    // The east link and diagonal U11 bridge start inside adjoining decks.
    // Stop each handrail at the adjoining parapet or ramp.
    const overlap=east&&s>0?landing.overlap:north&&s>0?14.27:bridge&&s<0?overlapX*Math.SQRT2+outer:0;
    const start=overlap-L/2;
    let opening=north&&s<0?[4.88,9.34]:null;
    if(bridge&&s<0){
      const z=Math.hypot(bridge.turn[0]-a[0],bridge.turn[1]-a[1])*m-L/2;
      const gap=bridge.rampWidth*m/2;
      opening=[z-gap,z+gap];
    }
    const spans=opening?[[start,opening[0]],[opening[1],L/2]]:[[start,L/2]];
    const inside=z=>spans.some(([lo,hi])=>z>=lo&&z<=hi);
    const n=Math.round(L/2.75);
    for(const [a,b] of spans){
      box(x,7.15,(a+b)/2,.22,.3,b-a,dark);
      box(x,8.1,(a+b)/2,.14,.1,b-a,rail);
    }
    for(let i=0;i<=n;i++){
      const z=-L/2+L*i/n;
      if(inside(z))box(x,7.55,z,.09,1.1,.1,rail);
    }
    if(!open){
      layer(2,'shell');
      const h=type==='south'?4.7:7;
      for(const [a,b] of spans)box(x,7+h/2,(a+b)/2,.09,h,b-a,'glass:#6d9bb1');
      if(opening){
        for(const z of [4.88,9.34])box(x,7+h/2,z,.18,h,.14,white);
        box(x,10.3,7.11,.32,.22,4.46,white);
        box(x,8.66+h/2,7.11,.09,h-3.32,4.46,'glass:#6d9bb1');
      }
      if(north&&s>0)box(x,7+h/2,start,.18,h,.15,white);
      box(x,7+h-.3,0,.23,.55,L,white);
      for(let i=0;i<=n;i++){
        const z=-L/2+L*i/n;
        if(inside(z))box(x,7+h/2,z,.15,h,.12,white);
      }
      for(let i=0;i<bays;i++){
        const z=L*((i+.5)/bays-.5);
        if(inside(z))column(x-s*.35,7+h/2,z,.27,h,white);
      }
      layer(2);
    }
    if(east){
      // The photographed connecting bridge has a clear centre and
      // diagonal steel frames along the glazed edges (img-index-58.jpg).
      layer(2,'shell');
      const count=Math.ceil((L/2-start)/4.6);
      const edge=i=>[s*(outer-.56),i%2?13.85:7.22,start+(L/2-start)*i/count];
      for(let i=0;i<count;i++)beam(edge(i),edge(i+1),.42,'#466773',.32);
      layer(2);
    }
    if(type==='south'){
      const x=s*1.12,len=L-10;
      box(x,7.04,0,2,.12,len,'#495656');
      for(const t of [-1,1]){
        box(x+t*.95,7.53,0,.13,1,len,'#a2b1b2');box(x+t*.95,8.06,0,.17,.11,len,'#24343e');
        for(const e of [-1,1])beam([x+t*.95,8.07,e*len/2],[x+t*.95,7.15,e*(len/2+1)],.16,dark);
      }
      for(let i=0;i<Math.floor(len);i++)box(x,7.12,i-len/2+.6,1.6,.018,.038,steel);
      for(const end of [-1,1])box(x,7.14,(len/2-.2)*end,1.8,.025,.18,'#ffd352');
    }
  }
  if(east){
    for(let z=-L/2+landing.overlap+1;z<L/2-2;z+=6){
      box(0,6.993,z,width-.4,.01,.088,'#899491');
      for(const s of [-1,1]){
        box(7.6*s,6.996,z,.5,.016,.18,steel);
        box(7.6*s,7.006,z,.41,.009,.12,'#fff5ca');
      }
    }
  }
  if(open)return;
  const h=type==='south'?11.7:14;
  layer(2,'roof');
  box(0,h,0,width+.65,.46,L,'#e4ebee');
  for(const s of [-1,1]){
    box(s*outer,h-.24,0,.42,.9,L,steel);
    box(s*outer*.55,h-.27,0,.35,.12,L,'#fffcef');
    for(let i=0;i<=bays;i++){
      const z=L*(i/bays-.5);
      beam([0,h-.35,z],[s*(outer-.25),h-1.5,z],.23,white);
      box(s*outer*.55,h+.26,z,width*.45,.09,.21,steel);
    }
  }
  for(let i=-outer+.4;i<outer;i+=2.3)box(i,h+.245,0,.09,.065,L,steel);
}
function hall(kit){
  const g=origin(kit,'core',plazaX,plazaZ),{layer,box,column,beam,sign,quad}=g;
  layer(1);
  // 1F lobby, a central aisle, east block and enclosed service cores.
  box(0,-.18,0,186,.36,120,ground);
  for(const s of [-1,1])for(let k=-65;k<=30;k+=10)column(s*5,3.5,k,.41,7,white);
  for(let i=0;i<8;i++){
    const a=i<4?1:-1,z=(i%4-1.5)*9;
    box(82,2.6,z,18,5.2,8.8,'#ccd4d7');
    box(72.9,1.27,z, .23,2.55,2.6,dark);
    box(46,1.6,z+4.3,52,3.2,.2,white);
    if(i%2)box(31,1.6,z, .18,3.2,8.6,white);
    box(9.7,2.8,z, .31,5.6,8.8,'#b5c4c7');
    box(10,1.35,z, .35,2.7,3.8,glazing);
    box(44,1.15,z,9,.2,2.8,wood);
    for(let j=-3;j<=3;j+=1.5)box(44+j,.45,z+a*2.1,.6,.9,.62,dark);
  }
  for(let x=-40;x<=40;x+=20)for(let z=48;z<116;z+=28){
    column(x,3.4,z,.65,6.8,white);
    box(x,6,z,1.4,1.2,15,steel);
  }
  for(const x of [-30,-15,0,15,30]){
    box(x,.12,80,2.6,.24,64,white);
    for(let i=-27;i<=27;i+=6)box(x+7.5,.02,80+i,.22,.035,2.8,white);
  }
  // Paired escalators from the ground transport plaza.
  for(const x of [-3.3,3.3]){
    escalator(g,[x,0,9.2],[x,7,-4.4],1.8,1,1);
  }
  layer(2);
  // Deck around the central escalator well, tiled entrance plaza and event square.
  box(0,6.45,73,98,1.1,94,'#dad8d2');
  box(0,6.5,-43,56,1,43,tile);
  box(0,6.48,-12.95,54,1.04,17.1,tile);box(0,6.48,17.55,54,1.04,17.1,tile);
  // Guard the open end of the well and bridge the space between the flights.
  box(0,6.5,2.3,4.16,1,13.4,tile);
  box(0,7.56,9.05,9.44,1.13,.086,'glass:#86adbf');
  box(0,8.12,9.05,9.44,.1,.109,dark);
  for(const s of [-1,1]){
    box(s*2.057,7.54,2.3,.092,1.08,13.4,'glass:#86adbf');
    box(s*2.057,8.09,2.3,.115,.086,13.4,dark);
    box(15.85*s,6.5,2.25,22.3,1,13.5,tile);
    box(4.72*s,7.58,2.25,.1,1.1,13.5,rail);
    box(s*23.72,7.024,73,.8,.045,94,joint);
    box(0,7.02,73+s*22,98,.04,.85,joint);
    // On the station side both decks arrive through the parapet.
    const rails=s<0?[[27.5,118.5]]:[[27.5,66.7],[77.7,junction-openingHalf],[junction+openingHalf,118.5]];
    for(const [a,b] of rails){
      const n=Math.ceil((b-a)/5);
      for(let i=0;i<=n;i++)box(s*plazaEdge,7.6,a+i*(b-a)/n,.11,1.2,.14,dark);
      box(s*plazaEdge,8.15,(a+b)/2,.13,.14,b-a,dark);
    }
    for(let d=0;d<8;d++)box(9*s,7.026,83+d*3,8-d,.03,2.8,'#82959e');
  }
  for(let x=-45;x<=45;x+=5)box(x,7.009,73,.042,.017,94,'#a3aaab');
  for(let z=29;z<119;z+=5)box(0,7.009,z,98,.017,.042,'#a3aaab');
  box(34,6.47,-39,62,1.06,62,tile,Math.PI/4);
  // Flush diamond inlay. Raised trim would intersect the approach to West 4F.
  for(let i=0;i<8;i++)box(35,7.003+i*.002,-34,14-i*1.3,.009,14-i*1.3,i%2?tile:steel,Math.PI/4);
  // Central glass entrance between the piers.
  for(const s of [-1,1]){
    for(let n=0;n<7;n++){
      const x=3.24*s*(n+.5);
      for(const side of [21,26]){
        if(n>0&&n!==2)box(x,8.55,side,3.1,3.1,.085,'glass:#55869c');
        box(x+1.58,8.55,side,.09,3.15,.09,white);
      }
    }
  }
  box(0,10.27,23,47,.46,6.6,dark);
  sign('東京ビッグサイト',0,10.36,26.35,12,1.15,0,blue);
  sign('TOKYO BIG SIGHT',0,11.6,26.38,17,1.22,0,blue);
  // Main 2F hall. Polished stone bands, perforated fascia, counter and arcade.
  for(const [a,b] of [[-147,-25],[25,101]]){
    const H=b-a,c=(a+b)/2;
    box(c,6.45,0,H,1.1,54,tile);
    for(let i=a+3;i<b;i+=7.4)box(i,7.018,0,.47,.03,27,joint);
    for(let i=a+8;i<b-7;i+=22){
      box(i,7.05,0,7.6,.055,7.6,joint,Math.PI/4);
      box(i,7.09,0,6,.05,6,tile,Math.PI/4);box(i,7.12,0,1.9,.04,1.9,joint);
    }
    for(const s of [-1,1]){
      box(c,7.03,12.3*s,H,.046,.65,joint);
      for(let i=a+3;i<b;i+=9.4){
        column(i,10.8,12.6*s,.47,7.6,'#dedfd9');
        if(s===-1&&i>35&&i<40)continue; // leave the stair approach open
        if(s===-1&&i>-105&&i<-60||s===1&&i<-118)continue;
        if(s===1&&i>-96&&i<-29)continue;
        box(i,9.28,23*s,9.25,4.56,5.4,'#a1aeb1');
        box(i,8.75,20*s,8.5,3.5,.24,'#4a6872');
        for(let j=-3;j<=3;j+=1.5)box(i+j,8.8,19.8*s,.09,3.6,.09,steel);
        box(i,11,19.72*s,8.9,.75,.45,Math.abs(i)%3<1?blue:'#eee6d9');
      }
      layer(2,'shell');
      box(c,13.45,s*18,H,2.3,11,steel);
      box(c,12.35,s*12.55,H,.31,.4,white);
      for(let x=a+.8;x<b;x+=2.4)box(x,13.7,s*12.45,.55,.46,.18,dark);
      layer(2,'roof');
      // Pitched skylight with a continuous triangular steel truss each bay.
      quad([a,15,s*13],[b,15,s*13],[b,20,0],[a,20,0],'glass:#a9c9d8');
      box(c,15,s*19.6,H,.45,13,'#ebefee');
      for(let k=0;k<7;k++)box(c,20.15-5*k/7,s*13*k/7,H,.19,.19,steel);
      for(let x=a;x<=b;x+=3.2){
        beam([x,14.96,13*s],[x,20.13,0],.27,white);
        if((x-a)%9.6<3.1){
          beam([x,14.2,s*12.7],[x,17.7,0],.26,white);
          for(let j=0;j<5;j++){
            const u=j/5,t=(j+1)/5;
            beam([x,17.7-3.5*u,13*s*u],[x,20-5*t,s*13*t],.12,white);
          }
        }
      }
      layer(2);
    }
    for(const x of [a+10,c,b-12]){
      if(x>0&&x<50)continue;
      for(const d of [0,1])sign(d?'← 東展示棟   EAST':'西・南展示棟 →',x+(d?.25:-.25),11.7,0,8.5,1.35,d?Math.PI/2:-Math.PI/2,blue);
    }
  }
  // Entrance Hall information kiosk.
  box(-35,7.57,0,5,1.14,11,white);box(-35,8.21,0,5.4,.14,11.5,dark);
  sign('総合案内　 INFORMATION',-35,8.89,0,7,1,-Math.PI/2,blue);
  g.anchor('entrance',-50,8.6,0);
}
export function buildConcourse(kit){
  hall(kit);
  passage(kit,eastLink.from,eastLink.to,eastLink.width,'east');
  passage(kit,[865,888],[918,835],28,'north');
  passage(kit,[973,789],[1021,740],15,'north');
  passage(kit,[1168,797],[1175,772],13,'deck');
  passage(kit,[1175,772],[1175,564],12,'south');
  passage(kit,[1059,940],[1059,1038],21,'deck');
  passage(kit,[1105,892],[1248,892],11,'deck');
  passage(kit,u11Bridge.from,u11Bridge.to,u11Bridge.width,'deck',u11Bridge);
  // Roof access steps to West 4F from the Exhibition Plaza side.
  const [r,L]=segment(kit,'link',[1136,745],[1099,782]);
  r.layer(2);
  r.ramp([0,7,L/2],[0,17,-L/2],5.5,2);
  for(let i=0;i<59;i++){
    const z=-L/2+(i+.5)*L/59,y=17-i*10/59;
    r.box(0,y-.1,z,5.5,.2,L/59+.003,steel);
    r.box(0,y+.004,z+L/118-.04,5.41,.013,.07,white);
  }
  r.quad([-2.76,16.57,-L/2],[2.76,16.57,-L/2],[2.76,6.57,L/2],[-2.76,6.57,L/2],steel);
  for(const x of [-2.8,0,2.8]){
    r.beam([x,18,-L/2],[x,8,L/2],.1,dark);
    if(x)r.beam([x,16.91,-L/2],[x,6.91,L/2],.54,steel);
    for(let n=0;n<=24;n++){
      const z=(n/24-.5)*L,y=17-10*n/24;
      r.box(x,y+.48,z,.069,1.04,.069,rail);
    }
    r.beam([x,17.57,-L/2],[x,7.57,L/2],.055,rail);
  }
}
