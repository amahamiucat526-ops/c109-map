import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {projectAlbum} from './album.mjs';
import {records} from '../site/guide.js';
import {saleFiles} from '../site/sale-files.js';
import {saleID,saleImage,salePictures,partial} from '../site/sale-pictures.js';
import {shopName} from '../site/online.js';
import {xAccounts,localPortrait} from '../site/x-avatars.js';

const index=await projectAlbum();
assert.ok(readFileSync('site/data/sale-index.json','utf8')===JSON.stringify(index)+'\n',
  'Sale data changed. Rebuild the gallery with npm run album.');
const {entries,thumbs}=index;
const byCode=new Map(entries.map(v=>[v.code,v]));
const files=new Set(),displayed=new Set(),images=new Set(),smaller=new Set(thumbs);
assert.equal(entries.length,byCode.size,'Ambiguous booth in gallery');
for(const [url,file] of saleFiles){
  assert.match(url,/^(?:https:\/\/|\.\/samples\/)/);
  assert.match(file,/^[0-9a-f]{18}\+?$/);
  const id=saleID(url),big=id+'.webp',small=(file.endsWith('+')?'thumb/':'')+big;
  assert.equal(saleImage(url),'./sale-photos/'+big);
  assert.equal(saleImage(url,true),'./sale-photos/'+small);
  assert.equal(smaller.has(id),file.endsWith('+'));
  images.add(id);files.add(big);files.add(small);
}
const existing=readdirSync('site/sale-photos',{recursive:true}).filter(f=>f.endsWith('.webp'));
assert.deepEqual(new Set(existing),files,'Missing or unused WebP file');
for(const f of files){
  const bytes=readFileSync('site/sale-photos/'+f);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',f);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',f);
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length,f);
}
for(const r of records){
  const listing=byCode.get(r.label);
  if(listing){
    assert.deepEqual(listing.accounts.map(a=>a.handle),xAccounts(r),r.label+' account order');
    for(const a of listing.accounts)assert.equal(a.portrait,localPortrait(a.handle)||undefined,a.handle);
  }
  const mapped=salePictures(r),shown=byCode.get(r.label)?.images||[];
  assert.deepEqual(mapped.map(p=>p.id),shown.map(p=>p.id),r.label);
  if(r.adult&&r.label==='A21ab'&&!r.extra?.xNews?.absent){
    assert.equal(r.uid,'24012320');
    assert.deepEqual(shown.map(i=>[i.id,i.url]),[['a943e0b146951655b1','https://x.com/pedori3/status/2135667123032920493']]);
  }else if(r.adult||r.extra?.xNews?.absent)assert(!shown.length,r.label);
  for(const [i,pic] of mapped.entries()){
    assert.equal(shown[i].label.includes('局部预览'),partial(pic.image));
    assert.equal(shown[i].url,pic.url,r.label+' missing credit');
  }
}
let itemCount=0;
for(const r of entries){
  const ids=new Set(r.images.map(it=>it.id));
  assert.equal(r.images.length,ids.size,r.code+' duplicate');
  for(const pic of r.images){
    assert.match(pic.url,/^https:\/\//);
    assert(['menu','item','event','store'].includes(pic.kind));
    assert(images.has(pic.id),r.code+' missing asset');
    displayed.add(pic.id);
  }
  for(const p of r.items.concat(r.web)){
    assert.ok(p.name&&p.name!=='undefined',r.code+' missing title');
    for(const offer of p.shops)assert.equal(offer.name,shopName(offer.url));
    for(const ref of p.pictures){
      assert(ids.has(ref.id),r.code+' photo from a different booth');
      if(ref.label.includes('品书'))assert.equal(r.images.find(i=>i.id===ref.id).kind,'menu',r.code);
    }
    if(p.pictures.length)itemCount++;
  }
}
assert.deepEqual(displayed,images);
assert.equal(byCode.get('ケ21b').items[0].price,500);
assert.equal(byCode.get('ケ21b').items[0].shops[0].shopPrice,800);
assert(byCode.get('ケ21b').images.find(i=>i.kind==='menu'));
assert(byCode.get('ケ21b').items[0].pictures.find(i=>i.label==='商品图'));
assert(byCode.get('2233').items.some(p=>p.price===2700&&p.webPrice===2750&&p.pictures.length));
const designs=byCode.get('2311');
assert.deepEqual(designs.items.map(p=>p.price),[1100,3300]);
assert.deepEqual(designs.items.map(p=>p.pictures.length),[4,3]);
for(const [i,p] of designs.items.entries()){
  for(const pic of p.pictures){
    const photo=designs.images.find(img=>img.id===pic.id);
    assert(photo.variant.startsWith(i===0?'A-':'B-'));
    assert.equal(photo.url,'https://bushiroad.com/ck109_goods');
  }
}
const cotton=byCode.get('2333');
assert.deepEqual(cotton.items.slice(0,3).map(p=>p.price),[5000,18000,35000]);
assert(cotton.items.every(p=>p.pictures.some(pic=>pic.id===cotton.images[0].id&&pic.label==='本届品书')));
assert(!JSON.stringify(index).includes('data:image/'));
console.log('Sale album verified:',entries.filter(r=>r.images.length).length,'booths,',images.size,'distinct pictures,',thumbs.length,'thumbnails,',itemCount,'linked products.');
