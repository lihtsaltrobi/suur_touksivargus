// B2134: in every room with a clerk the player stands on the client's side of the desk and talks: whoever sits at that desk answers
// (the bubble is over that head, for every answer, the voice is theirs) and turns to the player, and nobody else in the room does.
//   node dev/desks-check.mjs --url http://127.0.0.1:8700 [--only maakler,pank] [--shots dir]
// The server: DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {shops} from '../public/shop-rules.js'
import {placeRoles} from '../public/staff-rules.js'
import {kind as jobs} from '../public/tookassa-rules.js'
import {seats} from '../public/plugins/maakler/office-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string',default:''},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch(),bad=[]
const {page}=await open(browser,o.url,{size:[1100,700],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'desks')
await page.evaluate(async()=>{window.g=await import('./game.js');window.__places=await import('./places.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100},200)})
// [name, how to get in, the clerks: where each is ({x,z}) or null for the only one, whom E must find]
const list=[['maakler',['plugin','maakler'],[seats.reception]],['boutique',['plugin','boutique'],[null]],
  ...shops.filter(s=>s.room).map(s=>['shop-'+s.id,['shop',s.id],[null]]),
  ...Object.keys(placeRoles).filter(k=>k!==jobs).map(k=>[k,['place',{id:990001,name:'Koht',kind:k,type:'Koht'}],[null]])]
const near=(a,b,r)=>a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<r
for(const [name,how,desks] of list){
  if(o.only&&!o.only.split(',').includes(name))continue
  await page.evaluate(([kind,q])=>{kind==='plugin'?test.enter(test.plugins.find(p=>p.id===q)):kind==='shop'?test.shops.visit(q):test.enter(__places.visit(q))},how)
  await page.waitForFunction(()=>test.staff.shown&&!test.loading.active,null,{timeout:15000}).catch(()=>{});await sleep(500)
  for(const desk of desks){
    const at=desk||await page.evaluate(()=>test.staff.shown?.staff)
    if(!at){bad.push(name+': nobody at the desk');continue}
    // The client's side: 1.9 m before the clerk's face and a step aside (so that a picture shows the clerk), looking at them.
    const a=desk?desk.a:null
    await page.evaluate(([at,a])=>{const x=a==null?at.x:at.x-Math.sin(a)*1.9-Math.cos(a)*.9,z=a==null?at.z+1.9:at.z-Math.cos(a)*1.9+Math.sin(a)*.9;g.w.warp(x,z,Math.atan2(x-at.x,z-at.z))},[at,a]);await sleep(400)
    const label=await page.evaluate(()=>g.G.action?.label||''),said=[]
    if(desk&&/^Räägi/.test(label))await page.keyboard.press('e');else await page.evaluate(()=>test.staff.shown.speak())
    await page.waitForFunction(()=>test.question.open,null,{timeout:9000}).catch(()=>{});await sleep(500)
    if(o.shots&&desk)await sleep(4000),await page.screenshot({path:o.shots+'/'+name+'.png'})
    for(let i=0;i<6;i++){
      const q=await page.evaluate(()=>test.question.open&&{title:test.question.open.title,text:test.question.open.text,who:test.question.open.who,bubble:test.question.open.bubble,n:test.question.open.answers.length,first:test.question.open.answers[0]})
      if(!q){if(!said.length)bad.push(name+': no talk ('+label+')');break}
      said.push(q.text.slice(0,30))
      if(!near(q.who,at,.9)||!q.bubble)bad.push(name+': „'+q.text.slice(0,40)+'“ is said at '+JSON.stringify(q.who)+', the desk is at '+at.x+','+at.z)
      if(!q.first.endsWith('?'))break
      await page.keyboard.press('1');await sleep(350)
      if(o.shots&&desk&&i===0){await sleep(500);await page.screenshot({path:o.shots+'/'+name+'-vastus.png'})}
    }
    console.log(name.padEnd(18),label.padEnd(30),said.length+' lines')
    await page.evaluate(()=>test.question.shut())
  }
  await page.evaluate(()=>test.exit());await sleep(250)
}
await browser.close()
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS');process.exit(bad.length?1:0)
