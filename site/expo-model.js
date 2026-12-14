// C109 company stands. Booth footprints come from corporate-layouts.js.
// Short names and program types follow data/corp.json. Entrances, colours,
// display walls, counters and structural details are visual estimates.
// The two HoYoverse stands serve different purposes:
// https://www.hoyolab.com/article/47622410
// https://plus.yostar.co.jp/goods_c109/ and https://muvluv.com/c109/
import {atlasSize,expoPanels} from './expo-atlas.js';

const pi=Math.PI, half=pi/2, sides=[-1,1];
const white='#fafaf5',night='#18212e',steel='#939ea7',silver='#c3ccd3',foam='#edf2f4';
const lamp='#fffae7',blueGlass='glass:#9bdcee',light='#dff7ff',gold='#fac45e';
// Main frontage in the cropped plans. Adjacent back-to-back booths open
// toward their respective aisles. Island booths have additional side signs.
const facing=new Map();
for(const [angle,list] of [
  [pi,[1111,1122,1123,1132,1133,1141,1223,1233,1242,1171,1172,1321,1322,1331,1332,1351,1271,1421,1931,1932,1933,111,122,911,912,913,2122,2233,2323,2332,2333,2343,2432,2433,2522]],
  [-half,[1121,1131,1221,1222,1231,1232,1241,1911,1912,1913,1914,1921,1922,1923,1161,1361,1461,121,2141,2221,2231,2232,2242,2311,2322,2331,2342,2422,2441,2521,2541,2911,2912,2913,2914,2915,2916]],
  [half,[1124,1134,1224,1225,1226,1234,1235,1236,1151,1162,112,2121,2222,2234,2235,2243,2312,2313,2324,2334,2344,2345,2423,2511,2523,2531]]
])for(const n of list)facing.set(n,angle);

// Sign paint, bright trim. Unspecified stands use the palette of their format.
const finishes={
  sky:['#0879ba','#50dbff'],pearl:['#1b358b','#80c6ff'],ruby:['#bd1c40','#ff916b'],
  gold:['#142530','#ffda19'],amber:['#242532','#fa863b'],jade:['#028366','#a5e160'],
  pop:['#c5256d','#ffabd2'],iris:['#573690','#ca98ff'],violet:['#282044','#ae6ff8'],
  green:['#255c36','#ffdd79'],velvet:['#811737','#edbd6f'],silver:['#213653','#b6e0f5'],
  coffee:['#694033','#e7bb7f'],mint:['#007685','#50ead3'],night:['#171f30','#ff4935'],
};
const themes=new Map();
for(const [type,list] of Object.entries({
  sky:[1111,1141,1172,1333,1341,1422,2231,2321,2411,2424,2433],
  pearl:[122,1133,1171,1322,2312,2324,2431,2511,2912],
  ruby:[1122,1161,1334,1431,2121,2141,2311,2911],gold:[1151,1241,2531],
  amber:[1124,1232,2331,2641],jade:[1222,1225,1231,2221,2222,2243],
  pop:[112,1272,1351,1441,2323,2343,2421,2522],iris:[111,121,1226,2441],
  violet:[1132,1461,2423,2432],green:[1242,2523],velvet:[1321,1421,2541],
  silver:[1131,1361,1423,2242,2344],mint:[1174,1331,2232,2422],night:[1173,1332,2322,2621]
}))for(const n of list)themes.set(n,type);
const programs=new Map();
for(const [mode,list] of Object.entries({
  stage:[1322,1422,2343,2423,2522,2541,2621],
  arcade:[1131,1324,1333,2141,2321,2424,2441],
  exhibit:[1235,1236,1242,1331,1332,1341,1351,1431,2231,2232,2331,2433,2531,2641],
  photo:[112,121,1361,1441,1461,2333,2411],
  deli:[911,912,913,2234,2235,2915,2916],
  counter:[1111,1151,1171,1271,1272,2221,2222,2511]
}))for(const n of list)programs.set(n,mode);
const short={
  112:'トロンプルイユ',122:'Falcom 45th',913:'TEE HAUS MOZART',
  1131:'スーパーリアル麻雀',1222:'とらのあな × Fantia',1223:'ゲーマーズ',
  1224:'フロンティアワン × ルネソフト',1241:'ドールズフロントライン 2',
  1242:'ブルーコブナント',1272:'Gift × あみあみ',1321:'アニまるっ！',
  1323:'あいりすミスティリア！',1332:'LAST STAGE',1333:'LOCOL',1334:'日本郵便',
  1341:'パールインブルー',1351:'蓮ノ空女学院',1422:'iMarine Project ++',
  1461:'MIRESI',1912:'CharaMerci',1921:'日創クリエイティブ',1933:'POSUTAYA',
  2231:'推し旅 JR東海',2232:'TRINITY',2235:'Happy Happy',2313:'ガストショップ ＆ KT SPOT',
  2322:'ガールズバンドクライ',2323:'FaNeMa',2333:'cotton',2334:'宝珠丸',2342:'PikattoAnime',
  2344:'RHIINO',2345:'eeo × 竹書房',2411:'hololive production',2424:'Fit Boxing',
  2434:'ハコネクト / Lilyette / e-VALT',2511:'崩壊：スターレイル × ゼンレスゾーンゼロ',
  2522:'トリッカル',2523:'カーテン魂 / Parflette',2541:'ブラウンダスト２',
  2621:'崩壊：スターレイル × ゼンレスゾーンゼロ',2641:'勝利の女神：NIKKE',2911:'日本骨髄バンク'
};

