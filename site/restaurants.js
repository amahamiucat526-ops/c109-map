// The public floor guide (bigsight_map_color_j.pdf), individual shop maps,
// restaurant_g.pdf and the 1F / 2F master plans establish the floor and bay.
// Interiors, display cases and furniture are representative reconstructions.
// Shop indices are stable. Signage follows the official floor guide via shopPins.
import {floorY,pitch} from './architecture.js';
import {escalator} from './escalator.js';
import {dining} from './dining.js';
import {shopPins} from './shop-layer.js';

const pi=Math.PI,diag=pi/4,fac=Math.SQRT1_2/pitch;
const lane=(u,v)=>[898+(u+v)*fac,899+(v-u)*fac];
const core=(u,v)=>[1059+u/pitch,816+v/pitch];
const east=(u,v)=>[793-u/pitch,816-v/pitch];
const frames=[
  // Master plan point at the threshold, outward normal, width and available depth (metres).
  [lane(1,4.46),diag+pi,20,8.5],
  [lane(0,-4.46),diag,14.45,10.7],
  [lane(14.7,-4.46),diag,14.55,10.7],
  [lane(-14.7,-4.46),diag,14.55,10.7],
  [core(55,19.6),0,27,1.46],
  [core(72,14.4),pi,16.1,4.85],
  [core(-132,-14.6),0,12.4,4.55],
  [core(44,14.35),pi,13.95,4.83],
  [core(-72.7,-14.32),0,15.5,5.0],
  [[1058.8,816+23.8/pitch],pi,12,0],
  [east(45,16.5),0,7,1.43],
  [east(93,-16.5),pi,7,1.43],
  [east(141,16.5),0,7,1.43],
  [east(189,-16.5),pi,7,1.43],
  // Leave the 3F landing clear along the entire storefront.
  [east(314.9,0),pi/2,16.2,6.9],
  // East 4 side of the concourse, clear of the diagonal bridge mouth.
  [east(29,-16.45),pi,11.8,4.9],
  [core(49,-14.4),0,15.6,4.85],
  [[1149.5,530],pi/2,8.1,3.9],
  [[1131,540.25],0,10.9,1.1],
  [[1149.25,527.8],pi/2,11.9,3.48]
];
export const stores=frames.map(([p])=>p);
const deck=i=>floorY[dining[i].level]+(i===18?.4:0);
// Stand back from the door, allowing for the travelators, pillars and narrow
// side aisles. These camera positions use the actual door normal of each shop.
export const diningStops=frames.map(([[x,z],angle],i)=>{
  // On the Galleria side, stop between the shop window and the long benches.
  const dist=[7,6.5,6.68,6.54,8.5,6,5.7,5.7,5.8,4.7,2.58,2.58,2.58,2.58,4.3,4.1,6.4,5.8,4.6,6.3][i];
  const side=({4:4.38,14:3.2,19:1.69})[i]||0;
  const dx=(Math.sin(angle)*dist+Math.cos(angle)*side)/pitch;
  const dz=(Math.cos(angle)*dist-Math.sin(angle)*side)/pitch;
  const h=deck(i);
  return [shopPins[i].short,shopPins[i].floor+'F',x+dx,z+dz,h+1.66,x,z,h+1.92];
});
const ivory='#f8f1e3',graphite='#302f30',metal='#87949a',black='#1e2627',
  oak='#b57741',walnut='#693c28',linen='#efe3c9',glow='#fff4bb',wine='#9f302b';
const colors=['#186ea3','#2a2019','#00633e','#456622','#db4326','#442918','#323035',
  '#087c48','#1259ac','#163553','#9c5c18','#9d132a','#23355b','#693914','#79262a',
  '#00854a','#ba4b23','#1259ac','#332523','#ce1230'];
const brands=[
  ['Cafeteria MERMAID','洋食','カレーライス','ランチ'],
  ['うどんとおむすび 大吉','釜あげ','うどん','おむすび'],
  ['STARBUCKS COFFEE','ESPRESSO','LATTE','BAKERY'],
  ['日比谷 松本楼','HIBIYA','オムライス','洋食'],
  ['Eat iT!','フードコート','ビール','洋食'],
  ['TULLY’S COFFEE','COFFEE','PASTA','SWEETS'],
  ['PRONTO','COFFEE','PASTA','BAKERY'],
  ['7-ELEVEN'],['LAWSON'],['Al Porto'],
  ['東京ベイキッチン','定食','麺類','カレー'],
  ['ROYAL CAFETERIA'],['築地食堂 源ちゃん','海鮮丼','刺身','定食'],
  ['C&C Dining'],['香港飲茶楼 ル・パルク','点心','炒飯','飲茶'],
  ['FamilyMart'],['CAFE TERRACE ROYAL','COFFEE','パン','軽食'],['LAWSON'],
  ['South Bento Stand'],['FOOD SQUARE','ラーメン','BURGER','ポテト']
];
const sides=[-1,1];

