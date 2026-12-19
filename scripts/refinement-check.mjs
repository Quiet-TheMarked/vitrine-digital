import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {copy} from '../src/content.mjs';
const engines=await import(process.env.VITRINE_PLAYWRIGHT||'playwright');
const root=resolve(import.meta.dirname,'..');
const base=process.env.VITRINE_BASE_URL||'http://localhost:4173';
const evidence=resolve(root,process.env.VITRINE_EVIDENCE_DIR||'evidence/vitrine-002/after');
await mkdir(evidence,{recursive:true});
let server;
try{await fetch(base);}catch{server=spawn(process.execPath,[resolve(root,'scripts/serve.mjs')],{stdio:'ignore'});for(let i=0;i<60;i++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}}
const routes=JSON.parse(await readFile(resolve(root,'dist/route-manifest.json'),'utf8'));
const report={base,started:new Date().toISOString(),buttons:[],frames:[],checks:[],headerControls:[],errors:[],engines:[]};
const browser=await engines.chromium.launch();
const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});
const page=await context.newPage();page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(30000);
page.on('pageerror',e=>report.errors.push(e.message));
const alpha=bg=>bg.startsWith('rgba')?Number(bg.match(/[\d.]+/g).at(-1)):1;
const waitFrames=(p,count=14)=>p.evaluate(n=>new Promise(resolve=>{function step(){if(--n===0)resolve();else requestAnimationFrame(step);}requestAnimationFrame(step);}),count);
try{
 for(const route of routes){
  if(page.url().startsWith(base))await page.evaluate(locale=>localStorage.setItem('vitrine.language',locale),route.locale);
  await page.goto(base+route.path,{waitUntil:'networkidle'});
  await page.locator('#page-data').waitFor({state:'attached'});
  // Each direct locale URL is tested independently of remembered preferences.
  if(await page.locator('html').getAttribute('lang')!==route.locale){await page.locator(`[data-language="${route.locale}"]`).click();await page.waitForFunction(expected=>document.documentElement.lang===expected,route.locale);}
  for(const locator of await page.locator('.primary,.mini-button').all()){
   if(await locator.isDisabled())continue;
   await locator.scrollIntoViewIfNeeded();await page.mouse.move(1,1);
   const initial=await locator.boundingBox();
   for(let pass=0;pass<2;pass++){
    await locator.hover();await waitFrames(page,2);
    const state=await locator.evaluate(el=>{const s=getComputedStyle(el);return {background:s.backgroundColor,image:s.backgroundImage,color:s.color};});
    assert.equal(alpha(state.background),1,route.path+' primary stays opaque');
    await page.mouse.move(1,1);await waitFrames(page,2);
    const out=await locator.evaluate(el=>getComputedStyle(el).backgroundColor);assert.equal(alpha(out),1);
   }
   await locator.focus();await waitFrames(page,14);const focused=await locator.boundingBox();
   assert.ok(Math.abs(initial.width-focused.width)<.5&&Math.abs(initial.height-focused.height)<.5,'Stable button dimensions');
   report.buttons.push({path:route.path,label:await locator.innerText(),opaque:true});
  }
  for(const locator of await page.locator('.secondary:visible').all()){
   await locator.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');await waitFrames(page,14);
   const colors=await locator.evaluate(el=>({text:getComputedStyle(el).color,icon:el.querySelector('svg')?getComputedStyle(el.querySelector('svg')).color:null,border:getComputedStyle(el).borderTopColor}));
   assert.equal(colors.text,'rgb(243, 204, 148)',route.path+' coordinated outline focus');
   if(colors.icon)assert.equal(colors.icon,colors.text);
   assert.equal(colors.border,colors.text);
  }
  if(route.kind==='services'){
   const hrefs=await page.locator('.service-heading .text-link').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
   assert.equal(hrefs.length,8);assert.ok(hrefs.every(h=>h===(route.locale==='en-US'?'/en/demonstrations':'/demonstracoes')));
  }
  if(route.kind==='demos'){
   assert.equal(await page.locator('.card-capabilities').count(),3);
   assert.equal(await page.locator('.card-capabilities li').count(),12);
   assert.ok(await page.locator('.different-business').isVisible());
  }
  const header=await page.locator('header').evaluate(el=>({buttons:[...el.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')),fixed:[...el.querySelectorAll('*')].filter(n=>getComputedStyle(n).position==='fixed').length}));
  report.headerControls.push({path:route.path,...header});
 }
 report.checks.push('All enabled primary-style instances: repeated hover entry/exit, opaque backgrounds, stable dimensions; all outlined instances: coordinated text/icon/border keyboard focus');
 report.checks.push('All eight service CTAs lead to the localized chooser; three capability lists; other-business section; header control inventory');

 // Capture every animation frame while repeatedly entering/leaving and pressing.
 const videoContext=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:evidence,size:{width:1280,height:800}}});
 const videoPage=await videoContext.newPage();
 for(const path of ['/','/demonstracoes/barbearia','/demonstracoes/pizzaria','/demonstracoes/oficina']){
  await videoPage.goto(base+path);const button=videoPage.locator('.primary').first();await button.scrollIntoViewIfNeeded();
  await button.evaluate(el=>el.addEventListener('click',event=>event.preventDefault()));
  const samples=videoPage.evaluate(()=>new Promise(resolve=>{const el=document.querySelector('.primary'),start=performance.now(),frames=[];function sample(){const s=getComputedStyle(el);const r=el.getBoundingClientRect();frames.push({ms:Math.round(performance.now()-start),background:s.backgroundColor,image:s.backgroundImage,color:s.color,x:r.x,y:r.y,w:r.width,h:r.height});if(performance.now()-start<1300)requestAnimationFrame(sample);else resolve(frames);}requestAnimationFrame(sample);}));
  for(let i=0;i<3;i++){await button.hover();await waitFrames(videoPage,4);await videoPage.mouse.down();await waitFrames(videoPage,2);await videoPage.mouse.up();await videoPage.mouse.move(1,1);await waitFrames(videoPage,4);}
  const frames=await samples;assert.ok(frames.every(f=>alpha(f.background)===1),'No transparent animation frames');
  assert.ok(frames.every(f=>Math.abs(f.w-frames[0].w)<.5&&Math.abs(f.h-frames[0].h)<.5),'No interaction size shifts');
  report.frames.push({path,frames});
  await videoPage.screenshot({path:resolve(evidence,'interaction-'+(path==='/'?'home':path.split('/').at(-1))+'.png')});
 }
 const video=videoPage.video();await videoContext.close();await copyFile(await video.path(),resolve(evidence,'button-interactions.webm'));
 report.checks.push('Frame-by-frame repeated hover/press/leave on homepage and all three industry themes; short video recorded');

 for(const locale of ['pt-BR','en-US']){
  const t=copy[locale],path=locale==='en-US'?'/en/contact':'/contato';
  await page.evaluate(locale=>localStorage.setItem('vitrine.language',locale),locale);
  await page.goto(base+path,{waitUntil:'networkidle'});
  await page.locator('#contact-disclosure').waitFor({state:'visible'});
  if(await page.locator('html').getAttribute('lang')!==locale){await page.locator(`[data-language="${locale}"]`).click();await page.waitForFunction(expected=>document.documentElement.lang===expected,locale);}
  assert.ok(await page.locator('#contact-disclosure').isVisible());
  await page.locator('[name=sector]').selectOption('0');await page.locator('[name=goal]').selectOption('1');await page.locator('#contact-form button').click();
  await page.locator('#copy-inquiry').click();await page.waitForFunction(expected=>document.getElementById('copy-status').textContent===expected,t.copiedInquiry);assert.equal(await page.locator('#copy-status').innerText(),t.copiedInquiry);
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(clipboard.includes(t.contactSuccess));assert.ok(clipboard.includes(t.sectors[0]));
  await page.locator('[name=goal]').selectOption('2');assert.ok(await page.locator('#contact-result').isHidden());assert.ok(await page.locator('#copy-summary').isHidden());
  await page.locator('#contact-form button').click();
  await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('QA denied clipboard'))}});});
  await page.locator('#copy-inquiry').click();assert.ok(await page.locator('#copy-fallback').isVisible());assert.equal(await page.locator('#copy-status').innerText(),t.copyFallback);
  assert.ok((await page.locator('#inquiry-summary').inputValue()).includes(t.goals[2]));
 }
 report.checks.push('Both locales: contact disclosure precedes submit, actual clipboard copy, explicit unsent summary, stale preview invalidation and denied-clipboard selectable fallback');

 const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const tp=await touch.newPage();
 await tp.goto(base+'/');await tp.locator('.menu-toggle').tap();assert.equal(await tp.locator('.menu-toggle').getAttribute('aria-expanded'),'true');
 await tp.setViewportSize({width:1440,height:900});await tp.setViewportSize({width:390,height:844});assert.equal(await tp.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
 await tp.locator('.hero .primary').tap();await tp.waitForURL(u=>u.pathname.replace(/\/$/,'')==='/demonstracoes');
 await tp.locator('[data-language="en-US"]').tap();await tp.waitForURL(u=>u.pathname.replace(/\/$/,'')==='/en/demonstrations');
 await touch.close();report.checks.push('Touch emulation: mobile menu, resize close, demo navigation, equivalent-page language switch');
 const reduced=await browser.newContext({reducedMotion:'reduce'});const rp=await reduced.newPage();await rp.goto(base+'/');
 assert.equal(await rp.locator('.hero .primary').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');await reduced.close();
 report.checks.push('Reduced-motion interaction has zero transition duration');

 // The existing installed WebKit engine provides an additional Safari-engine check.
 let wb;
 if(process.env.VITRINE_SKIP_WEBKIT==='1'){report.engines.push({engine:'WebKit',result:'NOT_RUN',reason:'Unavailable in the local run: host libraries missing.'});}
 else {
 try{wb=await engines.webkit.launch();const wp=await wb.newPage();await wp.goto(base+'/');await wp.locator('.hero .primary').hover();assert.equal(alpha(await wp.locator('.hero .primary').evaluate(el=>getComputedStyle(el).backgroundColor)),1);report.engines.push({engine:'WebKit',result:'PASS'});}
 catch(e){report.engines.push({engine:'WebKit',result:wb?'FAIL':'UNAVAILABLE',reason:e.message});if(wb)throw e;}
 finally{await wb?.close();}
 }
 assert.deepEqual(report.errors,[]);report.result='PASS';
}catch(e){report.result='FAIL';report.failure=e.stack;throw e;}
finally{await browser.close();server?.kill();report.finished=new Date().toISOString();await writeFile(resolve(evidence,'interaction-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({result:report.result,buttons:report.buttons.length,frameSamples:report.frames.reduce((n,x)=>n+x.frames.length,0),checks:report.checks,engines:report.engines,failure:report.failure},null,2));}
