import {eastLink} from './east-plan.js';
import {makeDirections} from './directions.js';
import * as T from './three-lib.js';
import {traceRoute} from './approach.js';
import {sitePoint} from './architecture.js';

const $=id=>document.getElementById(id);
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const focus=el=>{if(!document.querySelector('dialog[open]'))el.focus({preventScroll:true})};
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const keys={e:'u',q:'d',w:'f',s:'b',a:'l',d:'r',arrowup:'f',arrowdown:'b',arrowleft:'l',arrowright:'r',shift:'fast'};
const head=1.66;

// Use the feet in each building's local metres. The east frame faces the
// opposite way to the site plan. Do not guess a storey from eye height.
const east=sitePoint(793,816),west=sitePoint(1058,590);
const link=sitePoint(...eastLink.from),axis=sitePoint(...eastLink.to).sub(link);
const linkLength=axis.length();
axis.normalize();
function locationName(p){
  const x=east.x-p.x,z=east.z-p.z;
  if(Math.abs(p.y-7)<.25){
    if(x>=-16&&x<=323&&Math.abs(z)<=18)return '2F · 东馆中央通道';
    const u=p.x-link.x,v=p.z-link.z,along=u*axis.x+v*axis.z;
    if(along>=0&&along<=linkLength&&Math.abs(u*axis.z-v*axis.x)<=eastLink.width/2)return '2F · 东连廊';
  }
  if(Math.abs(p.y)<.25){
    if(x>=0&&x<=281&&z>=27.5&&z<=116.5)return '1F · 东 '+(x<92.5?1:x<188.5?2:3)+' 馆';
    if(x>=-16&&x<=323&&Math.abs(z)<=12)return '1F · 东馆中央通道';
    if(x>=365&&x<=Math.min(490,426-(z+13)*64/102)&&z<=-13&&z>=-141)return '1F · 东 7 馆';
    if(Math.abs(p.x-west.x)<=46&&p.z-west.z>=51&&p.z-west.z<=151)return '1F · 西馆中庭';
  }
  return '自由漫游';
}

