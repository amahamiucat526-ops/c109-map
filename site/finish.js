import * as T from './three-lib.js';

// Small, depth-aware contact shadows: a single multisampled scene pass,
// followed by a screen-space pass. No reprojection of the previous view.
export function finishView(renderer,camera){
  const rt=new T.WebGLRenderTarget(1,1,{samples:Math.min(4,renderer.capabilities.maxSamples),depthBuffer:true});
  rt.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const post=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new T.Vector2();
  const uniforms={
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
      uniform float strength;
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
          float t=(float(i)+.5+noise)/20.;
          vec2 uv=st+dir*stepXY*(1.3+screenRadius*t*t);
          vec3 diff=readPosition(uv)-p;
          float len=max(.00001,length(diff));
          float projected=max(0.,dot(n,diff)/len-.055);
          ao+=projected*(1.-smoothstep(.05,1.,len/radius));
          dir=mat2(-.7373688,.6754903,-.6754903,-.7373688)*dir;
        }
        float shade=clamp(ao*.19*strength,0.,.67);
        rgb*=1.-shade*vec3(1.,.96,.9);
        float lum=dot(rgb,vec3(.22,.7,.08));
        rgb=mix(vec3(lum),rgb,1.13);
        gl_FragColor=vec4(max(vec3(0.),rgb),1.);
        #include <colorspace_fragment>
      }`,
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  return (scene,walking)=>{
    renderer.getDrawingBufferSize(size);
    if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
    uniforms.nearFar.value.set(camera.near,camera.far);
    const t=Math.tan(camera.fov*Math.PI/360);
    uniforms.tans.value.set(camera.aspect*t,t);
    uniforms.strength.value=walking?1.18:1;
    renderer.setRenderTarget(rt);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(post,quadCamera);
  };
}
