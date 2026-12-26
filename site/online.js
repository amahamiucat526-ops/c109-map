import {html,icon} from './ui.js';

// Product pages only. A post, publisher homepage or search result is a source,
// never a checkout target. The venue price stays on the product's price field.
const stores=[
  ['VA STORE', /^va-store\.jp$/, /^\/products\/[a-zA-Z0-9_-]+\/?$/],
  ['Melonbooks', /^(?:www\.)?melonbooks\.co\.jp$/, /^\/detail\/detail\.php$/, u=>/^\d+$/.test(u.searchParams.get('product_id'))],
  ['BOOTH', /^(?:[a-z\d-]+\.)?booth\.pm$/, /^\/(?:[a-z-]{2,5}\/)?items\/\d+\/?$/],
  ['虎之穴', /^ecs?\.toranoana\.jp$/, /^\/[a-z\d_]+\/ec\/item\/\d+\/?$/],
  ['DLsite', /^www\.dlsite\.com$/, /^\/(?:home|maniax|girls|bl)\/(?:work|announce)\/=\/product_id\/[A-Z]{2}\d+\.html$/],
  ['FANZA', /^www\.dmm\.co\.jp$/, /^\/dc\/doujin\/-\/detail\/=\/cid=d_\d+\/?$/],
  ['COSPA', /^www\.(?:cospa|geestore)\.com$/, /^\/[\w-]+\/detail\/id\/\d+\/?$/],
  ['KADOKAWA', /^store\.kadokawa\.co\.jp$/, /^\/shop\/g\/g[\w-]+\/?$/],
  ['ムービック', /^www\.movic\.jp$/, /^\/shop\/g\/g[\w-]+\/?$/],
  ['カーテン魂', /^curtain-damashii\.shop$/, /^\/shopdetail\/\d+\/?$/],
  ['アニクロ', /^aniclo\.jp$/, /^\/products\/[\w-]+\/?$/],
  ['LILITH', /^www\.lilith-soft\.com$/, /^\/store\/product\/[\w-]+\/\d+\/?$/],
  ['DMM', /^www\.dmm\.com$/, /^\/mono\/hobby\/-\/detail\/=\/cid=[\w-]+\/?$/],
  ['マブラヴ', /^muvluv-official-store\.myshopify\.com$/, /^\/products\/[\w-]+\/?$/],
  ['ANIPLEX', /^online\.aniplex\.co\.jp$/, /^\/item(?:\/[\w.-]+\/?|[A-Za-z0-9]+\.html)$/],
];
export function shopName(url){
  if(typeof url!=='string'||!url.startsWith('https://'))return '';
  let u;
  try{u=new URL(url)}catch{return ''}
  if(u.username||u.password||u.port)return '';
  return stores.find(([,host,path,verify])=>host.test(u.hostname)&&path.test(u.pathname)&&(!verify||verify(u)))?.[0]||'';
}
const labels={open:'可网购',preorder:'可网购',sold:'已售罄',closed:'已截止',upcoming:'待开售',unknown:'网店页'};
export function shops(o,now=Date.now()){
  if(!o||o.kind==='menu')return [];
  const list=[o,...(o.otherShops||[])],seen=new Set(),out=[];
  for(const item of list){
    const url=item.shopUrl||item.url, name=shopName(url);
    if(!name||seen.has(url))continue;
    seen.add(url);
    let status=Object.hasOwn(labels,item.shopStatus)?item.shopStatus:'unknown';
    // The event's official sale windows include the Tokyo UTC offset.
    if(now>=Date.parse(item.shopEnd))status='closed';
    else if(now<Date.parse(item.shopStart))status='upcoming';
    const adult=item.shopAdult||name==='FANZA'||/\/(?:maniax|tora_r|joshi_r)\//.test(url);
    out.push({name,url,status,available:status==='open'||status==='preorder',shopPrice:item.shopPrice,
      asOf:item.shopDate,start:item.shopStart,end:item.shopEnd,variant:item.shopVariant,
      notice:status==='unknown'?item.shopNotice:'',adult,digital:item.shopDigital});
  }
  return out.sort((a,b)=>Number(b.available)-Number(a.available));
}
export const canOrder=o=>shops(o).some(s=>s.available);
export function orderableProducts(r){
  const current=r.enterprise?r.items||[]:r.products.filter(o=>o.event==='C109');
  return [...current,...r.shopOnly].filter(canOrder);
}
// Older catalogues kept store-only records among the indexed products.
// Leave their slots in place for saved lists, but do not offer a venue purchase.
export function storeReference(o){
  return !!(o?.detail?.includes('仅网购')||o?.price==null&&o?.shopUrl&&
    (o.kind==='work'||/现场价格与配货未确认|现场供应及价格请向摊主确认/.test(o.detail||'')));
}
export function onlineLinks(o,full=false,availableOnly=false){
  const links=shops(o).filter(s=>!availableOnly||s.available);
  if(!links.length)return '';
  const title=o.title||o.name||'商品';
  return (full?links:links.slice(0,1)).map(s=>{
    const label=labels[s.status]+(s.adult?' 18+':'');
    const info=[s.name,s.variant,s.digital?'电子版':'',s.status==='preorder'?'预购':s.notice,
      Number.isFinite(s.shopPrice)?'¥'+s.shopPrice.toLocaleString('zh-CN')+(o.detail?.includes('起价')?' 起':''):''].filter(Boolean).join(' · ');
    const start=s.status==='upcoming'&&s.start?' · 东京时间 '+s.start.slice(5,16).replace('T',' ').replace('-','/'): '';
    const desc=label+start+' · '+info+' · '+title;
    return '<a class="shop-link'+(s.available?' is-open':'')+'" href="'+html(s.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+html(desc)+'" title="'+html(desc)+'">'+
      '<span>'+label+icon('link')+'</span>'+(full?'<small>'+html(info+start)+'</small>':'')+'</a>';
  }).join('');
}
