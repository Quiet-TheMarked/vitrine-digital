import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(import.meta.dirname,'../dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.xml':'application/xml','.txt':'text/plain'};
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{try{
 const raw=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+raw);
 if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
 try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');}catch{}
 let data;try{data=await readFile(file);}catch{res.statusCode=404;file=resolve(root,'404.html');data=await readFile(file);}
 res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-cache');res.end(data);
}catch{res.writeHead(400);res.end('Bad request');}}).listen(port,'0.0.0.0',()=>console.log(`Local: http://localhost:${port}`));
