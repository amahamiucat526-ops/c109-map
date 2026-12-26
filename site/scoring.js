import {xCounts,sharedProfiles,profileCounts} from './x-counts.js';
import {sources,rankings,reach} from './score-data.js';

export const MAX_HEAT=1000, HOT_HEAT=800;
export const heatBands=[
  {id:'fire',min:900,max:MAX_HEAT,title:'超热'},
  {id:'hot',min:HOT_HEAT,max:899,title:'热门'},
  {id:'gold',min:600,max:HOT_HEAT-1,title:'较热'},
  {id:'aqua',min:300,max:599,title:'中等'},
  {id:'low',min:0,max:299,title:'一般'}
];
export const dimensions=[
  ['sales','累计销量','#2462dc'],['favorites','平台收藏','#7c51cd'],['best','单作最高销量','#d77b14'],
  ['followers','X 粉丝数','#087f75'],['annual','漫画年榜','#d54373'],['event','同人新刊榜','#1583b7']
];
export const presets={
  原版:[50,30,20,0,0,0],综合:[30,15,10,20,15,10],粉丝榜:[0,0,0,100,0,0],
  漫画年榜:[0,0,0,0,100,0],新刊榜:[0,0,0,0,0,100]
};
export const weightKey='C109.heat.v1';
export const defaults=()=>({weights:[...presets.原版],annual:'',event:''});
export const presetName=config=>Object.keys(presets).find(k=>presets[k].every((w,i)=>config.weights[i]===w))||'自定义';
export const periods=field=>Object.keys(sources[field]).sort().reverse();
export const validConfig=c=>Array.isArray(c?.weights)&&c.weights.length===dimensions.length&&
  c.weights.every(w=>Number.isInteger(w)&&w>=0&&w<=100)&&c.weights.some(Boolean)&&
  ['annual','event'].every(k=>c[k]===''||periods(k).includes(c[k]));
function remembered(){
  if(typeof window==="undefined")return defaults();
  try{
    const c=JSON.parse(localStorage.getItem(weightKey));
    if(validConfig(c))return c;
  }catch{}
  return defaults();
}
export let config=remembered();
export const counts={};
export const rangeText=entry=>entry.low===entry.high?String(entry.low):entry.low+'–'+entry.high;
export const rankSource=entry=>{
  const source=sources[entry.field][entry.period];
  return entry.field==='event'?source.url.replace('pageno=1','pageno='+Math.ceil(entry.low/100)):source.url;
};
export function bestPlace(r,field,period=''){
  return r.charts?.[field]?.find(entry=>!period||entry.period===period);
}
function attachCharts(r){
  const entry=rankings[r.label];
  if(!entry||entry.uid!==String(r.uid))return;
  r.charts={};
  for(const field of ['annual','event']){
    // The publisher reports some positions as a band. Never infer a more
    // specific place from the order of products within that band.
    r.charts[field]=(entry[field]||[]).map(([period,low,high=low])=>{
      const {limit}=sources[field][period];
      return {field,period,low,high,points:100*(limit+1-(low+high)/2)/limit};
    }).sort((a,b)=>b.points-a.points||b.period.localeCompare(a.period));
  }
}
export function initializeScores(records){
  const circles=records.filter(r=>!r.enterprise);
  const audience=new Map();
  for(const r of circles){
    const h=r.handle?.toLowerCase();
    const allow=!Object.hasOwn(sharedProfiles,h)||sharedProfiles[h].includes(String(r.uid));
    if(allow&&Object.hasOwn(profileCounts,h)&&!profileCounts[h].project){
      r.audience={handle:r.handle,...profileCounts[h]};
    }
    if(allow&&!r.audience&&Number.isSafeInteger(xCounts[h])){
      r.audience={handle:r.handle,followers:xCounts[h],source:'https://api.fxtwitter.com/2/profile/'+r.handle,title:'FxTwitter · X',asOf:'2026-12-15'};
    }
    const snap=reach[h];
    if(!r.audience&&Number.isInteger(snap))r.audience={handle:r.handle,followers:snap,source:'https://api.fxtwitter.com/'+r.handle,title:'FxTwitter · X',asOf:'2026-12-15'};
    if(h&&r.audience?.handle.toLowerCase()===h)audience.set(h,r.audience);
    attachCharts(r);
    r.standing={};
  }
  // Compute percentiles once. The original three metrics retain the original
  // tie rule, population and floating point operation order.
  const market=circles.filter(r=>r.metrics);
  for(const field of ['sales','favorites','best','followers']){
    const fans=field==='followers',pool=fans?[...audience.values()]:market;
    const value=fans?r=>r.followers:r=>r.metrics[field];
    pool.sort((a,b)=>value(a)-value(b));
    const index=new Map();
    let first=0;
    for(let i=0;i<pool.length;i++){
      if(!i||value(pool[i])!==value(pool[i-1]))first=i;
      const percentile=[first,Math.max(1,pool.length-1)];
      if(fans)index.set(pool[i].handle.toLowerCase(),percentile);
      else pool[i].standing[field]=percentile;
    }
    if(fans)for(const r of circles){
      const place=index.get(r.handle?.toLowerCase());
      if(place&&r.audience)r.standing[field]=place;
    }
    counts[field]=pool.length;
  }
  for(const field of ['annual','event']){
    counts[field]=Object.fromEntries(['',...periods(field)].map(p=>[p,circles.filter(r=>bestPlace(r,field,p)).length]));
  }
  recalculate(records,config);
}
export function measure(r,c=config,includeParts=false){
  if(r.enterprise)return null;
  let total=0,raw=0;
  const parts=[];
  for(let i=0;i<dimensions.length;i++){
    const weight=c.weights[i];if(!weight)continue;
    const [field]=dimensions[i];
    const rank=i>=4?bestPlace(r,field,c[field]):null;
    const stat=r.standing[field];
    if(!rank&&!stat)continue;
    total+=weight;
    parts.push({field,weight,stat,rank});
  }
  if(!total)return null;
  for(const part of parts){
    const {weight,stat,rank}=part;
    const points=stat?weight/total*stat[0]*100/stat[1]:weight/total*rank.points;
    raw+=points;
    if(includeParts)Object.assign(part,{points,percent:100*weight/total});
  }
  // Stretch the upper tail only after weighting, preserving the original
  // ordering. Share the scaled total proportionally across the breakdown.
  const p=Math.max(0,Math.min(1,raw/100));
  const scaled=MAX_HEAT*(p+1-Math.sqrt(1-p))/2;
  if(includeParts)for(const part of parts)part.points=raw?part.points*(scaled/raw):0;
  return {rankValue:raw,raw:scaled,score:Math.round(scaled),parts:includeParts?parts:undefined};
}
export function recalculate(records,c){
  if(!validConfig(c))throw Error('Invalid heat preferences');
  config={weights:[...c.weights],annual:c.annual,event:c.event};
  for(const r of records){
    if(r.enterprise)continue;
    const result=measure(r);
    // Converting to the display scale can collapse near-equal floats.
    r.rankValue=result?.rankValue??null;
    r.scoreRaw=result?.raw??null;r.score=result?.score??null;
  }
}
export function applyWeights(records,c){
  recalculate(records,c);
  let saved=true;
  try{localStorage.setItem(weightKey,JSON.stringify(config))}catch{saved=false}
  window.dispatchEvent(new Event('heat-change'));
  return saved;
}
export const rankOrder=(a,b)=>b.rankValue-a.rankValue||
  (config.weights[0]&&((b.metrics?.sales??-1)-(a.metrics?.sales??-1)))||a.key.localeCompare(b.key);