// All shop fittings use the same instancing, atlas and detail levels as the halls.
function fittings(kit,i){
  const [pos,yaw,width,depth]=frames[i],shop=dining[i],floor=shop.level;
  const h=deck(i);
  const g=kit.frame('dining',...pos,yaw);
  const box=(x,y,z,w,ht,d,c,a=0)=>g.box(x,y+h,z,w,ht,d,c,a);
  const post=(x,y,z,r,ht,c,n=8)=>g.column(x,y+h,z,r,ht,c,n);
  const beam=([x,y,z],[x1,y1,z1],w,c,d=w)=>g.beam([x,y+h,z],[x1,y1+h,z1],w,c,d);
  const sign=(s,x,y,z,w,ht,bg,fg=ivory,r=0)=>g.sign(s,x,y+h,z,w,ht,r,bg,fg);
  const layer=(kind='body')=>g.layer(floor,kind);
  const theme=colors[i],closed=!shop.time.length;
  layer();
  return {i,width,depth,theme,closed,box,post,beam,sign,layer};
}

function planter({box,beam},x,z){
  box(x,.22,z,.434,.44,.434,'#837462');
  box(x,.43,z,.476,.067,.476,linen);
  box(x,.465,z,.417,.015,.417,'#423228');
  for(let j=0;j<14;j++){
    const theta=j*2.4,u=Math.sin(theta),v=Math.cos(theta);
    const r=.11+.21*(j%4)/3,h=1.22-.37*(j%4)/3;
    const mid=[x+u*r*.54,h-.131,z+v*r*.54];
    beam([x+u*.034,.455,z+v*.034],mid,.025,'#46603b');
    const shade=['#4b713d','#687f42','#335c43','#789451','#406340'][j%5];
    beam(mid,[x+u*r,h-.083*(j%3),z+v*r],.103,shade,.056);
  }
}
function placeSetting({box,post,theme},x,z,y,coffee){
  if(coffee){
    post(x,y+.071,z,.055,.14,ivory);
    post(x,y+.09,z,.057,.051,theme);
    post(x,y+.144,z,.052,.007,'#472f23');
    box(x+.22,y+.016,z,.21,.024,.18,ivory);
    box(x+.22,y+.05,z,.13,.048,.104,'#ca7f39',.23);
  }else{
    box(x,y+.016,z,.39,.03,.305,graphite);
    post(x-.047,y+.048,z,.117,.039,ivory,10);
    post(x-.047,y+.074,z,.089,.027,'#c3793d');
    box(x-.04,y+.103,z,.098,.044,.055,'#ecb94f',-.3);
    post(x+.123,y+.074,z+.062,.054,.095,wine);
    post(x+.123,y+.124,z+.062,.046,.009,'#94542a');
  }
}
function table(f,x,z,n){
  const {box,i}=f,seat=i===18?'#d8d5c4':i===2?'#594136':i===14?wine:'#926344';
  box(x,.72,z,.96,.07,.73,i===18?'#daba8b':'#d3ac79');
  f.layer();
  box(x,.37,z,.485,.69,.073,graphite);
  f.layer('detail');
  box(x,.047,z,.47,.055,.41,graphite);
  for(const s of sides){
    box(x,.45,z+s*.58,.43,.07,.43,seat);
    box(x,.68,z+s*.78,.44,.46,.059,seat);
    for(const a of sides)box(x+.18*a,.218,z+s*.58,.034,.436,.34,metal);
  }
  if(!(n%3)&&!f.closed)placeSetting(f,x-.113,z,.755,[2,5,6,16].includes(i));
}
function pendant({box,post,layer},x,z,y=3.5){
  box(x,y-.35,z,.024,.7,.024,graphite);
  post(x,y-.65,z,.083,.13,'#c8864b');
  post(x,y-.766,z,.148,.125,graphite,12);
  post(x,y-.835,z,.193,.046,'#b87c40',12);
  layer('glow');
  post(x,y-.865,z,.173,.025,'#ffd581',12);
  post(x,y-.9,z,.066,.07,glow,10);
  layer('detail');
}
function coffeeMachine({box,post,theme},x,z){
  box(x,1.18,z,.6,.35,.4,black);
  box(x,1.46,z,.65,.23,.44,metal);
  box(x,1.48,z+.23,.52,.13,.014,graphite);
  for(const d of sides){
    post(x+d*.18,1.7,z,.1,.27,'#422b24');
    post(x+d*.18,1.84,z,.11,.035,black);
    post(x+d*.19,1.11,z+.19,.062,.129,ivory);
    post(x+d*.19,1.117,z+.19,.066,.05,theme);
    post(x+d*.19,1.267,z+.215,.026,.101,'#bfc3bf');
    box(x+d*.18,1.48,z+.249,.115,.062,.012,'#9fceca');
    box(x+d*.18,1.077,z+.18,.235,.025,.219,metal);
  }
}
function lightbox(f){
  const {box,theme,i,width,sign}=f;
  const number=shopPins[i].number;
  const [title]=brands[i];
  const dark=[2,5,6,8,9,14,17].includes(i);
  const panel=dark?black:i===1?ivory:i===3?'#efe2c5':theme;
  const fg=[1,3].includes(i)?theme:ivory;
  const length=Math.min(width-1.98,Math.max(3.4,Array.from(title).length*([1,3,10,12,14].includes(i)?.59:.43)));
  box(0,3.16,0,width,.94,.33,panel);
  box(0,2.695,.14,width,.068,.21,[1,3].includes(i)?walnut:theme);
  box(0,3.64,.02,width+.03,.09,.45,metal);
  if(i===4){
    const letters=['E','a','t','i','T','!'];
    letters.forEach((s,j)=>sign(s,(j-2.5)*.79,3.16,.186,.74,.79,
      ['#d5101b','#85bc32','#d98513','#113264','#e51d83','#eb690c'][j]));
  }else if(i===19){
    sign('FOOD',0,3.36,.18,4,.43,'#d70d38');
    sign('SQUARE',0,2.95,.18,4,.4,'#513d37','#ffe666');
  }else sign(title,0,3.16,.175,length,.73,panel,fg);
  // Small guide number and blade sign distinguish shops when walking along the arcade.
  const x=-width*.5+.52;
  box(x,3.14,.22,.72,.72,.13,theme);
  sign(number,x,3.14,.294,.63,.48,theme);
  if(width>=8){
    box(x,3.48,.63,.07,.07,1.22,metal);
    box(x,3.014,.93,.11,.86,.78,theme);
    for(const d of sides)sign(number,x+d*.064,3.03,.93,.71,.45,theme,ivory,d*pi/2);
  }
}
function shelving({box,i},x,z,n=7){
  box(x,1.21,z,2.22,2.35,.16,metal);
  const packs=['#7ab570','#e88d28','#f5cd57','#6078a4','#c75448','#d4dae7'];
  for(let r=0;r<4;r++){
    const y=.31+r*.46;
    box(x,y,z+.154,2.21,.054,.37,ivory);
    for(let j=0;j<n;j++){
      const h=.18+.045*((j+i+r)%4);
      box(x-.96+j*1.92/(n-1),y+.026+h/2,z+.19,1.74/n,h,.22,packs[(j+2*r+i)%packs.length]);
    }
  }
  box(x,2.23,z+.12,2.17,.135,.15,glow);
}
function convenience(f){
  const {i,width,box,layer,sign,theme}=f;
  const lawson=i===8||i===17;
  const bands=lawson?['#165dc4',ivory,'#165dc4']:i===7?['#ee812a','#e33119','#068856']:['#00a649',ivory,'#017ad4'];
  box(0,3.125,0,width,.99,.36,'#eeece3');
  bands.forEach((c,j)=>box(0,3.32-j*.19,.19,width,.174,.046,c));
  const w=i===17?4.4:6.7;
  sign(brands[i][0],0,3.17,.23,w,.85,ivory,lawson?'#103fbd':i===7?theme:'#0671b1');
  layer('detail');
  for(const d of sides){
    shelving(f,d*width*.28,-2.41);
    shelving(f,d*width*.28,-1.36);
    box(d*(width/4+.51),1.33,-.024,width/2-1.05,2.64,.03,'glass:#c6e5e9');
    box(d*(width/4+.51),1.08,.02,width/2-1.05,.11,.04,bands[2]);
    for(const k of [1,2,3])box(d*(1.05+k*(width/2-1.05)/4),1.33,.028,.05,2.64,.08,metal);
  }
  sign('ATM',width/2-.49,2.21,.125,.68,.31,'#aa3935');
  layer();
  box(-.18,.535,-3.34,2,1.02,.55,theme);
  box(-.18,1.09,-3.34,2,.08,.65,ivory);
}
function counter(f){
  const {width,depth,box,i,theme,sign,post}=f;
  const coffee=[2,5,6,16].includes(i);
  const shallow=depth<2,wide=depth>7;
  const x=wide||shallow?0:-.13*width,z=wide?2.15-depth:shallow?-.26:-depth+.97;
  const w=Math.min(width-(shallow?1:3.1),i===4?23:wide?9:6.6);
  const top=coffee?'#544339':'#fff9db';
  box(x,.51,z,w,.97,.69,coffee?walnut:theme);
  box(x,1.02,z,w+.06,.082,.8,top);box(x,.12,z+.344,w,.21,.04,black);
  if(coffee)for(let n=0;n<5;n++)box(x,.24+.16*n,z+.35,w,.145,.036,n%2?oak:'#975d37');
  const base=shallow?.06:depth-1.02;
  const menu=brands[i];
  for(let n=1;n<=3;n++){
    const mx=x+(n-2)*Math.min(w*.29,2.2);
    box(mx,2.13,-base,Math.min(2.08,w*.276),.684,.065,walnut);
    sign(menu[n],mx,2.13,-base+.036,Math.min(1.99,w*.26),.56,coffee?'#1d3534':theme);
  }
  box(x-w*.31,1.234,z+.03,.15,.39,.1,black);
  box(x-w*.31,1.46,z+.03,.45,.27,.09,graphite);
  box(x-w*.31,1.46,z+.081,.405,.21,.02,'#b2dfe4');
  if(coffee)coffeeMachine(f,x+.15,z);
  // Refrigerated front case and stacked trays.
  const sx=x+w*.26;
  box(sx,1.316,z,1.39,.52,.61,'glass:#acc8cf');
  for(const dy of [1.072,1.29,1.57])box(sx,dy,z,1.4,.034,.62,metal);
  for(const d of sides)box(sx+d*.69,1.31,z+.291,.037,.54,.05,metal);
  f.layer('detail');
  for(let j=0;j<4;j++)for(let r=0;r<2;r++){
    const cx=sx+(j-1.5)*.32,y=1.14+.221*r;
    if(coffee){
      box(cx,y-.04,z,.258,.014,.249,ivory);
      post(cx,y+.007,z,.091,.092,(j+r)%2?'#623322':'#d09043',10);
      post(cx,y+.066,z,.087,.023,j%2?'#f2ddb6':'#a03229',10);
      post(cx+.034,y+.094,z,.022,.037,j%2?wine:'#efa250');
    }else{
      box(cx,y,z,.242,.089,.225,graphite);
      box(cx,y+.055,z,.183,.046,.13,j%2?'#efc86d':'#c95f31');
    }
    box(cx,y-.018,z+.181,.128,.063,.023,linen);
    box(cx,y-.013,z+.194,.075,.012,.004,graphite);
  }
  f.layer('glow');
  for(const y of [1.266,1.547])box(sx,y,z+.259,1.34,.015,.026,'#ffdfa3');
  f.layer('detail');
  if(!coffee&&w>=6)for(const d of sides)post(x+d*.51,1.135,z,.15,.15,graphite,8);
}

