import {pitch} from './architecture.js';

// East-local metres. Keep the oblique bridge and the Galleria shell on the
// same seam. Source: Big Sight Facility_all_page.pdf, 2F plans pp. 5, 7.
export const eastLink={from:[782,833],to:[870,883],width:22};
const {from,to,width}=eastLink;
const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz);
const ux=dx/length,uz=dz/length;
const x=(793-from[0])*pitch,z=(816-from[1])*pitch;
const lip=17.85;
const backX=x+uz*width/2,backZ=z-ux*width/2;
const overlap=(z+ux*width/2+lip)/uz;
export const landing={lip,backX,backZ,overlap,
  left:x-uz*width/2-ux*overlap,
  right:backX-uz*(-lip-backZ)/ux};

// A junction at the approach, five more along the spine. All guardrails,
// floor slabs and escalator heads use the same limits in the model.
export const bridges=Array.from({length:6},(_,i)=>{
  const x=34+i*48,s=i%2?-1:1;
  return {x,s,left:x-4.65,right:x+4.65,head:x-4.65*s};
});
export const spine=3.8;
