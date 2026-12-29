// Build the public projection without user data or network access.
// An optional path also writes a self-contained album for offline use.
import {readFileSync,writeFileSync,renameSync,openSync,closeSync,writeSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {loadCatalog,records} from '../site/guide.js';
import {mergeImages} from '../site/updates.js';
import {makeAlbum} from '../site/sale-album-data.js';
import {saleFiles} from '../site/sale-files.js';
import {withContacts} from './catalog-contacts.mjs';

const site=fileURLToPath(new URL('../site/',import.meta.url));
const read=file=>readFileSync(join(site,file),'utf8');
const source=name=>JSON.parse(read('data/'+name+'.json'));
export async function projectAlbum(){
  const parts=Object.fromEntries(['circles','corp','flagships','previews','portfolios'].map(k=>[k,source(k)]));
  mergeImages(source('updates'),parts.circles,parts.corp,parts.flagships,parts.previews,parts.portfolios);
  await loadCatalog(k=>parts[k]||source(k));
  const cart=Object.create(null);
  const entries=makeAlbum(records,cart);
  const thumbs=[...new Set([...saleFiles.values()].filter(x=>x.endsWith('+')).map(x=>x.slice(0,18)))];
  return {entries,thumbs,cart};
}
function offline(entries,path,pictures){
  const html=read('sales.html').replace('./icon.svg',()=> 'data:image/svg+xml;base64,'+Buffer.from(read('icon.svg')).toString('base64'))
    .replace(/<link rel="stylesheet" href="\.\/sales\.css[^"]*">/,()=>'<style>'+read('sales.css')+'</style>')
    .replace(/<script type="module" src="\.\/sales\.js[^"]*"><\/script>/,()=>'<script type="module">'+read('sales.js')+'</script>');
  const [header,footer]=html.split('<!--offline-->');
  assert.ok(header.includes('<style>')&&footer.includes('<script type="module">'));
  const ids=new Set(entries.flatMap(r=>r.images.map(i=>i.id)));
  const portraits=new Set(entries.flatMap(r=>r.accounts.map(a=>a.portrait).filter(Boolean)));
  const file=openSync(path+'.tmp','w');
  try{
    const safe=JSON.stringify(entries).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
    writeSync(file,header+'<script id="packed" type="application/json">'+safe+'</script>\n');
    for(const id of ids){
      assert.match(id,/^[\da-f]{18}$/);
      const buf=readFileSync(join(pictures,id+'.webp'));
      assert.equal(buf.toString('ascii',8,12),'WEBP');
      writeSync(file,'<script type="application/octet-stream" id="pic-'+id+'">'+buf.toString('base64')+'</script>\n');
    }
    for(const src of portraits){
      const id=/^\.\/x-faces\/\d{2}\/(s?\d{2,22})\.webp$/.exec(src)?.[1];
      assert.ok(id,'Invalid portrait URL');
      const image=readFileSync(join(site,src));
      assert.equal(image.toString('ascii',8,12),'WEBP');
      writeSync(file,'<script type="application/octet-stream" id="pic-x-'+id+'">'+image.toString('base64')+'</script>\n');
    }
    writeSync(file,footer);
  }finally{closeSync(file)}
  renameSync(path+'.tmp',path);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=process.argv[2];
  const album=await projectAlbum(),list=album.entries;
  const contacts='data/C109-D3-catalog.csv';
  const csv=read(contacts),updated=withContacts(csv,records);
  if(updated!==csv)writeFileSync(join(site,contacts),updated);
  writeFileSync(join(site,'data/sale-index.json'),JSON.stringify(album)+'\n');
  if(out){
    assert.ok(out.endsWith('.html')&&!resolve(out).startsWith(site),'Choose an .html file outside site/');
    offline(list,resolve(out),process.argv[3]||join(site,'sale-photos'));
  }
  console.log(list.length+' booths, '+list.filter(r=>r.images.length).length+' illustrated, '+new Set(list.flatMap(r=>r.images.map(i=>i.id))).size+' distinct images.');
}