// Brass-ringed coffee emblems, sliding panels and a stocked back counter.
// Keep the door clear and leave all shop geometry within the existing bay.
function espressoBar({box,beam,post,sign,layer,theme,width:w,depth:d}){
  const brass='#c79151',dark='#193b31',green='#006548',z=2.15-d;
  for(const t of sides){
    const x=4.89*t;
    const ring=(a,r)=>[x+Math.cos(a)*r,3.14+Math.sin(a)*r,.217];
    for(let j=0;j<24;j++){
      const a=pi*j/12,b=a+pi/12;
      beam(ring(a,.379),ring(b,.379),.04,brass);
      beam(ring(a,.335),ring(b,.335),.031,ivory);
    }
    for(let j=-8;j<=8;j++){
      const h=j*.038;
      box(x,3.14+h,.197,2*Math.sqrt(.33**2-h*h),.039,.048,green);
    }
    sign('★',x,3.14,.232,.407,.412,green);
    for(let j=0;j<8;j++)box(t*(5.5+.123*j),3.15,.183,.058,.81,.057,walnut);
    box(t*3.88,3.14,.208,.013,.602,.018,brass);
    box(t*1.26,1.326,.045,.053,2.64,.078,brass);
    box(t*1.376,1.16,.099,.023,.71,.03,brass);
    box(t*4.26,1.132,.064,5.91,.058,.012,linen);
    box(t*4.26,1.058,.064,5.91,.018,.012,brass);
    // Menus hang behind the glass. The metal clips sit on its inner side.
    const u=3.48*t;
    for(const s of sides)box(u+s*.291,2.449,-.152,.012,.451,.012,black);
    box(u,1.712,-.156,.865,1.044,.046,walnut);
    box(u,1.712,-.124,.821,1.001,.022,t>0?linen:dark);
    const bg=t>0?linen:dark,fg=t>0?dark:linen;
    sign(t>0?'ESPRESSO':'BAKERY',u,2.029,-.106,.765,.161,bg,fg);
    sign('STARBUCKS',u,1.3,-.106,.591,.097,bg,fg);
    if(t>0){
      box(u,1.645,-.101,.287,.382,.012,green);
      box(u,1.855,-.101,.336,.054,.016,graphite);
      sign('★',u,1.649,-.092,.184,.164,green,linen);
    }else{
      for(let j=0;j<5;j++)box(u+.111*(j-2),1.626+.15*Math.sin(j*pi/4),-.101,.112,.172,.012,j%2?brass:'#e6b477');
    }
    box(t*(w*.5-.31),1.351,-d*.49,.132,2.65,d*.948,walnut);
    for(let j=0;j<3;j++){
      const x=t*(5.14+j*.525);
      box(x,1.41,.25-d,.42,2.73,.23,j%2?'#8f5435':'#b87a47');
    }
    // Paper cups and packaged coffee line the ends of the bar.
    for(let j=0;j<4;j++){
      const x=t*(3.418+j*.244),n=3+(j%3);
      for(let k=0;k<n;k++)post(x,1.143+.035*k,z,.077,.137,k===0?theme:ivory);
      post(x,1.186+.035*n,z,.074,.01,'#a58360');
    }
    for(let j=0;j<3;j++){
      const y=1.11+j*.484,u=t*4.184;
      box(u,y,.435-d,1.37,.053,.457,walnut);
      for(let k=-2;k<=2;k++){
        const x=u+k*.249;
        box(x,y+.184,.461-d,.202,.312,.207,(k+j)%2?dark:oak);
        box(x,y+.181,.569-d,.143,.113,.013,linen);
        box(x,y+.319,.461-d,.207,.044,.213,brass);
      }
    }
  }
  box(0,.04,-.67,2.405,.009,1.183,dark);
  for(let j=0;j<11;j++)box(0,.047,-.172-.099*j,2.32,.007,.023,'#31594b');
  box(0,3.398,z+.35,9.5,.182,.65,walnut);
  for(let j=-3;j<=3;j++)pendant({box,post,layer},j*1.38,z+.352,3.31);
  for(let j=0;j<21;j++)box(0,3.568,-.285-j*.49,w-.28,.111,.091,'#9f663f');
  layer('glow');
  box(0,.954,z+.371,8.943,.033,.03,'#ffa44d');
  box(0,2.657,.22,w-.91,.023,.054,'#ffa453');
  for(const t of sides)box(t*4.864,2.752,-.48,3.838,.056,.067,'#ffb35b');
  layer('detail');
}

