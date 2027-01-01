// B2008: one player on two devices, in real pages: a computer and a touch phone, each a browser context of its own. Links by
// the QR code's link and by the typed code, plays and pays on both in turn, removes, goes back. About eight minutes.
//   node dev/link-check.mjs --url http://127.0.0.1:8850 [--shots dir] [--qr module]
// The server: OFFLINE=1 DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: LINK_LIFE=60000 (codes live a minute, for the
// expired one). --qr: a decoder that reads the shown picture, jsqr and pngjs being installed beside the given package.json.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {launch} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},qr:{type:'string'},life:{type:'string',default:'60000'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch(),bad=[],errors=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
const same=(a,b,text)=>say(JSON.stringify(a)===JSON.stringify(b),text+(JSON.stringify(a)===JSON.stringify(b)?'':': '+JSON.stringify(a)+' instead of '+JSON.stringify(b)))
let shot=0
const picture=async(page,name)=>{if(o.shots){await page.bringToFront();await sleep(350);await page.screenshot({path:`${o.shots}/${String(++shot).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:88})}}
const pcs=await browser.newContext({viewport:{width:1280,height:800}})
const phones=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,
  userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'})
async function tab(ctx,name,hash=''){
  const page=await ctx.newPage()
  page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.goto(o.url+'/'+hash,{waitUntil:'commit'});return page
}
const form=page=>page.waitForSelector('#join.scene:not([hidden])',{timeout:180000})
// From the welcome screen into the game.
async function play(page,name){
  await page.bringToFront();await form(page)
  await page.waitForSelector('#joinWin[open] .go',{timeout:120000})
  if(name){await page.fill('#nickname',name);for(const step of ['name','look','place']){await page.waitForSelector(`#joinWin[data-scene=${step}]`);await page.click('#joinWin .go')}}
  else await page.click('#joinWin .go')
  await ready(page)
}
const ready=async page=>{
  await page.bringToFront()
  const on=()=>page.evaluate(async()=>{const [g,b,q]=await Promise.all(['/game.js','/purse.js','/progress.js'].map(m=>import(m))),l=document.getElementById('loading');return !!(g.net?.uid&&g.net.online&&b.purse.ready&&q.progress.state.migrated&&l?.hidden!==false)}).catch(()=>false)
  for(let i=0;!await on();i++){if(i>360)throw Error('the game did not begin');await sleep(500)}
  await page.evaluate(async()=>{window.g=await import('/game.js');window.gearOf=(await import('/gear.js')).gear;window.purse=(await import('/purse.js')).purse;const c=await import('/cutscene.js');setInterval(()=>{if(c.active())c.stop('check')},300)})
}
const me=page=>page.evaluate(()=>({uid:g.net.uid,name:g.p.name,look:g.p.look,skin:g.p.profile.skin,hair:g.p.profile.hair,cash:g.stats.money,grenades:g.stats.grenades,owned:g.stats.owned}))
const earn=(page,n)=>page.evaluate(async n=>{g.stats.money+=n;for(let i=0;i<50&&purse.pending;i++)await new Promise(r=>setTimeout(r,100))},n)
const buy=(page,item)=>page.evaluate(item=>gearOf.buy('arms',item,()=>false),item)
const press=(page,text)=>page.locator('#link button',{hasText:text}).first().click()
const said=(page,re)=>page.waitForFunction(re=>new RegExp(re).test(document.querySelector('#link .say')?.textContent||''),re.source,{timeout:15000}).then(()=>true,()=>false)
const menu=async page=>{await page.bringToFront();await page.click('#menuButton');await page.waitForSelector('#menu[open]');await sleep(200)}
// B2436: ☰ → Seaded → Mäng → Seo seade.
const pair=async page=>{await page.click('#menu #keys');await page.locator('#settings .win-tabs button',{hasText:'Mäng'}).click();await page.locator('#settings button',{hasText:'Seo seade'}).click()}
const show=async page=>{await menu(page);await pair(page);await press(page,'Näita koodi');await page.waitForSelector('#link .code');return page.textContent('#link .code')}
const taken=page=>page.waitForSelector('#taken[open]',{timeout:20000}).then(()=>true,()=>false)
const type=async(page,code)=>{await page.fill('#link input',code);await press(page,'Edasi')}

const pc=await tab(pcs,'pc');await play(pc,'Mari')
let phone=await tab(phones,'phone');await play(phone,'Jaan')
await earn(pc,3000);await earn(phone,11);const jaan=await me(phone)
same((await buy(pc,1)).ok,true,'the computer buys a gun');await sleep(500);const mari=await me(pc)
await menu(pc);await picture(pc,'menu-arvuti');await pair(pc);await pc.waitForSelector('#link .device');await picture(pc,'aken-arvuti')
await press(pc,'Näita koodi');await pc.waitForSelector('#link .code');const code=await pc.textContent('#link .code');await picture(pc,'kood-arvuti')
const link=o.url+'/#seo='+code.replace('-','')
if(o.qr){
  const need=createRequire(o.qr),jsQR=need('jsqr'),{PNG}=need('pngjs')
  const png=PNG.sync.read(await pc.screenshot());same(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data,link,'an independent decoder reads the link from a picture of the whole screen')
}
// By the link, from the game of another player.
await phone.close();phone=await tab(phones,'phone',link.slice(o.url.length+1))
await phone.waitForSelector('#link .who');same(await phone.textContent('#link .who'),'Mari','the phone sees whose player it is');same(await phone.evaluate(()=>location.href),o.url+'/','the code is gone from the address bar');await picture(phone,'kinnitus-telefon')
await press(phone,'Jah, see on');await pc.waitForFunction(()=>/seotud/.test(document.querySelector('#link h2')?.textContent),null,{timeout:15000}).then(()=>say(true,'the computer sees at once that a phone was linked'),()=>say(false,'the computer sees it'));await picture(pc,'seotud-arvuti')
await phone.waitForFunction(()=>localStorage.playerAside&&!localStorage.playerSwitch,null,{timeout:30000})
const at=pc.evaluate(()=>[g.p.x,g.p.z]);await form(phone);await phone.waitForSelector('#joinWin[data-scene=back] h2');same(await phone.textContent('#joinWin h2'),'Tere, Mari!','the welcome screen greets Mari');await picture(phone,'tere-telefon')
await play(phone);await sleep(1500);same(await me(phone),mari,'on the phone: the same identity, name, look, money and gun')
const here=await phone.evaluate(()=>[g.p.x,g.p.z]),there=await at;say(Math.hypot(here[0]-there[0],here[1]-there[1])<12,'and the same place');await picture(phone,'mangus-telefon')
say(await taken(pc),'the computer says that another device plays');await picture(pc,'teises-seadmes')
// In turns: the phone earns, buys and shoots; the computer goes on with exactly that.
await earn(phone,500);same((await buy(phone,'grenade')).ok,true,'the phone buys a grenade');await sleep(2500);const now=await me(phone)
same([now.grenades,now.owned],[1,[0,1]],'gun and grenade are both there')
await pc.click('#taken .go');await play(pc);await sleep(1000);same(await me(pc),now,'the computer goes on with the money, the gun and the grenade of the phone');say(await taken(phone),'now the phone says it');await picture(phone,'teises-seadmes-telefon')
await earn(pc,-200);await sleep(1800)
await pc.reload();await ready(pc);await sleep(800);same(await me(pc),{...now,cash:now.cash-200},'after a reload of the computer all is the same')
await phone.reload();await play(phone);await sleep(800);same(await me(phone),{...now,cash:now.cash-200},'after a reload of the phone too');say(await taken(pc),'and it plays on, the computer stands')
await phone.reload();await ready(phone);await sleep(800);same(await me(phone),{...now,cash:now.cash-200},'a reload of the playing phone resumes')
// Both without a connection for a moment: the standing one must not take the game back.
await phone.evaluate(()=>{const {net}=g;net.drops=true});await phones.setOffline(true);await sleep(1500);await phones.setOffline(false);await sleep(5000);same((await me(phone)).uid,mari.uid,'a lost connection comes back to the same player')
// Removing the phone from the computer while it plays.
await pc.click('#taken .go');await play(pc);await taken(phone);await phone.click('#taken .go');await play(phone);await taken(pc)
await pc.reload();await form(pc);await pc.locator('#joinWin .win-row',{hasText:'Teine seade'}).locator('button').click();await pc.waitForSelector('#link .device+.device');await picture(pc,'seadmed-arvuti')
await pc.locator('#link .device button').first().click();await press(pc,'Jah, eemalda')
await phone.waitForFunction(()=>/eemaldati/.test(document.querySelector('#link h2')?.textContent),null,{timeout:60000}).then(()=>say(true,'the removed phone is told'),()=>say(false,'the removed phone is told'));await picture(phone,'eemaldatud-telefon')
same(await pc.locator('#link .device').count(),1,'one device is left in the list')
await press(phone,'Selge');await play(phone);await sleep(800);same(await me(phone),jaan,'the phone has its own Jaan back with his money')
// The other way round, typed: the phone shows, the computer types; first what must fail.
const second=await show(phone);await picture(phone,'kood-telefon');await press(pc,'Sisesta teise seadme kood');await picture(pc,'sisesta-arvuti')
await type(pc,'ABC');say(await said(pc,/kaheksa märki/),'too short: said on the spot');await type(pc,'22222222');say(await said(pc,/ei kehti/),'a wrong code: no');await picture(pc,'vale-kood')
await type(pc,code);say(await said(pc,/ei kehti/),'the used code of before: no')
await type(pc,second.toLowerCase());await pc.waitForSelector('#link .who');same(await pc.textContent('#link .who'),'Jaan','typed in small letters: Jaan');await picture(pc,'kinnitus-arvuti')
await press(pc,'Jah, see on');await pc.waitForFunction(()=>localStorage.playerAside&&!localStorage.playerSwitch,null,{timeout:30000});await play(pc);await sleep(800);same(await me(pc),jaan,'the computer plays Jaan');say(await taken(phone),'the phone is told that Jaan plays elsewhere')
await menu(pc);await pair(pc);await pc.waitForSelector('#link .device');await picture(pc,'tagasi-arvuti');await press(pc,'Tagasi: Mari');await picture(pc,'tagasi-kindel');await press(pc,'Jah, tagasi')
await pc.waitForFunction(()=>!localStorage.playerAside&&!localStorage.playerSwitch,null,{timeout:30000});await play(pc);await sleep(800);same(await me(pc),{...now,cash:now.cash-200},'back to Mari with all of hers')
// An expired code.
await phone.click('#taken .go');await play(phone);const third=await show(phone);await sleep(+o.life+1500);say(/aegus/.test(await phone.textContent('#link h2')),'the code runs out where it is shown');await picture(phone,'aegunud')
await menu(pc);await pair(pc);await press(pc,'Sisesta teise seadme kood');await type(pc,third);say(await said(pc,/ei kehti/),'an expired code: no')
const answers=[];for(let i=0;i<5&&!/Liiga palju/.test(answers.at(-1));i++){
  await type(pc,'3333333'+'23456'[i]);await pc.waitForFunction(()=>!/Vaatan/.test(document.querySelector('#link .say').textContent),null,{timeout:15000}).catch(()=>{});answers.push(await pc.textContent('#link .say'))
}
same([answers.length,answers.at(-1).slice(0,11)],[4,'Liiga palju'],'the fifth wrong code, with the expired one, is told to wait');await picture(pc,'liiga-palju');await sleep(800);await type(pc,'22222223');say(await said(pc,/ei kehti/)&&!await pc.locator('#link .again').count(),'and it asks again over a new connection')
// A phone on its side, a browser with nobody in it, and a controller's keys.
await phone.setViewportSize({width:844,height:390});await press(phone,'Näita uut koodi');await phone.waitForSelector('#link .code');await picture(phone,'kood-kulili')
const blank=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),empty=await tab(blank,'empty');await form(empty);await picture(empty,'uus-telefon')
await empty.locator('#joinWin .win-row',{hasText:'Mul on juba mängija'}).locator('button').click();await empty.waitForSelector('#link input');await picture(empty,'uus-telefon-kood')
await pc.reload();await ready(pc);await menu(pc);await pair(pc);await press(pc,'Sisesta teise seadme kood');await pc.evaluate(()=>document.body.classList.add('padmenu'));await picture(pc,'puldiga')
say(!errors.length,'no errors on the pages'+(errors.length?': '+errors.join(' | '):''))
await browser.close();console.log(bad.length?'BAD '+bad.length:'KORRAS');process.exit(bad.length?1:0)
