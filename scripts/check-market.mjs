// Check the public announcement trail and a shopping list saved before the
// venue prices were published. Never read a local browser profile.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {records,byLabel,user,budget,loadCatalog,planTrip,selected,withdrawn,plannedItems} from '../site/guide.js';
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
const ramen='C109-D3-S2-c06a';
user.items[ramen]={0:{title:'スパイシービリアビーフ味って何味...？',price:600,qty:3}};
// A retraction must invalidate a stored amount without losing the shopping list.
const colorBoard='C109-D3-E2-ニ41b';
user.saved[colorBoard]=1;
user.items[colorBoard]={0:{title:'鯖の缶詰 イラスト色紙',qty:2,price:1000,estimate:850}};
const read=f=>JSON.parse(readFileSync('site/data/'+f+'.json','utf8'));
await loadCatalog(read);
const boardCircle=byLabel.get('ニ41b');
if(withdrawn(boardCircle)){
  // An absence keeps old selections available for reference without charging for them.
  assert.equal(boardCircle.extra.xNews.url,'https://x.com/sabaaaa1201/status/2137014193899598161');
  assert.equal(user.items[colorBoard][0].qty,2);
  assert.equal(user.items[colorBoard][0].estimate,850);
  assert.deepEqual(plannedItems(boardCircle),[]);
  assert.match(purchases(),/鯖の缶詰 イラスト色紙 × 2<\/b><small>保留记录 · 未计入预算/);
  const before=budget();
  delete user.items[colorBoard];
  assert.deepEqual(budget(),before);
}else{
  const updatedBoard=byLabel.get('ニ41b').products[0];
  assert.equal(updatedBoard.title,user.items[colorBoard][0].title);
  if(updatedBoard.priceWithdrawn){
    assert.deepEqual(user.items[colorBoard][0],{title:updatedBoard.title,qty:2,price:null,estimate:850});
    assert.match(purchases(),/原报价已撤回 · 自估单价 ¥850/);
    const estimated=budget();
    delete user.items[colorBoard][0].estimate;
    assert.equal(estimated.total-budget().total,1700);
    assert.match(purchases(),/原报价已撤回 · 待核价/);
  }else{
    assert(Number.isFinite(updatedBoard.price));
    assert.equal(updatedBoard.price,user.items[colorBoard][0].price);
  }
}
delete user.items[colorBoard];
delete user.saved[colorBoard];
assert.deepEqual(user.items[robot],{1:{title:'BARBARIANS AT THE GATE',price:1000,qty:2}});
delete user.items[robot];
assert.deepEqual(user.items[ramen],{0:{title:'アメリカのカップラーメン本',price:600,qty:3}});
assert.equal(byLabel.get('c06a').products.filter(o=>o.event==='C109'&&o.title==='アメリカのカップラーメン本').length,1);
const oldListTotal=budget().total;
delete user.items[ramen];
assert.equal(oldListTotal-budget().total,1800);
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
// Mixed-day price lists must preserve old choices without charging for the wrong day.
const splitDays=byLabel.get('ひ47a');
const dayOne=splitDays.products.findIndex(o=>o.title.startsWith('346プロ名俳優ランキング'));
const dayThree=splitDays.products.findIndex(o=>o.title==='夜の神社で部活動');
assert(dayOne>=0&&dayThree>=0&&dayOne!==dayThree);
const unchanged=budget();
user.saved[splitDays.key]=1;
const oldSelection={title:splitDays.products[dayOne].title,price:800,qty:3};
user.items[splitDays.key]={[dayOne]:oldSelection};
assert.deepEqual(budget(),unchanged);
assert.equal(plannedItems(splitDays).length,0);
assert.match(purchases(),/第一日西ち09a/);
assert(!fundsView().includes('ひ47a'));
assert.equal(planTrip([splitDays]).length,1);
assert(!listings.get('ひ47a').items.some(o=>o.name.startsWith('346プロ')));
assert(listings.get('ひ47a').web.some(o=>o.name.startsWith('346プロ')&&o.shops.length));
assert.equal(splitDays.products[dayThree].price,500);
user.items[splitDays.key][dayThree]={title:'夜の神社で部活動',price:500,qty:2};
assert.equal(budget().total-unchanged.total,1000);
assert.equal(plannedItems(splitDays).length,1);
assert.match(fundsView(),/ひ47a/);
assert.equal(user.items[splitDays.key][dayOne].price,800);
assert.equal(plannedItems(splitDays,{[dayOne]:{...oldSelection,title:'別の本'}}).length,1);
delete user.saved[splitDays.key];
delete user.items[splitDays.key];
assert.deepEqual(budget(),unchanged);
assert(listings.get('そ19ab').items.some(o=>o.price===1500&&o.source==='https://www.lunaticjoker.net/c109/'));
assert(listings.get('t32a').items.some(o=>o.proposed===500&&o.price===null));
// The new price sheet replaces an earlier tentative price.
assert(listings.get('て14a').items.some(o=>o.name.includes('雨宿りする話')&&o.price===500&&o.proposed==null&&o.source==='https://x.com/fukorasiiyo/status/2137870594825937269'));
assert(listings.get('b29b').items.some(o=>o.name==='どん兵衛味くらべ'&&o.price===400&&o.source==='https://x.com/suouyana/status/2138226614697943154'));
const sweets=listings.get('a14ab').items.find(o=>o.name.includes('Vol.4 関西編'));
assert.equal(sweets.price,500);
assert.notEqual(sweets.pictures[0].id,listings.get('a14ab').items.find(o=>o.name.includes('花海佑芽からの挑戦状')).pictures[0].id);
const xPost=/^https:\/\/x\.com\/(\w{1,15})\/status\/(\d+)$/;
const pixiv=/^https:\/\/www\.pixiv\.net\/(?:artworks\/|novel\/show\.php\?id=)\d+$/;
// The following announcements explicitly name a host booth. Keep the visitor's
// source separate from the host's public profile, followers and ranking.
const guestAnnouncements=new Map([
  ['https://x.com/sabo666/status/2137833232175661196',['C109-D3-E1-サ23a','24001173']],
  ['https://x.com/ppn_2nd/status/2133510515565437207',['C109-D3-E2-ト34b','24006971']],
  ['https://x.com/LockMaho/status/2137533317998362662',['C109-D3-E7-K06b','24031903']],
  ['https://x.com/junorx125732/status/2137747648786366665',['C109-D3-E7-M43ab','24015192']],
  ['https://x.com/tugu_fan/status/2134986572084957213',['C109-D3-E7-V20a','24007384']],
  ['https://x.com/puyotaroh/status/2136634941496811841',['C109-D3-S2-e24b','24024946']],
  ['https://x.com/hortense667/status/2137885375330951474',['C109-D3-S2-j05a','24032496']],
  ['https://x.com/Egg_B_Eiji/status/2137580066578317321',['C109-D3-S2-j05a','24032496']],
  ['https://x.com/Egg_B_Eiji/status/2137577347905929422',['C109-D3-S2-j05a','24032496']],
  ['https://x.com/FRP_info/status/2131735663410364732',['C109-D3-E3-モ30a','24029090']],
  ['https://x.com/NakamuraYa_Y/status/2136792360982110515',['C109-D3-S1-q39b','24032523']],
  ['https://x.com/rin_kotou/status/2137725603155718355',['C109-D3-W1-つ27b','24034751']],
  ['https://x.com/shisho_fox/status/2137545854336860497',['C109-D3-W2-こ34ab','24027678']],
  ['https://x.com/tinamisango/status/2135353296793833759',['C109-D3-W1-に05a','24036453']],
  ['https://x.com/cureall10181/status/2133449697390109128',['C109-D3-W1-ま31ab','24031980']],
  ['https://x.com/tkore61/status/2136385958455202289',['C109-D3-W1-に05a','24036453']],
  ['https://x.com/LinXUAN100m/status/2136294688516952368',['C109-D3-W2-さ33b','24024221']],
  ['https://x.com/gruppeos/status/2135303335620260288',['C109-D3-W1-へ47a','24010429']],
  ['https://x.com/wtb_sun2236000/status/2136416804130169181',['C109-D3-E3-マ30b','24009227']],
  ['https://x.com/Britishrail_K/status/2137197546049355932',['C109-D3-E3-ム35a','24010938']],
  ['https://x.com/MICLO0065947470/status/2132767423451607422',['C109-D3-E3-フ46a','24034773']],
  ['https://x.com/_aoiryuya_/status/2137512133307027480',['C109-D3-E1-シ05b','24014878']],
  ['https://x.com/Nama_Eda_4/status/2135689672286466497',['C109-D3-E7-K12b','24025520']],
  ['https://x.com/yasrinjr/status/2137851751894340089',['C109-D3-E7-D13a','24027124']],
  ['https://x.com/suzu_kiri_nn/status/2134190890596090348',['C109-D3-E2-ト38a','24009264']],
  ['https://x.com/sandosurebaoisi/status/2136105443839934771',['C109-D3-E2-チ04a','24027668']],
  ['https://x.com/yosugacafe_/status/2136106268804948229',['C109-D3-S2-b45b','24019846']],
  ['https://x.com/molamanbow/status/2136698388318167107',['C109-D3-S2-c19a','24006818']],
  ['https://x.com/shimenuno/status/2135833583042678892',['C109-D3-E7-H44b','24028307']],
  ['https://x.com/down_158/status/2137106219634753908',['C109-D3-E1-コ10b','24035348']],
  ['https://x.com/IzumiTsuka_Nora/status/2137789248422232323',['C109-D3-E2-ハ44a','24024907']],
  ['https://x.com/u1_kakuge/status/2137212661536526788',['C109-D3-E7-B15b','24015360']],
  ['https://x.com/Pika385/status/2136405420688482675',['C109-D3-W2-う45a','24001278']],
  ['https://x.com/sentaatoiawase/status/2134606081418731753',['C109-D3-E2-テ20a','24026574']],
  ['https://x.com/yokohama_aobuta/status/2137096663449669961',['C109-D3-W1-め28a','24025026']],
  ['https://x.com/down_158/status/2137367154790105426',['C109-D3-E1-コ10b','24035348']],
  ['https://x.com/down_158/status/2137498022909202665',['C109-D3-E1-コ10b','24035348']],
  ['https://x.com/tajakamitori/status/2137976998710706350',['C109-D3-S2-i36a','24030080']],
  ['https://x.com/akaiyoshiyuki/status/2137558945778806869',['C109-D3-S2-h36a','24015637']],
  ['https://x.com/teacake_es/status/2127385492824154462',['C109-D3-W1-に16ab','24010526']],
  ['https://x.com/kaYu_dokoro/status/2137914688893817191',['C109-D3-W1-へ09a','24024530']],
  ['https://x.com/agehamew/status/2133850002938315098',['C109-D3-W1-み22ab','24002974']],
  ['https://x.com/MFzcHWGhVA7Mp4w/status/2137501863323095359',['C109-D3-E3-ヤ26b','24027391']],
  ['https://x.com/yurusolo/status/2134290102373495233',['C109-D3-E3-メ45ab','24017571']],
  ['https://x.com/yurusolo/status/2136385942177165654',['C109-D3-E3-メ45ab','24017571']],
  ['https://x.com/yurusolo/status/2137866999661535252',['C109-D3-E3-メ45ab','24017571']],
  ['https://x.com/yamatyan911/status/2136081993310019745',['C109-D3-W1-の45a','24011261']],
  ['https://x.com/Resort_MARTIS/status/2137939104176500783',['C109-D3-E2-ネ52ab','24014041']],
  ['https://x.com/maidcameraman/status/2135200235265937627',['C109-D3-E3-ヤ18a','24025472']],
  ['https://x.com/usokumadan/status/2137739350096187550',['C109-D3-E3-ヤ56a','24006476']],
  ['https://x.com/petapopman/status/2137829559051727175',['C109-D3-S1-n05b','24018879']],
  ['https://x.com/tenpen_chii/status/2137780451460956231',['C109-D3-W1-つ26b','24036758']],
]);
const seenGuests=new Set();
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
    const guest=guestAnnouncements.get(p.url);
    if(guest){
      assert.deepEqual([r.key,r.uid],guest,r.label+' guest at wrong booth');
      assert(!r.enterprise&&p.note?.trim()&&!seenGuests.has(p.url),r.label+' invalid guest announcement');
      const author=xPost.exec(p.url)[1].toLowerCase();
      assert(!handles.has(author),r.label+' guest credited as host');
      checkPost(p,r.label,new Set([author]));
      seenGuests.add(p.url);
    }else checkPost(p,r.label,handles);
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
assert.deepEqual(seenGuests,new Set(guestAnnouncements.keys()));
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
