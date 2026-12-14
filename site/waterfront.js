// The campus model uses the same schematic coordinates as the walking routes.
export function waterfront(ctx,project,scale,flat){
  const point=(x,z,y=0)=>project(x,flat?0:y,z);
  const poly=(pts,fill,edge=null,weight=.7)=>{
    ctx.beginPath();
    pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=weight;ctx.stroke()}
  };
  const sheet=(pts,fill,edge=null,y=0)=>poly(pts.map(([x,z])=>point(x,z,y)),fill,edge);
  const road=(pts,color,w=1,y=0)=>{
    ctx.beginPath();pts.forEach(([x,z],i)=>{const p=point(x,z,y);if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])});
    ctx.strokeStyle=color;ctx.lineWidth=Math.max(.55,w*scale);ctx.stroke();
  };
  const rect=(x,z,w,d,y)=>[point(x-w/2,z-d/2,y),point(x+w/2,z-d/2,y),point(x+w/2,z+d/2,y),point(x-w/2,z+d/2,y)];
  function tower(x,z,w,d,y,h,roof='#f4f8fc',a=1){
    const ground=rect(x,z,w*a,d*a,y),top=rect(x,z,w,d,y+h);
    if(!flat){
      const faces=top.map((p,i)=>({i,dist:p[2]+top[(i+1)%4][2]})).sort((a,b)=>a.dist-b.dist);
      for(const {i} of faces){
        const j=(i+1)%4;
        poly([ground[i],ground[j],top[j],top[i]],i%2?'#a8bfd6':'#cbdaea','#8eaac5',.45);
      }
    }
    poly(top,roof,'#9cb5cf',.65);
  }
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  const land=[[-122,-54],[95,-54],[97,36],[59,45],[31,54],[24,82],[-100,82],[-121,58]];
  sheet([[-140,-69],[124,-69],[124,94],[-140,94]],'#c7e6f4');
  for(let i=0;i<140;i++){
    const x=-137+i*79%255,z=-63+i*23%154;
    road([[x,z],[x+2+i%6,z]],'#ffffff80',.3);
  }
  sheet(land,'#e4ebf0','#b6cbd9');sheet([[-118,-50],[93,-50],[93,33],[45,40],[24,46],[-15,46],[-100,32],[-118,23]],'#f8fafc');
  const arterial=[[-122,38],[-94,38],[-70,42],[-48,43],[5,38],[33,41],[58,38],[92,31]];
  const promenade=[[-70,62],[-52,57],[-35,45],[-15,41],[-5,32]];
  const access=[[-76,-54],[-75,-22],[-74,10],[-77,32],[-98,52]];
  for(const r of [arterial,access,[[-115,24],[-112,-21],[-110,-47],[94,-47]],[[-65,77],[-46,67],[25,65]]]){
    road(r,'#bfcfdc',4);road(r,'white',3.4);
    ctx.setLineDash([scale*2,scale*1.5]);road(r,'#b7c8dc',.22);ctx.setLineDash([]);
  }
  sheet([[-108,14],[-92,18],[-95,36],[-113,30]],'#dbe6ec');
  for(let i=0;i<8;i++)road([[-110+i*2,18],[-111+i*2,26]],'white',.6);
  for(const g of [[[-71,10],[-34,9],[-33,32],[-59,34],[-71,24]],[[-29,42],[-3,33],[-2,43],[-13,49]],[[36,42],[66,34],[92,30],[63,40]],[[-65,62],[-42,48],[-33,50],[-62,68]]])sheet(g,'#c6e5d9');
  road(promenade,'#a6cdb7',8);road(promenade,'#fffbeb',5.8);
  road([[3,37],[2,27],[44,27],[54,20],[63,20],[63,-27]],'#d1dee7',5);
  road([[-39,40],[-36,22],[-30,21],[-24,21],[-16,18]],'white',2);
  const track=[[-90,79],[-86,48],[-83,37],[-76,34],[-61,34],[-49,46],[-30,59],[-19,60],[5,62],[16,73]];
  for(const [x,z] of track.slice(1,-1))tower(x,z,1.4,1.4,0,5.2);
  road(track,'#abc1d6',3.4,5.4);road(track,'#f9fdff',2.3,5.5);road(track,'#3897bd',.66,5.7);
  road([[-100,74],[-65,60],[-37,67],[-12,79]],'#7899b8',2);road([[-100,74],[-65,60],[-37,67],[-12,79]],'#fff',.6);
  for(const [x,z,w,d,h] of [[-100,57,12,13,5],[-73,67,12,7,6],[-46,70,18,9,7],[-32,70,8,7,8],[-58,49,11,8,9],[-46,54,7,7,12],[-35,32,7,9,2],[38,0,44,7,2],[-57,0,30,7,1.5],[-26,-2,14,10,2],[-68,0,6,8,1.5],[-58,21,11,8,2],[-108,-27,6,18,1.5]]){
    tower(x,z,w,d,0,h);
    if(h>5)tower(x,z,w*.58,d*.55,h,1,'#dee9f2');
  }
  // Four inverted pyramids of the Conference Tower on their support columns.
  for(const z of [44,54])for(const x of [9,19]){
    tower(x,z,2.8,2.8,0,8,'#b1c9d9');
    tower(x,z,9.6,9.6,8,7,'#f8fcff',.38);
    tower(x,z,5.7,5.7,15,.75,'#acc8df',.92);
    if(!flat)for(const a of [-1.8,0,1.8])road([[x+a,z-2.4],[x+a,z+2.4]],'#ecf5fb',.3,15.9);
  }
  for(const [x,z,dx,dz,n] of [[-68,29,3.1,.42,11],[-62,13,3,0,9],[-54,60,2.8,-2.1,13],[35,41,3,-.56,18],[-103,-36,0,3.7,12],[-6,63,3.2,.25,8]]){
    for(let i=0;i<n;i++){
      const [cx,cy]=point(x+i*dx,z+i*dz,1.65);
      const rad=scale*(.98+.13*(i%3));
      ctx.fillStyle='#91b3ab64';ctx.beginPath();ctx.ellipse(cx+rad*.27,cy+rad*.8,rad,rad*.65,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=['#87bfad','#76b3a5','#9dcdb0'][i%3];ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

