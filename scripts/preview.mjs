import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve('site'), prefix='/c109-map/';
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png',webp:'image/webp',jpg:'image/jpeg',svg:'image/svg+xml',json:'application/json',zip:'application/zip',csv:'text/csv'};
createServer(async(req,res)=>{
  const send=(status,body='',type='text/plain')=>{
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});
    res.end(body);
  };
  try{
    const {pathname}=new URL(req.url,'http://localhost');
    if(pathname==='/'||pathname===prefix.slice(0,-1)){
      res.writeHead(302,{Location:prefix});res.end();return;
    }
    if(!pathname.startsWith(prefix))return send(404);
    const file=path.resolve(root,decodeURIComponent(pathname.slice(prefix.length))||'index.html');
    if(!file.startsWith(root+path.sep))return send(404);
    send(200,await readFile(file),mime[path.extname(file).slice(1)]||'application/octet-stream');
  }catch{return send(404,'Missing file')}
}).listen(4194,'127.0.0.1',()=>console.log('http://127.0.0.1:4194'+prefix));
