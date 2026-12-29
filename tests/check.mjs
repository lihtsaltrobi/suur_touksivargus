import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',PORT:'0',HOST:'127.0.0.1',OFFLINE:process.env.LIVE?'':'1'}})
const url='http://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
const errors=[]
async function lightweight(page){
  // Keep the viewport, reduce the backing buffer for two software renderers.
  await page.evaluate(()=>{
    test.renderer.setSize(420,272,false)
    test.renderer.shadowMap.enabled=false
  })
}
async function open(name='Test Õun',look=0){
  const page=await browser.newPage({viewport:{width:910,height:590}})
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  page.on('console',m=>{if(!m.text().includes('404')&&!m.text().includes('GL Driver'))console.log(m.text().slice(0,200))})
  await page.goto(url+'/?test')
  await page.locator('#nickname').fill(name)
  assert.equal(await page.evaluate(()=>!!window.test),false)
  // B1649, B1655: the look choices are on tabs as cards, switches and swatches (join-tabs.js); a click picks.
  const tab=id=>page.locator('#tab-'+id).click()
  const card=(name,i)=>page.locator(`#appearance select[name=${name}]~.row button`).nth(i).click()
  await tab('wear');await page.locator('#join fieldset label').nth(look).click()
  if(look===2){
    await tab('body');await card('model',1);await card('skin',3)
    await tab('hair');await card('hair',4)
    await page.locator('#appearance input[aria-label="Blond"]').check()
    await tab('extra');await card('gear',1)
  }
  await page.locator('#join button[type=submit]').click()
  // B1493: and the loading screen is gone (at most 20 s).
  await page.waitForFunction(()=>window.test?.w.net.online&&test.town.tiles.get('0,0')?.ways.length&&test.actors.size&&!test.loading.active,null,{timeout:25000})
  if(!process.env.PREVIEW)await lightweight(page)
  return page
}
try{
const a=await open()
const capture=async()=>{
  await a.mouse.click(640,400)
  await a.waitForFunction(()=>document.pointerLockElement===document.querySelector('#game'),null,{timeout:5000})
}
const released=()=>a.waitForFunction(()=>!document.pointerLockElement,null,{timeout:5000})
const pose=()=>a.evaluate(()=>[test.w.p.a,test.camera.rotation.x])
const [yaw,pitch]=await pose()
await capture()
await a.mouse.move(680,420)
await a.waitForFunction(([yaw,pitch])=>test.w.p.a<yaw&&test.camera.rotation.x<pitch&&test.camera.rotation.y===test.w.p.a&&test.actors.get('me').rotation.y===test.w.p.a,[yaw,pitch],{timeout:5000})
await a.keyboard.press('Escape')
await released()
const free=await pose()
await a.mouse.move(510,370)
assert.deepEqual(await pose(),free)
for(const key of ['m','c','h']){
  await capture()
  await a.keyboard.press(key)
  await released()
  await a.waitForFunction(()=>document.querySelector('dialog[open]'))
  await a.keyboard.press('Escape')
  await a.waitForFunction(()=>!document.querySelector('dialog[open]'))
}
assert.equal(await a.evaluate(()=>test.w.stats.ammo),90)
console.log('Pointer lock, free look, Esc, menus and safe first click OK')
await a.waitForTimeout(1000)
console.log(await a.evaluate(()=>[test.w.p,test.renderer.info.render,document.querySelector('#prompt').textContent]))
if(process.env.PREVIEW)await a.screenshot({path:'.test/preview.png'})
if(process.env.QUICK)process.exitCode=0
else{
const b=await open('Test Kask',2)
await b.reload()
await b.waitForSelector('#nickname')
assert.equal(await b.locator('#nickname').inputValue(),'Test Kask')
assert.equal(await b.locator('#join input[name=character]:checked').inputValue(),'2')
assert.deepEqual(await b.locator('#appearance select').evaluateAll(fields=>['model','skin','hair','gear'].map(n=>fields.find(f=>f.name===n).selectedIndex)),[1,3,4,1])
assert.equal(await b.locator('#appearance input:checked').inputValue(),'4')
await b.locator('#nickname').press('Enter')
await b.waitForFunction(()=>window.test?.w.net.online&&!test.loading.active,null,{timeout:25000})
await a.waitForFunction(()=>test.w.others.some(q=>q.look===2&&q.profile?.model===1&&q.profile.hair===4&&q.profile.hairColor===4&&
  q.profile.skin===3&&q.profile.gear===1&&test.actors.get(q.id)?.body?.scale.y===.95))
console.log('Joined with character and restored profile after reload')
await b.waitForFunction(()=>test.w.others[0]?.name==='Test Õun'&&[...test.actors.values()].some(o=>o.style?.endsWith(',Test Õun')))
await a.evaluate(()=>{test.w.p.name=' Anu\u0007 '+'x'.repeat(30)})
await b.waitForFunction(()=>test.w.others[0]?.name==='Anu '+'x'.repeat(12)&&[...test.actors.values()].some(o=>o.style?.endsWith(',Anu '+'x'.repeat(12))))
console.log('Names shown to the other player, sanitised and updated live')
await a.waitForFunction(()=>test.actors.size===2)
for(const page of [a,b])await page.waitForFunction(()=>test.w.net.players.length===2)
assert.ok(await a.evaluate(()=>test.w.distance(test.w.others[0])>1))
console.log('Two players online')
await lightweight(b)
const entry=await b.evaluate(async()=>{
  const {barber}=await import('./city.js'),p=test.w.p
  const old={x:p.x,z:p.z}
  Object.assign(p,{x:barber.x+1,z:barber.z+1})
  return old
})
const salon=async()=>{
  await b.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Juuksur'))
  await b.keyboard.press('e')
  await b.waitForFunction(()=>document.querySelector('#salon canvas')?.getContext('2d').getImageData(0,0,1,1).data[3])
}
await salon()
await b.selectOption('#salon select',{index:7})
await b.keyboard.press('Escape')
await b.waitForFunction(()=>!document.querySelector('#panel').open)
assert.equal(await b.evaluate(()=>test.w.p.profile.hair),4)
await salon()
await b.locator('#salon input[aria-label="Roosa"]').check()
await b.click('#salon button')
await a.waitForFunction(()=>test.w.others.some(q=>q.profile?.hairColor===7&&test.actors.get(q.id)?.body?.getObjectsByProperty('isMesh',true).some(m=>m.material.color.getHex()===0xff5494)))
await salon()
await b.selectOption('#salon select',{index:6})
await b.click('#salon button')
await a.waitForFunction(()=>test.w.others.some(q=>q.profile?.hair===6))
assert.equal(await b.evaluate(()=>JSON.parse(localStorage.appearance).hair),6)
await b.evaluate(old=>Object.assign(test.w.p,old),entry)
console.log('Salon preview, cancel, dye sync and saved haircut OK')
await a.keyboard.press('e')
await a.waitForFunction(()=>test.w.p.ride==='Bolt')
await b.waitForFunction(()=>test.w.others[0]?.ride==='Bolt')
await a.keyboard.press('e')
await a.waitForFunction(()=>!test.w.p.ride)
console.log('Shared scooter')
for(const [type,u,v] of [['Moto',13.1,10.5],['Van',16.7,8.35]]){
  await a.evaluate(([u,v])=>test.w.warp((u-v)/Math.SQRT2,(u+v)/Math.SQRT2),[u,v])
  await a.waitForFunction(type=>document.querySelector('#prompt').textContent.includes(type==='Van'?'van':'motorbike'),type)
  await a.keyboard.press('e')
  await b.waitForFunction(type=>test.w.others[0]?.ride===type,type)
  await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Välju'))
  await a.keyboard.press('e')
  await a.waitForFunction(()=>!test.w.p.ride)
}
// Move clear of the van door and traffic. Observe the short pose before
// dispatching G so a slow software renderer cannot miss the whole fall.
await a.evaluate(()=>test.w.warp(0,0))
await a.waitForFunction(()=>!test.w.p.ride&&test.w.p.y>0&&!test.actors.get('me')?.pose)
await b.waitForFunction(()=>test.w.others.some(q=>!q.ride&&Math.hypot(q.x,q.z)<1))
const falling=b.waitForFunction(()=>test.actors.get(test.w.others[0]?.id)?.pose!=null)
await a.keyboard.press('g')
await falling
await b.waitForFunction(()=>!test.actors.get(test.w.others[0]?.id)?.pose)
console.log('Motorbike, van, fall and recovery shared')

// Stand by the nose of the car parked under the house (B1758), away from the traffic that could be stolen instead.
await a.evaluate(()=>test.w.warp((-2.3-22.7)/Math.SQRT2,(-2.3+22.7)/Math.SQRT2))
await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Drive'))
// The door scene plays only for someone who was already seen beside the car.
await b.waitForFunction(()=>test.w.distance(test.w.others[0],{x:(-2.3-22.7)/Math.SQRT2,z:(-2.3+22.7)/Math.SQRT2})<1)
await b.waitForTimeout(100)
await a.keyboard.press('e')
await a.waitForFunction(()=>test.w.p.ride==='Car')
// The other player sees the door scene, and the car waits until it is over.
await b.waitForFunction(()=>[...test.actors.values()].some(o=>o.act?.kind==='enter'),null,{polling:'raf'})
await a.waitForFunction(()=>!test.actors.get('me').act)
await a.keyboard.down('w')
await a.waitForFunction(()=>test.w.p.x>-17.5)
await a.keyboard.up('w')
// Face the solid office facade with a clear approach.
await a.evaluate(()=>{
  test.w.warp(9/Math.SQRT2,23/Math.SQRT2,Math.PI/4)
  test.w.p.speed=14
})
await a.keyboard.down('w')
await b.waitForFunction(()=>test.w.others[0]?.wear>0)
await a.keyboard.up('w')
await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Välju')&&test.w.p.wear>0)
await a.keyboard.press('e')
await a.waitForFunction(()=>!test.w.p.ride)
await b.waitForFunction(()=>[...test.parked.values()].some(o=>o.wear>0))
console.log('Crashed, parked and shared damaged car')
// A takes the damaged car again and B gets in beside it. A drives a few metres, B follows on both pages and gets out.
await a.evaluate(()=>{const o=[...test.parked.values()].find(o=>o.wear>0);test.w.warp(o.position.x,o.position.z,o.rotation.y)})
await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Drive'))
await a.keyboard.press('e')
await a.waitForFunction(()=>test.w.p.ride==='Car')
// To the edge of Toompuiestee, where the road ahead is clear.
await a.evaluate(()=>test.w.warp(13.72,9.91,-Math.PI/4))
await b.waitForFunction(()=>{const q=test.w.others[0];return q?.ride==='Car'&&test.w.distance(q,{x:13.72,z:9.91})<.5})
await b.evaluate(()=>{const q=test.w.others[0];test.w.warp(q.x-Math.cos(q.a)*1.8,q.z+Math.sin(q.a)*1.8,q.a)})
await b.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Ride with Anu'))
await b.keyboard.press('e')
await b.waitForFunction(()=>test.w.p.seat?.at===1&&document.querySelector('#objective').textContent.startsWith('Riding with Anu'))
await a.waitForFunction(()=>test.w.others[0]?.seat?.with===test.w.net.id&&document.querySelector('#toast').textContent==='Test Kask got in')
const boarded=await a.evaluate(()=>({x:test.w.p.x,z:test.w.p.z}))
await a.keyboard.down('w')
await a.waitForFunction(from=>test.w.distance(from)>3,boarded)
await a.keyboard.up('w')
await a.keyboard.down('Space')
await a.waitForFunction(()=>!test.w.p.speed)
await a.keyboard.up('Space')
await b.waitForFunction(from=>test.w.distance(from)>3&&test.w.distance(test.w.others[0])<1,boarded)
await a.waitForFunction(()=>{const q=test.w.others[0];return test.w.distance(q)<1&&test.w.distance(test.actors.get(q.id).position)<1})
await b.keyboard.press('e')
await b.waitForFunction(()=>!test.w.p.seat&&test.w.distance(test.w.others[0])>1.2)
await a.waitForFunction(()=>!test.w.others[0]?.seat&&document.querySelector('#toast').textContent==='Test Kask got out')
// B gets in again and A dismounts: B is put out beside the car on its own.
await b.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Ride with'))
await b.keyboard.press('e')
await a.waitForFunction(()=>test.w.others[0]?.seat?.with===test.w.net.id)
await a.keyboard.press('e')
await a.waitForFunction(()=>!test.w.p.ride)
await b.waitForFunction(()=>!test.w.p.seat&&!test.w.others[0].ride&&document.querySelector('#toast').textContent.endsWith('got out'))
console.log('Passenger rode along, got out, and was put out when the driver left')
const cash=()=>Promise.all([a,b].map(page=>page.evaluate(()=>test.w.stats.money))).then(([x,y])=>x+y)
await a.keyboard.press('c')
assert.equal(await a.locator('dialog[open] #outfit').count(),0)
for(const id of ['arena','home','boutique','horse','blocks','skate','poker','ctf']){
  const before=await cash()
  for(const page of [a,b]){
    // Both players need an unoccupied return point at the same marker.
    await page.evaluate(([id,side])=>{
      const [x,z]=test.plugins.find(g=>g.id===id).manifest.at
      test.w.warp((x-z)/Math.SQRT2+side*.55,(x+z)/Math.SQRT2)
    },[id,page===a?1:-1])
    await page.waitForFunction(id=>document.querySelector('#prompt').textContent.includes(test.plugins.find(g=>g.id===id).manifest.name),id)
    await page.keyboard.press('e')
    if(id==='home')await page.locator('#buyFlat').click()
    await page.waitForFunction(id=>test.w.game?.id===id,id)
  }
  if(id==='boutique'||id==='home'){
    await a.keyboard.press('c')
    await a.locator('dialog[open] #outfit button[type=button]').click()
  }
  // Each player sees only their own flat, so the home room hides the other player.
  await a.waitForFunction(id=>test.w.others.length===(id==='home'?0:1),id)
  if(id==='arena'){
    // The other player starts on the far side once the teams are known. Wait until A sees that.
    await a.waitForFunction(()=>Object.keys(test.w.state.teams||{}).length===2&&test.w.others[0]?.z*test.w.p.z<0)
    await capture()
    await a.mouse.click(640,400)
    await b.waitForFunction(()=>test.w.stats.health===75&&document.querySelector('#life').value===75)
    await a.waitForFunction(()=>test.actors.get(test.w.others[0]?.id)?.hp===75)
  }else if(id==='home'){
    // The key bought at the door opens A's own flat. A places a sofa in the design view and the server keeps it.
    await a.waitForFunction(()=>test.w.net.apartment?.op==='buy'&&test.w.net.apartment.layout)
    await a.keyboard.press('b')
    await a.locator('#apt [data-t=sofa]').click()
    await a.mouse.move(640,330);await a.mouse.click(640,330)
    await a.waitForFunction(()=>test.w.net.apartment?.op==='save'&&!test.w.net.apartment.error)
    await a.keyboard.press('b')
    await b.waitForFunction(()=>test.w.others.length===0&&test.w.net.apartment?.layout)
  }else if(id==='skate'){
    await a.keyboard.press('Space')
    await a.keyboard.press('q')
    await a.keyboard.press('f')
    await b.waitForFunction(()=>test.w.state.scores?.[test.w.others[0]?.id]===125)
  }else if(id==='blocks'){
    // A grabs the block ahead of the blue spawn, B sees the claim, then the shove slides it on both clients.
    await a.waitForFunction(()=>Object.keys(test.w.state.teams||{}).length===2&&test.w.state.teams[test.w.net.id]===0)
    await a.evaluate(()=>test.w.warp(0,6.4,0))
    await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Grab'))
    await a.keyboard.press('f')
    await b.waitForFunction(()=>test.w.state.b0?.o===test.w.others[0].id)
    await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Shove'))
    await a.keyboard.press('e')
    await b.waitForFunction(()=>test.w.state.b0?.t&&!test.w.state.b0.o&&test.w.solids.at(-10).z<3)
    const z=await b.evaluate(()=>test.w.state.b0.z)
    await a.waitForFunction(z=>test.w.solids.at(-10).z===z,z)
  }else if(id==='poker'){
    // Both buy in and a heads-up hand starts. The player on turn calls and the other sees it.
    // A leaves mid-hand: the blind stays in the pot, B wins it, and both cash out the rest.
    const ids=await Promise.all([a,b].map(page=>page.evaluate(()=>test.w.net.id)))
    await a.waitForFunction(ids=>{const h=test.w.state.g?.h;return h?.st===0&&h.order.length===2&&ids.every(id=>h.order.some(s=>h.p[s].id===id))},ids,{timeout:60000})
    const seat=await a.evaluate(()=>test.w.state.g.h.turn)
    const [actor,other]=await a.evaluate(s=>test.w.state.g.h.p[s].id===test.w.net.id,seat)?[a,b]:[b,a]
    await actor.keyboard.press('f')
    await other.waitForFunction(s=>test.w.state.g.h.st>0||test.w.state.g.h.p[s].ok===1,seat)
    await a.keyboard.press('x')
    await b.waitForFunction(id=>!Object.values(test.w.state.g.seats).some(s=>s.id===id)&&test.w.state.g.h.st===4,ids[0])
  }else if(id==='ctf'){
    // A takes the enemy flag at the far stand, B sees the carrier, then A scores at the home stand.
    // Learning the teams sends both players to their own ends, so warp only after that.
    await a.waitForFunction(()=>Object.keys(test.w.state.teams||{}).length===2&&test.w.others[0]?.z*test.w.p.z<0)
    await a.evaluate(()=>test.w.warp(0,test.w.state.teams[test.w.net.id]?22.5:-22.5))
    await b.waitForFunction(()=>{const s=test.w.state,id=test.w.others[0].id;return s['f'+(1-s.teams[id])]?.by===id})
    await a.evaluate(()=>test.w.warp(0,test.w.state.teams[test.w.net.id]?-22.5:22.5))
    await b.waitForFunction(()=>{const s=test.w.state;return s.scores?.[s.teams[test.w.others[0].id]]===1&&!s.f0&&!s.f1})
  }else if(id==='boutique'){
    await b.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Proovi riideid'))
    await b.keyboard.press('e')
    await b.locator('dialog[open] #outfit button[type=submit]').click()
  }else if(id==='horse'){
    await a.keyboard.press('e')
    await a.waitForFunction(()=>test.w.state.owner===test.w.net.id)
    await a.keyboard.down('f');await a.waitForTimeout(850);await a.keyboard.up('f')
    await b.waitForFunction(()=>test.w.state.turn===test.w.net.id)
  }
  // Exit together so a solo bot cannot fire while the other browser is rendering its return.
  await Promise.all([a,b].map(page=>page.keyboard.press('x')))
  for(const page of [a,b])await page.waitForFunction(()=>test.w.p.room==='city'&&test.w.distance(test.w.back)<.01)
  if(id==='poker')assert.equal(await cash(),before,'poker chips go back to the players')
  console.log(id+' joined, interacted, returned')
}
// The venues are spread across the city. Bring both players back to the office for the steps below.
for(const page of [a,b])await page.evaluate(side=>test.w.warp(10/Math.SQRT2+side,10/Math.SQRT2+side+4),page===a?1:-1)
for(const page of [a,b])await page.waitForFunction(()=>test.town.current(test.w.p.x,test.w.p.z)?.built)
assert.equal(await a.evaluate(()=>test.w.stats.ammo),89)
assert.equal(await b.evaluate(()=>test.w.stats.health),75)
await a.keyboard.press('m')
await a.waitForFunction(()=>document.querySelector('#atlas').open)
const zoom=()=>a.evaluate(()=>Number(document.querySelector('#big').dataset.zoom))
const opened=await zoom();assert.ok(opened>0)
await a.locator('#zoomIn').click()
assert.ok(Math.abs(await zoom()/opened-1.5)<1e-6)
await a.keyboard.press('-')
assert.ok(Math.abs(await zoom()/opened-1)<1e-6)
await a.keyboard.press('m')
// Walk through the physical entrance using normal motion.
await a.evaluate(()=>test.w.warp(10/Math.SQRT2,10/Math.SQRT2,Math.PI/4))
await a.keyboard.down('w')
await a.waitForFunction(()=>test.w.p.x+test.w.p.z<5)
await a.keyboard.up('w')
console.log('Walked into Industry62')
// B1758: the crates stand by Toidupood 62; both go there, and B comes back.
const wasB=await b.evaluate(()=>[test.w.p.x,test.w.p.z,test.w.p.a])
for(const [page,x,z] of [[a,-9.2,-183.6],[b,-11,-186.3]])await page.evaluate(([x,z])=>test.w.warp(x,z,Math.atan2(x+8.51,z+182.61)),[x,z])
await a.waitForFunction(()=>test.town.current(test.w.p.x,test.w.p.z)?.built&&!test.loading.active)
await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('crate'))
await a.keyboard.press('f')
await b.waitForFunction(()=>test.w.others[0]?.carry)
await a.keyboard.press('f')
await b.waitForFunction(()=>!test.w.others[0]?.carry)
await b.evaluate(q=>test.w.warp(...q),wasB)
console.log('Shared crate pickup and placement')
await a.evaluate(()=>test.w.warp(-16/Math.SQRT2,-2/Math.SQRT2,-Math.PI*.75))
await a.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Graffiti'))
await a.keyboard.press('t')
const field=a.locator('#paint>input')
assert.match(await field.inputValue(),/oli siin$/)
await field.fill('Tere Tallinn!')
await field.press('Enter')
await b.waitForFunction(()=>test.w.net.tags.some(t=>t.text==='Tere Tallinn!')&&test.w.outside.getObjectByName('graffiti'))
console.log('Wall graffiti shared')
// B841: the drone is seen by the other player, its bomb hurts them and they can shoot it down.
await a.evaluate(()=>{Object.assign(test.w.stats,{drone:true,bombs:1});test.w.warp(-4,30,Math.PI)})
const [before,hurt]=[await a.evaluate(()=>test.w.stats.health),await b.evaluate(()=>{const h=test.w.stats.health;test.w.stats.health=100;test.w.warp(-1,42);return h})]
await a.waitForTimeout(400)
await a.keyboard.press('6')
await b.waitForFunction(()=>test.w.others[0]?.drone)
await a.keyboard.down('Space');await a.waitForFunction(()=>test.copter.at.y>9);await a.keyboard.up('Space')
await a.keyboard.down('w');await a.waitForFunction(()=>test.copter.at.z>36);await a.keyboard.up('w')
await a.waitForFunction(()=>{const d=test.copter.at;return Math.hypot(d.vx,d.vy,d.vz)<.3})
const under=await a.evaluate(()=>({x:test.copter.at.x,z:test.copter.at.z}))
await b.evaluate(({x,z})=>test.w.warp(x+3,z),under)
await b.waitForTimeout(300)
await a.keyboard.press('q')
await b.waitForFunction(()=>test.w.stats.health<90)
assert.deepEqual(await a.evaluate(()=>[test.w.p.z,test.w.stats.bombs]),[30,0])
await a.evaluate(()=>{test.w.wanted=0})
await b.evaluate(()=>{test.w.stats.health=100;for(let i=0;i<2;i++)test.w.emit({droneHit:{id:test.w.others[0].id,power:1}})})
await a.waitForFunction(()=>!test.copter.flying&&!test.w.stats.drone)
await b.waitForFunction(()=>!test.w.others[0]?.drone)
await a.evaluate(h=>{test.w.wanted=0;test.w.stats.health=h},before)
await b.evaluate(h=>{test.w.stats.health=h},hurt)
console.log('Drone flown, bomb dropped and shot down')
// B852: two quick taps with fists up step aside, and the other player sees it.
await a.evaluate(()=>test.w.warp(-4,30,Math.PI))
await a.keyboard.press('0')
await a.waitForTimeout(200)
await Promise.all([
  b.waitForFunction(()=>test.w.others[0]?.act?.k==='dodge',null,{polling:'raf'}),
  // Both taps in one page task, as the touch buttons send keys: two Playwright
  // presses can land more than the 280 ms tap window apart on a slow renderer.
  a.evaluate(()=>{for(const type of ['keydown','keyup','keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code:'KeyD',key:'d',bubbles:true}))})])
await a.waitForFunction(()=>!test.w.p.act&&test.w.p.x< -5)
await a.keyboard.press('1')
console.log('Dodged to the side with fists')
const stops=await a.evaluate(async()=>(await import('./rail.js')).stops)
const [tallinn,tartu,narva]=stops
const approach=async page=>{
  await page.evaluate(({x,z})=>test.w.warp(x,z+3),tallinn)
  await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Balti jaam'))
}
const board=async(page,stop)=>{
  await page.keyboard.press('e')
  await page.locator('#jaam [data-tab=linnad]').click()
  await page.locator('#jaam').getByText(stop.label,{exact:true}).click()
  await page.waitForFunction(s=>test.w.distance(s)<3&&test.town.tiles.size===9&&
    test.town.current(s.x,s.z)?.ways.length&&document.querySelector('#prompt').textContent.includes(s.label),stop)
}
const belongings=await a.evaluate(()=>({...test.w.stats}))
await approach(a)
await a.waitForFunction(()=>test.w.outside.getObjectsByProperty('name','balti-train').length>=3)
assert.equal(await a.evaluate(()=>test.w.outside.getObjectsByProperty('name','station-chat').length),4)
await a.keyboard.press('e')
await a.locator('#jaam [data-tab=linnad]').click()
assert.equal(await a.locator('#jaam .win-row').count(),stops.filter(s=>!s.halt).length-1)
await a.keyboard.press('Escape')
await a.waitForFunction(()=>!document.querySelector('#jaam')?.open)
assert.ok(await a.evaluate(s=>test.w.distance(s)<4,tallinn))
await board(a,tartu)
await b.waitForFunction(s=>test.w.distance(s,test.w.others[0])<3,tartu)
assert.equal(await a.evaluate(()=>test.town.tiles.has('0,0')),false)
await approach(b)
await board(b,tartu)
await a.waitForFunction(()=>test.w.distance(test.w.others[0])<4)
await board(a,narva)
await board(a,tallinn)
assert.deepEqual(await a.evaluate(()=>({...test.w.stats})),belongings)
console.log('Tallinn to Tartu with a friend, Narva and back OK')
await a.evaluate(()=>test.w.warp(-912,18))
await a.waitForFunction(()=>test.town.tiles.size===9&&!test.town.tiles.has('0,0')&&test.town.tiles.has('-3,0'))
console.log('Inventory, map and tile eviction OK')
// Session resume: opt in, change stats far from the office, reload through the update button's path.
const kept=await a.evaluate(()=>{
  sessionStorage.setItem('resume-test','1')
  const kept={...test.w.stats,name:test.w.p.name}
  Object.assign(test.w.stats,{money:321,ammo:7});test.w.warp(-905,24,1)
  return kept
})
await a.waitForTimeout(300)
const spot=await a.evaluate(()=>[test.w.p.x,test.w.p.y,test.w.p.z,test.w.p.a])
await Promise.all([a.waitForEvent('load'),a.evaluate(()=>document.querySelector('#refresh').click())])
await a.waitForFunction(()=>window.test?.w.net.online&&test.actors.size&&!test.loading.active,null,{timeout:25000})
assert.equal(await a.locator('#join').count(),0)
// B1496: the money comes back from the server's purse, not from the tab.
await a.waitForFunction(()=>test.bank.purse.ready&&test.w.stats.money===321,null,{timeout:5000})
const resumed=await a.evaluate(()=>[test.w.p.x,test.w.p.y,test.w.p.z,test.w.p.a,test.w.stats.money,test.w.stats.ammo,document.querySelector('#toast').textContent])
spot.forEach((v,i)=>assert.ok(Math.abs(v-resumed[i])<.05,'resumed '+resumed))
assert.deepEqual(resumed.slice(4),[321,7,'Continuing where you left off'])
await a.evaluate(k=>{sessionStorage.removeItem('resume-test');Object.assign(test.w.stats,{health:k.health,money:k.money,ammo:k.ammo});test.w.p.name=k.name},kept)
console.log('Update reload resumed at the same spot with the same stats')
await a.waitForFunction(()=>test.w.others.length===1)
await b.waitForFunction(()=>test.w.others[0]?.name==='Anu '+'x'.repeat(12))
await a.evaluate(()=>test.w.emit({hit:test.w.others[0].id}))
await b.waitForFunction(()=>test.w.stats.health===50)
assert.equal(await b.locator('#knockout').isVisible(),false)
await a.evaluate(()=>{for(let i=0;i<2;i++)test.w.emit({hit:test.w.others[0].id})})
await b.locator('#knockout').waitFor()
assert.equal(await b.locator('#opponent').textContent(),'Anu '+'x'.repeat(12))
await b.locator('#knockout').waitFor({state:'hidden',timeout:6000})
console.log('Knockout shows the other player and clears')
// Sprint + jump down a 20% slope: the floor drops faster than one frame of gravity, jump must still fire.
const base=await a.evaluateHandle(()=>test.town.height)
await a.evaluate(()=>{const a=Math.PI*.6;test.town.height=(x,z)=>.2*(Math.sin(a)*x+Math.cos(a)*z)})
for(let i=0;i<3;i++){
  await a.evaluate(()=>test.w.warp(300,-300,Math.PI*.6))
  await a.keyboard.down('Shift');await a.keyboard.down('w')
  await a.waitForTimeout(400)
  await a.keyboard.press('Space')
  await a.waitForFunction(()=>test.w.p.y-test.town.height(test.w.p.x,test.w.p.z)>.4,null,{timeout:3000})
  await a.keyboard.up('w');await a.keyboard.up('Shift')
}
await a.evaluate(h=>{test.town.height=h},base)
console.log('Sprint jump downhill OK')
}
const camper=await open('Mets')
await camper.evaluate(()=>test.kutse.accept())
await camper.waitForFunction(()=>test.kutse.built().camp)
const clearance=await camper.evaluate(async()=>{
  const {extras}=await import('/props-rules.js')
  const {camp,checkpoint,leg}=test.kutse.K
  const solids=extras.lists.get('kutse')
  if(!solids?.length)throw Error('Missing camp collisions')
  let gap=Infinity
  for(let i=0;i<=leg.metres;i++){
    const x=camp.x+(checkpoint.x-camp.x)*i/leg.metres,z=camp.z+(checkpoint.z-camp.z)*i/leg.metres
    for(const o of solids)gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(o.x-x)-o.w/2),Math.max(0,Math.abs(o.z-z)-o.d/2)))
  }
  return gap
})
assert.ok(clearance>1,'Compass bearing must be clear of trees and the bus')
await camper.evaluate(()=>test.kutse.toCity())
await camper.waitForFunction(()=>!test.kutse.built().camp)
await camper.close()
assert.deepEqual(errors,[])
}finally{server.kill();await browser.close()}
