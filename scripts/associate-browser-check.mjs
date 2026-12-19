import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.VITRINE_PLAYWRIGHT||'playwright');
const sharp=(await import(process.env.VITRINE_SHARP_MODULE||'sharp')).default;
const root=await mkdtemp(resolve(tmpdir(),'vitrine-ui-')),out='evidence/launch-base',base='http://localhost:4174';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['scripts/associate-server.mjs'],{env:{...process.env,VITRINE_DRAFT_ROOT:root,ASSOCIATE_PORT:'4174'},stdio:'pipe'});
let browser;
const report={errors:[],paymentsEnabled:false,checks:[],realBusinessesTested:0};
try{
 for(let i=0;i<50;i++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>report.errors.push(e.message));
 const photo=await sharp({create:{width:1000,height:900,channels:3,background:'#58767b'}}).jpeg().toBuffer();
 const photoPath=resolve(root,'fixture.jpg');await writeFile(photoPath,photo);
 await page.goto(base);
 for(const [name,value] of Object.entries({associate:'Fictional QA associate',name:'Fictional Test Store',category:'Auto',region:'Example',address:'Fictional Road',hours:'Mon–Fri',whatsapp:'5511999999999'}))await page.locator(`[name=${name}]`).fill(value);
 const items=page.locator('#items fieldset');assert.equal(await items.count(),5);
 for(let i=0;i<5;i++){await items.nth(i).locator('[name=title]').fill('Example service '+i);await items.nth(i).locator('[name=description]').fill('Fictional service only');}
 await items.first().locator('[name=photos]').setInputFiles(photoPath);await page.locator('[name=consent]').check();
 await page.screenshot({path:out+'/associate-mobile.png',fullPage:true});
 await page.locator('[type=submit]').click();await page.locator('#result a').waitFor();
 const draft=await page.locator('#result a').getAttribute('href');
 await page.locator('#intervention-note').fill('Fictional QA verification of manual-fix log');await page.locator('#log-intervention').click();await page.getByText('Falha registrada para este rascunho.',{exact:true}).waitFor();
 const events=await (await import('node:fs/promises')).readFile(resolve(root,draft.split('/').pop(),'interventions.jsonl'),'utf8');assert.equal(JSON.parse(events.trim()).kind,'automation_failure');report.checks.push('Associate can record a per-business manual intervention as automation failure');
 const preview=await browser.newPage({viewport:{width:390,height:844}});await preview.goto(base+draft);
 assert.ok(await preview.getByText('Prévia privada').isVisible());assert.equal(await preview.getByText('Negócio parceiro').count(),0);assert.equal(await preview.getByText('A vitrine está ativa.').count(),0);
 assert.equal(await preview.locator('.cards img').count(),1);assert.ok(await preview.locator('.cards img').evaluate(img=>img.complete&&img.naturalWidth===1200));
 await preview.screenshot({path:out+'/locked-preview-mobile.png',fullPage:true});
 await page.locator('[name=hero]').selectOption('strip');await page.locator('input[name=photos]').first().setInputFiles([]);await page.locator('[type=submit]').click();await page.getByText('Atualizações: 1/1.',{exact:false}).waitFor();
 await preview.reload();assert.ok(await preview.locator('body.hero-strip').count());assert.equal(await preview.locator('.cards img').count(),1);
 await preview.screenshot({path:out+'/same-category-strip-mobile.png',fullPage:true});
 report.checks.push('Actual mobile form → automatic private preview with real JPEG normalization','Text-only update retains normalized photo and changes bounded hero','Draft does not claim public partner or active status');
 for(const skin of ['auto','barber','restaurant','clothing','clinic'])for(const hero of ['split','photo','overlay','strip']){
  // Exercise the real HTTP processing path, with fictional data and no AI.
  const data={associate:'QA',name:'Fictional '+skin,category:skin,region:'Example',address:'Fictional',hours:'9–18',whatsapp:'5511999999999',skin,hero,cardType:{auto:'service',barber:'portfolio',restaurant:'menu',clothing:'product',clinic:'service'}[skin],consent:true,items:Array.from({length:5},(_,i)=>({title:'Item '+i,description:'Fictional fixture'}))};
  const res=await fetch(base+'/api/drafts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});assert.equal(res.status,200);const r=await res.json();await preview.goto(base+r.preview);assert.equal(await preview.locator('.cards article').count(),5);assert.ok(await preview.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 report.checks.push('All 20 zero-AI skin/hero combinations render five cards without mobile overflow');
 for(const endpoint of ['checkout','activate'])assert.equal((await fetch(base+'/api/'+endpoint,{method:'POST'})).status,503);
 assert.equal((await fetch(base+'/api/drafts',{method:'POST',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:'{}'})).status,403);
 assert.equal((await fetch(base+'/assets/favicon.svg')).status,200);
 report.checks.push('Checkout and activation disabled; cross-origin write rejected; local favicon loads');assert.deepEqual(report.errors,[]);report.result='PASS';
}finally{await browser?.close();server.kill();await writeFile(out+'/associate-browser-report.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report,null,2));
