import * as T from './three-lib.js';
import {exhibitionFront} from './expo-model.js';
import {frames,facing,placement} from './booth-model.js';
import {LAYOUTS,halls} from './atlas.js';
import {sitePoint,pitch} from './architecture.js';
import {bridges} from './east-plan.js';

// Winter crowd. All pieces share a single indexed mesh per outfit and LOD.
// Coordinates are in metres, +Z is forward, Y=0 is the sole of the shoe.
const coats=['#303540','#75555c','#928d87','#4a5972','#ae5e3e','#41645d','#363b41','#a28663','#ddd3c3','#454457','#813c45','#364552'];
const accents=['#aa4634','#4a818e','#cdc2b4','#7c948e','#7498c2','#ce8549'];
const hair=['#231e1b','#412e26','#684434','#272626','#52362b','#302425','#19191e'];
const dark='#252732',ivory='#ebe9da',tau=Math.PI*2;
const clamp01=x=>Math.min(1,Math.max(0,x));
function smooth(x){const a=clamp01(x);return a*a*(3-2*a)}
function power(v,n){return Math.sign(v)*Math.pow(Math.abs(v),n)}
function figure(i,far){
  const vertices=[],rgb=[],bones=[],indices=[],palette=new Map();
  const tone=t=>{if(!palette.has(t))palette.set(t,new T.Color(t));return palette.get(t)};
  function point(x,y,z,color,bone,light=1){
    const c=tone(color);
    vertices.push(x,y,z);rgb.push(c.r*light,c.g*light,c.b*light);bones.push(bone);
  }
  function join(n){
    const a=bones.length-n*2;
    for(let j=0;j<n;j++){
      const b=a+j,c=a+(j+1)%n;
      indices.push(b,c,c+n,b,c+n,b+n);
    }
  }
  // Each section specifies height, radii, centre offsets and baked occlusion.
  function shape(rows,color,bone=0,n=far?6:12,powerXY=1,adjust=null){
    rows.forEach(([y,w,d,x=0,z=0,light=1],k)=>{
      for(let j=0;j<n;j++){
        const a=tau*j/n,u=Math.sin(a),v=Math.cos(a);
        const p=[x+power(u,powerXY)*w,y,z+power(v,powerXY)*d,light];
        if(adjust)adjust(p,u,v,k,a);
        point(p[0],p[1],p[2],color,bone,p[3]);
      }
      if(k)join(n);
    });
  }
  function patch(x,y,z,w,h,d,color,bone=0){
    shape([[y-h/2,w/2,d/2,x,z,.76],[y+h/2,w/2,d/2,x,z]],color,bone,8,.29);
  }
  // Bent cords, straps and seams. Choose the section plane from the path tangent.
  function cord(path,color,bone=0,n=5){
    path.forEach(([x,y,z,r],k)=>{
      const a=path[Math.max(k-1,0)],b=path[Math.min(k+1,path.length-1)];
      const t=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const h=Math.abs(t.x)>.91?new T.Vector3(0,1,0):new T.Vector3(1,0,0);
      const v=h.cross(t).normalize(),u=t.clone().cross(v);
      for(let j=0;j<n;j++){
        const f=r*Math.sin(tau*j/n),g=r*Math.cos(tau*j/n);
        point(x+f*u.x+g*v.x,y+f*u.y+g*v.y,z+f*u.z+g*v.z,color,bone);
      }
      if(k)join(n);
    });
  }
  const skin=['#e7af89','#d79673','#edb694','#edbc9d','#dba281'][i%5],locks=hair[i%7];
  const trim=accents[(i*5+2)%6],coat=coats[i],boot=i%4?'#332f30':'#c1b7ad';
  const trouser=['#2f3038','#374b61','#484442','#252931','#675947'][i%5];
  const puffer=i%4===0,parka=i%4===3,slim=[1,2,5,8,10].includes(i);
  const pack=i%3!==1,bag=i%3!==0,phone=i%4===2,mask=i%3===0||i===5||i===8;
  const hem=parka?.69:puffer?.84:slim?.78:.81;
  const waist=slim?.153:.18,shoulder=slim?.168:.19,hip=slim?.188:.203;
  const cuff=puffer?.062:.051,handX=hip+.074,handZ=i%2?.106:.064;
  const fold=(p,u,v,k,t)=>{
    const wav=Math.sin(t*4+p[1]*13+i)+.6*Math.cos(t*7+p[1]*19);
    p[0]+=.0027*wav*u;p[2]+=.0027*wav*v;p[1]+=.008*Math.sin(2*t+k);
    p[3]*=.96+.055*wav;
  };
  for(const s of [-1,1]){
    const x=s*(slim?.083:.094),r=slim?.058:.071;
    shape(far?[[.087,.052,.059,x],[.45,r,.076,x,.009],[.937,.096,.105,x*.87,0,.7]]:
      [[.09,.049,.053,x,0,.46],[.111,r,.071,x,-.004,.8],[.138,r*.94,.069,x,-.008,.66],
      [.157,r*1.08,.074,x,-.006],[.18,r*.92,.068,x,0,.68],[.326,r*1.02,.084,x,-.013],
      [.407,r*.95,.074,x,.003,.77],[.453,r,.08,x,.01],[.475,r*.97,.076,x,.009,.8],
      [.5,r*1.05,.078,x,.006],[.691,r*1.29,.099,x*.96],[.866,r*1.42,.114,x*.88,0,.59],[.947,.087,.103,x*.86,0,.48]],
      trouser,s,far?5:10,.95,far?null:fold);
    if(!far)shape([[.002,.052,.129,x,.048,.53],[.012,.056,.133,x,.048,.86],[.033,.057,.133,x,.048]],i%3?'#544f4b':ivory,s,12,.77);
    shape([[far?0:.032,.056,.132,x,.049,.75],[.064,.055,.125,x,.045],[.106,.048,.075,x,.002],[.138,.047,.054,x,-.009,.6]],boot,s,far?5:12,.78);
    if(!far)for(let k=0;k<3;k++)cord([[x-.031,.084+k*.009,.111-k*.018,.003],[x,.09+k*.009,.114-k*.018,.003],[x+.031,.084+k*.009,.111-k*.018,.003]],i%4?'#837974':ivory,s,4);
    const holding=phone&&s===-1,b=holding?-4:s*2;
    const shoulderX=s*shoulder,elbowX=s*(hip+.047),wristX=s*handX;
    const arc=holding?
      [[shoulderX,1.346,0,.077],[elbowX,1.196,.009,.073],[elbowX,1.092,.049,.072],[-.189,1.106,.156,.066],[-.152,1.155,.245,.051]]:
      [[shoulderX,1.35,0,.076],[elbowX,1.234,-.014,.074],[elbowX,1.087,-.026,.068],[wristX,.928,handZ*.56,.061],[wristX,.861,handZ,.05]];
    if(far)cord([arc[4],arc[2],arc[0],[shoulderX*.94,1.397,0,.026]],coat,b);
    else{
      const p=[[shoulderX*.8,1.416,-.009,.012],[shoulderX*.98,1.397,-.003,.059]];
      for(let j=0;j<4;j++){
        const a=arc[j],q=arc[j+1];
        p.push(a);
        if(j===1||j===2||puffer){
          const mix=t=>a.map((v,l)=>v+(q[l]-v)*t);
          const f=mix(.48),g=mix(.63);
          f[3]+=.005;g[3]-=.006;p.push(f,g);
        }
      }
      p.push(arc[4]);cord(p,coat,b,10);
      cord([arc[4],[holding?-.146:wristX,holding?1.16:.836,holding?.257:handZ+.006,cuff*.86]],dark,b,10);
    }
    const glove=i%5===1?'#393333':skin;
    if(holding){
      shape([[1.135,.02,.017,-.139,.27],[1.171,.037,.036,-.12,.277],[1.218,.02,.024,-.103,.283]],glove,b,8);
      patch(-.106,1.22,.286,.075,.147,.014,'#252834',b);
      if(!far)patch(-.106,1.221,.278,.065,.128,.005,'#b6d6ed',b);
    }else{
      const z=handZ+.018;
      shape([[.732,.011,.019,wristX,z,.72],[.748,.023,.034,wristX,z],[.792,.032,.045,wristX,z],[.837,.026,.033,wristX,z-.012,.72],[.877,.032,.039,wristX,z-.018,.55]],glove,b,far?5:8);
      if(!far)cord([[wristX,.812,z+.028,.012],[wristX-s*.02,.791,z+.045,.014],[wristX-s*.026,.764,z+.037,.008]],glove,b);
    }
  }
  const body=[[hem,.11,.086,0,0,.4],[hem+.012,hip,.137,0,0,.68],[hem+.047,hip+.007,.145]];
  if(!far&&puffer)for(let j=0;j<4;j++){
    const y=.891+.108*j;
    body.push([y+.026,.208,.154],[y+.068,.207,.158],[y+.088,.202,.148,0,0,.82],[y+.097,.197,.14,0,0,.58]);
  }else body.push([1.039,waist+.016,.134,0,0,.85],[1.16,waist,.127]);
  body.push([1.302,shoulder+.01,.15,0,-.002,.93],[1.361,shoulder+.011,.135,0,-.007,.83],[1.414,.123,.108,0,-.01,.61],[1.432,.074,.074,0,-.011,.45]);
  shape(body,coat,0,far?7:16,.87,far?null:fold);
  shape([[1.364,.078,.073,0,-.006,.48],[1.524,.06,.064,0,-.012,.67]],skin);
  if(!far){
    cord(body.slice(1).map(([y,w,d,x=0,z=0])=>[0,y,z+d+.002,.0053]),dark);
    for(const s of [-1,1])cord([[.077*s,.94,.128,.004],[.166*s,1.062,.08,.008]],dark);
    patch(.078,1.288,.14,.046,.019,.011,trim);
    if(i%3===2){
      for(const s of [-1,1])cord([[s*.1,1.395,.093,.007],[s*.058,1.288,.15,.006],[0,1.155,.167,.006]],trim);
      patch(0,1.104,.167,.084,.108,.011,ivory);
      patch(0,1.138,.174,.077,.022,.006,trim);
      patch(0,1.098,.174,.054,.012,.006,dark);
    }
  }
  // Gathered hoods, raised collars and knitted scarves.
  if(!parka)shape([[1.175,.094,.056,0,-.123,.56],[1.296,.17,.085,0,-.116],[1.395,.167,.093,0,-.076],[1.451,.132,.077,0,-.082],[1.454,.106,.049,0,-.056,.58]],coat,0,far?6:13);
  shape([[1.331,.104,.102,0,.006,.58],[1.385,.148,.152],[1.406,.139,.142,0,0,.73],[1.44,.143,.151],[1.469,.113,.115],[1.46,.062,.072,0,.013,.57]],i%3?coat:trim,0,far?6:14,1,(p,u,v)=>{p[1]+=.015*u-.023*v});
  // Face, neck and hair form a separate joint so visitors can glance around.
  const head=3,jaw=slim?.058:.067;
  shape(far?[[1.454,.049,.054,0,.032,.6],[1.564,.081,.094],[1.668,.076,.09]]:
    [[1.453,.02,.031,0,.049,.57],[1.466,.042,.061,0,.029,.82],[1.501,jaw,.079,0,.012],
    [1.54,.077,.093,0,.002],[1.565,.08,.095],[1.578,.08,.094,0,0,.84],[1.595,.08,.098],[1.641,.079,.092,0,-.004,.82],[1.694,.048,.054,0,-.012,.65]],skin,head,far?7:18,.96);
  if(!far){
    for(const s of [-1,1]){
      const x=.033*s;
      shape([[1.51,.006,.009,s*.078,.001],[1.542,.012,.021,s*.079,-.001],[1.571,.006,.009,s*.079,.001]],skin,head,7);
      shape([[1.551,.012,.003,x,.088],[1.556,.014,.004,x,.087],[1.562,.009,.002,x,.088]],'#f2e7d8',head,9);
      shape([[1.55,.003,.002,x,.092],[1.556,.005,.003,x,.092],[1.562,.004,.002,x,.091]],'#2b201e',head,8);
      cord([[x-s*.015,1.555,.094,.0008],[x,1.561,.093,.0016],[x+s*.015,1.558,.079,.001]],locks,head);
      cord([[x-s*.019,1.575,.094,.0025],[x,1.58,.089,.0035],[x+s*.019,1.575,.073,.0009]],locks,head);
      if(i%4===1||i===6){
        const rim=[];
        for(let j=0;j<=14;j++){
          const u=Math.sin(tau*j/14),v=Math.cos(tau*j/14);
          rim.push([x+s*.028*power(u,.74),1.554+.019*power(v,.74),.105-.009*u,.0021]);
        }
        cord(rim,dark,head,4);
        cord([[s*.059,1.561,.096,.002],[s*.079,1.56,.072,.002],[s*.085,1.556,0,.002]],dark,head,4);
        cord([[s*.009,1.556,.11,.002],[0,1.559,.115,.002]],dark,head,4);
      }
    }
    if(mask){
      const c=i===3?'#343943':'#e6e8df';
      shape([[1.45,.022,.026,0,.063,.65],[1.47,.053,.04,0,.061],[1.504,.071,.054,0,.061],[1.53,.069,.055,0,.058],[1.539,.021,.019,0,.093]],c,head,13);
      for(const s of [-1,1])cord([[s*.059,1.524,.08,.002],[s*.085,1.553,0,.002],[s*.066,1.481,.068,.002]],c,head,4);
    }else{
      shape([[1.511,.011,.007,0,.095,.69],[1.52,.012,.016,0,.096],[1.535,.008,.011,0,.094],[1.571,.005,.004,0,.091]],skin,head,9);
      cord([[-.018,1.496,.09,.001],[0,1.494,.094,.0027],[.018,1.496,.09,.001]],'#a45850',head);
    }
  }
  const bob=i===2||i===8,tail=i===1||i===5||i===10;
  if(bob||tail)shape([[bob?1.343:1.274,.047,.041,.007,-.144,.6],[1.437,bob?.114:.058,.077,0,-.107,.83],[1.534,.103,.076,0,-.067],[1.634,.083,.043,0,-.082]],locks,head,far?6:16);
  shape([[1.603,.095,.111,0,-.008,.65],[1.651,.101,.123,0,-.011],[1.693,.079,.093,0,-.012],[1.718,.039,.051,0,-.007],[1.723,.001,.001]],locks,head,far?8:22,1,
    (p,u,v,k,t)=>{
      if(k===0)p[1]-=.138*smooth((.68-v)*.86)+.014*Math.sin(t*4+i);
      if(k<3){p[0]+=.007*Math.sin(i+k);p[3]*=.91+.13*Math.sin(t*8+i)}
    });
  if(!far){
    for(let j=-4;j<=4;j++){
      const t=j*.306,u=Math.sin(t),v=Math.cos(t);
      const y=1.603-.085*Math.pow(Math.abs(u),4)+.012*Math.sin(i+j*3.6);
      cord([[u*.063,1.681,v*.093,.021],[u*.09-.003,1.639,v*.108-.005,.018],[u*.092+.017*Math.sin(i+j),y,v*.102-.006,.001]],locks,head,7);
    }
  }
  if(i===3||i===7||i===9){
    const hat=i===7?dark:trim;
    shape([[1.598,.098,.114,0,-.008,.72],[1.61,.114,.134,0,-.007],[1.656,.115,.136,0,-.009],[1.659,.109,.128,0,-.009,.74],[1.714,.093,.113,0,-.01],[1.754,.043,.058,0,-.026],[1.76,.002,.003,0,-.032]],hat,head,far?7:15);
    if(!far)patch(0,1.634,.125,.032,.025,.004,ivory,head);
  }
  if(pack){
    const c=i%2?'#4c4542':'#272e39';
    shape([[.862,.086,.044,0,-.196,.59],[.884,.146,.093,0,-.196,.83],[.937,.154,.105,0,-.2],[1.275,.144,.1,0,-.19],[1.358,.117,.078,0,-.185],[1.384,.041,.042,0,-.18]],c,0,far?6:12,.75);
    if(!far){
      shape([[.907,.113,.033,0,-.279,.67],[.938,.134,.05,0,-.286],[1.086,.12,.042,0,-.291],[1.103,.105,.022,0,-.285]],'#414856',0,12,.55);
      patch(0,1.059,-.334,.214,.009,.011,dark);
      patch(0,1.223,-.291,.055,.04,.013,trim);
      cord([[-.042,1.368,-.18,.009],[-.032,1.408,-.181,.009],[.032,1.408,-.181,.009],[.042,1.368,-.18,.009]],dark);
      for(const s of [-1,1])shape([[.969,.021,.008,s*.152,.044],[1.15,.024,.012,s*.14,.098],[1.293,.026,.011,s*.13,.131],[1.376,.026,.015,s*.127,.103],[1.411,.027,.019,s*.146,.026],[1.402,.026,.02,s*.149,-.067],[1.312,.019,.019,s*.13,-.192]],c,0,8,.6);
    }
  }
  if(bag){
    const x=handX+.043,z=handZ+.01,c=i%3===1?'#e6dcc7':trim;
    shape([[.294,.051,.151,x,z,.71],[.301,.057,.163,x,z,.92],[.664,.052,.165,x,z],[.662,.046,.161,x,z,.5]],c,2,8,.23);
    for(const s of [-1,1])cord([[x+s*.035,.654,z-.103,.005],[handX,.763,z-.035,.006],[handX,.771,z+.035,.006],[x+s*.035,.654,z+.103,.005]],dark,2,4);
    if(!far){
      const ink=i%3===1?'#425773':ivory;
      for(let k=0;k<4;k++)patch(x+.057,.434+k*.029,z+.032*k-.038,.007,.024,.123,ink,2);
      patch(x+.057,.376,z,.007,.009,.179,ink,2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('limb',new T.Float32BufferAttribute(bones,1));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

const pool=80,shadowPool=620;
export function visitors(scene,nav){
  const root=new T.Group();scene.add(root);root.visible=false;
  const suit=new T.MeshLambertMaterial({vertexColors:true});
  suit.onBeforeCompile=s=>{
    s.vertexShader=`
      attribute float limb;
      attribute vec4 stride;
      varying float visibility;
      mat2 swing(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    `+s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vec3 posed=position;
      float phase=stride.x, gait=stride.y, idle=stride.z;
      float wave=sin(phase), side=sign(limb);
      visibility=stride.w;
      if(abs(limb)==1.){
        float lift=max(0.,side*cos(phase));
        float knee=.57*lift*lift*gait;
        float hip=(-.35*side*wave*gait-.5*knee);
        if(position.y<.145){
          mat2 ankle=swing(-(hip+knee)*(.91-.38*lift));
          posed.yz=ankle*(posed.yz-vec2(.08,0.))+vec2(.08,0.);
          objectNormal.yz=ankle*objectNormal.yz;
        }
        if(position.y<.45){
          mat2 bend=swing(knee);
          posed.yz=bend*(posed.yz-vec2(.45,0.))+vec2(.45,0.);
          objectNormal.yz=bend*objectNormal.yz;
        }
        mat2 stepTurn=swing(hip);
        posed.yz=stepTurn*(posed.yz-vec2(.87,0.))+vec2(.87,0.);
        objectNormal.yz=stepTurn*objectNormal.yz;
      }else if(abs(limb)==2.){
        float gain=limb>0.? .16:.275;
        mat2 arm=swing(gain*side*sin(phase+.18)*gait+.044*sin(idle+side));
        posed.yz=arm*(posed.yz-vec2(1.35,0.))+vec2(1.35,0.);
        objectNormal.yz=arm*objectNormal.yz;
      }else if(limb==3.){
        mat2 glance=swing((.26-.17*gait)*sin(idle*.71)+.052*sin(idle*1.9));
        posed.xz=glance*posed.xz;
        objectNormal.xz=glance*objectNormal.xz;
        mat2 nod=swing(.09+.069*cos(idle));
        posed.yz=nod*(posed.yz-vec2(1.46,0.))+vec2(1.46,0.);
        objectNormal.yz=nod*objectNormal.yz;
      }
      float upper=smoothstep(.3,1.24,position.y);
      mat2 turn=swing(upper*(.082*wave*gait+.033*cos(idle)));
      posed.xz=turn*posed.xz;objectNormal.xz=turn*objectNormal.xz;
      posed.y+=.004*sin(idle*1.8)*upper-.054*gait*gait*wave*wave;
      posed.x+=upper*(.021*cos(phase)*gait+.008*sin(idle));
      posed.z+=.03*gait*upper;
    `).replace('#include <begin_vertex>','vec3 transformed=posed;');
    s.fragmentShader='varying float visibility;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(visibility<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))>visibility) discard;
    `);
  };
  const instances=Array.from({length:coats.length*2},(_,i)=>{
    const geo=figure(i%coats.length,i>=coats.length);
    geo.setAttribute('stride',new T.InstancedBufferAttribute(new Float32Array(pool*4),4));
    const obj=new T.InstancedMesh(geo,suit,pool);obj.frustumCulled=false;obj.receiveShadow=true;root.add(obj);return obj;
  });
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(2.56,2.56),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute float fade;varying vec2 st;varying float strength;
    void main(){strength=fade;st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;varying float strength;
    void main(){
      vec2 p=mat2(.62,-.785,.785,.62)*st;
      float contact=.48*exp(-dot(st,st)*16.);
      vec2 stretch=(p-vec2(.51,0.))*vec2(1.97,4.45);
      float penumbra=.24*exp(-dot(stretch,stretch));
      gl_FragColor=vec4(.035,.042,.06,strength*(contact+penumbra));
    }`
  }),shadowPool);
  const fades=new T.InstancedBufferAttribute(new Float32Array(shadowPool),1);
  shadow.geometry.setAttribute('fade',fades);
  shadow.frustumCulled=false;root.add(shadow);
  let seed=1985;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const occupied=new Map();
  function nearby(x,y,z,move,measure=false){
    let gap=1;
    const index=Math.floor(x)*8192+Math.floor(z);
    for(let u=-8192;u<=8192;u+=8192)for(let v=-1;v<=1;v++){
      for(let b=occupied.get(index+u+v);b;b=b.next){
        if(Math.abs(y-b.y)>1)continue;
        const dx=x-b.x,dz=z-b.z,d=dx*dx+dz*dz;
        if(measure){gap=Math.min(gap,d);continue}
        if(d<.61*.61&&!move)return true;
        if(d<.77*.77&&move){
          const r=Math.max(.001,Math.sqrt(d)),f=(.77-r)/r;
          move.x+=dx*f;move.z+=dz*f;
        }
      }
    }
    return measure?Math.sqrt(gap):false;
  }
  function occupy(a,x,y,z){
    const key=Math.floor(x)*8192+Math.floor(z);
    a.x=x;a.y=y;a.z=z;a.next=occupied.get(key);occupied.set(key,a);
  }
  const people=[],fixed=[],add=(p,a,dist=0,speed=0)=>{
    const person={p,a,dist,speed,variant:Math.floor(rand()*coats.length),size:.91+.176*rand(),t:rand()*42,dx:0,dz:0};
    if(!free(p.x,p.y,p.z))return;
    if(dist){
      // Limit the lane to the walkable section on both sides. Check more
      // densely than a table's depth so distant walkers also respect booths.
      for(let u=.22;u<=dist+.22;u+=.22){
        const t=Math.min(u,dist),dx=Math.sin(a)*t,dz=Math.cos(a)*t;
        if(!free(p.x+dx,p.y,p.z+dz)||!free(p.x-dx,p.y,p.z-dz)){
          person.dist=Math.max(0,u-.22);break;
        }
      }
      if(person.dist>1){people.push(person);return}
      person.speed=person.dist=0;
    }
    if(nearby(p.x,p.y,p.z))return;
    occupy(person,p.x,p.y,p.z);fixed.push(person);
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
      const d=Math.min(v*len,(1-v)*len,3+rand()*10);
      if(staticOnly||i%5===0||d<1.2){add(p,t+rand()*6);continue}
      if(d>1)add(p,ang,d,.97+rand()*.57);
      else add(p,ang);
    }
  }
  for(const row of [[1058,664,1058,708,0,31,104],[1020,685,1096,685,0,13,62],
    [1059,941,1059,849,7,20,98],[906,816,1160,816,7,18,205],[787,816,482,816,7,2.8,96],
    [790,816,466,816,0,8,142],[871,880,787,834,7,9,76],[1171,764,1171,562,7,4,79],
    [888,909,928,869,0,4.6,23],[1059,1035,1059,939,7,13,73],
    [1025,1360,1025,1219,0,6,98],[951,1416,951,1291,0,8,78],[951,1381,1009,1381,0,4,36],
    [830,1341,830,1025,0,4,110],[1197,1012,1108,923,7,8,53],[1198,1012,1227,1010,7,6,14],[1099,1145,1099,1035,0,4,21],[807,1024,299,1024,0,4,128],
    [1124,517,1124,368,17,61,487],[974,642,1102,638,17,57,328],[993,645,993,735,17,43,281],
    [1020,683,1020,706,17,7,21],[365,869,397,942,0,36,183],[632,777,632,704,0,50,133]])lane(...row);
  for(const {x} of bridges)lane(793-x/pitch,816-14/pitch,793-x/pitch,816+14/pitch,7,4.75,7);
  for(const a of fixed){
    const k=Math.floor(a.p.x/32)*1000+Math.floor(a.p.z/32);
    (zones[k]??=[]).push(a);
  }
  const m=new T.Matrix4(),origin=new T.Vector3(),look=new T.Vector3(),scale=new T.Vector3(),offset=new T.Vector3();
  const candidates=[],foot=new T.Vector3(),previous=new T.Vector3(),projection=new T.Vector3();
  // Follow the actual next few metres of a route, including turns and stairs.
  // In free walk use the displacement of the eye, even when looking sideways.
  const path=[foot],closest=new T.Vector3(),tangent=new T.Vector3(),lastLook=new T.Vector3();
  let last=0,started=false,frame=0;
  function reserve(near,ahead,travel,dt){
    foot.copy(near);foot.y-=1.66;
    path.length=1;
    if(ahead)for(const p of ahead){
      if(p.distanceToSquared(path.at(-1))>.0025)path.push(p);
    }
    if(path.length===1){
      const speed=dt>0?Math.min(10,travel/dt):0;
      const v=speed>.35?projection.subVectors(near,previous):projection.copy(look);
      v.y=0;
      if(v.lengthSq()>.000001)path.push(v.setLength(Math.min(8,3.5+speed*.95)).add(foot));
    }
    previous.copy(near);
  }
  function distanceToWalk(p){
    let d=Infinity;
    closest.copy(foot);tangent.set(0,0,1);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],x=b.x-a.x,z=b.z-a.z,len2=x*x+z*z;
      if(len2<.0001)continue;
      const u=clamp01(((p.x-a.x)*x+(p.z-a.z)*z)/len2);
      const qx=a.x+u*x,qz=a.z+u*z,qy=a.y+u*(b.y-a.y);
      const r=(p.x-qx)**2+(p.z-qz)**2;
      if(r<d&&Math.abs(p.y-qy)<1.45){
        d=r;closest.set(qx,qy,qz);tangent.set(x,0,z).normalize();
      }
    }
    return Math.sqrt(d);
  }
  function free(x,y,z,r=.3){
    return !nav.blocked(x,z,y,r)&&Math.abs(nav.floor(x,z,y,.38)-y)<.17;
  }
  // Test the whole side step. A clear target across a thin table or a
  // divider is not a reachable spot for the visitor to step into.
  function canYield(p,x,z){
    if(nearby(p.x+x,p.y,p.z+z))return false;
    const n=Math.max(1,Math.ceil(Math.hypot(x,z)/.28));
    for(let i=n;i>0;i--)if(!free(p.x+x*i/n,p.y,p.z+z*i/n))return false;
    return true;
  }
  function stepAside(a,p,radial){
    const d=distanceToWalk(p);
    const radius=1.43+.58*smooth((3.85-radial)/1.85);
    const urgent=radial<2.07;
    if(!Number.isFinite(d)||!urgent&&d>=radius){
      if(d>2.2)a.side=0;
      return;
    }
    const x=p.x-closest.x,z=p.z-closest.z;
    const cross=x*tangent.z-z*tangent.x;
    // Latch the chosen side near the centre line instead of alternating
    // left and right as a walker crosses it or the camera turns.
    const side=Math.abs(cross)>.43?Math.sign(cross):a.side||Math.sign(cross)||(a.variant%2?1:-1);
    const priority=1-smooth((radial-3.4)/4.2);
    for(const sign of [side,-side]){
      const shift=radius*sign-cross;
      const dx=tangent.z*shift,dz=-tangent.x*shift;
      if(Math.abs(shift)>2.18||!canYield(p,dx,dz))continue;
      a.side=sign;offset.set(dx*priority,0,dz*priority);return;
    }
    // At a confined booth a shorter step along the open side may still fit.
    if(Math.abs(cross)<1.08){
      const shift=1.08*side-cross,dx=tangent.z*shift,dz=-tangent.x*shift;
      if(canYield(p,dx,dz)){a.side=side;offset.set(dx*priority,0,dz*priority)}
    }
  }
  function update(camera,seconds,reach=69,ahead){
    root.visible=true;camera.getWorldDirection(look);candidates.length=0;occupied.clear();
    const near=camera.position,travel=started?Math.hypot(previous.x-near.x,previous.z-near.z):0;
    const reset=!started||travel>2.2||Math.abs(near.y-previous.y)>1.5;
    // In reduced-motion mode the animation clock may be paused while the
    // user still moves freely. Keep the personal space active then too.
    const dt=Math.min(.14,Math.max(0,seconds-last)||Math.max(travel/3.2,lastLook.distanceTo(look)*.4));
    lastLook.copy(look);
    reserve(near,ahead,reset?0:travel,dt);
    last=seconds;started=true;frame++;
    const ease=1-Math.exp(-dt*9);
    let count=0;
    const cx=Math.floor(near.x/32),cz=Math.floor(near.z/32);
    for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
      const batch=zones[x*1000+z];if(batch)candidates.push(...batch);
    }
    candidates.push(...people);
    for(const obj of instances)obj.count=0;
    for(const a of candidates){
      if(a.p.distanceToSquared(near)>(reach+13)**2||Math.abs(a.p.y-near.y)>23)continue;
      let angle=a.a,gait=0;
      origin.copy(a.p);
      const t=seconds+a.t;
      if(a.dist){
        const k=(t*a.speed/a.dist+1)%4;
        const d=(1-Math.abs(k-2))*a.dist;
        origin.x+=Math.sin(angle)*d;origin.z+=Math.cos(angle)*d;
        const w=.32*a.speed/a.dist;
        const turn=smooth((k-2+w)/(2*w))-smooth((k-4+w)/(2*w))+1-smooth((k+w)/(2*w));
        angle+=Math.PI*turn;
        gait=1-.72*Math.sin(turn*Math.PI);
      }
      const dist=origin.distanceTo(near);
      if(dist>reach)continue;
      const fresh=reset||a.frame!==frame-1;
      a.frame=frame;
      if(fresh){a.dx=0;a.dz=0;a.side=0;a.opacity=1}
      let alpha=smooth((reach-dist)/5);
      if(dist<25){
        offset.set(0,0,0);
        if(a.dist)nearby(origin.x,origin.y,origin.z,offset);
        if(offset.lengthSq()>.0001){
          offset.clampLength(0,.78);
          if(!free(origin.x+offset.x,origin.y,origin.z+offset.z))offset.set(0,0,0);
        }
        if(dist<8.4&&Math.abs(foot.y-origin.y)<2.4){
          stepAside(a,origin,Math.hypot(origin.x-foot.x,origin.z-foot.z));
        }else a.side=0;
        const relax=fresh?1:offset.lengthSq()>.001?ease:ease*.32;
        const dx=offset.x-a.dx,dz=offset.z-a.dz;
        // Pace a sidestep to match a normal gait, including fast-forward.
        const f=fresh?1:Math.min(relax,(dt*1.86+travel*.23)/Math.max(.001,Math.hypot(dx,dz)));
        a.dx+=dx*f;a.dz+=dz*f;
        if(!fresh&&!a.dist&&dt>0)gait=Math.min(.42,Math.hypot(dx,dz)*f/dt*.24);
        const blend=smooth((25-dist)/5);
        origin.x+=a.dx*blend;origin.z+=a.dz*blend;
        if(dist<20){
          // Residual squeeze in a narrow aisle or between moving neighbours.
          // Fade early in the approach and recover slowly after we pass.
          const gap=nearby(origin.x,origin.y,origin.z,null,true);
          const clear=free(origin.x,origin.y,origin.z,.28)?smooth((gap-.45)/.22):0;
          alpha*=1-(1-clear)*smooth((20-dist)/4);
        }
      }
      const dx=origin.x-near.x,dz=origin.z-near.z,forward=look.x*dx+look.z*dz;
      if(Math.abs(origin.y+1.42-near.y)<2.12){
        const radial=Math.hypot(dx,dz);
        if(radial<5.6){
          const side=Math.abs(look.z*dx-look.x*dz)/Math.max(.1,Math.hypot(look.x,look.z));
          const lens=(1-smooth((side-.65)/.69))*smooth((forward+.18)/.84);
          const corridor=1-smooth((distanceToWalk(origin)-.62)/.68);
          alpha*=smooth((radial-1.43)/.55);
          alpha*=1-Math.max(lens,corridor)*(1-smooth((radial-2.86)/2.5));
        }
      }
      if(dist<20){
        // In a tight space finish the fade, even when the camera stops.
        // Hysteresis avoids flicker at the boundary of the reserved lane.
        const visible=alpha>(a.opacity>.5?.64:.87);
        if(fresh||!dt)alpha=Number(visible);
        else alpha=visible?Math.min(1,a.opacity+dt*3.8):Math.max(0,Math.min(alpha,a.opacity-dt*6));
      }else if(!fresh)alpha=Math.min(alpha,a.opacity+dt*2.8);
      a.opacity=alpha;
      if(alpha<.01)continue;
      if(dist<25&&alpha>.28)occupy(a,origin.x,origin.y,origin.z);
      if(forward<dist*.17-2.8)continue;
      const obj=instances[a.variant+(dist>13.5?coats.length:0)];
      if(obj.count===pool)continue;
      m.makeRotationY(angle);m.scale(scale.setScalar(a.size));m.setPosition(origin);
      obj.setMatrixAt(obj.count,m);
      obj.geometry.attributes.stride.setXYZW(obj.count++,t*(a.speed||1.26)*4.85/a.size,gait,t*1.11,alpha);
      if(count<shadowPool&&dist<38){
        m.makeRotationX(-Math.PI/2);m.setPosition(origin.x,origin.y+.047,origin.z);
        fades.setX(count,alpha*smooth((38-dist)/5));shadow.setMatrixAt(count++,m);
      }
    }
    shadow.count=count;shadow.instanceMatrix.needsUpdate=true;fades.needsUpdate=true;
    for(const obj of instances){
      obj.visible=obj.count>0;
      if(obj.visible){obj.instanceMatrix.needsUpdate=true;obj.geometry.attributes.stride.needsUpdate=true}
    }
  }
  return {update,hide:()=>{root.visible=false;started=false}};
}
