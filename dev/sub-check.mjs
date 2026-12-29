// B2092: a submarine of one's own in the running game, by the real keys, by touch and by a made-up controller, while a second player in
// another one watches: boarding, driving, diving and keeping the depth, what is drawn under water, the window and the periscope, passing
// under somebody, running out of air, a reload and a broken connection below, going ashore.
//   DEBUG=1 PORT=9110 MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/sub-check.mjs http://127.0.0.1:9110 [folder for pictures] [--input keys|touch|pad]
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {hand,plug} from './pad-hand.mjs'

const argv=process.argv.slice(2),k=argv.indexOf('--input'),input=k<0?'keys':argv.splice(k,2)[1],[url='http://127.0.0.1:9110',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const socket=()=>{const w=globalThis,W=w.WebSocket;w.__ws=[];w.WebSocket=class extends W{constructor(...a){super(...a);w.__ws.push(this)}};try{w.sessionStorage.setItem('resume-test','1')}catch{}}
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+input+' · '+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const home=[-90,-1618],bay=[-60,-2250]
const eyes=async page=>{await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(globalThis.__cut?.active())globalThis.__cut.stop('check');g.p.input=g.net.now()},300)});await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})}
async function join(name,{touch=false,pad=false}={}){
  const wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{...parseArgs(['--at','0,0','--time','13:00']),size:touch?[844,390]:[1280,720],hud:true,'no-freeze':true,init:pad?plug:socket},name),{page}=side
  await eyes(page)
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:100000,polling:200})
  return side
}
// Bought and brought by the server's own messages (the shop itself: dev/own-craft-check.mjs); then the player stands at its side.
const own=(page,type)=>page.evaluate(async type=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=async o=>{await wait(450);return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m)};g.net.send({autod:o});setTimeout(()=>res({timeout:true}),4000)})}
  const {craftBy}=await import('./autod-rules.js'),c=craftBy[type];test.bank.purse.change(300000,'test');await wait(900)
  const b=await say({buy:{type,color:c.paints[1],price:c.price}});if(!b.bought)return b
  const q=test.own.place(type);if(!q)return {error:'no place'}
  const r=await say({call:{id:b.bought,x:q.x,y:q.y,z:q.z,a:q.a}});if(!r.called)return r
  await wait(500);Object.assign(g.p,{x:q.step.x,z:q.step.z,y:q.step.y});g.G.vy=0;g.net.update();await wait(1300);return {id:b.bought,berth:q}
},type)
const state=page=>page.evaluate(()=>{const b=g.G.boat,s=b?.dive;return b&&{x:b.x,z:b.z,a:b.a,v:b.speed,d:s?.depth,air:s?.air,power:s?.power,rise:s?.rise,deep:!!g.G.deep,y:g.p.y,id:b.own?.id,floor:test.sub.floor(),me:g.net.id}})
const put=(page,x,z,a,d)=>page.evaluate(([x,z,a,d])=>Object.assign(g.G.boat,{x,z,a,speed:0})&&(g.G.boat.dive.depth=d,g.G.boat.dive.sink=0,g.net.update()),[x,z,a,d])

const [one,two]=[await join('sub-'+input,{touch:input==='touch',pad:input==='pad'}),await join('sub-watch')],{page}=one,h=input==='pad'?hand(page):null
const shot=(n,who=page)=>out&&who.screenshot({path:`${out}/sub-${input}-${n}.jpg`,type:'jpeg',quality:88})
const press=async code=>{
  if(h)return h.press(code==='KeyB'?'Y':'X',120,250)
  if(input==='touch')return page.evaluate(code=>{const el=document.querySelector(code==='KeyB'?'#pad [data-key="KeyB"]':'#pad .act');if(!el)throw Error('no button '+code);const r=el.getBoundingClientRect(),o={pointerId:9,pointerType:'touch',bubbles:true,cancelable:true,clientX:r.x+9,clientY:r.y+9};globalThis.Element.prototype.setPointerCapture=()=>{};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o));el.click()},code)
  await page.keyboard.press(code)
}
const hold=async(what,ms)=>{
  if(h){if(what==='ahead')return h.stick(0,-1,ms);const b=what==='up'?'RT':'LT';await h.set(b,1);await sleep(ms);return h.set(b,0)}
  if(input==='touch')return page.evaluate(async([what,ms])=>{
    const f=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,clientX:x,clientY:y}));globalThis.Element.prototype.setPointerCapture=()=>{}
    const el=document.querySelector(what==='up'?'#pad [data-key="Space"]':what==='down'?'#pad [data-key="ShiftLeft"]':'#pad .stick'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(Math.min(r.width,r.height)<44)throw Error('too small for a finger: '+what)
    f(el,'pointerdown',x,y);if(what==='ahead')f(el,'pointermove',x,y-52);await new Promise(q=>setTimeout(q,ms));f(el.isConnected?el:document.body,'pointerup',x,y)
  },[what,ms])
  const c={up:'Space',down:'ShiftLeft',ahead:'KeyW'}[what];await page.keyboard.down(c);await sleep(ms);await page.keyboard.up(c)
}
const until=async(fn,ms=9000)=>{const t=Date.now();let s;while(Date.now()-t<ms){s=await state(page);if(s&&fn(s))return s;await sleep(200)}return s}

