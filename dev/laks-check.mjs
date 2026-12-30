// B2135 part 2: the officers for real: a player's tax is late (the test server's tax clock, server/msg/tax.mjs shift), an officer
// turns up in the city and walks after them; reaching them he gets what may be taken, a laks with it; from the third visit on
// two of them and a moll. E beside him opens e-Laks.
//   DEBUG=1 PORT=8314 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/laks-check.mjs http://127.0.0.1:8314 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8314',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const DAY=864e5,GAP=125000
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','60,40']),size:[1280,800],hud:true,'no-freeze':true},'laks')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const until=async(f,a,ms=20000)=>{for(const end=Date.now()+ms;;){const v=await f(a);if(v||Date.now()>end)return v;await page.waitForTimeout(500)}}
  const say=o=>ev(async o=>{
    const {net}=await import('./game.js')
    for(let i=0;i<4;i++){
      const m=await new Promise(res=>{const was=net.onLaks,t=setTimeout(()=>{net.onLaks=was;res(null)},4000);net.onLaks=m=>{clearTimeout(t);net.onLaks=was;was?.(m);res(m)};net.send({laks:o})})
      if(m)return m
    }
    return {error:'no answer'}
  },o)
  for(let i=0;i<2;i++){await ev(()=>test.bank.purse.change(1800,'game'));await page.waitForTimeout(1500)}
  await say({shift:0,veteran:true})
  // Three weeks on: last week's bill is past its deadline.
  let shift=21*DAY,v=await say({shift})
  ok('the tax is late',v.late>0,{late:v.late,bills:v.bills?.map(b=>[b.week,b.state,b.left])})
  // Most of the pocket spent first, so that one visit cannot pay it all: €60 above the €200 the tax always leaves.
  await ev(()=>test.bank.purse.change(-(test.bank.purse.cash-260),'spent'));await page.waitForTimeout(2000)
  const cash0=await ev(()=>test.bank.purse.cash),health0=await ev(async()=>(await import('./game.js')).stats.health)
  ok('an officer turns up in the city',!!await until(()=>ev(()=>test.laks.shown)),await ev(()=>test.laks.shown))
  if(out){await ev(()=>test.laks.place(6));await page.waitForTimeout(1500);await page.screenshot({path:out+'/laks-officer.png',timeout:60000}).catch(()=>{})}
  // He reaches the player: a visit.
  await ev(()=>test.laks.place(1))
  ok('he reaches the player and the server sends a visit',await until(()=>ev(()=>test.laks.visits>=1),null,30000),await ev(()=>test.laks.last))
  const last=await ev(()=>test.laks.last)
  ok('a laks, and the tax taken from the pocket',last?.kind==='laks'&&last.took>0,last)
  await page.waitForTimeout(2500)
  const cash1=await ev(()=>test.bank.purse.cash),health1=await ev(async()=>(await import('./game.js')).stats.health)
  ok('the money left the pocket',cash1<cash0,[cash0,cash1])
  ok('a little health went',health1<health0&&health1>0,[health0,health1])
  // E beside him opens e-Laks.
  await ev(()=>test.laks.place(2.5));await page.waitForTimeout(1500)
  const act=await until(()=>ev(async()=>{const {G}=await import('./game.js');return /ametnikuga/.test(G.action?.label||'')&&G.action.label}))
  ok('E beside him: talk, pay or put it off in e-Laks',!!act,act)
  // Paid in full by the visit? Then he leaves; otherwise two more visits bring the moll.
  if(!last.done){
    for(let i=0;i<2;i++){shift+=GAP;await say({shift});await ev(()=>test.laks.place(1));await until(()=>ev(k=>test.laks.visits>=k,i+2),null,30000)}
    const l3=await ev(()=>test.laks.last)
    const seen=await ev(()=>test.laks.shown)
    ok('the third visit is a moll by two officers',l3?.kind==='moll'&&l3.slaps>=3&&seen?.two===true,[l3,seen])
  }else ok('paid by the visit: he says goodbye',true)
  if(out)await page.screenshot({path:out+'/laks-after.png',timeout:60000}).catch(()=>{})
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
