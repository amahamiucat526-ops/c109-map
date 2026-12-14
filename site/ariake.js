import {pitch as m} from './architecture.js';
import {rinkai,sight,ariake} from './approach.js';

// Block plan and landmark silhouettes from Big Sight's surrounding-area plan.
// Station street fronts are reconstructed. Interior ticket gates are schematic.
export function buildStreets(kit){
  const g=kit.frame('ariake',0,0);
  const pi=Math.PI,steel='#8398a2',dark='#273f52',ivory='#f8f6ed',glass='#628999',tile='#d6cfbf';
  const navy='#17457d',teal='#00959e',yellow='#ffce59';
  const box=(x,y,z,w,h,d,c,a)=>g.box(x*m,y,z*m,w*m,h,d*m,c,a);
  const sign=(text,x,y,z,w,h,yaw=0,c=navy,fg=ivory)=>g.sign(text,x*m,y,z*m,w,h,yaw,c,fg);
  const seg=(a,b,w,y,h,col)=>{
    const [x,z]=a,[u,v]=b;
    box((x+u)*.5,y,(z+v)*.5,w,h,Math.hypot(x-u,z-v)+.08,col,Math.atan2(u-x,v-z));
  };
  const point=(x,h,z)=>[x*m,h,z*m];
  const beam=(x,y,z,u,t,v,w,col)=>g.beam(point(x,y,z),point(u,t,v),w,col);
  g.layer(1);
  function hotel(name,x,z,w,d,fl,col){
    const h=fl*3.62;
    box(x,h/2,z,w,h,d,col);
    box(x,h+.45,z,w+.7,.91,d+.7,ivory);
    box(x,h+2,z,.41*w,4,.41*d,steel);
    for(const s of [-1,1]){
      for(let n=1;n<fl;n++){
        const y=n*3.62+1.63;
        box(x,y,z+s*(d/2+.08),w-1.2,2.24,.24,glass);
        box(x+s*(w/2+.08),y,z,.24,2.24,d-1.2,glass);
      }
      for(let u=2;u<w-1;u+=3.6)box(x+u-w/2,h/2+.8,z+s*(d/2+.24),.43,h-.9,.36,col);
      for(let u=2;u<d-1;u+=3.6)box(x+s*(w/2+.24),h/2+.8,z+u-d/2,.36,h-.9,.43,col);
      box(x,1.85,z+s*d/2,w*.7,3.7,.55,dark);
      box(x,4,z+s*(d/2+2),w*.73,.42,5,steel);
      if(name){
        sign(name,x,h-2,z+s*(d/2+.6),Math.min(28,w*.86),3.5,s>0?0:pi,dark);
        sign(name,x+s*(w/2+.55),h-3,z,Math.min(22,d*.86),3.4,s*pi/2,dark);
      }
    }
  }
  hotel('東京ベイ有明 ワシントンホテル',931,1220,112,30,20,'#cebcb5');
  hotel('',895,1201,66,32,9,'#c5b5ae');
  hotel('有明セントラルタワー',908,1103,86,47,19,'#dee3e2');
  hotel('有明フロンティアビル',1140,1139,53,127,18,'#bbc9d1');
  hotel('TFT 東京ファッションタウン',1328,1148,205,142,9,'#ced7dd');
  hotel('相鉄グランドフレッサ',1133,1352,49,97,20,'#c5bdaf');
  hotel('TOKYO BAY ARIAKE',867,1372,43,87,17,'#dbd4c8');
  hotel('がん研有明病院',695,1311,141,67,13,'#dfdbd3');
  for(const [x,z,w,d,f] of [[609,1490,76,74,21],[920,1554,64,59,24],[1008,1575,86,49,20],[1280,1396,162,87,15],[1378,1565,90,85,24],[1496,1097,56,48,21],[1523,1290,95,74,12],[1392,1347,52,50,18],[1725,520,114,88,14],[1850,379,97,51,13]]){
    hotel('',x,z,w,d,f,'#b8c8d1');
  }
  // Paving grid and raised tactile lines at the station plaza.
  for(let x=906;x<=1004;x+=4)box(x,-.077,1375,.06,.032,111,'#9d9f99');
  for(let z=1320;z<=1422;z+=4)box(954,-.075,z,98,.034,.065,'#acac9d');
  for(const s of [-1,1]){
    box(951+s*3,-.051,1400,.52,.065,41,yellow);
    for(let i=0;i<4;i++){
      const x=951+s*9,z=1390+i*6;
      box(x,.19,z,1.6,.61,4.6,steel);box(x,.54,z,1.63,.1,4.67,'#bc8861');
      box(x+3*s,.22,z,2.66,.7,4.1,tile);box(x+3*s,.83,z,2.34,.64,3.88,'#7f9f6d');
    }
  }
  for(let i=0;i<12;i++){
    const x=829.65+i*1.15;
    box(x,-.115,1254,.64,.024,14,ivory);
  }
  // Station forecourt, bus loop and the north facade of the Rinkai line.
  const [rx,rz]=rinkai;
  box(rx,-.16,rz-46,105,.15,125,'#e0dbcb');
  for(let x=-4;x<=4;x++){
    const d=rx+x*8;
    box(d,4,rz+14,.66,8,17,ivory);
    box(d,3,rz+10,7.5,6,1,glass);
    box(d,2.1,rz+3,.28,4.2,.34,steel);
    if(Math.abs(x)<=2)for(let i=-2;i<=2;i++){
      box(d+i*1.5,.53,rz+2,.32,1.06,2.1,'#96a6a4');
      box(d+i*1.5,1.07,rz+1.4,.28,.05,.42,teal);
    }
    for(let j=0;j<9;j++){
      const h=j=>6+6*Math.sin(j*pi/9),z=rz-4+j*3.5;
      g.quad(point(d-4,h(j),z),point(d+4,h(j),z),point(d+4,h(j+1),z+3.5),point(d-4,h(j+1),z+3.5),j%4===0?'glass:#95bccc':ivory);
      beam(d,h(j)-.17,z,d,h(j+1)-.17,z+3.5,.24,steel);
    }
  }
  sign('りんかい線   国際展示場駅   R03',rx,5.9,rz-4.1,27,2.2,pi,navy);
  box(rx,4.52,rz-4,68,.33,1,teal);
  for(let i=0;i<3;i++){
    const u=878+i*21;
    box(u,-.07,1329,16,.12,49,'#87969c');
    box(u,1.32,1329,3.2,2.74,11.6,ivory);
    box(u,1.9,1329,3.31,1.24,11.69,dark);
    box(u,.98,1329,3.4,.4,11.72,teal);
    box(u+4,3.5,1329,3.9,.23,35,'#a4bec4');
    for(let n=-2;n<=2;n++)box(u+4,1.74,1329+n*8,.19,3.48,.19,steel);
  }
  // Elevated Yurikamome station boxes and a silver train on the platform.
  for(const isU11 of [true,false]){
    const [x,z]=isU11?sight:ariake;
    const f=kit.frame('rail',x,z,isU11?0:pi/2),blue=isU11?'#15629a':'#2874a2';
    f.layer(2);
    const name=isU11?'U11  東京ビッグサイト':'U12   有明   Ariake';
    f.box(0,6.48,0,71,1.04,19,'#bdc6c7');
    f.box(0,12.17,0,82,1.1,19,'#b3bfc6');
    f.box(0,19.44,0,87,.52,20,ivory);
    for(const s of [-1,1]){
      f.box(0,16,s*8.9,81,6.5,.15,'glass:#799aaa');
      f.box(0,13.45,s*9.3,82,.62,.6,blue);
      f.box(0,8.8,s*8.84,28,3.35,.16,'glass:#7194af');
      f.sign(name,0,15.47,s*9.35,18,2.35,s>0?0:pi,blue);
      f.sign(name,s*35.55,10.45,0,11,1.27,s*pi/2,blue);
      f.sign(isU11?'出口　↑　東京ビッグサイト':'出口　↑　国際展示場駅',s*35.48,10.45,0,11,1.27,-s*pi/2,dark);
      f.box(0,7.05,s*4.05,69,.05,.45,yellow);
      for(let i=-4;i<=4;i++)f.box(i*8,11.3,s*4.3,4,.1,.3,ivory);
      for(let i=-5;i<=5;i++)f.box(i*8,16,s*9,.35,6.6,.66,steel);
      for(let i=-3;i<=3;i++)f.box(i*11,6,s*7,.7,12,.7,ivory);
    }
    if(isU11)for(let j=-3;j<4;j++){
      const u=10+j*8.7;
      f.box(u,15.19,2,8.46,3.12,3.15,'#e8ebeb');
      f.box(u,15.35,2,8.52,1.4,3.23,dark);
      f.box(u,14.33,2,8.51,.4,3.25,teal);
      for(let n=-3;n<=3;n++)f.box(u+n,15.39,3.63,.11,1.43,.078,steel);
    }
  }
  sign('U12  有明駅',820,4.7,ariake[1],11,1.56,pi/2);
  // Ground-level stairs by Ariake Station, above the east access road.
  g.layer(1);
  box(831,-.08,1343,13,.15,49,tile);
  for(let i=0;i<40;i++)box(826,i*.175,1338+i*.35,4,.2,.37,steel);
  g.ramp(point(826,0,1338),point(826,7,1352),3.7);
  for(const x of [824,828])beam(x,1,1338,x,8,1352,.13,dark);
  box(821,6.6,1355,15,.8,7,tile);
  box(831,4.6,1332,8,.32,22,ivory);
  for(const x of [828,835])for(const z of [1322,1333,1342])box(x,2.3,z,.24,4.7,.24,steel);
  sign('↑   東地区　 |　国際展示場駅',831,3.35,1322,7.2,1.1);
  // Yagura Bridge approach. The shallow ramp ascends to the venue deck.
  function incline([x,z],[u,v],width){
    const a=Math.atan2(u-x,v-z),d=Math.hypot(x-u,z-v);
    const f=kit.frame('citylink',(x+u)/2,(z+v)/2,a),w=width*m;
    f.layer(2);
    f.ramp([0,0,-d*m/2],[0,7,d*m/2],w);
    for(let i=0;i<70;i++)f.box(0,7*(i+.5)/70-.27,d*m*((i+.5)/70-.5),w,.54,d*m/70+.03,tile);
    for(const s of [-1,1]){
      const edge=(t,h)=>[s*(w/2-.14),h+7*t,d*m*(t-.5)];
      f.beam(edge(0,1),edge(1,1),.12,steel);
      for(let i=0;i<=30;i++)f.beam(edge(i/30,0),edge(i/30,1),.08,steel);
    }
  }
  incline([1059,1108],[1059,1038],17);
  incline([1139,1014],[1169,984],7);
  g.layer(2);
  seg([1198,1013],[1230,1010],8,6.6,.79,tile);
  sign('やぐら橋   |   BIG SIGHT',1059,11,1035,12,1.15);
  box(1059,10.97,1034.8,24,.29,.36,dark);
  for(const x of [1047,1071]){
    box(x,7.7,1035,1.1,15.7,1.1,dark);
    box(x,7.7,976,1.1,15.7,1.1,dark);
    for(let i=0;i<=10;i++){
      const z=976+i*5.9;
      const h=15-(5-Math.abs(i-5))*(5+Math.abs(i-5))*.235;
      beam(x,h,z,x,7.1,z,.102,steel);
      if(i<10)beam(x,h,z,x,15-(5-Math.abs(i-4))*(5+Math.abs(i-4))*.235,z+5.9,.18,dark);
    }
  }
  // The Promenade has a continuous light canopy, stone paving, bollards
  // and an avenue of tree pits. Leave the middle of the path clear.
  g.layer(1);
  box(1057,-.125,1250,101,.2,291,'#d6d5c5');
  for(let i=0;i<=36;i++){
    const z=1104+i*8;
    box(1056,-.019,z,96,.018,.085,'#999d96');
    if(i%2)continue;
    for(const x of [1009,1081]){
      g.column(x*m,2.05,z*m,.2,4.2,'#977865',7);
      g.column(x*m,4.51,z*m,2.54,2.42,['#648d71','#94a571','#bd9a6c'][i%3],8);
      box(x,.18,z,4,.45,4,'#a9b1a6');
    }
    box(1068,2.72,z,.16,5.5,.16,steel);box(1068,5.55,z,.8,.22,.8,ivory);
    if(i%4===0)sign('C109',1068,3.74,z+.18,1.55,1.35,0,teal);
  }
  for(let i=-7;i<=7;i++)box(1056+i*6,-.018,1250,.1,.022,288,'#a7a79d');
  for(const [a,b] of [[[951,1381],[1008,1381]],[[1008,1381],[1025,1362]],[[1025,1362],[1025,1218]],[[1025,1218],[1038,1205]],[[1038,1205],[1038,1145]],[[1038,1145],[1059,1124]]]){
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(len/6);
    const f=kit.frame('promenade',(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[0]-a[0],b[1]-a[1]));
    f.layer(1);
    f.box(0,-.02,0,9,.04,len*m,'#ddc4ab');
    for(let i=0;i<n;i++){
      const z=len*m*((i+.5)/n-.5);
      for(const s of [-1,1]){
        f.box(3.45*s,2.01,z,.14,4,.14,ivory);
        f.beam([3.45*s,3,z],[1.7*s,3.96,z],.14,ivory);
        f.box(s*3.42,4,z,.26,.4,len*m/n,steel);
      }
      f.box(0,4.15,z,7.6,.17,len*m/n,i%3?'#f3f1eb':'glass:#b1ddeb');
      f.box(0,3.91,z,7.4,.19,.18,ivory);
      f.box(0,3.81,z,2.35,.05,.21,'#fff5cc');
    }
    f.box(1.9,.014,0,.38,.025,len*m,yellow);
  }
  for(const [x,z,text,ang,base] of [[951,1384,'↑ 東地区     西・南地区 →',0,0],[1025,1352,'↑ 東京ビッグサイト',0,0],[1038,1172,'東京ビッグサイト  ↑',0,0],[830,1283,'東地区   ↑',0,0],[830,1024,'← 東地区',0,0],[689,1024,'↑  東駐車場',pi/2,0],[394,1024,'↑  東７・８',pi/2,0],[1187,1002,'↑ 東京ビッグサイト',pi/4,7],[1059,957,'↑ エントランス',0,7]]){
    const p=kit.frame('citysign',x,z,ang);p.layer(base?2:1);
    for(const s of [-1,1])p.box(s*3.3,base+1.96,0,.13,3.94,.13,dark);
    p.box(0,base+3.6,0,6.9,1.05,.16,dark);
    p.sign(text,0,base+3.61,.11,6.78,.98,0,text.startsWith('東')?'#445299':navy);
  }
  // Street trees, lamps and pedestrians' side of the east approach.
  for(const [a,b] of [[[830,1345],[830,1024]],[[830,1291],[951,1291]],[[951,1291],[951,1380]],[[830,1024],[306,1024]],[[830,1024],[1128,1024]]]){
    seg(a,b,7,-.10,.09,'#c5c3b9');
    const u=b[0]-a[0],v=b[1]-a[1],n=Math.floor(Math.hypot(u,v)/23);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a[0]+u*t+(v?4:0),z=a[1]+v*t+(u?-4:0);
      box(x,2.8,z,.13,6,.13,steel);
      box(x,5.8,z,1,.2,.88,ivory);
      box(x,4,z,.93,1.73,.13,i%2?teal:navy);
    }
  }
  // The east approach is a long tree-lined avenue. Mark the approach
  // to the parking apron without drawing or forecasting queue lanes.
  g.layer(1);
  for(let x=317;x<789;x+=8){
    box(x, .31,1020.53,.12,.91,.13,steel);
    box(x+4,.68,1020.53,8,.13,.12,ivory);
    box(x+4,.32,1020.53,8,.075,.09,steel);
    if(x%24===5)box(x,1.91,1020.47,.14,3.45,.16,steel);
  }
  for(const x of [285,395,608,752]){
    box(x,2.15,1027.4,.15,4.65,.19,dark);
    sign('東地区  /  EAST',x,3.34,1027,3.5,.86,pi/2,navy);
  }
  for(let i=0;i<3;i++){
    const x=278+i*9,z=870;
    for(const s of [-1,1]){
      for(const t of [-1,1])box(x+s*4,1.29,z+t*2.25,.1,2.98,.1,steel);
      g.quad(point(x-4.3,2.8,z+s*2.5),point(x+4.3,2.8,z+s*2.5),point(x+4.3,4.2,z),point(x-4.3,4.2,z),ivory);
    }
    box(x,2.54,z+2.5,8.6,.5,.077,navy);
    sign('東地区   |   EAST',x,2.54,z+2.58,5.6,.46);
    for(const s of [-1,1])box(x+s*2,.41,z+1.82,3.71,.92,.72,'#cdd6dc');
  }
  for(let i=0;i<6;i++){
    const x=840+i*5.4;
    box(x,.04,1287,2,.31,1.65,steel);
    g.column(x*m,2.18,1287*m,.17,4.29,'#826e5c');
    g.column(x*m,4.99,1287*m,1.67,3.3,'#86a57b');
  }
  // Stepped paving and grille beneath the R03 canopy.
  box(rx,5.2,rz+1,71,.35,10,steel);
  for(let i=0;i<28;i++)box(rx+i*2.55-34.5,4.97,rz+1,.15,.2,9.6,ivory);
  sign('R03    国際展示場駅',rx,3.7,rz+1,15,1.5,pi,navy);
  sign('出口　↑　東京ビッグサイト',rx,3.7,rz+.93,15,1.5,0,dark);
  for(let i=-3;i<=3;i++){
    box(rx+(i+.5)*2.47,.46,rz-1.14,.41,1.06,2.83,steel);
    box(rx+(i+.5)*2.47,1,rz-2.05,.39,.09,.73,teal);
  }
}
