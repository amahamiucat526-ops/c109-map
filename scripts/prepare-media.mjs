// Expand only packaged public WebP files. No downloads or external dependencies.
// Bundles use standard ZIP STORE with fixed headers, no data descriptors or ZIP64.
// Validate every destination, including links, before touching an existing file.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here);
const bundles=JSON.parse(readFileSync(join(here,'image-bundles.json'),'utf8'));
const allowed=/^site\/(?:x-faces\/\d{2}\/s?\d{1,22}|sale-photos\/(?:thumb\/)?[0-9a-f]{18})\.webp$/;
// Older local checkouts can contain the full-resolution source for a
// day-three web rendition. Accept only an exact, verified source/variant
// pair. A clean checkout unpacks the smaller file at the same URL.
const originals=JSON.parse(readFileSync(join(here,'d3-originals.json'),'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function matchesMedia(name,existing,bytes){
  if(existing.equals(bytes))return true;
  const id=/^site\/sale-photos\/([0-9a-f]{18})\.webp$/.exec(name)?.[1];
  const pair=id&&originals[id];
  return !!pair&&pair[0].startsWith(id)&&digest(existing)===pair[0]&&digest(bytes)===pair[1];
}
const seen=new Set(),dirs=new Set([root]);
let restored=0;
function directory(path){
  if(dirs.has(path))return;
  directory(dirname(path));
  if(!existsSync(path))mkdirSync(path);
  assert(lstatSync(path).isDirectory(),'Unexpected directory or symlink '+path);
  dirs.add(path);
}
for(const {file,sha256,count} of bundles){
  assert.match(file,/^images-\d{2,3}-[a-z]+\.zip$/);
  const data=readFileSync(join(here,file));
  assert.equal(createHash('sha256').update(data).digest('hex'),sha256,'Invalid bundle '+file);
  let off=0,files=0;
  while(data.readUInt32LE(off)===0x04034b50){
    assert.equal(data.readUInt32LE(off+6),0,'Only uncompressed STORE entries are supported');
    const size=data.readUInt32LE(off+18),length=data.readUInt16LE(off+26);
    assert.equal(size,data.readUInt32LE(off+22));
    assert.equal(data.readUInt16LE(off+28),0);
    const start=off+30+length;
    const name=data.toString('utf8',off+30,start);
    assert.match(name,allowed);
    assert(!seen.has(name),'Duplicate media '+name);
    seen.add(name);
    const bytes=data.subarray(start,start+size);
    assert.equal(bytes.length,size);
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUInt32LE(4)+8,size);
    const path=join(root,name);
    directory(dirname(path));
    if(existsSync(path)){
      assert(lstatSync(path).isFile()&&matchesMedia(name,readFileSync(path),bytes),'Preserving changed file, inspect '+name);
    }else{
      writeFileSync(path,bytes,{flag:'wx'});restored++;
    }
    files++;
    off=start+size;
  }
  assert.equal(data.readUInt32LE(off),0x02014b50,'Missing ZIP directory');
  assert.equal(files,count,file+' count');
}
console.log('Verified '+seen.size+' WebP files in '+bundles.length+' archives. Restored '+restored+'.');
