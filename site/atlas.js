import { CIRCLE_LAYOUTS } from './circle-layouts.js';
import { CORPORATE_LAYOUTS } from './corporate-layouts.js';
import { FACILITY_LAYOUTS } from './facility-layouts.js';
import { AREAS } from './venue-data.js';
import { OCCUPANCY } from './occupancy.js';

export const LAYOUTS = { ...CIRCLE_LAYOUTS, ...CORPORATE_LAYOUTS, ...FACILITY_LAYOUTS };
export const clean = value => String(value??'').normalize('NFKC').replace(/[\s・·‐—–_「」号馆\-]/g,'');
const parseNumber = /^([^0-9]+?)(\d{1,2})([ab]{0,2})$/;
export function parseQuery(raw){
  const q = clean(raw).replace(/^(?:东|東|西|南)(?:\d(?=[^\d]))?/, '');
  const match=q.match(parseNumber);
  return match?{q,number:match[1]+match[2].padStart(2,'0'),side:match[3]}:{q,number:q,side:''};
}
export function matchStall(marker,query){
  const key=clean(marker.label);
  if(!query.q)return true;
  if(query.number!==query.q || query.q.match(parseNumber))return key===query.number;
  if(/^\d+$/.test(query.q))return key.includes(query.q);
  return key.startsWith(query.q) || (marker.name && clean(marker.name).toLowerCase().includes(query.q.toLowerCase()));
}
export function lookup(area,query){
  const direct=query.trim().match(/^C109-D3-([EWS]\d)-(.+)$/i);
  if(direct && direct[1].toLowerCase()!==area.id)return null;
  if(direct)query=direct[2];
  const raw=clean(query),q=raw.toLowerCase();
  if(!q)return {area};
  const {id,code,name,japanese,theme,description,category}=area;
  if(!direct&&/^(?:[EWSews]|[东東西南])\d$/.test(raw)){
    return q===id||raw.replace('東','东')===clean(name)?{area}:null;
  }
  const district={东:'[东東]',西:'西',南:'南'}[name[0]];
  const text=[code,name,japanese,theme,description,({circle:'社团摊位',corporate:'企业展位',cosplay:'Cosplay'})[category]];
  const matches=text.some(word=>word&&clean(word).toLowerCase().includes(q));
  if(/^[东東西南]/.test(raw)&&district&&!new RegExp('^'+district).test(raw)&&!matches)return null;
  if(/^[东東西南]\d[^\d]/.test(raw)&&name[1]!==raw[1])return null;
  const parsed=parseQuery(query);
  const marker=parsed.q && LAYOUTS[id]?.markers.find(m=>matchStall(m,parsed));
  const exact=marker&&clean(marker.label)===parsed.number;
  const side=marker&&status(id,marker)==='whole'?'ab':parsed.side;
  if(matches||marker)return {area,marker:marker||null,side,exact};
  return null;
}
export function rectangleFor(marker,side){
  if(!marker.bbox || !marker.aSide || !['a','b'].includes(side))return marker.bbox;
  const [l,t,r,b]=marker.bbox,midX=(l+r)/2,midY=(t+b)/2;
  const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};
  return {left:[l,t,midX,b],right:[midX,t,r,b],top:[l,t,r,midY],bottom:[l,midY,r,b]}[side==='a'?marker.aSide:opposite[marker.aSide]];
}
// The W1 floorplan is common to both dates, but its occupants and a/b splits change.
// Build the second day's index only from its own catalogue, never from OCCUPANCY.
export function dayTwoPhotoIndex(catalog){
  const desks=new Map(), seats=new Map();
  for(const marker of LAYOUTS.w1.markers){
    const rows=[];
    for(const side of ['ab','a','b']){
      const label=marker.label+side;
      if(!Object.hasOwn(catalog,label))continue;
      const row={...catalog[label],key:'C109-D2-W1-'+label,label,side,marker,bbox:rectangleFor(marker,side)};
      // A withdrawal is still searchable by address. Older catalog images and
      // announcements no longer represent what can be bought on the day.
      if(row.absent){
        row.salesPosts=(row.salesPosts||[]).filter(p=>p.type==='缺席公告');
        row.sales=[];
        row.menus=[];
      }
      row.hasMarket=!row.absent&&!!(row.salesPosts?.length||row.sales?.length||row.menus?.some(m=>m.reviewed));
      rows.push(row);seats.set(label,row);
    }
    if(!rows.length||(rows.length>1&&rows[0].side==='ab'))throw Error('西 1 馆第二日桌号不完整 '+marker.label);
    desks.set(marker.label,rows);
  }
  if(seats.size!==Object.keys(catalog).length)throw Error('第二日目录与西 1 馆底图不匹配');
  return {desks,seats};
}
export const objectId = (hall,marker,side='')=>'C109-D3-'+hall.toUpperCase()+'-'+marker.label+side;
export function status(hall,m) {return OCCUPANCY[hall]?.[m.label] || 'unknown'}
export function sidesFor(hall,m) {
  const state=status(hall,m);
  if(state==='whole')return ['ab'];
  if(state==='a'||state==='b')return [state];
  return ['a','b'];
}
export const halls=AREAS.filter(a=>['circle','corporate'].includes(a.category));
export const counts=Object.fromEntries(['circle','corporate'].map(key=>[key,halls.filter(a=>a.category===key).reduce((n,a)=>n+LAYOUTS[a.id].markers.length,0)]));
