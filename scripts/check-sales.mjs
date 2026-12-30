import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCatalog,byLabel,records,user,budget,profileURL} from '../site/guide.js';
import {canOrder,shops,shopName,onlineLinks,orderableProducts,storeReference} from '../site/online.js';
import {galleryFor} from '../site/gallery.js';
import {saleID} from '../site/sale-pictures.js';
import {withContacts} from './catalog-contacts.mjs';

const read=k=>JSON.parse(readFileSync('site/data/'+k+'.json','utf8'));
const bagKey='C109-D3-S3-2233';
const [fuu,rui]=read('corp')['2233'].items.slice(64,66);
assert.ok(fuu.previousTitle&&fuu.previousTitle===rui.previousTitle);
user.items[bagKey]={
  64:{title:fuu.previousTitle,price:null,quantity:2},
  65:{title:rui.previousTitle,price:null,quantity:1},
  66:{title:'其他商品',price:null},
};
await loadCatalog(read);
assert.match(user.items[bagKey][64].title,/野々山 風/);
assert.match(user.items[bagKey][65].title,/野々山 流/);
assert.equal(user.items[bagKey][64].quantity,2);
assert.equal(user.items[bagKey][65].price,11000);
assert.equal(user.items[bagKey][66].price,null);
delete user.items[bagKey];
const seat=label=>byLabel.get(label);
const dayItems=r=>r.enterprise?(r.items||[]):r.products.filter(p=>p.event==='C109');
// Public price lists and book covers from articles the sellers linked on X.
// Match the full image URL to the exact article, author, booth and reviewed products.
const reviewedArticles=new Map([
  ["https://assets.st-note.com/img/1798539004-Zmkr9IVjz5fgR0pOlSd4Jub7.jpg?width=1200",
    ["l17b","24009143","2026-12-29","event","https://x.com/C_tourism/status/2137856905783767251","https://note.com/c_tourism/n/nc4d3229c431d",[0]]],
  ["https://blog-imgs-189.fc2.com/k/a/n/kanazawaxpress/2026122117222111e.png",
    ["ヌ58b","24002008","2026-12-21","event","https://x.com/kanazawaxpress/status/2134930309913436519","https://kanazawaxpress.blog.fc2.com/blog-entry-402.html",[0]]],
  ["https://cdn-ak.f.st-hatena.com/images/fotolife/s/shouyutechou/20261230/20261230005029.jpg",
    ["c09a","24030906","2026-12-30","menu","https://x.com/mu_mu_/status/2137958944471683487","https://shouyutechou.hatenablog.com/entry/2026/12/30/014500",[0,1,2,3,4,5,6]]],
  ["https://embed.pixiv.net/decorate.php?illust_id=153894671",
    ["ヒ49b","24021848","2026-12-30","event","https://x.com/t_19801127/status/2137934291296559405","https://www.pixiv.net/artworks/153894671",[0]]],
  ["https://assets.st-note.com/img/1798298588-wuJkK9lsGx0TcIitEp5jMBzV.png?width=1200",
    ["ハ23b","24008128","2026-12-27","event","https://x.com/borgenGZ/status/2136846687843037552","https://note.com/abemon/n/n5aafb15b28ec",[0]]],
  ["https://assets.st-note.com/img/1798298688-nVhJcrutjqC2dAS73RlyaLoP.jpg?width=1200",
    ["ハ23b","24008128","2026-12-27","event","https://x.com/borgenGZ/status/2136846687843037552","https://note.com/abemon/n/n5aafb15b28ec",[1]]],
  ["https://assets.st-note.com/img/1798298737-9OotZTMsm2inbqICNBvE5hja.jpg?width=1200",
    ["ハ23b","24008128","2026-12-27","event","https://x.com/borgenGZ/status/2136846687843037552","https://note.com/abemon/n/n5aafb15b28ec",[2]]],
  ["https://assets.st-note.com/img/1798417196-gfwXnoT0aW5lYG3LmIJivbus.jpg?width=1200",
    ["r11a","24003140","2026-12-28","menu","https://x.com/Den_meiji/status/2137359119296479658","https://note.com/tbz46/n/ne1a7ba89d451",[0,1,2,3,4,5,6,7]]],
  ["https://3zyolno.work/uploads/view/c1289c1a660c64ca58f9469238ca3a56.jpg",
    ["お48a","24018247","2026-12-29","menu","https://x.com/ryotohmi/status/2137902046447833539","https://3zyolno.work/article/8",[0,1,2,3]]],
  ["https://cdn-ak.f.st-hatena.com/images/fotolife/H/HOSHIIMO/20261225/20261225110659.png",
    ["マ16ab","24016557","2026-12-25","menu","https://x.com/_39ML_/status/2136287003750904291","https://39ml.hatenablog.jp/entry/C109",[0,1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21]]],
  ["https://cdn-ak.f.st-hatena.com/images/fotolife/k/kgotolibrary/20261222/20261222231036.png",
    ["m27a","24028878","2026-12-22","menu","https://x.com/kazugoto/status/2135380011385557366","https://kazugoto.hatenablog.com/entry/2026/12/22/231942",[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]]],
  ["https://assets.st-note.com/img/1798528853-hsWTX2qLMS531urdBHQOKE0b.jpg?width=1200",
    ["j01b","24024616","2026-12-29","menu","https://x.com/AchiFujimura/status/2137819179864727762","https://note.com/achifujimura/n/na579446e8b58",[0,1,2,5,6,7]]],
]);
const usedArticles=new Set();
const seen=new Set();
let pages=0,images=0,menus=0,available=0,sellers=0;
for(const r of records){
  if(!r.enterprise)assert.equal(profileURL(r),'https://webcatalog.circle.ms/circle/'+r.uid);
  const items=dayItems(r);
  const shown=[...items,...r.shopOnly];
  assert.equal(r.hasOnline,shown.some(canOrder),r.label+' online filter');
  const orders=orderableProducts(r);
  assert.deepEqual(orders,shown.filter(canOrder),r.label+' search offers');
  if(orders.length)sellers++;
  available+=orders.length;
  if(r.adult)assert.equal(r.salesMedia.length,0);
  const gallery=new Set(galleryFor(r).map(p=>p.image));
  for(const p of r.salesMedia){
    const where=r.label+' '+p.url;
    assert.ok(gallery.has(p.image),where);
    assert.ok(!seen.has(r.key+' '+p.image),where);
    seen.add(r.key+' '+p.image);
    assert.match(p.date,/^2026-\d\d-\d\d$/);
    assert.ok(['menu','event'].includes(p.kind));
    if(reviewedArticles.has(p.image)){
      const [label,uid,date,kind,post,article,indices]=reviewedArticles.get(p.image);
      assert.deepEqual([r.label,r.uid,p.date,p.kind,p.url],[label,uid,date,kind,article],where);
      assert(r.salesPosts.some(a=>a.url===post&&a.date===date),where);
      for(const i of indices)assert(items[i]?.image===p.image&&items[i].imageSource===article,where+' #'+i);
      usedArticles.add(p.image);
    }else if(p.image.startsWith('https://assets.st-note.com/')){
      // The artist posted separate menus for the two days. Only the Dec 31 cat sheet belongs here.
      assert.equal(r.label,'ほ24b');
      assert.equal(r.uid,'24001972');
      assert.equal(p.kind,'menu');
      assert.equal(p.url,'https://note.com/bajiru_sauce/n/naedd5c6a8e4b');
      assert.equal(p.image,'https://assets.st-note.com/img/1798507909-mgw6xLzH8E5aINb309U2yQKJ.png?width=1200');
      assert(r.salesPosts.some(a=>a.url==='https://x.com/bajiru_sauce/status/2137724382923604148'&&a.date===p.date),where);
      assert.deepEqual(items.map(o=>o.price),[500,200,2800,3000]);
      assert(items.every(o=>o.image===p.image&&o.imageSource===p.url));
    }else if(p.image.startsWith('https://pbs.twimg.com/media/')){
      assert.match(p.url,/^https:\/\/x\.com\/\w+\/status\/\d+$/,where);
    }else if(r.enterprise&&r.venueCheck?.sources.includes(p.url)){
      assert.ok(r.sources.includes(p.url),where);
      const sheet=new URL(p.image),vendor=new URL(p.url);
      assert.equal(sheet.protocol,'https:',where);
      if(vendor.hostname==='www.grantdesign.shop'){
        assert.equal(r.label,'1424');
        assert.equal(vendor.search,'?mode=f7');
        assert.equal(sheet.hostname,'img07.shop-pro.jp');
        assert(sheet.pathname.startsWith('/PA01397/390/etc_base64/'),where);
      }else assert.equal(sheet.hostname,vendor.hostname,where);
      if(sheet.hash)assert.equal(sheet.origin+sheet.pathname,p.url,where);
    }else if(r.enterprise&&p.image.startsWith('https://static.wixstatic.com/media/')){
      assert.equal(r.label,'2333');
      assert.equal(p.url,'https://www.cottonakameguro.com/post/c109');
      assert.ok(r.sources.includes(p.url));
    }else if(p.image.startsWith('https://i.pximg.net/img-original/img/')){
      const asset=p.image.match(/^https:\/\/i\.pximg\.net\/img-original\/img\/2026\/(?:\d{2}\/){5}(\d+)(?:-[a-f0-9]{32})?_p\d+\.(?:jpg|png|webp)$/);
      assert(asset&&r.pixiv&&!r.adult&&!r.enterprise&&saleID(p.image),where);
      assert.equal('https://www.pixiv.net/artworks/'+asset[1],p.url,where);
      assert(r.salesPosts.some(post=>post.url===p.url&&post.date===p.date),where);
    }else{
      assert.ok(p.image.startsWith('https://embed.pixiv.net/decorate.php?'),where);
      assert.equal('https://www.pixiv.net/artworks/'+new URL(p.image).searchParams.get('illust_id'),p.url);
    }
    images++;
    if(p.kind==='menu')menus++;
  }
  for(const p of r.shopOnly){
    assert.ok(!items.includes(p)&&!p.event&&p.price==null,r.label+' web-only item in venue list');
    assert.ok(shops(p).length,r.label+' missing shop URL');
  }
  for(const p of shown){
    if(r.adult||p.shopAdult)assert.ok(!p.shopImage,r.label+' restricted shop image');
    if(p.proposedPrice!=null)assert.equal(p.price,null);
    const listings=shops(p);
    if(p.shopUrl){
      assert.equal(listings.length,1+(p.otherShops?.length||0),r.label+' '+p.shopUrl);
    }
    for(const l of listings){
      assert.ok(shopName(l.url),r.label+' '+l.url);
      if(l.shopPrice!=null)assert.ok(Number.isSafeInteger(l.shopPrice)&&l.shopPrice>=0);
      assert.equal(l.available,['open','preorder'].includes(l.status));
      if(l.start)assert.ok(Number.isFinite(Date.parse(l.start)));
      if(l.end)assert.ok(Number.isFinite(Date.parse(l.end)));
      pages++;
    }
  }
}
assert.ok(images>0&&menus>0&&pages>0);
const example=seat('ケ21b'),book=dayItems(example).find(p=>p.title==='UNSEEN REFLECT');
assert.ok(!storeReference(book));
assert.equal(book.price,500);
assert.equal(book.shopPrice,800);
const link=onlineLinks(book,true);
assert.ok(link.includes('href="https://booth.pm/ja/items/9330297"'));
assert.ok(link.includes('target="_blank" rel="noopener noreferrer"'));
assert.ok(link.includes('¥800'));
assert.ok(!onlineLinks({...book,title:'"><img src=x>'}).includes('<img'));
user.items[example.key]={[example.products.indexOf(book)]:{...book,quantity:1}};
assert.equal(budget().sum,500);
delete user.items[example.key];
const album=dayItems(seat('フ39b')).find(p=>p.title.includes('MICROCOSM'));
assert.ok(storeReference(album));
assert.equal(album.price,null);
assert.ok(album.shopUrl);
const novels=dayItems(seat('き48a')).filter(canOrder);
assert.deepEqual(novels.map(p=>shops(p)[0].url).sort(),[
  'https://booth.pm/ja/items/9411618','https://booth.pm/ja/items/9411864'
]);
const paperback=dayItems(seat('h29ab')).find(p=>p.title==='割り込みの科学');
const ebook=seat('h29ab').shopOnly.find(p=>p.title.includes('割り込みの科学'));
assert.equal(shops(paperback)[0].shopPrice,1200);
assert.equal(shops(ebook)[0].shopPrice,900);
assert.ok(shops(ebook)[0].digital);
assert.equal(paperback.price,null);
assert.equal(dayItems(seat('ネ48a')).find(p=>p.title==='手作りキーホルダー'&&p.proposedPrice===400).price,null);
const anniversarySet=dayItems(seat('e09b')).find(p=>p.title==='開業36周年記念パッケージ新刊セット');
assert.equal(anniversarySet.price,1300);
assert.ok(!anniversarySet.proposedPrice);
assert.equal(anniversarySet.url,'https://x.com/tsubakihouse_jp/status/2137790343232082005');
assert.ok(seat('さ36b').extra.seatWarning);
const haruhi=seat('2233').items[4];
assert.equal(haruhi.price,2700);
assert.equal(haruhi.shopPrice,2750);
const books=seat('1141').items.filter(o=>o.venueNo);
assert.deepEqual(books.map(o=>o.venueNo).sort((a,b)=>a-b),Array.from({length:79},(_,i)=>i+1));
assert.ok(books.every(o=>Number.isInteger(o.price)&&!storeReference(o)));
assert.ok(books.every(o=>o.venueSource.endsWith('/c109_lineup.pdf')));
assert.ok(storeReference(seat('1141').items[7]));
assert.equal(seat('1141').items[8].price,4200);
const blend=seat('め49ab').shopOnly.find(p=>p.title==='Rounded Blend');
assert.deepEqual(shops(blend).map(o=>o.name).sort(),['Melonbooks','虎之穴']);
assert.equal(onlineLinks(blend,true).match(/<a /g).length,2);
assert.equal(dayItems(seat('め49ab'))[0].price,1500);
const timed=seat('2221').items.find(p=>p.shopStart&&p.shopEnd);
assert.equal(shops(timed,Date.parse(timed.shopStart)-1)[0].status,'upcoming');
assert.equal(shops(timed,Date.parse(timed.shopStart))[0].status,'preorder');
assert.equal(shops(timed,Date.parse(timed.shopEnd))[0].status,'closed');
assert.equal(shops(seat('1323').items[0],Date.parse('2026-12-22T12:00:00+09:00'))[0].status,'closed');
const sample={shopUrl:'https://booth.pm/ja/items/123',shopStatus:'open'};
for(const bad of ['http://booth.pm/ja/items/123','https://booth.pm','https://booth.pm.invalid/items/123',
  'https://www.melonbooks.co.jp/detail/detail.php?product_id=abc','https://booth.pm@evil.invalid/items/123',
  'https://www.pixiv.net/artworks/123','javascript:alert(1)','https://x.com/test/status/123']){
  assert.equal(onlineLinks({...sample,shopUrl:bad}),'');
}
for(const state of ['unknown','closed','sold','unverified',undefined]){
  assert.equal(canOrder({...sample,shopStatus:state}),false);
}
assert.equal(onlineLinks({...sample,kind:'menu'}),'');
assert.equal(shops({...sample,otherShops:[sample]}).length,1);
const two={...sample,shopStatus:'sold',otherShops:[{...sample,shopUrl:'https://booth.pm/ja/items/456'}]};
assert.ok(canOrder(two)&&onlineLinks(two).includes('/456'));
assert.ok(!onlineLinks(two,true,true).includes('/123'));
assert.ok(onlineLinks(two,true,true).includes('/456'));
const csv=readFileSync('site/data/C109-D3-catalog.csv','utf8');
assert.equal(csv.trimEnd().split('\n').length,records.length+1);
assert.ok(!csv.includes('comicmarket-labo.com'));
assert.ok(csv===withContacts(csv,records),'Rebuild catalogue contacts with npm run album.');
console.log('Verified',images,'D3 public images including',menus,'menu pages and',pages,'product links. Venue budgets and web prices are separate.');
console.log('Currently orderable:',available,'products at',sellers,'booths.');
assert.deepEqual(usedArticles,new Set(reviewedArticles.keys()));
