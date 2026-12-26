// Check the public announcement trail and a shopping list saved before the
// venue prices were published. Never read a local browser profile.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {records,byLabel,user,budget,loadCatalog,planTrip,selected,withdrawn} from '../site/guide.js';
import {purchases,fundsView} from '../site/shopping.js';
import {searchBooths} from '../site/search.js';
import {xAccounts} from '../site/x-avatars.js';
import {storeReference} from '../site/online.js';
import {makeAlbum} from '../site/sale-album-data.js';
import {dayTwoPhotoIndex} from '../site/atlas.js';

const strawberry='C109-D3-S2-a12a',book='C109-D3-W1-め55a';
user.saved[strawberry]=2;
user.visited[strawberry]=1;
user.notes[strawberry]={text:'留到最后'};
user.items[strawberry]={1:{title:'いちご大福本 第2弾',price:null,qty:2,estimate:800}};
user.items[book]={
  0:{title:'いちばん近くで、雨上がりを待つ',price:null},
  1:{title:'名字不符',price:null,estimate:250},
};
const robot='C109-D3-W1-ぬ24a';
user.items[robot]={0:{title:'原创机器人画集',price:null,qty:2}};
const read=f=>JSON.parse(readFileSync('site/data/'+f+'.json','utf8'));
await loadCatalog(read);
assert.deepEqual(user.items[robot],{1:{title:'BARBARIANS AT THE GATE',price:1000,qty:2}});
delete user.items[robot];
assert.equal(user.items[strawberry][1].title,'いちご大福が好きだ！');
assert.equal(user.items[strawberry][1].price,500);
assert.equal(user.items[book][0].price,1000);
assert.equal(user.items[book][1].price,null);
assert.equal(user.saved[strawberry],2);
assert.equal(user.visited[strawberry],1);
assert.equal(user.notes[strawberry].text,'留到最后');
assert.deepEqual(budget(),{sum:2000,estimated:250,total:2250,n:4,pending:1,unknown:0});
const canceled=byLabel.get('ち14ab'),keep=byLabel.get('P19b');
assert(withdrawn(canceled));
user.saved[canceled.key]=1;
user.items[canceled.key]={0:{title:'Sarubedo 插画与漫画集',price:1500,qty:2}};
assert.deepEqual(budget(),{sum:2000,estimated:250,total:2250,n:4,pending:1,unknown:0});
assert.deepEqual(planTrip([canceled,keep]).map(r=>r.key),[keep.key]);
assert(selected().includes(canceled));
assert.equal(user.items[canceled.key][0].qty,2);
assert.match(purchases(),/保留记录 · 未计入预算/);
assert(!fundsView().includes('ち14ab'));
// Some catalogues price individual books to the yen. Use the actual line
// items and their quantities, including when totals span several booths.
const stand=byLabel.get('i18b'),before=budget();
const exact=[499,1099,2999].map(price=>{
  const index=stand.products.findIndex(p=>p.event==='C109'&&p.price===price);
  assert(index>=0,'missing i18b price '+price);
  return [index,{title:stand.products[index].title,price,qty:price===499?2:1}];
});
user.saved[stand.key]=1;
user.items[stand.key]=Object.fromEntries(exact);
assert.equal(budget().sum-before.sum,5096);
assert.equal(budget().total-before.total,5096);
assert.equal(budget().n-before.n,4);
assert.match(purchases(),/5,096/);
assert.match(purchases(),/998/);
delete user.items[stand.key];
delete user.saved[stand.key];
assert.deepEqual(budget(),before);
const listings=new Map(makeAlbum(records).map(r=>[r.code,r]));
const xPost=/^https:\/\/x\.com\/(\w{1,15})\/status\/(\d+)$/;
const pixiv=/^https:\/\/www\.pixiv\.net\/(?:artworks\/|novel\/show\.php\?id=)\d+$/;
let checked=0,onlyText=0,absent=0;
function checkPost(p,code,handles){
  const m=xPost.exec(p.url);
  assert(m||pixiv.test(p.url),code+' missing announcement');
  assert(['menu','notice','release'].includes(p.kind)&&p.type,code+' missing type');
  assert.match(p.date,/^2026-\d\d-\d\d$/);
  if(m){
    assert(handles.has(m[1].toLowerCase()),code+' account mismatch '+m[1]);
    const jst=Number(BigInt(m[2])>>22n)+1288834974657+9*3600000;
    assert.equal(p.date,new Date(jst).toISOString().slice(0,10),code+' X post date');
  }
  checked++;
}
for(const r of records){
  const listing=listings.get(r.label);
  const handles=new Set(xAccounts(r).map(h=>h.toLowerCase()));
  const urls=new Set();
  for(const p of r.salesPosts){
    checkPost(p,r.label,handles);
    assert(!urls.has(p.url),r.label+' duplicate announcement');
    urls.add(p.url);
  }
  if(r.extra.xNews?.absent){
    assert(!r.hasMarket&&!r.hasMenu&&!listing,r.label+' withdrawn booth');
    assert(!r.products.some(o=>o.event==='C109'),r.label+' withdrawn item');
    assert(r.salesPosts.length&&r.salesPosts[0].kind==='notice');
    absent++;
    continue;
  }
  if(r.salesPosts.length){
    assert(r.hasMarket&&listing,r.label+' missing announcement in album');
    assert.deepEqual(listing.posts.map(p=>p.url),[...urls],r.label);
    if(!listing.images.length&&!listing.items.length)onlyText++;
  }
  if(r.marketDate){
    assert.ok([...r.salesPosts,...r.salesMedia,...(r.items||r.products)].some(p=>
      p.date===r.marketDate&&(xPost.test(p.url)||pixiv.test(p.url)||r.salesMedia.includes(p)&&r.sources?.includes(p.url))),r.label+' store or event date used as bulletin');
  }
  const available=(r.items||r.products).filter(p=>(r.enterprise||p.event==='C109')&&p.kind!=='menu'&&!storeReference(p));
  assert.equal(listing?.items.length||0,available.length,r.label+' public item count');
  for(const item of listing?.items||[]){
    if(Number.isFinite(item.proposed))assert.equal(item.price,null,r.label+' unconfirmed price');
  }
}
const day2=read('d2-cos');
const secondary=dayTwoPhotoIndex(day2).seats;
let secondDayMarket=0;
for(const [key,r] of secondary){
  const handles=new Set(xAccounts({...r,handle:r.x}).map(h=>h.toLowerCase()));
  for(const p of r.salesPosts||[])checkPost(p,'D2 '+key,handles);
  if(r.absent){
    assert(!r.hasMarket&&!r.sales.length&&!r.menus.length);
    assert(r.salesPosts.length&&r.salesPosts.every(p=>p.type==='缺席公告'));
  }else if(r.salesPosts?.length||r.sales?.length){
    assert(r.hasMarket);
    secondDayMarket++;
  }
}
assert(secondDayMarket>0);
assert.equal(secondary.get('む11a').absent,true);
assert(secondary.get('ひ14b').hasMarket);
assert(secondary.get('の46ab').sales.some(p=>p.price===4000&&p.title.includes('ヒルチャール')));
assert(!listings.get('P09b')?.items.some(p=>p.name.includes('ヒルチャール')&&p.source===secondary.get('の46ab').sales[0].url));
assert(listings.get('ケ01ab').items.some(p=>p.price===3000&&p.name.includes('新刊セット')));
assert(onlyText>0&&absent>0);
assert(searchBooths('只卖既刊').some(r=>r.label==='ウ55b'));
assert(searchBooths('@MikaPikaZo').some(r=>r.label==='め52ab'));
assert(listings.get('め52ab').items.some(o=>o.price===3000&&o.name.includes('NERD 2')));
assert(listings.get('モ49b').items.some(o=>o.price===0&&o.name.includes('準備号')));
assert(listings.get('め55a').items.some(o=>o.price===1000&&o.shops.length));
assert.equal(listings.get('P19b').items.filter(o=>o.reservationOnly).length,2);
assert(listings.get('P19b').items.some(o=>!o.reservationOnly&&o.price===3000));
assert.equal(storeReference({kind:'set',price:null,shopUrl:'https://booth.pm/ja/items/123',detail:'现场价格与配货未确认。'}),true);
console.log('Verified',checked,'public announcements,',onlyText,'text-only notices,',absent,'withdrawals and saved venue prices.');
