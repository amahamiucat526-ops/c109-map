import {strict as assert} from 'node:assert';
import {readFileSync,existsSync} from 'node:fs';
import {byLabel,byHall,guide,loadCatalog,records} from '../site/guide.js';
import {drawPicks,pickModes} from '../site/picks.js';
import {xAccounts,xHandle,profilePath,identity,brandAccounts} from '../site/x-avatars.js';
import {portraits} from '../site/x-portraits.js';
import {galleryFor} from '../site/gallery.js';
import {facetMatch,emptyFacets,countChoices} from '../site/subjects.js';
const read=k=>JSON.parse(readFileSync('site/data/'+k+'.json'));
await loadCatalog(read);
// Public X profiles are matched by account. Booth numbers repeat across days.
const day2=Object.entries(read('d2-cos')).map(([label,r])=>({...r,label,handle:r.x}));
const registered=new Set();
for(const r of [...records,...day2]){
  const handles=xAccounts(r);
  const card=r.enterprise?brandAccounts(r):identity(r);
  assert.equal((card.match(/data-x-face=/g)||[]).length,handles.length,r.label);
  for(const h of handles){
    assert.match(h,/^\w{1,15}$/);
    assert(card.includes('href="https://x.com/'+h+'"'));
    registered.add(h.toLowerCase());
  }
}
for(const [h,path] of Object.entries(portraits)){
  assert(registered.has(h),h);
  const user={screen_name:h,protected:false,avatar_url:'https://pbs.twimg.com/profile_images/'+path};
  assert.equal(profilePath({code:200,user},h.toUpperCase()),path);
  assert(!profilePath({code:200,user},h+'x'));
  assert(!profilePath({code:200,user:{...user,protected:true}},h));
}
assert(!xHandle('https://x.com/guest/status/123'));
assert(!xHandle('https://example.org/x.com/guest'));
assert.deepEqual(xAccounts(byLabel.get('112')),['trompe_official','FerenneOfficial']);
assert.deepEqual(xAccounts(byLabel.get('2641')),['NIKKE_japan']);
assert.deepEqual(xAccounts(byLabel.get('A21ab')),['pedori3']);
assert.deepEqual(xAccounts(byLabel.get('A16ab')),['YuFu_toyomimasu']);
assert.deepEqual(xAccounts(byLabel.get('ね19b')),['yoshiku449']);
assert.deepEqual(xAccounts(day2.find(r=>r.label==='ね19b')),['sinano_T']);
console.log('Checked X account mapping for',registered.size,'handles and',Object.keys(portraits).length,'profile image paths.');
const subjects=read('subjects'),media=read('portfolios');
for(const key of [...Object.keys(subjects),...Object.keys(media)])assert(byLabel.has(key),key);
for(const r of records){
  assert(r.themes.length&&r.themes.length===new Set(r.themes).size);
  assert(r.tags.every(t=>guide.tags.includes(t)));
  assert(r.ips.length===new Set(r.ips).size);
  for(const t of r.themeInfo)if(t.url)assert(t.url.startsWith('https://'));
  for(const p of galleryFor(r)){
    if(p.image.startsWith('./'))assert(existsSync('site/'+p.image));else assert(p.image.startsWith('https://'));
  }
  if(r.portfolio.length&&!r.enterprise){
    assert(!r.adult,r.label);
    for(const p of r.portfolio){
      assert(p.image.startsWith('https://embed.pixiv.net/'));
      assert(r.works.some(([type,url,adult])=>type==='p'&&url===p.url&&!adult),r.key);
    }
  }
  for(const sheet of r.sheets||[]){
    assert(['C108','C107'].includes(sheet.event)&&sheet.image.startsWith('https://'));
    assert(!r.enterprise&&!r.adult&&sheet.url.startsWith('https://'));
    assert(!r.portfolio.some(p=>p.url===sheet.url));
    assert(galleryFor(r).some(p=>p.sheet===sheet));
    for(const item of sheet.items){
      assert(r.products.some(p=>p.fromSheet&&p.event===sheet.event&&p.title===item.title&&p.price===item.price));
    }
    if(r.label==='め49ab'&&sheet.event==='C108'){
      assert.deepEqual(sheet.items.map(o=>o.price),[2000,8000,3000,3000]);
      assert.equal(sheet.items[0].contents.length,5);
    }
  }
  assert(!r.products.some(p=>p.fromSheet&&p.event==='C109'));
  if(r.times||r.notices)assert(r.enterprise);
  for(const [time,event] of r.times||[])assert(time&&event);
  for(const f of r.notices||[])assert(f.url.startsWith('https://')&&f.source&&f.text&&['tickets','notice'].includes(f.type));
}
const facts={ips:['ブルーアーカイブ','アイドルマスター'],themes:['校园','偶像'],tags:['漫画','画集']};
let result=records.filter(r=>facetMatch(r,facts));
assert.equal(result.length,88);assert.equal(result.filter(r=>r.hall==='e7').length,42);
assert.equal(countChoices(facts),6);assert(facetMatch(facts,facts,'',true));
const subset={ips:['ブルーアーカイブ'],themes:['校园'],tags:['画集']};
assert(facetMatch(subset,facts));assert(!facetMatch(subset,facts,'',true));
for(const k of Object.keys(facts))assert(!facetMatch({...subset,[k]:[]},facts));
assert.equal(records.filter(r=>facetMatch(r,emptyFacets())).length,10186);
const count=f=>records.filter(f).length;
console.log({halls:Object.keys(byHall).length,ips:new Set(records.flatMap(r=>r.ips)).size,themes:new Set(records.flatMap(r=>r.themes)).size,tags:guide.tags.length,matched:result.length,programs:count(r=>r.times?.length),notices:records.flatMap(r=>r.notices||[]).length,images:count(r=>galleryFor(r).length),dlsite:count(r=>r.themeInfo.some(t=>t.url?.includes('dlsite.com')))});


for(const [mode] of pickModes){
  const first=drawPicks(mode),second=drawPicks(mode,first);
  assert.equal(first.length,5);
  assert.equal(second.length,5);
  assert.equal(new Set([...first,...second].map(r=>r.key)).size,10);
}