// An elevated stripe of chevrons is a guide layer, not part of the site geometry.
function arrows(track,color,nav){
  const positions=[],white=[];
  for(let d=.65;d<track.length;d+=track.dest?2.05:2.75){
    const a=track.sample(d),b=track.sample(d+1),dx=b.x-a.x,dz=b.z-a.z;
    // Do not draw a diagonal shortcut from one side of a turn to the other.
    if(b.distanceTo(a)<.99||!nav.segment(a,b,.23))continue;
    const v=(u,t)=>[a.x+t*dx-u*dz,a.y+(Math.abs(a.y-b.y)>.05?.229:.129)+t*(b.y-a.y),a.z+t*dz+u*dx];
    const add=(verts,w,t)=>{
      for(const s of [-1,1]){
        const A=v(0,.22),B=v(0,.96),C=v(w*s,.42),D=v(w*s,0);
        for(const p of [A,B,C,A,C,D])verts.push(p[0],p[1]+t,p[2]);
      }
    };
    add(positions,.225,0);add(white,.13,.012);
  }
  const group=new T.Group();
  for(const [arr,tint] of [[positions,color],[white,'#faffff']]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:tint,side:T.DoubleSide})));
  }
  if(track.dest){
    const p=track.points.at(-1).p;
    for(const [radius,y,tint] of [[.27,.157,color],[.19,.168,'#fff'],[.14,.175,color]]){
      const disc=new T.Mesh(new T.CylinderGeometry(radius,radius,.01,40),new T.MeshBasicMaterial({color:tint}));
      disc.position.copy(p);disc.position.y+=y;group.add(disc);
    }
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
  const spotName=$('spot-name'),position=$('model-position');
  let pinned=null;
  function locate(){
    if(track)return;
    if(pinned&&foot.distanceToSquared(pinned)<4&&Math.abs(pinned.y-foot.y)<.35)return;
    pinned=null;
    const name=flight?'自由漫游':locationName(foot);
    if(spotName.textContent!==name)spotName.textContent=name;
    if(position.textContent!=='3D')position.textContent='3D';
  }
  let incline=0,manual=false,offCourse=false;
  const directions=makeDirections(nav,spots,foot,begin),arrow=$('turn-arrow');
  $('navigate').onclick=()=>{
    if(playing)pause();
    if(flight)setFlight(false);
    clear();directions.choose();request();
  };
  $('destinations').addEventListener('close',()=>{focus(canvas);request()});
  function pause(){
    playing=false;$('trip-play').textContent='继续';request();
  }
  function cancel(){
    clear();pinned=null;
    if(routeMesh){
      scene.remove(routeMesh);for(const obj of routeMesh.children){obj.geometry.dispose();obj.material.dispose()}
      routeMesh=null;track=null;playing=false;
    }
    panel.classList.remove('walk-guide');manual=offCourse=false;incline=0;
    $('trip-play').disabled=false;arrow.hidden=true;panel.hidden=true;controls.hidden=false;
  }
  function clear(){
    down.clear();dx=dz=kick=side=fw=lift=vertical=0;
    drag=null;stickId=null;joy.style.transform='';stick.classList.remove('moving');
  }
  function view(){
    locate();
    camera.position.set(foot.x,height+head+bob,foot.z);
    camera.rotation.set(clamp(tilt+incline,-1.5,1.5),dir,0,'YXZ');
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
    spotName.textContent=f+' · '+name;
    position.textContent=String(index+1).padStart(2,'0')+' / '+spots.length;
    foot.copy(sitePoint(x,z,h-head));height=foot.y;bob=0;setFlight(false);
    // Preserve the specified eye height at high overlooks.
    if(Math.abs(h-head-foot.y)>.95){foot.y=h-head;setFlight(true)}
    pinned=foot.clone();
    height=foot.y;
    const t=sitePoint(tx,tz,ty).sub(foot);
    goalDir=dir=Math.atan2(-t.x,-t.z);
    goalTilt=tilt=Math.atan2(t.y-head,Math.hypot(t.x,t.z));
    view();request();
  }
  function guidance(){
    const left=track.length-distance;
    const action=track.points.find(o=>o.action&&(o.until??o.d)>distance+.05);
    const p=track.sample(distance+2.2).sub(foot);
    const turnBy=turn(Math.atan2(-p.x,-p.z),dir);
    const arrived=left<.45&&!offCourse;
    arrow.style.transform='rotate('+turnBy+'rad)';
    arrow.hidden=arrived;
    $('trip-next').textContent=arrived?'已到达':offCourse?'偏离路线':manual&&Math.abs(turnBy)>1.15?'转向箭头方向':
      action&&action.d-distance<38?((action.d-distance>1.6?Math.ceil(action.d-distance)+' m 后':'')+action.action):'直行';
    $('trip-left').textContent='剩余 '+Math.ceil(left)+' m';
    range.value=distance;
    if(manual)$('trip-play').textContent=offCourse?'重新规划':arrived?'重播':'跟走';
  }
  function begin(path,auto){
    cancel();enter();setFlight(false);controls.hidden=true;panel.hidden=false;
    position.textContent='导航';
    panel.classList.add('walk-guide');track=path;routeMesh=arrows(track,'#0679e6',nav);scene.add(routeMesh);
    offset=0;range.max=track.length;
    $('trip-from').textContent=track.dest.name;
    $('trip-panel').style.setProperty('--path','#0066c8');
    $('trip-close').textContent='结束';
    playing=auto&&!reduce;
    $('trip-play').textContent=playing?'暂停':'跟走';
    seek(0,true);
    focus(canvas);
  }
  function seek(d,snap=false){
    const next=d>=track.length-.05?track.length:clamp(d,0,track.length);
    // Keep the feet on the checked polyline. Anticipate turns with the
    // gaze only. At high speed visit intermediate positions along the route.
    const n=snap?1:Math.max(1,Math.ceil((next-distance)/.075));
    for(let i=1;i<=n;i++){
      const p=track.sample(snap?next:distance+(next-distance)*i/n);
      if(!nav.stand(p.x,p.z,p.y)){
        pause();range.value=distance;
        if(track.dest){manual=offCourse=true;$('trip-play').textContent='重新规划'}
        $('trip-next').textContent='前方通道受阻';
        return;
      }
    }
    distance=next;
    foot.copy(track.sample(distance));
    const look=track.dest?1.92:3.9;
    const t=track.sample(distance+look).sub(track.sample(distance-.58));
    if(track.dest?.face&&distance>track.length-2){
      const aim=track.dest.face.clone().sub(foot);
      t.lerp(aim,(1-(track.length-distance)/2)**2);
    }
    if(t.x*t.x+t.z*t.z>.00001)goalDir=Math.atan2(-t.x,-t.z)+offset;
    if(snap){dir=goalDir;tilt=goalTilt=-.076;incline=0}
    height=foot.y;bob=0;view();
    range.value=distance;
    if(track.dest)guidance();
    else{
    const near=track.points.find(q=>q.name&&q.d>distance+2)||track.points.at(-1);
    $('trip-next').textContent=(distance>=track.length?'已到达 · ':'→ ')+near.name;
    $('trip-left').textContent='余 '+Math.ceil(track.length-distance)+' m';
    }
    if(distance>=track.length){pause();$('trip-play').textContent='重播';$('trip-play').disabled=track.length<.01}
    request();
  }
  function start(r){
    cancel();enter();setFlight(false);controls.hidden=true;panel.hidden=false;
    $('trip-close').textContent='返回路线';track=traceRoute(r);routeMesh=arrows(track,r.color,nav);scene.add(routeMesh);
    offset=0;range.max=Math.ceil(track.length);
    position.textContent=r.gate==='east'?'东区':'西／南区';
    $('trip-from').textContent=track.points[0].name;
    $('trip-panel').style.setProperty('--path',r.color);
    seek(0,true);playing=!reduce;$('trip-play').textContent=playing?'暂停':'出发';
  }
  $('trip-play').onclick=()=>{
    if(playing)pause();
    else{
      if(manual&&(offCourse||distance<track.length-.45)){
        if(!directions.route(track.dest,true)){
          $('trip-next').textContent='请走回引导线';
        }else if(!playing&&track.length>.45){playing=true;$('trip-play').textContent='暂停';request()}
        return;
      }
      manual=offCourse=false;
      if(distance>=track.length)distance=0;
      offset=0;goalTilt=-.076;playing=true;$('trip-play').textContent='暂停';request();
    }
    focus(canvas);
  };
  $('trip-rate').onclick=()=>{
    rate=rate===1?2:rate===2?4:1;
    $('trip-rate').textContent=rate+'×';focus(canvas);
  };
  range.oninput=()=>{pause();manual=offCourse=false;offset=0;seek(+range.value,true)};
  $('trip-close').onclick=()=>{
    const inside=track.dest,arrived=!offCourse&&distance>=range.max-.5;
    cancel();
    if(!inside)back();
    else{
      if(arrived){spotName.textContent=inside.name;pinned=foot.clone()}
      else locate();
      position.textContent='3D';focus(canvas);request();
    }
  };
  function takeOver(exit=false){
    if(!track)return;
    if(track.dest&&!exit){manual=true;pause();return}
    const y=foot.y;cancel();foot.y=y;
    locate();request();
  }
  $('walk-fly').onclick=()=>{takeOver(true);setFlight(!flight);focus(canvas);request()};
  $('spot-prev').onclick=()=>setSpot(index-1);
  $('spot-next').onclick=()=>setSpot(index+1);
  spotName.onclick=()=>{$('tour-menu').hidden=!$('tour-menu').hidden};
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
      takeOver(true);b.setPointerCapture(e.pointerId);
      vertical=b.dataset.step==='u'?1:-1;setFlight(true);request();
    };
    b.onlostpointercapture=()=>{vertical=0;request()};
    b.onclick=e=>{takeOver(true);setFlight(true);lift=(b.dataset.step==='u'?1:-1)*3.4;focus(canvas);request()};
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
      if(id!=='fast')takeOver(id==='d'||id==='u');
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
    const stair=flight?null:nav.stair(foot.x,foot.z,foot.y);
    const onSteps=stair&&(stair.v-stair.y)/stair.len>.20;
    if(track&&advancing)seek(distance+dt*rate*(onSteps?1.38:2.35));
    const diff=turn(dir,goalDir);
    const yaw=diff*smooth(advancing&&track.dest?8:29);
    // Limit a single automatic turn on slow frames and at 4x playback.
    const limit=Math.min(.23,dt*8);
    dir+=advancing&&!drag?clamp(yaw,-limit,limit):yaw;
    tilt+=(goalTilt-tilt)*smooth(28);
    if(!track||manual){
      let a=k('f')-k('b')+dz,b=k('r')-k('l')+dx,up=k('u')-k('d')+vertical;
      const gain=Math.max(1,Math.hypot(a,b)),speed=(k('fast')?6.45:stickId!=null?4.35:2.45)*(flight?1.55:onSteps?.59:1);
      if(up&&!flight)setFlight(true);
      fw+=(a/gain*speed+kick-fw)*smooth(a?10:14);
      side+=(b/gain*speed-side)*smooth(12);lift+=(up*4.9-lift)*smooth(12);
      kick*=Math.exp(-dt*7);
      const x=(-Math.sin(dir)*fw+Math.cos(dir)*side)*dt,z=(-Math.cos(dir)*fw-Math.sin(dir)*side)*dt;
      if(flight){foot.x+=x;foot.z+=z;foot.y=clamp(foot.y+lift*dt,-1.12,90)}
      else if(onSteps){
        // Dampen small sideways deviations on an escalator, keeping
        // deliberate strafing and backwards movement under user control.
        const f=x*stair.dx+z*stair.dz,across=x*stair.dz-z*stair.dx;
        let sideStep=Math.abs(across)<Math.abs(f)*.68?across*.12:across;
        if(stair.lanes===2&&Math.abs(f)>.0001&&Math.abs(across)<Math.abs(f)*.68){
          const offset=(foot.x-stair.x)*stair.dz-(foot.z-stair.z)*stair.dx;
          const middle=(offset<0?-1:1)*stair.width*.5;
          sideStep+=clamp(middle-offset,-.55,.55)*smooth(2.3);
        }
        nav.move(foot,f*stair.dx+sideStep*stair.dz,f*stair.dz-sideStep*stair.dx);
      }else nav.move(foot,x,z);
      height+=(foot.y-height)*smooth(onSteps?11:16);
      const v=Math.hypot(fw,side);
      phase+=Math.min(15,v*5.8)*dt;
      bob=flight||reduce?0:Math.sin(phase)*(onSteps?.004:.013)*Math.min(1,v*.52);
    }
    if(manual&&track){
      const {along,error}=track.project(foot);
      distance=along;offCourse=error>2.4;guidance();
    }
    let slopeTilt=0;
    if(!flight&&!reduce&&!drag){
      if(track&&!manual){
        const d=track.sample(distance+3).sub(track.sample(distance-.45));
        slopeTilt=.68*Math.atan2(d.y,Math.hypot(d.x,d.z))*Math.cos(offset);
      }else if(onSteps){
        const align=-Math.sin(dir)*stair.dx-Math.cos(dir)*stair.dz;
        slopeTilt=align*Math.atan2(stair.v-stair.y,stair.len)*.65;
      }
    }
    incline+=(slopeTilt-incline)*smooth(5.2);
    view();
    const moving=advancing||Math.abs(incline-slopeTilt)>.001||down.size>0||vertical||dx||dz||Math.abs(fw)+Math.abs(side)+Math.abs(lift)>.008||
      Math.abs(foot.y-height)>.005||Math.abs(diff)+Math.abs(goalTilt-tilt)>.00025;
    if(moving)request();
    return !!moving;
  }
  function ahead(){
    if(track&&playing&&!manual)return [1,2,3,4,5,6,7,8].map(d=>track.sample(distance+d));
  }
  return {tick,cancel,clear,setSpot,start,guide:directions.guide,ahead,
    navigate(target){
      if(playing)pause();
      if(flight)setFlight(false);
      clear();directions.navigate(target);request();
    },
    reset:()=>{manual=offCourse=false;track?seek(0,true):setSpot(index)},
    move:n=>{takeOver();kick=10*n;request()}};
}
