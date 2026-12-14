import {html} from './ui.js';

// Files selected here remain in this browser, outside exported lists and the public catalogue.
let database;
function open(){
  return database??=new Promise((resolve,reject)=>{
    const db=indexedDB.open('C109.local.pictures',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('art');
    db.onsuccess=()=>resolve(db.result);
    db.onerror=db.onblocked=()=>reject(db.error);
  });
}
function setPicture(r,file){
  if(r.myPicture)URL.revokeObjectURL(r.myPicture);
  r.myPicture=file?URL.createObjectURL(file):null;
}
export async function loadPersonal(byKey){
  if(typeof indexedDB==='undefined')return;
  try{
    const db=await open();
    const cursor=db.transaction('art').objectStore('art').openCursor();
    cursor.onsuccess=()=>{
      const item=cursor.result;
      if(!item){window.dispatchEvent(new CustomEvent('local-pictures-ready'));return}
      const r=byKey.get(item.key);
      if(r&&item.value instanceof Blob)setPicture(r,item.value);
      item.continue();
    };
  }catch{}
}
async function save(r,file){
  if(file){
    if(!/^image\/(jpeg|png|webp|avif)$/i.test(file.type))throw Error('请选择 JPG、PNG、WebP 或 AVIF 图片。');
    const tmp=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=tmp;await img.decode();
    }catch{throw Error('图片无法打开，请换一张。')}
    finally{URL.revokeObjectURL(tmp)}
  }
  try{
    const db=await open();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('art','readwrite');
      const store=tx.objectStore('art');
      if(file)store.put(file,r.key);else store.delete(r.key);
      tx.oncomplete=resolve;tx.onabort=tx.onerror=reject;
    });
    setPicture(r,file);
  }catch{throw Error('本机存储不可用或空间不足。')}
}
export function bindPicture(host,r,refresh){
  host.innerHTML='<label>'+(r.myPicture?'更换':'＋ 添加')+'我的摊图<input hidden type="file" accept="image/png,image/jpeg,image/webp,image/avif" aria-label="给 '+html(r.label)+' 添加本机图片"></label>'+
    (r.myPicture?'<button type="button">移除本机图</button>':'')+'<small>仅保存在此浏览器</small><output></output>';
  const change=async(file)=>{
    try{
      await save(r,file);
      window.dispatchEvent(new CustomEvent('atlas-change'));
      if(host.isConnected)refresh();
    }catch(error){host.querySelector('output').textContent=error.message}
  };
  if(r.myPicture)host.querySelector('button').onclick=()=>change(null);
  const input=host.querySelector('input');
  input.onchange=()=>{if(input.files[0])change(input.files[0])};
}
