import * as T from './three-lib.js';
import {traceRoute} from './approach.js';
import {sitePoint} from './architecture.js';

const $=id=>document.getElementById(id);
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const focus=el=>{if(!document.querySelector('dialog[open]'))el.focus({preventScroll:true})};
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const keys={e:'u',q:'d',w:'f',s:'b',a:'l',d:'r',arrowup:'f',arrowdown:'b',arrowleft:'l',arrowright:'r',shift:'fast'};
const head=1.66;

// An elevated stripe of chevrons is a guide layer, not part of the site geometry.
function arrows(track,color){
  const positions=[],white=[];
  for(let d=.8;d<track.length;d+=2.75){
    const a=track.sample(d),b=track.sample(d+1.2),dx=b.x-a.x,dz=b.z-a.z;
    const v=(u,t)=>[a.x+t*dx-u*dz,a.y+.225+t*(b.y-a.y),a.z+t*dz+u*dx];
    const add=(verts,w,t)=>{
      for(const s of [-1,1]){
        const A=v(0,.22),B=v(0,.96),C=v(w*s,.42),D=v(w*s,-.12);
        for(const p of [A,B,C,A,C,D])verts.push(p[0],p[1]+t,p[2]);
      }
    };
    add(positions,.59,0);add(white,.34,.012);
  }
  const group=new T.Group();
  for(const [arr,tint] of [[positions,color],[white,'#faffff']]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:tint,side:T.DoubleSide})));
  }
  return group;
}