function trimStore(f){
  const {box,post,sign,i,width:w,theme,depth:d}=f;
  const edge=.5*w;
  if(i===12||i===14||i===1){
    // Ribbed lanterns, striped festival curtains and the seafood counter.
    for(const t of sides){
      const x=t*(edge-.63);
      box(x,2.49,.31,.027,.47,.027,black);
      post(x,2.12,.31,.163,.43,i===1?'#faebc1':'#da3225',10);
      for(let k=-3;k<=3;k++)post(x,2.12+k*.067,.31,.168,.008,'#883627',10);
      for(const k of sides)post(x,2.12+k*.24,.31,.137,.06,black);
      if(i===12){
        for(let q=0;q<4;q++){
          const z=-.234-q*.247;
          box(t*3.04,1.27,z,.51,.025,.2,ivory);
          box(t*3.04,1.306,z,.39,.047,.15,q%2?'#fac067':'#e0633d');
        }
      }
    }
  }
  if(i===2||i===5||i===16){
    // Wood slat endcaps and contrasting espresso bar.
    for(const t of sides){
      const x=t*(edge-.42);
      for(let j=0;j<5;j++)box(x+.092*(j-2),1.36,.142,.058,2.66,.088,oak);
      box(x,2.65,.085,.52,.095,.24,glow);
    }
    if(i===2)espressoBar(f);
    if(i===5)for(const t of sides)for(let j=0;j<9;j++){
      box(t*(3.67+j*.29),3.15,.188,.24,.745,.031,j%2?'#92441e':'#24402f');
    }
  }
  if(i===6){
    // PRONTO has a charcoal hanging fascia and a brick service wall.
    for(let row=0;row<7;row++)for(let n=0;n<11;n++){
      const x=(n-6)*.534+(row%2)*.258;
      box(x,1.22+.24*row,.143-d,.505,.227,.057,(row+n)%3===0?'#713d2f':'#954d34');
    }
    sign('☀',-2.09,3.19,.192,.62,.58,black,'#ffd945');
  }
  if(i===4){
    for(const t of sides)for(let k=0;k<3;k++){
      const x=(4.6+k*2.53)*t;
      box(x,2.27,.11,2.01,.65,.13,ivory);
      sign(['麺類','DRINK','FOOD'][k],x,2.27,.184,1.9,.573,['#158847','#344b90','#bb2824'][k]);
      box(x,1.21,.043,1.7,.33,.4,metal);
      box(x,1.32,.233,1.6,.17,.03,black);
    }
  }
}

