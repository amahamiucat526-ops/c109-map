import {finishView} from './finish.js';
import * as T from './three-lib.js';
import {makeKit,sitePoint,floorY} from './architecture.js';
import {buildEast} from './east-model.js';
import {buildWest} from './west-model.js';
import {buildTower} from './tower-model.js';
import {buildConcourse} from './concourse.js';
import {buildGrounds} from './grounds.js';
import {buildBooths} from './booth-model.js';
import {shopPins} from './shop-layer.js';

const $=id=>document.getElementById(id);
const rad=Math.PI/180,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const levels=[[1,4],[2,10],[3,15],[4,22],[6,38],[7,45],[8,50]];
// Camera positions use master-plan pixels, storey height and eye offset in metres.
const stops=[
  ['西馆中庭','1F',1058,710,2.1,1058,651,13],
  ['入口大厅','2F',928,816,8.73,1011,816,13],
  ['东馆中央通道','2F',747,816,8.8,590,816,16],
  ['东 2 馆','1F',641,781,2.5,652,708,8.8],
  ['东 7 馆','1F',367,869,2.5,404,943,8],
  ['南馆连廊','2F',1175,742,8.7,1175,581,10.5],
  ['南 3 馆','4F',1124,512,19.1,1124,454,23],
  ['国际会议厅','7F',1042.6,816,45.3,1075,816,44.3],
  ['入口广场','2F',1059,932,8.68,1059,816,33],
];
const stores=[[971,889],[964,884],[952,876],[979,899],[1115,838],[1131,835],[910,799],[1014,841],[1007,800],[1059,847],[741,798],[735,833],[650,799],[652,833],[533,832],[784,834],[1114,783],[1170,527],[1170,531],[1170,531]];
const pt=(x,z,h)=>sitePoint(x,z,h);

