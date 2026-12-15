import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {mergeImages} from '../site/updates.js';
import {dayTwoPhotoIndex} from '../site/atlas.js';
import {dining} from '../site/dining.js';
import {band} from '../site/heat.js';
import {loadCatalog,records} from '../site/guide.js';
import {galleryFor} from '../site/gallery.js';

const read=name=>JSON.parse(readFileSync('site/data/'+name+'.json','utf8'));
const [circles,d2,companies,covers,previews,portfolios,snapshot]=['circles','d2-cos','corp','flagships','previews','portfolios','updates'].map(read);
const counts={'east123-d3':3907,'east7-d3':1777,'west12-d3':2662,'south12-d3':1713,'west12-d2':1279};
for(const [name,count] of Object.entries(counts)){
  const group=snapshot.sources[name];
  assert(group.count===count&&Number.isFinite(Date.parse(group.checked)),name);
  const catalog=name.endsWith('-d2')?d2:circles;
  for(const [label,record] of Object.entries(group.data)){
    assert.equal(record.uid,String(catalog[label]?.uid),name+' '+label);
    if(record.blocked||catalog[label].adult)assert(!record.menus&&!record.pixiv);
    for(const id of record.menus||[])assert.match(id,/^[0-9a-f-]{36}$/i);
    for(const [id,time] of record.pixiv||[])assert(/^\d+$/.test(id)&&Number.isInteger(time));
  }
}
mergeImages(snapshot,circles,companies,covers,previews,portfolios);
mergeImages(snapshot,d2,null,null,null,null,2);
const data={circles,corp:companies,flagships:covers,previews,portfolios};
await loadCatalog(k=>data[k]||read(k));
assert.equal(dayTwoPhotoIndex(d2).seats.size,1279);
assert.equal(records.length,10186);
assert.equal(Object.keys(covers).length,127);
assert.equal(dining.length,20);
assert.deepEqual([null,0,299,300,599,600,799,800,899,900,1000].map(band),['unknown','low','low','aqua','aqua','gold','gold','hot','hot','fire','fire']);
assert.equal(records.filter(r=>r.photoBook?.confirmed&&r.tags.includes('写真集')).length,7);
for(const file of readdirSync('site',{recursive:true})){
 const f='site/'+file;
 if(!statSync(f).isFile()||!/\.(?:html|js|json|csv|svg|css)$/.test(f))continue;
 const text=readFileSync(f,'utf8');
 assert(!/Bearer [\w.-]{18,}|(?:x-amz-(?:signature|credential|security-token)|access_token|api_key)=|github_pat_|ghp_\w{24}/i.test(text),f);
 assert(!/['"]\/(?:api|data|interiors|samples|cos)\/|\.\x2fapi\x2fupdates|\/Users\/|\/home\/[^/]+\/Documents\//.test(text),f);
}
console.log('Public map checks passed. Booths with at least one image:',records.filter(r=>galleryFor(r).length).length);