function shopFront(f){
  const {i,box,sign,width:w,depth:d,layer,theme,closed}=f;
  const deep=d>7,kiosk=d<2;
  const grocer=[7,8,15,17].includes(i);
  const wood=[2,3,5,6,14].includes(i);
  const trim=wood?walnut:grocer?metal:graphite;
  const half=w/2;
  layer();
  box(0,.021,-d*.5,w,.032,d,wood?'#b9936b':'#e4ded2');
  box(0,1.87,.055-d,w,3.74,.11,wood?'#926147':'#c7c2af');
  for(const t of sides){
    box((half-.053)*t,1.84,-d/2,.104,3.68,d,wood?'#6e4630':ivory);
    box((half-.105)*t,1.7,.02,.207,3.4,.33,trim);
  }
  layer('roof');
  box(0,3.73,-d/2,w,.15,d+.42,ivory);
  layer();
  if(i!==18)lightbox(f);
  // Renovation notices for the two closed East restaurants and FamilyMart.
  if(closed&&i!==18){
    box(0,1.36,0,w-.4,2.69,.13,'#848988');
    layer('detail');
    for(let q=0;q<23;q++)box(0,.08+q*.114,.071,w-.4,.034,.045,'#b6b8b6');
    sign('改修工事のため休業中',0,1.45,.117,2.3,.42,ivory,graphite);
    return;
  }
  if(grocer){convenience(f);return}
  if(i===18){
    box(0,1.43,0,w,2.83,.19,'#cfb494');
    sign('South Bento Stand',0,2.41,.114,5.75,.65,'#ede8e0',graphite);
    sign('19',-4.86,2.41,.114,.68,.49,graphite);
    box(0,1.43,.1,4.1,1.1,.03,walnut);
    box(0,.86,.22,4.43,.18,.43,'#fff7e9');
    sign('本日休業',0,1.39,.134,1.2,.35,ivory,graphite);
    return;
  }
  if(!kiosk&&i!==6){
    // A clear central doorway with sidelights and two slim bronze rails.
    for(const t of sides){
      const span=half-1.37;
      box((1.27+span*.5)*t,1.39,-.06,span,2.68,.049,'glass:#a5cad1');
      box((1.27+span*.5)*t,.195,-.035,span,.32,.084,trim);
      const panes=Math.ceil(span/1.68);
      for(let j=0;j<panes;j++)box((1.27+span*j/panes)*t,1.39,0,.074,2.69,.11,trim);
      box(1.373*t,1.16,.078,.042,.74,.042,ivory);
    }
  }
  if(i===12||i===1){
    for(let b=-2;b<=2;b++)box(b*.606,2.42,.177,.58,.55,.04,i===1?linen:'#20385c');
    sign(i===1?'う ど ん':'築地食堂',0,2.42,.208,1.6,.373,i===1?linen:'#20385c',i===1?graphite:ivory);
  }
  counter(f);
  layer('detail');trimStore(f);
  if(deep){
    for(const t of sides)for(let row=0;row<2;row++){
      const x=t*(half-1.63-2.15*row);
      table(f,x,-1.64,row+1);
      table(f,x,-4.62,row);
      pendant(f,x,-1.55,3.63);
      pendant(f,x,-4.62,3.63);
    }
    if(i===2){
      for(let k=0;k<14;k++)box(0,.05,-.37-k*.73,w-.176,.012,.014,'#795a43');
      for(let k=0;k<22;k++)box(.24*k-2.51,1.47,.114-d,.127,2.87,.26,'#583621');
    }
  }else if(!kiosk){
    for(let n=0;n<(w>=14?2:1);n++)table(f,half-1.6-1.92*n,-1.69,n);
  }
  if(!kiosk)for(const t of sides)planter(f,(half-.465)*t,.51);
  layer('glow');
  for(let n=0;n<Math.round(w/2.2);n++)box((n+.5)*w/Math.round(w/2.2)-half,2.653,.118,.28,.036,.125,glow);
  layer('detail');
  // Freestanding MENU board at the display side of the threshold.
  if(!kiosk){
    const x=-half+1.73;
    for(const t of sides)box(x+.345*t,.61,.312,.044,1.18,.052,walnut);
    box(x,.775,.328,.73,.96,.071,walnut);
    box(x,.775,.375,.65,.87,.035,graphite);
    sign('MENU',x,1.041,.403,.538,.173,graphite,glow);
    for(let k=1;k<=3;k++)sign(brands[i][k],x,1.006-.174*k,.403,.572,.135,graphite,ivory);
  }
}
function towerDining(kit){
  // Existing tables in tower-model form Al Porto's actual dining bay. Set them
  // here in place rather than adding another restaurant to the same floor.
  const g=kit.frame('dining',1058.8,816);
  g.layer(8);
  for(const s of sides){
    g.box(s*5.2,48.31,23.99,.12,2.62,.15,walnut);
    g.box(s*4.7,47.59,24,1.04,1.18,.62,walnut);
    g.box(s*4.7,48.24,24,1.11,.12,.7,linen);
    g.sign(s===1?'10':'RISTORANTE',s*4.7,47.8,23.665,.89,.26,pi,'#2c3339',glow);
  }
  g.box(0,49.8,24,10.53,.085,.18,'#b99950');
  g.layer(8,'detail');
  for(let j=0;j<4;j++)for(let i=-3;i<=3;i++){
    if(j>=2&&Math.abs(i)>4-j)continue;
    const x=3.36*i,z=26.62+3.32*j;
    for(const s of sides)for(const t of sides){
      g.column(x+s*.363,47.85,z+t*.364,.13,.029,ivory,8);
      g.box(x+s*.173,47.85,z+t*.354,.096,.028,.197,'#ac4430',.64);
    }
    g.column(x,47.954,z,.073,.235,'#7c978f',8);
    g.column(x,48.101,z,.121,.135,'#cd4d40',8);
  }
}

