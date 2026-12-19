import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {copy} from '../src/content.mjs';
const {chromium}=await import(process.env.VITRINE_PLAYWRIGHT||'playwright');
const axePath=process.env.VITRINE_AXE;
const AxeBuilder=axePath?(await import(axePath)).default:null;
const root=resolve(import.meta.dirname,'..');
const base=process.env.VITRINE_BASE_URL||'http://localhost:4173';
const evidence=resolve(root,process.env.VITRINE_EVIDENCE_DIR||'evidence');
let preview;
try{await fetch(base);}catch{
 preview=spawn(process.execPath,[resolve(root,'scripts/serve.mjs')],{cwd:root,stdio:'ignore'});
 for(let attempt=0;attempt<60;attempt++){try{await fetch(base);break;}catch{await new Promise(r=>setTimeout(r,100));}}
}
const manifest=JSON.parse(await readFile(resolve(root,'dist/route-manifest.json'),'utf8'));
await mkdir(evidence,{recursive:true});
const report={base,started:new Date().toISOString(),pages:[],interactions:[],accessibility:[],errors:[],externalRequests:[]};
const browser=await chromium.launch({headless:true});
const widths=[360,390,768,1024,1440,1920];
try{
 for(const locale of ['pt-BR','en-US']){
  const t=copy[locale],en=locale==='en-US',prefix=en?'/en':'',demo=en?'/demonstrations':'/demonstracoes';
  const context=await browser.newContext({locale,viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
  page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))report.externalRequests.push(r.url());});
  for(const route of manifest.filter(r=>r.locale===locale)){
   const response=await page.goto(base+route.path,{waitUntil:'networkidle'});
   assert.equal(response.status(),200,route.path+' responds');
   assert.equal(await page.locator('html').getAttribute('lang'),locale);
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('h1').count(),1);
   const imageFailures=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));
   // Lazy images are checked after a full-page capture below for representative pages.
   const layout=[];
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    const bounds=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,headerX:document.querySelector('.header-inner').getBoundingClientRect().x,footerX:document.querySelector('.footer-main').getBoundingClientRect().x,mainX:document.querySelector('main .shell').getBoundingClientRect().x}));
    layout.push(bounds);
    assert.ok(Math.abs(bounds.headerX-bounds.footerX)<1,route.path+' shared header/footer alignment');
    assert.ok(Math.abs(bounds.headerX-bounds.mainX)<1,route.path+' main/header alignment');
    assert.ok(bounds.scroll<=bounds.width+1,`${route.path} overflow at ${width}: ${bounds.scroll}`);
   }
   report.pages.push({path:route.path,status:response.status(),layout});
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base+prefix+(en?'/businesses':'/empresas'));
  await page.locator('#search').fill(en?'haircut':'córte');
  assert.equal(await page.locator('[data-business]:visible').count(),1);
  await page.locator('#search').fill('zzzz-no-match');
  assert.equal(await page.locator('[data-business]:visible').count(),0);
  assert.ok(await page.locator('#empty-results').isVisible());
  await page.locator('#clear-filters').click();
  assert.equal(await page.locator('[data-business]:visible').count(),3);
  await page.locator('#category').selectOption({label:en?'Food and restaurants':'Alimentação'});
  assert.equal(await page.locator('[data-business]:visible').count(),1);
  await page.locator('#region').selectOption({label:en?'Downtown':'Centro'});
  assert.equal(await page.locator('[data-business]:visible').count(),0);
  await page.locator('#clear-filters').click();
  report.interactions.push(locale+' directory search, empty state, combined category/region filters and reset');

  await page.goto(base+prefix+demo+'/barbearia');
  const booking=page.locator('[data-booking]');
  await booking.locator('button[type=submit]').click();
  assert.equal(await booking.locator('.form-error').innerText(),t.required);
  await booking.locator('[name=service]').selectOption('combo');
  await booking.locator('[name=date]').fill('2020-01-01');
  await booking.locator('[name=time]').selectOption('14:00');
  await booking.locator('button[type=submit]').click();
  assert.equal(await booking.locator('.form-error').innerText(),t.pastDate);
  const validDate=await booking.locator('[name=date]').getAttribute('min');
  await booking.locator('[name=date]').fill(validDate);
  await booking.locator('button[type=submit]').click();
  assert.ok((await page.locator('[data-booking-result]').innerText()).includes(t.bookingSuccess));
  await page.locator('#message-preview').click();
  assert.ok(await page.locator('#message-output').isVisible());
  report.interactions.push(locale+' booking required fields, past-date rejection, future appointment and WhatsApp preview');

  await page.goto(base+prefix+demo+'/pizzaria');
  assert.ok(await page.locator('#order-submit').isDisabled());
  await page.locator('[data-add=margherita]').click();
  await page.locator('[data-add=margherita]').click();
  await page.locator('[data-add=soda]').click();
  const cash=n=>new Intl.NumberFormat(locale,{style:'currency',currency:'BRL'}).format(n);
  assert.equal(await page.locator('#cart-total').innerText(),cash(105));
  await page.getByRole('button',{name:t.remove+' Margherita',exact:true}).click();
  assert.equal(await page.locator('#cart-total').innerText(),cash(57));
  await page.locator('[data-menu-category="3"]').click();
  assert.equal(await page.locator('[data-menu-item]:visible').count(),1);
  await page.locator('#order-submit').click();
  assert.ok((await page.locator('#order-result').innerText()).includes(t.cartSuccess));
  report.interactions.push(locale+' menu categories, cart totals, quantities, removal and simulated order');

  await page.goto(base+prefix+demo+'/oficina');
  await page.locator('#quote-form [name=vehicle]').selectOption('0');
  await page.locator('#quote-form [name=concern]').selectOption('1');
  await page.locator('#quote-form button[type=submit]').click();
  assert.ok((await page.locator('#quote-result').innerText()).includes(t.quoteSuccess));
  for(let i=0;i<3;i++){await page.locator(`[data-prompt="${i}"]`).click();assert.ok((await page.locator('#chat-log').innerText()).includes(t.receptionReplies[i]));}
  const workshopBooking=page.locator('[data-booking]');
  await workshopBooking.locator('[name=service]').selectOption('review');
  await workshopBooking.locator('[name=date]').fill(await workshopBooking.locator('[name=date]').getAttribute('min'));
  await workshopBooking.locator('[name=time]').selectOption('10:30');
  await workshopBooking.locator('button[type=submit]').click();
  assert.ok((await page.locator('[data-booking-result]').innerText()).includes(t.bookingSuccess));
  report.interactions.push(locale+' quote request, workshop booking and all scripted receptionist branches');

  await page.goto(base+prefix+(en?'/contact':'/contato'));
  await page.locator('#contact-form button').click();
  assert.equal(await page.locator('.form-error').innerText(),t.required);
  await page.locator('[name=sector]').selectOption('0');await page.locator('[name=goal]').selectOption('1');
  await page.locator('#contact-form button').click();assert.ok((await page.locator('#contact-result').innerText()).includes(t.contactSuccess));
  await page.reload();assert.ok(await page.locator('#contact-result').isHidden());
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['vitrine.language']);
  report.interactions.push(locale+' contact preview validation, ephemeral results and language-only storage');

  await page.goto(base+prefix+(en?'/faq':'/perguntas-frequentes'));
  const summary=page.locator('summary').first();await summary.focus();await page.keyboard.press('Enter');
  assert.ok(await page.locator('details').first().getAttribute('open')!==null);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.locator('.menu-toggle').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
  await page.locator('.menu-toggle').click();await page.locator('#main-navigation a').filter({hasText:t.nav.demos}).click();
  assert.equal(new URL(page.url()).pathname,prefix+demo);
  report.interactions.push(locale+' keyboard FAQ, mobile navigation, Escape handling and navigation destination');

  const representatives=manifest.filter(route=>route.locale===locale).map(route=>[route.path.replace(/^\/en/, '').replaceAll('/','-').replace(/^-/, '')||'home',route.path]);
  for(const [name,path] of representatives){
   await page.goto(base+path,{waitUntil:'networkidle'});
   for(const [size,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{await document.fonts.ready;for(const i of document.images){i.loading='eager';}await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
    const failed=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));assert.deepEqual(failed,[]);
    await page.screenshot({path:resolve(evidence,`${name}-${en?'en':'pt'}-${size}.png`),fullPage:true});
    if(AxeBuilder){
     const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
     report.accessibility.push({path,size,violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
    }
   }
  }
  await context.close();
 }
 const context=await browser.newContext();const page=await context.newPage();
 await page.goto(base+'/');assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
 await page.locator('[data-language="en-US"]').click();await page.waitForURL('**/en');
 assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 await page.goto(base+'/servicos');await page.waitForURL('**/en/services');
 await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 await page.locator('[data-language="pt-BR"]').click();await page.waitForURL('**/servicos');
 assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
 report.interactions.push('Default Portuguese; language switching; persistence across navigation, direct revisit and reload; switching back');
 await context.close();
 assert.deepEqual(report.errors,[],'No browser console or page errors');
 assert.deepEqual(report.externalRequests,[],'No third-party browser requests');
 report.result=report.accessibility.some(a=>a.violations.length)?'ACCESSIBILITY_FIXES_REQUIRED':'PASS';
}catch(error){report.result='FAIL';report.failure=error.stack;throw error;}
finally{report.finished=new Date().toISOString();await writeFile(resolve(evidence,'browser-report.json'),JSON.stringify(report,null,2));await browser.close();preview?.kill();console.log(JSON.stringify({result:report.result,pages:report.pages.length,interactions:report.interactions.length,accessibilityChecks:report.accessibility.length,violations:report.accessibility.reduce((n,a)=>n+a.violations.length,0),failure:report.failure},null,2));}
