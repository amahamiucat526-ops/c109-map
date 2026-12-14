import {garden,vehicle} from './streetscape.js';
import {pitch as m} from './architecture.js';
import {rinkai,sight,ariake,u11Bridge} from './approach.js';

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
  const {tree,bush}=garden(g);
  function hotel(name,x,z,w,d,fl,col){
    const h=fl*3.62;
    const office=[908,1140,1328,1496,920,1280].includes(x);
    const tints=office?['#274654','#497184','#517f8c','#385866','#517483']:['#314957','#39525c','#546570','#556977','#66808c'];
    const frame=office?'#65818c':col;
    const pane=office?'glass:#85b5c5':'glass:#95afbb';
    const roof=office?'#b9cbd0':'#b5b7b4';
    box(x,h/2,z,w,h,d,col);
    box(x,h+.28,z,w+.7,.56,d+.7,roof);
    box(x,h+2,z,.41*w,4,.41*d,steel);
    box(x,h+4,z,.42*w,.3,.43*d,ivory);
    for(const s of [-1,1]){
      box(x+s*w*.493,h+.85,z,.24,.83,d,ivory);
      box(x,h+.85,z+s*d*.493,w,.83,.25,ivory);
      box(x,h+2.5,z+s*.209*d,w*.34,1.9,.2,dark);
      for(let i=0;i<3;i++)box(x,h+1.95+i*.61,z+s*.214*d,w*.35,.17,.28,roof);
      for(let i=0;i<3;i++){
        const u=x+s*w*.31,v=z+(i-1)*Math.min(d*.17,8);
        box(u,h+1.48,v,4.4,2,3.9,'#d9dedd');
        g.column(u*m,h+2.5,v*m,1.21,.19,'#556977',8);
      }
    }
    if(office){
      box(x,h+7,z,.31,6,.31,dark);
      box(x,h+11,z,.12,5,.12,ivory);
    }
    // Vary blinds independently behind a continuous reflective curtain wall.
    for(let side=0;side<4;side++){
      const a=side*pi/2;
      const span=(side%2?d:w)*m-.82,edge=(side%2?w:d)*m/2;
      const n=Math.floor(span/(name?3.18:5.8)),step=span/n;
      const f=kit.frame('ariake',x,z,a);
      const sheet=(left,right,low,top,offset,c)=>{
        const v=edge+offset;
        f.quad([left,low,v],[right,low,v],[right,top,v],[left,top,v],c);
      };
      sheet(-span/2,span/2,.14,3.54,.08,'#344e58');
      const sill=office?.31:.56;
      for(let j=1;j<fl;j++){
        const low=j*3.62+sill,top=(j+1)*3.62-sill;
        if(office)sheet(-span/2,span/2,low-.48,low,.1,'#284552');
        for(let i=0;i<n;i++){
          const key=(x*37+z*23+side*89+j*71+i*101+i*j*73)%997;
          const u=-span/2+i*step;
          const tone=key%26===0?'#eddaac':tints[(key+i*i+Math.floor(j/5))%5];
          sheet(u,u+step,low,top,.15,tone);
          if(name&&key%8===1)sheet(u,u+step,top-.35-(key%6)*.27,top,.17,'#acb3b1');
        }
        if(office||j%5===0)f.box(0,low-.12,edge+.17,span,.14,.34,office?'#8ca0a6':ivory);
      }
      if(name)sheet(-span/2,span/2,3.64,h-.12,.22,pane);
      for(let i=0;i<=n;i++){
        const u=-span/2+i*step;
        const main=i%(office?7:5)===0;
        f.box(u,h*.5+.11,edge+.21,main?.43:office?.13:.31,h+.2,main?.68:.29,main&&office?ivory:frame);
        if(name)f.box(u+step*.5,1.83,edge+.14,.1,3.61,.22,steel);
      }
      if(!name)continue;
      const entrance=Math.min(28,span*.71);
      f.box(0,3.76,edge+1.49,entrance,.26,3.18,steel);
      f.box(0,3.71,edge+3.12,entrance,.33,.14,ivory);
      for(const s of [-1,1]){
        f.box(s*(entrance/2-.39),1.78,edge+2.69,.18,3.72,.19,steel);
        f.box(s*1.16,1.41,edge+.63,2.22,2.79,.12,'glass:#c5e0e7');
        f.box(s*2.3,1.47,edge+.63,.12,2.91,.21,ivory);
      }
      f.sign(name,0,3.11,edge+.68,8.1,.56,0,dark);
      f.sign(name,0,h-2,edge+.66,Math.min(27,span*.86),3.45,0,dark);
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
  const glow=(...args)=>{g.layer(1,'glow');box(...args);g.layer(1)};
  function pavers(surface,width,len,height,pitch=1){
    const shades=['#d2cbbf','#cec7bc','#d9d1be','#dcd6ca','#d5cebf','#c6c0b5'];
    const nx=Math.round(width/pitch),nz=Math.round(len/pitch);
    const tw=width/nx,td=len/nz;
    for(let zi=0;zi<nz;zi++){
      for(let xi=0;xi<nx;xi++){
        const x=tw*xi-width/2,z=td*zi-len/2;
        const u=x+tw-.017,v=z+td-.017;
        const border=xi===1||xi===nx-2||zi%9===0;
        const c=border?'#afa99d':shades[(xi*23+zi*17+xi*zi*7+xi*zi*zi)%6];
        surface.quad([x,height,z],[x,height,v],[u,height,v],[u,height,z],c);
      }
    }
  }
  function lamp(x,z,side=1,level=0){
    const pole='#4c636c';
    box(x,level+.28,z,.23,.85,.23,pole);
    box(x,level+2.64,z,.129,5.22,.129,pole);
    box(x+.48*side,level+5.26,z,1.53,.124,.23,pole);
    glow(x+.81*side,level+5.18,z,.83,.055,.21,'#fff3da');
    beam(x,level+4.54,z,x+.78*side,level+5.22,z,.063,pole);
  }
  function post(x,z,s,city,color){
    box(x,2.34,z,.11,4.96,.11,steel);
    for(const y of [2.32,4.66])box(x+s*.5,y,z,1.21,.073,.091,dark);
    box(x+s*.53,3.49,z,.94,2.31,.049,color);
    for(const k of [-1,1]){
      sign(city,x+s*.53,4.14,z+k*.037,.84,.42,k===1?0:pi,color);
      sign('C109',x+s*.53,3.58,z+k*.037,.79,.31,k===1?0:pi,color);
    }
    for(let i=0;i<4;i++)box(x+s*.53,2.51+i*.17,z,.89,.083,.061,i%2?yellow:ivory);
  }
  // R03, from the gates to the promenade junction. Keep the centre clear.
  const pavement=kit.frame('ariake',951,1402);
  box(951,-.077,1402,18,.032,39,'#8b8c85');
  pavers(pavement,18*m,39*m,-.058,.86);
  for(let x=906;x<=1004;x+=4)box(x,-.084,1375,.06,.026,111,'#9d9f99');
  for(let z=1320;z<=1422;z+=4)box(954,-.082,z,98,.028,.065,'#acac9d');
  for(const s of [-1,1]){
    box(951+s*3,-.046,1400,.52,.042,41,'#dfa636');
    for(let j=-1;j<=1;j++)box(951+s*3+j*.118,-.018,1400,.058,.019,41,yellow);
    for(let i=0;i<4;i++){
      const x=951+s*9,z=1390+i*6;
      box(x,.15,z,1.24,.55,4.35,'#a5a8a2');
      for(let j=-3;j<=3;j++)box(x+j*.182,.469,z,.161,.09,4.47,j%2?'#ac7754':'#c58e60');
      for(const k of [-1,1])box(x,.42,z+k*1.69,1.3,.18,.1,dark);
      box(x+3*s,.18,z,2.66,.61,4.56,tile);
      box(x+3*s,.487,z,2.39,.04,4.31,'#635746');
      for(let j=-1;j<=1;j++){
        for(const k of [-1,1])bush(x+3*s+.47*k,z+j*1.23,.74,.81);
      }
      tree(x+3*s,z,2.89,true,.47);
      if(i%2)lamp(x-s*1.36,z,-s);
    }
    for(let i=0;i<6;i++){
      const x=951+6.58*s,z=1391+i*4.65;
      g.column(x*m,.32,z*m,.11,.82,'#62767c',8);
      g.column(x*m,.69,z*m,.112,.066,ivory,8);
    }
    for(let i=0;i<3;i++)post(951+s*5.86,1412-i*11,-s,s<0?'東地区':'西・南',s<0?navy:teal);
    for(let j=0;j<5;j++){
      const x=951+s*7.3,z=1371-j*15;
      box(x,.08,z,3.22,.43,5.43,tile);
      tree(x,z,3.15,true,.19);
      for(const k of [-1,1])bush(x,z+1.43*k,1.03,.5);
    }
    for(let i=0;i<5;i++){
      const x=969+i*8.14,z=1381+s*7.5;
      tree(x,z,3.44,true);
      if(i%2===0)lamp(x,z);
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
    vehicle(kit,u,1329,0,ivory,true,-.01);
    for(const k of [-1,1])box(u+1.82*k,.006,1329,.1,.018,38,ivory);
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
    // Service ceiling, backlit strips and glass balustrades on the concourse.
    pavers(f,68,16.74,7.012,1.16);
    f.box(0,11.54,0,71,.11,16.9,'#aab6ba');
    for(let j=-11;j<=11;j++)f.box(0,11.44,j*.72,71,.13,.078,ivory);
    for(let i=-5;i<=5;i++){
      const u=i*6.7;
      f.box(u,11.27,0,.39,.28,17.83,steel);
      for(const s of [-1,1]){
        f.box(u,8.81,s*6.17,.58,3.76,.58,'#e0e1d8');
        f.box(u,7.38,s*6.17,.64,.72,.64,dark);
        f.box(u,9.67,s*6.17,.64,.44,.64,blue);
        f.sign(isU11?'U11':'U12',u,9.67,s*5.83,.48,.28,s>0?pi:0,blue);
        f.box(u,11.26,s*2.85,5.87,.18,.37,dark);
        f.layer(2,'glow');
        for(const k of [-1,1])f.box(u,11.14,s*2.85+k*.103,5.7,.066,.073,'#fff5e7');
        f.layer(2);
        f.box(u,7.61,s*8.42,6.6,1.05,.04,'glass:#80a0ab');
        f.box(u,8.17,s*8.42,6.8,.095,.11,steel);
        f.box(u,7.56,s*8.42,.084,1.14,.11,steel);
      }
    }
    for(const s of [-1,1]){
      for(let i=-8;i<=8;i++)f.box(s*34.6,16.21,i,.28,5.86,.093,steel);
      for(let i=-19;i<=19;i++){
        f.box(i*2,16.55,s*8.99,.077,5.39,.13,steel);
        f.box(i*2,18.88,s*9.31,1.86,.13,.66,ivory);
      }
      for(const y of [14.36,17.59,18.41])f.box(0,y,s*9,81,.11,.24,steel);
      f.box(0,7.032,s*1.14,69,.02,.39,'#e3ad39');
      for(let i=-1;i<=1;i++)f.box(0,7.051,s*1.14+i*.11,69,.024,.052,yellow);
      f.box(-10.1,10.68,s*2.56,.054,1.13,.054,dark);
    }
    f.box(-10.1,10.01,0,.22,1.03,5.92,dark);
    f.sign('↑ 出口  Exit',-9.969,10.01,-1.82,2.16,.94,pi/2,yellow,'#1c2731');
    f.sign(isU11?'東京ビッグサイト':'国際展示場駅',-9.969,10.18,1.09,3.52,.54,pi/2,dark);
    f.sign(isU11?'Tokyo Big Sight':'Kokusai-tenjijo',-9.969,9.76,1.09,3.52,.28,pi/2,dark);
    f.sign(name,-10.23,10.01,0,5.88,.98,-pi/2,blue);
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
  // Keep the canopy and its frame on the platform side of the stair rail.
  // The original one-metre overhang crossed the uphill flight at head height.
  const canopyCentre=831.5,canopyWidth=7;
  box(canopyCentre,4.6,1332,canopyWidth,.32,22,ivory);
  for(const x of [828,835])for(const z of [1322,1333,1342])box(x,2.3,z,.24,4.7,.24,steel);
  sign('↑   東地区　 |　国際展示場駅',831,3.35,1322,7.2,1.1);
  pavers(kit.frame('ariake',830.5,1335),11.27,30,.007,.8);
  for(const s of [-1,1]){
    box(830+1.13*s,.027,1333,.37,.025,28,'#dfaa27');
    for(let i=-1;i<=1;i++)box(830+1.13*s+i*.112,.047,1333,.049,.019,28,yellow);
    box(canopyCentre+s*(canopyWidth/2-.13),4.35,1332,.26,.48,22,steel);
    box(831+s*2.2,3.92,1338,.059,1,.06,steel);
  }
  for(let i=0;i<7;i++){
    const z=1322+3.4*i;
    box(canopyCentre,4.22,z,canopyWidth-.02,.24,.26,'#899da4');
    box(835,1.98,z,.4,4.2,.41,ivory);
    box(835,2.86,z,.42,.37,.43,navy);
    box(835,.31,z,.47,.63,.47,dark);
    if(i<6){
      box(835,1.26,z+1.7,.19,2.43,3.34,'glass:#7b9daa');
      box(835,.25,z+1.7,.225,.51,3.39,steel);
      box(835,2.56,z+1.7,.23,.17,3.39,steel);
      box(835,1.2,z+1.7,.22,.09,3.39,ivory);
      glow(830,4.05,z+.39,2.42,.08,.19,'#fafff9');
      for(const s of [-1,1])beam(canopyCentre+s*3.08,3.06,z,canopyCentre+s*1.63,4.29,z,.087,steel);
    }
  }
  for(let i=0;i<12;i++)box(canopyCentre+(i-5.5)*.54,4.41,1332,.064,.12,21.6,ivory);
  box(831,3.42,1338,5.2,.82,.14,dark);
  sign('U12',829.01,3.42,1338.09,1.07,.71,0,navy);
  sign('↑ 出口  Exit',831.59,3.42,1338.09,3.6,.71,0,yellow,'#18242a');
  sign('U12　有明駅　Ariake',831,3.42,1337.91,4.88,.76,pi,navy);
  for(let i=0;i<9;i++){
    const z=1317-11*i;
    if(Math.abs(z-1291)<7||Math.abs(z-1254)<9)continue;
    box(836,.12,z,2.61,.46,5.37,'#bbbbb5');
    tree(836,z,2.66,true,.34);
    for(const k of [-1,1])bush(836,z+k*1.51,.95,.56);
    lamp(825,z);
  }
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
  incline(u11Bridge.foot,u11Bridge.landing,u11Bridge.rampWidth);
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
      // Break the tree pits at the covered turn and park crossing.
      if((x===1009&&z===1376)||(x===1081&&z===1168))continue;
      tree(x,z,3.55,true,.29);
      box(x,.18,z,4,.45,4,'#a9b1a6');
      for(const s of [-1,1])bush(x,z+s,1,.64);
    }
    lamp(1068,z,-1);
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
      f.layer(1,'glow');
      f.box(0,3.78,z,2.35,.05,.21,'#fff5cc');
      f.layer(1);
      for(const s of [-1,1]){
        f.box(3.45*s,.24,z,.22,.47,.24,steel);
        f.box(3.45*s,2.03,z,.16,.31,.16,teal);
        f.box(1.68*s,3.98,z,.13,.13,len*m/n,ivory);
      }
    }
    f.box(1.9,.014,0,.38,.025,len*m,yellow);
  }
  for(const [x,z,text,ang,base] of [[951,1384,'↑ 東地区     西・南地区 →',0,0],[1025,1352,'↑ 東京ビッグサイト',0,0],[1038,1172,'東京ビッグサイト  ↑',0,0],[830,1283,'東地区   ↑',0,0],[830,1031,'← 東地区',0,0],[689,1024,'↑  東駐車場',pi/2,0],[394,1024,'↑  東７・８',pi/2,0],[1187,1002,'↑ 東京ビッグサイト',pi/4,7],[1059,957,'↑ エントランス',0,7]]){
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
    tree(x,1287,2.31,true,.17);
  }
  // Stepped paving and grille beneath the R03 canopy.
  box(rx,5.2,rz+1,71,.35,10,steel);
  for(let i=0;i<28;i++)box(rx+i*2.55-34.5,4.97,rz+1,.15,.2,9.6,ivory);
  sign('R03    国際展示場駅',rx,3.7,rz+1,15,1.5,pi,navy);
  sign('出口　↑　東京ビッグサイト',rx,3.7,rz+.93,15,1.5,0,dark);
  for(let i=-3;i<=3;i++){
    const x=rx+(i+.5)*2.47;
    box(x,.46,rz-1.14,.41,1.06,2.83,steel);
    box(x,.78,rz-1.14,.43,.19,2.89,teal);
    box(x,1,rz-1.14,.399,.11,2.82,'#34404c');
    box(x,1.05,rz-2.05,.39,.09,.73,teal);
    box(x,1.08,rz-.37,.316,.06,.52,'#283745');
    glow(x,1.119,rz-.37,.18,.023,.18,'#46dee2');
    sign('↑',x,.74,rz+.32,.33,.34,0,'#0e6448');
  }
}
