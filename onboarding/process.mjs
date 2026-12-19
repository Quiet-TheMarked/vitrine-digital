import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validate,renderStorefront,monthKey,CAPS} from './core.mjs';
export async function processDraft(input,{root,sharp,now=new Date()}){
 const d=validate(input);const actor=String(input.associate||'').trim();if(!actor||actor.length>80)throw Error('ASSOCIATE_REQUIRED');
 const id=input.id||randomUUID();if(!/^[a-f\d-]{36}$/.test(id))throw Error('INVALID_ID');
 const base=resolve(root,id);await mkdir(base,{recursive:true});let previous;
 try{previous=JSON.parse(await readFile(resolve(base,'record.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const cycle=monthKey(now),usage=previous?.cycle===cycle?previous.usage:{photos:0,updates:0,ai:0,tokenCost:0};
 const files=input.photos||[];if(!Array.isArray(files)||files.length>30||files.some(f=>!d.items.some(i=>i.id===String(f.item))))throw Error('INVALID_PHOTO_ITEMS');
 if(usage.photos+files.length>CAPS.photos)throw Error('PHOTO_QUOTA');
 if(previous&&usage.updates>=CAPS.updates)throw Error('UPDATE_QUOTA');
 const job=randomUUID(),folder=resolve(base,job);await mkdir(folder);let photos=(previous?.photos||[]).filter(p=>d.items.some(i=>i.id===p.item)&&!files.some(f=>String(f.item)===p.item));
 d.accent=previous?JSON.parse(previous.content).accent:'#b6884b';
 try{
  if(input.logo){const bytes=Buffer.from(input.logo,'base64');if(bytes.length>2e6)throw Error('LOGO_TOO_LARGE');const meta=await sharp(bytes,{limitInputPixels:40000000}).metadata();if(!['jpeg','png'].includes(meta.format))throw Error('JPEG_PNG_REQUIRED');const {data,info}=await sharp(bytes).rotate().resize(40,40,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});const bins=new Map();for(let i=0;i<data.length;i+=info.channels){const [r,g,b,a]=data.subarray(i,i+4);if(a<160||Math.max(r,g,b)>240||Math.max(r,g,b)<35)continue;const key=[r,g,b].map(n=>Math.round(n/32)*32).map(n=>Math.min(n,255));const k=key.join(',');bins.set(k,(bins.get(k)||0)+1);}const top=[...bins].sort((a,b)=>b[1]-a[1])[0];if(top)d.accent='#'+top[0].split(',').map(n=>Number(n).toString(16).padStart(2,'0')).join('');
  }
  // No caller-supplied color: only the logo extractor or the fixed default.
  for(let i=0;i<files.length;i++){const bytes=Buffer.from(files[i].data||'','base64');if(bytes.length>6e6)throw Error('PHOTO_TOO_LARGE');const meta=await sharp(bytes,{limitInputPixels:40000000}).metadata();if(!['jpeg','png'].includes(meta.format))throw Error('JPEG_PNG_REQUIRED');if(meta.width<800||meta.height<800)throw Error('MIN_800_PX');const normalized=await sharp(bytes,{limitInputPixels:40000000}).rotate().resize(1200,900,{fit:'cover',position:'centre'}).linear(1.015,-1).jpeg({quality:85}).toBuffer();const name=`photo-${i}.jpg`;await writeFile(resolve(folder,name),normalized);photos.push({item:String(files[i].item),url:`/draft-media/${id}/${job}/${name}`});}
  const record={id,slug:d.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,60)+'-'+id.slice(0,8),content:JSON.stringify(d),status:'draft',published:false,paymentEnabled:false,cycle,usage:{photos:usage.photos+files.length,updates:usage.updates+(previous?1:0),ai:0,tokenCost:0},configuration:{skin:d.skin,hero:d.hero,cardType:d.cardType,visualMode:['auto','restaurant'].includes(d.skin)?'photo-led':d.skin==='clinic'?'service-card':'ai-optional'},photos,actor,created:previous?.created||now.toISOString(),updated:now.toISOString()};
  const html=renderStorefront(record,photos).replace('<main>','<main><p class="notice">PRÉVIA LOCAL · Não publicada. Pagamentos desativados.</p>');await writeFile(resolve(folder,'preview.html'),html);record.previewFile=`${job}/preview.html`;await writeFile(resolve(base,'record.next.json'),JSON.stringify(record,null,2));await writeFile(resolve(folder,'event.json'),JSON.stringify({kind:'draft_prepared',actor,configuration:record.configuration,usage:record.usage,manualIntervention:false,created:now.toISOString()},null,2));await rename(resolve(base,'record.next.json'),resolve(base,'record.json'));return record;
 }catch(e){await writeFile(resolve(folder,'failure.json'),JSON.stringify({kind:'automation_failure',actor,reason:e.message,created:now.toISOString()}));throw e;}
}