export function createModel({openShop,initialMode='outside'}){
  const canvas=$('building-canvas'),host=$('model-wrap');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0xc0dcef);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),sky=new T.HemisphereLight(0xeef7ff,0xf0e4d9,1.95);
  const sun=new T.DirectionalLight(0xfff5df,2.22),bounce=new T.DirectionalLight(0xcce6ff,.6);
  scene.add(sky,sun,bounce,sun.target);
  sun.target.position.copy(pt(780,666,0));sun.position.copy(sun.target.position).add(new T.Vector3(-340,610,430));
  bounce.position.set(80,140,-90);
  const sc=sun.shadow.camera;
  Object.assign(sc,{left:-665,right:665,top:500,bottom:-500,near:10,far:1660});
  sc.updateProjectionMatrix();sun.castShadow=true;
  const mapSize=innerWidth<740?1536:3072;
  sun.shadow.mapSize.set(mapSize,mapSize);sun.shadow.normalBias=.28;sun.shadow.bias=-.00022;
  const camera=new T.PerspectiveCamera(38,1,.35,5400);
  const finish=finishView(renderer,camera);
  const orbit=new T.OrbitControls(camera,canvas);
  orbit.zoomToCursor=true;orbit.maxPolarAngle=1.54;orbit.minDistance=7;orbit.maxDistance=2800;
  orbit.screenSpacePanning=false;orbit.zoomSpeed=1.25;orbit.rotateSpeed=.73;
  const kit=makeKit(scene);
  for(const build of [buildGrounds,buildConcourse,buildEast,buildWest,buildTower,buildBooths])build(kit);
  const {layers}=kit.finish();
  const cut=new T.Plane(new T.Vector3(0,-1,0),4);
  const range=$('section-controls').querySelector('input');
  const levelBox=$('section-levels');
  const elements=shopPins.map((p,i)=>{
    const el=document.createElement('button');
    el.textContent=p.number;el.title=p.name+' · '+p.floor+'F';el.setAttribute('aria-label',el.title);
    el.className=p.closed?'closed':'';
    el.onclick=()=>openShop(i);$('building-shops').append(el);
    return {el,floor:+p.floor,p:pt(...stores[i],floorY[p.floor]+2)};
  });
  let mode='outside',active=false,food=false,frame=0,index=0,yaw=0,pitch=0,drag,activeStep=null;
  let full=true,isClose=false,previous=0,lastSize='',moving=false,settle=0;
  const keys=new Set(),point=new T.Vector3();
  const interactive=()=>active&&host.clientWidth>2&&host.clientHeight>2;
  const floorAt=h=>levels.filter(([n])=>floorY[n]<h).at(-1)?.[0]||1;
  function request(){
    if(!frame&&interactive())frame=requestAnimationFrame(draw);
  }
  function layout(){
    if(!interactive())return;
    const w=host.clientWidth,h=host.clientHeight,size=w+'|'+h;
    if(size===lastSize)return;
    lastSize=size;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2450000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    if(full&&mode!=='walk')overview();
    request();
  }
  function placeBehind(target,back,distance){
    orbit.target.copy(target);
    camera.position.copy(target).addScaledVector(back.normalize(),distance);
    camera.lookAt(target);orbit.update();
  }
  function overview(){
    const section=mode==='inside',upper=section&&cut.constant>=35;
    camera.fov=section?33:34;camera.near=5;camera.far=5800;camera.updateProjectionMatrix();
    if(upper){
      placeBehind(pt(1059,816,cut.constant-3),new T.Vector3(.12,2,1),225*Math.max(1,1/camera.aspect));
      return;
    }
    const narrow=camera.aspect<.82;
    const back=(narrow?new T.Vector3(-.98,section?2.25:1.05,.55):new T.Vector3(.46,section?1.65:.62,1)).normalize();
    const right=new T.Vector3().crossVectors(camera.up,back).normalize();
    const up=new T.Vector3().crossVectors(back,right);
    const extents=[[263,963,10],[395,725,12],[422,957,12],[493,677,23],[796,680,24],[808,948,10],
      [952,577,23],[1169,744,24],[1174,316,25],[1076,314,25],[1110,933,7],[1020,934,7],[1112,868,58]];
    const cloud=extents.map(a=>pt(...a));
    const mid=pt(786,695,12);
    for(const dir of [right,up]){
      const c=cloud.map(p=>p.dot(dir));mid.addScaledVector(dir,(Math.min(...c)+Math.max(...c))/2-mid.dot(dir));
    }
    const tan=Math.tan(camera.fov*rad/2);
    const distance=Math.max(...cloud.map(p=>{
      const rel=p.clone().sub(mid);
      return rel.dot(back)+Math.max(Math.abs(rel.dot(right))/(camera.aspect*tan),Math.abs(rel.dot(up))/tan);
    }));
    placeBehind(mid,back,distance*(narrow?1.09:section?1.19:1.08));
  }
  function visibility(){
    const inside=mode==='inside',walk=mode==='walk';
    const upper=floorAt(cut.constant);
    for(const obj of layers){
      const {floor,kind,wing}=obj.userData;
      if(kind==='detail'||kind==='booth'){
        obj.visible=(walk||inside)&&(isClose||kind==='booth')&&(!inside||floor<=upper);
      }else if(inside){
        obj.visible=floor<=upper&&kind!=='roof'&&(kind!=='shell'||floor<upper)&&!(wing==='tower'&&floor===2&&upper>=6&&kind==='shell');
      }else obj.visible=true;
    }
    sun.castShadow=!walk;
    renderer.clippingPlanes=inside?[cut]:[];
    renderer.shadowMap.needsUpdate=true;
    sky.intensity=walk?2.1:inside?1.78:1.44;
    sun.intensity=walk?1.21:inside?1.88:2.22;
    scene.fog=walk?new T.Fog(0xd7e5ed,115,490):new T.Fog(0xddeaf3,2850,4400);
    request();
  }
  function storeLabels(){
    if(!food)return;
    const w=host.clientWidth,h=host.clientHeight,used=[];
    for(const {el,p,floor} of elements){
      point.copy(p).project(camera);
      const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
      el.hidden=point.z< -1||point.z>1||x<0||x>w||y<0||y>h||mode==='inside'&&floorAt(cut.constant)!==floor;
      if(el.hidden)continue;
      let ax=x,ay=y;
      for(let n=0;n<35&&used.some(([u,v])=>Math.abs(u-ax)<29&&Math.abs(v-ay)<27);n++){
        const r=31*Math.ceil((n+1)/8);ax=x+r*Math.cos(n*2.4);ay=y+r*Math.sin(n*2.4);
      }
      used.push([ax,ay]);
      const d=Math.hypot(ax-x,ay-y);
      el.style.cssText='left:'+ax+'px;top:'+ay+'px;--length:'+d+'px;--angle:'+Math.atan2(y-ay,x-ax)+'rad';
    }
  }
  function draw(time){
    frame=0;
    if(!interactive())return;
    const walking=mode==='walk';
    if(walking&&(keys.size||activeStep)){
      const dt=clamp((time-previous)/1000,.016,.09),k=dir=>Number(activeStep===dir||keys.has(dir));
      step(k('f')-k('b'),k('r')-k('l'),dt*5.3,k('u')-k('d'));request();
    }
    if(walking){
      const y=camera.position.y,meters=(y<10?y.toFixed(1):Math.round(y))+'m';
      if($('eye-height').textContent!==meters)$('eye-height').textContent=meters;
    }
    previous=time;
    const close=walking||camera.position.distanceTo(orbit.target)<210;
    if(close!==isClose){isClose=close;visibility()}
    if(!walking){
      const near=clamp(camera.position.distanceTo(orbit.target)*.018,.07,50);
      if(Math.abs(camera.near-near)>.001){camera.near=near;camera.updateProjectionMatrix()}
    }
    if(moving||drag||keys.size||activeStep)renderer.render(scene,camera);
    else finish(scene,walking);
    storeLabels();
  }
  function orient(){
    camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
    request();
  }
  function spot(n){
    index=(n+stops.length)%stops.length;
    const [label,floor,x,z,h,tx,tz,ty]=stops[index];
    camera.fov=70;camera.near=.065;camera.far=1800;camera.updateProjectionMatrix();
    camera.position.copy(pt(x,z,h));camera.lookAt(pt(tx,tz,ty));camera.rotation.order='YXZ';
    camera.rotation.setFromQuaternion(camera.quaternion,'YXZ');yaw=camera.rotation.y;pitch=camera.rotation.x;
    $('spot-name').textContent=floor+' · '+label;
    $('model-position').textContent=String(index+1).padStart(2,'0')+' / '+String(stops.length).padStart(2,'0');
    $('model-caption').textContent='拖动环视 · 方向键移动 · E 升 / Q 降';
    orient();
    if(active&&!document.querySelector('dialog[open]'))canvas.focus({preventScroll:true});
  }
  function step(forward,right,d,vertical=0){
    camera.position.y=clamp(camera.position.y+vertical*d,.45,75);
    camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*right)*d;
    camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*right)*d;
    request();
  }
  function cutTo(value){
    const upper=cut.constant>=35;
    cut.constant=value;range.value=String(value);
    range.nextElementSibling.textContent=value+' m';
    for(const b of levelBox.children)b.setAttribute('aria-pressed',String(+b.dataset.story===floorAt(value)));
    if(upper!==(value>=35)||value>=35){full=true;overview()}
    visibility();
  }
  function reset(){
    full=true;
    if(mode==='walk')spot(index);
    else overview();
    request();
  }
  function choose(next){
    mode=next;host.dataset.mode=mode;
    for(const el of document.querySelectorAll('[data-building]'))el.setAttribute('aria-pressed',String(el.dataset.building===mode));
    const walk=mode==='walk';
    orbit.enabled=!walk;keys.clear();activeStep=null;drag=null;
    $('section-controls').hidden=mode!=='inside';$('walk-controls').hidden=!walk;
    $('model-cue').hidden=!walk;
    $('map-hint').textContent=walk?'':mode==='inside'?'拖动旋转 · 滚轮放大 · 右键平移':'拖动旋转 · 双击靠近 · 右键平移';
    if(mode==='inside')cutTo(cut.constant);
    reset();visibility();
    if(!walk&&active&&!document.querySelector('dialog[open]'))canvas.focus({preventScroll:true});
  }
  function zoom(factor){
    full=false;
    if(mode==='walk'){step(factor>1?1:-1,0,2.8);return}
    camera.position.sub(orbit.target).multiplyScalar(1/factor).add(orbit.target);
    orbit.update();request();
  }
  const observer=new ResizeObserver(layout);observer.observe(host);
  function inMotion(){
    moving=true;clearTimeout(settle);
    settle=setTimeout(()=>{moving=false;request()},95);
    request();
  }
  orbit.addEventListener('change',()=>{if(!full)inMotion();else request()});
  orbit.addEventListener('start',()=>{full=false});
  canvas.addEventListener('dblclick',ev=>{
    if(mode==='walk'){step(1,0,4);return}
    const r=canvas.getBoundingClientRect(),p=new T.Vector2(2*(ev.clientX-r.left)/r.width-1,1-2*(ev.clientY-r.top)/r.height);
    const ray=new T.Raycaster();ray.setFromCamera(p,camera);
    const y=mode==='inside'?floorY[floorAt(cut.constant)]:3;
    const target=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3());
    if(!target)return;
    const offset=camera.position.clone().sub(orbit.target);
    full=false;placeBehind(target,offset,Math.max(10,offset.length()*.48));request();
  });
  canvas.addEventListener('pointerdown',e=>{
    canvas.focus({preventScroll:true});
    if(mode!=='walk')return;
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId];
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag[2]!==e.pointerId)return;
    yaw-=(e.clientX-drag[0])*.004;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-1.45,1.45);
    drag=[e.clientX,e.clientY,e.pointerId];orient();
  });
  canvas.onlostpointercapture=()=>{drag=null;request()};
  canvas.addEventListener('wheel',e=>{
    if(mode==='walk'){e.preventDefault();step(1,0,clamp(-e.deltaY/35,-4,4))}
  },{passive:false});
  const direction={e:'u',q:'d',w:'f',s:'b',a:'l',d:'r',arrowup:'f',arrowdown:'b',arrowleft:'l',arrowright:'r'};
  canvas.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(key==='0')reset();
    else if(key==='+'||key==='=')zoom(1.25);
    else if(key==='-')zoom(.8);
    else if(mode==='walk'&&direction[key]){keys.add(direction[key]);request()}
    else return;
    e.preventDefault();
  };
  canvas.onkeyup=e=>{keys.delete(direction[e.key.toLowerCase()]);request()};
  canvas.onblur=()=>{keys.clear();request()};
  for(const b of document.querySelectorAll('[data-step]')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);activeStep=b.dataset.step;request()};
    b.onlostpointercapture=()=>{activeStep=null;request()};
    b.onclick=e=>{
      const dir=b.dataset.step;
      step(({f:1,b:-1})[dir]||0,({l:-1,r:1})[dir]||0,e.detail? .45:1.4,({u:1,d:-1})[dir]||0);
      if(e.detail)canvas.focus({preventScroll:true});
    };
  }
  for(const [n,h] of levels){
    const b=document.createElement('button');b.dataset.story=n;b.textContent=n+'F';
    b.onclick=()=>cutTo(h);levelBox.append(b);
  }
  range.oninput=()=>cutTo(+range.value);
  $('spot-prev').onclick=()=>spot(index-1);$('spot-next').onclick=()=>spot(index+1);
  for(const el of document.querySelectorAll('[data-building]'))el.onclick=()=>choose(el.dataset.building);
  function show(flag,shops){
    active=flag;food=shops;$('building-shops').hidden=!food;
    if(!active){keys.clear();activeStep=null;return}
    $('map-hint').textContent=mode==='walk'?'':mode==='inside'?'拖动旋转 · 滚轮放大 · 右键平移':'拖动旋转 · 双击靠近 · 右键平移';
    layout();request();
  }
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;request()});
  show(!host.hidden,false);choose(initialMode);
  $('building-load').hidden=true;
  return {show,reset,zoom,choose};
}
