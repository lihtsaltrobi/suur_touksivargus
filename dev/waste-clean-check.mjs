// B2111: the honest road of the waste firm outside its missions, on a real page: the tab „Jaam“ with its line, the plant one walks into, its
// machines moved with E, the desk, the boiler, another town, whoever is at the door with a warning, and what each end leaves in the yard by day
// and by night. The missions themselves: dev/mission.mjs, and the whole road to every end: tests/waste-clean-missions.test.mjs.
//   node dev/waste-clean-check.mjs --url http://127.0.0.1:8676 [--shots dir] [--phone] [--only plant|tab|ends]
// The server: DEBUG=1 and databases of its own.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {inYard} from '../public/waste-firm-places.js'
import {at,sites} from '../public/waste-story-places.js'
import {slots,belt,desk} from '../public/waste-plant-rules.js'
import {fresh,order} from '../public/waste-clean-rules.js'
import * as R from '../public/waste-firm-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8676'},shots:{type:'string'},phone:{type:'boolean'},only:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],ok=(what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+what+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(what)}
const {browser}=await launch(),tag=Date.now().toString(36).slice(-4),size=o.phone?[390,844]:[1200,720]
const {page,errors}=await open({newPage:async a=>(await browser.newContext(o.phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari'+tag)
page.on('pageerror',e=>errors.push(e.stack||e.message))
let n=0;const shot=async name=>{if(o.shots)await page.screenshot({path:o.shots+'/'+(o.phone?'t':'k')+String(++n).padStart(2,'0')+'-'+name+'.jpg',type:'jpeg',quality:90})}
const until=async(e,ms=9000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e))return true;await sleep(120)}return false}
const go=async(q,to)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[q.x,q.z]);await sleep(400);await until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,120e3);await sleep(2500);await face(q,to)}
const face=(q,to)=>page.evaluate(a=>{g.p.a=a},Math.atan2(-(to.x-q.x),-(to.z-q.z))).then(()=>sleep(700))
const prompt=()=>page.evaluate(()=>{g.G.promptAt=0;g.runPrompt();return g.G.action?.label||''}),use=async()=>{await page.evaluate(()=>g.G.action?.fn());await sleep(900)}
const menu=()=>page.evaluate(()=>document.querySelector('#askMenu:not([hidden])')?.innerText||'')
const press=t=>page.evaluate(t=>{const b=[...document.querySelectorAll('#askMenu:not([hidden]) li button')].find(b=>b.innerText.includes(t));b?.click();return !!b},t)
const tap=t=>page.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.includes(t));b?.click();return !!b},t)
const five=['raskekast','kotlet','juubel','kviitung','talgud'],base={kapp:'saasele',raamat:'saasele',peatus:'ise',toost:'vait',koht:'leiavad',virve:'jaab',kasi:'tass'}
const good={hind:'aus',lubadus:'tosi',linn:'terve',villem:'tee',lugu:'tosi',aeg:'hoiata',streik:'ise',abi:'kool',pidu:'rahvas'},power={...good,hind:'alla',lubadus:'koik',villem:'palka',lugu:'luik',aeg:'koik',streik:'murdjad',abi:'oma',pidu:'saast'}
const state=async(done,chose,aus,ring)=>{await page.evaluate(q=>test.wasteStory.set(q),{ring,done:[...five,...done],chose:{...base,...chose},aus:{...fresh(Date.now()),next:Date.now()+9e8,...aus}});await sleep(800)}
const tab=async name=>{await page.evaluate(()=>test.wasteFirm.show('jaam'));await sleep(1300);await shot(name);const t=await page.evaluate(()=>document.body.innerText);if(/\b(false|undefined|NaN)\b/.test(t))ok(name+' has only words',false,t.match(/.{0,40}\b(false|undefined|NaN)\b.{0,40}/)?.[0]);return t}
const shut=()=>page.evaluate(()=>g.phoneApp.close?.(false)).then(()=>sleep(500)),part=k=>!o.only||o.only===k
try{
  await page.evaluate(async()=>{window.g=await import('./game.js');const M=await import('./mission.js');setInterval(()=>{M.now.debug=false},50);const {earn}=await import('./earn.js')
    for(let i=0;i<20;i++){earn(g.stats,900,'game');await new Promise(r=>setTimeout(r,110))}g.net.send({prygi:{test:{rounds:2}}})});await sleep(400)
  const m=inYard(1,11);await go(m,inYard(2,-10));await page.evaluate(async()=>{const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('s')},300)});await sleep(900) // the scenes of the main story
  await page.evaluate(()=>test.wasteFirm.load(true));await until(`!!test.wasteFirm.skill`)
  await page.evaluate(p=>test.wasteFirm.send('found',{name:'Puhas Hoov',colour:3,sign:'kass',price:p}),R.R.price);ok('the firm is founded',await until(`!!test.wasteFirm.live()`))
  await state([],{},{},true);await press('Hiljem');ok('the honest road is offered',await page.evaluate(async()=>(await import('./missions.js')).own.open('hange')),await page.evaluate(()=>test.wasteStory.view))
  await state(['hange'],{hind:'aus',lubadus:'tosi',linn:'pool'},{city:'pool'})
  if(part('tab')){
    let t=await tab('jaam');ok('the tab has the city and the line',/Pool linna/.test(t)&&/1\. Käed/.test(t)&&/Lint käima/.test(t),t.slice(0,600))
    ok('a machine is pressed forward',await tap('2. Õhk')&&await until(`test.wasteClean.line[0]==='ohk'`,3000));await sleep(400);await shot('jaam-rida')
    ok('no boiler for whose till is empty',await tap('Osta katel')&&await until(`/Kassas ei jätku/.test(document.body.innerText)`,4000)&&await page.evaluate(()=>!test.wasteStory.view.aus.sells));await sleep(700);await tab('jaam-katel')
    await state(['hange','oovalve','ajaleht','plaan'],{...good},{city:'terve',boiler:true});t=await tab('jaam-linnad');ok('other towns are open',/Teised linnad/.test(t)&&/Paide/.test(t),t.slice(-600))
    ok('half and half in Paide',await tap('Tehke kohalikega pooleks')&&await until(`test.wasteStory.view.aus.towns.paide==='koos'`));await sleep(700);await shot('jaam-paide')
    ok('a warning is said first',await tap('Küsi vähem, kuni')&&await until(`/Tee ikka/.test(document.body.innerText)`,3000)&&await page.evaluate(()=>!test.wasteStory.view.aus.towns.rakvere));await shot('jaam-hoiatus');await shut()
    await state(['hange','oovalve'],{...good},{city:'terve',event:{id:'rehvid',at:Date.now()}});ok('the rival is at the door by himself',await until(`!!document.querySelector('#askMenu:not([hidden])')`,30e3),await page.evaluate(()=>test.wasteStory.view.aus));await shot('uks')
    ok('what is warned of asks once more',await press('Lase Luigel')&&await sleep(500).then(()=>until(`/kaks/.test(document.querySelector('#askMenu:not([hidden])')?.innerText||'')`,3000)),await menu());await shot('uks-hoiatus')
    await press('Mõtlen veel');await sleep(500);ok('one may think again',await press('Laena pump')&&await until(`!test.wasteStory.view.aus.event`),await menu());await sleep(600)
  }
  if(part('plant')){
    await state(['hange'],{hind:'aus',lubadus:'tosi',linn:'pool'},{city:'pool',boiler:true});await page.evaluate(()=>{test.wasteClean.line=null})
    await go(at('jaam',-2,23),sites.jaam);ok('the plant stands there',await until(`!!test.wastePlant.on`,20e3));await sleep(1500);await shot('jaam-ees')
    const at0=at('jaam',0,6.4);await go(at0,at('jaam',0,belt.v));await shot('jaam-sees')
    for(const [i,name] of [[3,'Sõel'],[0,'Käed']]){const q=at('jaam',slots[i],belt.v+2.6);await go(q,at('jaam',slots[i],belt.v));const e=await prompt();ok('E at '+name,e.startsWith(name),e);await shot('masin-'+i);if(i===3){await use();await sleep(1400);ok('it goes one place forward',await page.evaluate(()=>test.wastePlant.order()[2]==='soel'),await page.evaluate(()=>test.wastePlant.order()));await shot('masin-liikus')}}
    const d=at('jaam',desk.u,desk.v+1);await go(d,at('jaam',desk.u,desk.v));const e=await prompt();ok('E at the desk',e==='Lindi pult',e);await use();await shot('pult');ok('the load is said',/Täna:/.test(await menu()),await menu())
    ok('the belt starts',await press('soe')&&await until(`!!test.wasteStory.view.aus.order`),await menu());await sleep(900);await go(at0,at('jaam',1,belt.v));await shot('lint-kaib');await sleep(1700);await shot('lint-kaib2')
    await go(at('jaam',-5,.6),at('jaam',-8.4,belt.v));await shot('lint-kaed');await go(at('jaam',9.5,3.4),at('jaam',4,belt.v));await shot('lint-lopp')
    await page.evaluate(()=>debug.lock.minutes=23*60);await sleep(2500);await go(at('jaam',-3,21),sites.jaam);await shot('jaam-oosel');await page.evaluate(()=>debug.lock.minutes=13*60)
  }
  if(part('ends')){
    for(const [ots,chose,aus,word] of [['aukodanik',good,{},/Aukodanik/i],['kuningas',power,{},/kuningas/i],['labidas',power,{fallen:true},/labida/i]]){
      await state([...order,'viimane'],{...chose,ots},{city:'terve',boiler:true,works:4,...aus});const t=await tab('lopp-'+ots);ok('the end '+ots+' is in the page',word.test(t),t.slice(0,300));await shut()
      const q=inYard(-1,24);await go(q,inYard(0,8));await sleep(900);await shot('ou-'+ots);const [c,to]=({aukodanik:[[-9,6.6],[-10.4,12.4]],kuningas:[[-1.4,-1.4],[-4,-12]],labidas:[[-5.4,-6.6],[-6.9,-10.3]]})[ots].map(l=>inYard(...l));await go(c,to);await shot('ou-lahedalt-'+ots)
      await page.evaluate(()=>debug.lock.minutes=23*60);await sleep(2500);await shot('ou-oosel-'+ots);await page.evaluate(()=>debug.lock.minutes=13*60);await sleep(600)
      for(const who of await page.evaluate(()=>[...test.wasteStoryStreet.people.keys()])){const to=await page.evaluate(w=>test.wasteStoryStreet.spots[w]?.at,who);if(!to)continue;const by={x:to.x+1.2,z:to.z+.8};await go(by,to);const e=await prompt();ok(ots+': '+who+' has a word',/^Räägi · /.test(e),e);if(/^Räägi/.test(e)){await use();await press('Mis veel');await sleep(700);await shot(ots+'-'+who);await press('Selge');await sleep(300);await page.evaluate(()=>{document.querySelector('#askMenu:not([hidden]) .x,#askMenu:not([hidden]) [aria-label="Sulge"]')?.click()})}}
    }
  }
}catch(e){bad.push(e.message);console.log('  VIGA '+e.stack)}
await browser.close()
const real=errors.filter(e=>!/404|Failed to load/.test(e));if(real.length)console.log('page errors:\n'+[...new Set(real)].join('\n'))
console.log(bad.length||real.length?'VIGU '+(bad.length+real.length):'KORRAS');process.exit(bad.length||real.length?1:0)
