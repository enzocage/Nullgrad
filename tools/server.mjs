import http from 'node:http';
import fs from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../web/',import.meta.url));
const port=Number(process.env.PORT??3000);
const mime={
  '.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8','.wasm':'application/wasm','.woff2':'font/woff2',
  '.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json',
  '.mp3':'audio/mpeg','.gz':'application/octet-stream','.webp':'image/webp','.png':'image/png',
  '.vert':'text/plain','.frag':'text/plain','.glsl':'text/plain','.LICENSE':'text/plain',
};
http.createServer(async(req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)) {res.writeHead(405);res.end();return;}
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
    if(!file.startsWith(root)||!(await stat(file)).isFile())throw Error('Missing');
    const info=await stat(file);
    const headers={'Content-Type':mime[path.extname(file)]??'application/octet-stream',
      'X-Content-Type-Options':'nosniff','Content-Length':info.size,'Cache-Control':'no-cache',
      'Referrer-Policy':'no-referrer'};
    res.writeHead(200,headers);
    if(req.method==='HEAD') res.end();
    else fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
}).listen(port,'0.0.0.0',()=>console.log('NULLGRAD · http://0.0.0.0:'+port));
