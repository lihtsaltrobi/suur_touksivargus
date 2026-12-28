// B2039: a card payment for real: a player opens an account at Kalev on Vabaduse väljak, puts cash in, and buys at
// Kalamaja Kribu-Krabu by card: the pocket stays, the account pays, the receipt says 💳 and the statement "Kaardimakse".
//   DEBUG=1 PORT=8296 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/card-check.mjs http://127.0.0.1:8296 [folder for pictures]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8296',out='.debug/card']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'card')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(20000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const kalev=await ev(async()=>{const {banks}=await import('./bank-rules.js');const b=banks.find(b=>b.id==='kalev');return [b.x,b.z]})
  // At the branch's door: the server checks the player stands within a few metres of it.
  await ev(([x,z])=>debug.teleport(x,z),kalev);await page.waitForTimeout(1000)
  await ev(([x,z])=>{const p=test.w.p;p.x=x;p.z=z},kalev);await page.waitForTimeout(3000)
  console.log('kalev',kalev,'player',await ev(()=>({x:test.w.p.x,z:test.w.p.z,room:test.w.p.room})))
  let r=await ev(()=>test.bank.purse.bank({choose:'kalev'}))
  ok('an account at Kalev',r.ok,r.text)
  r=await ev(()=>test.bank.purse.bank({deposit:200}))
  ok('200 € into it',r.ok,r.text)
  await page.waitForTimeout(500)
  const before=await ev(()=>({cash:test.bank.purse.cash,balance:test.bank.purse.account().balance}))
  const buy=await ev(()=>test.shops.order('kribu','kilusai'))
  ok('bought by card',buy.ok&&/💳/.test(buy.text),buy.text)
  await page.waitForTimeout(1500)
  const after=await ev(()=>({cash:test.bank.purse.cash,balance:test.bank.purse.account().balance,pending:test.bank.purse.pending,last:test.bank.purse.account().log.at(-1)}))
  ok('the pocket stays',after.cash===before.cash,[before.cash,after.cash])
  ok('the account paid and the server agreed',after.balance<before.balance&&after.pending===0,[before.balance,after.balance])
  ok('the statement says card',after.last?.k==='card',after.last)
  // Cash chosen: the pocket pays.
  await ev(async()=>{const m=await import('./pay-rules.js');m.setPayWay('cash')})
  const c0=await ev(()=>test.bank.purse.cash),cashBuy=await ev(()=>test.shops.order('kribu','piim'))
  await page.waitForTimeout(1000)
  ok('with cash chosen the pocket pays',cashBuy.ok&&!/💳/.test(cashBuy.text)&&(await ev(()=>test.bank.purse.cash))<c0,cashBuy.text)
  await ev(async()=>{const m=await import('./pay-rules.js');m.setPayWay('card')})
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
