import * as T from './three-lib.js';

// Small, depth-aware contact shadows: a single multisampled scene pass,
// followed by a screen-space pass. No reprojection of the previous view.
export function finishView(renderer,camera){
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const type=hdr?T.HalfFloatType:T.UnsignedByteType;
  const rt=new T.WebGLRenderTarget(1,1,{type,samples:Math.min(2,renderer.capabilities.maxSamples),depthBuffer:true});
  const floorTex=new T.WebGLRenderTarget(1,1,{type});
  const eye=new T.PerspectiveCamera(),aim=new T.Vector3();
  const clip=new T.Plane(new T.Vector3(0,1,0),0);
  rt.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const post=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new T.Vector2();
  const uniforms={
    inv:{value:camera.matrixWorld},mirror:{value:new T.Matrix4()},tReflection:{value:floorTex.texture},
    ground:{value:-1000},bloom:{value:null},samples:{value:20},
    tColor:{value:rt.texture},tDepth:{value:rt.depthTexture},
    resolution:{value:size},nearFar:{value:new T.Vector2()},tans:{value:new T.Vector2()},strength:{value:1},
  };
  const shader=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D tColor,tDepth;
      uniform vec2 resolution,nearFar,tans;
      uniform float strength,ground,samples;
      uniform mat4 inv,mirror;
      uniform sampler2D tReflection,bloom;
      varying vec2 st;
      vec3 readPosition(vec2 uv){
        float d=texture2D(tDepth,uv).x;
        float z=nearFar.x/(1.-d+d*nearFar.x/nearFar.y);
        return vec3((uv*2.-1.)*tans,-1.)*z;
      }
      vec3 closer(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
      void main(){
        vec3 rgb=texture2D(tColor,st).rgb;
        vec3 p=readPosition(st);
        vec2 stepXY=1./resolution;
        vec3 a=closer(readPosition(st+vec2(stepXY.x,0.))-p,p-readPosition(st-vec2(stepXY.x,0.)));
        vec3 b=closer(readPosition(st+vec2(0.,stepXY.y))-p,p-readPosition(st-vec2(0.,stepXY.y)));
        vec3 n=normalize(cross(a,b));
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
        float rot=noise*6.283185;
        vec2 dir=vec2(cos(rot),sin(rot));
        float dist=max(.1,-p.z);
        float radius=clamp(.031*dist,.54,24.);
        float screenRadius=min(.080,radius/(2.*tans.y*dist))*resolution.y;
        float ao=0.;
        for(int i=0;i<20;i++){
          if(float(i)>=samples)break;
          float t=(float(i)+.5+noise)/samples;
          vec2 uv=st+dir*stepXY*(1.3+screenRadius*t*t);
          vec3 diff=readPosition(uv)-p;
          float len=max(.00001,length(diff));
          float projected=max(0.,dot(n,diff)/len-.055);
          ao+=projected*(1.-smoothstep(.05,1.,len/radius));
          dir=mat2(-.7373688,.6754903,-.6754903,-.7373688)*dir;
        }
        float shade=clamp(ao*4.2/samples*strength,0.,.67);
        // Local matte reflection on the actual walkable storey only.
        vec3 wp=(inv*vec4(p,1.)).xyz;
        float up=dot(n,vec3(inv[0].y,inv[1].y,inv[2].y));
        if(ground>-100. && abs(wp.y-ground)<.145 && up>.94 && dist<46.){
          vec4 proj=mirror*vec4(wp.x,ground,wp.z,1.);
          vec2 q=proj.xy/proj.w*.5+.5;
          vec2 dw=vec2(1.5)/resolution*min(dist,9.);
          vec3 reflection=texture2D(tReflection,q).rgb*.28;
          reflection+=.18*(texture2D(tReflection,q+dw).rgb+texture2D(tReflection,q-dw).rgb+
            texture2D(tReflection,q+vec2(-dw.x,dw.y)).rgb+texture2D(tReflection,q+vec2(dw.x,-dw.y)).rgb);
          float fresnel=1.-max(dot(normalize(-p),n),.0);
          float strengthR=(.092+.27*fresnel*fresnel)*(1.-smoothstep(18.,46.,dist));
          rgb=mix(rgb,min(reflection,vec3(2.)),strengthR);
        }
        rgb*=1.-shade*vec3(1.,.96,.9);
        vec2 halo=vec2(6.)/resolution;
        vec3 glow=.4*texture2D(bloom,st).rgb+
          .15*(texture2D(bloom,st+halo).rgb+texture2D(bloom,st-halo).rgb+
               texture2D(bloom,st+vec2(-halo.x,halo.y)).rgb+texture2D(bloom,st+vec2(halo.x,-halo.y)).rgb);
        rgb+=glow*.21;
        vec2 screen=st-.5;
        rgb*=1.16-.37*dot(screen,screen);
        // Filmic shoulder with a soft roll-off on sunlit plaster and LEDs.
        rgb=max(vec3(.0),rgb-.009);
        vec3 high=max(rgb-.56,0.);
        rgb=min(rgb,vec3(.56))+.44*high/(high+.44);
        float lum=dot(rgb,vec3(.22,.7,.08));
        rgb=mix(vec3(lum),rgb,1.115);
        gl_FragColor=vec4(max(vec3(0.),rgb),1.);
        #include <colorspace_fragment>
      }`,
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  const highlight=new T.Scene(),bright=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  uniforms.bloom.value=bright.texture;
  const glow=new T.ShaderMaterial({
    uniforms:{image:uniforms.tColor,resolution:uniforms.resolution},depthTest:false,depthWrite:false,
    vertexShader:shader.vertexShader,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D image;
      uniform vec2 resolution;
      void main(){
        vec3 c=vec3(0.);
        for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
          vec3 col=texture2D(image,st+vec2(float(i),float(j))*1.5/resolution).rgb;
          c+=max(vec3(0.),min(col,vec3(4.))-.82)*.04;
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  highlight.add(new T.Mesh(new T.PlaneGeometry(2,2),glow));
  return (scene,walking,moving)=>{
    renderer.getDrawingBufferSize(size);
    if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
    bright.setSize(Math.ceil(size.x/6),Math.ceil(size.y/6));
    uniforms.nearFar.value.set(camera.near,camera.far);
    const t=Math.tan(camera.fov*Math.PI/360);
    uniforms.tans.value.set(camera.aspect*t,t);
    uniforms.strength.value=walking?1.18:1;
    uniforms.samples.value=moving?10:20;
    const {x,y,z}=camera.position;
    const level=[0,7,12,17].find(h=>y>h+.92&&y<h+2.8);
    const reflect=walking&&level!==undefined&&z<248&&x>-495&&x<355;
    uniforms.ground.value=reflect?level:-1000;
    const planes=renderer.clippingPlanes;
    if(walking){clip.constant=1000;renderer.clippingPlanes=[clip]}
    renderer.setRenderTarget(rt);renderer.render(scene,camera);
    if(reflect){
      floorTex.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));
      eye.position.set(x,2*level-y,z);
      camera.getWorldDirection(aim);aim.y*=-1;eye.lookAt(aim.add(eye.position));
      eye.fov=camera.fov;eye.aspect=camera.aspect;eye.near=.12;eye.far=86;eye.updateProjectionMatrix();
      clip.constant=-level-.14;
      renderer.setRenderTarget(floorTex);renderer.render(scene,eye);
      uniforms.mirror.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    }
    renderer.clippingPlanes=planes;
    renderer.setRenderTarget(bright);renderer.render(highlight,quadCamera);
    renderer.setRenderTarget(null);renderer.render(post,quadCamera);
  };
}
