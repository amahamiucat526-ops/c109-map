import {buildTents} from './food-tents.js';
import {eventStops,eventFood} from './event-food.js';
import {skyVault} from './daylight.js';
import {buildRestaurants,stores,diningStops} from './restaurants.js';
import {buildStreets} from './ariake.js';
import {makeSurface} from './walk-surface.js';
import {makeWalk} from './walk.js';
import {visitors} from './visitors.js';
import {finishView} from './finish.js';
import * as T from './three-lib.js';
import {makeKit,sitePoint,floorY} from './architecture.js';
import {buildEast} from './east-model.js';
import {buildWest} from './west-model.js';
import {buildTower} from './tower-model.js';
import {buildConcourse} from './concourse.js';
import {buildGrounds} from './grounds.js';
import {buildBooths} from './booth-model.js';
import {diningPins as shopPins} from './shop-layer.js';

const $=id=>document.getElementById(id);
const rad=Math.PI/180,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const levels=[[1,4],[2,10],[3,15],[4,22],[6,38],[7,45],[8,50]];
// Camera positions use master-plan pixels, storey height and eye offset in metres.
const stops=[
  ['西馆中庭','1F',1058,710,1.68,1058,651,13],
  ['东 7 · A21ab','1F',344.75,956.44,1.66,345.23,959.3,1.46],
  ['西 1 · め49ab','1F',1022.4,598.65,1.66,1022.26,595.97,1.45],
  ['南 4 · 双主题舞台','4F',1123.4,407.4,18.73,1116.2,398.3,19.38],
  ['西 3 · Yostar','4F',984.4,712.4,18.76,981.5,723.8,19.42],
  ['西 4 · GRYPHLINE','4F',991.5,637.7,18.7,981.4,632.7,19.32],
  ['北连廊餐厅街','1F',913,886.3,1.68,895.5,897.4,2.14],
  ['入口大厅','2F',928,816,8.73,1011,816,13],
  ['东馆中央通道','2F',710.9,816,8.66,695.1,827.6,7.95],
  ['东 2 馆','1F',641,781,1.73,652,708,8.8],
  ['东 7 馆','1F',368.58,869,1.73,404,943,6],
  ['南馆连廊','2F',1173.5,742,8.7,1173.5,581,10.5],
  ['南 3 馆','4F',1124,512,18.7,1124,454,23],
  ['国际会议厅','7F',1049.7,820.25,44.25,1075,820.25,44.3],
  ['入口广场','2F',1059,932,8.68,1059,816,33],
  ['国际展示场站','1F',951,1408,1.66,951,1425,4.8],
  ['有明站','1F',830,1317,1.66,812,1344,6.4],
  ['东京 Big Sight 站','2F',1198,1013,8.66,1225,1010,11.3],
  ['东连廊入口','2F',791,838,8.66,764,817,9.7],
  ['东 2 馆 · 中央通道','1F',639.4,721.8,1.66,644.4,695.7,7.25],
  ...diningStops,...eventStops
];
const pt=(x,z,h)=>sitePoint(x,z,h);

