// B2079: life with the big yacht in the running game, two pages: the owner by the real keys, by touch or by a made-up controller, a friend by
// the keys. Bought and ordered in the phone, the friend sent away and then invited, both aboard; the wheel, the hot tub, a helicopter on the pad while
// the ship goes, flown off it and landed on it again, the rubber boat, and all of it there after a reload. (How still the deck is: yacht-deck-check.mjs.)
//   DEBUG=1 PORT=9110 MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/yacht-check.mjs http://127.0.0.1:9110 [folder for pictures] [--input keys|touch|pad]
import {boughtCraft} from './salon-buy.mjs' // B2344, B2345
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {hand,plug} from './pad-hand.mjs'

const argv=process.argv.slice(2),k=argv.indexOf('--input'),input=k<0?'keys':argv.splice(k,2)[1],[url='http://127.0.0.1:9110',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name);return yes}
const home=[-90,-1618]
async function join(name,kind){
  const touch=kind==='touch',wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{...parseArgs(['--at','0,0']),size:touch?[844,390]:[1280,720],hud:true,'no-freeze':true,init:kind==='pad'?plug:undefined},name),{page}=side
  await page.evaluate(async()=>{window.g=await import('./game.js');window.Y=await import('./yacht-rules.js');setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');g.p.input=g.net.now()},300)})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:100000,polling:200})
  return side
}
const [A,B]=await Promise.all([join('omanik',input),join('kaaslane')]),a=A.page,b=B.page,h=input==='pad'?hand(a):null
const shot=(page,n)=>out&&page.screenshot({path:`${out}/${input}-${n}.jpg`,type:'jpeg',quality:88})
const until=async(f,ms=6000)=>{const t=Date.now();let v;while(!(v=await f())&&Date.now()-t<ms)await sleep(150);return v}
const press=async page=>page===b?b.keyboard.press('KeyE'):h?h.press('X',120,250):input==='touch'?a.locator('#pad .act').tap():a.keyboard.press('KeyE')
const hint=page=>page.evaluate(()=>g.G.action?.text||g.G.action?.label||'')
const offers=(page,re,ms=5000)=>until(async()=>re.test(await hint(page)),ms)
const toast=page=>page.evaluate(()=>document.querySelector('#toast')?.innerText||'')
const pick=async re=>{
  if(h)return h.pick(re,160)
  if(input==='touch'){
    const at=await a.evaluate(async s=>{const b=[...document.querySelectorAll('#phone button,#phoneApps button')].filter(b=>b.getClientRects().length&&new RegExp(s,'i').test(b.innerText.trim())).at(-1);if(!b)return null
      b.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,250));const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.height]},re.source)
    if(!at)throw Error('no button '+re);if(at[2]<38.5)ok('large enough for a finger: '+re.source,false,at[2]);return a.touchscreen.tap(at[0],at[1])
  }
  for(let i=0;i<160;i++){if(await a.evaluate(s=>{const e=document.activeElement;return e?.matches('button')&&new RegExp(s,'i').test(e.innerText)&&!!e.closest('#phone,#phoneApps')},re.source))return a.keyboard.press('Enter');await a.keyboard.press('Tab')}
  throw Error('Tab does not get to '+re)
}
const phone=async on=>{
  if(await a.evaluate(()=>g.phoneApp.open)===on)return
  if(h)on?await h.press('View',80,900):await (async()=>{for(let i=0;i<5&&await a.evaluate(()=>g.phoneApp.open);i++)await h.press('B',80,350)})()
  else if(input==='touch')on?await a.evaluate(()=>document.querySelector('#phoneButton').click()):await a.locator('#phoneShut').tap()
  else await a.keyboard.press('KeyO')
  await sleep(700)
}
const autod=async()=>{await phone(true);if(await a.evaluate(()=>g.phoneApp.app)!=='autod'){await pick(/^Sõidukid$/);await sleep(600)}}
// The stick or the keys ahead (and to the side) for a while; up and down for the helicopter.
const hold=async(what,ms)=>{
  if(h){const s={right:[1,0]}[what];if(s)return h.stick(...s,ms);const t={up:'RT',down:'LT',gas:'RT',back:'LT'}[what];await h.set(t,1);await sleep(ms);return h.set(t,0)}
  if(input==='touch')return a.evaluate(async([what,ms])=>{
    const f=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,clientX:x,clientY:y}));window.Element.prototype.setPointerCapture=()=>{}
    const el=document.querySelector(what==='up'?'#pad [data-key="Space"]':what==='down'?'#pad [data-key="ShiftLeft"]':'#pad .stick'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,[u,v]={gas:[0,-52],back:[0,52],right:[52,0]}[what]||[0,0]
    f(el,'pointerdown',x,y);if(u||v)f(el,'pointermove',x+u,y+v);await new Promise(q=>setTimeout(q,ms));f(el,'pointerup',x,y)},[what,ms])
  const c={up:'Space',down:'ShiftLeft',gas:'KeyW',back:'KeyS',right:'KeyD'}[what];await a.keyboard.down(c);await sleep(ms);await a.keyboard.up(c)
}
const send=(page,o)=>page.evaluate(async o=>{await new Promise(r=>setTimeout(r,700));return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was?.(m);res(m)};g.net.send({autod:o});setTimeout(()=>res(null),3000)})},o)
// A leap out to sea shows the game's loading picture for a while.
const loaded=async page=>{await sleep(500);return until(()=>page.evaluate(()=>!test.loading?.active&&!debug.landing),25000)}
const deck=page=>page.evaluate(()=>g.p.deck||null)
const at=(page,id,q)=>page.evaluate(([id,q])=>test.yacht.put(id,q),[id,q])
const ship=(page,id)=>page.evaluate(id=>{const s=test.yacht.ships.get(id);return s?.pose&&{...s.pose,v:s.v}},id)
// Where the helicopter of the ship is drawn, in the ship's frame of that page.
const copter=(page,id)=>page.evaluate(id=>{const s=test.yacht.ships.get(id)?.pose;let o=null;g.outside.traverse(q=>{if(!o&&q.visible&&/^Kopter Sääsk/.test(q.name))o=q});if(!o||!s)return null;const w=o.getWorldPosition(o.position.clone()),l=Y.toShip(s,w.x,w.y,w.z);return [+l.x.toFixed(2),+l.y.toFixed(2),+l.z.toFixed(2)]},id)
try{
  await a.evaluate(()=>test.bank.purse.change(900000,'test'));await sleep(700)
  const c0=await a.evaluate(()=>test.bank.purse.cash)
  await autod();await pick(/^Jahid$/);await sleep(400);await shot(a,'pood');ok('the phone has its price and the way, and sells none',await a.evaluate(()=>/Juhata kohale/.test(document.querySelector('#autodApp').innerText)&&!/Osta/.test(document.querySelector('#autodApp').innerText)));await phone(false)
  const buy=await boughtCraft(a,'merineitsi');if(!buy.bought)throw Error('not bought '+buy.error);await sleep(1000)
  const c1=await a.evaluate(()=>test.bank.purse.cash);ok('bought at the quay',c0-c1===450000,[c0,c1])
  await autod();await pick(/^Minu$/);await sleep(400);await pick(/^Too siia$/);await sleep(1200);await shot(a,'minu')
  const id=await a.evaluate(()=>[...test.yacht.ships.keys()].find(k=>k!=='naidisjaht')),s0=await ship(a,id),s1=await until(()=>ship(b,id))
  if(!ok('it lies on the sea, at one place for both',!!s0&&!!s1&&Math.hypot(s0.x-s1.x,s0.z-s1.z)<.05,[s0,await toast(a)]))throw Error('no ship')
  // The friend climbs up uninvited, then comes by invitation.
  await b.evaluate(id=>{const s=test.yacht.ships.get(id).pose;Object.assign(g.p,Y.toWorld(s,{x:0,y:-1,z:28.2,a:0}));g.G.vy=0;g.net.update()},id);await loaded(b)
  ok('out of the water one is offered to climb up',await offers(b,/Roni jahile/),await hint(b));await press(b);await sleep(900);ok('but not uninvited',!await deck(b)&&/kutsutud/.test(await toast(b)),await toast(b))
  await pick(/^Kutsu$/);await sleep(900);ok('the invitation comes',await b.evaluate(()=>test.yachtPlay.asks.length)===1,await toast(b))
  await b.keyboard.press('KeyO');await sleep(900);await b.evaluate(()=>g.phoneApp.use('autod'));await sleep(500);await shot(b,'kutse')
  await b.locator('#autodApp button',{hasText:/^Tulen$/}).click({timeout:4000});ok('invited, the friend is taken aboard',await until(async()=>(await deck(b))?.id===id),await deck(b))
  await pick(/^Mine pardale$/);ok('the owner too',await until(async()=>(await deck(a))?.id===id),await toast(a));await loaded(a);await loaded(b);await phone(false);await sleep(700);await shot(a,'ahtris')
  // The wheel.
  await at(a,id,{x:0,y:6.12,z:-6.7,a:0});await at(b,id,{x:-2,y:3.25,z:12,a:.6});ok('the wheel is offered',await offers(a,/Võta rool/),await hint(a));await shot(a,'sild');await press(a)
  ok('the owner steers',await until(()=>a.evaluate(()=>!!g.G.wheel&&!!test.yacht.own)));const f0=await deck(b)
  for(let i=0;i<4&&!(await a.evaluate(()=>test.yacht.own?.lever>.8));i++)await hold('gas',1500);await sleep(6500);await hold('right',2500);await shot(a,'roolis');await shot(b,'kaasas')
  const u=await ship(a,id),v=await ship(b,id),f1=await deck(b);ok('it goes, and both see it go',Math.hypot(u.x-s0.x,u.z-s0.z)>12&&Math.hypot(u.x-v.x,u.z-v.z)<6&&u.v>2,[Math.round(Math.hypot(u.x-s0.x,u.z-s0.z)),+Math.hypot(u.x-v.x,u.z-v.z).toFixed(1),+u.v.toFixed(1)])
  ok('the friend stands where they stood',Math.hypot(f0.x-f1.x,f0.y-f1.y,f0.z-f1.z)<.02,[f0,f1])
  await press(a);ok('off the wheel, the ship goes on',await until(()=>a.evaluate(()=>!g.G.wheel&&Math.abs(test.yacht.own?.speed)>2)))
  // The hot tub, side by side.
  await at(a,id,{x:.75,y:6.4,z:3.4,a:0});ok('the hot tub is offered',await offers(a,/mullivanni/),await hint(a));await press(a);await at(b,id,{x:-.75,y:6.4,z:3.4,a:0});await offers(b,/mullivanni/);await press(b);await sleep(1200)
  ok('both sit in it',await b.evaluate(()=>!!g.p.bench&&g.net.players.some(q=>q.id!==g.net.id&&q.bench&&q.deck)));await a.evaluate(()=>{g.p.a+=2.3;g.G.pitch=.35});await sleep(500);await shot(a,'mullivann')
  await press(a);await press(b);await sleep(800);ok('and stand up on the deck',await a.evaluate(()=>!g.p.bench&&g.p.deck?.y>6))
  // A helicopter of one's own onto the pad while the ship goes, off it and back onto it.
  const m=await boughtCraft(a,'saask'),heli=m?.bought;await at(a,id,{x:.75,y:6.4,z:3.4,a:0});await sleep(900)
  const q=await a.evaluate(id=>{const q=test.own.place('saask',g.p,id);return q&&{x:q.x,y:q.y,z:q.z,a:q.a,on:q.on}},heli),r=await send(a,{call:{id:heli,...q}});ok('a helicopter comes onto the pad',!!q?.on&&r?.called===heli,[q,r?.error])
  await sleep(1500);const h0=await Promise.all([copter(a,id),copter(b,id)]);await sleep(3000);const h1=await Promise.all([copter(a,id),copter(b,id)]);ok('and stands still on it in both pages while the ship goes',[...h0,...h1].every(q=>q&&Math.hypot(q[0],q[1]-3.2,q[2]-15.2)<.06),[h0,h1])
  await at(a,id,{x:2.9,y:3.25,z:15.2,a:1.57});await offers(a,/lenda/);await press(a);ok('the owner gets in',await until(()=>a.evaluate(()=>!!g.G.heli)));await sleep(3200);await shot(b,'kopter')
  await hold('up',4200);const w=await a.evaluate(()=>g.G.heli&&{landed:g.G.heli.landed,y:g.G.heli.y});ok('it takes off from the ship',w&&!w.landed,w);await sleep(600);await shot(a,'ohus')
  await a.evaluate(id=>{const s=test.yacht.ships.get(id),q=Y.toWorld(s.pose,{x:.4,y:9.5,z:15,a:0});Object.assign(g.G.heli,{x:q.x,y:q.y,z:q.z,a:q.a,vx:-Math.sin(s.pose.a)*s.v,vz:-Math.cos(s.pose.a)*s.v,vy:0} /* as fast as the ship */)},id)
  for(let i=0;i<8&&!await a.evaluate(()=>!g.G.heli||g.G.heli.landed);i++)await hold('down',900)
  ok('and lands on it again',await a.evaluate(()=>!!g.G.heli?.landed&&!!g.p.deck));await sleep(500);await press(a);await sleep(1000);ok('out of it onto the deck',!!(await deck(a))&&await a.evaluate(()=>!g.G.heli),await deck(a))
  const h2=await copter(b,id);ok('there it stands for the friend',!!h2&&Math.abs(h2[1]-3.2)<.06,h2)
  // Stop, and the rubber boat.
  await at(a,id,{x:0,y:6.12,z:-6.7,a:0});await offers(a,/Võta rool/);await press(a);await sleep(400);await hold('back',2600);await until(()=>a.evaluate(()=>{const o=test.yacht.own;if(o&&Math.abs(o.speed)<2&&o.lever<0)o.lever=0;return !o||Math.abs(o.speed)<.1&&!o.lever}),16000);await a.evaluate(()=>{if(test.yacht.own)test.yacht.own.lever=0});await press(a);await sleep(2600)
  const lies=await Promise.all([a,b].map(p=>p.evaluate(id=>[g.net.state['craft:'+id].owner??null,test.yacht.ships.get(id).pose.x,test.yacht.ships.get(id).pose.z],id)));ok('stopped, it lies there for both',lies.every(l=>l[0]===null)&&Math.hypot(lies[0][1]-lies[1][1],lies[0][2]-lies[1][2])<.05,lies)
  await at(b,id,{x:-4.2,y:.75,z:22.8,a:1.57});ok('the rubber boat is offered',await offers(b,/kummipaat/),await hint(b));await press(b);await sleep(700);await b.keyboard.down('KeyW');await sleep(2500);await b.keyboard.up('KeyW');await shot(b,'kummipaat')
  const t=await b.evaluate(()=>[!!g.G.boat,g.p.tender||'']);ok('it goes',t[0]&&t[1]===id&&!await deck(b),t);await sleep(4500)
  await b.evaluate(id=>{const s=test.yacht.ships.get(id).pose,q=Y.toWorld(s,{x:-8,y:0,z:23,a:0});Object.assign(g.G.boat,{x:q.x,z:q.z,a:q.a,speed:0})},id);ok('beside the ship one may come aboard',await offers(b,/Astu jahile/),await hint(b));await press(b);ok('and is',await until(async()=>!!await deck(b)),await toast(b))
  // From the shore side: the whole ship, once with the picture of a passer-by.
  await a.evaluate(id=>{const s=test.yacht.ships.get(id).pose;window.__before={...s}},id)
  const hurt=await Promise.all([a,b].map(p=>p.evaluate(()=>g.w.stats?.health)));ok('nobody was hurt aboard',hurt.every(h=>h===100),hurt)
  // Reload.
  if(input==='keys'){
    const p0=await ship(a,id);await a.goto(url+'/?test');await a.locator('#join button[type=submit]').click({timeout:15000}).catch(()=>{})
    await until(()=>a.evaluate(async()=>{window.g=await import('./game.js');window.Y=await import('./yacht-rules.js');return g.net.online&&!!window.test?.yacht&&!!window.test?.bank?.purse?.ready}).catch(()=>false),60000);await sleep(6000);const p1=await until(()=>ship(a,id),12000);ok('after a reload it is where it was',!!p1&&Math.hypot(p0.x-p1.x,p0.z-p1.z)<.1,[p0,p1]);const l=await send(a,{view:true});ok('and still the owner\'s, the helicopter too',l?.crafts?.length===2&&l.crafts.every(c=>c.out),l?.crafts?.map(c=>[c.type,c.out]))
    console.log('  after the reload the owner is',JSON.stringify(await a.evaluate(()=>[g.p.x,g.p.y,g.p.z,g.p.deck||null,!!g.p.swimming])));await shot(a,'uuesti')
  }
}catch(e){ok('to the end',false,String(e.message).slice(0,400))}
ok('no page errors',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].slice(0,4));await browser.close()
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+input+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
