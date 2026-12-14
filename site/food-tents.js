import {pitch} from './architecture.js';

// Food examples and areas in C109CtlgNotes.pdf p.32. The pop-up stalls are
// illustrations, with no inferred vendors, prices, stall IDs or opening dates.
// Coordinates mark the visitor, with the serving side six metres ahead.
const stops=[
  [644,669,0,[['牛タン丼','焼きそば','grill','#ac3829'],['年越しそば','コーヒー','soup','#255875']]],
  [940,903,0,[['角煮まん','クレープ','bun','#bb5e3b'],['カフェ','クレープ','cafe','#317263']]],
  [1147,689,17,[['ザンギ','フライドポテト','fried','#b4492b'],['豚汁','牛タン串','soup','#384e73']]],
  [1068,574,17,[['みかんジュース','柑橘','citrus','#c56616']]],
  [276,818,0,[['串焼き','ケバブサンド','grill','#993e30'],['ドリンク','ケバブサンド','cafe','#146961']]]
];
const cream='#fff3d8',steel='#bdc8c8',dark='#28383f',wood='#c0894a',amber='#ffc35b';

function stall(g,h,offset,[dish,side,kind,ink]){
  const p=(x,y,z)=>[offset+x,h+y,z];
  const box=(x,y,z,w,b,d,c)=>g.box(...p(x,y,z),w,b,d,c);
  const post=(x,y,z,r,b,c)=>g.column(...p(x,y,z),r,b,c,10);
  const label=(s,x,y,z,w,b,bg,fg=cream)=>g.sign(s,...p(x,y,z),w,b,0,bg,fg);
  const bar=(a,b,w,c)=>g.beam(p(...a),p(...b),w,c);
  const floor=h===17?4:1;
  g.layer(floor,'tent');
  // Split the tent fly into triangular fabric panels with a raised ridge.
  for(const s of [-1,1]){
    const apex=p(s*.52,3.26,0);
    g.tri(p(s*1.5,2.49,-1.28),p(s*1.5,2.49,1.28),apex,cream);
    g.quad(p(-1.5,2.49,s*1.28),p(1.5,2.49,s*1.28),p(.52,3.26,0),p(-.52,3.26,0),ink);
    box(0,2.405,s*1.28,3,.17,.045,cream);
    box(s*1.48,2.405,0,.04,.17,2.58,ink);
    for(const t of [-1,1]){
      const x=s*1.372,z=t*1.153;
      box(x,1.253,z,.053,2.49,.053,steel);
      box(x,.138,z,.19,.275,.19,dark);
      bar([x,1.98,z],[x-.468*s,2.456,z],.038,steel);
      bar([s*1.5,2.503,t*1.28],[s*.52,3.276,0],.028,cream);
    }
    box(s*1.296,1.166,-.463,.063,2.25,1.131,cream);
  }
  box(0,1.26,-1.169,2.72,2.412,.043,'#ebdbc2');
  box(0,2.279,1.32,2.045,.448,.059,wood);
  label(dish,0,2.28,1.358,1.978,.393,ink);
  box(0,2.617,1.27,1.646,.239,.064,cream);
  label('ケータリング',0,2.617,1.309,1.604,.194,ink);
  for(let i=-4;i<=4;i++)box(.299*i,2.026,1.057,.278,.349,.031,i%2?cream:ink);
  // Timber counter and a pair of shelves along the rear canvas.
  box(0,.498,.759,2.623,.956,.693,ink);
  box(0,1.003,.759,2.71,.081,.78,wood);
  box(0,1.048,.759,2.691,.016,.762,cream);
  for(const s of [-1,1]){
    box(1.28*s,.49,1.112,.061,.97,.046,wood);
    box(0,.489+s*.376,1.114,2.57,.043,.045,wood);
  }
  label(side,0,.52,1.12,1.846,.47,ink);
  for(let k=0;k<2;k++){
    const y=.93+k*.51;
    box(0,y,-.946,2.423,.058,.39,wood);
    for(let i=-4;i<=4;i++){
      const col=[ink,wood,'#706243',cream][(i+4+k)%4];
      box(i*.243,y+.168,-.939,.197,.274,.17,col);
      box(i*.243,y+.179,-.85,.123,.092,.012,cream);
    }
  }
  if(kind==='cafe'||kind==='citrus'){
    for(let i=-1;i<=1;i++){
      const x=i*.31-.437;
      box(x,1.13,.721,.289,.139,.307,dark);
      post(x,1.407,.721,.125,.433,kind==='citrus'?'#fda623':['#6e3d26','#b9723e','#dbaf7b'][i+1]);
      post(x,1.634,.721,.139,.049,steel);
      box(x,1.257,.876,.051,.069,.089,dark);
    }
  }else if(kind==='soup'||kind==='bun'){
    const c=kind==='bun'?wood:steel;
    for(const x of [-.76,-.212]){
      post(x,1.09,.753,.239,.071,dark);
      post(x,1.277,.753,.214,.32,c);
      post(x,1.448,.753,.232,.046,c);
      box(x,1.502,.753,.148,.053,.067,dark);
      for(const t of [-1,1])box(x+t*.22,1.367,.753,.087,.05,.059,dark);
    }
  }else{
    box(-.502,1.131,.761,1.108,.146,.567,steel);
    box(-.502,1.22,.761,1.059,.065,.54,dark);
    for(let i=0;i<7;i++){
      const x=-.93+.143*i;
      box(x,1.27,.845,.017,.017,.562,wood);
      for(let j=0;j<3;j++)box(x,1.29,.604+j*.131,.101,.071,.115,(i+j)%3?wood:'#9d492b');
    }
  }
  // Low trays of samples on the right side, leaving the centre for service.
  box(.698,1.099,.8,.76,.082,.531,wood);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=.443+i*.252,z=.691+j*.222;
    if(kind==='citrus'){
      post(x,1.217,z,.099,.145,'#fc8b12');
      post(x,1.294,z,.071,.026,'#ffb22f');
      box(x,1.31,z,.039,.014,.021,'#4c723a');
    }else{
      const cup=kind==='cafe',bowl=kind==='bun'?cream:'#8e352b';
      post(x,1.198,z,cup?.068:.089,cup?.144:.098,cup?cream:bowl);
      post(x,cup?1.278:1.25,z,cup?.072:.096,.025,cup?dark:cream);
      if(!cup)post(x,1.276,z,.077,.037,kind==='bun'?cream:'#ca8341');
    }
  }
  for(const t of [-1,1]){
    const x=t*1.182;
    box(x,2.173,1.165,.016,.367,.016,dark);
    post(x,1.923,1.165,.109,.296,amber);
    for(let j=-2;j<=2;j++)post(x,1.923+.061*j,1.165,.112,.009,'#b86e3d');
    for(const s of [-1,1])post(x,1.923+.159*s,1.165,.08,.041,dark);
  }
  box(0,2.271,.113,1.853,.082,.172,steel);
  g.layer(floor,'glow');
  box(0,2.218,.113,1.785,.026,.103,'#ffdc89');
  g.layer(floor,'tent');
}

export function buildTents(kit){
  for(const [x,z,h,items] of stops){
    const g=kit.frame('dining',x,z-6/pitch);
    items.forEach((item,i)=>stall(g,h,(i-(items.length-1)/2)*3.132,item));
  }
}
