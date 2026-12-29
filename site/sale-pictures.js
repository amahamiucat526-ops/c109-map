import {saleFiles} from './sale-files.js';
import {storeReference} from './online.js';

// Only reviewed images in this edition have a local copy. Source URLs stay
// intact for credits, older catalogues and links to the original post.
export const saleID=src=>saleFiles.get(src)?.slice(0,18);
export function saleImage(src,thumb=false){
  const file=saleFiles.get(src);
  if(!file)return src;
  return './sale-photos/'+(thumb&&file.endsWith('+')?'thumb/':'')+file.slice(0,18)+'.webp';
}
export const partial=src=>src?.startsWith('https://embed.pixiv.net/decorate.php?');
// The plush set has a signed-off public menu. Other materials stay separate.
export function publicSheet(r){
  const p=r?.extra?.checkedPublicMenu;
  if(r?.label!=='A21ab'||r.uid!=='24012320'||r.extra?.xNews?.absent||
      p?.url!=='https://x.com/pedori3/status/2135667123032920493'||
      p.image!=='https://pbs.twimg.com/media/HaNj3ZSa8AAcQlg.jpg?name=orig'||
      saleID(p.image)!=='a943e0b146951655b1')return null;
  return {...p,id:saleID(p.image),kind:'menu'};
}
// Some circles also publish all-ages titles. Each entry names the exact
// reviewed post, file, booth and products. Never use the shop as a fallback.
const publicWorks = {
  "E21a": {
    "uid": "24031428",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HatHMF_bsAAldL1.jpg?name=large",
        "url": "https://x.com/milotot_/status/2137880908992815176",
        "kind": "event",
        "date": "2026-12-29",
        "title": "Felice · 新刊封面",
        "titles": [
          "Felice（1P 漫画まとめ本）"
        ],
        "id": "972af4d1e8efb304fb"
      }
    ]
  },
  "お01ab": {
    "uid": "24028649",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/Hanjjy8bsAA6BbO.jpg?name=large",
        "url": "https://x.com/motosakana/status/2137489786327998561",
        "kind": "event",
        "date": "2026-12-28",
        "title": "再接続のバイデ · 新刊封面",
        "titles": [
          "再接続のバイデ"
        ],
        "id": "af557ecfd0a132b131"
      },
      {
        "image": "https://pbs.twimg.com/media/HaOAcLsbcAA3UG9.jpg?name=large",
        "url": "https://x.com/motosakana/status/2135692135039226127",
        "kind": "event",
        "date": "2026-12-23",
        "title": "不確定未来のウルズの番外編 · 新刊封面",
        "titles": [
          "不確定未来のウルズの番外編"
        ],
        "id": "3a9d512e93f48e5392"
      }
    ]
  },
  "あ05a": {
    "uid": "24010437",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HaiIi0TasAAnaXL.jpg?name=large",
        "url": "https://x.com/ftobefilled/status/2137111254007222364",
        "kind": "event",
        "date": "2026-12-27",
        "title": "アウイナイトの欠片 · 委托新刊插画",
        "titles": [
          "アウイナイトの欠片"
        ],
        "id": "54b7140b7a9a4b5ac6"
      }
    ]
  },
  "あ33b": {
    "uid": "24021223",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HZDBihgbkAAsMTB.jpg?name=large",
        "url": "https://x.com/endori_/status/2130416502063198532",
        "kind": "event",
        "date": "2026-12-09",
        "title": "30 周年纪念画集 · 入稿公告",
        "titles": [
          "銀河お嬢様伝説ユナ 深闇のフェアリィ30周年記念本"
        ],
        "id": "f2082a01fde534b534"
      }
    ]
  },
  "t17a": {
    "uid": "24006951",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HZ52OPWawAAyiMF.jpg?name=large",
        "url": "https://x.com/Wood_Pecker_/status/2134279067956576662",
        "kind": "event",
        "date": "2026-12-19",
        "title": "狐娘快楽壺中天 第六卷 · 新刊封面",
        "titles": [
          "狐娘快楽壺中天 6巻"
        ],
        "id": "e8d6bf6d53be8c3f3a"
      }
    ]
  },
  "チ59a": {
    "uid": "24033870",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HZ5Szm2acAAALk1.jpg?name=large",
        "url": "https://x.com/Hati_Botan/status/2134234678056173650",
        "kind": "menu",
        "date": "2026-12-19",
        "title": "TRANSPORT · 新刊和周边品书",
        "titles": [
          "桃木モモのモンスター化図鑑",
          "ステッカー（各）",
          "アクリルキーホルダー（各）"
        ],
        "id": "dd7803aaaab12fa79e"
      }
    ]
  },
  "か04b": {
    "uid": "24003421",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HZp5ggvaMAEvGAa.jpg?name=large",
        "url": "https://x.com/ewoageru_akaunt/status/2133152694231859632",
        "kind": "event",
        "date": "2026-12-16",
        "title": "日菜！ · 新刊封面",
        "titles": [
          "日菜!コミュニケーションを取るわよ!"
        ],
        "id": "9c33fe779c4ccecbb3"
      }
    ]
  },
  "う34a": {
    "uid": "24025760",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HaNzw66bcAAaxfl.jpg?name=large",
        "url": "https://x.com/10kizoku/status/2135678276060459468",
        "kind": "event",
        "date": "2026-12-23",
        "title": "ちかしつの鍵 · 新刊封面",
        "titles": [
          "ちかしつの鍵"
        ],
        "id": "e82fbd6e0506855848"
      }
    ]
  },
  "に06a": {
    "uid": "24016592",
    "pictures": [
      {
        "image": "https://pbs.twimg.com/media/HadwGNra8AAXMAJ.jpg?name=large",
        "url": "https://x.com/AwatakeTakahiro/status/2136800452759142869",
        "kind": "event",
        "date": "2026-12-26",
        "title": "熱帯雨林区の由美子さん · 新刊封面",
        "titles": [
          "熱帯雨林区の由美子さん"
        ],
        "id": "962693b54839d324e9"
      }
    ]
  }
};
function allAgesWorks(r){
  const group=publicWorks[r.label];
  if(!group||group.uid!==r.uid||r.extra?.xNews?.absent||!r.adult)return [];
  return group.pictures.filter(p=>saleID(p.image)===p.id);
}
const cache=new WeakMap();
export function salePictures(r){
  if(!r||r.extra?.xNews?.absent)return [];
  if(r.adult){const p=publicSheet(r);return p?[p]:allAgesWorks(r)}
  if(cache.has(r))return cache.get(r);
  const out=[],seen=new Set();
  function add(image,label,url,kind,date,variant){
    const id=saleID(image);
    if(!id||seen.has(id))return;
    seen.add(id);
    const title=label+(partial(image)?' · 局部预览':'');
    out.push({id,image,title,url,kind,date,variant});
  }
  for(const m of r.salesMedia||[])add(m.image,m.title,m.url,m.kind,m.date);
  for(const m of r.previews||[])if(m.kind==='menu'||m.kind==='event')add(m.image,m.title,m.url,m.kind,m.date);
  const products=r.enterprise?r.items||[]:(r.products||[]).filter(p=>p.event==='C109');
  function addItem(o,web=false){
    if(o.shopAdult)return;
    const title=o.title||o.name;
    if(!web)for(const v of o.photoVariants||[]){
      add(v.image,v.code+' · '+v.title,o.url||r.url,'item',o.date,v.code);
    }
    add(o.image,(web?'网店商品':'本届商品')+' · '+title,o.imageSource||o.url||r.url,web?'store':'item',o.date);
    add(o.shopImage,'网店配图 · '+title,o.shopUrl||o.url,'store',o.shopDate);
  }
  for(const p of products)addItem(p,storeReference(p));
  for(const p of r.shopOnly||[])addItem(p,true);
  const weight=p=>Number(partial(p.image))*4+({menu:0,item:1,event:2,store:3}[p.kind]??2);
  out.sort((a,b)=>weight(a)-weight(b));
  cache.set(r,out);
  return out;
}

