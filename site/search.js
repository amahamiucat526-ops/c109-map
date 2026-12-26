import {records,byKey,byLabel,user,ipName} from './guide.js';
import {aliases} from './search-aliases.js';
import {descriptionSearch} from './book-search.js';
import {xAccounts} from './x-avatars.js';

const cache=new WeakMap(),groups=new Map();
const chars={'東':'东','館':'馆','鐵':'铁','檔':'档','藍':'蓝','學':'学','應':'应','樂':'乐','寫':'写','體':'体','廣':'广','島':'岛','葉':'叶','櫻':'桜','樱':'桜','龍':'龙','愛':'爱','壞':'坏','戰':'战','勝':'胜','絕':'绝','區':'区','團':'团','畫':'画','與':'与','銀':'银','雙':'双'};
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase()
 .replace(/[ァ-ヶ]/g,k=>String.fromCharCode(k.charCodeAt(0)-96))
 .replace(/[東館鐵檔藍學應樂寫體廣島葉櫻樱龍愛壞戰勝絕區團畫與銀雙]/g,k=>chars[k])
 .replace(/[^\p{L}\p{N}]/gu,'');
const shortAlias=t=>/^[a-z]{1,3}$/.test(t);
const identifiers=new Set();
let indexed=0;
function isIdentifier(term){
  for(;indexed<records.length;indexed++){
    const r=records[indexed];
    for(const n of [r.name,r.author,r.extra?.author,r.owner?.name,...xAccounts(r),...r.ips,...r.ips.map(ipName),
      ...(r.guests||[]).map(g=>g.name)])if(n)identifiers.add(normalize(n));
  }
  return identifiers.has(term);
}
for(const group of [...aliases,['Frenchletter','フレンチレター','藤崎光','藤崎ひかり','ふじさきひかり','Hikari Fujisaki','Fujisaki Hikari']]){
  const terms=[...new Set(group.map(normalize).filter(Boolean))];
  for(const t of terms)groups.set(t,[...new Set([...(groups.get(t)||[]),...terms])]);
}
export const matchingTag=(name,q)=>{const text=normalize(name),term=normalize(q);return (groups.get(term)||[term]).some(t=>text.includes(t))};
function entry(r){
  if(!cache.has(r)){
    const main=[r.name,r.author,...xAccounts(r),r.extra?.author,r.flagship?.title,r.owner?.name,
      ...(r.guests||[]).flatMap(g=>[g.name,g.role,g.look?.character,g.look?.ip,g.profile?.split('/').at(-1)]),...(r.ips||[]),...(r.ips||[]).map(ipName)];
    const names=[...new Set(main.filter(Boolean).map(normalize).filter(Boolean))];
    const blocks=[...names,normalize(r.label),normalize(r.extra?.ip),...r.search.split('•').map(normalize),...(r.experiences||[]).map(normalize)];
    cache.set(r,{names,full:blocks.join('|'),label:normalize(r.label),brand:normalize(r.name),enterprise:r.enterprise});
  }
  return cache.get(r);
}
// Bounded edit distance with adjacent transpositions. Never fuzzy-correct booth numbers.
function close(term,word){
  const m=term.length,n=word.length,limit=m>=8?2:1;
  if(n<m-limit||n>m+limit)return false;
  let prev=Array.from({length:n+1},(_,j)=>j),before;
  for(let i=1;i<=m;i++){
    const line=[i];let min=i;
    for(let j=1;j<=n;j++){
      let v=Math.min(prev[j]+1,line[j-1]+1,prev[j-1]+(word[j-1]===term[i-1]?0:1));
      if(j>1&&i>1&&term[i-2]===word[j-1]&&term[i-1]===word[j-2])v=Math.min(v,before[j-2]+1);
      min=Math.min(min,v);line[j]=v;
    }
    if(min>limit)return false;
    before=prev;prev=line;
  }
  return prev[n]<=limit;
}
function scoreToken(index,term,note){
  if(index.label===term)return 130;
  if(index.brand===term)return 125;
  if(index.names.includes(term))return index.enterprise?123:120;
  const alt=groups.get(term);
  if(alt?.some(t=>index.names.includes(t)))return index.enterprise?122:112;
  if(alt&&shortAlias(term))return alt.some(t=>t.length>=2&&!shortAlias(t)&&index.full.includes(t))?62:0;
  if(index.label.startsWith(term))return 101;
  if(index.names.some(t=>t.startsWith(term)))return 90;
  if(index.names.some(t=>t.includes(term)))return 80;
  if(index.full.includes(term)||note.includes(term))return 70;
  if(alt?.some(t=>t.length>=2&&!shortAlias(t)&&index.full.includes(t)))return 55;
  return 0;
}
function approximate(names,t){
  if(t.length<3||t.length>45||/^\d+$/.test(t))return 0;
  for(const n of names){
    if(n.length<t.length-2||n.length>t.length+2)continue;
    if(t.length>=8&&!n.includes(t.slice(0,2))&&!n.includes(t.slice(-2))&&!n.includes(t.slice(3,5)))continue;
    if(close(t,n))return 35;
  }
  return 0;
}
export function searchBooths(raw,pool=records,context={}){
  delete context.intent;
  delete context.evidence;
  delete context.account;
  let input=String(raw||'').normalize('NFKC').trim().slice(0,120);
  if(!input)return [];
  const direct=byKey.get(input)||byLabel.get(input);
  if(direct&&pool.includes(direct))return [direct];
  const prefix=input.match(/^(?:C109[- ]?D3[- ]?)?(东|東|西|南|[EWS])\s*([1-7])(?:号?[馆館]|ホール)?(?:[\s\-·/]*)(?=[^\d]|$)/i);
  if(prefix){
    const hall=({'东':'e','東':'e','西':'w','南':'s'}[prefix[1]]||prefix[1].toLowerCase())+prefix[2];
    input=input.slice(prefix[0].length);
    pool=pool.filter(r=>r.hall===hall);
    if(!input)return pool;
  }
  const account=/^(?:@|https?:\/\/)/i.test(input);
  input=input.replace(/^[@#]/,'').replace(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/(\w{1,15})(?:[/?#].*)?$/i,'$1');
  // Preserve underscores and numeric account names before fuzzy or seat matching.
  if((account||input.includes('_'))&&/^\w{1,15}$/.test(input)){
    const key=input.toLowerCase();
    const exact=pool.filter(r=>xAccounts(r).some(h=>h.toLowerCase()===key));
    if(exact.length){
      context.account=key;
      return exact;
    }
  }
  const key=input.replace(/[\s\-‐·号]/g,'');
  const booth=key.match(/^([a-zA-Zぁ-ヺ])(\d{1,2})(ab|a|b)?$/i);
  if(booth||/^\d{3,4}$/.test(key)){
    const ref=booth?booth[1]+booth[2].padStart(2,'0'):key;
    const side=booth?.[3]?.toLowerCase();
    const pick=pool.filter(r=>r.marker.label===ref&&(!side||r.side===side||r.side==='ab'));
    if(pick.length)return pick;
    if(booth){
      const label=normalize(ref);
      const alt=pool.filter(r=>normalize(r.marker.label)===label&&(!side||r.side===side||r.side==='ab'));
      if(alt.length)return alt;
    }
    if(booth&&!groups.has(normalize(key)))return [];
  }
  const term=normalize(input);
  if(!term)return [];
  // Unprefixed names can also match a circle, a title or a tag. Keep those
  // results while showing the right person's photo in a shared booth.
  if(/^\w{1,15}$/.test(input))context.account=input.toLowerCase();
  if(!account&&!groups.has(term)&&pool[0]?.key?.startsWith('C109-D3-')){
    const works=descriptionSearch(input,pool,context,matchingTag,()=>isIdentifier(term));
    if(works){
      if(prefix)context.intent.prefix=prefix[0];
      return works;
    }
  }
  const parts=[...new Set(input.split(/[\s,、，+]+/).map(normalize).filter(Boolean))].slice(0,8);
  const hits=[],alternatives=[];
  for(const r of pool){
    const index=entry(r),note=user.notes[r.key]?.text?normalize(user.notes[r.key].text):'';
    let points=scoreToken(index,term,note);
    if(!points&&parts.length>1){
      const scores=parts.map(t=>scoreToken(index,t,note));
      if(scores.every(Boolean))points=Math.min(...scores)+4;
    }
    if(points)hits.push({r,points});
    else if(term.length>=3)alternatives.push(r);
  }
  if(!hits.length&&!booth&&!/^\d+$/.test(term)){
    const near=term.length>=4?[...groups.keys()].filter(t=>t.length>=4&&close(term,t)):[];
    for(const r of alternatives){
      const index=entry(r);
      let points=approximate(index.names,term);
      if(!points&&near.some(t=>scoreToken(index,t,'')>=62))points=30;
      if(!points&&parts.length>1&&parts.every(t=>scoreToken(index,t,'')||approximate(index.names,t)))points=25;
      if(points)hits.push({r,points});
    }
  }
  return hits.sort((a,b)=>b.points-a.points||(b.r.score??-1)-(a.r.score??-1)||a.r.label.localeCompare(b.r.label,'ja')).map(h=>h.r);
}