function flights(g,x,start,y,zEnd,top,w,count){
  for(let lane=0;lane<count;lane++){
    const cx=x+(lane-(count-1)/2)*(w+.18);
    escalator(g,[cx,y,start],[cx,top,zEnd],w,1,top===7?1:2);
  }
}

function restaurantAvenue(kit){
  const g=kit.frame('dining',898,899,diag);
  const {box,layer,sign}=g;
  layer(1);
  box(23,-.156,0,98,.31,9.1,'#ddd3c5');
  box(-13,-.17,8.5,26,.33,8.5,'#d7d0c2');
  box(26.4,-.18,-9.66,8.67,.35,11.7,'#d9d4ca');
  box(46.86,-.2,0,15.6,.36,21.8,'#d9d4ca');
  // Ceiling over the lane stops short of the up escalator. Its upper landing
  // meets the southeast edge of the 28 m-wide North Concourse deck.
  layer(1,'roof');
  box(21,4.37,.24,95,.34,8.94,'#dbdbd5');
  box(-13,4.34,8.62,26,.31,8.1,'#d9d9d2');
  layer(1);
  for(const s of sides){
    box(0,4,s*4.38,50,.48,.39,'#949592');
    box(42.7,4,s*4.38,23.4,.48,.39,'#949592');
    box(21,.005,s*3.32,94,.023,.232,'#7c6654');
  }
  box(-25.55,2.22,0,.22,4.55,9.26,'#aca393');
  sign('北コンコース レストラン街',-25.37,2.76,0,6,.77,pi*.5,'#42392d');
  layer(1,'detail');
  for(const t of sides){
    box(21,4.142,t*2.72,93.97,.092,.274,'#64584c');
    box(21,4.127,t*3.65,93.97,.116,.066,'#97846d');
    for(let j=1;j<6;j++)box(21,.001,t*.741*j,93.97,.006,.015,'#b3a28e');
    for(let j=0;j<2;j++)box(21,.013,t*(3.132+j*.379),93.97,.009,.039,'#966941');
  }
  for(let i=-24;i<=66;i+=3.56){
    layer(1,'detail');
    box(i,4.118,0,2.055,.146,.438,'#8d8d83');
    for(let k=0;k<5;k++)box(i+k*.712,.002,0,.013,.008,8.68,'#ad9e8c');
    for(const t of sides){
      box(i+.082,4.123,t*1.829,.618,.12,.289,metal);
      for(let j=0;j<5;j++)box(i+.082,4.053,t*1.829+(j-2)*.048,.574,.021,.022,graphite);
      box(i,4.116,t*3.65,.069,.126,1.375,'#97846d');
    }
    layer(1,'glow');
    box(i,4.039,0,1.876,.032,.312,'#fff1d5');
    for(const t of sides)box(i,4.093,t*2.72,2.08,.032,.154,'#fbcc8d');
  }
  layer(1);
  // Windows near the entrance to the restaurant street.
  for(const s of sides){
    for(let j=0;j<13;j++){
      const u=11.14+2.1*j;
      if(s===-1&&u<31)continue;
      box(u,2.07,s*4.37,.102,4.18,.112,'#a69f95');
      box(u+1.05,1.95,s*4.37,2.04,3.89,.029,'glass:#8dbac2');
      box(u+1.05,.41,s*4.37,2.11,.82,.14,'#e5dbc9');
    }
  }
  for(const [at,label] of [[23,'2F　↑　北コンコース'],[11,'レストラン街　1F'],[-9,'CAFE & RESTAURANT']]){
    for(const d of sides){
      box(at,3.83,d*1.55,.038,.68,.038,metal);
      sign(label,at+d*.06,3.18,0,4.04,.642,d*pi/2,'#473f36');
    }
    box(at,3.18,0,.11,.697,4.1,walnut);
  }
  flights(g,27.93,-.2,0,-15.61,7,1.73,2);
  layer(2);
  box(27.93,6.835,-15.784,4.26,.317,.641,'#c9c6ba');
  for(let j=0;j<4;j++)box(27.93,7.016,-16.006-j*.18,3.84,.026,.089,'#ffe08c');
  sign('レストラン街　↓ 1F',27.93,9.89,-15.83,5.2,.68,pi,'#472f20');
  for(const t of sides)box(27.93+t*2.6,8.45,-15.83,.092,2.90,.092,walnut);
}