const mine=await own(page,'vaatleja'),hint=await page.evaluate(()=>g.G.action?.label||g.G.action?.text||'')
await press('KeyE');await sleep(1000);let s=await state(page)
ok('boarded by the hint',s?.id===mine.id,[mine,hint]);if(!s){await browser.close();process.exit(1)}
await hold('down',900);ok('it does not dive at the quay',(await state(page)).d===0,s.floor)
await page.evaluate(()=>test.deep.prepare());await put(page,...bay,.3,0);await sleep(1500);await shot('surface')
// Until the pictures come steadily again (the world below is made ready, the town behind it loads).
await page.waitForFunction(()=>test.deep.warm>=2,null,{timeout:30000});await page.waitForFunction(()=>test.town.waterAt(g.p.x,g.p.z)!==undefined&&!test.loading?.active);await page.evaluate(async()=>{for(let n=0,was=performance.now(),end=was+15000;n<40&&was<end;){await new Promise(requestAnimationFrame);const t=performance.now();n=t-was<70?n+1:0;was=t}})
const a=await state(page);await hold('ahead',3000);s=await state(page);ok('it sails',Math.hypot(s.x-a.x,s.z-a.z)>3.5&&s.d===0,[Math.hypot(s.x-a.x,s.z-a.z).toFixed(1),s.v])
await page.evaluate(()=>{globalThis.__seen=[];for(const e of ['keydown','keyup','blur'])addEventListener(e,v=>globalThis.__seen.push(e+' '+(v.code||'')+' '+g.G.boat?.dive?.depth.toFixed(1)),true)});await hold('down',6500);await sleep(1500);const held=await state(page);await sleep(2500);s=await state(page)
ok('it dives and keeps its depth',held.d>4&&Math.abs(s.d-held.d)<.25&&s.deep,[held.d,s.d,s.floor,await page.evaluate(()=>globalThis.__seen)]);await shot('below')
const world=await page.evaluate(()=>({town:g.scene.children.filter(o=>o.visible&&!o.isLight&&o.name!=='Vee all').map(o=>o.name||o.type),floor:test.deep.made.squares.filter(q=>q.o.visible).length,cam:g.camera.position.y,sea:test.sub.level(g.p.x,g.p.z)}))
ok('nothing of the town is drawn below, the floor is there',!world.town.length&&world.floor>=25&&world.cam<world.sea,world)

// The second player in another submarine, beside and under water: one place, one depth.
const her=await own(two.page,'aknalaev');await two.page.keyboard.press('KeyE');await sleep(1000)
await two.page.evaluate(()=>test.deep.prepare());await two.page.waitForFunction(()=>test.deep.warm>=2||(g.G.boat&&test.deep.made&&(g.G.boat.dive.depth=0,false)),null,{timeout:30000})
s=await state(page);await put(two.page,s.x+16,s.z+4,s.a+.5,Math.max(4.6,s.d));await sleep(3500)
const seen=await two.page.evaluate(id=>{const q=g.net.players.find(q=>q.id===id),c=test.sub.copies.get(id);return {d:q?.sub?.d,at:c?.g.visible&&[c.g.position.x,c.g.position.y,c.g.position.z],deep:!!g.G.deep}},s.me);s=await state(page)
ok('the other player sees it at its place and depth',seen.deep&&!!seen.at&&Math.hypot(seen.at[0]-s.x,seen.at[1]-s.y,seen.at[2]-s.z)<.6&&Math.abs(seen.d-s.d)<.1,[seen,[s.x,s.y,s.z]]);await shot('two',two.page)
// Under somebody at the surface it does not come up.
await put(two.page,s.x,s.z,s.a,0);await put(page,s.x,s.z,s.a,7);await sleep(900);await hold('up',4500);s=await state(page);ok('it does not come up under another',s.d>4,s.d)
await put(two.page,s.x+60,s.z+30,s.a,0);await sleep(700)

