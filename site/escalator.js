// All dimensions here are metres in the caller's frame. The grade and walk
// width are shared by the visible steps, the end plates and the walk surface.
const nickel='#adbac0', tread='#67747b', trim='#495861', belt='#263339';
const glass='glass:#93c0ca',amber='#f7bd43';
export function escalator(g,low,high,width,lanes,floor){
  g.ramp(low,high,width,lanes);
  const [x,y,z]=low,dx=high[0]-x,dz=high[2]-z,rise=high[1]-y;
  const length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),lane=width/lanes;
  const at=(s,u,h)=>[x+(dx*s+dz*u)/length,h,z+(dz*s-dx*u)/length];
  const box=(s,u,h,w,b,d,c)=>g.box(...at(s,u,h),w,b,d,c,yaw);
  const steps=Math.ceil(rise/.18),run=length/steps,riser=rise/steps;
  const slope=(s,u,h)=>at(s,u,y+rise*s/length+h);
  const flank=(u,h,k,col)=>g.quad(slope(0,u,h),slope(length,u,h),
    slope(length,u,k),slope(0,u,k),col);
  g.layer(floor);
  // The lower casing is continuous, even when viewed from the gallery below.
  g.quad(slope(0,-width/2,-.66),slope(0,width/2,-.66),
    slope(length,width/2,-.66),slope(length,-width/2,-.66),'#c7d0d1');
  for(const side of [-1,1])flank(side*width/2,-.66,.025,nickel);
  for(const e of [-1,1]){
    const s=e<0?0:length,h=e<0?y:high[1];
    box(s+e*.89,0,h-.114,width,.24,1.8,nickel);
    box(s+e*.172,0,h+.012,width-.084,.012,.106,amber);
    for(let j=0;j<4;j++)box(s+e*(.31+.31*j),0,h+.011,width-.072,.012,.016,trim);
  }
  for(let j=0;j<steps;j++){
    const s=(j+.5)*run,h=y+(j+1)*riser;
    box(s,0,h-riser/2-.014,width-.09,riser+.028,run+.004,tread);
    box(s-run/2+.024,0,h+.005,width-.117,.011,.05,amber);
  }
  for(let j=0;j<=lanes;j++){
    const u=lane*(j-lanes/2);
    flank(u,.14,.96,glass);
    g.beam(slope(0,u,.09),slope(length,u,.09),.146,trim);
    g.beam(slope(0,u,.98),slope(length,u,.98),.101,belt);
    for(let n=0;n<=steps;n+=8)g.beam(slope(n*run,u,.11),slope(n*run,u,.95),.027,nickel);
    for(const e of [-1,1]){
      const s=e<0?0:length,h=e<0?y:high[1];
      const end=(off,a)=>at(s+off*e,u,h+a);
      g.quad(end(0,.105),end(.601,.105),end(.601,.946),end(0,.946),glass);
      g.beam(end(0,.1),end(.632,.1),.172,trim);
      g.beam(end(.607,.132),end(.607,.91),.097,nickel);
      g.beam(end(0,.98),end(.486,.98),.1,belt);
      // A segmented return on the handrail tucks back into the metal skirt.
      const arc=i=>end(.486+.318*Math.sin(i*Math.PI/8),.662+.318*Math.cos(i*Math.PI/8));
      for(let i=0;i<7;i++)g.beam(arc(i),arc(i+1),.103,belt);
      g.beam(arc(7),end(.495,.136),.102,belt);
    }
    g.layer(floor,'glow');
    g.beam(slope(0,u,.185),slope(length,u,.185),.031,'#e3efe6');
    g.layer(floor);
  }
}
