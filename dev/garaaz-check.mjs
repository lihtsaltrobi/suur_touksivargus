// B2073: the garage house for real: a player buys a car and a garage, drives the car to the gate at Vabaduse väljak,
// parks it with U, is in the garage room with the car in bay 1, and drives it out again to the gate.
//   DEBUG=1 PORT=8298 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/garaaz-check.mjs http://127.0.0.1:8298 [folder for pictures]
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8298',out='']=process.argv.slice(2)
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'garaaz')
  const ev=(f,a)=>page.evaluate(f,a)
  page.setDefaultTimeout(60000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  // One credit brings at most €2000 (MONEY_CREDIT_MAX): enough for a car and the smallest garage in two.
  for(let i=0;i<2;i++){await ev(()=>test.bank.purse.change(2000,'test'));await page.waitForTimeout(800)}
  const say=o=>ev(async o=>{
    const {net}=await import('./game.js')
    // The server answers at most one message in 300 ms (the app's own view on joining may be just before): ask again.
    for(let i=0;i<4;i++){
      const m=await new Promise(res=>{const was=net.onAutod,t=setTimeout(()=>{net.onAutod=was;res(null)},4000);net.onAutod=m=>{clearTimeout(t);net.onAutod=was;was?.(m);res(m)};net.send({autod:o})})
      if(m)return m
    }
    return {error:'no answer'}
  },o)
  const {gate}=await ev(async()=>({gate:(await import('./autod-rules.js')).gate}))
  // To the square, and wait for its tile.
  await ev(([x,z])=>{debug.teleport(x,z);test.w.p.x=x+8;test.w.p.z=z},[gate.x,gate.z])
  await page.waitForFunction(([x,z])=>test.town.current(x,z)?.built,[gate.x,gate.z],{timeout:120000})
  // The start may put the player back while the square loads: there again, and the server told where they are.
  await ev(([x,z])=>{test.w.p.x=x+8;test.w.p.z=z},[gate.x,gate.z]);await page.waitForTimeout(3000)
  console.log('player',await ev(()=>({x:test.w.p.x,z:test.w.p.z,room:test.w.p.room})))
  let r=await say({buy:{type:'Laada',color:0x0072ce}});const id=r.bought
  ok('bought a car',!!id,r.error)
  r=await say({garage:2});ok('bought a garage of 2',r.bays===2,r.error||r.bays)
  r=await say({call:{id,x:gate.x,z:gate.z,a:0}});ok('car brought to the gate',r.called===id,r.error)
  await page.waitForTimeout(1500)
  // Into the driving seat, as E beside it does.
  const inSeat=await ev(async id=>{
    const {net,G,p}=await import('./game.js'),v=net.state['ride:'+id]
    if(!v)return 'no car'
    return await new Promise(res=>net.change({['ride:'+id]:{...v,owner:net.id}},()=>{p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,speed:0});res('in')},()=>res('refused')))
  },id)
  ok('driving it',inSeat==='in',inSeat)
  await page.waitForTimeout(1500)
  // While driving the actions are one menu (actions.js "Sõiduki tegevused"); the gate's is the one in front: U.
  const act=()=>ev(async()=>{const {G}=await import('./game.js');return G.action&&{key:G.action.key,label:G.action.label}})
  ok('the gate asks U',await page.waitForFunction(async()=>{const {G}=await import('./game.js');return /garaaži/i.test(G.action?.label||'')},null,{timeout:8000}).then(()=>true,()=>false),await act())
  let inRoom=false
  for(let i=0;i<3&&!inRoom;i++){await page.keyboard.down('u');await page.waitForTimeout(250);await page.keyboard.up('u');inRoom=await page.waitForFunction(()=>test.w.p.room==='garaaz',null,{timeout:8000}).then(()=>true,()=>false)}
  ok('parked and in the garage room',inRoom,await ev(()=>({room:test.w.p.room,ride:test.w.p.ride})))
  const gone=await ev(async id=>{const {net}=await import('./game.js');return !net.rooms.city?.values?.['ride:'+id]},id)
  ok('the car left the city',gone)
  await page.waitForTimeout(2500)
  if(out)await page.screenshot({path:out+'/garaaz-room.png',timeout:60000}).catch(e=>console.log('no picture',e.message.split('\n')[0]))
  // Beside the car in bay 1, E drives it out.
  await ev(async()=>{const {bayAt}=await import('./autod-rules.js'),b=bayAt(0);test.w.p.x=b.x+2;test.w.p.z=b.z})
  await page.waitForTimeout(1200)
  ok('E beside it says drive out',await page.waitForFunction(async()=>{const {G}=await import('./game.js');return /Sõida välja/.test(G.action?.label||'')},null,{timeout:8000}).then(()=>true,()=>false),await act())
  // A key between two slow frames (SwiftShader) can go by unseen: press again, as a player would.
  let back=false
  for(let i=0;i<3&&!back;i++){await page.keyboard.down('e');await page.waitForTimeout(250);await page.keyboard.up('e');back=await page.waitForFunction(()=>test.w.p.room==='city',null,{timeout:6000}).then(()=>true,()=>false)}
  await page.waitForTimeout(2000)
  const s=await ev(async()=>{const {G,p}=await import('./game.js');return {room:p.room,ride:p.ride,id:G.rideId,x:p.x,z:p.z}})
  ok('out on the street, driving it',back&&s.ride==='Laada'&&s.id===id,s)
  ok('at the gate',Math.hypot(s.x-gate.x,s.z-gate.z)<3,[s.x,s.z])
  ok('no page errors',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
