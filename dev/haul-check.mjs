// B2113: the long-haul driver played in the page with real keys, thumbs or a controller; dev/haul-pilot.mjs decides, from what a player sees,
// which pedal and which way the wheel.
//   node dev/haul-check.mjs [--port 8633] [--only keys,phone,pad,over,hop,two,ferry,walls,yards] [--shots dir] [--drive 1200]
// keys: a whole haul from the dispatcher to the dock, the open road over the real streets, a reload in the middle. phone, pad: coupling, the
// work round it, and docking. It starts a server of its own.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import * as H from '../public/haul-rules.js'
import {places,byId} from '../public/haul-places.js'
import {along,back,turnIn,dense} from './haul-pilot.mjs'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8633'},only:{type:'string',default:'keys,phone,pad,over,hop,two,ferry,walls'},shots:{type:'string'},drive:{type:'string',default:'1200'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],ok=(part,what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+part+': '+what+(yes?'':' '+(typeof more==='string'?more:JSON.stringify(more))).slice(0,400));if(!yes)bad.push(part+': '+what)}
const url='http://127.0.0.1:'+o.port,server=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:['ignore','ignore','pipe'],
  env:{...process.env,DEBUG:'1',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',ELEVATION_DB:process.env.ELEVATION_DB||fileURLToPath(new URL('../elevation.sqlite',import.meta.url))}})
let said='';server.stderr.on('data',d=>{said=(said+d).slice(-3000)});process.on('exit',()=>server.kill())
let up=false;for(let i=0;i<300&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up){console.log('VIGA no server on port '+o.port+'\n'+said);process.exit(1)}
const {browser}=await launch()
async function ready(page){
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
}
// The page closed and opened again: the same player.
async function again(page){
  await page.goto(url+'/?test');const b=page.locator('#join button[type=submit]');await b.waitFor({state:'visible',timeout:15000}).then(()=>b.click(),()=>{})
  await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:120000,polling:200});await page.evaluate(async()=>{window.__cut=await import('./cutscene.js')});await ready(page)
}
async function join(name,size=[1080,640],init){
  const small=size[1]<500,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'summer',time:'12:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors;await ready(page)
  page.until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  page.stands=()=>page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000)
  page.go=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.stands();await sleep(2200);await page.evaluate(a=>{g.p.a=a},a)}
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'');page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.png'})}
  page.test=t=>page.evaluate(t=>g.net.send({vedu:{test:t}}),t)
  // Where lorry and trailer are, and what the page says.
  page.see=()=>page.evaluate(()=>{const h=test.haul,j=h.me?.job;// How far ahead the next one on the road is.
    let ahead=99;const q=g.p,s=Math.sin(q.a),c=Math.cos(q.a);if(q.ride)for(const t of g.town.tiles.values())for(const v of t.cars){const o=v.actor.position,dx=o.x-q.x,dz=o.z-q.z,f=-dx*s-dz*c,r=dx*c-dz*s;if(!v.stolen&&f>0&&f<60&&Math.abs(r)<(Math.cos(v.actor.rotation.y-q.a)<-.3?1.2:2+f*.03)&&Math.abs(o.y-q.y)<3)ahead=Math.min(ahead,f-(v.type==='Rig'||v.type==='Timber'||v.type==='Truck'?21:7))}
    return {ahead,p:{x:g.p.x,z:g.p.z,a:g.p.a,speed:g.p.speed||0,ride:g.p.ride||''},t:h.trailer&&{...h.trailer},tr:j?.tr,step:j?.step||'',bay:j?.bay,to:j?.to,from:j?.from,state:j?.state,line:h.status()}})
  // A lorry put down elsewhere on the road, as the skip does it, with the server told.
  page.put=async h=>{await page.test({hop:h});await sleep(300);await page.evaluate(h=>test.haul.land(h),h);await sleep(500);await page.stands();await sleep(2500)}
  return page
}
// The three hands. drive(gas −1…1, wheel −1…1 (+ left)), use(): what E does, view(): the camera.
const keysHand=page=>{
  const down=new Set(),set=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);await page.keyboard[on?'down':'up'](k)};let n=0
  return {digital:true,async drive(gas,wheel,fine=false){n=(n+1)%6;const w=fine?Math.abs(wheel)>.05?Math.sign(wheel):0:Math.abs(wheel)>.06&&n/6<Math.abs(wheel)*1.3?Math.sign(wheel):0;await set('KeyW',gas>0);await set('KeyS',gas<0);await set('KeyA',w>0);await set('KeyD',w<0)},
    async rest(){for(const k of [...down])await set(k,false)},use:()=>page.keyboard.press('KeyE',{delay:60}),view:()=>page.keyboard.press('KeyG',{delay:60}),
    async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await set('KeyW',on)}}
}
const thumbs=async page=>{
  const cdp=await page.context().newCDPSession(page),pts=new Map(),size=page.viewportSize(),hub={x:110,y:size.height-95}
  const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...pts].map(([id,q])=>({id,x:q.x,y:q.y}))})
  const put=async(id,q)=>{const was=pts.get(id);if(q){pts.set(id,q);if(!was)await send('touchStart');else if(was.x!==q.x||was.y!==q.y)await send('touchMove')}else if(was){pts.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const at=pts.get(1);if(pts.size){if(at)pts.set(1,hub);await send('touchStart');if(at){pts.set(1,at);await send('touchMove')}}}} // one finger up: all, and the others down again, the wheel's where it began
  const mid=async t=>{const b=await page.locator('#pad button',{hasText:t}).first().boundingBox();return b&&{x:b.x+b.width/2,y:b.y+b.height/2}};let gas,brake
  return {async drive(g,wheel){gas??=await mid('Gaas');brake??=await mid('Pidur');if(!pts.has(1))await put(1,hub);await put(1,{x:Math.round(hub.x-wheel*52),y:hub.y});await put(2,g>0?gas:null);await put(3,g<0?brake:null)},
    async rest(){for(const k of [3,2,1])await put(k,null);gas=brake=undefined},async use(){await page.locator('#pad .act').first().tap()},async view(){await page.locator('#pad button',{hasText:/kaamera|Peegel|vaade/i}).first().tap()},
    async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);if(on){if(!pts.has(1))await put(1,hub);await put(1,{x:hub.x,y:hub.y-50})}else await put(1,null)}}
}
const stickHand=page=>{const q=padHand(page);return {pad:q,async drive(gas,wheel){await q.axes([-wheel,0]);await q.set('RT',gas>0?1:0);await q.set('LT',gas<0?1:0)},async rest(){await q.rest()},use:()=>q.press('X',90,200),view:()=>q.press('left',90,200),async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await q.axes([0,on?-1:0])}}}

