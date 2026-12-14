import {model,outlines} from './location.js';

// Ground plan in local GSI pixels, referenced to the standard map and aerial
// imagery at z16 (NW tile 58216/25817). Only the foreground carries labels.
const quay=[
  [-1600,-1400],[1800,-1400],[1800,-235],[528,-80],[533,124],
  [478,225],[501,291],[566,500],[410,758],[398,758],[96,292],
  [-78,402],[-75,448],[-123,479],[-141,456],[-152,395],
  [-201,327],[-1600,1206]
];
const westBank=[[-1600,1460],[-15,416],[690,1500],[-1600,1500]];
const roads=[
  [[-660,485],[-178,180],[118,-9],[724,-389]],
  [[-356,341],[-122,191],[47,86],[368,-118]],
  [[-474,474],[-68,219],[101,113],[330,-31]],
  [[-232,-120],[-81,114],[39,300]],
  [[-203,143],[-156,211],[-131,276],[-80,374]],
  [[-124,93],[-46,205],[23,309]],
  [[-42,80],[14,164],[84,270]],
  [[-130,-405],[146,28],[210,128],[264,209],[275,249],[305,314],[479,584]],
  [[-498,637],[58,287],[149,226],[322,115],[452,29],[447,-4],[414,-154]],
  [[221,-251],[305,-124],[339,-61],[378,78]],
  [[297,-136],[364,-39],[393,68]],
  [[130,243],[116,255],[119,289],[153,341],[232,461],[322,610],[400,730]],
  [[308,316],[441,233],[476,213],[446,103],[452,29]],
  [[312,315],[317,328],[301,344],[274,364],[270,381],[338,479],[358,520],[379,529],[405,521],[428,499],[530,436]],
  [[337,364],[422,340],[489,318]],
  [[363,406],[473,379],[504,371]],
  [[476,213],[463,238],[489,318],[504,371],[530,436],[514,521],[418,690],[380,690],[340,638]],
  [[-242,337],[-133,504],[14,728]]
];
const plaza=[[44,48],[72,89],[103,141],[110,170],[146,231],[164,256]];
const rail=[[-120,-395],[151,23],[194,90],[211,118],[216,131],[217,143],[215,157],[209,169],[203,176],[191,185],[67,270],[-503,630]];
const rinkai=[[-451,354],[-142,161],[74,27],[180,-39],[262,-102],[444,-223]];
const parks=[
  [[-184,284],[-113,244],[-56,321],[-93,351],[-145,386]],
  [[-140,409],[-68,365],[-70,429],[-119,458]],
  [[-233,302],[-9,161],[37,128],[77,96],[91,126],[28,162],[-217,323]],
  [[-4,75],[38,50],[74,107],[101,141],[40,169],[7,122]],
  [[107,120],[150,91],[173,105],[127,133]],
  [[202,61],[263,21],[322,-10],[356,62],[257,126],[231,107]],
  [[241,-92],[299,-128],[342,-30],[282,4]],
  [[247,181],[279,159],[305,208],[279,211],[269,192]],
  [[129,260],[157,238],[186,258],[155,279]],
  [[154,348],[166,343],[213,415],[204,421]],
  [[228,467],[240,460],[278,520],[266,526]],
  [[451,200],[460,186],[468,211],[329,302],[323,288]]
];
const trees=[
  [[-142,257],[39,143],14],[[39,118],[59,102],3],[[26,92],[53,132],5],
  [[87,86],[102,114],4],[[262,109],[342,57],8],[[219,60],[288,17],7],
  [[138,257],[155,247],3],[[157,350],[197,410],7],[[332,294],[440,224],10]
];
const shade=['#a0cdbb','#96c7b8','#b0d9bd'];
const blend=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const shift=(points,x,y)=>points.map(([a,b])=>[a+x,b+y]);

