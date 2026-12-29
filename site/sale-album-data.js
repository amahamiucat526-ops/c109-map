// A whitelisted, public-only projection shared by the website and the standalone album.
import {saleID,salePictures,itemPictures,partial} from './sale-pictures.js';
import {shops,storeReference} from './online.js';
import {xAccounts,localPortrait} from './x-avatars.js';
const source=url=>/^https:\/\//.test(url||'')&&!url.includes('comicmarket-labo.com')?url:undefined;
const kinds={menu:'品书',event:'贩卖公告',item:'商品图',store:'网店配图'};
const featured=['め52ab','あ54ab','め44ab','め61b','め45ab','あ60ab','ケ21b','ク50ab','の35a','2233','め57ab','つ10ab','コ04a','1913','ウ12ab','ひ10a','1351','フ48b','b42a','へ37b','ム31b','つ03b'];
function offer(o){
  // Retain the original status. Readers check the sale window at view time,
  // including when opening an offline copy.
  return shops(o,NaN).map(s=>({url:s.url,name:s.name,status:s.status,shopPrice:s.shopPrice,variant:s.variant,adult:s.adult||undefined,
    digital:s.digital,start:s.start,end:s.end,notice:s.notice}));
}
export function makeAlbum(records,cart){
  const data=[];
  for(const r of records){
    if(r.extra?.xNews?.absent)continue;
    const scans=salePictures(r);
    const images=scans.map(s=>({id:s.id,kind:s.kind,label:/^(旧版|更正) · /.test(s.title)?s.title:s.variant?'款式 '+s.variant:kinds[s.kind]+(partial(s.image)?' · 局部预览':''),title:s.title,variant:s.variant,url:source(s.url),date:s.date}));
    const current=r.enterprise?r.items||[]:r.products.filter(p=>p.event==='C109'&&p.kind!=='menu');
    const project=(p,web)=>{
      const sources=web?[['网店配图',p.shopImage],['网店商品',p.image]]:itemPictures(r,p);
      const included=new Set();
      const pics=sources.flatMap(([label,src])=>{
        const id=saleID(src);
        if(!id||included.has(id)||!images.some(s=>s.id===id))return [];
        included.add(id);
        const tag=label==='原始配图'?'商品图':label;
        return [{id,label:tag}];
      });
      return {name:(p.venueNo?'No.'+p.venueNo+' · ':'')+(p.title||p.name),pictures:pics,
        price:web?undefined:p.price,proposed:web?undefined:p.proposedPrice,
        reservationOnly:!web&&p.reservationOnly||undefined,
        webPrice:p.shopPrice,detail:web&&!p.venueSource&&!p.detail?.includes('仅网购记录')?undefined:p.detail,
        source:source(p.venueSource||p.url),date:p.date,shops:offer(p),no:p.venueNo};
    };
    const original=new Map();
    const items=current.filter(p=>!storeReference(p)).map(p=>{
      const item=project(p,false);
      original.set(item,p);
      return item;
    });
    if(items.some(p=>p.no))items.sort((a,b)=>(a.no??Infinity)-(b.no??Infinity));
    // A menu is sorted for reading. The map stores selections at the original
    // catalogue positions, including gaps for withdrawn or earlier editions.
    if(cart&&items.length&&!r.venueCheck?.mode){
      const slots=items.map(item=>{
        const p=original.get(item);
        if(!p||p.sameAs||p.soldOut||p.venueChange||p.reservationOnly||p.kind==='menu')return null;
        const i=(r.enterprise?r.items:r.products).indexOf(p);
        if(i<0)throw Error('No matching venue item at '+r.label);
        const title=r.enterprise?p.name:p.title;
        if(!title)throw Error('Missing venue title at '+r.label);
        return title===item.name&&!p.previousTitle&&!p.priceWithdrawn?i:
          [i,title,p.previousTitle||null,!!p.priceWithdrawn];
      });
      if(slots.some(slot=>slot!==null))cart[r.label]=[r.key,...slots];
    }
    const web=[...(r.shopOnly||[]),...current.filter(storeReference)].map(p=>project(p,true));
    const posts=r.salesPosts.map(p=>({kind:p.kind,type:p.type,note:p.note||undefined,date:p.date,url:source(p.url)}));
    if(!r.venueCheck&&!items.length&&!web.length&&!images.length&&!posts.length)continue;
    // Allow an attendee to copy an item from a menu without inventing a catalogue entry.
    if(cart&&r.hasMarket&&!items.length&&!r.venueCheck?.mode)cart[r.label]=[r.key];
    const hall=({e:'东',w:'西',s:'南'})[r.hall[0]]+r.hall.slice(1)+'馆';
    const warning=r.extra?.seatWarning;
    // A withdrawn listing has no public sale row. Keep its names to catch
    // requests copied from a superseded menu without changing any saved entry.
    const unavailable=[...new Set((r.enterprise?r.items:r.products).filter(p=>p.venueChange||
      p.soldOut&&(r.enterprise||p.event==='C109')).flatMap(p=>[p.name||p.title,p.previousTitle]).filter(Boolean))];
    const check=r.venueCheck;
    const venue=check?{mode:check.mode,checked:check.checked,conditions:check.conditions,sources:check.sources.map(source).filter(Boolean)}:undefined;
    const accounts=xAccounts(r).map(handle=>({handle,portrait:localPortrait(handle)||undefined}));
    data.push({code:r.label,hall,menuAt:r.menuAt,name:r.name,author:r.author||'',brand:!!r.enterprise,adult:r.adult||undefined,accounts,
      venue,unavailable:unavailable.length?unavailable:undefined,checked:r.marketChecked,warning:warning?{text:warning.text,url:source(warning.url)}:undefined,items,web,images,posts,date:r.marketDate||undefined});
  }
  const rank=r=>featured.indexOf(r.code)<0?Infinity:featured.indexOf(r.code);
  const recent=r=>Date.parse(r.date)||0;
  const grade=r=>r.images.some(i=>i.label==='品书')?4:r.images.some(i=>i.kind!=='store')?3:r.posts.some(p=>p.kind==='menu')?2.5:r.images.length?2:r.items.length||r.posts.length?1:0;
  return data.sort((a,b)=>rank(a)-rank(b)||grade(b)-grade(a)||recent(b)-recent(a)||a.code.localeCompare(b.code,'ja'));
}