export function makeWalk({scene,canvas,camera,nav,request,on,spots,back}){
  const down=new Set(),foot=new T.Vector3(),stick=$('walk-stick'),joy=stick.firstElementChild;
  let index=0,dir=0,tilt=0,goalDir=0,goalTilt=0,drag=null,stickId,dx=0,dz=0;
  let fw=0,side=0,lift=0,kick=0,height=0,phase=0,bob=0,flight=false,vertical=0;
  let track,routeMesh,distance=0,playing=false,rate=1,offset=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const controls=$('walk-controls'),panel=$('trip-panel'),range=$('trip-distance');
  function pause(){
    playing=false;$('trip-play').textContent='继续';request();
  }
  function cancel(){
    clear();
    if(routeMesh){
      scene.remove(routeMesh);for(const obj of routeMesh.children){obj.geometry.dispose();obj.material.dispose()}
      routeMesh=null;track=null;playing=false;
    }
    panel.hidden=true;controls.hidden=false;
  }
  function clear(){
    down.clear();dx=dz=kick=side=fw=lift=vertical=0;
    drag=null;stickId=null;joy.style.transform='';stick.classList.remove('moving');
  }
  function view(){
    camera.position.set(foot.x,height+head+bob,foot.z);
    camera.rotation.set(tilt,dir,0,'YXZ');
    const y=camera.position.y;
    const value=(y<10?y.toFixed(1):Math.round(y))+'m';
    if($('eye-height').textContent!==value)$('eye-height').textContent=value;
  }
  function enter(){
    camera.fov=69;camera.near=.055;camera.far=1900;camera.updateProjectionMatrix();
    if(!canvas.closest('[hidden]'))focus(canvas);
  }
  function setFlight(v){
    flight=v;
    if(!v){
      const ground=nav.floor(foot.x,foot.z,foot.y-30,30.65);
      foot.y=Number.isFinite(ground)?Math.max(0,ground):0;
    }
    $('walk-fly').textContent=v?'自由飞行':'贴地行走';
    $('walk-fly').setAttribute('aria-pressed',String(v));
  }
  function setSpot(n){
    $('tour-menu').hidden=true;cancel();index=(n+spots.length)%spots.length;enter();
    const [name,f,x,z,h,tx,tz,ty]=spots[index];
    $('spot-name').textContent=f+' · '+name;
    $('model-position').textContent=String(index+1).padStart(2,'0')+' / '+spots.length;
    foot.copy(sitePoint(x,z,h-head));height=foot.y;bob=0;setFlight(false);
    // Preserve the specified eye height at high overlooks.
    if(Math.abs(h-head-foot.y)>.95){foot.y=h-head;setFlight(true)}
    height=foot.y;
    const t=sitePoint(tx,tz,ty).sub(foot);
    goalDir=dir=Math.atan2(-t.x,-t.z);
    goalTilt=tilt=Math.atan2(t.y-head,Math.hypot(t.x,t.z));
    view();request();
  }
  function seek(d,snap=false){
    distance=d>=track.length-.21?track.length:clamp(d,0,track.length);
    const p=track.sample(distance);
    // Gently arc around corners. The ramp lips remain attached to the ground.
    foot.copy(p).multiplyScalar(.5).addScaledVector(track.sample(distance-1.35),.25).addScaledVector(track.sample(distance+1.35),.25);
    const t=track.sample(distance+3.9).sub(track.sample(distance-1.1));
    goalDir=Math.atan2(-t.x,-t.z)+offset;
    if(snap){dir=goalDir;tilt=goalTilt=-.024}
    height=foot.y;bob=0;view();
    range.value=distance;
    const near=track.points.find(q=>q.name&&q.d>distance+2)||track.points.at(-1);
    $('trip-next').textContent=(distance>=track.length?'已到达 · ':'→ ')+near.name;
    $('trip-left').textContent='余 '+Math.ceil(track.length-distance)+' m';
    if(distance>=track.length){pause();$('trip-play').textContent='重播'}
    request();
  }
  function start(r){
    cancel();enter();setFlight(false);controls.hidden=true;panel.hidden=false;
    track=traceRoute(r);routeMesh=arrows(track,r.color);scene.add(routeMesh);
    offset=0;range.max=Math.ceil(track.length);
    $('model-position').textContent=r.gate==='east'?'东区':'西／南区';
    $('trip-from').textContent=track.points[0].name;
    $('trip-panel').style.setProperty('--path',r.color);
    seek(0,true);playing=!reduce;$('trip-play').textContent=playing?'暂停':'出发';
  }
  $('trip-play').onclick=()=>{
    if(playing)pause();
    else{
      if(distance>=track.length)distance=0;
      offset=0;goalTilt=-.024;playing=true;$('trip-play').textContent='暂停';request();
    }
    focus(canvas);
  };
  $('trip-rate').onclick=()=>{
    rate=rate===1?2:rate===2?4:1;
    $('trip-rate').textContent=rate+'×';focus(canvas);
  };
  range.oninput=()=>{pause();offset=0;seek(+range.value,true)};
  $('trip-close').onclick=()=>{cancel();back()};
  function takeOver(){
    if(!track)return;
    const y=foot.y;cancel();foot.y=y;
    $('spot-name').textContent='自由漫游';
    $('model-position').textContent='3D';request();
  }
  $('walk-fly').onclick=()=>{takeOver();setFlight(!flight);focus(canvas);request()};
  $('spot-prev').onclick=()=>setSpot(index-1);
  $('spot-next').onclick=()=>setSpot(index+1);
  $('spot-name').onclick=()=>{$('tour-menu').hidden=!$('tour-menu').hidden};
  spots.forEach(([label,floor],n)=>{
    const b=document.createElement('button');
    b.textContent=floor+' · '+label;b.onclick=()=>{setSpot(n);$('tour-menu').hidden=true};
    $('tour-menu').append(b);
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#walk-controls'))$('tour-menu').hidden=true;
  });
  function joystick(e){
    if(e.pointerId!==stickId)return;
    const r=stick.getBoundingClientRect(),u=e.clientX-r.left-r.width/2,v=e.clientY-r.top-r.height/2;
    const len=Math.hypot(u,v),L=r.width*.32,scale=Math.max(len,L);
    dx=u/scale;dz=-v/scale;
    joy.style.transform='translate('+dx*L+'px,'+(-dz*L)+'px)';request();
  }
  stick.onpointerdown=e=>{takeOver();stick.setPointerCapture(e.pointerId);stickId=e.pointerId;stick.classList.add('moving');joystick(e)};
  stick.onpointermove=joystick;
  stick.onlostpointercapture=e=>{if(stickId===e.pointerId){stickId=null;dx=dz=0;stick.classList.remove('moving');joy.style.transform='';request()}};
  for(const b of document.querySelectorAll('[data-step]')){
    b.onpointerdown=e=>{
      takeOver();b.setPointerCapture(e.pointerId);
      vertical=b.dataset.step==='u'?1:-1;setFlight(true);request();
    };
    b.onlostpointercapture=()=>{vertical=0;request()};
    b.onclick=e=>{takeOver();setFlight(true);lift=(b.dataset.step==='u'?1:-1)*3.4;focus(canvas);request()};
  }
  canvas.addEventListener('pointerdown',e=>{
    focus(canvas);
    if(!on()||drag)return;
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId];request();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag[2]!==e.pointerId||!on())return;
    const scale=e.pointerType==='touch'?.0053:.0039;
    const turnBy=(drag[0]-e.clientX)*scale;
    offset+=turnBy;goalDir+=turnBy;goalTilt=clamp(goalTilt+(drag[1]-e.clientY)*scale,-1.46,1.46);
    drag=[e.clientX,e.clientY,e.pointerId];request();
  });
  canvas.onlostpointercapture=e=>{if(drag?.[2]===e.pointerId){drag=null;request()}};
  canvas.addEventListener('wheel',e=>{
    if(!on())return;
    e.preventDefault();takeOver();kick=clamp(kick-e.deltaY*.055,-10,10);request();
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!on()||e.altKey||e.ctrlKey||e.metaKey)return;
    const id=keys[e.key.toLowerCase()];
    if(id){
      if(id!=='fast')takeOver();
      if(!e.repeat){
        if(id==='f'||id==='b')fw+=(id==='f'?1:-1)*1.08;
        if(id==='r'||id==='l')side+=(id==='r'?1:-1)*1.08;
        if(id==='u'||id==='d'){setFlight(true);lift+=(id==='u'?1:-1)*2.8}
      }
      down.add(id);
    }
    else if(e.key===' '&&track&&!e.repeat)$('trip-play').click();
    else return;
    e.preventDefault();request();
  });
  canvas.addEventListener('keyup',e=>{down.delete(keys[e.key.toLowerCase()]);if(on())request()});
  canvas.addEventListener('blur',()=>{down.clear()});
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else request()});
  function tick(dt){
    const k=id=>Number(down.has(id));
    const smooth=(speed)=>1-Math.exp(-dt*speed);
    const advancing=playing&&!document.querySelector('dialog[open]');
    if(track&&advancing)seek(distance+dt*rate*2.35);
    const diff=turn(dir,goalDir);
    dir+=diff*smooth(29);tilt+=(goalTilt-tilt)*smooth(28);
    if(!track){
      let a=k('f')-k('b')+dz,b=k('r')-k('l')+dx,up=k('u')-k('d')+vertical;
      const gain=Math.max(1,Math.hypot(a,b)),speed=(k('fast')?6.45:stickId!=null?4.35:2.45)*(flight?1.55:1);
      if(up&&!flight)setFlight(true);
      fw+=(a/gain*speed+kick-fw)*smooth(a?10:14);
      side+=(b/gain*speed-side)*smooth(12);lift+=(up*4.9-lift)*smooth(12);
      kick*=Math.exp(-dt*7);
      const x=(-Math.sin(dir)*fw+Math.cos(dir)*side)*dt,z=(-Math.cos(dir)*fw-Math.sin(dir)*side)*dt;
      if(flight){foot.x+=x;foot.z+=z;foot.y=clamp(foot.y+lift*dt,-1.12,90)}
      else nav.move(foot,x,z);
      height+=(foot.y-height)*smooth(22);
      const v=Math.hypot(fw,side);
      phase+=Math.min(15,v*5.8)*dt;
      bob=flight||reduce?0:Math.sin(phase)*.016*Math.min(1,v*.52);
    }
    view();
    const moving=advancing||down.size>0||vertical||dx||dz||Math.abs(fw)+Math.abs(side)+Math.abs(lift)>.008||
      Math.abs(foot.y-height)>.005||Math.abs(diff)+Math.abs(goalTilt-tilt)>.00025;
    if(moving)request();
    return !!moving;
  }
  return {tick,cancel,clear,setSpot,start,reset:()=>track?seek(0,true):setSpot(index),
    move:n=>{takeOver();kick=10*n;request()}};
}
