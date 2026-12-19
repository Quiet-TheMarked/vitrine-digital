import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {copy,services,businesses} from '../src/content.mjs';
const root=resolve(import.meta.dirname,'../dist');
const manifest=JSON.parse(await readFile(resolve(root,'route-manifest.json'),'utf8'));
assert.equal(manifest.length,28,'All 14 experiences must exist in both languages');
assert.deepEqual(Object.keys(copy['pt-BR']).sort(),Object.keys(copy['en-US']).sort(),'Locale dictionaries must expose the same keys');
assert.equal(services.length,8);assert.equal(businesses.length,3);
let links=0,assets=0;
for(const route of manifest){
 const html=await readFile(resolve(root,route.file),'utf8');
 assert.ok(html.includes(`<html lang="${route.locale}">`),route.path+' language metadata');
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1,route.path+' must have a single H1');
 assert.ok(html.includes('Vitrine Digital'),route.path+' brand');
 assert.ok(!html.includes('Presença Local'),route.path+' provisional brand removed');
 for(const match of html.matchAll(/(?:href|src)="([^"?#]*)(?:\?[^"#]*)?(?:#([^"]*))?"/g)){
  const [,path,hash]=match;
  if(/^https?:|^data:|^mailto:/.test(path))continue;
  if(!path){if(hash)assert.ok(html.includes(`id="${hash}"`),route.path+' missing anchor '+hash);continue;}
  const dest=resolve(root,path.replace(/^\//,''));
  if(/\.[a-z0-9]+$/i.test(path)){await access(dest);assets++;}
  else{const page=manifest.find(r=>r.path===path);assert.ok(page,route.path+' broken link '+path);if(hash){const target=await readFile(resolve(root,page.file),'utf8');assert.ok(target.includes(`id="${hash}"`));}links++;}
 }
 const payload=JSON.parse(html.match(/<script type="application\/json" id="page-data">([\s\S]*?)<\/script>/)[1]);
 assert.equal(payload.locale,route.locale);
}
console.log(JSON.stringify({pages:manifest.length,internalLinks:links,assetReferences:assets,localizationKeys:Object.keys(copy['pt-BR']).length,result:'PASS'},null,2));
