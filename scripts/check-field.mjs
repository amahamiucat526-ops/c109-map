import {strict as assert} from 'node:assert';
import {readFileSync,existsSync} from 'node:fs';
import {byLabel,byHall,guide,loadCatalog,records} from '../site/guide.js';
import {galleryFor} from '../site/gallery.js';
import {facetMatch,emptyFacets,countChoices} from '../site/subjects.js';
import {forecast,estimate,slots} from '../site/forecast.js';
const read=k=>JSON.parse(readFileSync('site/data/'+k+'.json'));
await loadCatalog(read);
const queue=read('queue'),subjects=read('subjects'),media=read('portfolios');
for(const key of [...Object.keys(queue),...Object.keys(subjects),...Object.keys(media)])assert(byLabel.has(key),key);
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
  const q=r.queue;
  assert(q.level>=0&&q.level<=3);
  if(q.level===3)assert(q.past.some(f=>f.signal==='long'&&['C107','C108'].includes(f.event)),r.key);
  for(const f of [...q.now,...q.past])assert(f.url.startsWith('https://')&&f.source&&f.text&&f.event);
  assert.equal(forecast(r,[...q.now,...q.past.filter(f=>['C107','C108'].includes(f.event))]).level,q.level);
  if(!r.enterprise&&!q.observed&&q.level>=2)assert(q.signals.length>=2,r.label);
}
for(const k in slots)assert(byLabel.get(k).queue.now.length,k);
const facts={ips:['ブルーアーカイブ','アイドルマスター'],themes:['校园','偶像'],tags:['漫画','画集']};
let result=records.filter(r=>facetMatch(r,facts));
assert.equal(result.length,88);assert.equal(result.filter(r=>r.hall==='e7').length,42);
assert.equal(countChoices(facts),6);assert(facetMatch(facts,facts,'',true));
const subset={ips:['ブルーアーカイブ'],themes:['校园'],tags:['画集']};
assert(facetMatch(subset,facts));assert(!facetMatch(subset,facts,'',true));
for(const k of Object.keys(facts))assert(!facetMatch({...subset,[k]:[]},facts));
assert.equal(records.filter(r=>facetMatch(r,emptyFacets())).length,10186);
assert.equal(estimate('80','8','10'),'按观察速度约 8–10 分钟');
assert.equal(estimate('80','8',''),'按观察速度约 10 分钟');
assert(!estimate('80','0','8').includes('约'));
assert.equal(estimate('','8','9'),'');
assert.equal(byLabel.get('1322').queue.schedule[1][0],'13:15');
assert.equal(byLabel.get('2621').queue.level,0);
assert.equal(byLabel.get('ア05ab').queue.level,3);
assert.equal(byLabel.get('ヌ50b').queue.level,2);
assert.equal(forecast({products:[],score:100},[{type:'soldout',event:'C108'}]).level,1);
assert.equal(forecast({products:[],wall:true,score:100,metrics:{latest:20190301,titles:1}}).level,0);
const count=f=>records.filter(f).length;
console.log({halls:Object.keys(byHall).length,ips:new Set(records.flatMap(r=>r.ips)).size,themes:new Set(records.flatMap(r=>r.themes)).size,tags:guide.tags.length,matched:result.length,lists:count(r=>r.queue.listed),high:count(r=>r.queue.level===3),middle:count(r=>r.queue.level===2),queueSources:Object.keys(queue).length,facts:Object.values(queue).flat().length,now:records.flatMap(r=>r.queue.now).length,images:count(r=>galleryFor(r).length),dlsite:count(r=>r.themeInfo.some(t=>t.url?.includes('dlsite.com')))});