function eastMezzanine(kit){
  // The far end of the Galleria steps up again for the 3F Chinese restaurant.
  const g=kit.frame('dining',...east(300,0),pi*.5);
  g.layer(3);
  g.box(0,11.754,-17,31,.492,10.8,'#cdc7be');
  for(const s of sides){
    g.box(11.92*s,12.56,-11.69,6.86,1.12,.075,'glass:#95a7ad');
    g.box(11.92*s,13.12,-11.69,6.86,.09,.09,metal);
    g.box(s*12.39,9.39,-20,.42,4.78,.49,metal);
    g.box(s*7.55,12.545,-11.69,1.78,1.09,.075,'glass:#95a7ad');
    g.box(s*7.55,13.12,-11.69,1.78,.08,.09,metal);
  }
  for(const t of sides){
    g.box(t*6.37,11.754,-7.17,8.79,.49,8.98,'#cdc7be');
    g.box(t*6.37,12.55,-2.75,8.7,1.09,.095,'glass:#95a7ad');
    g.box(t*6.37,13.12,-2.75,8.7,.095,.098,metal);
    g.box(t*2.05,12.55,-7.23,.095,1.09,8.96,'glass:#95a7ad');
    g.box(t*2.05,13.12,-7.23,.095,.095,8.96,metal);
  }
  flights(g,0,.17,7,-11.64,12,1.57,2);
  g.layer(2);
  g.sign('香港飲茶楼 ↑ 3F',0,10.31,.09,4.83,.67,0,'#7c2821',glow);
  for(const s of sides)g.box(s*2.42,8.65,0,.084,3.34,.084,walnut);
}

