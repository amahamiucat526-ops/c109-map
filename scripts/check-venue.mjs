// Prices, public images and fulfilment rules are scoped to December 31.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCatalog,records,byLabel} from '../site/guide.js';
import {saleID,salePictures,publicSheet,itemPictures} from '../site/sale-pictures.js';
import {makeAlbum} from '../site/sale-album-data.js';
import {xAccounts,localPortrait} from '../site/x-avatars.js';
await loadCatalog(k=>JSON.parse(readFileSync('site/data/'+k+'.json','utf8')));
const list=new Map(makeAlbum(records).map(r=>[r.code,r]));
const price=(k,re)=>list.get(k).items.find(p=>re.test(p.name)).price;
const choco=byLabel.get('ウ16ab');
assert.equal(choco.name,'Chocomonaka');
assert(xAccounts(choco).some(handle=>handle.toLowerCase()==='curl_q_'));
assert(localPortrait('curl_Q_'));
assert.equal(price('ウ16ab',/namaiki/i),2500);
assert(list.get('ウ16ab').web.some(p=>p.webPrice===3928));
assert.equal(price('A21ab',/新刊セット「黒」/),2000);
assert.equal(price('A21ab',/グッズセット「白」/),10000);
const french=byLabel.get('A21ab'),sheet=publicSheet(french);
assert.equal(sheet.id,'a943e0b146951655b1');
assert.deepEqual(salePictures(french).map(p=>p.id),[sheet.id]);
assert.equal(publicSheet({...french,uid:'12345'}),null);
assert.equal(publicSheet({...french,extra:{...french.extra,xNews:{absent:true}}}),null);
assert(list.get('A21ab').items.filter(p=>p.pictures.length).every(p=>p.name.includes('白')));
assert.equal(price('め49ab',/Rounded Blend/),1500);
assert.equal(price('め49ab',/クリアポーチ/),2000);
for(const [k,n] of [['2511',23],['2521',495],['2531',50]]){
  assert.equal(list.get(k).items.length,n);
  assert(list.get(k).items.every(o=>Number.isSafeInteger(o.price)&&o.price>0));
}
assert.equal(price('2531',/カレンダー/),1650);
for(const [k,mode] of [['2222','pickup'],['1933','display'],['2621','display']]){
  assert.equal(list.get(k).venue.mode,mode);
  assert.equal(list.get(k).items.length,0);
}
assert.equal(price('1133',/ブリキカード 特別BOX/),12000);
assert.equal(price('1133',/ブリキカード vol/),700);
assert.equal(price('2323',/ストラップ A（BOX/),13200);
assert.equal(price('2323',/ストラップ A（単品/),880);
assert.equal(price('1236',/ゴブリンさん（1 カートン/),50000);
assert.equal(price('1236',/ゴブリンさん（1 個/),8000);
assert(byLabel.get('1943').guests.some(g=>g.name==='カモミール'&&g.date==='2026-12-31'));
assert.equal(byLabel.get('ス24a').handle,'kakao_3percent');
assert.equal(byLabel.get('ふ33a').handle,'nnnnoooo007');
assert(list.get('ふ33a').images.length>=10);
assert.equal(price('め49ab',/白峰さん 抱き枕/),null);
let count=0,checked=0;
for(const r of records){
  if(!r.venueCheck)continue;
  const {checked:date,conditions,sources}=r.venueCheck;
  assert.match(date,/^2026-12-\d{2}$/);
  assert(conditions&&sources.length&&sources.every(s=>s.startsWith('https://')),r.label);
  assert.equal(list.get(r.label).checked,date);
  checked++;
  if(!r.enterprise)continue;
  for(const o of r.items.filter(o=>o.verifiedOn)){
    const label=r.label+' '+o.name;
    assert(r.sources.includes(o.url),label);
    assert(o.price==null||Number.isSafeInteger(o.price)&&o.price>=0,label);
    if(o.image)assert(saleID(o.image),label);
    else if(!o.photoVariants&&!o.shopImage)assert.equal(itemPictures(r,o).length,0,label);
    count++;
  }
}
assert(checked>=32&&count>1500);
console.log('Validated '+checked+' day-three venue notes and '+count+' source-linked exhibitor products.');
// Price-list pages may be part of a multi-day post. Only the reviewed
// page is attached, and a web listing is never a fallback for its price.
assert.equal(price('d01a',/山で食べるグルメが一番旨い 3/),1500);
assert.deepEqual(list.get('d01a').items.find(t=>t.name.includes('旨い 3')).shops.map(t=>t.shopPrice),[1600,2200]);
assert.equal(price('か27b',/FOR ALL THE VARIOUS ARTISTS/),1000);
assert.match(list.get('か27b').venue.conditions,/限购 2 本/);
assert.equal(price('セ15a',/メイドのおとめっ/),500);
assert.equal(price('ソ39b',/巨大天狗/),200);
assert.equal(price('ソ39b',/巨大ヒロイン大乱闘/),700);
assert.equal(price('つ01ab',/ADDICTION$/),1000);
assert.equal(price('r17a',/神さまを捨てに 5/),null);
assert.equal(price('え06b',/ADORABLE METEOR/),300);
assert.equal(price('o43a',/薄いカードの薄い本 2026/),500);
assert(!list.get('き18b').items.some(p=>p.name==='新刊3冊'));
assert.equal(price('き18b',/ずっと一緒なの/),400);
assert.match(list.get('ケ59a').warning.text,/ケ59b/);
assert(!list.get('ケ59b')?.items.some(p=>p.name==='anone.'));
const byPage=list.get('せ09b');
assert(byPage.images.filter(p=>p.url.endsWith('/153590177')).length>=2);
const itemPage=word=>byPage.items.find(p=>p.name.includes(word)).pictures.find(p=>p.label.includes('品书')).id;
assert.notEqual(itemPage('AFTER STAR FALL'),itemPage('イラストカード'));