// A price list for the whole booth must never masquerade as an item photo.
export function itemPictures(r,o){
  const list=[],seen=new Set();
  const add=(label,src)=>{
    if(!src||seen.has(src))return;
    list.push([label+(partial(src)?' · 局部预览':''),src]);seen.add(src);
  };
  if(!r||o.shopAdult||r.extra?.xNews?.absent)return list;
  if(r.adult){
    const p=publicSheet(r);
    if(p&&o.image===p.image&&o.event==='C109'&&o.url===p.url)add('本届品书',p.image);
    if(o.event==='C109'&&!storeReference(o)&&!o.venueChange){
      for(const work of allAgesWorks(r)){
        if(work.titles.includes(o.title))add(work.kind==='menu'?'本届品书':'本届配图',work.image);
      }
    }
    return list;
  }
  const thisEvent=o.event==='C109'||r.enterprise;
  const announcements=thisEvent?r.salesMedia||[]:[];
  const sheet=announcements.find(m=>m.kind==='menu'&&m.image===o.image);
  add('网店配图',o.shopImage);
  for(const v of o.photoVariants||[])add('款式 '+v.code,v.image);
  add(sheet?'本届品书':'原始配图',o.image);
  // Exhibitors publish several menus at one URL. An unrelated page
  // must not appear on a product whose own image was withheld.
  if(thisEvent&&!storeReference(o)&&!sheet&&!o.verifiedOn){
    const match=announcements.find(m=>m.url&&m.url===o.url&&m.kind==='menu');
    const related=match||announcements.find(m=>m.url&&m.url===o.url);
    if(related)add(match?'本届品书':'同帖配图',related.image);
    if(!list.length)add('本摊品书',announcements.find(m=>m.kind==='menu')?.image);
  }
  return list;
}
