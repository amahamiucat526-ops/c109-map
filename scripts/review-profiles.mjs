// Offline review only. A public account can mention, sell for or share space
// with a different circle. Never write a candidate directly into the catalogue.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {byLabel,loadCatalog} from '../site/guide.js';

const clean=value=>(value||'').normalize('NFKC').replace(/[\s“”「」『』【】・]/gu,'');
const name=value=>clean(value).toLowerCase();
const thirdDay=/(?:3|三)日目|木(?:曜|\))|12[月/.\-]31|大晦日/u;
const seats=/([東西南])(?:地区)?(?:[1-7](?:ホール)?)?([A-Za-zぁ-ヺ])(?:ブロック)?[-_‐−ー]?(\d{1,2})(a[,&/]?b|[ab])(?![a-z\d])/gu;

export function profileCandidates({url,displayName,text=''},catalogue=byLabel){
  const match=/^https:\/\/(?:twitter|x)\.com\/(\w{1,15})\/status\/(\d{16,20})$/.exec(url);
  if(!match||!displayName||/^RT\s+@/i.test(text))return [];
  const display=clean(displayName),body=clean(text);
  if(!/C109|コミ(?:ケ|ックマーケット)109/i.test(display+body))return [];
  if(/同席参加|売り?子お手伝い|代理で|友人サークル.*に委託/.test(display+body))return [];
  const found=new Map();
  for(const [source,t] of [['displayName',display],['text',body]]){
    if(!thirdDay.test(t))continue;
    for(const [,district,block,num,side] of t.matchAll(seats)){
      // Case and kana distinguish East 7 from South, and East from West.
      const label=block+num.padStart(2,'0')+side.replace(/[,/&]/g,'');
      const r=catalogue.get(label);
      if(!r||r.enterprise||!r.hall.startsWith(({東:'e',西:'w',南:'s'})[district])||found.has(label))continue;
      const author=name(r.author),circle=name(r.name),owner=name(display);
      if(!(author.length>=2&&owner.includes(author))&&
         !(circle.length>=3&&(owner.includes(circle)||name(body).includes('サークル'+circle))))continue;
      const handle=match[1];
      found.set(label,{label,handle,url,source});
    }
  }
  return [...found.values()];
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=new URL('../site/data/',import.meta.url);
  await loadCatalog(k=>JSON.parse(readFileSync(new URL(k+'.json',dir),'utf8')));
  const seen=new Set();
  // Japanese posts can contain a literal U+2028, which is not a JSONL separator.
  for(const line of readFileSync(0,'utf8').split('\n')){
    if(!line.trim())continue;
    for(const item of profileCandidates(JSON.parse(line))){
      const key=item.label+'@'+item.handle.toLowerCase();
      if(byLabel.get(item.label).handle||seen.has(key))continue;
      seen.add(key);
      console.log(JSON.stringify(item));
    }
  }
}
