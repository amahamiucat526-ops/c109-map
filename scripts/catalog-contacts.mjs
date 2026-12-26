import {strict as assert} from 'node:assert';
import {xAccounts,xHandle} from '../site/x-avatars.js';

// This export has one physical line per booth, including a free-form notes column.
// Keep all other columns byte-for-byte intact, including quoting and commas.
export function withContacts(csv,records){
  const lines=csv.split('\n'),byId=new Map(records.map(r=>[r.key,r]));
  assert(lines[0].endsWith('"X","Pixiv","来源","场刊核对笔记"'));
  for(let i=1;i<lines.length;i++){
    if(!lines[i])continue;
    const fields=Array.from(lines[i].matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,"]*)/g),m=>m[1]);
    assert(fields.length===22&&fields.join(',')===lines[i],'Invalid catalogue row '+(i+1));
    const id=JSON.parse(fields[0]),r=byId.get(id);
    assert(r&&r.label===JSON.parse(fields[2]),'Unknown or duplicated booth '+id);
    byId.delete(id);
    const accounts=xAccounts(r),urls=fields[18]?JSON.parse(fields[18]).split(' ').filter(Boolean):[];
    if(accounts.length!==urls.length||accounts.some((h,j)=>h.toLowerCase()!==xHandle(urls[j]).toLowerCase())){
      fields[18]=JSON.stringify(accounts.map(h=>'https://x.com/'+h).join(' '));
    }
    if(r.pixiv){
      assert(/^\d+$/.test(r.pixiv));
      fields[19]=JSON.stringify('https://www.pixiv.net/users/'+r.pixiv);
    }
    lines[i]=fields.join(',');
  }
  assert.equal(byId.size,0,'Catalogue is missing booths');
  return lines.join('\n');
}
