import {strict as assert} from 'node:assert';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {byLabel,byHall,guide,loadCatalog,records,rankOrder} from '../site/guide.js';
import {drawPicks,pickModes,pickCandidates} from '../site/picks.js';
import {bestPlace,config,defaults,measure,presets,rangeText,recalculate,validConfig} from '../site/scoring.js';
import {xAccounts,xHandle,profilePath,identity,brandAccounts,localPortrait,portraitThumb} from '../site/x-avatars.js';
import {portraits,portraitDate} from '../site/x-portraits.js';
import {galleryFor} from '../site/gallery.js';
import {searchBooths} from '../site/search.js';
import {profileCandidates} from './review-profiles.mjs';
import {facetMatch,emptyFacets,countChoices} from '../site/subjects.js';
const read=k=>JSON.parse(readFileSync('site/data/'+k+'.json'));
await loadCatalog(read);
// Public X profiles are matched by account. Booth numbers repeat across days.
const day2=Object.entries(read('d2-cos')).map(([label,r])=>({...r,label,handle:r.x}));
const registered=new Set(),profileFiles=new Set();
assert.match(portraitDate,/^\d{4}-\d{2}-\d{2}$/);
for(const r of [...records,...day2]){
  const handles=xAccounts(r);
  const card=r.enterprise?brandAccounts(r):identity(r);
  assert.equal((card.match(/data-x-face=/g)||[]).length,handles.length,r.label);
  for(const h of handles){
    assert.match(h,/^\w{1,15}$/);
    assert(card.includes('href="https://x.com/'+h+'"'));
    registered.add(h.toLowerCase());
    const path=localPortrait(h);
    assert.equal(localPortrait(h.toUpperCase()),path);
    if(!path){assert.equal(portraitThumb(h),'');continue}
    assert.match(path,/^\.\/x-faces\/\d{2}\/\d{2,22}\.webp$/);
    assert(card.includes('data-picture="'+path+'"'),h);
    assert(portraitThumb(h).includes('src="'+path+'"'),h);
    profileFiles.add(path.slice('./x-faces/'.length));
  }
}
for(const [h,path] of Object.entries(portraits)){
  assert(registered.has(h),h);
  const user={screen_name:h,protected:false,avatar_url:'https://pbs.twimg.com/profile_images/'+path};
  assert.equal(profilePath({code:200,user},h.toUpperCase()),path);
  const id=path.split('/')[0];
  assert.equal(localPortrait(h),'./x-faces/'+id.slice(-2)+'/'+id+'.webp');
  assert(!profilePath({code:200,user},h+'x'));
  assert(!profilePath({code:200,user:{...user,protected:true}},h));
}
const installed=readdirSync('site/x-faces',{recursive:true}).filter(f=>f.endsWith('.webp'));
assert.deepEqual(new Set(installed),profileFiles,'Missing or unreferenced account portrait');
for(const f of installed){
  const data=readFileSync('site/x-faces/'+f);
  assert.equal(data.toString('ascii',0,4),'RIFF',f);
  assert.equal(data.toString('ascii',8,12),'WEBP',f);
  assert.equal(data.readUInt32LE(4)+8,data.length,f);
}
assert(!localPortrait('../pedori3'));
assert(!localPortrait('__proto__'));
assert(!profilePath({code:200,user:{screen_name:'x',protected:false,avatar_url:'https://pbs.twimg.com/media/file.jpg'}},'x'));
assert(!profilePath({code:200,user:{screen_name:'x',protected:false,avatar_url:'https://pbs.twimg.com/profile_images/42/../other.jpg'}},'x'));
assert(!xHandle('https://x.com/guest/status/123'));
assert(!xHandle('https://example.org/x.com/guest'));
assert.deepEqual(xAccounts(byLabel.get('112')),['trompe_official','FerenneOfficial']);
assert.deepEqual(xAccounts(byLabel.get('2333')),['cotton_kodame','cotton_osaka2']);
assert.deepEqual(xAccounts(byLabel.get('2641')),['NIKKE_japan']);
assert.deepEqual(xAccounts(byLabel.get('A21ab')),['pedori3']);
assert.deepEqual(xAccounts(byLabel.get('ウ16ab')),['curl_Q_','curl_sub']);
assert.deepEqual(byLabel.get('ウ16ab').extra.saleAccounts,[
  {handle:'curl_sub',evidence:'https://x.com/curl_sub/status/2136386911673667722'}
]);
assert.equal(byLabel.get('ウ16ab').pixiv,'14970603');
const post={url:'https://x.com/curl_Q_/status/2133849778387644530',displayName:'最中かーる@3日目(木)東ウ16ab',text:'C109 新刊'};
assert.deepEqual(profileCandidates(post),[{label:'ウ16ab',handle:'curl_Q_',url:post.url,source:'displayName'}]);
assert.equal(profileCandidates({...post,displayName:'最中かーる',text:'Ｃ１０９ 木曜日 東１ホール「ウ－１６ａｂ」'})[0].source,'text');
for(const displayName of ['最中かーる@2日目 東ウ16ab','最中かーる@3日目 西ウ16ab','別の人@3日目 東ウ16ab']){
  assert.deepEqual(profileCandidates({...post,displayName}),[]);
}
for(const text of ['RT @example C109','C109 代理で告知します','C109 友人サークルに委託します']){
  assert.deepEqual(profileCandidates({...post,text}),[]);
}
assert.equal(byLabel.get('ウ16ab').name,'Chocomonaka');
assert.equal(byLabel.get('ウ16ab').author,'最中かーる');
assert.equal(xHandle('https://x.com/curl_Q_'),'curl_Q_');
assert(localPortrait('curl_Q_'));
assert.deepEqual(xAccounts(byLabel.get('あ15ab')),['uoouchan','FuwaMochiri']);
assert.deepEqual(xAccounts(byLabel.get('ノ39b')),['furidsode_ltdex','toeisubway']);
assert.deepEqual(xAccounts(byLabel.get('ユ16a')),['kureinkenkyujo','IZBUCHITASUKU']);
assert.deepEqual(xAccounts(byLabel.get('ヌ35b')),['Myo58f','Mamouna_inori']);
assert.deepEqual(xAccounts(byLabel.get('S04b')),['pquppqupchan','chayatei_']);
assert.deepEqual(xAccounts(byLabel.get('め28a')),['girlsvampi20727','minori_chigusa','teren_mikami']);
assert.deepEqual(new Set(searchBooths('@minori_chigusa').map(r=>r.label)),new Set(['め28a','め28b']));
assert.deepEqual(new Set(searchBooths('@ice_to_choco').map(r=>r.label)),new Set(['め39a','め39b']));
assert.equal(byLabel.get('め28a').audience,undefined);
for(const query of ['@curl_Q_','https://x.com/curl_Q_','https://x.com/curl_q_?s=21','@curl_sub','https://x.com/curl_sub']){
  assert.deepEqual(searchBooths(query).map(r=>r.label),['ウ16ab'],query);
}
assert.deepEqual(searchBooths('@FuwaMochiri').map(r=>r.label),['あ15ab']);
const authorQuery={};
assert.equal(searchBooths('FuwaMochiri',records,authorQuery)[0].label,'あ15ab');
assert.equal(authorQuery.account,'fuwamochiri');
searchBooths('あ15ab',records,authorQuery);
assert.equal(authorQuery.account,undefined);
const sharedSeats=searchBooths('@suimya').map(r=>r.label);
assert(sharedSeats.includes('ア11a')&&sharedSeats.includes('ア11b'));
assert.deepEqual(xAccounts(byLabel.get('A16ab')),['YuFu_toyomimasu']);
assert.deepEqual(xAccounts(byLabel.get('ね19b')),['yoshiku449']);
assert.deepEqual(xAccounts(day2.find(r=>r.label==='ね19b')),['sinano_T']);
assert(localPortrait('pedori3'));
assert(localPortrait('sinano_T')&&localPortrait('yoshiku449'));
assert.notEqual(localPortrait('sinano_T'),localPortrait('yoshiku449'));
console.log('Checked X account mapping for',registered.size,'handles and',profileFiles.size,'profile images.');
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
  const {xCounts,authorProfiles,accountOnly,profileCounts}=await import('../site/x-counts.js');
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
  const projects=Object.values(profileCounts).filter(s=>s.project).length;
  assert.equal(ranked,distinctFans.size+Object.keys(accountOnly).length+projects);
  assert.equal(distinctFans.size,604+Object.keys(xCounts).length+Object.keys(profileCounts).length-projects);
  assert.equal(accounts.find(a=>a.key==='girlsvampi20727').sample.followers,25523);
  assert.equal(profileCounts.piyopoyo8.followers,242282);
  assert.equal(profileCounts.dowmansayman.followers,79760);
  const choco=byLabel.get('ウ16ab');
  assert.equal(choco.audience.followers,617860);
  assert(choco.standing.followers);
  assert(accounts.find(a=>a.key==='curl_q_').rank>0);
  for(const r of records)if(Object.hasOwn(accountOnly,r.handle?.toLowerCase()))assert(!r.standing?.followers);
  const newCircles=records.filter(r=>!r.enterprise&&r.extra.handleEvidence);
  for(const r of newCircles){
    const profile='https://x.com/'+r.handle;
    if(r.extra.handleDisplay){
      assert.equal(r.profileProof,profile);
      assert(r.extra.handleDisplay.includes(r.author));
      assert(r.extra.handleDisplay.normalize('NFKC').includes(r.label));
    }else{
      assert((r.pixiv&&r.profileProof==='https://www.pixiv.net/users/'+r.pixiv)||
        /^https:\/\/www\.comic1\.jp\/CM\d+_circle_list\.htm$/.test(r.profileProof)||
        /^https:\/\/oshinagaki\.bmth\.dev\/event\/(?:C108\/day\/[12]|C102\/day\/2)\/block\/[a-zA-Zぁ-ヺ](?:\?page=\d+)?#\d+(?:ab|[ab])?$/.test(r.profileProof)||
        (r.label==='R01ab'&&r.handle==='minashika_t'&&r.profileProof==='https://twiman.net/user/375341113')||
        (r.label==='め28a'&&r.profileProof==='https://twiman.net/user/1877268816067203072')||
        (r.profileProof.startsWith(profile+'/status/')&&/\/status\/\d{16,20}$/.test(r.profileProof)),r.label);
    }
    if(r.extra.sharedXWith){
      const other=byLabel.get(r.extra.sharedXWith);
      if(r.author!==other.author)assert(['め39a','g33a'].includes(r.label));
      assert.equal(other.handle,r.handle);
    }
  }
  for(const r of records.filter(r=>r.extra.xMembers)){
    assert.equal(r.handle,r.extra.xMembers[0].handle);
    for(const m of r.extra.xMembers){
      if(m.role==='project')assert.equal(m.handle,r.handle);
      else if(m.role==='circle')assert.equal(m.author,r.name);
      else assert(r.author.includes(m.author));
      if(m.alsoAt)assert.equal(byLabel.get(m.alsoAt).handle,m.handle);
      assert(m.evidence.startsWith('https://x.com/'+m.handle+'/status/')||
        (r.label==='め28a'&&m.evidence===r.profileProof));
    }
  }
  const newBrands=records.flatMap(r=>Object.keys(r.accountEvidence||{}));
  const previousHandles=new Set(records.filter(r=>!r.enterprise&&r.handle&&!r.extra.handleEvidence).map(r=>r.handle.toLowerCase()));
  for(const r of [...records,...day2].filter(r=>r.extra?.saleAccounts)){
    assert(!r.enterprise&&r.handle&&r.extra.saleAccounts.length);
    const known=new Set([r.handle,...(r.extra.xMembers||[]).map(m=>m.handle)].map(h=>h.toLowerCase()));
    for(const {handle,evidence} of r.extra.saleAccounts){
      assert(!known.has(handle.toLowerCase()),r.label+' repeated X account');
      assert(evidence.startsWith('https://x.com/'+handle+'/status/')&&/\/status\/\d{19}$/.test(evidence),r.label+' missing X announcement');
      assert(xAccounts(r).includes(handle));
      known.add(handle.toLowerCase());
    }
    assert.equal(xAccounts(r).length,known.size);
  }
  const additions=records.filter(r=>!r.enterprise&&(r.extra.handleEvidence||r.extra.xMembers||r.extra.saleAccounts));
  const newHandles=new Set(additions.flatMap(xAccounts).map(h=>h.toLowerCase()).filter(h=>!previousHandles.has(h)));
  assert.equal(xDirectory('circles').accounts.length,7725+Object.keys(authorProfiles).length+newHandles.size);
  assert(accounts.find(a=>a.key==='suimya').seats.length>=2);
  assert.equal(xDirectory('brands').accounts.length,73+new Set(newBrands).size);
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
