// B2107: the bin lorry's round played on real pages: the boss, the bins walked from the wall to the lift with the walking keys, the
// lift held and let go by eye, the troubles, the bridge, the pit and the pay. The lorry itself is set down at each stop (the drive is
// tools/waste-places.mjs --check's to prove). Needs a server with DEBUG=1.
//   node dev/waste-check.mjs --url http://127.0.0.1:PORT --part solo|two|touch|pad [--firm] [--seed 71] [--stops 99] [--shots DIR] [--film DIR]
// --firm (B2108): the round is one of the player's own firm, founded and given its first contract here by the same hands.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {hand as padHand,plug} from './pad-hand.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},part:{type:'string',default:'solo'},seed:{type:'string',default:'71'},stops:{type:'string',default:'99'},shots:{type:'string'},season:{type:'string',default:'summer'},time:{type:'string',default:'07:10'},film:{type:'string'},firm:{type:'boolean'}}})
const wait=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],errors=[],t0=Date.now()
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+((Date.now()-t0)/1000).toFixed(0)+'s '+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch(),part=o.part,touch=part==='touch',pad=part==='pad'
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext({...a,...touch&&{hasTouch:true,isMobile:true},...o.film&&{recordVideo:{dir:o.film,size:{width:1280,height:720}}}})).newPage()}
  const init=pad?o.firm?plug:()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));window.__pad={id:'Controller (check)',connected:true,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[{...window.__pad,timestamp:performance.now()}]}:undefined
  const {page}=await open(wrap,o.url,{size:touch?[844,390]:[1280,720],season:o.season,time:o.time,weather:'clear','no-freeze':true,hud:true,init},name)
  page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{
    window.g=await import('./game.js');g.p.name=name
    window.sent=[];const out=g.net.send;g.net.send=m=>{if(m.prygi)sent.push(JSON.stringify(m.prygi));return out.call(g.net,m)}
    setInterval(()=>{if(window.__cut?.active())window.__cut.stop('waste');g.p.input=g.net.now()},300)
    window.told=[];const see=new MutationObserver(()=>{const t=document.querySelector('#toast,.toast,#notice')?.textContent;if(t&&told.at(-1)!==t)told.push(t)});see.observe(document.body,{childList:true,subtree:true,characterData:true})
    // Walks through points by turning towards them; the walking itself is done by whoever holds the key.
    window.__walk=null
    g.onFrame(200.01,()=>{
      const q=window.__walk;if(!q)return
      const {p}=g,t=q.points[0];if(!t){window.__walk=null;return}
      const d=Math.hypot(t[0]-p.x,t[1]-p.z);if(d<(t[2]||.45)){q.points.shift();return}
      let a=Math.atan2(p.x-t[0],p.z-t[1])
      // Something in the way: a step to the side.
      if(g.G.elapsed>(q.look||0)){if(q.x!==undefined&&Math.hypot(p.x-q.x,p.z-q.z)<.12&&(q.held=(q.held||0)+1)>1){q.off=(q.off||0)>0?-1.1:1.1;q.until=g.G.elapsed+.7;q.held=0}q.x=p.x;q.z=p.z;q.look=g.G.elapsed+.35}
      if(g.G.elapsed<(q.until||0))a+=q.off
      p.a+=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a))*(q.fast?1:.14)
    })
  },name)
  const q={page,name};await hands(q);return q
}
// The keys, the finger or the controller.
async function hands(q){
  const {page}=q
  if(touch){
    const cdp=await page.context().newCDPSession(page),held=new Map(),send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...held.values()]})
    const down=async(id,at)=>{held.set(id,{...at,id});await send('touchStart')},up=async id=>{if(!held.delete(id))return;await send(held.size?'touchMove':'touchEnd')}
    q.walk=async on=>{if(!on)return up(1);await down(1,{x:110,y:300});held.set(1,{x:110,y:236,id:1});await send('touchMove')}
    q.e=async on=>{if(!on)return up(2);const b=await page.evaluate(()=>{const b=[...document.querySelectorAll('.act[data-key="KeyE"]')].find(b=>b.getBoundingClientRect().width);if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}});if(!b){await picture(q,'e-puudu');throw Error('no E button on the phone '+JSON.stringify(await page.evaluate(()=>({E:test.waste.prompt(),held:!!test.waste.own.held,modal:g.ui.modal,told:told.slice(-3),x:g.p.x,z:g.p.z,bins:test.waste.mine()?.v.bins}))))};if(b.h<44)say(false,'a button of '+Math.round(b.h)+' px');await down(2,{x:b.x,y:b.y})}
  }else if(pad){
    const press=(i,on)=>page.evaluate(([i,on])=>{window.__pad.buttons[i]={pressed:on,value:on?1:0}},[i,on])
    q.walk=on=>page.evaluate(on=>{window.__pad.axes=[0,on?-1:0,0,0]},on);q.e=on=>press(2,on);await press(12,true);await wait(150);await press(12,false)
  }else{q.walk=on=>page.keyboard[on?'down':'up']('KeyW');q.e=on=>page.keyboard[on?'down':'up']('KeyE')}
  q.tap=async()=>{await page.bringToFront();await q.e(true);await wait(110);await q.e(false);await wait(260)}
}
const label=q=>q.page.evaluate(()=>{g.runPrompt();return test.waste.prompt()||''})
const go=async(q,points,{slow=false,timeout=26000,until=null}={})=>{
  await q.page.bringToFront();await q.page.evaluate(points=>{window.__walk={points}},points);await q.walk(true)
  const ok=await q.page.waitForFunction(until||(()=>!window.__walk),null,{timeout,polling:30}).then(()=>true,()=>false)
  await q.walk(false);await q.page.evaluate(()=>{window.__walk=null});return ok
}
// The lorry set down somewhere else while nobody sits in it, by who drove it last.
const carry=async(q,x,z,a)=>{
  await teleport(q,x-Math.cos(a)*2.6,z+Math.sin(a)*2.6,a)
  await q.page.evaluate(([x,z,a])=>{const id=test.waste.mine().v.ride,{owner,...v}=g.net.rooms.city.values['ride:'+id];g.net.change({['ride:'+id]:{...v,x,z,a}})},[x,z,a]);await see(q,([x,z])=>{const v=test.waste.lorryOf(test.waste.mine().v.ride);return v&&Math.hypot(v.x-x,v.z-z)<.5&&v.o},[x,z],'');await wait(500)
}
const teleport=async(q,x,z,a)=>{await q.page.evaluate(([x,z,a])=>{debug.teleport(x,z,a);g.p.speed=0},[x,z,a]);await q.page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300});await wait(1700)}
const see=(q,fn,arg,what,timeout=9000)=>q.page.waitForFunction(fn,arg,{timeout,polling:80}).then(()=>{if(what)say(true,what);return true},async()=>{if(what){say(false,what);await picture(q,'viga');console.log('     '+JSON.stringify(await q.page.evaluate(()=>({E:test.waste.prompt(),ride:g.p.ride,x:+g.p.x.toFixed(1),z:+g.p.z.toFixed(1),held:!!test.waste.own.held,told:told.slice(-2),sent:sent.slice(-5),odd:test.waste.mine()?.v.odd,modal:g.ui.modal}))))}return false})
let shot=0
const picture=async(q,name)=>{if(!o.shots)return;await q.page.bringToFront();await q.page.screenshot({path:`${o.shots}/${part}-${String(++shot).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:88})}
const answer=async(q,text)=>{
  if(!await see(q,t=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes(t)&&b.getBoundingClientRect().width),text,''))return say(false,'no answer „'+text+'“')
  const b=q.page.locator('button:visible',{hasText:text}).first()
  if(touch)await b.tap();else if(pad){for(let i=0;i<6;i++){if(await q.page.evaluate(t=>document.activeElement?.textContent.includes(t),text))break;await q.page.evaluate(()=>{window.__pad.buttons[13]={pressed:true,value:1}});await wait(120);await q.page.evaluate(()=>{window.__pad.buttons[13]={pressed:false,value:0}});await wait(120)}await q.page.evaluate(()=>{window.__pad.buttons[0]={pressed:true,value:1}});await wait(120);await q.page.evaluate(()=>{window.__pad.buttons[0]={pressed:false,value:0}})}
  else await b.click();await wait(500)
}
// ---- B2108: from the door of the yard to the first round: the firm, its first customer, its lorry.
const app=q=>q.page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'')
const push=async(q,text,sel='#firmaApp button')=>{
  if(pad)await padHand(q.page).pick(text);else{const b=q.page.locator(sel,{hasText:text}).first();await b.scrollIntoViewIfNeeded();if(touch)await b.tap();else await b.click()}
  await see(q,()=>!test.wasteFirm.waiting,null,'');await wait(450)
}
const own=q=>q.page.evaluate(()=>test.wasteFirm.view)
async function found(a){
  const {page}=a
  await page.evaluate(async()=>{const {earn}=await import('./earn.js');for(let i=0;i<14;i++){earn(g.stats,900,'game');await new Promise(r=>setTimeout(r,110))}g.net.send({prygi:{test:{rounds:2}}})})
  const at=await page.evaluate(async()=>{const P=await import('./waste-firm-places.js'),A=await import('./waste-firm-art.js'),q=P.inYard(A.door.u,A.door.v+1.4),m=P.inYard(3,14);window.P=P;return {q,m,a:P.yard.a}})
  await teleport(a,at.m.x,at.m.z,at.a);await see(a,()=>!!test.wasteStreet.street.set?.lot,null,'the yard stands there',30000);await wait(1500);await picture(a,'ou-enne')
  await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[at.q.x,at.q.z,at.a]);await wait(1500);say(/Asuta prügifirma/.test(await label(a)),'E: '+await label(a));await a.tap();await wait(1200)
  say(/Asuta firma/.test(await app(a)),'the app lets one found it');await picture(a,'asutamine');const had=await page.evaluate(()=>Math.floor(g.stats.money))
  await push(a,'Asuta firma');await see(a,()=>!!test.wasteFirm.view,null,'founded');await picture(a,'tana');say(had-await page.evaluate(()=>Math.floor(g.stats.money))===650,'paid once')
  await push(a,'Vali leping');await picture(a,'lepingud')
  // The customer with the fewest bins of those that look for somebody.
  const id=await page.evaluate(()=>{const {rules:R,view:b}=test.wasteFirm,n=R.dayNumber(b.day);return R.offers(b,n).filter(p=>R.agrees(b,p,'tava',n)).sort((x,y)=>R.byId[x].bins-R.byId[y].bins)[0]}),name=await page.evaluate(id=>test.wasteFirm.rules.customers[id].name,id)
  if(pad){const h=padHand(page);await page.evaluate(id=>{document.querySelector('[data-key="klient-'+id+'"] button').setAttribute('aria-label','esimene klient')},id);await h.pick('esimene klient');await wait(900)}
  else{const b=page.locator('[data-key="klient-'+id+'"] button',{hasText:'Tavaline'}).first();await b.scrollIntoViewIfNeeded();if(touch)await b.tap();else await b.click();await wait(900)}
  say((await own(a)).deals.length===1,'the first contract: '+name);await push(a,'Ring');await wait(400);await picture(a,'ring')
  if(touch){const low=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button')].filter(e=>e.getClientRects().length).map(e=>[e.innerText,e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say(!low.length,'the buttons fit a thumb '+low.join(' | '))}
  await page.evaluate(()=>g.phoneApp.close?.(false));await wait(500)
  const l=await page.evaluate(()=>{const s=test.wasteStreet.stood[0];return s&&{x:s.at.x,z:s.at.z,a:s.at.a}});say(!!l,'the lorry stands in the yard');const [x,z]=local(l,-2.2,-1);await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[x,z,l.a+Math.PI/2]);await wait(1500)
  await picture(a,'auto');say(/Mine ringile/.test(await label(a)),'E: '+await label(a));await a.tap();return (await own(a)).till
}
// The round is over: the till has the customer's money.
async function paidOut(a,till){
  const v=await own(a),t=await a.page.evaluate(()=>told.slice(-6));say(v.today.bins>0&&v.today.paid>0&&!v.rounds.length,'the firm has its money: '+v.today.bins+' bins, €'+v.today.paid/100+', till '+till/100+' → '+v.till/100);console.log('     '+JSON.stringify(t))
  await a.page.evaluate(()=>test.wasteFirm.show('till'));await wait(900);await picture(a,'raha');await a.page.evaluate(()=>g.phoneApp.close?.(false))
}
const state=q=>q.page.evaluate(()=>{const m=test.waste.mine();return m&&{v:m.v,q:m.q,status:test.waste.status()}})
// The lift by eye: held while it goes slowly, let go when it is quick. haste: held all the way.
async function lift(q,haste){
  await wait(250);let on=false
  for(let i=0;i<120;i++){
    const l=await q.page.evaluate(()=>{const l=test.waste.own.lift;return l&&{v:l.s.v,y:l.s.y,out:l.s.out}});if(!l||l.out)break
    const want=haste||l.v<.34;if(want!==on){on=want;await q.e(on)}await wait(40)
    if(i===24)await picture(q,'tostuk')
  }
  if(on)await q.e(false)
}
const local=(v,u,w)=>[v.x+u*Math.cos(v.a)+w*Math.sin(v.a),v.z-u*Math.sin(v.a)+w*Math.cos(v.a)]
async function oneBin(q,i,s,v,{home=false,haste=false}={}){
  const {page}=q,back=[...s.way].reverse(),lift5=local(v,0,6.6)
  const side=await page.evaluate(([x,z,a])=>{const {p}=g;return (p.x-x)*Math.cos(a)-(p.z-z)*Math.sin(a)<0?-1:1},[v.x,v.z,v.a])
  const near=await page.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z),[s.x,s.z])
  const st=(await state(q)).v.bins[i],to=[st[2]+Math.sin(s.a)*1.15,st[3]+Math.cos(s.a)*1.15,.4]
  if(near>5)await go(q,[local(v,side*2.3,4.6),[...lift5,1],...back.map(p=>[...p,.7]),to])
  else await go(q,[to],{timeout:6000})
  for(let n=0;n<9;n++){
    const t=await label(q);if(/Võta kast/.test(t))break
    if(!t||/Välju|Istu/.test(t)){await go(q,[to],{timeout:3000});continue}
    if(!/lahti|Ava kaas|Tõsta|Õlita|kott|Kott/.test(t)){await go(q,[to],{timeout:3000});await wait(300);continue}
    if(n===0){console.log('     '+t);await picture(q,'mure')}
    await q.tap()
  }
  say(/Võta kast/.test(await label(q)),s.address+': E offers the bin');await q.tap()
  if(!await see(q,([i,me])=>{const m=test.waste.mine();return m&&m.v.bins[i][0]==='held'&&m.v.bins[i][1]===g.net.id},[i],'the bin is in the hands ('+st[5]+' kg)'))return false
  if(s.trouble==='naaber'&&st[9]&&(await state(q)).v.odd[(await state(q)).q.bins[i].stop]===1){
    await wait(1200);await picture(q,'naaber');await q.tap();await wait(400);console.log('     '+await label(q));if(/Õlita/.test(await label(q)))await q.tap();await wait(300);await see(q,k=>test.waste.mine().v.odd[k]===2,(await state(q)).q.bins[i].stop,'the wheels are oiled, the neighbour is content');await q.tap();await wait(500)
  }
  // Straight to the lift, the handle to the lorry: there the bin is swung round.
  const pts=[...s.way.map(p=>[...p,.7]),[...local(v,0,8.4),.8]];setTimeout(()=>picture(q,'veeremas').catch(()=>{}),2600)
  let ok=await go(q,pts,{timeout:40000});const held=()=>page.evaluate(()=>!!test.waste.own.held);if(!ok)say(false,'the walk to the lorry did not end')
  if(!await held()){say(false,'the bin did not stay in the hands: '+await page.evaluate(()=>told.at(-1)));return false}
  await go(q,[[...local(v,0,4.4),.2]],{timeout:9000,until:()=>/tõstukisse/.test(test.waste.prompt()||'')||!test.waste.own.held})
  if(!/tõstukisse/.test(await label(q)))console.log('     in the way: '+JSON.stringify(await page.evaluate(()=>{const {G,p}=g,b=test.waste.own.held?.b;if(!b)return null;const near=k=>G[k].filter(o=>{const x=o.x??o[0],z=o.z??o[1];return Math.hypot(x-b.x,z-b.z)<(k==='walls'?3:1.6)}).map(o=>({...o})).slice(0,4);return {b,p:[p.x,p.z,p.a,p.moving],props:near('props'),walls:near('walls'),bodies:near('bodies')}})).slice(0,1500))
  say(/tõstukisse/.test(await label(q)),'the bin is at the lift: '+await label(q));await picture(q,'tostuki-ees');await q.tap();await see(q,()=>!!test.waste.own.lift,null,'');const load=(await state(q)).v.load
  await lift(q,haste);await see(q,i=>test.waste.mine().v.bins[i][8]===1,i,'the bin is emptied');const now=(await state(q)).v
  say(now.load>=load,'load '+load+' → '+now.load+' kg'+(now.bins[i][6]?', '+now.bins[i][6]+' bags beside':''));await wait(500);await picture(q,'press')
  // The question about a find opens by itself and keeps every other prompt back: it is answered first, then come the bags.
  if(await page.evaluate(()=>!!test.waste.you?.ask)){await wait(2700);await picture(q,'leid');await answer(q,'Jätan endale');await see(q,()=>test.waste.log.length>0,null,'the odd find is written down')}
  if(haste&&now.bins[i][6]){await wait(3200);for(let n=0;n<5;n++){const b=(await state(q)).v.bins[i];if(!b[6])break;await go(q,[[b[11],b[12],1.2]],{timeout:5000});const text=await label(q);console.log('     '+b[6]+' bags, '+(await page.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z).toFixed(1),[b[11],b[12]]))+' m: '+text);if(/kott/i.test(text)){await q.tap();await page.waitForFunction(([i,n])=>test.waste.mine().v.bins[i][6]<n,[i,b[6]],{timeout:3000}).catch(()=>{})}}say(!(await state(q)).v.bins[i][6],'the bags are picked up')}
  if(home){
    await wait(2800);const b=(await state(q)).v.bins[i];await go(q,[[b[2]+Math.sin(v.a)*1.1,b[3]+Math.cos(v.a)*1.1,.5]],{timeout:6000});for(let n=0;n<16;n++){const t=await label(q);if(/Vii tühi/.test(t))break;if(/kott/i.test(t))await q.tap();await wait(300)}const at=await label(q);await q.tap();if(!await page.waitForFunction(()=>!!test.waste.own.held,null,{timeout:2500}).then(()=>true,()=>false)){console.log('     the empty bin did not come along: '+at+' → '+await label(q)+' '+JSON.stringify(await page.evaluate(()=>[g.p.x,g.p.z,sent.slice(-3),told.slice(-2),g.ui.modal])));await picture(q,'tyhi-kast');await q.tap();await wait(500)}
    await go(q,[...back.map(p=>[...p,.7]),[s.x+Math.sin(s.a)*2,s.z+Math.cos(s.a)*2,.6]],{timeout:30000});await q.tap();await see(q,i=>test.waste.mine().v.bins[i][10]===1,i,'the empty bin is back at its wall')
  }
  return true
}
// The loader rides on the step at the back while the other drives on.
async function stepRide(a,b,v){
  await intoCab(a,v);await wait(900);await b.page.bringToFront();await go(b,[[...local(v,1.2,6.6),.5],[...local(v,1,5.6),.3]],{timeout:12000});await wait(500);const t=await label(b);if(/Astu/.test(t))await b.tap();else console.log('     '+JSON.stringify(await b.page.evaluate(()=>({me:[g.p.x,g.p.y,g.p.z],offer:g.seats.offer(),others:g.net.players.map(q=>({x:q.x,y:q.y,z:q.z,ride:q.ride,speed:q.speed,wear:q.wear,seat:q.seat,room:q.room}))}))))
  if(!await see(b,()=>!!g.p.seat,null,'on the step at the back: '+t))return
  const from=await b.page.evaluate(()=>({x:g.p.x,z:g.p.z,at:g.p.seat.at}));say(from.at>1,'seat '+from.at);await picture(b,'astmel')
  await a.page.bringToFront();await a.page.keyboard.down('KeyW');await wait(2600);await a.page.keyboard.up('KeyW');await picture(a,'astmel-juht');await a.page.keyboard.down('KeyS');await wait(900);await a.page.keyboard.up('KeyS')
  await wait(1500);await b.page.bringToFront();await wait(700);const to=await b.page.evaluate(()=>({x:g.p.x,z:g.p.z,on:!!g.p.seat}));say(to.on&&Math.hypot(to.x-from.x,to.z-from.z)>3,'rode '+Math.hypot(to.x-from.x,to.z-from.z).toFixed(1)+' m on the step');await b.tap();await see(b,()=>!g.p.seat,null,'off the step');await a.page.bringToFront();await out(a)
}
async function sit(q){for(let n=0;n<4&&!await q.page.evaluate(()=>g.p.ride);n++){await q.tap();await wait(700)}return q.page.evaluate(()=>g.p.ride)}
async function intoCab(q,v){await go(q,[local(v,-2.4,-1.4)],{timeout:7000});if(await sit(q)!=='BinLorry'){await q.page.evaluate(([x,z])=>{g.p.x=x;g.p.z=z},local(v,-2.2,-2));await wait(900);await sit(q)}say(await q.page.evaluate(()=>g.p.ride)==='BinLorry','in the cab')}
const out=async q=>{await q.page.evaluate(()=>{g.p.speed=0});await wait(400);await q.tap();return see(q,()=>!g.p.ride,null,'out of the cab')}
try{
  const crew=[await join('Ats')];if(part==='two')crew.push(await join('Bella'))
  const [a,b]=crew,boss=await a.page.evaluate(()=>test.waste.R.bossAt);let till=0
  if(o.firm)till=await found(a);else{for(const q of crew){const n=crew.indexOf(q);await teleport(q,...local(boss,.4+n*1.5,-3.6),boss.a+Math.PI);await see(q,()=>!!test.waste.boss,null,q.name+' sees the boss',30000);await go(q,[[...local(boss,.3+n*.8,-1.9),.5]],{timeout:6000})}
  console.log('     ground: '+JSON.stringify(await a.page.evaluate(()=>{const {R}=test.waste,h=(q,us,vs)=>{const y=us.flatMap(u=>vs.map(v=>{const c=R.at(q,u,v);return g.town.height(c.x,c.z)-g.town.height(q.x,q.z)}));return [Math.min(...y).toFixed(2),Math.max(...y).toFixed(2)]};return h(R.yard,[-17,-9,0,9,17],[-11,-5,0,7])})))
  await wait(700);say(/Räägi · Ülo Kolk/.test(await label(a)),'E: '+await label(a));await picture(a,'ou');await a.tap();await wait(900);await picture(a,'boss');await answer(a,'Võtan ringi')}
  await see(a,()=>!!test.waste.mine(),null,'a round is taken')
  if(b){await wait(4500);await b.tap();await wait(700);await answer(b,'autole');await see(b,()=>!!test.waste.mine(),null,'the second is on the crew')}
  if(!o.firm)await a.page.evaluate(seed=>g.net.send({prygi:{test:seed}}),{seed:+o.seed,cold:o.season==='winter'});await wait(900)
  const {v,q:round}=await state(a);say(o.firm?!!v.own:v.seed===+o.seed,round.name+': '+round.stops.length+' stops, '+round.bins.length+' bins; '+round.stops.map(s=>s.trouble||'-').join(' '))
  const lorry=await a.page.evaluate(ride=>{const v=test.waste.lorryOf(ride);return v&&{x:v.x,z:v.z,a:v.a}},v.ride);say(!!lorry,'the lorry stands in the yard')
  const n=await a.page.evaluate(ride=>{
    const count=o=>{let k=0;o?.traverseVisible(m=>{if(m.isMesh||m.isSprite)k+=Array.isArray(m.material)?m.material.length:1});return k},root=g.outside,named=t=>root.children.find(o=>o.name===t)
    return {veok:count(g.G.parked.get(ride)),ou:count(named('Kolme Koti õu')||window.test.wasteStreet.street.set?.g)}
  },v.ride);console.log('     draws: '+JSON.stringify(n));say(n.veok>0&&n.veok<=16,'the lorry in '+n.veok+' draws')
  if(o.shots&&part==='solo')for(const [u,w] of [[4.2,-7.4],[-4.6,8.2]]){const [x,z]=local(lorry,u,w);await teleport(a,x,z,Math.atan2(x-lorry.x,z-lorry.z));await picture(a,'veok-kylg')}
  await go(a,[local(lorry,-3,2),local(lorry,-2.3,-1.4)],{timeout:12000});say(await sit(a)==='BinLorry','into the lorry');await picture(a,'veok')
  // Out of the yard under its own power.
  if(!touch&&!pad&&!b){await wait(1500);await a.page.bringToFront();await a.page.keyboard.down('KeyW');await wait(3200);await a.page.keyboard.up('KeyW');const s=await a.page.evaluate(()=>({x:g.p.x,z:g.p.z,v:g.p.speed}));say(Math.hypot(s.x-lorry.x,s.z-lorry.z)>(o.season==='winter'?2:6)-.5,'it drives: '+Math.hypot(s.x-lorry.x,s.z-lorry.z).toFixed(0)+' m in 3 s, '+(s.v*3.6).toFixed(0)+' km/h');await picture(a,'soit')}
  await wait(1200);await a.page.bringToFront();await out(a)
  const list=round.stops.slice(0,+o.stops);let turn=0
  const why=async(q,ok)=>{if(!ok)console.log('     '+JSON.stringify(await q.page.evaluate(()=>({E:test.waste.prompt(),ride:g.p.ride,v:g.p.speed,x:g.p.x,z:g.p.z,moving:g.p.moving,held:!!test.waste.own.held,told:told.slice(-2),sent:sent.slice(-6),odd:test.waste.mine()?.v.odd,action:g.G.action?.label,modal:g.ui.modal}))));return ok}
  for(let k=0;k<list.length;k++){
    const s=list[k],v={x:s.lorry[0],z:s.lorry[1],a:s.lorry[2]}
    // A car stands in the very place: the lorry waits behind it.
    if(s.trouble==='auto')[v.x,v.z]=local(v,0,8.4)
    await carry(a,v.x,v.z,v.a);if(b){await teleport(b,...local(v,.6,8),s.lorry[2])}
    await wait(300)
    if(s.trouble==='auto'){const c={x:s.lorry[0],z:s.lorry[1],a:s.lorry[2]};await go(a,[local(c,-2.4,4),[...local(c,-1.7,-.2),.3]],{timeout:9000});await picture(a,'auto');for(let i=0;i<6&&(await state(a)).v.odd[k]!==2;i++){if(i===5)await why(a,false);if(/Koputa/.test(await label(a)))await a.tap();await wait(400)}await see(a,k=>test.waste.mine().v.odd[k]===2,k,'the parked car drives off');await wait(1500);await picture(a,'auto-laks')}
    const mine=round.bins.map((q,i)=>({...q,i})).filter(q=>q.stop===k)
    for(const q of mine){const who=crew[turn++%crew.length];await oneBin(who,q.i,s,v,{home:k===0,haste:k===1&&q===mine[0]});if(b){let views;for(let n=0;n<8;n++){views=await Promise.all(crew.map(c=>c.page.evaluate(()=>JSON.stringify(test.waste.mine().v))));if(views[0]===views[1])break;await wait(400)}if(views[0]!==views[1])console.log('     '+views.join('\n     '));say(views[0]===views[1],'both see the same bins, lift and load')}await wait(3000)}
    if(s.trouble==='jooksja')await see(a,k=>test.waste.mine().v.odd[k]===2,k,'who ran after got the bag in',25000)
    if(k===0||s.trouble)await picture(a,'peatus')
    if(k===0)console.log('     a bin in draws: '+await a.page.evaluate(()=>{const o=g.outside.children.find(o=>o.name==='Prügikast');let k=0;o?.traverseVisible(m=>{if(m.isMesh)k++});return k}))
    if(b&&k===0)await stepRide(a,b,v)
  }
  const R=await a.page.evaluate(()=>{const {R}=test.waste;return {scale:R.at(R.tip,R.weigh.u,R.weigh.v),pit:R.at(R.tip,R.pit.u,R.pit.v-5)}})
  await carry(a,R.scale.x,R.scale.z,R.scale.a);await intoCab(a,R.scale);if(b)await teleport(b,...local(R.scale,-4,3),R.scale.a);await see(a,()=>test.waste.mine().v.kg>0,null,'weighed: '+(await state(a)).v.load+' kg',12000);await picture(a,'kaal')
  await out(a);await carry(a,R.pit.x,R.pit.z,R.pit.a);await intoCab(a,R.pit);if(b)await teleport(b,...local(R.pit,-5,2),R.pit.a);for(let n=0;n<14&&!/Tühjenda/.test(await label(a));n++)await wait(300);if(!/Tühjenda/.test(await label(a)))console.log('     the lorry '+await a.page.evaluate(pit=>{const {bins,...v}=test.waste.mine().v;return JSON.stringify({at:[g.p.x,g.p.z,g.p.a],pit,speed:g.p.speed,ride:g.p.ride,mine:g.G.rideId===v.ride,atPit:test.waste.R.atPit(g.p),v})},R.pit));say(/Tühjenda/.test(await label(a)),'E: '+await label(a));await a.tap();await wait(2300);await picture(a,'jaam')
  for(const q of crew)await see(q,()=>test.waste.last==='done',null,q.name+' is paid: '+await q.page.evaluate(()=>told.at(-1)),16000)
  await wait(700);console.log(JSON.stringify(await Promise.all(crew.map(q=>q.page.evaluate(()=>told.slice(-3))))));await picture(a,'tasu');await wait(3800);await picture(a,'raadio')
  if(o.firm)await paidOut(a,till)
  else if(+o.stops>50){await answer(a,'Võtan ringi');await see(a,()=>!!test.waste.mine(),null,'the next round comes over the radio, another one: '+((await state(a))?.v.seed!==+o.seed))}
}catch(e){bad.push(e.message);console.log(e.stack)}finally{
  console.log('page errors:',errors.length?[...new Set(errors)].slice(0,10).join('\n'):'none');console.log(bad.length?'FAILED: '+bad.join(' | '):'all well');await browser.close();process.exitCode=bad.length?1:0
}
