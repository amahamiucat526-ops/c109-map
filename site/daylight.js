// A small seamless weather field, generated once. R and G are independent
// octaves of turbulent air. B breaks up the edges of the finer filaments.
function weatherMap(T){
  const n=256,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n);
  const noise=new Float32Array(n*n*2),field=new Float32Array(n*n*2);
  let seed=82583;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let j=0;j<noise.length;j++)noise[j]=random();
  for(let step=32,amount=.413;step>=1;step/=2,amount*=.61){
    for(let y=0;y<n;y++){
      const y0=Math.floor(y/step),y1=(y0+1)%(n/step),ay=y/step-y0;
      const v=ay*ay*(3-2*ay);
      for(let x=0;x<n;x++){
        const x0=Math.floor(x/step),x1=(x0+1)%(n/step),ax=x/step-x0;
        const u=ax*ax*(3-2*ax);
        for(let c=0;c<2;c++){
          const a=2*y0*n+c,b=2*y1*n+c;
          const lo=noise[a+x0*2]*(1-u)+noise[a+x1*2]*u;
          const hi=noise[b+x0*2]*(1-u)+noise[b+x1*2]*u;
          field[2*(y*n+x)+c]+=amount*(lo+(hi-lo)*v);
        }
      }
    }
  }
  for(let j=0;j<n*n;j++){
    pixels.data[j*4]=field[j*2]*255;
    pixels.data[j*4+1]=field[j*2+1]*255;
    pixels.data[j*4+2]=random()*255;
    pixels.data[j*4+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);
  // The site's compact Three build omits the RepeatWrapping named export.
  map.wrapS=map.wrapT=T.RepeatWrapping??1000;
  return map;
}

export function skyVault(T){
  const weather=weatherMap(T);
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{weather:{value:weather}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D weather;
      // The packed noise is sampled on two oblique grids, avoiding an
      // axis-aligned pattern even on the broadest fields of view.
      float vapour(vec2 p){
        vec3 a=texture2D(weather,p).rgb;
        vec3 b=texture2D(weather,mat2(2.4,-1.8,1.8,2.4)*p+a.rg*.056).rgb;
        return dot(a,vec3(.64,.10,.012))+dot(b,vec3(.091,.145,.012));
      }
      void main(){
        vec3 d=normalize(ray),sun=normalize(vec3(-.55,1.,.66));
        float h=max(0.,d.y);
        float cosine=dot(d,sun),theta=max(0.,1.-cosine);
        vec3 haze=vec3(.7605,.8469,.8963);
        // Short wavelengths dominate at high elevations. The horizon
        // converges to the same colour as the ground-level distance fog.
        vec3 transmittance=exp(-vec3(5.7,3.64,2.7)*h);
        vec3 sky=mix(vec3(.061,.257,.615),haze,transmittance);
        sky+=vec3(.029,.035,.045)*(1.+cosine*cosine)*h;
        vec3 warmth=vec3(1.,.862,.656);
        float scatter=.27*exp(-theta*6.)+.49*exp(-theta*52.)
                     +1.32*exp(-theta*590.);
        sky+=warmth*scatter*smoothstep(.02,.4,h);

        if(h>.012){
          // High-altitude wind shear shapes a thin, translucent veil.
          vec2 wind=mat2(.78,.626,-.626,.78)*d.xz/(h+.17);
          vec2 flow=texture2D(weather,wind*.16+vec2(.32,.61)).rg-.5;
          vec2 streaks=wind*vec2(.12,.76)+flow*vec2(.14,.29);
          vec3 veils=texture2D(weather,streaks).rgb;
          float feather=texture2D(weather,streaks*3.6+veils.rg*.056).g;
          float cirrus=smoothstep(.5,.77,.68*veils.g+.32*feather+flow.x*.24);
          sky=mix(sky,vec3(1.02,1.04,1.08),cirrus*.32*smoothstep(.015,.22,h));

          // Sample successive heights of a shallow cumulus field. Light
          // enters from the sun-facing edge and the base receives skylight.
          vec2 layer=d.xz*(.18/(h+.074));
          vec2 uv=layer+vec2(.436,.307);
          float cover=texture2D(weather,layer*.46+vec2(.67,.13)).g;
          float cut=.578+(cover-.5)*.16;
          float base=vapour(uv);
          float middle=vapour(uv+layer*.058+sun.xz*.009);
          float crown=vapour(uv+layer*.132+sun.xz*.017);
          float sunward=vapour(uv+sun.xz*.039);
          float opacity=smoothstep(cut-.034,cut+.084,
            max(base-.02,max(middle,crown-.052)));
          float light=clamp(.59+2.5*(middle-sunward)-1.1*max(0.,base-cut),0.,1.);
          vec3 cloud=mix(vec3(.457,.548,.679),vec3(1.22,1.21,1.18),light);
          cloud+=warmth*(.18*max(0.,1.-opacity)+scatter*.53);
          cloud=mix(haze,cloud,smoothstep(.01,.29,h));
          sky=mix(sky,cloud,opacity*smoothstep(.018,.125,h)*.94);
          // Solar radius is about a quarter of a degree. Keep radiance for HDR.
          float disc=1.-smoothstep(.0036,.0058,length(d-sun));
          sky+=warmth*disc*8.*(1.-.93*opacity);
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  mat.addEventListener('dispose',()=>weather.dispose());
  const dome=new T.Mesh(new T.BoxGeometry(1,1,1),mat);
  dome.renderOrder=500;dome.frustumCulled=false;
  return dome;
}
