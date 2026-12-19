import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const base=process.env.VITRINE_BASE_URL;
const routes=JSON.parse(await readFile(resolve(root,'dist/route-manifest.json'),'utf8'));
const paths=['/assets/favicon.svg','/assets/favicon-16.png','/assets/favicon-32.png','/assets/favicon-48.png','/assets/apple-touch-icon.png','/favicon.ico'];
const result={base:base||'local build',routes:[],assets:[],result:'PASS'};
for(const route of routes){const html=base?await (await fetch(base+route.path)).text():await readFile(resolve(root,'dist',route.file),'utf8');for(const path of paths)assert.ok(html.includes(path+'?v=3'),route.path+' icon metadata');result.routes.push(route.path);}
for(const path of paths){const local=await readFile(resolve(root,'public',path.slice(1)));let bytes=local;if(base){const response=await fetch(base+path+'?v=3');assert.equal(response.status,200);bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),createHash('sha256').update(local).digest('hex'));}const entry={path,bytes:bytes.length};if(path.endsWith('.png')){entry.width=bytes.readUInt32BE(16);entry.height=bytes.readUInt32BE(20);assert.equal(entry.width,path.includes('apple')?180:Number(path.match(/-(\d+)\.png/)[1]));assert.equal(entry.width,entry.height);}if(path.endsWith('.ico')){entry.sizes=[];for(let i=0;i<bytes.readUInt16LE(4);i++)entry.sizes.push(bytes[6+i*16]);assert.deepEqual(entry.sizes.sort((a,b)=>a-b),[16,32,48]);}result.assets.push(entry);}
const dir=resolve(root,process.env.VITRINE_EVIDENCE_DIR||'evidence/vitrine-003/after');await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'favicon-report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
