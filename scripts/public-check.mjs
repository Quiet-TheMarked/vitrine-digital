import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.VITRINE_PLAYWRIGHT||'playwright');
const root=resolve(import.meta.dirname,'..');
const base=process.env.VITRINE_BASE_URL||'https://vitrine-digital.viniguicoelho.chatgpt.site';
const evidence=resolve(root,process.env.VITRINE_EVIDENCE_DIR||'evidence');
const routes=JSON.parse(await readFile(resolve(root,'dist/route-manifest.json'),'utf8'));
const report={base,checked:new Date().toISOString(),routes:[],browserErrors:[],applicationSubmissions:[],hostingSecurityRequests:[],interactions:[],headers:{}};
for(const route of routes){
 const response=await fetch(base+route.path);const html=await response.text();
 const language=html.match(/<html lang="([^"]+)"/)?.[1];
 report.routes.push({path:route.path,status:response.status,language,brand:html.includes('Vitrine Digital')});
 assert.equal(response.status,200,route.path);assert.equal(language,route.locale);assert.ok(html.includes('Vitrine Digital'));
 if(route.path==='/')report.headers=Object.fromEntries(['content-security-policy','x-content-type-options','permissions-policy'].map(k=>[k,response.headers.get(k)]));
}
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'pt-BR'});
const page=await context.newPage();
page.setDefaultTimeout(15000);
page.setDefaultNavigationTimeout(30000);
const waitPath=path=>page.waitForURL(url=>url.pathname.replace(/\/$/,'')===path);
console.log(`Verified ${report.routes.length} anonymous public routes; checking hosted interactions.`);
page.on('pageerror',e=>report.browserErrors.push(e.message));
page.on('console',m=>{if(m.type()==='error')report.browserErrors.push(m.text());});
page.on('request',r=>{
 if(r.method()==='GET')return;
 const url=new URL(r.url());const entry={url:r.url(),method:r.method()};
 // Distinguish the hosting provider's automatic security traffic from application forms.
 if(url.origin===base&&url.pathname.startsWith('/cdn-cgi/challenge-platform/'))report.hostingSecurityRequests.push(entry);
 else report.applicationSubmissions.push(entry);
});
try{
 await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
 for(const [size,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
  await page.setViewportSize({width,height});
  await page.evaluate(async()=>{await document.fonts.ready;for(const image of document.images)image.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
  await page.screenshot({path:resolve(evidence,`public-home-${size}.png`),fullPage:true});
  const bounds=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,broken:[...document.images].filter(i=>!i.naturalWidth).length}));
  assert.ok(bounds.scroll<=bounds.width);assert.equal(bounds.broken,0);
 }
 report.interactions.push('Anonymous homepage, default PT-BR, loaded imagery, desktop/mobile screenshots and no overflow');
 await page.goto(base+'/empresas');await page.locator('#search').fill('pizza');assert.equal(await page.locator('[data-business]:visible').count(),1);
 await page.locator('.card-body .text-link:visible').click();await waitPath('/empresas/pizzaria-forno-da-vila');
 assert.ok((await page.title()).includes('Forno da Vila'));
 report.interactions.push('Directory search and linked business profile');
 await page.goto(base+'/demonstracoes/barbearia');await page.locator('[name=service]').selectOption('combo');
 await page.locator('[name=date]').fill(await page.locator('[name=date]').getAttribute('min'));await page.locator('[name=time]').selectOption('14:00');
 await page.locator('[data-booking] button').click();assert.ok(await page.locator('[data-booking-result]').isVisible());
 report.interactions.push('Barbershop booking preview');
 await page.goto(base+'/demonstracoes/pizzaria');await page.locator('[data-add=margherita]').click();await page.locator('#order-submit').click();
 assert.ok(await page.locator('#order-result').isVisible());await page.setViewportSize({width:1440,height:1000});
 await page.screenshot({path:resolve(evidence,'public-pizza-desktop.png'),fullPage:true});
 report.interactions.push('Pizza cart and simulated order');
 await page.goto(base+'/demonstracoes/oficina');await page.locator('[name=vehicle]').selectOption('0');await page.locator('[name=concern]').selectOption('1');
 await page.locator('#quote-form button').click();await page.locator('[data-prompt="2"]').click();assert.ok(await page.locator('#quote-result').isVisible());
 assert.ok((await page.locator('#chat-log').innerText()).includes('nenhum contato'));
 report.interactions.push('Repair quote and scripted human-handoff preview');
 await page.goto(base+'/contato');await page.locator('[name=sector]').selectOption('0');await page.locator('[name=goal]').selectOption('1');
 await page.locator('#contact-form button').click();assert.ok(await page.locator('#contact-result').isVisible());
 await page.locator('[data-language="en-US"]').click();await waitPath('/en/contact');
 await page.goto(base+'/servicos');await waitPath('/en/services');assert.equal(await page.locator('html').getAttribute('lang'),'en-US');
 report.interactions.push('Contact preview, language switching and English persistence on direct revisit');
 const missing=await fetch(base+'/does-not-exist');report.unknownRouteStatus=missing.status;assert.equal(missing.status,404);
 report.hostingCookieNames=(await context.cookies()).map(c=>c.name);
 assert.deepEqual(report.browserErrors,[]);assert.deepEqual(report.applicationSubmissions,[]);
 report.result='PASS';
}catch(e){report.result='FAIL';report.failure=e.stack;throw e;}
finally{await browser.close();report.finished=new Date().toISOString();await writeFile(resolve(evidence,'public-verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
