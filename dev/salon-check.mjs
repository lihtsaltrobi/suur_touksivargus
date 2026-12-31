// B2343: the car salon played in the page (docs/salon.md): walked into through its glass door, a car painted at the pot, tyres put on, sat in, driven for
// a test and given back, bought, and driven off; on phones of 390 and 360 px and lying, with a controller alone; and by two at once, who see each other
// but each their own car on the turntable.
//   node dev/salon-check.mjs [--port 9130] [--only keys,two,phone,small,lying,pad,far] [--shots dir] [--renderer webgl|webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {sites,out} from '../public/salon-rules.js'
import {beforePot,tyreStands,table,desk} from '../public/plugins/salong/room-rules.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'9130'},only:{type:'string',default:'keys,two,phone,small,lying,pad,far'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],url='http://127.0.0.1:'+o.port,[T,U]=sites
const server=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,PORT:o.port,DEBUG:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
process.on('exit',()=>server.kill());let up=false
for(let i=0;i<100&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up||server.exitCode!==null){console.log('VIGA no server of its own on port '+o.port+' (is the port taken?)');process.exit(1)}
const {browser}=await launch({webgpu:o.renderer==='webgpu'})
const say=(part,what,yes,more='')=>{console.log((yes?'  korras ':'  VIGA   ')+part+': '+what+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(part+': '+what)}
async function join(name,size=[1280,720],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,renderer:o.renderer,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init},name)
  page.setDefaultTimeout(9000);page.errors=errors;page.small=small
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden&&test.bank.purse.ready,null,{timeout:240000})
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');window.__low=Math.min(window.__low??100,g.stats.health);g.stats.health=100;g.p.input=performance.now()},100)})
  Object.assign(page,{until:async(f,ms=9000,arg)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(f,arg))return true;await sleep(80)}return false}})
  page.label=()=>page.evaluate(()=>g.G.action?.label||'')
  page.key=async(code,ms=80)=>{await page.keyboard.down(code);await sleep(ms);await page.keyboard.up(code);await sleep(250)}
  page.go=async(q,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z,a);g.p.a=a},[q.x,q.z,a]);await sleep(1500);await page.until(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden,90000);await page.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a})},[q.x,q.z,a]);await sleep(600)}
  page.at=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[x,z,a]);await sleep(500)}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:88})
  page.rich=async()=>{for(let i=0;i<3;i++){await page.evaluate(()=>test.bank.purse.change(2000,'test'));await sleep(500)}}
  page.pick=()=>page.evaluate(()=>({...test.salon.pick}));page.cash=()=>page.evaluate(()=>test.bank.purse.cash)
  // The one thing one can do: the key, the finger on the yellow button.
  page.does=async()=>{if(small)await page.locator('#pad .act').first().tap();else await page.key('KeyE');await sleep(300)}
  // Up to the door and against it, with the key or the thumb on the stick, without a stop.
  page.walkIn=async(s=T)=>{
    await page.go(out(s,.2,4),s.a);await page.until(id=>test.salonStreet.built.includes(id),30000,s.id);await sleep(700)
    // Held again and again: a story's scene that opens just now lets go of every key.
    if(!small)await page.keyboard.down('KeyW');await page.evaluate(()=>{window.__walk=setInterval(()=>{if(g.p.room!=='salong')g.w.keys.add('KeyW')},50)})
    const inside=await page.until(()=>g.p.room==='salong',7000)
    await page.evaluate(()=>{clearInterval(window.__walk);g.w.keys.delete('KeyW')});if(!small)await page.keyboard.up('KeyW')
    await sleep(1200);return inside
  }
  return page
}
const fits=page=>page.evaluate(()=>{const d=document.querySelector('#salonWindow'),r=d.getBoundingClientRect(),b=[...d.querySelectorAll('button')].filter(q=>q.getClientRects().length).map(q=>q.getBoundingClientRect());return {ok:r.left>=-1&&r.right<=innerWidth+40&&b.every(q=>q.height>=43),low:b.filter(q=>q.height<43).length}})
const drives=page=>page.until(()=>g.p.ride&&test.salonDrive.driving(),9000)
const own=page=>page.evaluate(()=>Object.entries(g.net.state).filter(([k,v])=>k.startsWith('ride:own-')&&v).map(([,v])=>v))

