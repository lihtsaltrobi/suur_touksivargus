// B2135: e-Laks for real: a player earns, the week ends (the test server's tax clock, server/msg/tax.mjs shift), the declaration
// waits filled in with the real sum in the phone, is handed in and paid from the pocket, and the money left the purse.
//   DEBUG=1 PORT=8313 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/elaks-check.mjs http://127.0.0.1:8313 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8313',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const WEEK=7*864e5
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'elaks')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const say=o=>ev(async o=>{
    const {net}=await import('./game.js')
    for(let i=0;i<4;i++){
      const m=await new Promise(res=>{const was=net.onLaks,t=setTimeout(()=>{net.onLaks=was;res(null)},4000);net.onLaks=m=>{clearTimeout(t);net.onLaks=was;was?.(m);res(m)};net.send({laks:o})})
      if(m)return m
    }
    return {error:'no answer'}
  },o)
  // Earnings of this week (a game's pay, as earn() sends it), in two: one credit brings at most €2000.
  for(let i=0;i<2;i++){await ev(()=>test.bank.purse.change(1500,'game'));await page.waitForTimeout(1500)}
  let v=await say({shift:0,veteran:true})
  ok('this week\'s earnings are counted',v.running>=3000,v.running)
  // A week on: the bill is there, filled in with the real sum.
  v=await say({shift:WEEK})
  const b=v.bills?.find(b=>b.state==='open')
  ok('a bill to hand in, with the real earnings',!!b&&b.income>=3000,v.bills)
  // In the phone: e-Laks shows it.
  await ev(async()=>{const {phoneApp}=await import('./game.js');if(!phoneApp.open)phoneApp.toggle();phoneApp.use('elaks')})
  await page.waitForSelector('#elaksApp .ph-card',{timeout:20000}).catch(()=>{})
  const txt=await ev(()=>document.querySelector('#elaksApp')?.innerText||'')
  ok('the app shows the declaration',/Esita/.test(txt)&&/Teenisid päriselt/.test(txt),txt.slice(0,200))
  if(out)await page.screenshot({path:out+'/elaks-declaration.png',timeout:60000}).catch(e=>console.log('no picture',e.message.split('\n')[0]))
  // Hand it in with the button, then pay from the pocket.
  await ev(()=>{const b=[...document.querySelectorAll('#elaksApp button')].find(b=>/^Esita/.test(b.innerText));b?.click()})
  const filed=await page.waitForFunction(()=>/Tasuda/.test(document.querySelector('#elaksApp')?.innerText||''),null,{timeout:15000}).then(()=>true,()=>false)
  ok('handed in: the sum to pay is shown',filed,(await ev(()=>document.querySelector('#elaksApp')?.innerText||'')).slice(0,200))
  const cash0=await ev(()=>test.bank.purse.cash)
  // From the pocket: the way is the one the shops use (pay-rules.js); the second button says the other way.
  const way=await ev(async()=>(await import('./pay-rules.js')).payWay())
  if(way==='card')await ev(()=>{const t=[...document.querySelectorAll('#elaksApp button')].find(b=>/Maksan sularahas/.test(b.innerText));t?.click()})
  await page.waitForTimeout(800)
  ok('the way to pay can be changed in the app',await ev(async()=>(await import('./pay-rules.js')).payWay())==='cash',way)
  await ev(()=>{const b=[...document.querySelectorAll('#elaksApp button')].find(b=>/^Maksa ·/.test(b.innerText));b?.click()})
  const paid=await page.waitForFunction(()=>/Kõik on tasutud/.test(document.querySelector('#elaksApp')?.innerText||''),null,{timeout:40000}).then(()=>true,()=>false)
  await page.waitForTimeout(2000) // the server tells the purse its new sum itself
  const cash1=await ev(()=>test.bank.purse.cash)
  ok('paid: all paid, the tax left the pocket',paid&&cash1<cash0,[cash0,cash1,b?.owed])
  if(out)await page.screenshot({path:out+'/elaks-paid.png',timeout:60000}).catch(()=>{})
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
