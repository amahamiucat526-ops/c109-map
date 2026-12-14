// Local Web Mercator pixels relative to GSI tile 16/58216/25817.
// Use one horizontal scale in both maps. Floor separation is exaggerated only in 3D.
const stations={
  'sta-rinkai':[35.6345125,139.7916346],
  'sta-ariake':[35.6345805,139.79329],
  'sta-sight':[35.630275,139.7914821],
};
export const googlePlace=id=>'https://www.google.com/maps/search/?api=1&query='+stations[id].join(',');
const pixels=([lat,lon])=>[((lon+180)/360*65536-58216)*256,
  ((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*32768-25817)*256];
export const stationPixels=Object.fromEntries(Object.entries(stations).map(([id,p])=>[id,pixels(p)]));
const unit=2.4;
export const metersPerUnit=unit*2*Math.PI*6378137*Math.cos(35.63*Math.PI/180)/2**24;
export const model=([x,y,...extras])=>[(x-255)/unit,(y-260)/unit,...extras];
// In dining.js order. Approximate positions traced from the venue's restaurant floor plans.
export const shopPixels=[
  [152,218],[143,212],[151,208],[138,217],
  [151,304],[164,290],[196,231],[162,282],[193,245],[182,299],
  [315,219],[308,203],[349,196],[343,180],[402,154],[292,213],
  [200,302],[226,428],[235,434],[235,434],
];
const shift=(points,dx,dy)=>points.map(([x,y])=>[x+dx,y+dy]);
const e1=[[290,236],[328,212],[355,254],[317,279]];
// Map the west floor plans (catalogue pp. 14–15) onto the surveyed outline.
// The atrium and rooftop take up different portions of the two levels.
const west=points=>points.map(([u,v])=>[285-.76*u-.38*v,356+.48*u-.60*v]);
const w1=west([[0,0],[49,0],[49,35],[27,35],[27,100],[0,100]]);
const w2=west([[51,0],[100,0],[100,100],[73,100],[73,35],[51,35]]);
const w3=west([[0,0],[27,0],[27,100],[0,100]]);
const w4=west([[28,0],[78,0],[78,35],[28,35]]);
const rooftop=west([[79,0],[100,0],[100,100],[57,100],[57,75],[78,55]]);
// The combined plan shares overlapping strips. Single-floor plans keep the full outlines.
export const combinedWest={
  w3:west([[0,0],[14,0],[14,100],[0,100]]),
  w4:west([[15,0],[78,0],[78,17],[15,17]]),
  rooftop:west([[87,0],[100,0],[100,100],[87,100]]),
};
const s1=[[221,427],[261,403],[283,439],[245,463]],s2=shift(s1,24,38);
// Approximate ground outlines using GSI aerial imagery and the Big Sight facility plan.
export const outlines={
  e1,e2:shift(e1,40,-25),e3:shift(e1,80,-50),
  e7:[[399,81],[454,43],[456,118],[422,124]],e8:[[428,132],[456,123],[458,163],[441,175]],
  'east7-outside':[[371,66],[418,36],[429,54],[396,75]],
  w1,w2,w3,w4,s1,s2,s3:s1,s4:s2,
  rooftop,
  garden:[[125,290],[145,277],[162,304],[142,317]],
  entrance:[[160,252],[219,222],[228,238],[168,268]],
  'east-bridge':[[202,235],[234,216],[291,215],[293,224],[237,225],[207,243]],
  'south-bridge':[[159,327],[168,321],[231,416],[223,421]],
};
for(const [id,[x,y]] of Object.entries(stationPixels)){
  const tilt=id==='sta-ariake'?.99:-.56, a=Math.cos(tilt),b=Math.sin(tilt);
  outlines[id]=[[-21,-6],[21,-6],[21,6],[-21,6]].map(([u,v])=>[x+u*a-v*b,y+u*b+v*a]);
}
export function position({id}){
  const raw=outlines[id];
  if(!raw)return {};
  const polygon=raw.map(model);
  const [xs,ys]=[0,1].map(i=>polygon.map(p=>p[i]));
  const mean=v=>v.reduce((a,b)=>a+b)/v.length,span=v=>Math.max(...v)-Math.min(...v);
  return {polygon,x:mean(xs),z:mean(ys),w:span(xs),d:span(ys)};
}