await put(page,s.x,s.z,s.a,8);await sleep(900);await press('KeyB');await sleep(700);ok('B: the window in the bow',await page.evaluate(()=>test.sub.window),s.d);await shot('window');await press('KeyB')
await put(page,s.x,s.z,s.a,4);await sleep(900);await press('KeyB');await sleep(800)
const scope=await page.evaluate(()=>({bino:!!g.G.bino,up:g.camera.position.y-test.sub.level(g.p.x,g.p.z),deep:!!g.G.deep}));ok('B near the surface: the periscope over the water',scope.bino&&scope.up>1&&!scope.deep,scope);await shot('periscope');await press('KeyB');await sleep(500)

// Kept over a broken connection and a reload, below.
await put(page,s.x,s.z,s.a,8);await sleep(1200)
if(input!=='pad'){
  await sleep(1600);await page.evaluate(()=>history.replaceState(null,'','/?test'));await page.reload();await page.waitForFunction(()=>globalThis.test?.sub&&globalThis.test.bank,null,{timeout:60000});await eyes(page)
  s=await until(q=>q.id===mine.id&&q.d>7,30000);ok('aboard again below after a reload',s?.id===mine.id&&s.d>7,s&&[s.id,s.d])
  await two.page.waitForFunction(id=>g.net.players.find(q=>q.id===g.net.state['craft:'+id]?.owner)?.sub?.d>7,mine.id,{timeout:9000}).catch(()=>{})
  const owner=await two.page.evaluate(id=>[g.net.state['craft:'+id]?.owner,g.net.players.find(q=>q.id===g.net.state['craft:'+id]?.owner)?.sub?.d],mine.id);ok('and for the other player too',owner[0]===s?.me&&owner[1]>7,owner)
  await page.waitForFunction(()=>test.deep.warm>=2,null,{timeout:30000});await sleep(1500)
  await page.evaluate(()=>globalThis.__ws.at(-1).close(4000,'check'));await sleep(1500);await page.waitForFunction(()=>g.net.online&&!!g.net.uid,null,{timeout:20000});await sleep(5500);s=await state(page)
  const kept=await two.page.evaluate(id=>[g.net.state['craft:'+id]?.owner,g.net.players.find(q=>q.id===g.net.state['craft:'+id]?.owner)?.sub?.d],mine.id);ok('a broken connection: still in it, for both',s?.id===mine.id&&s.d>6&&kept[0]===s.me&&kept[1]>6,[s?.d,kept])
}
// Out of air it comes up by itself, breathes and may dive again.
await page.evaluate(()=>{g.G.boat.dive.air=.012});s=await until(q=>q.air===0,14000);ok('the air runs out and it rises by itself',s.air===0&&s.rise,[s.air,s.d])
s=await until(q=>q.d===0,14000);ok('it is at the surface',s.d===0&&s.deep===false,s.d);const got=s.air;await sleep(4000);s=await state(page);ok('the air comes back',s.air>got+.1,[got,s.air]);await shot('surfaced')
// Ashore again.
const berth=mine.berth;await put(page,berth.x,berth.z,berth.a,0);await page.waitForFunction(()=>!test.loading?.active&&/maale/.test(g.G.action?.label||''),null,{timeout:40000}).catch(()=>{});await sleep(1200);await press('KeyE');await sleep(1400)
const left=await page.evaluate(id=>({boat:!!g.G.boat,sub:g.p.sub,v:g.net.state['craft:'+id],wet:!!g.p.swimming,body:g.G.actors.get('me')?.body?.visible}),mine.id)
ok('ashore, and it lies there',!left.boat&&!left.sub&&left.v&&left.v.owner==null&&Math.hypot(left.v.x-berth.x,left.v.z-berth.z)<1&&left.body!==false,left)
ok('no errors on either page',!one.errors?.length&&!two.errors?.length,[one.errors,two.errors])
await browser.close();console.log((bad.length?'VIGA: '+bad.join('; '):'KORRAS')+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
