import * as T from './three-lib.js';
import {exhibitionFront} from './expo-model.js';
import {frames,facing,placement} from './booth-model.js';
import {LAYOUTS,halls} from './atlas.js';
import {sitePoint} from './architecture.js';

// Original low-poly winter clothing. Skinning channels identify the two legs,
// the two sleeves and the bag. Each stride is phase-shifted per instance.
const coats=['#313945','#574456','#788893','#434c64','#b96742','#4c686b','#3a424a','#997a60','#e6cdae','#453f55','#8d5f72','#4770a1'];
const accents=['#dc7942','#5292ac','#d1c4af','#86a594','#6e8cba','#f1b344'];
const hair=['#252531','#2c262b','#5d453a','#282634','#775043','#332834'];
function figure(i,simple){
  const verts=[],rgb=[],bones=[],dark='#272b38',skin=['#e2a87e','#edb996','#d49878','#f5c5a0'][i%4],coat=coats[i];
  const boot=i%3?'#292d39':'#dad5ca',trouser=i%2?'#363947':'#3e5268';
  const trim=accents[(i*5+2)%6],n=simple?5:9;
  function tube(x,z,rows,color,bone=0,sides=n){
    const col=new T.Color(color);
    let last;
    for(const [y,w,d,u=0,v=0] of rows){
      const ring=[];
      for(let j=0;j<sides;j++)ring.push([x+u+w*Math.sin(j*6.283185/sides),y,z+v+d*Math.cos(j*6.283185/sides)]);
      if(last)for(let j=0;j<sides;j++){
        const k=(j+1)%sides;
        for(const p of [last[j],last[k],ring[k],last[j],ring[k],ring[j]]){
          verts.push(...p);rgb.push(col.r,col.g,col.b);bones.push(bone);
        }
      }
      last=ring;
    }
  }
  function patch(x,y,z,w,h,d,c,b=0){
    const a=w*.7,u=d*.7;
    tube(x,z,[[y-h*.5,0,0],[y-h*.49,a,u],[y+h*.49,a,u],[y+h*.5,0,0]],c,b,4);
  }
  for(const s of [-1,1]){
    tube(s*.098,0,[[.065,.068,.07],[.44,.073,.087,0,.016],[.91,.099,.119,-s*.012,0]],trouser,s);
    tube(s*.098,.04,[[0,.076,.14],[.069,.081,.145],[.128,.066,.084,0,-.04]],boot,s,6);
    tube(s*.213,0,[[.865,.059,.066,s*.071,.055],[1.11,.079,.09,s*.046,-.017],[1.356,.079,.091],[1.402,.029,.044,-s*.02,0]],coat,s*2);
    tube(s*.284,.057,[[.732,.027,.032,0,.025],[.789,.045,.066],[.882,.034,.04]],skin,s*2,6);
  }
  const hem=i%3?.83:.67;
  tube(0,0,[[hem,.245,.161],[1.07,.216,.142],[1.31,.23,.15],[1.383,.214,.139],[1.434,.089,.092]],coat);
  tube(0,0,[[1.361,.105,.098],[1.48,.068,.072],[1.53,.065,.066]],skin);
  tube(0,0,[[1.45,.05,.063,0,.034],[1.508,.102,.104,0,.018],[1.615,.107,.117],[1.694,.068,.086]],skin);
  tube(0,-.017,[[1.485,.09,.057,0,-.048],[1.564,.119,.099,0,-.021],[1.637,.123,.143],[1.702,.091,.105],[1.733,.002,.003]],hair[i%6]);
  if(i%3===1)tube(0,-.095,[[1.272,.097,.066],[1.51,.124,.068],[1.622,.098,.04]],hair[i%6]);
  if(i%4===2)tube(0,0,[[1.603,.127,.132],[1.64,.132,.135],[1.742,.089,.091],[1.787,0,0]],trim);
  tube(0,0,[[1.32,.167,.156],[1.445,.133,.141],[1.46,.075,.078]],i%3===0?trim:dark);
  if(i%2===0){
    tube(0,-.18,[[.876,0,0],[.92,.18,.109],[1.266,.172,.114],[1.353,.114,.08],[1.372,0,0]],dark);
    patch(0,1.025,-.287,.217,.149,.032,'#515e70');
    if(!simple)for(const s of [-1,1])tube(s*.154,.1,[[.994,.022,.023],[1.34,.026,.032],[1.395,.024,.023,0,-.085]],dark);
  }else{
    const b=2;
    patch(.333,.48,.071,.152,.423,.39,i%3===1?'#f4eadb':trim,b);
    if(!simple){
      for(const t of [-1,1])tube(.33,.07+t*.12,[[.657,.01,.01],[.786,.012,.013,-.04,-t*.111]],dark,b,4);
      patch(.415,.489,.074,.008,.2,.259,trim,b);
    }
  }
  if(!simple){
    for(const s of [-1,1]){
      patch(s*.044,1.564,.115,.021,.014,.015,dark);
      patch(s*.044,1.589,.116,.044,.009,.012,hair[i%6]);
      patch(s*.109,1.535,.004,.024,.048,.036,skin);
    }
    if(i%3!==0)tube(0,.063,[[1.447,.042,.05],[1.508,.104,.078],[1.545,.094,.078]],'#e4e8e7',0,7);
    else {patch(0,1.493,.124,.036,.009,.009,'#9c6764');patch(0,1.532,.126,.019,.031,.024,skin)}
    patch(0,1.11,.148,.013,.429,.012,dark);
    patch(.106,1.242,.142,.064,.037,.021,trim);
    if(i%4===1)patch(0,1.08,.165,.118,.157,.014,ivory);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('limb',new T.Float32BufferAttribute(bones,1));geo.computeVertexNormals();
  return geo;
}
const ivory='#fbf4e3';
const pool=80;
export function visitors(scene,nav){
  const root=new T.Group();scene.add(root);root.visible=false;
  const suit=new T.MeshLambertMaterial({vertexColors:true});
  suit.onBeforeCompile=s=>{
    s.vertexShader='attribute float limb; attribute vec2 stride;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float phase=stride.x;
      float gait=stride.y;
      float leg=sin(phase)*sign(limb);
      if(abs(limb)>.1){
        bool low=abs(limb)<1.5;
        float a=leg*gait*(low?-.42:.32);
        float pivot=low?.88:1.35;
        if(low&&position.y<.44){
          float bend=gait*max(0.,cos(phase)*sign(limb))*.69;
          transformed.yz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*(transformed.yz-vec2(.44,0.))+vec2(.44,0.);
        }
        transformed.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*(transformed.yz-vec2(pivot,0.))+vec2(pivot,0.);
      }
      transformed.y+=gait*(.021*cos(phase*2.)-.022)+.004*sin(phase)*max(0.,position.y-.75);
    `);
  };
  const instances=Array.from({length:coats.length*2},(_,i)=>{
    const geo=figure(i%coats.length,i>=coats.length);
    geo.setAttribute('stride',new T.InstancedBufferAttribute(new Float32Array(pool*2),2));
    const obj=new T.InstancedMesh(geo,suit,pool);obj.frustumCulled=false;root.add(obj);return obj;
  });
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;void main(){gl_FragColor=vec4(.03,.04,.065,.38*(1.-smoothstep(.01,.5,distance(st,vec2(.5)))));}'
  }),620);
  shadow.frustumCulled=false;root.add(shadow);
  let seed=1985;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const people=[],fixed=[],add=(p,a,dist=0,speed=0)=>{
    const person={p,a,dist,speed,variant:Math.floor(rand()*coats.length),size:.885+.156*rand(),t:rand()*42};
    (dist?people:fixed).push(person);
  };
  const zones={};
  for(const {id,category} of halls){
    const wing={w:'west',s:'south',e:'east'}[id[0]];
    const [ox,oz,theta]=frames[wing],base=sitePoint(ox,oz,category==='circle'?0:17);
    const pts=LAYOUTS[id].markers,flip=theta?-1:1;
    pts.forEach((a,i)=>{
      const {x,z}=placement(id,a),p=base.clone();p.x+=flip*x;p.z+=flip*z;
      const stall=category==='circle'?null:exhibitionFront(a,placement(id,a));
      const t=(stall?stall.yaw:facing(id,a,pts[i-1],pts[i+1]))+theta;
      for(const dir of [1,-1]){
        if(category==='circle'&&rand()>(dir>0?.32:.51))continue;
        const q=p.clone().addScaledVector(new T.Vector3(Math.sin(t),0,Math.cos(t)),stall?stall.D/2+(dir>0?.65:-1.39):dir*(.69+rand()*.28));
        if(!nav.blocked(q.x,q.z,q.y,.16)&&Number.isFinite(nav.floor(q.x,q.z,q.y,.4)))add(q,t+(dir>0?Math.PI:0)+rand()*.64-.32);
      }
    });
  }
  function lane(x,z,x1,z1,h,w,count,staticOnly=false){
    const a=sitePoint(x,z,h),b=sitePoint(x1,z1,h),t=Math.atan2(b.x-a.x,b.z-a.z),len=a.distanceTo(b);
    for(let i=0;i<count;i++){
      const offset=(rand()-.5)*w,v=rand(),p=a.clone().lerp(b,v);
      p.x+=Math.cos(t)*offset;p.z-=Math.sin(t)*offset;
      const ang=t+(offset>0?Math.PI:0);
      if(nav.blocked(p.x,p.z,h,.23)||!Number.isFinite(nav.floor(p.x,p.z,h,.37)))continue;
      let d=Math.min(v*len,(1-v)*len,3+rand()*10);
      if(staticOnly||i%5===0||d<1.2){add(p,t+rand()*6);continue}
      for(let u=1;u<d;u+=.62){
        if([-u,u].some(val=>{
          const x=p.x+Math.sin(t)*val,z=p.z+Math.cos(t)*val;
          return nav.blocked(x,z,h,.22)||!Number.isFinite(nav.floor(x,z,h,.37));
        })){
          d=u-.65;break;
        }
      }
      if(d>1)add(p,ang,d,.97+rand()*.57);
      else add(p,ang);
    }
  }
  for(const row of [[1058,664,1058,708,0,31,104],[1020,685,1096,685,0,13,62],
    [1059,941,1059,849,7,20,98],[906,816,1160,816,7,18,205],[787,816,482,816,7,2.1,126],
    [790,816,466,816,0,8,142],[871,880,787,834,7,9,76],[1171,764,1171,562,7,4,79],
    [888,909,928,869,0,4.6,23],[1059,1035,1059,939,7,13,73],
    [1025,1360,1025,1219,0,6,98],[951,1416,951,1291,0,8,78],[951,1381,1009,1381,0,4,36],
    [830,1341,830,1025,0,4,110],[1197,1012,1108,923,7,8,53],[1198,1012,1227,1010,7,6,14],[1099,1145,1099,1035,0,4,21],[807,1024,299,1024,0,4,128],
    [1124,517,1124,368,17,61,487],[974,642,1102,638,17,57,328],[993,645,993,735,17,43,281],
    [1020,683,1020,706,17,7,21],[365,869,397,942,0,36,183],[632,777,632,704,0,50,133]])lane(...row);
  for(const a of fixed){
    const k=Math.floor(a.p.x/32)*1000+Math.floor(a.p.z/32);
    (zones[k]??=[]).push(a);
  }
  const m=new T.Matrix4(),viewDir=new T.Vector3(),origin=new T.Vector3(),look=new T.Vector3();
  const candidates=[];
  function update(camera,seconds,reach=69){
    root.visible=true;camera.getWorldDirection(look);candidates.length=0;
    const near=camera.position;let count=0;
    const cx=Math.floor(near.x/32),cz=Math.floor(near.z/32);
    for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
      const batch=zones[x*1000+z];if(batch)candidates.push(...batch);
    }
    candidates.push(...people);
    for(const obj of instances)obj.count=0;
    for(const a of candidates){
      if(a.p.distanceToSquared(near)>(reach+13)**2||Math.abs(a.p.y-near.y)>23)continue;
      let angle=a.a;
      origin.copy(a.p);
      const t=seconds+a.t;
      if(a.dist){
        const k=(t*a.speed/a.dist+1)%4;
        const d=(2-Math.abs(k-2)-1)*a.dist;
        origin.x+=Math.sin(angle)*d;origin.z+=Math.cos(angle)*d;
        angle+=Math.PI*clamp01((k-1.89)*5)*clamp01((4-k)*5);
      }
      const dist=origin.distanceTo(near);
      if(dist>reach||dist<1.9||dist<3.5&&Math.abs(origin.y+1.58-near.y)<2&&look.dot(viewDir.subVectors(origin,near).normalize())>.855||look.x*(origin.x-near.x)+look.z*(origin.z-near.z)<dist*.25-2.3)continue;
      const obj=instances[a.variant+(dist>19?coats.length:0)];
      if(obj.count===pool)continue;
      m.makeRotationY(angle);m.scale(originScale.setScalar(a.size));m.setPosition(origin);
      obj.setMatrixAt(obj.count,m);
      obj.geometry.attributes.stride.setXY(obj.count++,a.dist?t*a.speed*4.86:t*1.87,a.dist?1:0);
      if(count<620&&dist<38){
        m.makeRotationX(-Math.PI/2);m.setPosition(origin.x,origin.y+.069,origin.z);shadow.setMatrixAt(count++,m);
      }
    }
    shadow.count=count;shadow.instanceMatrix.needsUpdate=true;
    for(const obj of instances){
      obj.visible=obj.count>0;
      if(obj.visible){obj.instanceMatrix.needsUpdate=true;obj.geometry.attributes.stride.needsUpdate=true}
    }
  }
  const originScale=new T.Vector3(),clamp01=x=>Math.min(1,Math.max(0,x));
  return {update,hide:()=>{root.visible=false}};
}
