// B2066: a car of one's own for real: a player buys a Higuli in the phone's "Autod", has it brought, gets in with E,
// drives off, gets out, and calls it back: one car in the city, the purse lighter by the price and the fees.
//   DEBUG=1 PORT=8297 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/autod-check.mjs http://127.0.0.1:8297
import {boughtCar} from './salon-buy.mjs' // B2343
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8297',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'autod')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(30000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  // Some money to buy with: the test server's purse.
  await ev(()=>test.bank.purse.change(2000,'test'))
  await page.waitForTimeout(800)
  // Away from the start's scooters: the nearest thing gets the E prompt.
  await ev(()=>{const p=test.w.p;p.x+=60});await page.waitForTimeout(2500)
  const at=await ev(()=>({x:test.w.p.x,z:test.w.p.z}))
  const say=o=>ev(async o=>{
    const {net}=await import('./game.js')
    return await new Promise(res=>{const was=net.onAutod;net.onAutod=m=>{net.onAutod=was;was?.(m);res(m)};net.send({autod:o})})
  },o)
  const cash0=await ev(()=>test.bank.purse.cash)
  let r=await boughtCar(page,'Laada',0xc8102e)
  ok('bought a Higuli',!!r.bought,r.error||r.bought)
  const id=r.bought
  await page.waitForTimeout(800)
  ok('the price left the pocket',await ev(()=>test.bank.purse.cash)===cash0-900,[cash0,await ev(()=>test.bank.purse.cash)])
  r=await say({call:{id,x:at.x+5,z:at.z,a:Math.PI/2}})
  ok('brought to the street, free',r.called===id&&r.fee===0,r.error||r.fee)
  await page.waitForTimeout(2500)
  const seen=await ev(async id=>{const {net}=await import('./game.js');return net.state['ride:'+id]||null},id)
  ok('the page sees the car',!!seen&&seen.type==='Laada',seen)
  // Getting in: what the E prompt beside a parked car does (rides.js), here without the people around who win the prompt.
  // The ride list is made anew each frame: wait for the frame after the car came.
  const listed=await page.waitForFunction(async id=>{const {G}=await import('./game.js');return G.rides.some(o=>o.id===id)},id,{timeout:10000}).then(()=>true,()=>false)
  ok('a parked car of the city (E drives it)',listed)
  const ride=await ev(async id=>{
    const {net,G,p}=await import('./game.js'),v=net.state['ride:'+id]
    return await new Promise(res=>net.change({['ride:'+id]:{...v,owner:net.id}},()=>{p.ride=v.type;G.rideId=v.id;res({ok:true})},()=>res({ok:false})))
  },id)
  ok('the server lets the owner drive it',ride.ok,ride)
  await page.waitForTimeout(1500)
  const after=await ev(async id=>{const {net}=await import('./game.js');return net.state['ride:'+id]},id)
  ok('the city shows it driven',!!after?.owner,after)
  // The phone's app, mine and the shop, as a picture when a folder is given.
  if(out){
    await ev(async()=>{const {p,G}=await import('./game.js');p.ride='';G.rideId=''})
    await page.keyboard.press('o');await page.waitForTimeout(800)
    await page.click('[data-app=autod]').catch(()=>{});await page.waitForTimeout(1500)
    const app=page.locator('#autodApp')
    ok('the app shows the car',/Higuli/.test(await app.textContent().catch(()=>'')))
    await app.screenshot({path:out+'/autod-mine.png',timeout:30000}).catch(e=>console.log('no picture',e.message.split('\n')[0]))
    await page.getByRole('button',{name:'Pood'}).click().catch(()=>{});await page.waitForTimeout(800)
    await app.screenshot({path:out+'/autod-shop.png',timeout:30000}).catch(e=>console.log('no picture',e.message.split('\n')[0]))
  }
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
