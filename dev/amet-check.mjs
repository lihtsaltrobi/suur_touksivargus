// B2135 part 3: the Amet's house for real: in at the door on Liivalaia, a number from the machine, called to a counter on the board,
// and the official there opens e-Laks.
//   DEBUG=1 PORT=8315 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/amet-check.mjs http://127.0.0.1:8315 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8315',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','1239,1036']),size:[1280,800],hud:true,'no-freeze':true},'amet')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  const until=async(f,a,ms=20000)=>{for(const end=Date.now()+ms;;){const v=await f(a);if(v||Date.now()>end)return v;await page.waitForTimeout(500)}}
  const label=()=>ev(async()=>{const {G}=await import('./game.js');return G.action?.label||''})
  // In by the door (as the marker does).
  await ev(async()=>{const {enter}=await import('./rooms.js'),{plugins}=await import('./game.js');enter(plugins.find(g=>g.id==='laksuamet'))})
  ok('inside the Amet',await until(()=>ev(()=>test.w.p.room==='laksuamet')),await ev(()=>test.w.p.room))
  await ev(()=>{test.w.p.x=0;test.w.p.z=1.5;test.w.p.a=0});await page.waitForTimeout(2500)
  if(out)await page.screenshot({path:out+'/amet-hall.png',timeout:60000}).catch(()=>{})
  // At the machine.
  const {machine,counters}=await ev(async()=>{const m=await import('./amet-rules.js');return {machine:m.machine,counters:m.counters}})
  await ev(m=>{test.w.p.x=m.x;test.w.p.z=m.z+.8},machine)
  ok('E at the machine takes a number',/järjekorranumber/.test(await until(label)),await label())
  for(let i=0;i<3&&/järjekorranumber/.test(await label());i++){await page.keyboard.down('e');await page.waitForTimeout(250);await page.keyboard.up('e');await page.waitForTimeout(1200)}
  // Called after a little while: the board says which counter.
  const called=await until(async()=>{const t=await ev(()=>test.w.game?.tick?.()||'');return /mine lette (\d)/.test(t)&&t},null,30000)
  ok('the number is called to a counter',!!called,called)
  const n=Number(String(called).match(/lette (\d)/)?.[1]||0),c=counters.find(c=>c.n===n)
  // Before another counter: wait for your number.
  const other=counters.find(q=>q.n!==n)
  await ev(f=>{test.w.p.x=f.x;test.w.p.z=f.z},other.front);await page.waitForTimeout(1200)
  ok('another counter says wait',!!await until(async()=>/Räägi ametnikuga$/.test(await label())),await label())
  // At the right counter: E opens e-Laks.
  await ev(f=>{test.w.p.x=f.x;test.w.p.z=f.z},c.front);await page.waitForTimeout(1200)
  ok('the called counter: talk to the official',!!await until(async()=>/Ametnik/.test(await label())),await label())
  for(let i=0;i<3;i++){await page.keyboard.down('e');await page.waitForTimeout(250);await page.keyboard.up('e');if(await until(()=>ev(()=>!!document.querySelector('#elaksApp')&&!document.querySelector('#elaksApp').hidden),null,3000))break}
  ok('e-Laks opens',await ev(()=>!!document.querySelector('#elaksApp')&&!document.querySelector('#elaksApp').hidden))
  await page.waitForTimeout(1500)
  if(out)await page.screenshot({path:out+'/amet-counter.png',timeout:60000}).catch(()=>{})
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
