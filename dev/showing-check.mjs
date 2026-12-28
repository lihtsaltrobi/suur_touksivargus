// B2071: the viewing of every home for sale from start to end: agreed in the portal, the broker at the street door, in with E, a
// walk through all the rooms with the broker behind, no way to change anything, out through the door, nothing left over.
//   node dev/showing-check.mjs --url http://127.0.0.1:8700 [--only id,id] [--quick] [--shots dir] [--phone]
// --quick: six homes, with their street door; else all, of which every tenth waits for its street to be built.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {listings} from '../public/plugins/maakler/rules.js'
import {zones,zoneAt} from '../public/showing-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string',default:''},shots:{type:'string'},quick:{type:'boolean'},phone:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch(),bad=[]
const {page}=await open(browser,o.url,{size:o.phone?[390,844]:[1100,700],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'vaatamine')
await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100},200)})
const until=(fn,arg,ms=8000)=>page.waitForFunction(fn,arg,{timeout:ms,polling:100}).then(()=>true,()=>false)
const quick=['kristiine','rapla','kalamaja','penthouse','pikk','haapsalu'],list=listings.filter(l=>o.only?o.only.split(',').includes(l.id):!o.quick||quick.includes(l.id))
const spots=l=>zones(l).map((q,_,all)=>{let best=null;for(let i=1;i<10;i++)for(let j=1;j<10;j++){const x=q.x+(i/10-.5)*q.w,z=q.z+(j/10-.5)*q.d;if(zoneAt(all,x,z)===q){const s=Math.hypot(i-5,j-5);if(!best||s<best[2])best=[x,z,s]}}return best})
for(const [n,l] of list.entries()){
  const fail=s=>bad.push(l.id+': '+s),street=o.quick||o.only||n%10===0,t=Date.now()
  await page.evaluate(id=>test.showing.agree(id,0),l.id)
  if(!await until(id=>test.showing.booked?.id===id,l.id)){fail('no agreement');continue}
  await page.evaluate(([x,z])=>debug.teleport(x,z),[l.x,l.z]);await sleep(500)
  if(street){
    if(!await until(id=>debug.ready()&&!debug.landing&&test.estate.door(id)&&test.showing.waiting,l.id,60000)){fail('nobody waits at the door');continue}
    // The loading picture may come back for the last models.
    await sleep(1200);await until(()=>debug.ready()&&!debug.landing,null,30000)
    await page.evaluate(id=>{const d=test.estate.door(id),x=d.x+Math.sin(d.a)*.9,z=d.z+Math.cos(d.a)*.9;Object.assign(g.p,{x,z,a:d.a,y:g.town.height(x,z)});g.p.vy=0},l.id);await sleep(1300)
    if(o.shots){await page.evaluate(id=>{const d=test.estate.door(id);const x=d.x+Math.sin(d.a)*3.4,z=d.z+Math.cos(d.a)*3.4;Object.assign(g.p,{x,z,a:d.a,y:g.town.height(x,z)})},l.id);await sleep(900);await page.screenshot({path:o.shots+'/'+l.id+'-uks.png'});await page.evaluate(id=>{const d=test.estate.door(id);Object.assign(g.p,{x:d.x+Math.sin(d.a)*.9,z:d.z+Math.cos(d.a)*.9,a:d.a})},l.id);await sleep(700)}
    // Passers-by may push the player off the step: up to it again, as a player would.
    let label='';for(let i=0;i<5&&!/^Maakler ootab/.test(label);i++){if(i)await page.evaluate(id=>{const d=test.estate.door(id);Object.assign(g.p,{x:d.x+Math.sin(d.a)*.7,z:d.z+Math.cos(d.a)*.7,a:d.a})},l.id);await sleep(i?500:0);label=await page.evaluate(()=>g.G.action?.label||'')}
    if(!/^Maakler ootab/.test(label))fail('at the door E says „'+label+'“')
    await page.keyboard.press('e')
  }else{await until(()=>debug.ready()&&!debug.landing,null,60000);await page.evaluate(()=>test.showing.comeIn())}
  if(!await until(()=>test.showing.tour,null,9000)){fail('not let in: '+await page.evaluate(()=>document.querySelector('#toast')?.textContent));await page.evaluate(()=>{test.showing.callOff();if(g.w.game)test.exit()});await sleep(300);continue}
  await sleep(300)
  const before=await page.evaluate(()=>{g.w.game.current?.();return test.homelock.guest?.show===true});if(!before)fail('not a visitor')
  let k=0
  for(const s of spots(l)){
    await page.evaluate(([x,z])=>{g.w.warp(x,z,g.p.a)},s);await sleep(o.shots?1600:350);await page.evaluate(([x,z])=>{g.w.warp(x+.4,z,g.p.a)},s);await sleep(o.shots?900:150)
    await until(([x,z,kind])=>!test.showing.tour||!test.showing.tour.left.includes(kind),[...s.slice(0,2),zoneAt(zones(l),s[0],s[1]).kind],5000)
    if(o.shots&&k++<3)await page.screenshot({path:o.shots+'/'+l.id+'-'+k+'.png'})
  }
  const tour=await page.evaluate(()=>test.showing.tour);if(!tour)fail('thrown out');else{if(tour.left.length)fail('not told about '+tour.left);if(Math.abs(tour.x)>l.w/2||Math.abs(tour.z)>l.d/2)fail('the broker is outside the walls')}
  await page.keyboard.press('b');await sleep(150);if(await page.evaluate(()=>!!document.querySelector('.design:not([hidden])')))fail('the home can be designed')
  await page.evaluate(()=>test.exit());await sleep(250)
  const left=await page.evaluate(()=>({room:g.p.room,tour:!!test.showing.tour,booked:!!test.showing.booked,bubbles:document.querySelectorAll('.chatsBubble:not([hidden])').length,home:test.homelock.here}))
  if(left.room!=='city'||left.tour||left.booked||left.home)fail('left over '+JSON.stringify(left))
  if(street||bad.length)console.log(l.id,((Date.now()-t)/1000).toFixed(1)+' s')
}
await browser.close()
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS · '+list.length+' kodu');process.exit(bad.length?1:0)