export function createModel({openShop,back,initialMode='outside'}){
  const canvas=$('building-canvas'),host=$('model-wrap');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0xc0dcef);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),sky=new T.HemisphereLight(0xe5efff,0xeadac7,1.95);
  const sun=new T.DirectionalLight(0xffefd6,2.22),bounce=new T.DirectionalLight(0xcce6ff,.48);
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
  scene.add(skyVault(T));
  const orbit=new T.OrbitControls(camera,canvas);
  orbit.zoomToCursor=true;orbit.maxPolarAngle=1.54;orbit.minDistance=7;orbit.maxDistance=2800;
  orbit.screenSpacePanning=false;orbit.zoomSpeed=1.25;orbit.rotateSpeed=.73;
  const nav=makeSurface(),kit=makeKit(scene,nav,request);
  for(const build of [buildGrounds,buildConcourse,buildEast,buildWest,buildTower,buildBooths,buildStreets,buildRestaurants,buildTents])build(kit);
  const {layers}=kit.finish();
  const cut=new T.Plane(new T.Vector3(0,-1,0),4);
  const range=$('section-controls').querySelector('input');
  const levelBox=$('section-levels');
  const elements=shopPins.map((p,i)=>{
    const el=document.createElement('button');
    el.textContent=p.number;el.title=p.name+' · '+p.floor+'F';el.setAttribute('aria-label',el.title);
    el.className=p.closed?'closed':p.type||'';
    el.onclick=()=>openShop(i);$('building-shops').append(el);
    return {el,floor:+p.floor,p:pt(...(stores[i]||eventFood[i-stores.length].centre),floorY[p.floor]+(p.type==='catering'?3.65:p.type?2.48:2))};
  });
  let mode='outside',active=false,food=false,frame=0;
  const walk=makeWalk({scene,canvas,camera,nav,request,on:()=>mode==='walk'&&active,spots:stops,back});
  let crowd,people=true,clock=0,nextTick=0,lastPeople=0;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('walk-people').onclick=()=>{
    people=!people;$('walk-people').setAttribute('aria-pressed',String(people));request();canvas.focus({preventScroll:true});
  };
  let full=true,isClose=false,previous=0,lastSize='',moving=false,settle=0;
  const point=new T.Vector3();
  const interactive=()=>active&&!document.hidden&&host.clientWidth>2&&host.clientHeight>2;
  const floorAt=h=>levels.filter(([n])=>floorY[n]<h).at(-1)?.[0]||1;
  function request(){
    if(!frame&&interactive()){clearTimeout(nextTick);frame=requestAnimationFrame(draw)}
  }
  function layout(){
    if(!interactive())return;
    const w=host.clientWidth,h=host.clientHeight,size=w+'|'+h;
    if(size===lastSize)return;
    lastSize=size;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(1900000/(w*h))));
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
    sun.castShadow=true;
    shadowFocus.set(1e6,1e6,1e6);
    renderer.clippingPlanes=inside?[cut]:[];
    renderer.shadowMap.needsUpdate=true;
    sky.intensity=walk?1.79:inside?1.74:1.57;
    sun.intensity=walk?2.05:inside?1.88:2.40;
    scene.fog=walk?new T.Fog(0xdce9f4,70,670):new T.Fog(0xddeaf3,2850,4400);
    request();
  }
  const shadowFocus=new T.Vector3(1e6,1e6,1e6),sunBeam=new T.Vector3(-.55,1,.66).normalize();
  function sunlight(walking){
    const target=walking?camera.position:orbit.target;
    const close=walking||target.distanceTo(camera.position)<200;
    if(!renderer.shadowMap.needsUpdate&&target.distanceToSquared(shadowFocus)<(walking?105:close?484:8100))return;
    shadowFocus.copy(target);
    const r=walking?60:close?140:745;
    const dist=close?183:910;
    sun.target.position.copy(close?target:pt(780,699,0));
    sun.position.copy(sun.target.position).addScaledVector(sunBeam,dist);
    Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,near:1,far:dist*2});
    sc.updateProjectionMatrix();
    sun.shadow.normalBias=close?.025:.24;sun.shadow.bias=close?-.000047:-.0002;
    renderer.shadowMap.needsUpdate=true;
  }
  function storeLabels(){
    if(!food)return;
    const w=host.clientWidth,h=host.clientHeight,used=[];
    for(const {el,p,floor} of elements){
      if(mode==='walk'&&(camera.position.distanceToSquared(p)>65*65||Math.abs(p.y-camera.position.y)>3.8)){el.hidden=true;continue}
      point.copy(p).project(camera);
      const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
      el.hidden=point.z< -1||point.z>1||x<0||x>w||y<0||y>h||mode==='inside'&&floorAt(cut.constant)!==floor;
      if(el.hidden)continue;
      const inset=el.className==='vendor'||el.className==='gift'?24:17;
      let ax=clamp(x,inset,w-inset),ay=clamp(y,17,h-17);
      for(let n=0;n<55&&used.some(([u,v])=>Math.abs(u-ax)<(el.className==='vendor'||el.className==='gift'?48:34)&&Math.abs(v-ay)<27);n++){
        const r=39*Math.ceil((n+1)/8);ax=clamp(x+r*Math.cos(n*2.4),inset,w-inset);ay=clamp(y+r*Math.sin(n*2.4),17,h-17);
      }
      used.push([ax,ay]);
      const d=Math.hypot(ax-x,ay-y);
      el.style.cssText='left:'+ax+'px;top:'+ay+'px;--length:'+d+'px;--angle:'+Math.atan2(y-ay,x-ax)+'rad';
    }
  }
  const details=layers.filter(obj=>obj.userData.kind==='detail'&&obj.boundingSphere);
  function draw(time){
    frame=0;
    if(!interactive())return;
    const walking=mode==='walk';
    const dt=clamp((time-previous)/1000,.001,.07);
    const motion=walking&&walk.tick(dt);
    if(walking&&people){
      if(!crowd)crowd=visitors(scene,nav);
      if(!still)clock+=Math.min(.12,(time-lastPeople)/1000);
      lastPeople=time;crowd.update(camera,clock,innerWidth<680?46:63,walk.ahead());
      if(!still&&!motion&&!document.querySelector('dialog[open]'))nextTick=setTimeout(request,32);
    }else crowd?.hide();
    previous=time;
    const close=walking||camera.position.distanceTo(orbit.target)<210;
    if(close!==isClose){isClose=close;visibility()}
    if(!walking){
      const near=clamp(camera.position.distanceTo(orbit.target)*.018,.07,50);
      if(Math.abs(camera.near-near)>.001){camera.near=near;camera.updateProjectionMatrix()}
    }
    if(walking)for(const item of details){
      item.visible=item.boundingSphere.distanceToPoint(camera.position)<(innerWidth<740?46:76);
    }
    sunlight(walking);
    finish(scene,walking,moving||motion);
    storeLabels();
  }
  function spot(n){walk.setSpot(n)}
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
    if(mode==='walk')walk.reset();
    else overview();
    request();
  }
  function choose(next){
    walk.cancel();mode=next;host.dataset.mode=mode;
    for(const el of document.querySelectorAll('[data-building]'))el.setAttribute('aria-pressed',String(el.dataset.building===mode));
    const viewing=mode==='walk';
    orbit.enabled=!viewing;
    $('walk-options').hidden=$('walk-stick').hidden=!viewing;
    $('model-caption').textContent='WASD 移动 · Shift 加速 · 拖动环视 · E 升 Q 降';
    $('section-controls').hidden=mode!=='inside';$('walk-controls').hidden=!viewing;
    $('model-cue').hidden=!viewing;
    $('map-hint').textContent=viewing?'':mode==='inside'?'拖动旋转 · 滚轮放大 · 右键平移':'拖动旋转 · 双击靠近 · 右键平移';
    if(mode==='inside')cutTo(cut.constant);
    reset();visibility();
    if(!viewing&&active&&!document.querySelector('dialog[open]'))canvas.focus({preventScroll:true});
  }
  function zoom(factor){
    full=false;
    if(mode==='walk'){walk.move(factor>1?1:-1);return}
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
    if(mode==='walk'){walk.move(1);return}
    const r=canvas.getBoundingClientRect(),p=new T.Vector2(2*(ev.clientX-r.left)/r.width-1,1-2*(ev.clientY-r.top)/r.height);
    const ray=new T.Raycaster();ray.setFromCamera(p,camera);
    const y=mode==='inside'?floorY[floorAt(cut.constant)]:3;
    const target=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3());
    if(!target)return;
    const offset=camera.position.clone().sub(orbit.target);
    full=false;placeBehind(target,offset,Math.max(10,offset.length()*.48));request();
  });
  canvas.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='0')reset();
    else if(e.key==='+'||e.key==='=')zoom(1.25);
    else if(e.key==='-')zoom(.8);
    else return;
    e.preventDefault();
  });
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',request);
  for(const [n,h] of levels){
    const b=document.createElement('button');b.dataset.story=n;b.textContent=n+'F';
    b.onclick=()=>cutTo(h);levelBox.append(b);
  }
  range.oninput=()=>cutTo(+range.value);

  for(const el of document.querySelectorAll('[data-building]'))el.onclick=()=>choose(el.dataset.building);
  function show(flag,shops){
    active=flag;food=shops;$('building-shops').hidden=!food;
    if(!active){walk.clear();return}
    $('map-hint').textContent=mode==='walk'?'':mode==='inside'?'拖动旋转 · 滚轮放大 · 右键平移':'拖动旋转 · 双击靠近 · 右键平移';
    layout();request();
  }
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;request()});
  show(!host.hidden,false);choose(initialMode);
  $('building-load').hidden=true;
  return {show,reset,zoom,choose,
    stop(n){choose('walk');spot(n)},
    guide(n){choose('walk');spot(0);walk.guide(n)},
    navigate(target){
      if(mode!=='walk'){choose('walk');spot(7)}
      walk.navigate(target);
    },
    trip(r){choose('walk');walk.start(r)},
    visit(i){choose('walk');spot(stops.length-shopPins.length+i)}
  };
}
