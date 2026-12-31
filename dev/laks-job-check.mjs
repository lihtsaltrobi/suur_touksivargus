// B2135 part 5: the officer's job for real: a round from counter 4 of the Amet, the debtor found round Liivalaia, the laks given as the
// mark passes the middle, and the receipt paid back at counter 4.
//   DEBUG=1 PORT=8317 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/laks-job-check.mjs http://127.0.0.1:8317 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8317',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','1239,1036']),size:[1280,800],hud:true,'no-freeze':true},'laksjob')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const until=async(f,a,ms=20000)=>{for(const end=Date.now()+ms;;){const v=await f(a);if(v||Date.now()>end)return v;await page.waitForTimeout(400)}}
  const label=()=>ev(async()=>{const {G}=await import('./game.js');return G.action?.label||''})
  const act=()=>ev(async()=>{const {G}=await import('./game.js');G.action?.fn()})
  const enterAmet=()=>ev(async()=>{const {enter}=await import('./rooms.js'),{plugins}=await import('./game.js');enter(plugins.find(g=>g.id==='laksuamet'))})
  const c4=await ev(async()=>(await import('./amet-rules.js')).counters[3].front)
  // At counter 4: take a round.
  await enterAmet();await until(()=>ev(()=>test.w.p.room==='laksuamet'))
  await ev(f=>{test.w.p.x=f.x;test.w.p.z=f.z},c4)
  ok('counter 4 offers the job',!!await until(async()=>/Hakka ametnikuks/.test(await label())),await label())
  await act()
  const r=await until(()=>ev(()=>test.laksjob.round))
  ok('a round: a debtor to find',!!r?.spot,r&&{name:r.name,spot:r.spot})
  // Out and to the debtor.
  await ev(async()=>{const {exit}=await import('./rooms.js');exit()})
  await until(()=>ev(()=>test.w.p.room==='city'))
  await ev(s=>{debug.teleport(s.x,s.z+1.6);test.w.p.x=s.x;test.w.p.z=s.z+1.6},r.spot)
  await page.waitForFunction(([x,z])=>test.town.current(x,z)?.built,[r.spot.x,r.spot.z],{timeout:120000}).catch(()=>{})
  await ev(s=>{test.w.p.x=s.x;test.w.p.z=s.z+1.6},r.spot)
  ok('beside the debtor: talk',!!await until(async()=>/Räägi võlglasega/.test(await label()),null,30000),await label())
  await act()
  ok('the swing shows',!!await until(async()=>/LAKS!/.test(await label())),await label())
  if(out){await page.waitForTimeout(800);await page.screenshot({path:out+'/laks-job.png',timeout:60000}).catch(()=>{})}
  // E as the mark passes the middle (looked at in the page, pressed in the same frame).
  const hitAt=await ev(async()=>{const {hit}=await import('./laks-job-rules.js'),{G}=await import('./game.js');const r=test.laksjob.round
    for(let i=0;i<400;i++){if(hit(performance.now()-r.swing)==='laks'){G.action?.fn();return true}await new Promise(f=>setTimeout(f,5))}return false})
  ok('the laks lands',hitAt&&(await until(()=>ev(()=>test.laksjob.round?.step==='back'))),await ev(()=>test.laksjob.round))
  // Back to counter 4 with the receipt.
  const cash0=await ev(()=>test.bank.purse.cash)
  await enterAmet();await until(()=>ev(()=>test.w.p.room==='laksuamet'))
  await ev(f=>{test.w.p.x=f.x;test.w.p.z=f.z},c4)
  ok('counter 4 takes the receipt',!!await until(async()=>/Anna kviitung/.test(await label())),await label())
  await act();await page.waitForTimeout(2500)
  const cash1=await ev(()=>test.bank.purse.cash),done=await ev(()=>test.laksjob.done)
  ok('paid for the receipt',done===1&&cash1>cash0&&!(await ev(()=>test.laksjob.round)),[cash0,cash1,done])
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
