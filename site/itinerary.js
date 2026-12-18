// Visits are consecutive runs. A later return must stay at its actual position.
export function visitSegments(trip){
  const seen=new Map(),segments=[];
  for(let i=0;i<trip.length;i++){
    const {hall}=trip[i],last=segments.at(-1);
    if(last?.hall===hall){last.end++;continue}
    const visit=(seen.get(hall)||0)+1;
    seen.set(hall,visit);
    segments.push({hall,start:i,end:i+1,visit});
  }
  return segments;
}

// All boundaries refer to the list before removal, so moving a whole visit
// uses exactly the same operation as moving a single booth.
export function moveStops(trip,start,end,at){
  const result=trip.slice();
  if(![start,end,at].every(Number.isInteger)||start<0||end>trip.length||end<=start||
    at<0||at>trip.length||(at>=start&&at<=end))return result;
  const moved=result.splice(start,end-start);
  result.splice(at>end?at-moved.length:at,0,...moved);
  return result;
}

export function orderedStops(list,order){
  const rest=new Map(list.map(r=>[r.key,r])),result=[];
  if(Array.isArray(order))for(const key of order){
    if(rest.has(key)){result.push(rest.get(key));rest.delete(key)}
  }
  return result.concat([...rest.values()]);
}

export const quantity=o=>Number.isInteger(o.qty)&&o.qty>0&&o.qty<=99?o.qty:1;
export const validYen=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999999;
export function totals(items){
  let n=0,sum=0,estimated=0,pending=0,unknown=0;
  for(const o of items){
    const q=quantity(o);n+=q;
    if(Number.isFinite(o.price))sum+=o.price*q;
    else{
      pending+=q;
      if(validYen(o.estimate))estimated+=o.estimate*q;
      else unknown+=q;
    }
  }
  return {n,sum,estimated,pending,unknown,total:sum+estimated};
}
