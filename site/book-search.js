import {catalogWorks} from './book-data.js';
import {bookTerms,traitsFor,parseTraits} from './book-terms.js';
import {html,icon} from './ui.js';

const library=new WeakMap();
const platforms={
  p:['Pixiv 投稿','https://www.pixiv.net/artworks/',''],
  c:['C109 投稿','https://www.pixiv.net/artworks/',''],
  h:['DLsite','https://www.dlsite.com/home/work/=/product_id/','.html'],
  d:['DLsite','https://www.dlsite.com/maniax/work/=/product_id/','.html'],
  f:['FANZA','https://www.dmm.co.jp/dc/doujin/-/detail/=/cid=','/'],
  m:['Melonbooks','https://www.melonbooks.co.jp/detail/detail.php?product_id=',''],
  a:['Melonbooks','https://www.melonbooks.co.jp/detail/detail.php?product_id=','']
};
function shelf(r){
  if(library.has(r))return library.get(r);
  const works=[],seen=new Set();
  function add(work){
    const id=work.url||work.title;
    if(!work.tags.length||!id||seen.has(id+'|'+work.title))return;
    seen.add(id+'|'+work.title);
    works.push(work);
  }
  // An offer is the only source of a C109 sales match. An artist's
  // illustration, a previous work, or a generic tag cannot prove a sale.
  for(const p of r.products||[]){
    if(!p.title||p.kind==='menu')continue;
    const sale=p.event==='C109';
    add({title:p.title,url:p.url,tags:traitsFor(p.title),source:sale?'本届商品':p.event||'往期商品',sale,priority:sale?6:4});
  }
  for(const [k,id,name,labels,ip] of catalogWorks[r.uid]||[]){
    const [platform,prefix,suffix]=platforms[k],art=k==='p'||k==='c';
    const title=name||platform+' · '+id;
    add({title,ip,url:prefix+id+suffix,tags:labels.split(' '),art,source:platform,
      general:art&&!r.adult,adult:k==='d'||k==='f'||k==='a',numberOnly:!name,priority:k==='c'?5:art?2:3});
  }
  // A work URL can carry several independently verified subject tags.
  const sources=new Map();
  for(const t of r.themeInfo||[]){
    if(!t.url||!bookTerms.has(t.theme))continue;
    if(!sources.has(t.url))sources.set(t.url,{url:t.url,tags:[],source:'题材线索',title:t.basis,priority:1});
    sources.get(t.url).tags.push(t.theme);
  }
  for(const s of sources.values())add(s);
  library.set(r,works);
  return works;
}

export function descriptionSearch(input,pool,ctx,matchText,knownName){
  const intent=parseTraits(input);
  if(!intent||(!bookTerms.has(input)&&knownName()))return null;
  const {include,exclude,rest}=intent;
  const general=include.includes('萝莉');
  const evidence=new Map(),result=[];
  const current=ctx.current===true;
  const unrestricted=!current&&!intent.thisEvent&&!general;
  for(const r of pool){
    if(!r.key?.startsWith('C109-D3-')||r.enterprise||general&&r.adult)continue;
    const matches=shelf(r).filter(w=>{
      if(current&&!w.sale||general&&!w.general||intent.thisEvent&&!w.sale&&w.source!=='C109 投稿')return false;
      if(!include.every(t=>w.tags.includes(t))||exclude.some(t=>w.tags.includes(t)))return false;
      return !rest.length||rest.every(t=>matchText(w.title+'|'+(w.ip||''),t)||matchText(r.name,t)||matchText(r.author,t));
    });
    // A single existing subject can be useful without a known book. It must
    // never complete a multi-word query by supplying another work's trait.
    if(!matches.length&&unrestricted&&include.length===1&&!exclude.length&&!rest.length){
      const t=include[0],topic=r.themeInfo?.find(o=>o.theme===t);
      if(topic||r.tags?.includes(t))matches.push({tags:[t],source:'摊位线索',title:topic?.basis||'目录商品分类',priority:0});
    }
    if(!matches.length&&unrestricted&&(input===r.name||input===r.author)){
      matches.push({tags:[],source:input===r.name?'同名社团':'同名作者',title:input,priority:0});
    }
    if(!matches.length)continue;
    matches.sort((a,b)=>b.priority-a.priority||Number(!!a.numberOnly)-Number(!!b.numberOnly));
    evidence.set(r,matches);
    result.push(r);
  }
  ctx.intent=intent;
  ctx.evidence=evidence;
  return result.sort((a,b)=>evidence.get(b)[0].priority-evidence.get(a)[0].priority||
    Number(!!evidence.get(a)[0].numberOnly)-Number(!!evidence.get(b)[0].numberOnly)||
    (b.score??-1)-(a.score??-1)||a.label.localeCompare(b.label,'ja'));
}

export function evidenceLine(matches){
  if(!matches?.length)return '';
  const m=matches[0];
  const source=m.sale?'C109 商品':m.source+(m.adult?' · 18+':'');
  return '<span class="work-line"><span><em class="'+(m.sale?'now':m.priority<2?'lead':'')+'">'+html(source)+'</em>'+
    (matches.length>1?'<i>另 '+(matches.length-1)+' 条</i>':'')+'</span><b>'+html(m.title)+'</b></span>';
}
export function matchHeading(ctx){
  const {include,exclude,rest}=ctx.intent;
  return '<span class="query-terms">'+[...(ctx.intent.thisEvent?['C109']:[]),...include,...rest,...exclude.map(t=>'排除 '+t)].map(t=>'<em>'+html(t)+'</em>').join('')+'</span>';
}
export function workPanel(ctx,r){
  const matches=ctx?.evidence?.get(r);
  if(!matches)return '';
  const lines=matches.map(w=>{
      const label=html(w.title)+(w.url?icon('link'):'');
      return '<div><small>'+html(w.source)+(w.adult?' · 18+':'')+(w.tags.length?' · '+html(w.tags.join(' / ')):'')+'</small>'+
        (/^https:\/\//.test(w.url||'')?'<a href="'+html(w.url)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>':'<b>'+label+'</b>')+'</div>';
    });
  return '<section class="work-panel"><header>搜索命中 '+matchHeading(ctx)+'</header>'+
    lines.slice(0,3).join('')+
    (lines.length>3?'<details><summary>查看其余 '+(lines.length-3)+' 条</summary>'+lines.slice(3).join('')+'</details>':'')+
    (matches.some(w=>!w.sale)?'<p>投稿、过往作品和题材线索仅供参考，本届贩售请核对品书。</p>':'')+'</section>';
}

