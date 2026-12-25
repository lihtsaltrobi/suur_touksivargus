// B1782: the walk over Tartu's Kaarsild with real keys: over the deck, into the railing, over it into the river and out
// again, up on the arch and over it, the police's word and fine, off the arch, on a bicycle and a scooter, and what a second
// player sees. B1784 (pair): the two students by the railing: a word with them, their look up at who walks the arch, a
// blow, and the same on a second page. Needs a DEBUG=1 server.
//   node dev/kaarsild-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--only deck,rail,river,arch,police,ride,two,touch,pair]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {world,long,heading,deckAt,topAt,railing} from '../public/kaarsild-rules.js'
import {datum} from '../public/streets.js'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),does=k=>!o.only||o.only.split(',').includes(k)
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
let shot=0
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${String(++shot).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:90})}
async function join(name,more={}){
  const wrap={newPage:async a=>(await browser.newContext({...a,...more})).newPage()}
  const {page}=await open(wrap,o.url,{size:more.viewport?[more.viewport.width,more.viewport.height]:[960,600],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('pageerror',e=>errors.push(name+': '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,200))})
  await page.evaluate(async name=>{window.g=await import('./game.js');window.K=await import('./kaarsild-rules.js');g.p.name=name;test.kaarsild.roll(1);setInterval(()=>{if(window.__cut?.active())window.__cut.stop('test');g.p.input=g.net.now()},200)},name)
  return page
}
// to: 0 along the bridge towards Ülejõe, 1 back, 2 to the side v+, 3 to v-.
const turn=[heading+Math.PI,heading,heading+Math.PI/2,heading-Math.PI/2]
async function put(page,s,v,to,y){
  const q=world(s,v),far=await page.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z)>200,[q.x,q.z])
  if(far){await page.evaluate(([x,z])=>debug.teleport(x,z),[q.x,q.z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300})}
  await page.evaluate(([x,z,a,y])=>{const {p,G,floor}=g;p.ride='';Object.assign(p,{x,z,a,y:y??floor(x,z)+.09});p.speed=0;G.vy=G.kick=0;G.pitch=.15},[q.x,q.z,turn[to],y])
  await sleep(350)
}
const where=page=>page.evaluate(()=>{const l=K.local(g.p.x,g.p.z);return {...l,y:g.p.y,deck:K.deckAt(l.s),swim:!!g.p.swimming,health:g.w.stats?.health??g.stats?.health,money:g.stats.money,ride:g.p.ride,fall:g.p.fall||0}})
// Every frame's place while fn runs.
async function watch(page,fn){
  await page.evaluate(()=>{window.track=[];const step=()=>{if(!window.track)return;const l=K.local(g.p.x,g.p.z);track.push([performance.now(),l.s,l.v,g.p.y,g.p.swimming?1:0]);requestAnimationFrame(step)};step()})
  await fn();return page.evaluate(()=>{const t=window.track;window.track=null;return t})
}
// A question written as text is asked anew each time: the page itself may run no code made from text (Content-Security-Policy).
const until=async(page,code,ms)=>{
  if(typeof code!=='string')return page.waitForFunction(code,null,{timeout:ms,polling:50}).then(()=>true,()=>false)
  for(const end=Date.now()+ms;Date.now()<end;await sleep(50))if(await page.evaluate(code).catch(()=>false))return true
  return false
}
const down=async(page,...keys)=>{for(const k of keys)await page.keyboard.down(k)},up=async(page,...keys)=>{for(const k of keys)await page.keyboard.up(k)}
const H=y=>y+datum
try{
  const a=await join('Mari')
  await put(a,-8,-2,0)
  if(does('deck'))for(const [v,to,from,end,run] of [[-2,0,-7,'s>long+7',false],[2,1,long+7,'s<-7',true]]){
    await put(a,from,v,to);await picture(a,'deck-start')
    const t=await watch(a,async()=>{await down(a,'KeyW',...run?['ShiftLeft']:[]);say(await until(a,`(()=>{const {s}=K.local(g.p.x,g.p.z),long=K.long;return ${end}})()`,40000),(run?'ran':'walked')+' over the deck on its '+(v<0?'one':'other')+' side');await up(a,'KeyW','ShiftLeft')})
    const on=t.filter(q=>q[1]>1&&q[1]<long-1),off=Math.max(...on.map(q=>Math.abs(H(q[3])-.09-deckAt(q[1])))),jump=Math.max(...t.slice(1).map((q,k)=>Math.abs(q[3]-t[k][3])))
    say(off<.12,'feet at most '+off.toFixed(3)+' m off the deck, greatest step between frames '+jump.toFixed(3)+' m, '+t.length+' frames')
    const ends=t.filter(q=>q[1]<1||q[1]>long-1);console.log('     heights at the ends',Math.min(...ends.map(q=>H(q[3]))).toFixed(2),Math.max(...ends.map(q=>H(q[3]))).toFixed(2))
  }
  if(does('rail'))for(const [v,to] of [[2,2],[-2,3]])for(const run of [false,true]){
    await put(a,33,v,to)
    const t=await watch(a,async()=>{await down(a,'KeyW',...run?['ShiftLeft']:[]);await sleep(2500);await up(a,'KeyW','ShiftLeft')}),most=Math.max(...t.map(q=>Math.abs(q[2])))
    say(most<railing.at&&t.every(q=>!q[4]),(run?'ran':'walked')+' into the railing: '+most.toFixed(2)+' m from the middle, it stands at '+railing.at)
    if(run)await picture(a,'railing')
  }
  if(does('river'))for(const [v,to,shore] of [[2,2,0],[-2,3,1]]){
    await put(a,30,v,to)
    await down(a,'KeyW');await sleep(150);await a.keyboard.press('Space',{delay:60});const swam=await until(a,()=>g.p.swimming,9000);await up(a,'KeyW')
    const q=await where(a);say(swam&&Math.abs(q.v)>railing.at,'jumped over the railing into the river: '+q.v.toFixed(1)+' m from the middle, health '+q.health);await sleep(500);await picture(a,'river')
    await a.evaluate(x=>{g.p.a=x},turn[shore?0:1]);await down(a,'KeyW')
    say(await until(a,()=>!g.p.swimming&&g.G.grounded,60000),'swam ashore');await until(a,()=>g.p.y>19.5,12000);await up(a,'KeyW');const e=await where(a);say(!e.swim&&e.y>19,'and walked out: '+JSON.stringify(e));await picture(a,'ashore')
  }
  if(does('arch')){
    // From the deck beside its foot, with one jump; and from the bank, straight on.
    for(const [s,v,to,back] of [[1,2,3,0],[-3.4,0,0,0],[long-1,-2,2,1]]){
      await put(a,s,v,to);await down(a,'KeyW');await sleep(v?650:500);await a.keyboard.press('Space',{delay:120});await sleep(v?260:900);await up(a,'KeyW');await sleep(900)
      const q=await where(a);say(H(q.y)-topAt(q.s)>-.2&&Math.abs(q.v)<.9,'a jump from '+s.toFixed(1)+','+v+' on to the foot of the arch: '+(H(q.y)-q.deck).toFixed(2)+' m over the deck')
      if(!(H(q.y)-topAt(q.s)>-.2))await put(a,back?long-1:1,0,back,topAt(1)-datum)
      await a.evaluate(([x,back])=>{const l=K.local(g.p.x,g.p.z),w=K.world(l.s,0);g.p.x=w.x;g.p.z=w.z;g.p.a=x},[turn[back],back]);await sleep(200)
      const run=v>0,t=await watch(a,async()=>{await down(a,'KeyW',...run?['ShiftLeft']:[]);say(await until(a,`(()=>{const {s}=K.local(g.p.x,g.p.z);return ${back?'s<1.5':'s>K.long-1.5'}})()`,40000),(run?'ran':'walked')+' over the arch to the other foot');await up(a,'KeyW','ShiftLeft')})
      const off=Math.max(...t.map(q=>Math.abs(H(q[3])-topAt(q[1]))));say(off<.35,'feet at most '+off.toFixed(2)+' m off the arch, '+t.length+' frames, '+((t.at(-1)[0]-t[0][0])/1000).toFixed(1)+' s')
    }
    say(await a.evaluate(()=>test.stats.book.all.kaarsild)>=3,'counted: '+JSON.stringify(await a.evaluate(()=>({n:test.stats.book.all.kaarsild,score:test.stats.book.score,log:test.stats.book.log.map(l=>l.why)}))))
    await put(a,long/2,0,0,topAt(long/2)-datum);await picture(a,'crown')
    // Off its side: a step down on to the deck, and a run and a jump into the river.
    await a.evaluate(x=>{g.p.a=x},turn[2]);await down(a,'KeyW');await sleep(420);await up(a,'KeyW');await sleep(1700)
    let q=await where(a);say(!q.swim&&Math.abs(H(q.y)-q.deck)<.2,'walked off the crown: on the deck, '+q.v.toFixed(1)+' m from the middle, health '+q.health);await sleep(2500)
    await put(a,long/2,-.4,2,topAt(long/2)-datum);await down(a,'KeyW','ShiftLeft');await a.keyboard.press('Space',{delay:60});const wet=await until(a,()=>g.p.swimming,6000);await up(a,'KeyW','ShiftLeft')
    q=await where(a);say(wet||Math.abs(H(q.y)-q.deck)<.2,'ran and jumped off the crown: '+(wet?'in the river':'on the deck')+', '+q.v.toFixed(1)+' m from the middle, health '+q.health);const kept=q.health
    if(wet)say(kept>40,'and the water did no harm');await sleep(1500)
    // Between the hangers on the tie beam, and under the arch.
    await put(a,28.6,1.6,3);await down(a,'KeyW');await sleep(100);await a.keyboard.press('Space',{delay:60});await sleep(1500);await up(a,'KeyW');q=await where(a);say(q.v<-.5&&Math.abs(H(q.y)-q.deck)<.2,'jumped over the tie beam between two hangers: '+q.v.toFixed(1))
  }
  if(does('police'))for(const kind of ['warning','fine']){
    await a.evaluate(()=>test.kaarsild.roll(0));await put(a,1,0,0,topAt(1)-datum);const before=await where(a)
    await down(a,'KeyW');await until(a,()=>K.local(g.p.x,g.p.z).s>38,30000);await up(a,'KeyW')
    const came=await until(a,()=>test.kaarsild.officer,14000);say(came,'an officer comes: '+JSON.stringify(await a.evaluate(()=>test.kaarsild.officer||test.kaarsild.due)));await sleep(6000);await picture(a,'police-waits')
    await down(a,'KeyW');await until(a,()=>K.local(g.p.x,g.p.z).s>K.long+1.6,30000);await up(a,'KeyW')
    say(await until(a,()=>test.kaarsild.officer?.done,25000),'they meet');await sleep(400);await picture(a,'police-'+kind)
    const after=await where(a);say(kind==='fine'?before.money-after.money===20:before.money===after.money,kind+': €'+before.money+' → €'+after.money+' · '+await a.evaluate(()=>test.kaarsild.line()));await sleep(3000)
    await put(a,30,2,1);await until(a,()=>!test.kaarsild.officer,60000);say(!await a.evaluate(()=>!!test.kaarsild.officer),'and leave again');await a.evaluate(()=>test.kaarsild.roll(1))
  }
  if(does('ride'))for(const ride of ['Bolt','Bike']){
    await put(a,-7,2,0);await a.evaluate(r=>{g.p.ride=r;g.p.speed=0},ride);await sleep(500)
    const t=await watch(a,async()=>{await down(a,'KeyW');say(await until(a,()=>K.local(g.p.x,g.p.z).s>K.long+5,25000),ride+' over the deck');await up(a,'KeyW')}),on=t.filter(q=>q[1]>1&&q[1]<long-1),off=Math.max(...on.map(q=>Math.abs(H(q[3])-deckAt(q[1]))))
    say(off<.35&&t.every(q=>!q[4]),ride+' at most '+off.toFixed(2)+' m off the deck, ride '+(await where(a)).ride);await picture(a,ride)
    await put(a,20,1.5,2);await a.evaluate(r=>{g.p.ride=r;g.p.speed=0},ride);await down(a,'KeyW');await sleep(2500);await up(a,'KeyW');const q=await where(a);say(Math.abs(q.v)<railing.at&&!q.swim,ride+' into the railing: '+q.v.toFixed(2));await a.evaluate(()=>{g.p.ride='';g.p.speed=0})
  }
  if(does('two')){
    const b=await join('Jaan');await put(b,18,2,0);await put(a,long/2,0,0,topAt(long/2)-datum);await sleep(2500)
    const seen=()=>b.evaluate(()=>{const id=[...g.net.players].find(q=>q.name==='Mari')?.id,o=test.actors.get(id);return o&&{y:o.position.y,...K.local(o.position.x,o.position.z)}})
    let s=await seen();say(s&&Math.abs(H(s.y)-topAt(s.s))<.3,'the other sees them on the arch: '+JSON.stringify(s)+' top '+(topAt(s?.s??0)-datum).toFixed(2));await put(b,-9,5,0);await b.evaluate(()=>{g.G.pitch=-.12});await sleep(700);await picture(b,'seen-on-arch');await put(b,18,2,0)
    await put(a,26,2,0);await sleep(2000);s=await seen();say(s&&Math.abs(H(s.y)-deckAt(s.s))<.3,'and on the deck: '+JSON.stringify(s));await picture(b,'seen-on-deck');await b.context().close()
  }
  if(does('pair')){
    const b=await join('Jaan'),list=q=>q.evaluate(()=>test.kaarsildPair.list),said=q=>q.evaluate(()=>test.folk.people.filter(e=>/^(Joosep|Hanna)$/.test(e.name)&&e.said).length)
    await put(b,24,2,0);await put(a,27.4,2.6,0);await until(a,()=>test.kaarsildPair.list.length===2,15000);await until(b,()=>test.kaarsildPair.list.length===2,15000);await sleep(1500)
    const [x,y]=[await list(a),await list(b)],off=Math.max(...x.map((q,k)=>Math.hypot(q.x-y[k]?.x,q.y-y[k]?.y,q.z-y[k]?.z)))
    say(x.length===2&&y.length===2&&off<.02,'two of them, at the same place on both pages: '+off.toFixed(4)+' m apart');await picture(a,'pair')
    let same=0,words=0,apart=0;for(let k=0;k<60;k++){const [p,q]=await Promise.all([list(a),list(b)]);p.forEach((o,i)=>{if(o.text||q[i].text){words++;if(o.text===q[i].text)same++;else apart++}});await sleep(1000)}
    say(words>5&&apart<=3,'they say the same on both pages: '+same+' of '+words+' looks in a minute')
    await a.evaluate(()=>{const [o]=test.kaarsildPair.list;g.p.a=Math.atan2(g.p.x-o.x,g.p.z-o.z)});await sleep(500)
    console.log('     prompt:',await a.evaluate(()=>document.body.innerText.match(/R\u00e4\u00e4gi/)?.[0]));await a.keyboard.press('KeyE',{delay:60});await sleep(700)
    say(await said(a)===1,'E gets a shy word');await picture(a,'pair-greeted');await sleep(4500)
    await put(a,20,0,0,topAt(20)-datum);await down(a,'KeyW');const seen=await until(b,()=>test.kaarsildPair.climber,8000),word=await until(b,()=>test.kaarsildPair.list.some(o=>o.text),9000);await sleep(300)
    const up1=await list(b);say(seen&&word&&up1.every(o=>o.look.pitch>.15),'they look up at who walks over the arch: '+JSON.stringify(up1.map(o=>[o.text,+o.look.yaw.toFixed(2),+o.look.pitch.toFixed(2)])));await picture(b,'pair-look-up');await up(a,'KeyW')
    await put(a,27.4,2.4,0);await a.evaluate(()=>test.folk.hit('Joosep','blow'));await sleep(2000)
    const [p,q]=[await list(a),await list(b)];say(p[0].down&&q[0].down&&!p[1].down&&!q[1].down,'a blow puts him down on both pages, and her not');await picture(b,'pair-down')
    const lies=await b.evaluate(()=>K.local(test.kaarsildPair.list[0].x,test.kaarsildPair.list[0].z));say(Math.abs(lies.v)<3,'he lies on the walkway, '+lies.v.toFixed(2)+' m from the middle')
    say(await until(b,()=>!test.kaarsildPair.list[0].down,35000)&&await until(a,()=>!test.kaarsildPair.list[0].down,5000),'and is up again');await sleep(1500);await picture(b,'pair-again')
    // Nobody of the street walks through them.
    const least=await b.evaluate(async()=>{let d=9;for(let k=0;k<200;k++){for(const t of g.town.tiles.values())for(const o of t.walkers||[]){const q=o.actor?.position;if(q&&o.actor.visible)for(const l of test.kaarsildPair.list)d=Math.min(d,Math.hypot(q.x-l.x,q.z-l.z))}await new Promise(r=>setTimeout(r,100))}return d})
    say(least>.6,'the nearest passer-by in 20 s: '+least.toFixed(1)+' m');await b.context().close()
  }
  if(does('touch')){
    // On a phone: the finger on the stick, the other on the jump button.
    const c=await join('Liis',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}),cdp=await c.context().newCDPSession(c);await c.bringToFront()
    await put(c,-3.4,0,0);const box=await c.locator('.cluster button[data-key="Space"]').boundingBox(),jump={x:box.x+box.width/2,y:box.y+box.height/2,id:2},stick=[{x:130,y:280,id:1}]
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    await send('touchStart',stick);stick[0].y=210;await send('touchMove',stick);await sleep(500);await send('touchStart',[...stick,jump]);await sleep(150);await send('touchEnd',[...stick]).catch(()=>{});await sleep(900)
    let q=await where(c);await picture(c,'phone-foot');say(H(q.y)-topAt(q.s)>-.2&&Math.abs(q.v)<.6,'phone: on to the foot of the arch with the stick and the jump button: '+(H(q.y)-q.deck).toFixed(2)+' m over the deck')
    await send('touchEnd',[]);stick[0].y=280;await send('touchStart',stick);stick[0].y=210;await send('touchMove',stick) // a new finger on the stick
    say(await until(c,()=>K.local(g.p.x,g.p.z).s>K.long-1.5,30000),'phone: and over it');await send('touchEnd',[]);await sleep(300);q=await where(c);say(H(q.y)-topAt(q.s)>-.2,'phone: standing on the other foot, '+q.s.toFixed(1));await picture(c,'phone-over');await c.context().close()
  }
}catch(e){bad.push(e.message);console.log(e)}
finally{for(const e of [...new Set(errors)].slice(0,10))console.log('page:',e);await browser.close()}
console.log(bad.length?bad.length+' BAD':'all well');process.exit(bad.length?1:0)