export function exhibitionFront(m,{x,z,w,d}){
  const id=Number(m.label),yaw=facing.get(id)||0,turn=Math.abs(yaw)===half;
  return {x,z,yaw,W:(turn?d:w)*.972,D:(turn?w:d)*.972};
}

export function exhibit(g,m,placement){
  const {x,z,yaw,W,D}=exhibitionFront(m,placement);
  const id=Number(m.label),name=short[id]||m.name;
  const cs=Math.cos(yaw),sn=Math.sin(yaw),base=17;
  const mode=programs.get(id)||'shop',kiosk=W<2;
  const theme=themes.get(id)||(mode==='deli'?'coffee':['sky','velvet','iris','jade','ruby','pearl','silver'][id%7]);
  const [paint,trim]=finishes[theme];
  const arena=mode==='stage',industrial=['gold','amber','night','violet'].includes(theme);
  const large=W*D>28,flagship=W*D>65;
  const height=kiosk?2.34:flagship?4.53:large?3.84:W>5?3.36:2.84;
  const front=D/2-.155,back=-D/2+.105,facade=W/2-.15;
  const pos=(u,h,v)=>[x+u*cs+v*sn,base+h,z-u*sn+v*cs];
  const box=(u,h,v,w,b,d,col,rot=0)=>g.box(...pos(u,h,v),w,b,d,col,yaw+rot);
  const label=(text,u,h,v,w,b,bg,fg=white,rot=0)=>g.sign(text,...pos(u,h,v),w,b,yaw+rot,bg,fg);
  const beam=(from,to,width,col)=>g.beam(pos(...from),pos(...to),width,col);
  const lines=(count,span,draw)=>{for(let j=0;j<count;j++)draw(span*((j+.5)/count-.5),j)};
  const floor=industrial||arena?night:mode==='deli'?'#bf8750':foam;
  function picture(key,u,h,v,maxW,maxH,rot=0,flat=false){
    const entry=expoPanels[key];
    if(!entry||!g.poster)return;
    const [l,t,w,b]=entry,[pw,ph]=atlasSize;
    const panelW=Math.min(maxW,maxH*w/b),panelH=panelW*b/w;
    const uv=[l/pw,1-(t+b)/ph,(l+w)/pw,1-t/ph];
    g.poster('./expo-atlas.webp',uv,...pos(u,h,v),panelW,panelH,yaw+rot,flat);
  }
  // A steel box truss with a continuous zig-zag web and pivoting fixtures.
  function lightBar(y,v,width){
    g.layer(4,'detail');
    for(const side of sides)box(0,y+.104*side,v,width,.044,.048,steel);
    const n=Math.ceil(width/.46);
    lines(n,width,(u,j)=>{
      const h=.1*(j%2?1:-1);
      beam([u-width/(2*n),y+h,v],[u+width/(2*n),y-h,v],.029,silver);
    });
    if(flagship||arena){
      // The two rear rails and rungs give the lattice depth at eye level.
      for(const side of sides)box(0,y+.104*side,v-.29,width,.044,.048,silver);
      lines(Math.ceil(width/.75),width,u=>{
        box(u,y-.104,v-.145,.033,.033,.29,steel);
        beam([u,y+.104,v],[u,y-.104,v-.29],.033,steel);
      });
    }
    lines(Math.ceil(width/1.3),width*.93,(u,j)=>{
      const d=j%3?-.13:.16,pan=.08*Math.sin(j*1.14);
      box(u,y-.192,v,.073,.19,.09,night);
      box(u,y-.224,v,.261,.039,.11,steel);
      const at=t=>[u+pan*t,y-.226-.182*t,v+d*t];
      beam(at(0),at(1),.19,night);
      beam(at(.92),at(1.05),.21,steel);
      g.layer(4,'glow');
      beam(at(1.048),at(1.115),.164,j%3?lamp:light);
      g.layer(4,'detail');
    });
    g.layer(4,'booth');
  }
  function counter(u,v,width,screen=false,sku=id){
    const h=kiosk?.86:.97,d=kiosk?.35:.55;
    box(u,h*.5,v,width,h,d,white);
    box(u,h*.46,v+d/2,width-.08,h*.76,.04,paint);
    box(u,.088,v+d/2+.025,width-.08,.056,.018,trim);
    box(u,h+.038,v,width+.045,.076,d+.055,industrial?steel:foam);
    if(width>1.6)label(name,u,h*.46,v+d/2+.029,Math.min(width-.18,3.5),.29,paint);
    g.layer(4,'detail');
    const bays=Math.max(1,Math.floor(width/1.24));
    lines(bays,width,(offset,j)=>{
      const a=u+offset;
      box(a-.14,h+.24,v,.30,.33,.075,steel);
      box(a-.14,h+.24,v+.043,.28,.31,.03,white);
      picture(sku,a-.14,h+.24,v+.064,.267,.295);
      if(screen||j%2){
        box(a+.19,h+.186,v,.036,.23,.05,night);
        box(a+.19,h+.305,v,.29,.18,.045,night);
        box(a+.19,h+.307,v+.026,.248,.143,.012,light);
        picture(sku,a+.19,h+.307,v+.037,.246,.141);
        box(a+.19,h+.084,v,.198,.024,.127,night);
      }else{
        for(let t=0;t<3;t++)box(a+.16,h+.11+t*.059,v,.224,.055,.245,t%2?trim:paint);
        picture(sku,a+.16,h+.26,v,.215,.236,0,true);
      }
    });
    if(large){
      g.layer(4,'glow');
      box(u,h-.014,v+d/2+.021,width-.052,.023,.016,light);
    }
    g.layer(4,'booth');
  }
  function vitrine(u,v,width,high,sku=id){
    box(u,.31,v,width,.57,.48,paint);
    box(u,.064,v,width,.08,.49,trim);
    box(u,high,v,width,.07,.48,white);
    box(u,(.6+high)/2,v+.23,width-.04,high-.59,.015,blueGlass);
    for(const t of sides){
      box(u+t*(width/2-.019),(.6+high)/2,v,.035,high-.58,.475,steel);
      box(u+t*(width/2-.06),(.6+high)/2,v+.20,.024,high-.6,.03,lamp);
    }
    g.layer(4,'detail');
    const levels=high>1.4?3:2;
    for(let k=0;k<levels;k++){
      const y=.61+(high-.61)*k/levels;
      box(u,y,v,width,.022,.46,silver);
      lines(Math.min(5,Math.max(2,Math.floor(width/.31))),width-.1,(o,j)=>{
        const h=.16+((id+k+3*j)%5)*.026;
        box(u+o,y+.014+h/2,v,.184,h,.12,[(k+j)%2?white:trim,paint,white][(k+j)%3]);
        if(expoPanels[sku])picture(sku,u+o,y+h*.57,v+.066,.175,h*.83);
        else box(u+o,y+h*.67,v+.065,.152,.059,.014,white);
        box(u+o,y+.057,v+.181,.13,.078,.03,lamp);
        box(u+o,y+.063,v+.199,.086,.017,.004,paint);
      });
    }
    g.layer(4,'glow');
    for(let k=1;k<=levels;k++){
      box(u,.589+(high-.61)*k/levels,v+.191,width-.122,.013,.023,light);
    }
    g.layer(4,'booth');
  }
  function stage(u,v,width,depth,desk){
    const h=depth<1.5?.20:.35,lip=v+depth/2;
    box(u,h/2,v,width,h,depth,night);
    box(u,h+.022,v,width,.044,depth,paint);
    box(u,h-.032,lip,width,.052,.022,trim);
    if(h>.3)box(u,.097,lip+.122,1.63,.165,.27,steel);
    for(const t of sides){
      const a=u+t*(width/2-.26);
      for(let j=0;j<3;j++){
        box(a,h+.27+.42*j,v,.37,.403,.34,night);
        box(a,h+.27+.42*j,v+.179,.299,.331,.02,'#39434f');
      }
      if(width>4.3)box(u+t*width*.25,h+.17,lip-.22,.63,.234,.35,night);
    }
    if(desk){
      box(u,h+.55,v-.19,width*.54,1,.57,paint);
      box(u,h+1.071,v-.19,width*.56,.072,.62,steel);
      label('DJ',u,h+.55,v+.108,.69,.37,paint);
      for(const dir of sides)box(u+dir*.287,h+1.132,v-.19,.38,.055,.35,night);
    }
    // Recessed strip and a pair of compact moving-head fixtures at the lip.
    g.layer(4,'glow');
    box(u,h-.072,lip+.018,width-.12,.032,.018,id===2621?'#b3ef21':trim);
    if(width>4.3)for(const t of sides){
      const a=u+t*(width/2-.27),b=lip-.235;
      g.layer(4,'detail');
      box(a,h+.092,b,.317,.091,.242,night);
      for(const s of sides)box(a+s*.128,h+.198,b,.04,.217,.115,steel);
      beam([a,h+.191,b-.049],[a,h+.334,b+.052],.196,night);
      g.layer(4,'glow');
      beam([a,h+.334,b+.052],[a,h+.349,b+.063],.155,t<0?gold:light);
    }
    g.layer(4,'booth');
  }
  function demo(u,v,width){
    const size=Math.min(width,1.22);
    box(u,.085,v,size,.09,.85,paint);
    box(u,.755,v-.16,size*.71,1.32,.52,night);
    box(u,1.392,v-.05,size,.672,.141,night);
    box(u,.95,v+.144,size,.097,.47,paint);
    box(u,.932,v+.377,size,.047,.031,trim);
    if(expoPanels[id])picture(id,u,1.392,v+.029,size-.064,.602);
    else label(name,u,1.392,v+.029,size-.064,.31,paint);
    for(let j=-2;j<=2;j++)box(u+j*.11,1.021,v+.19,.06,.04,.07,j%2?trim:white);
  }

  g.layer(4,'booth');
  box(0,.021,0,W,.042,D,floor);
  box(0,.044,D/2-.051,W,.007,.086,trim);
  box(0,height/2,back,W,height,.128,paint);
  box(0,.35,back+.077,W,.63,.04,industrial?night:paint);
  // Rear walls face another aisle on island booths.
  const rearText=large?name:m.label;
  label(rearText,0,height*.67,back-.075,W*.82,kiosk?.27:.52,paint,white,pi);
  if(large)box(0,height*.30,back-.076,W,.119,.02,trim);
  const header=kiosk?.292:flagship?.694:large?.555:.437;
  const beamY=height-header/2, arch=kiosk?back+.099:front;
  if(!kiosk){
    for(const t of sides){
      const u=facade*t;
      box(u,beamY/2,front,.126,beamY,.135,industrial?steel:white);
      box(u,beamY/2,front+.071,.059,beamY,.019,trim);
      box(u,beamY,-.018,.149,header,D-.165,paint);
      box(u,height-header,-.018,.156,.045,D-.165,trim);
      label(m.label,u+t*.084,beamY,-.018,Math.min(D*.66,1.42),header*.71,paint,white,half*t);
      if(large){
        box(u,height*.42,back+.66,.145,height*.8,1.29,paint);
        picture(id,u+t*.084,height*.47,back+.665,1.22,1.85,half*t);
        box(u,height*.8,back+.78,.16,.14,1.49,trim);
        box(u,height*.36,back+1.3,.18,height*.65,.092,trim);
      }
    }
  }
  box(0,beamY,arch,W,header,.151,paint);
  box(0,height,arch,W,.068,.17,industrial?trim:foam);
  box(0,height-header,arch,W,.054,.172,trim);
  const plaque=Math.min(W*.23,header*2.05);
  label(m.label,(plaque-W)/2+.037,beamY,arch+.087,plaque,header*.85,white,paint);
  label(name,plaque*.49,beamY,arch+.087,W-plaque-.14,header*.85,paint);
  if(large){
    // Acoustical canopy above the fascia, readable from the section view.
    const cap=Math.min(1.24,D*.28);
    box(0,height+.036,front-cap/2,W-.032,.061,cap,white);
    g.floorText(m.label,...pos(0,height+.073,front-cap/2),Math.min(W*.82,cap*3.4),cap*.83,yaw,white,paint);
    lightBar(height-header-.24,front-.35,W-.46);
    box(0,height-.12,back,W,.24,.26,silver);
    box(0,height-.1,back+.15,W,.064,.047,lamp);
    g.layer(4,'glow');
    box(0,height-header-.025,front+.028,W-.18,.028,.088,light);
    box(0,height-.166,back+.183,W-.19,.034,.051,lamp);
    g.layer(4,'booth');
    for(const t of sides){
      const u=facade*t;
      beam([u,height-.1,front-.3],[u,height-.96,front-1.1],.081,steel);
      // Corner standards carry the booth number above the crowd.
      if(flagship){
        // Vertical cloth blade and outrigger folded along each end of the portal.
        box(u,2.78,.25,.054,3.02,.054,silver);
        box(u,3.94,.56,.059,.058,.78,silver);
        box(u,2.758,.575,.032,2.29,.697,paint);
        label(m.label,u+t*.024,3.653,.575,.634,.267,white,paint,t*half);
        box(u,2.147,.575,.039,.151,.697,trim);
        for(let j=0;j<3;j++)box(u,1.759+j*.083,.575,.039,.028,.697,white);
      }
      box(u,height+.375,front-.42,.066,.94,.061,silver);
      box(u-t*.4,height+.47,front-.42,.803,.505,.043,white);
      label(m.label,u-t*.4,height+.47,front-.391,.771,.374,white,paint);
    }
  }else if(!kiosk){
    box(0,height-.194,back+.37,W-.22,.085,.18,lamp);
    for(const t of sides)box(t*facade,height*.45,back+.27,.098,height*.88,.55,white);
  }

  const rowY=height*.537;
  function panel(key,u,v,w,h,y=rowY){
    const b=expoPanels[key];
    const r=b?b[2]/b[3]:2.65;
    const sw=Math.min(w,h*r),sh=sw/r;
    box(u,y,v,sw+.14,sh+.14,.12,industrial?steel:white);
    box(u,y,v+.069,sw+.074,sh+.074,.033,night);
    if(b)picture(key,u,y,v+.098,sw,sh);
    else label(name,u,y,v+.098,sw,sh*.8,paint);
    if(flagship||arena){
      g.layer(4,'glow');
      for(const t of sides)box(u,y+t*(sh*.5+.067),v+.069,sw+.06,.021,.024,light);
      g.layer(4,'booth');
    }
  }

  if(id===2621||id===2511){
    // Split the combination booth into Star Rail and Zenless Zone Zero.
    box(-W/4,height/2,back+.074,W/2,height,.022,'#303d75');
    box(W/4,height/2,back+.074,W/2,height,.022,'#111722');
    box(0,height/2,back+.216,.117,height,.19,light);
    for(const t of sides){
      const west=t<0,u=t*W/4,accent=west?'#eebd61':'#dcff29';
      const screenHeight=Math.min(height*.66,W*.245);
      panel(west?2511:2621,u,back+.20,W*.426,screenHeight,height*.529);
      label(west?'崩壊：スターレイル':'ゼンレスゾーンゼロ',u,height-.38,back+.31,W*.359,.395,night,accent);
      for(const side of sides){
        const a=u+side*W*.229;
        box(a,height*.51,back+.22,.108,height*.91,.15,accent);
        box(a,height*.51,back+.304,.044,height*.89,.042,white);
        g.layer(4,'glow');
        box(a,height*.51,back+.336,.034,height*.87,.027,west?'#fca939':'#9cf216');
        g.layer(4,'booth');
      }
      box(u,.06,front-.143,W*.475,.035,.068,accent);
      if(id===2511)counter(u,front-.428,W*.455,true,west?2511:2621);
    }
    if(id===2621){
      // Twin stage panels above the respective product identities.
      for(const t of sides){
        const a=t*W*.346;
        box(a,3.089,front-.122,2.586,.46,.086,night);
        for(const sign of sides)box(a+sign*1.059,3.569,front-.121,.039,.544,.034,silver);
        label(t<0?'STAR RAIL':'ZENLESS ZONE ZERO',a,3.089,front-.067,2.526,.344,night,t<0?gold:'#dbff30');
        // Suspended edge lighting follows the split between the two displays.
        // Concealed fixtures and truss work do not change the floor footprint.
        const accent=t<0?'#ffb74e':'#adf226';
        g.layer(4,'detail');
        for(let j=0;j<6;j++){
          const u=t*W*(.053+j*.078);
          box(u,3.901,-.16,.126,.083,D-.98,night);
          g.layer(4,'glow');
          box(u,3.845,-.16,.056,.037,D-1.08,j%2?light:accent);
          g.layer(4,'detail');
        }
        for(const edge of [facade-.109,.104]){
          const u=edge*t;
          box(u,1.905,front-.121,.178,3.76,.212,night);
          for(let j=0;j<4;j++){
            g.layer(4,'glow');
            box(u,.576+j*.858,front-.004,.064,.78,.033,accent);
          }
          g.layer(4,'detail');
          beam([u,2.73,front-.132],[u-t*(edge<1?-1:1)*.694,3.526,front-.132],.132,night);
          g.layer(4,'glow');
          beam([u,2.73,front-.057],[u-t*(edge<1?-1:1)*.694,3.526,front-.057],.05,accent);
          g.layer(4,'detail');
        }
        g.layer(4,'booth');
      }
      stage(W*.255,-.45,W*.42,D*.54,false);
      counter(-W*.351,front-.45,W*.202,true,2511);
      vitrine(-W*.085,-.31,1.18,1.51,2511);
      for(let i=-2;i<=2;i++)beam([W*.205+i*.68,.065,front-.37],[W*.227+i*.68,.065,front-.86],.056,'#dbff30');
    }
  }else if(id===1111){
    // C109 sales counters with photos of the goods released by Yostar.
    box(0,height*.5,back+.084,W,height-.03,.03,'#99e2ff');
    const pictures=['y12','y16','y22','y31','y35'];
    lines(5,W-.39,(u,j)=>{
      panel(pictures[j],u,back+.241,W*.174,2.12,2.31);
      box(u,1.415,back+.556,2.94,.098,.803,white);
      box(u,1.058,back+.572,2.882,.697,.725,paint);
      counter(u,front-.77,W*.18,true,pictures[j]);
      label(['01','02','03','04','05'][j],u,2.83,front-.13,.584,.359,paint);
      for(const t of sides)box(u+t*.229,3.211,front-.15,.025,.536,.04,steel);
      for(let k=-2;k<=2;k++){
        box(u+k*.489,1.676,back+.55,.433,.431,.221,white);
        picture(pictures[j],u+k*.489,1.676,back+.667,.402,.391);
      }
    });
    label('Yostar',0,3.965,back+.194,4.75,.82,white,paint);
    // Snowflake motifs recall the ice-blue winter C109 shop announcement.
    for(const t of sides)for(let j=0;j<4;j++){
      const a=t*(2.28+j*.915),r=.189+(j%2)*.089;
      for(let q=0;q<3;q++){
        const dx=r*Math.cos(pi*q/3),dy=r*Math.sin(pi*q/3);
        beam([a-dx,beamY-dy,front+.098],[a+dx,beamY+dy,front+.098],.034,light);
      }
    }
    for(const t of sides){
      lightBar(4.26,t*1.752,W-.4);
      vitrine(t*(W/2-.985),.162,1.52,1.83);
      picture(id,t*(W/2-.978),2.57,-.23,1.711,.953);
      box(t*(W/2-.978),2.57,-.291,1.775,1.015,.084,white);
    }
  }else{
    const offset=id===1151?W*.09:0;
    panel(id,offset,back+.207,W*(id===1151?.612:kiosk?.77:.79),
      height*(kiosk?.436:.625),height*(kiosk?.625:.572));
    if(id===1151||id===2641||id===2531){
      // Angular service gantry and paired fins, with high-contrast edge tape.
      for(const dir of sides){
        const a=dir*W*.423;
        box(a,height*.45,back+.273,.365,height*.883,.34,night);
        box(a,height*.45,back+.451,.081,height*.866,.052,trim);
        for(let j=0;j<6;j++){
          const y=.521+j*.372;
          beam([a-.201,y,back+.5],[a+.201,y+.256,back+.5],.094,trim);
        }
        beam([dir*facade,height-.8,front-.03],[dir*(facade-1.28),height-.373,front-.03],.20,trim);
        beam([dir*facade,height-1.22,front-.03],[dir*(facade-1.12),height-.473,front-.03],.085,foam);
      }
      if(id===1151){
        label('ARKNIGHTS',-W*.328,2.413,back+.45,1.72,.399,night,trim);
        label('ENDFIELD',-W*.328,1.984,back+.45,1.72,.344,night,white);
      }
      if(id===2531){
        for(const dir of sides)for(let j=0;j<4;j++){
          const a=dir*(W*.405-j*.461),h=1.271+((j+2)%4)*.286;
          box(a,h/2,-.26,.455,h,.54,paint);
          for(let k=0;k<4;k++)box(a,h-.15-k*.22,.018,.34,.052,.023,k%2?light:trim);
        }
      }
    }
    if(id===2411){
      label('ホロじゃん',0,3.333,back+.33,3.46,.57,white,paint);
      for(const t of sides){
        box(t*W*.342,1.167,.041,1.45,2.26,.521,'#197466');
        box(t*W*.342,1.167,.267,1.363,2.171,.272,white);
        label(t===1?'發':'中',t*W*.342,1.167,.417,1.261,1.476,white,t===1?'#00915f':'#d1313c');
      }
      box(0,.104,.127,W*.442,.158,1.582,paint);
    }else if(arena){
      stage(0,-.05,W*.824,Math.min(D*.53,2.92),[2343,2522].includes(id));
      if(id===2541){
        for(const t of sides){
          const a=t*W*.395;
          for(let j=0;j<3;j++)box(a,.209+j*.247,front-.631,1.003-.19*j,.225,.74,t<0?paint:trim);
          box(a,.443,front-.256,.134,.693,.028,gold);
        }
        for(let j=0;j<13;j++){
          const u=(j-6)*W*.063,len=.12+.297*Math.cos(u/W*3.72);
          box(u,height-header-len/2,front-.066,.017,len,.017,steel);
          box(u,height-header-len,front-.066,.097,.104,.097,j%2?lamp:gold);
        }
      }
    }else if(mode==='arcade'){
      const n=Math.max(1,Math.min(4,Math.floor(W/1.47)));
      lines(n,W-.45,u=>demo(u,front-.712,Math.min(1.22,W*.67/n)));
    }else if(mode==='photo'){
      box(0,.08,-.13,W*.72,.08,D*.513,paint);
      for(const t of sides)box(t*W*.359,.134,-.13,.061,.018,D*.51,trim);
      if(W>4.2)counter(-W*.252,front-.402,W*.322);
    }else if(mode==='exhibit'&&W>4.32){
      vitrine(-W*.32,front-.583,W*.229,1.51);
      counter(W*.28,front-.532,W*.28,true);
      if(id===1431)demo(0,-.09,1.64);
    }else if(kiosk){
      counter(0,front-.132,W*.894);
    }else if(W>5.77){
      const n=Math.min(4,Math.max(1,Math.floor(W/2.53)));
      lines(n,W*.666,u=>counter(u-W*.119,front-.415,W*.65/n,mode==='counter'));
      vitrine(W*.325,front-.394,W*.214,1.41);
    }else{
      counter(0,front-.377,W*.806,mode==='counter');
    }
  }
  g.layer(4,'booth');
}
