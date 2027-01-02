// B2411: plays the picture book of known places: with keys and the mouse, and with a finger on an upright phone. A picture taken, one refused behind a
// house, one too far off, one in which it is not; the name on arrival; the book; the map. Saves pictures. Needs a DEBUG=1 server with a fresh database.
//   node dev/sights-play.mjs --url http://127.0.0.1:8689 [--shots .debug/play] [--only keys,touch]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8689'},shots:{type:'string',default:'.debug/play'},only:{type:'string'},renderer:{type:'string'}}})
mkdirSync(o.shots,{recursive:true});const {browser}=await launch(),bad=[],ok=(what,yes,seen)=>{console.log((yes?'✓ ':'✗ ')+what+(seen===undefined?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(what)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
for(const way of ['keys','touch']){
  if(o.only&&!o.only.split(',').includes(way))continue
  const touch=way==='touch',context=touch?await browser.newContext({viewport:{width:412,height:892},hasTouch:true,isMobile:true,deviceScaleFactor:2}):null
  const {page,errors}=await open(touch?{newPage:()=>context.newPage()}:browser,o.url,{size:touch?[412,892]:[1280,720],season:'summer',time:'13:00',weather:'clear',renderer:o.renderer,'no-freeze':true,hud:true},way)
  const shot=n=>page.screenshot({path:o.shots+'/'+way+'-'+n+'.jpg',type:'jpeg',quality:86}),press=async s=>{const l=page.locator(s).first();await (touch?l.tap():l.click());await sleep(500)}
  await page.evaluate(async()=>{
    window.g=await import('./game.js');window.sleep=ms=>new Promise(r=>setTimeout(r,ms))
    window.stand=async(x,z)=>{debug.teleport(x,z);for(let i=0;i<320;i++){await sleep(250);try{if(window.__cut?.active())window.__cut.stop()}catch{};if(debug.ready()&&!debug.landing&&!test.loading?.active)break}await sleep(600)}
    window.aim=async id=>{const s=test.sights.list.find(s=>s.id===id);for(let i=0;i<16;i++){const c=test.sights.eye(),y=(g.floor(s.x,s.z)||0)+s.h/2;g.p.a=Math.atan2(g.p.x-s.x,g.p.z-s.z);g.G.pitch-=(Math.atan2(y-c.y,Math.hypot(s.x-c.x,s.z-c.z))-Math.asin(c.fy))*.8;await sleep(90)}await sleep(400);return test.sights.judged()}
  })
  const note=()=>page.evaluate(()=>document.getElementById('snapNote').textContent),has=id=>page.evaluate(id=>test.sights.state().has.has(id),id)
  const snap=async()=>{if(!touch&&await page.evaluate(()=>document.activeElement?.id==='shutter'))await page.keyboard.press('Enter');else await press('#shutter');await sleep(1500);return note()}
  const camera=async()=>{if(!await page.evaluate(()=>g.phoneApp.open)){if(touch)await page.evaluate(()=>g.phoneApp.toggle());else await page.keyboard.press('KeyO');await sleep(700)}if(await page.evaluate(()=>g.phoneApp.app!=='camera'))await press('#phoneApps [data-app=camera]')}
  await page.waitForFunction(()=>test.sights.state().known,null,{timeout:30000})
  // The name on arrival: at the foot of the tower.
  await page.evaluate(()=>stand(150,405));await page.evaluate(()=>test.sights.met.delete('hermann'));await page.waitForFunction(()=>test.sights.met.has('hermann'),null,{timeout:60000}).catch(()=>{})
  ok('the name of the place on first coming to it',await page.evaluate(()=>test.sights.met.has('hermann')),await page.evaluate(()=>document.querySelector('#area').innerText));await sleep(700);await shot('name')
  // Taken.
  await page.evaluate(()=>stand(171.4,484.4));await camera();ok('in the picture',!(await page.evaluate(()=>aim('hermann'))).find(([k])=>k==='hermann')?.[1]);await shot('aimed')
  let said=await snap();await page.waitForFunction(()=>test.sights.state().has.has('hermann'),null,{timeout:8000}).catch(()=>{});ok('taken and counted',await has('hermann'),said);await shot('taken')
  // It is behind one's back.
  await page.evaluate(()=>{g.p.a+=Math.PI});await sleep(700);said=await snap();ok('with one\'s back to it nothing is said of it',!/hermann/i.test(said),said)
  // Behind a house: a street of the old town from where only roofs are between.
  let no=null;for(const [x,z] of [[520,60],[700,300],[560,-40],[760,60]]){await page.evaluate(([x,z])=>stand(x,z),[x,z]);await camera();no=(await page.evaluate(()=>aim('niguliste'))).find(([k])=>k==='niguliste')?.[1];if(no==='hidden')break}
  said=await snap();ok('behind a house it is refused',no==='hidden'&&!(await has('niguliste')),[no,said]);await shot('hidden')
  // Too far off.
  await page.evaluate(()=>stand(4088,-360));await camera();no=(await page.evaluate(()=>aim('laulukaar'))).find(([k])=>k==='laulukaar')?.[1];said=await snap();ok('too far off it is refused',['far','small'].includes(no)&&!(await has('laulukaar')),[no,said]);await shot('far')
  // Said by a page that lies: the server looks at where one is.
  await page.evaluate(()=>{g.net.send({nature:{o:'snap',ids:['kopu','oleviste']}})});await sleep(1200);ok('the server refuses a place one is not at',!(await has('kopu')))
  // The book.
  await press('#cameraApp button:has-text("Pildikogu")');await sleep(500);await shot('book');await press('.si-tile[data-key=Tallinn]');await shot('county');await press('.si-tile[data-key=hermann]');await shot('place')
  ok('the place has its line, one\'s picture and the way',await page.evaluate(()=>/Lipp tõuseb/.test(test.sightBook.text())&&/Juhata mind/.test(test.sightBook.text())&&!!document.querySelector('.si-pic.big img')))
  await press('#sightApp .ph-btn');ok('the way there',await page.evaluate(()=>g.w.trip.goal?.name==='Pikk Hermann'||JSON.stringify(g.w.trip.points||[]).includes('Hermann')))
  // The map.
  await page.evaluate(()=>{g.phoneApp.close()});await sleep(300);await page.evaluate(()=>stand(171.4,484.4))
  if(touch)await page.tap('#mapButton');else await page.keyboard.press('KeyM')
  await sleep(2500);if(!await page.evaluate(()=>document.getElementById('atlas').open))await page.evaluate(()=>test.atlas?.())
  for(const [n,z] of [['street',1.2],['town',.25],['country',.0035]]){await page.evaluate(z=>g.w.map.view(400,200,z),z);await sleep(3500);await shot('map-'+n)}
  ok('no page error',!errors.length,errors.slice(0,3));await page.close()
}
await browser.close();console.log(bad.length?'VIGU '+bad.length+'\n'+bad.join('\n'):'KORRAS');process.exit(bad.length?1:0)
