// A single world-space finish for instanced and static architecture.
// Work in linear light, leaving Three's clipping, shadow, fog and output
// transforms in place. The view-space position already includes instancing.
const noise = `
float siteHash(vec2 uv) {
  vec3 p = fract(vec3(uv.xyx) * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float siteNoise(vec2 uv) {
  vec2 i = floor(uv), t = fract(uv);
  t *= t * (3.0 - 2.0 * t);
  return mix(mix(siteHash(i), siteHash(i + vec2(1,0)), t.x),
             mix(siteHash(i + vec2(0,1)), siteHash(i + vec2(1)), t.x), t.y);
}
vec3 siteSky(vec3 ray) {
  vec3 sky = mix(vec3(.68,.80,.90), vec3(.12,.37,.66), smoothstep(-.1,.92,ray.y));
  return mix(vec3(.115,.164,.187),sky,smoothstep(-.22,.12,ray.y));
}
`;

const coordinates = `
  vec3 siteEye = (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
  vec3 sitePos = cameraPosition - siteEye;
  vec3 siteN = inverseTransformDirection(normal, viewMatrix);
  vec3 siteV = normalize(siteEye);
  float siteGrazing = 1.0 - clamp(dot(siteN, siteV),0.0,1.0);
  vec3 siteRefl = reflect(-siteV, siteN);
  float siteShine = 0.0;
  #if NUM_DIR_LIGHTS > 0
    siteShine = max(0.0, dot(siteRefl, inverseTransformDirection(directionalLights[0].direction, viewMatrix)));
  #endif
`;

const glassFinish = `
  float fresnel = pow(siteGrazing, 4.0);
  vec3 ray = siteRefl;
  // Slight variation between vertical units of the curtain wall.
  vec2 panes = vec2(dot(sitePos.xz, vec2(siteN.z, -siteN.x)),sitePos.y);
  ray.y += (siteHash(floor(panes / vec2(2.6, 3.62))) - .5) * .027;
  vec3 mirror = siteSky(ray);
  float clouds = siteNoise(ray.xz * (3.0 / max(.16, ray.y + .14)));
  mirror += vec3(.23,.22,.21) * smoothstep(.53,.91,clouds) * smoothstep(.04,.36,ray.y);
  mirror += vec3(1.0,.89,.71) * (.32 * pow(siteShine,26.0) + .88 * pow(siteShine,180.0));
  outgoingLight = mix(outgoingLight * .87, mirror, .24 + .55 * fresnel);
  diffuseColor.a = mix(diffuseColor.a, .79, fresnel);
`;

const opaqueFinish = `
  float heightY = sitePos.y;
  vec3 albedo = diffuseColor.rgb;
  float hi = max(albedo.r, max(albedo.g,albedo.b));
  float lo = min(albedo.r, min(albedo.g,albedo.b));
  float sat = (hi - lo) / max(hi,.001);
  vec3 fw = fwidth(sitePos);
  float footprint = max(max(fw.x,fw.z),fw.y);
  float closeUp = 1.0 - smoothstep(.025,.15,footprint);
  float upFace = step(.996, siteN.y);
  // Water and shallow highlights share the original canal datum.
  if (heightY < -2.49 && upFace > .5 && albedo.b > albedo.r + .08) {
    vec2 waterUV = sitePos.xz * vec2(.16,1.12);
    float swell = siteNoise(waterUV) - .5;
    float ripple = siteNoise(waterUV * 3.84 + 13.4) - .5;
    float slope = .21 * swell + .07 * ripple;
    vec3 ray = normalize(siteRefl + vec3(slope, slope * 1.6, -.6 * slope));
    float glitter = smoothstep(.17,.37,swell + ripple*.41);
    vec3 waterBase = mix(vec3(.052,.212,.255),albedo,.19);
    outgoingLight = mix(waterBase,siteSky(ray),.22 + .56 * siteGrazing);
    outgoingLight += vec3(.07,.095,.10)*(swell + .27*ripple) + .047*glitter;
  } else if (sat < .32 && hi > .055) {
    float neutral = 1.0 - smoothstep(.15,.32,sat);
    float elevation = abs(heightY);
    // Only walkable horizontal planes at the venue's actual floor heights
    // receive paving. This excludes tabletops, cloth, foliage and railings.
    float level = min(min(abs(elevation-7.0),abs(elevation-12.0)),abs(elevation-17.0));
    level = min(level,min(abs(elevation-27.0),abs(elevation-35.0)));
    level = min(level,min(abs(elevation-41.0),abs(elevation-47.0)));
    bool ground = heightY > -.34 && heightY < .061;
    bool flatFloor = upFace > .5 && (ground || level < .055);
    if (flatFloor && footprint < 1.15) {
      bool asphalt = heightY < -.115 && hi < .42;
      vec2 uv = sitePos.xz;
      float cloud = siteNoise(uv * .315) - .5;
      float grit = siteHash(floor(uv*97.0)) - .5;
      float finish = cloud * .11 + grit * (asphalt ? .24 : .107) * (1.0-smoothstep(.006,.026,footprint));
      if (!asphalt && hi > .38) {
        // Broad joints for service halls, finer cut stone on elevated walks.
        vec2 cell = ground ? vec2(2.4,1.2) : vec2(.9,.9);
        if (heightY < -.065) cell = vec2(1.2,.6);
        vec2 tile = uv/cell;
        vec2 gap = abs(fract(tile+.5)-.5) * cell;
        float seam = min(gap.x,gap.y);
        float pen = max(.0015,.49*footprint);
        float line = 1.0-smoothstep(.005-pen,.005+pen,seam);
        float bevel = 1.0-smoothstep(.014-pen,.014+pen,seam);
        float tone = (siteHash(floor(tile))-.5) * .079;
        // At coarse resolutions attenuate the strokes as well as smoothing
        // their edges. This avoids a dark grid when zooming out.
        finish += tone*(1.0-smoothstep(.12,.6,footprint));
        finish += (.115*bevel - .42*line) * min(1.0,.009/pen);
      }
      outgoingLight *= 1.0 + finish * neutral * (1.0-smoothstep(.35,1.15,footprint));
      outgoingLight += vec3(.036,.044,.047) * neutral * siteGrazing * siteGrazing;
    } else if (!flatFloor) {
      float steel = neutral * smoothstep(.105,.31,hi) * (1.0-smoothstep(.49,.84,hi));
      if (closeUp > .0) {
        vec2 uv = abs(siteN.y) > .67 ? sitePos.xz :
          vec2(abs(siteN.x) > .67 ? sitePos.z : sitePos.x,sitePos.y);
        float grain = siteHash(floor(uv*vec2(95.0,116.0))) - .5;
        float mottling = siteNoise(uv*2.85)-.5;
        outgoingLight *= 1.0 + neutral * (mottling*.054*closeUp +
          grain*.081*(1.0-smoothstep(.005,.018,footprint)));
      }
      outgoingLight += steel * (vec3(.038,.054,.072) * siteGrazing * siteGrazing
          + vec3(.29,.27,.23) * pow(siteShine,48.0));
    }
  }
`;

export function dressMaterial(m,glass){
  m.customProgramCacheKey=()=>glass?'site-glass-1':'site-stone-1';
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+noise)
      .replace('#include <opaque_fragment>',coordinates+(glass?glassFinish:opaqueFinish)+'\n#include <opaque_fragment>');
  };
  return m;
}