// On foot to a place, looking at it, until one is there.
async function walk(page,h,x,z,near=.9,ms=25000){
  let was=null,stuck=0
  for(const t=Date.now();Date.now()-t<ms;){const {p}=await page.see(),d=Math.hypot(x-p.x,z-p.z);if(d<near){await h.walk(p.a,false);await sleep(250);return true}
    let a=Math.atan2(-(x-p.x),-(z-p.z));if(was&&Math.hypot(p.x-was.x,p.z-was.z)<.04)stuck+=1;else stuck=Math.max(0,stuck-1);was=p;if(stuck>4)a+=1.2
    await h.walk(a,true);await sleep(70)}
  await h.walk(0,false);return false
}
// The lorry along a line until its end; how: {top, ahead}. Gives what stopped it, or ''.
async function follow(page,h,line,how={},ms=60000,upto=()=>false){
  const s={};let still=0
  for(const t=Date.now();Date.now()-t<ms;){
    const v=await page.see();if(upto(v)){await h.rest();return ''}
    const c=along(line,v.p,s,{...how,top:Math.min(how.top||8,Math.sqrt(3*Math.max(0,v.ahead-3)))});if(c.left<1.1&&v.p.speed<1.8){await h.drive(-1,0);await sleep(250);await h.rest();return ''}
    still=Math.abs(v.p.speed)<.25?still+1:0;if(still>(v.ahead<12?900:170)){await h.rest();if(process.env.JAM)console.log('   round about:',await page.evaluate(()=>{const q=g.p,near=o=>Math.hypot(o.x-q.x,o.z-q.z),of=(o,a)=>{const s=Math.sin(q.a),c=Math.cos(q.a),dx=o.x-q.x,dz=o.z-q.z;return [(-dx*s-dz*c).toFixed(1),(dx*c-dz*s).toFixed(1),(a-q.a).toFixed(2)]},l=[]
      for(const t of g.town.tiles.values())for(const v of t.cars||[])if(near(v.actor.position)<45)l.push([v.type,...of(v.actor.position,v.actor.rotation.y),(v.speed||0).toFixed(1),v.stolen?'stolen':'',v.wait||v.held||''])
      for(const v of g.G.rides)if(near(v)<45)l.push(['ride '+v.id,...of(v,v.a)]);for(const v of g.w.others)if(near(v)<45)l.push(['player '+v.name,...of(v,v.a)]);return JSON.stringify(l)}));return 'stands at '+v.p.x.toFixed(1)+','+v.p.z.toFixed(1)+' '+c.left.toFixed(0)+' m left, '+v.line}
    if(v.step==='over'){await h.rest();return 'went over'}
    await h.drive(c.gas,c.wheel);await sleep(30)
  }
  await h.rest();return 'too slow'
}
// Backwards under the trailer.
async function hook(page,h){
  for(let i=0;i<900;i++){
    const v=await page.see();if(v.step!=='hook'){await h.rest();return i}
    const m=H.mouth(v.p,v.tr),slow=m.back<2.2?.75:1.4,gas=v.p.speed>-slow?-1:v.p.speed<-slow-.4?1:0
    await h.drive(gas,Math.max(-1,Math.min(1,(m.side*.5-m.turn*1.6)*(h.sign??1))));await sleep(30)
  }
  await h.rest();return -1
}
// The hoses, the legs and the lamps, on foot.
async function byHand(page,h,say,shot){
  await h.use();say('out of the cab',await page.until(`!g.p.ride`),await page.prompt());const {tr}=(await page.see());const side=1.95
  for(const [step,d,n] of [['hoses',-.6,3],['legs',1.6,4],['lamps',H.TAIL+1.1,1]]){
    const t=(await page.see()).t||tr,to=step==='lamps'?[H.along(t,H.TAIL-.5,-side),H.along(t,H.TAIL+1.3,-.4)]:[H.along(t,d,-side)]
    for(const q of to)await walk(page,h,q[0],q[1],step==='lamps'?1:.8)
    await sleep(350);if(shot&&step==='hoses')await page.shot(shot);say(step+' in reach',(await page.prompt())!=='',await page.prompt()+' '+JSON.stringify(await page.see()))
    for(let i=0;i<n+3&&(await page.see()).step===step;i++){await h.use();await sleep(step==='lamps'?3000:420)}
    say(step+' done',(await page.see()).step!==step,await page.see());await sleep(800)
  }
  const c=(await page.see()).t,t2=H.along(c,H.TAIL-.5,-side);await walk(page,h,...t2,1);const l=await page.evaluate(()=>({...test.haul.me.lorry}));await walk(page,h,l.x-Math.cos(l.a)*1.9-Math.sin(l.a)*1.4,l.z+Math.sin(l.a)*1.9-Math.cos(l.a)*1.4,.9);await sleep(400)
  await h.use();say('back at the wheel',await page.until(`test.haul.atWheel()`),await page.prompt())
}
// Into the yard, round, and backwards onto the bay; then handed over.
async function dock(page,h,say,{shots=[],view=true}={}){
  let v=await page.see();const q=byId[v.to],line=turnIn(v.bay).map(([a,b])=>{const w=H.toWorld(q,a,b);return [w.x,w.z]});say('round in the yard',!(v=await follow(page,h,line,{top:3,ahead:4},90000)),v)
  if(view)await h.view();await sleep(200);let tries=0,done=false,shot=0
  for(const t0=Date.now();Date.now()-t0<150000&&!done;){
    v=await page.see();if(!v.t)break;const c=back(q,v.bay,v.p,v.t)
    if(shots[shot]&&c.gap<[9,2.5][shot]){await page.shot(shots[shot]);shot++}
    if(c.gap<.13||c.gap<1&&Math.abs(v.p.speed)<.03&&v.touch){if(H.docked(c)){done=true;break}}
    if(c.gap<1.4&&!(Math.abs(c.side)<.6&&Math.abs(c.turn)<.1)){ // crooked: forward and again
      if(++tries>3)break;const out=H.toWorld(q,H.yard.bays[v.bay],6);await follow(page,h,[[v.p.x,v.p.z],[out.x,out.z]],{top:3,ahead:5},30000);continue}
    await h.drive(c.gas,h.digital?c.err:c.wheel,true);await sleep(30)
  }
  await h.rest();await sleep(900);v=await page.see();const d=v.t&&H.docking(q,v.bay,v.t);say('at the dock '+(d&&`${(d.gap*100).toFixed(0)} cm, side ${(d.side*100).toFixed(0)} cm, tries ${tries}`),done,[d,v])
  say('E hands it over',/Anna koorem/.test(await page.prompt()),await page.prompt()+' '+v.line);const cash=await page.evaluate(()=>g.stats.money);await h.use();say('done and paid',await page.until(`test.haul.last?.how==='done'&&g.stats.money>${cash}`),await page.evaluate(()=>test.haul.last));console.log('  ',JSON.stringify(await page.evaluate(()=>test.haul.last)))
}
// Out of a bay, over the yard and through the gate.
const outOf=(q,bay)=>{const u=H.yard.bays[bay],l=[];for(let v=H.yard.dock-H.TAIL-6;v>14;v-=1)l.push([u,v]);for(let v=14;v>=-1;v-=1)l.push([u*(v+1)/15,v]);return l.map(([a,b])=>{const w=H.toWorld(q,a,b);return [w.x,w.z]})}
async function start(page,h,say,take=true){
  const q=places[0],at=H.toWorld(q,-12,24);await page.go(at.x,at.z,H.headIn(q));await page.until(`test.haulYards.built('muuga')`,60000)
  if(take){await page.evaluate(()=>test.haul.send({take:0}));say('a haul taken',await page.until(`test.haul.me?.job?.step==='hook'`),await page.evaluate(()=>test.haul.me))}
  await toCab(page,h,say)
}
async function toCab(page,h,say){
  const l=await page.evaluate(()=>({...test.haul.me.lorry}));await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[l.x-Math.cos(l.a)*2.2,l.z+Math.sin(l.a)*2.2,l.a]);await sleep(3500);await page.until(`g.G.grounded&&/rekka/i.test(g.G.action?.label||'')`,15000);await sleep(300)
  say('E at the lorry',/rekka/i.test(await page.prompt()),await page.prompt());await h.use();say('at the wheel',await page.until(`test.haul.atWheel()`),await page.see())
}
const parts={
  async keys(){
    const page=await join('Rekka Riina'),h=keysHand(page),say=(w,y,m)=>ok('keys',w,y,m),q=places[0],d=H.toWorld(q,-11.5,24.5)
    await page.go(d.x,d.z,H.headIn(q)+1.4);await page.until(`test.haulYards.built('muuga')&&g.people!==0`,60000);await sleep(2500);await page.shot('01-hoov')
    const m=await page.evaluate(()=>{const g_=test.haulYards.askAt(test.haul.places[0]);return [g_.x,g_.z]});await walk(page,h,m[0],m[1],2);await sleep(500);say('the dispatcher is there',/Malle/.test(await page.prompt()),await page.prompt());await h.use();await sleep(900);await page.shot('02-malle')
    await page.keyboard.press('Digit1');await sleep(900);await page.shot('03-valik');say('the app shows the first haul',await page.evaluate(()=>/Võta vedu/.test(document.querySelector('#veodApp,[data-app=veod],#phone')?.innerText||'')),await page.evaluate(()=>document.querySelector('#phone')?.innerText.slice(0,300)))
    await page.locator('button',{hasText:'Võta vedu'}).first().click();say('taken',await page.until(`test.haul.me?.job?.step==='hook'`),await page.evaluate(()=>test.haul.me));await page.evaluate(()=>g.phoneApp.open&&g.phoneApp.toggle());await sleep(500)
    await toCab(page,h,say);await sleep(500);await page.shot('04-haagise-ees');const n=await hook(page,h);say('coupled with the keys',n>=0,await page.see());await sleep(500);await page.shot('05-klops')
    await byHand(page,h,say,'06-voolikud');await page.shot('07-valmis')
    const j=await page.evaluate(()=>test.haul.me.job);let stop=await follow(page,h,outOf(q,j.out),{top:4,ahead:6},60000);say('out of the yard',!stop,stop);await h.view();await h.view();await sleep(500);await page.shot('07b-peegel');await h.view()
    // The open road, over the game's own streets, in the right-hand lane.
    const {legs}=await import('../tools/haul-ways.mjs'),{offset}=await import('../public/taxi.js'),way=(await legs(q,byId[j.to]))[0].points
    const line=dense(offset(way,2.3)),far=+o.drive;const s0=await page.see();stop=await follow(page,h,line,{top:13,ahead:7},300000,v=>v.p&&Math.hypot(v.p.x-s0.p.x,v.p.z-s0.p.z)>far);say('drove on the road',!stop,stop);await page.shot('08-maanteel');console.log('  ',(await page.see()).line)
    // A break: the page closed and opened again.
    await h.rest();await sleep(3000);const b=await page.see();await again(page);await page.stands();await sleep(3500)
    const a=await page.see();say('after a reload the trailer is where it was',a.step==='road'&&a.tr&&Math.hypot(a.tr.x-(b.t?.x??0),a.tr.z-(b.t?.z??0))<2.5,[b.t,a.tr,a.step]);await toCab(page,h,say);await page.shot('09-parast-pausi')
    if(!await page.evaluate(()=>test.haul.canSkip())){console.log('   the skip is not to be had yet, the server is told of the metres');await page.test({since:1000});await sleep(500)}
    await page.keyboard.press('KeyK');say('K passes over the rest',await page.until(`test.haul.me?.job?.skipped`,6000),await page.see());await sleep(600);await page.stands();await sleep(3000)
    const v=await page.see(),i=line.reduce((k,l,n)=>Math.hypot(l[0]-v.p.x,l[1]-v.p.z)<Math.hypot(line[k][0]-v.p.x,line[k][1]-v.p.z)?n:k,0);stop=await follow(page,h,line.slice(i),{top:13,ahead:7},400000,v=>H.inYard(byId[v.to],v.p.x,v.p.z,2));say('the last two kilometres driven',!stop,stop);await page.shot('10-kohal')
    if(stop)await gate(page)
    await dock(page,h,say,{shots:['11-tagakaamera','12-sild']});await sleep(800);await page.shot('13-tasu');return page
  },
  async phone(){
    const page=await join('Telefon',[844,390]),h=await thumbs(page),say=(w,y,m)=>ok('phone',w,y,m),q=places[0]
    const at=H.toWorld(q,-12,24);await page.go(at.x,at.z,H.headIn(q));await page.until(`test.haulYards.built('muuga')`,60000);await page.test({n:3});await sleep(500);await page.evaluate(()=>test.haul.open());await sleep(900);await page.shot('20-telefon-valik')
    const small=await page.evaluate(()=>[...document.querySelectorAll('#phone button')].filter(e=>e.getClientRects().length&&/vedu|rekka/i.test(e.innerText)).map(e=>[e.innerText,e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say('the buttons fit a thumb',!small.length,small)
    await page.locator('button',{hasText:'Võta vedu'}).first().tap();say('taken with a finger',await page.until(`test.haul.me?.job?.step==='hook'`),await page.evaluate(()=>test.haul.me));await page.evaluate(()=>g.phoneApp.open&&g.phoneApp.toggle());await sleep(400)
    await toCab(page,h,say);const n=await hook(page,h);await page.shot('21-telefon-haagis');say('coupled with thumbs',n>=0,await page.see());await byHand(page,h,say);await gate(page);await dock(page,h,say,{shots:['22-telefon-kaamera','23-telefon-sild']});return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),h=stickHand(page),say=(w,y,m)=>ok('pad',w,y,m);await start(page,h,say);const n=await hook(page,h);say('coupled with the controller',n>=0,await page.see());await page.shot('30-pult');await byHand(page,h,say);await gate(page);await dock(page,h,say,{shots:['31-pult-kaamera']});return page
  },
  // Much too fast in a bend with the aids off.
  async over(){
    const page=await join('Kiire',[1080,640]),h=keysHand(page),say=(w,y,m)=>ok('over',w,y,m);await start(page,h,say);await page.test({step:'road',on:true});await sleep(700);await page.evaluate(()=>{const t=test.haul.trailer;test.haul.view.cam=0});
    const s=(await page.evaluate(()=>test.haul.me.job)),{spotOf}=await import('../public/haul-places.js'),at=spotOf(s.from,s.to,false);await page.put(at);const {aid}=await import('../public/motion.js');void aid
    await page.evaluate(async()=>{(await import('./motion.js')).aid.level='off';g.p.speed=24});await page.keyboard.down('KeyW');await page.keyboard.down('KeyA');const fell=await page.until(`test.haul.me?.job?.step==='over'`,12000);await h.rest();await page.keyboard.up('KeyA');await page.keyboard.up('KeyW');say('it goes over',fell,[await page.see(),await page.evaluate(()=>test.haul.sway)])
    await sleep(2200);await page.shot('40-kylili');await sleep(2600);say('E calls the crane',/kraana/i.test(await page.prompt()),await page.prompt());await h.use();say('up again',await page.until(`test.haul.me?.job?.step==='road'`,8000),await page.see());await sleep(3000);await page.shot('41-pysti');console.log('   state',(await page.see()).state);return page
  },
  async hop(){
    const page=await join('Hyppaja',[900,540]),h=keysHand(page),say=(w,y,m)=>ok('hop',w,y,m);await start(page,h,say);await page.test({step:'road',on:true});await sleep(2500);const cash=await page.evaluate(()=>g.stats.money)
    await page.evaluate(()=>{Object.assign(g.p,{x:g.p.x+4000,z:g.p.z+2500,speed:0})});say('a leap with the lorry ends the haul',await page.until(`test.haul.last?.how==='hop'&&!test.haul.me.job`,9000),await page.see());await sleep(300);await page.shot('50-hype');say('nothing paid',await page.evaluate(()=>g.stats.money)===cash);return page
  },
  // Two players: the other sees the same trailer in the same place, coupled and moving.
  async two(){
    const a=await join('Esimene',[720,440]),h=keysHand(a),b=await join('Teine',[720,440]),say=(w,y,m)=>ok('two',w,y,m),q=places[0];await start(a,h,say);const at=H.toWorld(q,-15,14);await b.go(at.x,at.z,H.headIn(q)-.75)
    const other=()=>b.evaluate(()=>{const l=[...test.haul.others.values()].find(q=>q.art);if(!l)return null;const g_=l.art.g;return {x:g_.position.x,z:g_.position.z,a:g_.rotation.y,load:l.load}}),pose=async()=>{const s=await a.see();return s.t||s.tr}
    await b.until(`[...test.haul.others.values()].some(q=>q.art)`,15000);let x=await other(),y=await pose();say('the waiting trailer is the same',x&&Math.hypot(x.x-y.x,x.z-y.z)<.1,[x,y])
    await hook(a,h);await a.test({step:'road',on:true});await sleep(900);const line=outOf(q,(await a.evaluate(()=>test.haul.me.job)).out);let most=0,turn=0;const run=follow(a,h,line,{top:4,ahead:6},50000);let on=true;run.then(()=>{on=false});let shot=0;while(on){const [u,v]=await Promise.all([other(),pose()]);if(u&&v){most=Math.max(most,Math.hypot(u.x-v.x,u.z-v.z));turn=Math.max(turn,Math.abs(H.wrap(u.a-v.a)))}if(++shot===22)await b.shot('60-teine-naeb');await sleep(120)}await sleep(1200);x=await other();y=await pose()
    console.log('   on the way the two were at most',most.toFixed(2),'m and',turn.toFixed(2),'rad apart');say('it stands in the same place for both',x&&Math.hypot(x.x-y.x,x.z-y.z)<.6&&Math.abs(H.wrap(x.a-y.a))<.12,[x,y])
    await a.context().close();await sleep(2500);x=await other();say('the driver gone, the trailer still stands',x&&Math.hypot(x.x-y.x,x.z-y.z)<1.2,[x,y]);await b.shot('61-seisab');return b
  },
  // From the island: the lorry on the deck, the trailer goes with it, and the ferry's own skip does not end the haul.
  async ferry(){
    const page=await join('Praam',[900,540]),h=keysHand(page),say=(w,y,m)=>ok('ferry',w,y,m),q=byId.muhu,at=H.toWorld(q,-12,24);await page.go(at.x,at.z,H.headIn(q));await page.test({at:'muhu',n:3});await sleep(600);await page.evaluate(()=>test.haul.send({take:0}))
    say('a haul from the island',await page.until(`test.haul.me?.job?.from==='muhu'&&test.haul.me.job.ferry`),await page.evaluate(()=>test.haul.me));await toCab(page,h,say);await page.test({step:'road',on:true});await sleep(900)
    const shore=await page.evaluate(()=>{const b=test.ferries.berths.find(b=>b.line===0&&b.end===1);return {x:b.shore[0],z:b.shore[1]}});await page.put({...shore,a:0});say('the haul goes on at the harbour',(await page.see()).step==='road',await page.see())
    // Onto the deck of the one under way to the mainland (they lie ten minutes at the quay: too long to wait for).
    const ship=`test.ferries.list.find(s=>s.line===0&&s.doing==='merel'&&s.from===1&&s.arrives>60)`;say('a ferry under way',await page.until(ship,1500000));const s=await page.evaluate(`(()=>{const s=${ship};return {x:s.x,z:s.z,a:s.a}})()`)
    await page.test({hop:{x:s.x,z:s.z}});await sleep(400);await page.evaluate(`(()=>{const s=${ship},fx=-Math.sin(s.a),fz=-Math.cos(s.a),h={x:s.x+fx*8+fz*2,z:s.z+fz*8-fx*2,a:s.a};Object.assign(g.p,{x:h.x,z:h.z,a:h.a,y:test.ferries.sea+s.deck+.1,speed:0});g.G.vy=0;Object.assign(test.haul.trailer,test.haul.H.straight(g.p,g.p.a))})()`);await sleep(3000)
    say('on the deck',await page.until(`!!test.ferries.aboard`,5000),await page.see());const r0=await page.evaluate(()=>test.haul.H.bendOf(test.haul.trailer,g.p));say('at sea',await page.until(`g.G.sailing`,20000),await page.see());const a=await page.see();await sleep(9000);const b=await page.see(),off=v=>Math.hypot(v.t.x-H.pinOf(v.p)[0],v.t.z-H.pinOf(v.p)[1])
    console.log('   carried',Math.hypot(b.p.x-a.p.x,b.p.z-a.p.z).toFixed(1),'m, bend',r0.toFixed(3),H.bendOf(b.t,b.p).toFixed(3));say('the trailer goes with the lorry',Math.hypot(b.p.x-a.p.x,b.p.z-a.p.z)>3&&off(b)<.3&&Math.abs(H.bendOf(b.t,b.p)-r0)<.05,[a,b]);await page.shot('45-praamil')
    await page.keyboard.press('KeyK');await sleep(5000);await page.stands();await sleep(3000);const c=await page.see();say('on the other side with the trailer, the haul goes on',c.step==='road'&&off(c)<.3&&Math.hypot(c.p.x-b.p.x,c.p.z-b.p.z)>100,c);await page.shot('46-teisel-kaldal');say('nothing counted as driven',(await page.evaluate(()=>(test.haul.send({look:true}),new Promise(r=>setTimeout(()=>r(test.haul.me?.job?.rolled??1e9),900)))))<200,await page.evaluate(()=>test.haul.me.job));return page
  },
  async walls(){
    const page=await join('Sein',[900,540]),q=places[0],c=H.toWorld(q,0,24);await page.go(c.x,c.z,0);await page.until(`test.haulYards.built('muuga')`,60000);await sleep(2500)
    for(const [u,v] of [[0,24],[-12,40],[12,40]]){const w=H.toWorld(q,u,v);await page.go(w.x,w.z,0);await sleep(1500);const l=await page.evaluate(async([x,z])=>(await import('./walk-through.js')).throughs({x,z}),[w.x,w.z]).catch(e=>[e.message.slice(0,200)]);console.log('  ',u,v,l.length,JSON.stringify(l.slice(0,8)).slice(0,700))}
    const costs=await page.evaluate(async()=>{const l=(await import('./draw-cost.js')).costs(g.scene,g.p);return l.filter(q=>/Rekka|haul|Haagis/i.test(q.name||'')).map(q=>[q.name,q.n??q.draws])}).catch(e=>e.message.slice(0,150));console.log('   draws',JSON.stringify(costs));ok('walls','looked at',true);return page
  },
  // Every yard from above, to be looked at.
  async yards(){
    const page=await join('Vaataja',[960,540]);for(const q of places){const c=H.toWorld(q,0,-14);await page.go(c.x,c.z,H.headIn(q));await page.until(`test.haulYards.built('${q.id}')`,60000);await sleep(2500);await page.shot('70-'+q.id);ok('yards',q.id+' stands on its ground',await page.evaluate(id=>{const Y=test.haulYards,s=Y.near.get(id),w=test.haul.H.toWorld(s.q,0,50),h=s.g.children.find(c=>c.type!=='Mesh');return !!s.mesh&&Math.abs(h.position.y-g.floor(w.x,w.z))<.3},q.id))}return page
  }
}
// The lorry before the gate of where it is to go, trailer straight behind.
async function gate(page){const v=await page.see(),q=byId[v.to],w=H.toWorld(q,turnIn(v.bay)[0][0],-3);await page.put({x:w.x,z:w.z,a:H.headIn(q),b:H.headIn(q)});await page.until(`test.haulYards.built('${q.id}')`,60000);await sleep(1000)}
const t0=Date.now()
for(const n of o.only.split(','))try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/haul-check.mjs:\d+/g)||''));for(const c of browser.contexts())await c.close().catch(()=>{})}
for(const b of bad)console.log('  '+b.slice(0,900))
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();server.kill();process.exit(bad.length?1:0)
