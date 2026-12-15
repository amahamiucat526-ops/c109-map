import {strict as assert} from 'node:assert';
import {readFileSync,existsSync} from 'node:fs';
import {byLabel,byHall,guide,loadCatalog,records,rankOrder} from '../site/guide.js';
import {drawPicks,pickModes,pickCandidates} from '../site/picks.js';
import {bestPlace,config,defaults,measure,presets,rangeText,recalculate,validConfig} from '../site/scoring.js';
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

// Independently reproduce the original percentiles, including ties and the sales tiebreak.
const market=records.filter(r=>r.metrics);
const original=new Map(market.map(r=>[r,0]));
for(const [field,weight] of [['sales',.5],['favorites',.3],['best',.2]]){
  const values=market.map(r=>r.metrics[field]).sort((a,b)=>a-b);
  for(const r of market){
    const percentile=weight*values.indexOf(r.metrics[field])*100/(values.length-1);
    original.set(r,original.get(r)+percentile);
  }
}
const scored=()=>records.filter(r=>r.score!=null).sort(rankOrder);
assert.equal(market.length,2615);
market.sort((a,b)=>original.get(b)-original.get(a)||b.metrics.sales-a.metrics.sales||a.key.localeCompare(b.key));
const ranked=scored();
assert.equal(ranked.length,market.length);
assert(ranked.every((r,i)=>r===market[i]),'the scale must preserve the original order');
const expectedHeat=raw=>500*(1+raw/100-Math.sqrt(1-raw/100));
for(const [r,raw] of original){
  assert.equal(r.rankValue,raw);
  const expected=expectedHeat(raw);
  assert(Math.abs(r.scoreRaw-expected)<1e-9,r.label);
  assert.equal(r.score,Math.round(expected),r.label);
  assert(r.score>=0&&r.score<=1000);
  const parts=measure(r,config,true).parts;
  assert(Math.abs(parts.reduce((sum,p)=>sum+p.points,0)-expected)<1e-9);
}
const top=ranked.slice(0,100);
const before=new Set(top.map(r=>Math.round(original.get(r))));
const after=new Set(top.map(r=>r.score));
assert(after.size>before.size*5,'high scores should be more distinct');
console.log('Top 100 distinct scores:',before.size,'→',after.size);

// Recalculate in memory only, without saving browser preferences.
const preset=name=>({...defaults(),weights:presets[name]});
const zero={...defaults(),weights:defaults().weights.fill(0)};
assert(!validConfig(zero));
assert.throws(()=>recalculate(records,zero));
assert.deepEqual(config,defaults());
const fanSeats=records.filter(r=>r.audience);
const distinctFans=new Set(fanSeats.map(r=>r.handle.toLowerCase()));
const composite=records.filter(r=>r.metrics||r.audience||r.charts?.annual.length||r.charts?.event.length);
assert(distinctFans.size>=604);
for(const r of fanSeats){
  assert.equal(r.audience.handle.toLowerCase(),r.handle.toLowerCase());
  assert(Number.isSafeInteger(r.audience.followers)&&r.audience.followers>=0);
}
for(const [name,size] of [['综合',composite.length],['粉丝榜',fanSeats.length],['漫画年榜',49],['新刊榜',314]]){
  recalculate(records,preset(name));
  const list=scored();
  assert.equal(list.length,size,name);
  assert(list.every(r=>!r.enterprise&&r.score>=0&&r.score<=1000));
  if(name==='粉丝榜'){
    assert.equal(new Set(list.map(r=>r.audience.handle.toLowerCase())).size,distinctFans.size);
    assert(list.every((r,i)=>!i||list[i-1].audience.followers>=r.audience.followers));
  }
}
const multi=byLabel.get('ア02ab');
assert.equal(bestPlace(multi,'annual').period,'2022');
assert.equal(bestPlace(multi,'annual','2024').low,3);
assert.equal(bestPlace(multi,'event').period,'C106');
recalculate(records,{...preset('新刊榜'),event:'C108'});
assert.equal(scored().length,145);
assert.equal(multi.score,Math.round(expectedHeat(100*286/300)));
const banded=byLabel.get('ア04ab');
recalculate(records,{...preset('漫画年榜'),annual:'2023'});
assert.equal(scored().length,13);
assert.equal(rangeText(bestPlace(banded,'annual','2023')),'11–20');
assert.equal(banded.scoreRaw,expectedHeat(71)); // The midpoint of 11–20 on a top-50 list.
assert.equal(measure(byLabel.get('ア03ab'),{...config,annual:'2025'}),null);

// Missing inputs are excluded from the denominator, not counted as zero.
const mixed={...defaults(),weights:[10,0,0,30,60,0]};
const sample=measure({standing:{sales:[1,5],followers:[4,5]}},mixed,true);
assert.deepEqual(sample.parts.map(p=>p.percent),[25,75]);
assert.equal(sample.raw,expectedHeat(65));
assert.equal(measure({standing:{}},mixed),null);

