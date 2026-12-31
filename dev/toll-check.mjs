// B2135 part 4: the customs for real: a courier with a Tamsalu load at the Narva dealer is stopped by the customs officer; declared,
// the duty comes out of the sale; bluffed and seen through, the goods are taken and a fine paid.
//   DEBUG=1 PORT=8316 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/toll-check.mjs http://127.0.0.1:8316 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8316',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'toll')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const until=async(f,a,ms=20000)=>{for(const end=Date.now()+ms;;){const v=await f(a);if(v||Date.now()>end)return v;await page.waitForTimeout(500)}}
  for(let i=0;i<2;i++){await ev(()=>test.bank.purse.change(1500,'game'));await page.waitForTimeout(1200)}
  // A run to Narva whose start the customs check, one with a bluff seen through and one let through.
  const runs=await ev(async()=>{
    const t=await import('./toll-rules.js'),n=test.net?.now?.()||Date.now(),list={}
    for(let i=0;i<4000&&!(list.caught&&list.through);i++){const r={town:'Narva',start:n-60000-i*1000};if(!t.checked(r))continue;if(t.caught(r))list.caught??=r.start;else list.through??=r.start}
    return list
  })
  ok('runs the customs check',!!runs.caught&&!!runs.through,runs)
  const put=start=>ev(s=>{const q=test.smuggle.quote('noobid','Narva');const {dealer,...run}=q;test.smuggle.state.run={...run,start:s};test.smuggle.save()},start)
  const d=await ev(()=>test.smuggle.dealers.Narva)
  await ev(d=>{debug.teleport(d.x,d.z+2)},d)
  await page.waitForFunction(([x,z])=>test.town.current(x,z)?.built,[d.x,d.z],{timeout:120000}).catch(()=>{})
  const atDealer=async()=>{await ev(d=>{test.w.p.x=d.x;test.w.p.z=d.z+1.6},d);return until(()=>ev(async()=>{const {G}=await import('./game.js');return /Udu-Uuno/.test(G.action?.label||'')}))}
  // E, as keys.js does it with the action in front (a key between two slow frames can go by unseen).
  const press=async()=>{for(let i=0;i<3;i++){await ev(async()=>{const {G}=await import('./game.js');G.action?.fn()});if(await until(()=>ev(()=>/tollikontroll/.test(test.smuggle.line()||'')&&!!document.querySelector('dialog[open]')),null,3000))return}}
  const click=re=>ev(r=>{const b=[...document.querySelectorAll('button')].find(b=>new RegExp(r).test(b.innerText)&&b.offsetParent);b?.click();return !!b},re)
  // 1. Declared: the duty comes out of the sale.
  await put(runs.through)
  ok('E at the Narva dealer',!!await atDealer())
  await press()
  ok('stopped by the customs',/Molli pool, tollikontroll/.test(await ev(()=>test.smuggle.line())),await ev(()=>test.smuggle.line()))
  if(out)await page.screenshot({path:out+'/toll-stop.png',timeout:60000}).catch(()=>{})
  ok('declare',await click('^Deklareerin'))
  await page.waitForTimeout(1500);await click('Edasi diileri juurde');await page.waitForTimeout(2000)
  const last1=await ev(()=>test.smuggle.state.last)
  ok('declared: sold, with the duty taken',!!last1?.duty&&last1.paid>0&&!(await ev(()=>test.smuggle.state.run)),last1)
  // The dealer's answer is asked beside him in the world (hud.js askThere), not with buttons: walk off and back, as a player does.
  await ev(d=>{test.w.p.x=d.x+30;test.w.p.z=d.z+30},d);await page.waitForTimeout(2500)
  // 2. Bluffed, seen through: the goods are gone and a fine is paid.
  await put(runs.caught)
  const cash0=await ev(()=>test.bank.purse.cash)
  await page.waitForTimeout(1500);await atDealer();await page.waitForTimeout(1500);await press()
  ok('stopped again',!!await until(()=>ev(()=>/tollikontroll/.test(test.smuggle.line()||'')&&[...document.querySelectorAll('dialog[open] button')].some(b=>/Pole midagi/.test(b.innerText)))))
  ok('nothing to declare',await click('^Pole midagi deklareerida'))
  await page.waitForTimeout(1500)
  const last2=await ev(()=>test.smuggle.state.last),cash1=await ev(()=>test.bank.purse.cash)
  ok('seen through: goods taken, a fine paid',last2?.seized===true&&last2.paid===0&&last2.fine>0&&cash1<cash0&&!(await ev(()=>test.smuggle.state.run)),[last2,cash0,cash1])
  if(out)await page.screenshot({path:out+'/toll-seized.png',timeout:60000}).catch(()=>{})
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
