// B2063: goes into every interior of the game and walks out through its door with real keys (public/room-door-rules.js), four
// pages of one browser beside each other. For each room: the W still held from walking in does not take one back out, a walk
// against the door does, outside one stands in the city facing away from the house, and in a round one is in the door first
// says so. Then the same by a gamepad and by a finger, and with two players in one room.
//   node dev/doors-out.mjs --url http://127.0.0.1:8970 [--only bar,gym] [--shots dir] [--pages 4]
// The server must run with DEBUG=1 and GRAFFITI_DB=:memory:. Without a door on purpose: open.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {shops} from '../public/shop-rules.js'
import {types} from '../public/shop-room-rules.js'
import {listings} from '../public/plugins/maakler/rules.js'
import {open as outdoors} from '../public/room-door-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8970'},only:{type:'string'},shots:{type:'string'},pages:{type:'string',default:'4'}}})
const t0=Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],rows=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch()
async function join(name,wrap=browser){
  const {page,errors}=await open(wrap,o.url,{size:[960,600],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  await page.evaluate(async name=>{
    window.g=await import('./game.js');window.__D=await import('./room-door-rules.js');window.__places=await import('./places.js');g.p.name=name;g.stats.money=5000
    setInterval(()=>{if(window.__cut.active())window.__cut.stop('shots');g.stats.health=g.p.health=100;g.w.wanted=0},200)
    window.__said='';new MutationObserver(()=>{window.__said+=document.querySelector('#toast').textContent+'|'}).observe(document.querySelector('#toast'),{childList:true,characterData:true,subtree:true})
  },name)
  await page.waitForFunction(()=>!test.loading.active,null,{timeout:60000,polling:200}).catch(async()=>console.log(name,'still loading',await page.evaluate(()=>JSON.stringify(test.loading))));page.errors=errors
  return page
}
// [name, what the page does to get in]
const kinds=['kohvik','ooklubi','kino','teater','muuseum','raamatukogu','majutus','apteek','pank','post','vald','kool','kirik','tootukassa','jouk']
const list=[]
const plugin=id=>list.push([id,['plugin',id]])
const probe=await join('Uks0')
const {plugins,hideout}=await probe.evaluate(async()=>({plugins:test.plugins.map(q=>q.id),hideout:(await import('./crew-rules.js')).hideoutKind}))
for(const id of plugins)if(!outdoors[id])plugin(id)
for(const s of shops)if(s.room)list.push(['shop-'+s.id,['shop',s.id]])
for(const k of kinds)list.push(['place-'+k,['place',{id:990001,name:'Koht',kind:k==='jouk'?hideout||'jouk':k,type:'Koht'}]])
for(const k of Object.keys(types))list.push(['pood-'+k,['place',{id:990002,name:'Pood',kind:'pood',shop:k,type:'Pood'}]])
const classes=['luksus','keskmine','peldik'].map(c=>listings.find(l=>l.cls===c)).filter(Boolean)
for(const l of [...classes,listings.find(l=>l.city==='Narva')])list.push(['kodu-'+l.id,['home',l.id]])
list.push(['kuie-kool',['school']],['zurri-silo',['silo']],['bussijaam',['bus']],['keskus',['mall']])
const enter=(page,how)=>page.evaluate(async([kind,q])=>{
  Object.assign(g.p,{ride:'',carry:false});window.__said=''
  const m=id=>test.plugins.find(g=>g.id===id)
  if(kind==='plugin')test.enter(m(q))
  else if(kind==='shop')test.shops.visit(q)
  else if(kind==='place')test.enter(__places.visit(q))
  else if(kind==='home'){m('maakler').pick(q);test.enter(m('maakler'))}
  else if(kind==='school')(await import('./vabaohu-school.js')).lesson({},()=>{})
  else if(kind==='silo')(await import('./zurr-silo.js')).visit(()=>{})
  else if(kind==='bus')test.busstationHall.enter(0)
  else if(kind==='mall')test.mall.enter()
},how)
const state=page=>page.evaluate(()=>({in:g.w.game?.id||'',x:g.p.x,z:g.p.z,a:g.p.a,ways:(g.w.ways||[]).map(({x,z,a,half})=>({x,z,a,half})),busy:!!g.w.game?.busy?.()}))
// Walks at the door, looking at it again and again, until out or the time is up.
const walk=(page,ms)=>page.evaluate(ms=>new Promise(done=>{
  const t=performance.now(),from=g.w.game?.id;let last=0,x=g.p.x,z=g.p.z
  const f=()=>{
    const now=performance.now()-t
    if(g.w.game?.id!==from||now>ms)return done(g.w.game?.id!==from?Math.round(now):0)
    const d=g.w.ways.reduce((b,q)=>!b||Math.hypot(q.x-g.p.x,q.z-g.p.z)<Math.hypot(b.x-g.p.x,b.z-g.p.z)?q:b,null)
    if(d){
      // Round what stands between: a sidestep when nothing moves.
      if(now-last>400){const stuck=Math.hypot(g.p.x-x,g.p.z-z)<.15;x=g.p.x;z=g.p.z;last=now;window.__side=stuck&&Math.hypot(d.x-x,d.z-z)>1?(window.__side||1)*-1.0:0}
      g.p.a=Math.atan2(g.p.x-d.x,g.p.z-d.z)+(window.__side||0)
    }
    requestAnimationFrame(f)
  };f()
}),ms)
async function check(page,[name,how]){
  const row={name,ok:false,note:''};rows.push(row)
  try{
    const fail=n=>{row.note=n;bad.push(name+': '+n)}
    if(name==='prangli')await page.evaluate(()=>{g.net.math={holder:{name:g.p.name,until:'homseni'}}}) // the week's holder only
    await page.keyboard.down('w');await enter(page,how);await sleep(900);await page.keyboard.up('w')
    let s=await state(page);if(!s.in)return fail('thrown straight back out')
    await enterReady(page)
    if(['bus','mall'].includes(how[0])){ // doorways of their own, by where one stands
      const at=await page.evaluate(k=>{const d=k==='bus'?test.busstationHall.doors[0].inside:test.mall.plan.doors[0].inside;g.w.warp(d.x,d.z,d.a+Math.PI);if(d.y)g.p.y=d.y+.09;return d},how[0])
      await page.keyboard.down('w');const out=await page.waitForFunction(()=>!g.w.game,null,{timeout:5000}).then(()=>true,()=>false);await page.keyboard.up('w')
      row.ok=out;if(!out)fail('its own doorway does not let out '+JSON.stringify(at));return
    }
    if(!s.ways.length)return fail('no door')
    if(name==='poker')await page.evaluate(()=>{g.p.a=Math.atan2(-g.p.x,-g.p.z)+Math.PI}) // stands up by walking away
    const d=s.ways.reduce((b,q)=>!b||Math.hypot(q.x-s.x,q.z-s.z)<Math.hypot(b.x-s.x,b.z-s.z)?q:b,null)
    if(o.shots){await page.evaluate(d=>{window.__was=[g.p.x,g.p.z];g.w.warp(d.x+Math.sin(d.a)*3.4,d.z+Math.cos(d.a)*3.4,Math.atan2(Math.sin(d.a),Math.cos(d.a)))},d);await sleep(700);await page.screenshot({path:o.shots+'/'+name+'.png'});await page.evaluate(()=>{[g.p.x,g.p.z]=__was})}
    if(Math.hypot(d.x-s.x,d.z-s.z)>7)await page.evaluate(d=>g.w.warp(d.x+Math.sin(d.a)*3,d.z+Math.cos(d.a)*3,Math.atan2(Math.sin(d.a),Math.cos(d.a))),d)
    await page.keyboard.down('w');let ms=await walk(page,5000)
    if(!ms)await page.evaluate(()=>{const d=g.w.ways[0];g.w.warp(d.x+Math.sin(d.a)*.9,d.z+Math.cos(d.a)*.9,Math.atan2(Math.sin(d.a),Math.cos(d.a)))}),row.via='from before the door, ',ms=await walk(page,3000);await page.keyboard.up('w');await sleep(120)
    s=await state(page);const said=await page.evaluate(()=>window.__said.includes('Voor käib'))
    if(!ms||s.in){const p=await state(page);return fail('still inside at '+p.x.toFixed(2)+','+p.z.toFixed(2)+' door '+JSON.stringify(d))}
    if(['arena','ctf'].includes(name)&&!said)return fail('no word about the round')
    // A wall ahead within two metres outside: the way out would face the house.
    const wall=await page.evaluate(()=>{const {x,z,a,y}=g.p,hit=r=>g.G.walls.some(b=>b.line&&b.h>y+1&&__in(b,x-Math.sin(a)*r,z-Math.cos(a)*r));return [.8,1.6].some(hit)})
    if(wall)return fail('faces the house outside')
    row.ok=true;row.note=(row.via||'')+(ms/1000).toFixed(1)+' s'+(said?' · said the round is on':'')
  }catch(e){row.note=e.message.slice(0,160);bad.push(name+': '+row.note)}
  finally{await page.evaluate(()=>{if(g.w.game)test.exit()}).catch(()=>{})}
}
const enterReady=page=>page.evaluate(async()=>{window.__in??=(await import('./city.js')).inside;await new Promise(r=>requestAnimationFrame(r))})
const only=o.only?.split(','),todo=only?list.filter(([n])=>only.includes(n)):list,total=todo.length
const run=async page=>{for(;;){const q=todo.shift();if(!q)return;await check(page,q)}}
const pages=[probe,...await Promise.all(Array.from({length:Math.min(+o.pages,total)-1},(_,i)=>join('Uks'+(i+1))))]
await Promise.all(pages.map(run))
console.log('rooms done '+((Date.now()-t0)/1000).toFixed(0)+' s')
for(const r of rows)if(!r.ok)console.log('BAD '+r.name+' '+r.note)
if(!only){
  const say=(ok,name,note='')=>{rows.push({name,ok,note});if(!ok)bad.push(name+' '+note)}
  // Two in one room: only the one who walks out is out.
  const [a,b]=pages;await enter(a,['plugin','boutique']);await enter(b,['plugin','boutique']);await sleep(800)
  await a.keyboard.down('w');const ms=await walk(a,6000);await a.keyboard.up('w');await sleep(500)
  say(ms>0&&!(await state(a)).in&&(await state(b)).in==='boutique','two players','the other stays inside '+JSON.stringify([ms,(await state(a)).in,(await state(b)).in]))
  // The stick of a gamepad, then the finger.
  await b.evaluate(()=>{const n=Array.from({length:17},()=>({pressed:false,touched:false,value:0}));window.__pad={id:'Made-up Pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,-1,0,0],buttons:n,get timestamp(){return performance.now()}};navigator.getGamepads=()=>[__pad];dispatchEvent(new Event('gamepadconnected'))})
  say(await walk(b,7000)>0,'gamepad','the stick walks out')
  const errors=pages.flatMap(p=>p.errors);for(const p of pages)await p.close()
  pages.length=0;pages.push({errors})
  const phone=await join('Uks9',{newPage:q=>browser.newPage({...q,viewport:{width:844,height:390},hasTouch:true,isMobile:true})})
  await enter(phone,['plugin','bar']);await sleep(1500)
  const at=await phone.evaluate(()=>{const e=document.querySelector('#pad .stick'),r=e?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]})
  const cdp=await phone.context().newCDPSession(phone),touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1],id:1}]:[]})
  if(at){await touch('touchStart',at);await touch('touchMove',[at[0],at[1]-60])}
  say(!!at&&await walk(phone,7000)>0,'phone','the touch stick walks out')
}
for(const p of pages)if(p.errors.length)bad.push('page errors: '+[...new Set(p.errors)].slice(0,3).join(' | '))
rows.sort((a,b)=>a.name<b.name?-1:1);for(const r of rows)console.log((r.ok?'ok   ':'BAD  ')+r.name.padEnd(22)+r.note)
console.log('no door on purpose: '+Object.entries(outdoors).map(([k,v])=>k+' ('+v+')').join(', '))
console.log((bad.length?'VIGU '+bad.length+'\n'+bad.join('\n'):'KORRAS')+' · '+rows.length+' checks · '+((Date.now()-t0)/1000).toFixed(0)+' s')
await browser.close();process.exit(bad.length?1:0)
