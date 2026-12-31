// B2109: the waste firm's story outside its missions, on a real page: the phone rings, is put off, is answered, shows the way; the card in the
// firm's page; whom one meets at the back table, by the gate and at the summer house and what they remember. The missions: dev/mission.mjs.
//   node dev/waste-story-check.mjs --url http://127.0.0.1:8673 [--shots dir] [--phone]
// The server: DEBUG=1 and databases of its own.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {inYard,yard} from '../public/waste-firm-places.js'
import {at} from '../public/waste-story-places.js'
import * as R from '../public/waste-firm-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8673'},shots:{type:'string'},phone:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],ok=(what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+what+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(what)}
const {browser}=await launch(),tag=Date.now().toString(36).slice(-4),size=o.phone?[390,844]:[1200,720]
const {page,errors}=await open({newPage:async a=>(await browser.newContext(o.phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()},o.url,{size,season:'winter',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari'+tag)
page.on('pageerror',e=>errors.push(e.stack||e.message))
let n=0;const shot=async name=>{if(o.shots)await page.screenshot({path:o.shots+'/'+(o.phone?'t':'k')+String(++n).padStart(2,'0')+'-'+name+'.jpg',type:'jpeg',quality:90})}
const until=async(e,ms=9000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e))return true;await sleep(120)}return false}
const go=async(q,to)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[q.x,q.z]);await sleep(400);await until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,120e3);await sleep(2500);await page.evaluate(a=>{g.p.a=a},Math.atan2(q.x-to.x,q.z-to.z));await sleep(900)}
const asked=()=>page.evaluate(()=>({text:document.querySelector('#askMenu:not([hidden])')?.innerText||'',bubble:[...document.querySelectorAll('.asks,.askBubble,#askSay')].map(e=>e.innerText).join(' '),open:test.question.open?.title||''}))
const press=t=>page.evaluate(t=>{const b=[...document.querySelectorAll('#askMenu:not([hidden]) li button')].find(b=>b.innerText.includes(t));b?.click();return !!b},t)
try{
  await page.evaluate(async()=>{window.g=await import('./game.js');const M=await import('./mission.js');setInterval(()=>{M.now.debug=false},50);window.R=await import('./waste-firm-rules.js');const {earn}=await import('./earn.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    for(let i=0;i<14;i++){earn(g.stats,900,'game');await new Promise(r=>setTimeout(r,110))}g.net.send({prygi:{test:{rounds:2}}})});await sleep(400)
  const m=inYard(1,11);await go(m,inYard(2,-10))
  await page.evaluate(()=>test.wasteFirm.load(true));await until(`!!test.wasteFirm.skill`)
  await page.evaluate(p=>test.wasteFirm.send('found',{name:'Puhas Hoov',colour:3,sign:'kass',price:p}),R.R.price);ok('the firm is founded',await until(`!!test.wasteFirm.live()`))
  ok('nobody calls a firm of a day',await page.evaluate(()=>!test.wasteStory.view?.open))
  // The first call.
  await page.evaluate(()=>test.wasteStory.set({done:[],chose:{},ring:true}));ok('the phone rings by itself',await until(`!!test.question.open&&/Telefon/.test(test.question.open.title||document.querySelector('#askMenu')?.innerText||'')||!!document.querySelector('#askMenu:not([hidden])')`,12e3),await asked());await sleep(500);await shot('heliseb')
  await sleep(1000);ok('put off',await press('Hiljem'));await sleep(500);ok('the call waits',await page.evaluate(()=>test.wasteStory.view.open==='raskekast'&&!test.wasteStory.view.call.heard))
  await page.evaluate(()=>test.wasteFirm.show('now'));await sleep(1200);await shot('ari-helistas');await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Helista tagasi/.test(b.innerText)&&b.offsetParent);b?.click()});await sleep(1300);await shot('konne');ok('answered',(await asked()).text.includes('Tulen'),await asked())
  await press('Tulen');await sleep(900);ok('the call counts as heard',await until(`!!test.wasteStory.view.call?.heard`));await shot('tee')
  ok('the mission is offered in the phone',await page.evaluate(async()=>(await import('./missions.js')).own.open('raskekast')))
  // What they remember, after four missions.
  await page.evaluate(()=>test.wasteStory.set({done:['raskekast','kotlet','juubel','kviitung'],chose:{kapp:'peida',raamat:'loe',peatus:'tee',toost:'nali',virve:'jaab'}}));await sleep(700)
  await page.evaluate(()=>test.wasteFirm.show('now'));await sleep(1200);await shot('ari-malu');const card=await page.evaluate(()=>[...document.querySelectorAll('#phone *,dialog *')].map(e=>e.childElementCount?'':e.textContent).join(' ')+document.body.innerText);ok('the page says who remembers what, without a number',/Kes mida mäletab/.test(card)&&/Virve/.test(card));await page.evaluate(()=>g.phoneApp.close?.(false))
  for(const [who,q,name] of [['vanahaerra',at('terrass',-.4,-.2),'Vanahärra'],['leida',at('suvila',1.6,.6),'Leida'],['saask',inYard(2.6,15.4),'Sääsk'],['virve',inYard(.6,-6.6),'Virve']]){
    const to=await page.evaluate(w=>test.wasteStoryStreet.spots[w].at,who);await go(q,to)
    ok(name+' is at their place',await until(`test.wasteStoryStreet.people.has('${who}')`,12e3));await sleep(900);await shot(who)
    const e=await page.evaluate(()=>{g.G.promptAt=0;g.runPrompt();return g.G.action?.label||''});ok('E: Räägi · '+name,/^Räägi · /.test(e),e)
    await page.evaluate(()=>g.G.action?.fn());await sleep(1200);await shot(who+'-raagib');ok(name+' says what they remember',/Mis veel|Head päeva/.test((await asked()).text),await asked());await press('Mis veel');await sleep(900);await press('Selge');await press('Head päeva');await sleep(400)
  }
  // Both ends say who calls next (B2110 below; B2111: dev/waste-clean-check.mjs).
  for(const [kasi,end] of [['labidas','pere'],['tass','aus']]){
    await page.evaluate(kasi=>test.wasteStory.set({done:['raskekast','kotlet','juubel','kviitung','talgud'],chose:{kapp:'peida',raamat:'loe',peatus:'tee',toost:'nali',virve:'jaab',koht:'mooda',kasi}}),kasi);await sleep(700)
    await page.evaluate(()=>test.wasteFirm.show('now'));await sleep(1200);await shot('lopp-'+end);ok('the end '+end+' is in the page',await page.evaluate(end=>(end==='aus'?/Linn otsib uut vedajat ja helistab ise/:/Vanahärra helistab ise/).test(document.body.innerText),end));await page.evaluate(()=>g.phoneApp.close?.(false))
  }
  // B2110: the family's tab, as errand boy, trusted and boss; the book, an order, whoever is at the door.
  const five=['raskekast','kotlet','juubel','kviitung','talgud'],chose={kapp:'peida',raamat:'loe',peatus:'tee',toost:'nali',virve:'jaab',koht:'mooda',kasi:'labidas',amet:'leida',vanne:'kohv',kastid:'alles',teab1:'kolk',luik:'raagi',raha:'virve',kasi2:'leida',kahtlus:'vaikselt'}
  const calm={pealt:Date.now(),otsing:Date.now(),reid:Date.now()},state=(done,pere,more)=>page.evaluate(o=>test.wasteStory.set(o),{done:[...five,...done],chose:{...chose,...more},pere:{traitor:'kolk',event:null,was:calm,heat:10,order:null,last:0,works:0,named:null,...pere}})
  const tab=async name=>{await page.evaluate(()=>test.wasteFirm.show('pere'));await sleep(1300);await shot(name);const t=await page.evaluate(()=>document.body.innerText);if(/\b(false|undefined|NaN)\b/.test(t))ok(name+' has only words',false,t.match(/.{0,40}\b(false|undefined|NaN)\b/)[0]);return t}
  const tap=t=>page.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.includes(t));b?.click();return !!b},t)
  await state(['istung1','kaovad'],{black:130});await sleep(700);let t=await tab('pere-jooksupoiss');ok('an errand boy sees the jar, no book',/Hapukapsapurk/.test(t)&&/€130/.test(t)&&!/Raamat kannatab/.test(t),t.slice(0,400))
  await state(['istung1','kaovad','pohi','istung2','kaitse'],{black:320,tests:[{job:'pohi',who:'kolk',leak:true},{job:'kaitse',who:'kenno',leak:false}]});await sleep(700);t=await tab('pere-usaldatud');ok('the trusted one has the book and knows something',/Raamat kannatab/.test(t)&&/Mida ma tean/.test(t),t.slice(0,600))
  const was=await page.evaluate(()=>[test.wasteStory.view.pere.black,test.wasteFirm.live().till]);ok('a sum goes through the books',await tap('Nii palju, kui raamat')&&await until(`test.wasteStory.view.pere.black<${was[0]}`),was);await sleep(600);await tab('pere-kirjas');ok('and lands in the till',await page.evaluate(w=>test.wasteFirm.live().till>w,was[1]))
  await state(['istung1','kaovad','pohi','istung2','kaitse','lepe','istung3'],{black:200});await sleep(700);t=await tab('pere-peremees');ok('the boss gives orders',/Käsk/.test(t)&&/viimast istungit/.test(t),t.slice(0,600))
  ok('one goes out',await tap('Tooge sadamast')&&await until(`!!test.wasteStory.view.pere.order`),await page.evaluate(()=>test.wasteFamily.waiting));await sleep(600);await shot('pere-teel');await page.evaluate(()=>g.phoneApp.close?.(false))
  await page.evaluate(()=>{const b=document.querySelector('#askMenu:not([hidden]) .x,#askMenu:not([hidden]) [aria-label="Sulge"]');b?.click()})
  await state(['istung1','kaovad','pohi','istung2','kaitse','lepe','istung3'],{black:200,heat:92,was:{}});ok('somebody is at the door by themselves',await until(`!!document.querySelector('#askMenu:not([hidden])')&&!!test.wasteStory.view.pere.event`,30e3),await page.evaluate(()=>test.wasteStory.view.pere));await sleep(700);await shot('uks')
  ok('the raid is answered',await page.evaluate(()=>{const b=document.querySelector('#askMenu:not([hidden]) li button');b?.click();return !!b})&&await until(`!test.wasteStory.view.pere.event`));await sleep(700);await shot('uks-vastus')
  await state(['istung1','kaovad','pohi','istung2','kaitse','lepe','istung3','reetur'],{named:{who:'kolk',right:true,true:'kolk',fate:'andeks'}},{nimi:'kolk',saatus:'andeks',lopp:'jagas'});await sleep(700);t=await tab('pere-lopp');ok('the end is in the page',/neli tooli/.test(t),t.slice(0,400))
}catch(e){bad.push(e.message);console.log('  VIGA '+e.stack)}
await browser.close()
const real=errors.filter(e=>!/404|Failed to load/.test(e));if(real.length)console.log('page errors:\n'+[...new Set(real)].join('\n'))
console.log(bad.length||real.length?'VIGU '+(bad.length+real.length):'KORRAS');process.exit(bad.length||real.length?1:0)