// Exact endpoints, no scores, and pools smaller than two full batches.
recalculate(records,preset('粉丝榜'));
assert.equal(pickCandidates('all',{min:0,max:1000}).length,fanSeats.length);
assert.deepEqual(drawPicks('company',[],{min:0,max:1000}),[]);
const middle=scored()[Math.floor(scored().length/2)].score;
for(const [min,max] of [[0,0],[1000,1000],[middle,middle],[900,1000]]){
  const range={min,max};
  const eligible=records.filter(r=>r.score!=null&&r.score>=min&&r.score<=max);
  const first=drawPicks('circle',[],range),second=drawPicks('circle',first,range);
  assert(eligible.length>0);
  for(const batch of [first,second]){
    assert.equal(batch.length,Math.min(5,eligible.length));
    assert.equal(new Set(batch).size,batch.length);
    assert(batch.every(r=>eligible.includes(r)));
  }
  assert.equal(new Set([...first,...second]).size,Math.min(10,eligible.length));
}
recalculate(records,defaults());

// For builds with floor-specific maps, also check map registration, the
// full connected account list and the manually audited year-to-seat table.
if(readFileSync('site/index.html','utf8').includes('./food-map.js')){
  const {diningPins}=await import('../site/shop-layer.js');
  const {foodPoints}=await import('../site/indoor-food.js');
  const {planKey,pinData,mapData}=await import('../site/food-map.js');
  const {LAYOUTS}=await import('../site/atlas.js');
  const {annual2025}=await import('../site/annual-2025.js');
  const {xCounts,authorProfiles,accountOnly}=await import('../site/x-counts.js');
  const {xDirectory,renderPlatform}=await import('../site/social.js');
  assert.equal(new Set(diningPins.map(p=>p.number)).size,34);
  for(const [i,pin] of diningPins.entries()){
    const key=planKey(i),plan=mapData(key),p=pinData(i);
    const [x,y,w,h]=plan.view;
    assert(existsSync('site/'+plan.image));
    assert(x<=p.x&&p.x<=x+w&&y<=p.y&&p.y<=y+h,p.number);
    if(plan.group==='shops'){
      const point=foodPoints[i];
      assert.deepEqual([p.x,p.y,p.number,key],[point.x,point.y,point.code,pin.floor+'f']);
    }else if(plan.group==='booths'){
      const [l,t,r,b]=LAYOUTS[key].markers.find(m=>m.label===p.number).bbox;
      assert(l<p.x/plan.width&&p.x/plan.width<r&&t<p.y/plan.height&&p.y/plan.height<b);
    }else assert.match(p.number,/^C[1-5]$/);
  }
  const {accounts,booths,ranked}=xDirectory();
  assert.equal(booths.length,records.filter(r=>xAccounts(r).length).length);
  assert.equal(ranked,distinctFans.size+Object.keys(accountOnly).length);
  assert.equal(distinctFans.size,604+Object.keys(xCounts).length);
  for(const r of records)if(Object.hasOwn(accountOnly,r.handle?.toLowerCase()))assert(!r.standing?.followers);
  assert.equal(xDirectory('circles').accounts.length,7725+Object.keys(authorProfiles).length);
  assert.equal(xDirectory('brands').accounts.length,73);
  assert.deepEqual(new Set(accounts.map(a=>a.key)),new Set(records.flatMap(xAccounts).map(h=>h.toLowerCase())));
  for(const [i,a] of accounts.entries()){
    assert(a.seats.every(r=>xAccounts(r).some(h=>h.toLowerCase()===a.key)));
    if(i>=ranked){assert(!a.rank&&!a.sample);continue}
    assert(i===0||accounts[i-1].sample.followers>=a.sample.followers);
    assert.equal(a.rank,i&&accounts[i-1].sample.followers===a.sample.followers?accounts[i-1].rank:i+1);
  }
  const rows=[],stub=(_,rank,kind,value,handle)=>{rows.push(handle);return ''};
  for(let n=70;n<accounts.length+70;n+=70)renderPlatform({platform:'x'},n,stub);
  assert.deepEqual(rows,accounts.map(a=>'@'+a.handle));
  rows.length=0;
  renderPlatform({platform:'x',xScope:'pending',inside:'@'+accounts.at(-1).handle},70,stub);
  assert.deepEqual(rows,['@'+accounts.at(-1).handle]);
  assert.equal(annual2025.length,50);
  const matched=annual2025.filter(a=>a[3]);
  assert.equal(matched.length,15);
  assert.equal(records.filter(r=>bestPlace(r,'annual','2025')).length,matched.length);
  for(const [author,lo,hi,label,uid] of matched){
    const r=byLabel.get(label),b=bestPlace(r,'annual','2025');
    assert.deepEqual([r.author,String(r.uid),b.low,b.high],[author,uid,lo,hi]);
  }
  const top=['C106','C107'].map(k=>records.filter(r=>bestPlace(r,'event',k)?.low<=100));
  assert.deepEqual([...top.map(t=>t.length),new Set(top.flat()).size],[44,53,74]);
  console.log('Checked 34 dining pins, 50 annual positions and',accounts.length,'X handles including',ranked,'ranked.');
}