export function waterfront(ctx,project,scale,flat){
  const point=([x,y])=>{const [a,b]=model([x,y]);return project(a,0,b)};
  const origin=point([0,0]),right=point([1,0]),down=point([0,1]);
  const path=pts=>{
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
  };
  const fill=(pts,color,edge,width=.8)=>{
    path(pts);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
  };
  const line=(pts,width,color)=>{
    path(pts);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  const dot=([x,y],r,color)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  };
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';
  // The camera is orthographic. Use its two ground axes so that road widths,
  // circles and dashes rotate and foreshorten with the venue polygons.
  ctx.save();
  ctx.transform(right[0]-origin[0],right[1]-origin[1],down[0]-origin[0],down[1]-origin[1],origin[0],origin[1]);
  ctx.fillStyle='#c8e7f4';ctx.fillRect(-3000,-3000,6000,6000);
  for(const bank of [quay,westBank]){
    fill(bank,'#e9eff3','#d7eef7',24);
    fill(bank,'#e9eff3','#eef9fc',8);
    fill(bank,'#e9eff3','#a9c7d6',1.4);
  }
  // Public plaza, delivery yards and the eastern exhibition apron.
  fill([[103,290],[120,254],[221,191],[296,295],[254,309],[313,413],[286,508],[256,509]],'#f5f8fb');
  fill([[253,158],[450,23],[469,215],[319,309],[263,218]],'#f7f9fc');
  fill([[276,364],[307,342],[392,490],[354,505],[304,419]],'#dce7ed');
  fill([[353,411],[510,371],[524,427],[391,471]],'#dfe8ef');
  for(let i=0;i<6;i++)line([[283+5*i,364-3*i],[364+5*i,489-3*i]],1.6,'#f9fbfc');
  for(let i=0;i<5;i++)line([[369+5*i,415+9*i],[505+3*i,381+9*i]],1.4,'#f9fbfc');
  for(const park of parks)fill(park,'#cfe7d9');
  // Stone and Light Plaza, Flower Plaza and the adjacent disaster park.
  dot([78,131],18,'#e4efe7');dot([78,131],12,'#d1e8d8');
  dot([296,52],32,'#eaf3e9');dot([296,52],28,'#cbe5d5');
  line([[259,108],[285,64],[309,14],[322,-6]],3,'#f5faf3');
  line([[237,73],[274,71],[337,31]],3,'#f5faf3');
  // Road casings are drawn together to avoid borders at intersections.
  for(const route of roads)line(route,10,'#d6e2e9');
  for(const route of roads)line(route,8,'#fcfdff');
  line(roads[0],17,'#d1dfe7');line(roads[0],14,'#f8fbfd');line(roads[0],2,'#d6e5eb');
  line(roads[8],2,'#e4ecf2');
  // Ferry landing and the narrow walking bridge west of the station.
  line([[115,321],[89,337]],5,'#94b7c8');
  line([[115,321],[89,337]],3,'#f9fcfd');
  line([[-53,356],[-53,461],[-32,523],[-41,632]],11,'#bdcfdc');
  line([[-53,356],[-53,461],[-32,523],[-41,632]],8,'#fdfefe');
  const walks=[
    plaza,[[-239,323],[-90,228],[76,126],[167,69]],
    [[74,27],[83,44],[64,76]],[[151,23],[123,42],[94,67],[76,96]],
    [[68,270],[117,238],[151,234],[162,256]],
    [[115,320],[149,299],[182,278],[214,262],[254,237]],
    [[267,228],[284,222],[414,142],[440,137]],
    [[179,313],[208,339],[259,420]]
  ];
  for(const [i,walk] of walks.entries()){
    line(walk,i===0?17:11,'#d3dfde');
    line(walk,i===0?14:9,'#fffdf4');
  }
  // A muted line beneath the streets for Rinkai and a solid elevated Yurikamome track.
  ctx.setLineDash([5,4]);line(rinkai,2.6,'#819cb6');ctx.setLineDash([]);
  line(shift(rail,1,2),6,'#8bafc53b');
  line(rail,6,'#aec4d8');line(rail,4.5,'#ffffff');line(rail,2,'#619fc1');
  for(const [a,b,count] of trees){
    for(let i=0;i<count;i++){
      const pos=blend(a,b,i/(count-1)),r=3.2+(i%3)*.55;
      dot([pos[0]+1,pos[1]+1.3],r,'#48896b22');dot(pos,r,shade[i%3]);
    }
  }
  // Closed East 4–6. Match the bays opposite the Galleria, without an active hall colour.
  for(const bay of [outlines.e1,outlines.e2,outlines.e3]){
    const block=shift(bay,-19,-73);
    fill(block,'#dfe6ec','#b0c0ce',1.2);
    for(let n=1;n<10;n++){
      const t=n/10;
      line([blend(block[0],block[1],t),blend(block[3],block[2],t)],.9,'#f1f5f8');
    }
    line([block[0],block[2]],1,'#c4d0db');line([block[1],block[3]],1,'#c4d0db');
  }
  ctx.restore();

  // The Conference Tower's four inverted pyramids are part of the backdrop.
  // Sort by projected depth so the supports remain behind the nearest roof.
  const lift=([x,y],h)=>{
    const [a,b]=model([x,y]);
    return project(a,flat?0:h,b);
  };
  const center=([u,v])=>[188+.846*u+.533*v,298-.533*u+.846*v];
  const modules=[[-11,-11],[11,-11],[-11,11],[11,11]];
  modules.sort((a,b)=>point(center(a))[2]-point(center(b))[2]);
  for(const [u,v] of modules){
    const square=(r,h)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([dx,dy])=>lift(center([u+dx,v+dy]),h));
    const sides=(lower,upper,shades)=>{
      const order=[0,1,2,3],depth=i=>lower[i][2]+lower[(i+1)%4][2];
      order.sort((a,b)=>depth(a)-depth(b));
      for(const i of order){
        const j=(i+1)%4;
        fill([lower[i],lower[j],upper[j],upper[i]],shades[i%2],'#acc1d3',.45);
      }
    };
    const top=square(10.65,13);
    if(!flat){
      sides(square(3.3,0),square(3.3,7),['#a9bed2','#c8d8e4']);
      sides(square(4.1,7),top,['#bcd1e2','#d1e2ee']);
    }
    fill(top,'#fafcfe','#9eb7ca',.8);
    fill(square(6,13.1),'#ccdeeb','#b3cbdc',.6);
    if(scale>1.6)for(const dx of [-3,0,3]){
      line([-5,5].map(dy=>lift(center([u+dx,v+dy]),13.2)),.65,'#f7fafc');
    }
  }
  ctx.restore();
}
