// Ground drawing registered to the same exhibition-floor plan as the buildings.
// The road edges use the venue's overall / terminal plans and GSI aerial views.
// Planting, parked vehicles and distant context are illustrative.
import {garden,vehicle} from './streetscape.js';
import {pitch} from './architecture.js';

export function buildGrounds(kit){
  const g=kit.frame('grounds',0,0);
  const m=pitch, pi=Math.PI;
  const pavement='#dedfd9', plaza='#eae7dc', concrete='#c7d0d0', steel='#8a9ea5';
  const lane='#777f82',sidewalk='#e1ddd5',chalk='#fffdf0',grass='#9fa977';
  const box=(x,y,z,w,h,d,c,a=0)=>g.box(x*m,y,z*m,w*m,h,d*m,c,a);
  const slab=(points,h,t,c)=>g.slab(points.map(([u,v])=>[u*m,v*m]),h,t,c);
  const at=(x,y,z)=>[x*m,y,z*m];
  const area=(x,z,w,d,y,c)=>g.quad(
    at(x-w/2,y,z-d/2),at(x+w/2,y,z-d/2),at(x+w/2,y,z+d/2),at(x-w/2,y,z+d/2),c);
  const span=([x,z],[u,v],width,y,c,dy=.025,overlap=0)=>{
    const length=Math.hypot(u-x,v-z),a=-Math.atan2(v-z,u-x);
    box((x+u)/2,y-dy*.5,(z+v)/2,length+overlap,dy,width,c,a);
  };
  const segments=(ps,fn)=>ps.slice(1).forEach((b,i)=>fn(ps[i],b,i));
  const line=(ps,width,y,c,dy=.025)=>segments(ps,(a,b)=>span(a,b,width,y,c,dy,width*.22));
  let seed=109;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);

  g.layer(0,'ground');
  // Reclaimed land, ferry slip and the opposite bank of the canal.
  const pier=[[55,1107],[271,722],[448,611],[501,477],[617,67],[1185,-212],[1219,-212],[1228,932],[1664,935],[1687,851],[1798,851],[1789,1011],[1764,1143]];
  const farBank=[[1548,-1820],[1562,832],[3700,815],[3700,-1900]];
  area(800,600,6700,6700,-2.75,'#9acdd4');
  slab([[-2200,3280],[-2170,2161],...pier,[1884,1191],[3750,1180],[3750,3290]],-.32,2.66,pavement);
  slab(farBank,-.32,2.66,'#d8e0d9');
  for(const edge of [pier,farBank]){
    line(edge,13,-2.68,'#b4dee0');
    line(edge,6.4,-2.56,'#cbe3df');
    line(edge,1.9,-.19,steel,2.55);
    line(edge,.9,-.13,sidewalk);
  }
  for(let n=0;n<260;n++){
    const wide=n%2===0,x=wide?1236+rand()*311:74+rand()*330;
    const z=wide?42+rand()*817:328+rand()*265;
    box(x,-2.707,z,3+rand()*19,.026,.18+rand()*.53,n%3?'#afd8da':'#d2e7e4',-.14);
  }
  // Paved service yards and passenger zones. Keep ground under the 1F datum.
  slab([[239,972],[421,685],[489,667],[797,669],[813,696],[815,812],[763,950],[751,977],[239,977]],-.288,.05,'#e9e8e2');
  slab([[865,905],[900,755],[920,555],[1056,553],[1055,303],[1189,303],[1190,901],[1151,939],[926,939]],-.284,.05,'#e6e5dd');
  slab([[842,964],[902,887],[954,874],[1094,849],[1189,938],[1189,992],[842,992]],-.278,.05,plaza);
  area(1079,1182,101,348,-.287,'#e7e4d8');
  area(621,1117,258,162,-.275,'#aeb580');
  // Venue loop, outer avenue, terminal loops, back-of-house access.
  const roads=[
    [23,[[108,1007],[852,1007],[1199,1007],[1770,1007]]],
    [19,[[813,1950],[813,983],[815,936],[831,894],[871,813],[885,771],[885,641],[885,214]]],
    [13,[[1199,1007],[1201,947],[1204,736],[1202,501],[1197,149],[1199,-60]]],
    [14,[[235,1007],[249,941],[419,682],[466,645],[842,645],[884,657]]],
    [10,[[418,979],[422,856],[435,792],[460,700],[473,659]]],
    [9,[[251,968],[252,976],[263,982],[744,982],[761,969],[761,876],[817,789],[825,762],[825,685],[811,674],[505,674],[486,686],[481,773],[468,792],[437,862],[437,960],[452,980]]],
    [8,[[797,996],[798,911],[806,878],[849,795],[860,758],[859,678],[832,657],[543,657]]],
    [9,[[884,611],[915,588],[937,574],[1045,574],[1048,547],[1045,318],[1057,293],[1177,293],[1198,306]]],
    [8,[[939,577],[939,746],[923,777],[885,812]]],
    [10,[[1196,832],[1195,866],[1176,879],[1015,879],[999,886],[999,929],[1012,945],[1166,945],[1186,930],[1186,887],[1196,875]]],
    [9,[[1092,1007],[1090,944],[1090,882]]],
    [10,[[1117,944],[1117,886],[1159,886],[1167,897],[1167,933],[1152,945]]],
    [8,[[854,953],[884,917],[924,917],[947,934],[962,943],[998,943]]],
    [11,[[886,207],[839,178],[671,177],[604,215],[527,484],[483,604],[503,634],[808,634],[889,609]]],
    [10,[[515,482],[758,540],[884,540]]],
    [9,[[564,351],[737,402],[885,404]]],
    [8,[[364,1251],[390,1115],[430,1008]]],
    [13,[[90,1254],[1661,1254]]],
    [10,[[1226,1007],[1227,1457]]],
    [12,[[772,1007],[772,1261]]]
  ];
  for(const [w,ps] of roads)line(ps,w+4.25,-.256,sidewalk);
  for(const [w,ps] of roads)line(ps,w,-.22,w>=13?lane:'#9ba2a2');
  for(const [w,ps] of roads){
    if(w<9)continue;
    segments(ps,([x,z],[u,v])=>{
      const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
      const tx=dx/len,tz=dz/len;
      if(w>=13)for(const k of [-1,1]){
        const ox=tz*k*(w/2-.68),oz=-tx*k*(w/2-.68);
        span([x+ox,z+oz],[u+ox,v+oz],.17,-.175,chalk);
      }
      for(let d=2;d<len-2;d+=11)box(x+tx*d,-.169,z+tz*d,3.85,.018,.21,chalk,-Math.atan2(dz,dx));
    });
  }
  for(const [x,z,w,a] of [[1175,1007,21,0],[839,1007,21,0],[789,1007,21,0],[1199,983,17,pi/2],[1199,890,11,pi/2],[817,822,13,pi/2],[427,815,12,pi/2],[430,1007,21,0]]){
    for(let n=-3;n<=3;n++)box(x+n*Math.cos(a),-.151,z-n*Math.sin(a),.54,.02,w,chalk,a);
  }
  // Split the broad avenues into lanes. Blacktop and paint are separate
  // from the traffic so that road junctions can stay clear of parked cars.
  const cars=['#f9f9f6','#dbdddb','#516571','#e9e5db','#233952','#b14438','#446478','#303b3d'];
  for(const [x,z,vertical,extent,start,end] of [
    [0,1007,false,23,136,1650],[813,0,true,19,1048,1657],[0,1254,false,13,236,1540]
  ]){
    const pt=(d,o)=>vertical?[x+o,d]:[d,z+o];
    const stripe=(d,e,o,k,c)=>span(pt(d,o),pt(e,o),k,-.146,c);
    const occupied=d=>vertical?Math.abs(d-1254)<16||Math.abs(d-1345)<49:
      (z===1254&&d>1000&&d<1115)||[235,430,772,813,839,1090,1199,1226].some(t=>Math.abs(d-t)<12);
    for(const s of [-1,1]){
      stripe(start,end,s*.33,.13,'#e6ac53');
      if(extent>=19){
        for(let d=start;d<end;d+=10)if(!occupied(d))stripe(d,d+4.9,s*extent*.25,.15,chalk);
      }
      const offset=extent*(extent>=19?.362:.244)*s;
      const orientation=vertical?(s>0?0:pi):(s>0?-pi/2:pi/2);
      for(let d=start+17;d<end;d+=101)if(!occupied(d)){
        const [a,b]=pt(d,offset),fore=[Math.sin(orientation),Math.cos(orientation)];
        const p=(u,v)=>[a+u*fore[0]+v*fore[1],b+u*fore[1]-v*fore[0]];
        span(p(-2,0),p(1,0),.24,-.121,chalk);
        for(const k of [-1,1])span(p(0,.61*k),p(1,0),.21,-.121,chalk);
      }
      for(let d=start+19;d<end;d+=44+rand()*67){
        const bus=rand()<.12,paint=bus?chalk:cars[Math.floor(rand()*cars.length)];
        if(!occupied(d))vehicle(kit,...pt(d,offset),orientation,paint,bus);
      }
    }
  }
  // Individual parking rows. Empty rows remain visible around the East gates.
  function lot(x,z,w,d,cols,rows,occupied){
    area(x+w/2,z+d/2,w,d,-.262,'#acb5b6');
    const pitch=(w-5)/cols,bay=(d-4)/rows;
    for(let i=0;i<rows;i++){
      const zz=z+2+i*bay;
      area(x+w/2,zz,w-5,.17,-.18,chalk);
      for(let j=0;j<=cols;j++){
        const xx=x+2.5+pitch*j;
        area(xx,zz+2.65,.16,5.3,-.18,chalk);
        if(j===cols||rand()>occupied)continue;
        const xc=xx+pitch*.5,zc=zz+2.75;
        const c=['#efefed','#a0adb4','#7a9299','#c2cecd'][Math.floor(rand()*4)];
        box(xc,.36,zc,1.92,1.01,4.5,c);
        box(xc,1.03,zc+.1,1.72,.47,2.73,'#7894a0');
        box(xc,1.29,zc+.12,1.69,.12,2.11,c);
      }
    }
  }
  lot(139,979,85,17,24,1,.02);
  lot(212,862,53,67,17,5,.02);
  lot(263,784,72,52,23,4,.02);
  lot(363,696,46,62,14,5,.05);
  lot(916,436,119,112,37,8,.17);
  lot(720,234,140,152,40,9,.11);
  lot(662,404,91,102,29,7,.07);
  lot(774,424,92,96,28,7,.1);
  lot(554,526,136,86,38,5,.04);
  lot(719,554,138,51,41,3,.14);
  for(const [x,z,count] of [[517,652,31],[460,963,40],[966,558,12],[974,761,9]]){
    for(let i=0;i<=count;i++)area(x+i*6,z, .17,10,-.17,chalk);
  }
  const {tree,bush}=garden(g);
  const planting=[
    [[1214,237],[1216,810],9,10],[[1215,821],[1215,904],8,10],
    [[896,583],[898,748],9,11],[[874,781],[845,852],6,10],
    [[472,621],[785,621],10,11],[[192,1027],[773,1027],8,13],
    [[340,698],[460,628],7,12],[[1002,1031],[1003,1263],12,8],
    [[1110,1035],[1111,1254],11,8],[[835.6,1037],[835.6,1245],7,12],
    [[1187,750],[1187,804],8,11],[[1054,312],[1054,514],5,13],
    [[752,1058],[727,1184],9,14],[[521,1047],[707,1047],7,11],
    [[473,1183],[725,1183],8,11],[[1294,948],[1592,948],13,11],
    [[591,253],[549,421],7,11],[[917,311],[1033,311],9,10],
    [[1179,1039],[1179,1237],9,11],[[290,983],[364,983],6,14],
    [[539,509],[682,509],7,13],[[928,950],[982,950],5,11]
  ];
  // Long, quiet strips of landscaping provide scale references without labels.
  for(const [a,b,width] of planting)span(a,b,width,-.205,grass);
  for(const [x,z,w,d] of [[968,978,146,26],[1145,966,76,23],[784,926,16,80],[1147,1083,42,51],[894,1140,72,87],[1105,190,115,42],[721,116,97,34]]){
    area(x,z,w,d,-.217,grass);
  }
  // Paths through the square and tree pits next to the glass bridge.
  for(const ps of [[[493,1146],[721,1081]],[[534,1030],[694,1200]],[[875,944],[939,883],[988,884]],[[991,965],[1003,980],[1011,999]],[[1121,950],[1158,973],[1194,977]]])
    line(ps,5,-.168,plaza);
  const circle=(x,z,r,n)=>Array.from({length:n+1},(_,i)=>[x+r*Math.sin(2*pi*i/n),z+r*Math.cos(2*pi*i/n)]);
  line(circle(617,1113,48,32),5,-.157,plaza);
  for(let n=0;n<6;n++){
    const x=896+n*17;
    area(x,978,11,18,-.189,'#9cb899');
  }
  g.layer(0);
  for(const [[x,z],[u,v],width,spacing] of planting){
    const n=Math.ceil(Math.hypot(u-x,v-z)/spacing);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const xx=x+(u-x)*t,zz=z+(v-z)*t;
      // Open the planted strip opposite the East 7 pedestrian crossing.
      if(zz===1027&&Math.abs(xx-302)<4)continue;
      const near=zz>=1000&&xx<1130;
      tree(xx,zz,Math.min(width*.41,3.4),near);
      if(near&&j%3!==1){
        for(const k of [-1,0,1])bush(xx+(z===v?k*1.38:0),zz+(z===v?0:k*1.38),.94,.24);
      }
    }
  }
  // Grove clusters around the park paths. Avoid both diagonal walks.
  for(const [x,z] of [[506,1088],[648,1056],[557,1158],[704,1142],[608,1078],[715,1076],[616,1168],[519,1175]]){
    for(let i=0;i<6;i++){
      const a=rand()*pi*2,r=rand()*13;
      tree(x+r*Math.cos(a),z+r*Math.sin(a),2.9+rand()*1.7);
    }
  }
  for(const [x,z,w,d,n] of [[969,979,128,21,13],[1156,965,36,14,7],[724,119,107,28,11],[623,1118,169,112,16],[1139,1089,33,39,9]])
    for(let i=0;i<n;i++)tree(x+(rand()-.5)*w,z+(rand()-.5)*d,2.75);
  // Promenade seating, terminal shade shelters and bollard lighting.
  for(const [x,z,dx,dz,n] of [[908,962,17,0,6],[1220,340,0,35,15],[921,755,37,0,6],[478,991,34,0,8]]){
    for(let j=0;j<n;j++){
      const u=x+j*dx,v=z+j*dz;
      box(u,2.2,v,.15,4.7,.15,steel);
      box(u,4.65,v,1.13,.19,.87,sidewalk);
      box(u,4.83,v,1.18,.13,.89,steel);
      if(j%2)continue;
      box(u+1.35,.49,v+2,3,.15,.91,'#c3a582');
      box(u+1.35,.93,v+2.44,3,.75,.11,'#c3a582');
      for(const s of [-1,1])box(u+1.35+s,.09,v+2,.22,.82,.76,steel);
    }
  }
  for(const [x,z,dx,dz] of [[836,693,0,10],[780,901,0,9.4],[1024,963,9,0]]){
    for(let j=0;j<5;j++){
      const a=x+dx*j,b=z+dz*j;
      box(a,1.61,b,.4,3.84,.4,steel);
      box(a,3.56,b,dx?dx:5,.29,dz?dz:5,sidewalk);
      box(a,3.76,b,dx?dx-.4:4.4,.16,dz?dz-.4:4.4,'#98b4c0');
    }
  }

  // Ferry landing below the conference wing. Covered access ends at the pier.
  box(1241,.24,892,37,1.1,14.6,concrete);
  box(1258,.02,892,14,1.2,73,'#c8d1d4');
  box(1258,4,892,13.8,.39,43,sidewalk);
  box(1268,-1.32,892,6.6,1,69,steel);
  for(let j=-3;j<=3;j++){
    box(1269,-1.25,892+10*j,.8,4,.84,'#586e77');
    if(j===-3||j===3)continue;
    for(const s of [-1,1])box(1258+s*6,2.19,892+j*10,.39,3.37,.39,steel);
  }

  // Yurikamome guideway rounded around the junction. Keep it separate from
  // the pedestrian links crossing underneath. No stations or case-specific pins.
  const track=[[811,2340],[811,1165],[811,1115]];
  for(let i=1;i<=12;i++){
    const a=i*pi/24;
    track.push([916-105*Math.cos(a),1115-105*Math.sin(a)]);
  }
  track.push([1350,1010],[2200,1010]);
  segments(track,([x,z],[u,v],idx)=>{
    const d=Math.hypot(u-x,v-z),a=-Math.atan2(v-z,u-x);
    const segment=(offset,y,w,h,c)=>{
      const xx=(x+u)*.5+offset*Math.sin(a),zz=(z+v)*.5+offset*Math.cos(a);
      box(xx,y,zz,d+.43,h,w,c,a);
    };
    segment(0,12.52,8.55,1.45,'#c2cccf');
    for(const side of [-1,1]){
      segment(side*4.15,13.7,.3,1.11,steel);
      segment(side*2.1,13.32,2.52,.19,'#788c93');
      segment(side*4.21,14.26,.36,.16,'#d6dcde');
      segment(side*4.27,12.79,.23,.27,'#657881');
      segment(side*2.39,11.71,1.03,.3,'#99adb5');
    }
    if((idx<2||idx>13)||idx%2===0){
      const n=Math.ceil(d/34);
      for(let i=0;i<n;i++){
        const t=(i+.5)/n;
        const a0=x+t*(u-x),b0=z+t*(v-z);
        box(a0,4.12,b0,2.2,14.34,1.63,concrete,a);
        box(a0,11.41,b0,2.3,.89,7.67,concrete,a);
        box(a0,10.87,b0,2.29,.44,5.37,'#afbdc2',a);
        box(a0,.52,b0,2.49,1.53,2.04,'#9eabad',a);
      }
    }
  });
}
