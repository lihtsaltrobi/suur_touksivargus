// B2074: a luxury home played with real keys, about a minute: shown by the broker and bought, up its stairs, out onto the terrace and into
// the pool, a car driven to its garage and out again, the car moved from the phone, a friend let in who sees the same.
//   MONEY_CREDIT_MAX=100000 MONEY_EARN_BURST=100000 DEBUG=1 PORT=8700 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/luxury-check.mjs --url http://127.0.0.1:8700 [--home tormilind|pilvepiir|katlamaja|klindimaja|paadimaja|kiviait|mannimaja] [--shots dir] [--renderer webgl|webgpu] [--phone]
import {boughtCar} from './salon-buy.mjs' // B2343
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {homes,toWorld} from '../public/luxury-rules.js'
import {doorOfHouse} from '../public/luxury-room.js'
import {furnishedHouse} from '../public/luxury-homes.js'
import {wayThrough} from './house-walk.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},home:{type:'string',default:'tormilind'},shots:{type:'string'},renderer:{type:'string'},phone:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],h=homes[o.home],t0=Date.now(),{browser}=await launch({webgpu:o.renderer==='webgpu'})
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+((Date.now()-t0)/1000).toFixed(0)+' s '+name+(yes||seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name);return yes}
// Where one goes in the house's own metres: {x, z, y}; the ways there go round the furniture (house-walk.mjs).
const items=furnishedHouse(h.id).items,T=h.tests,spot=([x,z],y=0)=>({x,z,y}),top=h.floors.at(-1).y
const pool=h.pools.find(p=>Math.abs(T.water[0]-p.x)<p.w/2&&Math.abs(T.water[1]-p.z)<p.d/2).y
const goal={hall:spot(T.hall,h.floors[T.hallFloor||0].y),up:spot(T.up,top),edge:spot(T.edge,h.floors.map(f=>f.y).sort((a,b)=>Math.abs(a-pool)-Math.abs(b-pool))[0]),water:T.water}
async function join(name,size=[1100,700]){
  const touch=size[0]<900,{page,errors}=await open(touch?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...o.renderer?{renderer:o.renderer}:{}},name)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.L=await import('./luxury-rules.js');window.O=await import('./luxury-room.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&test.bank.purse.ready,null,{timeout:60000})
  page.errors=errors
  page.until=(f,a,ms=9000)=>page.waitForFunction(f,a,{timeout:ms,polling:60}).then(()=>true,()=>false)
  page.at=()=>page.evaluate(id=>{const h=L.homes[id],q=L.toHome(h,g.p.x,g.p.z,{});return {x:+q.x.toFixed(2),z:+q.z.toFixed(2),y:+(g.p.y-h.at.y).toFixed(2),room:g.p.room,said:g.G.action?.label||''}},h.id)
  page.tap=async(key,want,ms=6000)=>{const seen=!want||await page.until(w=>new RegExp(w).test(g.G.action?.label||''),want,ms);if(seen){await page.keyboard.down(key);await sleep(120);await page.keyboard.up(key)}return seen}
  // Walks there with W held, as a player does who looks where they go.
  page.walk=async(x,z,ms=6000)=>{ // looks there anew in every picture, so that it does not cut a corner
    const there=page.evaluate(([id,x,z,ms])=>new Promise(done=>{
      const h=L.homes[id],u=L.toWorld(h,x,z,{}),end=performance.now()+ms;let was=1e9
      const f=()=>{const dx=u.x-g.p.x,dz=u.z-g.p.z,d=Math.hypot(dx,dz);if(d<.12||d<.35&&d>was||performance.now()>end)return done(d);was=d;g.p.a=Math.atan2(-dx,-dz);g.G.pitch=.12;requestAnimationFrame(f)};f()
    }),[h.id,x,z,ms])
    await page.keyboard.down('KeyW');const d=await there;await page.keyboard.up('KeyW');return d<=.35
  }
  page.goTo=async(to,cars=[])=>{const s=await page.at(),way=wayThrough(h,items,s,to,cars,.45)||wayThrough(h,items,s,to,cars,.39)||wayThrough(h,items,s,to,cars);if(!way)return false;for(const q of way.slice(1))if(!await page.walk(q.x,q.z))return false;return true}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+h.id+'-'+n+'.png'})
  page.door=async()=>{
    const d=doorOfHouse(h);await page.evaluate(([x,z])=>debug.teleport(x,z),[d.x,d.z])
    await page.until(id=>debug.ready()&&!debug.landing&&test.estate.door(id)&&test.luxury.sites.get(id)?.rooms!==undefined,h.id,60000)
    for(let i=0;i<4;i++){await page.evaluate(([x,z,a])=>Object.assign(g.p,{x:x+Math.sin(a)*1.1,z:z+Math.cos(a)*1.1,a,y:g.town.height(x+Math.sin(a)*1.1,z+Math.cos(a)*1.1)}),[d.x,d.z,d.a]);await sleep(400);if((await page.at()).said)break}
  }
  page.setDefaultTimeout(20000);return page
}
try{
  const a=await join('Ostja',o.phone?[844,390]:[1100,700]);await a.evaluate(()=>test.bank.purse.change(80000,'test'))
  // ---- Shown and bought.
  await a.evaluate(id=>test.showing.agree(id,0),h.id);await a.door()
  ok('the broker waits at the door',await a.until(()=>/^Maakler ootab/.test(g.G.action?.label||''),null,15000),await a.at());await a.shot('uks')
  for(let i=0;i<4&&!await a.until(()=>g.p.room==='maakler'&&test.showing.tour,null,i?2500:50);i++)await a.tap('KeyE','^Maakler ootab') // a key between two slow pictures goes by unseen
  ok('let in',await a.until(()=>g.p.room==='maakler'&&test.showing.tour),await a.at())
  await a.goTo(goal.hall);await sleep(500)
  const tour=await a.evaluate(()=>({...test.showing.tour}));ok('the broker stands inside the house',Math.abs(tour.x)<h.half.w&&Math.abs(tour.z)<h.half.d,tour);await a.shot('maakler')
  await a.goTo(goal.up);ok('the broker comes up the stairs too',await a.until(y=>Math.abs((test.showing.tour?.y??-9)-y)<.1,top,45000),await a.evaluate(()=>test.showing.tour));await a.evaluate(id=>{const t=test.showing.tour,u=L.toWorld(L.homes[id],t.x,t.z,{});g.p.a=Math.atan2(g.p.x-u.x,g.p.z-u.z)+.3;g.G.pitch=.12},h.id);await sleep(500);await a.shot('maakler-yleval')
  const cash=await a.evaluate(()=>g.stats.money);await a.evaluate(id=>test.estate.purchase(id),h.id)
  ok('bought',await a.until(id=>test.estate.owned().includes(id),h.id));ok('at home at once',await a.until(()=>g.p.room==='maakler'&&!test.showing.tour&&test.homelock.here),await a.at())
  await sleep(600);const paid=cash-await a.evaluate(()=>g.stats.money);ok('for the price in the list',paid===await a.evaluate(id=>test.estate.listings.find(l=>l.id===id).price,h.id),paid)
  await a.evaluate(()=>import('./plugins/home/index.js').then(m=>{window.home=m}))
  let full=await a.evaluate(()=>home.furnishing().layout.items.length);ok('furnished',full>80,full)
  // An armchair of one's own, from the entrance; the friend sees it later, so the server has it.
  await a.evaluate(([id,x,z,f])=>{const h=L.homes[id],u=L.toWorld(h,x,z,{});g.w.warp(u.x,u.z,h.at.a);if(f)g.p.y=h.at.y+h.floors[f].y+.09;g.G.pitch=.12},[h.id,...(T.chair||[h.spawn.x,h.spawn.z,0])]);await sleep(400)
  await a.keyboard.press('KeyB');await sleep(500);await a.keyboard.press('KeyF');await a.locator('#aptList button').filter({hasText:/^Tugitool/}).first().click({timeout:5000});await a.tap('KeyE','^Pane siia');await sleep(400);await a.keyboard.press('KeyB');await sleep(300)
  ok('an armchair put in',await a.evaluate(()=>home.furnishing().layout.items.length)===full+1);full++;Object.assign(items,await a.evaluate(()=>JSON.parse(JSON.stringify(home.furnishing().layout.items))))
  // ---- On foot: up the stairs, down again, out and into the water.
  let s;ok('up the stairs to the gallery',await a.goTo(goal.up),s=await a.at());ok('which is a floor higher',Math.abs(s.y-top)<.3,s);await a.evaluate(t=>{g.p.a=t},h.at.a+T.look);await sleep(400);await a.shot('galerii')
  const cut=await a.evaluate(()=>import('./unseen.js').then(m=>m.counts()));ok('the city outside is drawn as far as it is seen',cut.hidden+cut.fogged+cut.tiles>0,cut) // in a room it was drawn whole
  ok('down again and out',await a.goTo(goal.edge),await a.at());s=await a.at();ok('out on the terrace',Math.abs(s.y-goal.edge.y)<.2&&s.room==='maakler',s);await a.shot('terrass')
  await a.walk(...goal.water);await sleep(500);s=await a.at();ok('swimming',await a.evaluate(()=>!!g.p.swimming),s);await a.shot('bassein')
  await a.walk(goal.edge.x,goal.edge.z);s=await a.at();ok('and out of the water',Math.abs(s.y-goal.edge.y)<.2&&!await a.evaluate(()=>!!g.p.swimming),s)
  // ---- A car: to the gate, in with U, out with E beside it.
  const say=v=>a.evaluate(async v=>{for(let i=0;i<5;i++){const m=await new Promise(res=>{const was=g.net.onAutod,t=setTimeout(()=>{g.net.onAutod=was;res(null)},1500);g.net.onAutod=m=>{clearTimeout(t);g.net.onAutod=was;was?.(m);res(m)};g.net.send({autod:v})});if(m)return m;await new Promise(r=>setTimeout(r,350))}return {error:'no answer'}},v)
  const gate=await a.evaluate(id=>({...O.gateOfHouse(L.homes[id])}),h.id),key=await a.evaluate(()=>g.stats.money)
  await a.evaluate(()=>test.exit());await a.evaluate(([x,z,q])=>Object.assign(g.p,{x:x-Math.sin(q)*9,z:z-Math.cos(q)*9,y:g.town.height(x,z)}),[gate.x,gate.z,gate.a]);await sleep(1300)
  let r=await boughtCar(a,'Laada',0x0072ce);const id=r.bought;ok('a car bought',!!id&&key>0,r.error)
  r=await say({call:{id,x:gate.x-Math.sin(gate.a)*6,z:gate.z-Math.cos(gate.a)*6,a:gate.a+Math.PI}});ok('it stands before the gate',r.called===id,r.error)
  const drive=()=>a.evaluate(async id=>{for(let i=0;i<30&&!g.net.state['ride:'+id];i++)await new Promise(r=>setTimeout(r,100));const v=g.net.state['ride:'+id];return new Promise(res=>g.net.change({['ride:'+id]:{...v,owner:g.net.id}},()=>{g.p.ride=v.type;g.G.rideId=v.id;Object.assign(g.p,{x:v.x,z:v.z,a:v.a,speed:0});res(true)},()=>res(false)))},id)
  ok('driving it',await drive());await sleep(500)
  await a.keyboard.down('KeyW');await a.until(()=>/koju garaaži/.test(g.G.action?.label||''),null,4000);await a.keyboard.up('KeyW')
  await a.keyboard.down('KeyS');await a.until(()=>Math.abs(g.p.speed)<1.5,null,2500);await a.keyboard.up('KeyS');await a.shot('varav')
  ok('the garage door rolls up',await a.until(id=>(test.luxury.doors.get(id)?.k||0)>.9,h.id,4000))
  ok('the gate asks U',await a.tap('KeyU','koju garaaži'),await a.at());ok('in the garage of the home',await a.until(()=>g.p.room==='maakler'&&!g.p.ride),await a.at())
  await a.until(()=>/Sõida välja/.test(g.G.action?.label||''),null,2500)
  const bay=h.cars[0],side=Math.abs(Math.sin(bay.a))>.7,by={x:bay.x+(side?-2.45:1.6),z:bay.z,y:0},car=[{x:bay.x,z:bay.z,w:side?4.4:2,d:side?2:4.4,y0:0,y1:1.4}]
  if(!/Sõida/.test((await a.at()).said))await a.goTo(by,car);await sleep(900);await a.shot('garaaz')
  // ---- A friend: let in at the door, sees the furniture and the car.
  const door=h.door;await a.evaluate(([id,x,z])=>{const h=L.homes[id],u=L.toWorld(h,x,z,{});g.w.warp(u.x,u.z,h.at.a+Math.PI);g.p.y=h.at.y+.1},[h.id,door.x,door.z-1]);await sleep(400)
  ok('the door is unlocked with E',await a.tap('KeyE','Ava uks lukust'),await a.at())
  const b=await join('Sõber',[844,390]);await b.door();ok('the friend is asked in',await b.tap('KeyE','Astu sisse',15000),await b.at())
  for(let i=0;i<3&&!await b.until(()=>g.p.room==='maakler'&&test.homelock.guest,null,2500);i++)await b.tap('KeyE','Astu sisse') // passers-by push one off the step
  ok('and is inside',await b.evaluate(()=>g.p.room==='maakler'),await b.at());await sleep(1500)
  await b.evaluate(()=>Promise.all([import('./plugins/home/index.js'),import('./garage-state.js')]).then(([m,q])=>{window.home=m;window.cars=q.guests}))
  const seen=await b.evaluate(()=>({n:home.furnishing().layout.items.length,cars:cars.cars,others:g.w.others.length}));ok('sees the furniture, the car and the owner',seen.n===full&&seen.cars?.length===1&&seen.others===1,seen);await b.shot('kulas')
  // ---- Out with the car: the friend is put out, the car stands at the gate with its owner in it.
  await a.evaluate(([id,x,z])=>{const h=L.homes[id],u=L.toWorld(h,x,z,{});g.w.warp(u.x,u.z,h.at.a);g.p.y=h.at.y+.1},[h.id,h.inGarage.x,h.inGarage.z]);await sleep(500);await a.goTo(by,car)
  ok('E beside the car',await a.tap('KeyE','Sõida välja'),await a.at());ok('on the street in it',await a.until(id=>g.p.room==='city'&&g.p.ride==='Laada'&&g.G.rideId===id,id),await a.at());await a.shot('valja')
  ok('the friend is out too',await b.until(()=>g.p.room==='city'));ok('and sees the garage door up',await b.until(id=>(test.luxury.doors.get(id)?.k||0)>.5,h.id,4000));await sleep(500)
  s=await a.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z),[gate.x,gate.z]);ok('at the gate',s<4,s)
  // ---- The phone: which garage the car stands in.
  await a.evaluate(()=>{g.p.speed=0});await sleep(400);await a.keyboard.press('KeyE');await a.getByRole('button',{name:'Välju sõidukist'}).click({timeout:3000}).catch(()=>{});await a.until(()=>!g.p.ride,null,3000);await sleep(300)
  await a.evaluate(()=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('autod')});await sleep(500);await a.getByRole('button',{name:'Vali garaaž'}).first().click();await sleep(250);await a.shot('telefon');await a.getByRole('button',{name:'Vii siia'}).first().click()
  ok('moved from the phone',await a.until(id=>!g.net.state['ride:'+id],id,5000));for(const p of [a,b])ok('no error on the page',!p.errors.length,p.errors.slice(0,3))
}catch(e){ok('to the end',false,String(e?.stack||e).slice(0,400))}
await browser.close()
console.log((bad.length?'VIGA · '+bad.join(', '):'KORRAS')+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