function seating(kit){
  // Separate seating in the bus-terminal food court and three South levels.
  const court=fittings(kit,4);
  court.layer();
  court.box(0,-.13,7.6,27,.26,15.8,'#e9dfc8');
  for(const s of sides)court.box(13.48*s,2.62,7.6,.14,5.24,15.8,'glass:#abc9ca');
  court.layer('roof');
  court.box(0,5.22,7.6,27.1,.24,16,'#e8e6dc');
  for(const s of sides)court.box(8.9*s,4.95,6.44,.27,.13,11.9,glow);
  court.layer('detail');
  for(let n=-5;n<=5;n++)for(const k of [0,1,2]){
    if(Math.abs(n)!==2)table(court,n*2.19,3.84+k*3.54,k+n);
  }
  const south=fittings(kit,18);
  south.layer('detail');
  for(let i=0;i<14;i++)for(const z of [2.1,-8.41])table(south,-44+3.21*i,z,i);
  const food=fittings(kit,19);
  food.layer('detail');
  for(const t of sides)for(let k=0;k<2;k++)table(food,3.53*t,2.21+k*2.96,k);
}

export function buildRestaurants(kit){
  restaurantAvenue(kit);
  eastMezzanine(kit);
  towerDining(kit);
  for(let i=0;i<frames.length;i++)if(i!==9)shopFront(fittings(kit,i));
  seating(kit);
}