async function play(name,size,{pad=false}={}){
  const a=await join(name,size),ok=(w,y,m)=>say(name,w,y,m);await a.rich()
  ok('walks in through the glass without a stop',await a.walkIn(),await a.label());await a.evaluate(()=>{window.__low=100}) // put down in the air by teleport one may fall
  await a.shot(name+'-sees')
  const q=beforePot(6);await a.at(q.x,q.z);ok('a pot of paint is offered',/Värvi kollaseks/.test(await a.label()),await a.label());await a.does();ok('the car is yellow',(await a.pick()).color===0xf2a900,await a.pick())
  await a.at(tyreStands[1].x-1,tyreStands[1].z,-Math.PI/2);ok('tyres are offered with their price',/suverehvid · €60/.test(await a.label()),await a.label());await a.does();ok('they are on',(await a.pick()).tyre==='summer')
  await a.at(desk.x,desk.z+1.4);ok('the desk opens the list',/Vali auto/.test(await a.label()),await a.label());await a.does()
  ok('the window is open',await a.until(()=>test.salon.win?.open),'');await sleep(700);let f=await fits(a);ok('it fits, nothing low for a finger',f.ok,f);await a.shot(name+'-nimekiri')
  const row=a.locator('#salonWindow .win-name',{hasText:'Higuli 2107'}).first();await (a.small?row.tap():row.click());await sleep(500);ok('another car stands on the turntable',(await a.pick()).type==='Laada',await a.pick())
  const tab=a.locator('#salonWindow [data-tab=sinu]');await (a.small?tab.tap():tab.click());await sleep(900);ok('the sum is car and tyres',/€960/.test(await a.locator('#salonWindow .win-btn.go').innerText()));await a.shot(name+'-auto')
  const trial=a.locator('#salonWindow .win-btn',{hasText:'Proovisõit'});await (a.small?trial.tap():trial.click())
  const had0=(await own(a)).map(v=>v.id)
  ok('a test drive begins at the wheel',await drives(a),await a.evaluate(()=>[g.p.room,g.p.ride,g.G.rideId]));await sleep(900)
  await a.evaluate(()=>g.w.keys.add('KeyW'));await sleep(1200);await a.evaluate(()=>g.w.keys.delete('KeyW'));ok('a line says how long',await a.evaluate(()=>/Proovisõit · 2:/.test(document.querySelector('#salonLine')?.textContent)&&!document.querySelector('#salonLine').hidden));await a.shot(name+'-proov')
  ok('it is nobody\'s: the shop has none of it',(await own(a)).every(v=>had0.includes(v.id)));ok('nothing but its end is offered',/Lõpeta proovisõit/.test(await a.label()),await a.label())
  await a.does();ok('back in the hall',await a.until(()=>g.p.room==='salong'&&!g.p.ride));await sleep(900);ok('the car is gone from the street',await a.evaluate(()=>!Object.keys(g.net.state).some(k=>k.startsWith('ride:proov-')&&g.net.state[k]))); await a.shot(name+'-tagasi')
  const had=await a.cash(),card=await a.evaluate(()=>g.stats.card?.left()||0);await a.evaluate(()=>test.salon.open('sinu'));await sleep(500);const buy=a.locator('#salonWindow .win-btn.go');await (a.small?buy.tap():buy.click())
  ok('bought',await a.until(()=>!test.salon.win.open));await sleep(800);const now=await a.cash(),after=await a.evaluate(()=>g.stats.card?.left()||0);ok('for the price shown',Math.round(had+card-now-after)===960,[had,card,now,after])
  await a.at(0,8.6,Math.PI);if(a.small)await a.evaluate(()=>g.w.keys.add('KeyW'));else await a.keyboard.down('KeyW');ok('out through the door',await a.until(()=>g.p.room==='city',6000));await a.evaluate(()=>g.w.keys.delete('KeyW'));if(!a.small)await a.keyboard.up('KeyW');await sleep(900);await a.shot(name+'-ees')
  const car=(await own(a))[0];ok('the car waits before the hall',!!car&&Math.hypot(car.x-T.x,car.z-T.z)<20&&car.rubber==='summer',car);if(!car)return a
  await a.evaluate(c=>{g.p.x=c.x-Math.cos(c.a)*1.7;g.p.z=c.z+Math.sin(c.a)*1.7;g.p.a=c.a},car);await a.until(()=>/Sõida|Istu|E/.test(g.G.action?.label||''),4000);await a.does();ok('in it',await a.until(id=>g.G.rideId===id,5000,car.id),await a.label());await sleep(600)
  await a.evaluate(()=>g.w.keys.add('KeyW'));await sleep(3200);await a.evaluate(()=>g.w.keys.delete('KeyW'));ok('and off',await a.evaluate(c=>Math.hypot(g.p.x-c.x,g.p.z-c.z)>6,car));await a.shot(name+'-minek')
  ok('unhurt: nobody falls out of the door',await a.evaluate(()=>window.__low)>99,await a.evaluate(()=>window.__low))
  ok('no errors',!a.errors.length,a.errors.slice(0,3));return a
}
const parts={
  keys:()=>play('klahvid',[1280,720]),phone:()=>play('telefon',[390,844]),small:()=>play('vaike',[360,740]),lying:()=>play('pikali',[844,390]),
  async far(){
    const a=await join('Tartu');say('far','walks in in Tartu',await a.walkIn(U),await a.label());await a.shot('tartu-sees');await a.rich()
    await a.evaluate(()=>{test.salon.set({type:'Saabas',tyre:''});test.salon.buy()});await a.evaluate(()=>test.exit());await a.until(()=>Object.keys(g.net.state).some(k=>k.startsWith('ride:own-')&&g.net.state[k]),6000);const car=(await own(a))[0];say('far','the car waits before that hall',!!car&&Math.hypot(car.x-U.x,car.z-U.z)<20,car);await sleep(1500);await a.shot('tartu-ees');await a.context().close()
  },
  async two(){
    const a=await join('Anna'),b=await join('Bert');say('two','both are in',await a.walkIn()&&await b.walkIn());await a.evaluate(()=>test.salon.set({type:'Sport',color:0xf2a900}));await b.evaluate(()=>test.salon.set({type:'Kolija',color:0x5b2a86}))
    await a.at(-1.4,5,0);await b.at(1.4,5.2,.3);await sleep(900);say('two','they see each other',await a.evaluate(()=>g.w.others.length===1)&&await b.evaluate(()=>g.w.others.length===1))
    say('two','each has their own car there',(await a.pick()).type==='Sport'&&(await b.pick()).type==='Kolija');await a.shot('kaks-anna');await b.shot('kaks-bert')
    await b.evaluate(()=>test.salon.getIn('s1'));await a.at(-6.8,3.6,.9);await sleep(1200);await a.shot('kaks-istub')
    await b.evaluate(()=>test.salon.getOut());await a.evaluate(()=>test.salon.drive());say('two','Anna drives',await drives(a));await b.evaluate(()=>test.exit());await sleep(1500)
    // The test car is no other player's: a word of Bert's page changes nothing.
    const r=await b.evaluate(async()=>{const k=Object.keys(g.net.state).find(k=>k.startsWith('ride:proov-')),v=g.net.state[k],give=c=>new Promise(res=>{g.net.change(c,()=>res('took'),()=>res('no'));setTimeout(()=>res('silent'),2500)});const r=[await give({[k]:{...v,owner:g.net.id}}),await give({[k]:null})];return {r,left:!!g.net.state[k],owner:g.net.state[k]?.owner}})
    say('two','nobody else takes or removes it',r.r.every(x=>x!=='took')&&r.left&&r.owner===await a.evaluate(()=>g.net.id),r)
    say('two','bought from the street: refused',/autosalongis/.test(await b.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;res(m.error||'')};g.net.send({autod:{buy:{type:'Saabas',color:0xf2a900}}})}))))
    await a.context().close();await sleep(1500);say('two','it goes when its driver does',await b.evaluate(()=>!Object.keys(g.net.state).some(k=>k.startsWith('ride:proov-')&&g.net.state[k])));await b.context().close()
  },
  async pad(){
    const a=await join('Pult',[1280,720],plug);await a.rich();const h=padHand(a);await a.walkIn();await a.at(desk.x,desk.z+1.4);await sleep(300);await h.press('X');say('pad','□ at the desk opens the list',await a.until(()=>test.salon.win?.open));await sleep(400)
    await h.press('down');await h.press('down');await h.press('A');await sleep(400);say('pad','the D-pad and ✕ choose a car',(await a.pick()).type==='Laada',await a.pick());await a.shot('pult-nimekiri')
    await h.press('RB');await sleep(400);say('pad','R1 turns to one\'s own car',await a.evaluate(()=>test.salon.win.win.at==='sinu'));await h.press('right');await sleep(300);say('pad','the D-pad changes the colour',(await a.pick()).color!==undefined);await a.shot('pult-auto')
    await h.press('B');await sleep(400);say('pad','○ shuts it',await a.evaluate(()=>!test.salon.win.open));await a.at(table.x,table.z+4,0);await h.press('Y');say('pad','△ opens it anywhere',await a.until(()=>test.salon.win.open));await a.context().close()
  }
}
for(const part of o.only.split(',')){console.log(part);try{const a=await parts[part]();if(a?.context&&!a.isClosed())await a.context().close()}catch(e){say(part,'ran to the end',false,e.message.slice(0,400))}}
await browser.close();server.kill();console.log(bad.length?'VIGA '+bad.length+'\n'+bad.join('\n'):'KORRAS');process.exit(bad.length?1:0)
