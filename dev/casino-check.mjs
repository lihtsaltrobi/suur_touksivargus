// B2084: the casino Kuldne Tamm played in the page with real keys, about a minute: on foot from the street to the door, through the foyer into the hall,
// round it to a table, a machine and the bar (a drink), up by the stairs, along the gallery to the private room's rope, down by the lift, into the poker room, out by
// the door. Two players: the same people for both, one lift for both. The same rooms with a finger on a phone and with a controller alone.
//   node dev/casino-check.mjs --url http://127.0.0.1:9170 [--part keys,two,phone,pad] [--shots dir] [--renderer webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {route} from '../public/plugins/kasiino/folk-rules.js'
import {L,stairs} from '../public/plugins/kasiino/plan.js'
import {spot,entrance} from '../public/plugins/kasiino/front-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string'},part:{type:'string',default:'keys,two,phone,pad'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch(),bad=[],t0=Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const say=(part,yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+part+': '+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:50}).then(()=>true,()=>false)
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,...init&&{init}},name)
  page.errors=errors;page.setDefaultTimeout(8000)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'');page.offers=(re,ms=2500)=>until(page,s=>new RegExp(s).test(document.querySelector('#prompt')?.textContent||''),re.source,ms)
  page.words=()=>page.evaluate(()=>document.querySelector('#dialogue,#ask,.dialogue')?.innerText||document.body.innerText.slice(-400))
  page.at=()=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z}));page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.street=async(v=7)=>{const q=spot(entrance,0,v);await page.evaluate(q=>{debug.teleport(q.x,q.z)},q);await until(page,()=>debug.ready()&&!debug.landing&&!test.loading.active,null,90000);await page.evaluate(q=>{debug.teleport(q.x,q.z);g.p.a=q.a},{...q,a:entrance.a});await sleep(700)}
  // Walks along corners with W held; the look turns to the next one.
  page.walk=async(line,near=.35,ms=26000)=>{
    await page.evaluate(([line,near])=>{let i=0;clearInterval(window.walker);window.walked=false;window.walker=setInterval(()=>{const q=line[i];if(!q||!g.w.game&&!window.outside)return;if(Math.hypot(g.p.x-q.x,g.p.z-q.z)<(i<line.length-1?.28:near)){i++;if(i>=line.length){window.walked=true;clearInterval(window.walker)}return}g.p.a=Math.atan2(g.p.x-q.x,g.p.z-q.z)},15)},[line,near])
    await page.keyboard.down('KeyW');const ok=await until(page,()=>window.walked,null,ms);await page.keyboard.up('KeyW');await page.evaluate(()=>clearInterval(window.walker));return ok
  }
  page.to=async(x,z,up=false,near)=>{const m=await page.at(),line=route({x:m.x,z:m.z,up:m.y>3.8},{x,z,up},.36);return !!line&&page.walk(line.slice(1).map(q=>({x:q.x,z:q.z})),near)}
  page.look=(x,z)=>page.evaluate(([x,z])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z)},[x,z])
  page.say=async()=>{await page.keyboard.press('KeyE');await until(page,()=>document.body.classList.contains('asking'),null,3000);await sleep(550);return page.evaluate(()=>document.body.innerText)}
  page.shut=async()=>{await page.keyboard.press('Digit1');await until(page,()=>!document.body.classList.contains('asking'),null,3000)}
  // Never through a wall: where the camera was at its worst while walking.
  page.watch=()=>page.evaluate(()=>{window.out=[];window.eyes=setInterval(()=>{const c=test.camera.position;if(g.w.game?.id!=='kasiino')return;const ok=c.z>15.3?Math.abs(c.x)<8.05&&c.z<27.4&&c.y<5.2:c.z<-10.45&&g.p.y<3.8?c.x>-22.05&&c.x<-5.4&&c.z>-25.6&&c.y<4.15:c.x>-18.6&&c.x<16.05&&c.z>-15.05&&c.y<9.4&&!(g.p.y<3&&Math.abs(c.x)>11.6&&Math.abs(c.x)<16&&c.y>4.3&&c.z>-8&&c.z<15);if(!ok&&out.length<9)out.push([c.x,c.y,c.z,g.p.x,g.p.y,g.p.z].map(n=>+n.toFixed(2)))},40)})
  return page
}
const parts={
  async keys(page){
    const T=(y,t,m)=>say('keys',y,t,m);await page.street();await page.evaluate(()=>{window.outside=true});const m=spot(entrance,0,2.6)
    T(await page.walk([m],.6,9000),'from the pavement under the canopy',await page.at());T(await page.offers(/Kuldne Tamm/),'E at the door',await page.prompt());await page.shot('01-uks')
    await page.keyboard.press('KeyE');T(await until(page,()=>g.w.game?.id==='kasiino',null,15000),'inside');await page.evaluate(()=>{window.outside=false});await page.watch();await sleep(500);await page.shot('02-fuajee')
    T(await until(page,()=>test.casino.done,null,15000),'the hall stands');T(await page.to(1.9,22.6),'round the wheel',await page.at());T(await page.offers(/Õnneratas · avame peagi/),'the wheel opens soon',await page.prompt())
    T(await page.to(0,12.6),'through the doors into the hall',await page.at());await page.shot('03-saal')
    for(const [x,z,re,n] of [[-7.3,6.7,/Istu · Rulett/,'roulette'],[-13.9,2.2,/avame peagi/,'a machine']]){T(await page.to(x,z,false,.5),'to '+n,await page.at());await page.look(n==='roulette'?-7.6:-16,n==='roulette'?4.2:z);T(await page.offers(re),n+(n==='roulette'?' has a free chair (dev/casino-roulette-check.mjs plays it)':' says it opens soon'),await page.prompt());if(n==='roulette'){await page.shot('04-rulett');continue}const had=await page.evaluate(()=>g.stats.money),words=await page.say();T(/peagi|varsti|avame/i.test(words),'polite words at '+n,words.slice(-300));await page.shut();T(had===await page.evaluate(()=>g.stats.money),'no money taken')}
    T(await page.to(-1.9,4.8,false,.5),'to the bar',await page.at());await page.look(0,0);T(await page.offers(/Osta juua/),'E buys',await page.prompt());const cash=await page.evaluate(()=>g.stats.money+(g.stats.bank||0));await page.say();await page.shot('05-baar');await page.keyboard.press('Digit1');T(await until(page,()=>!!g.stats.snack,null,3000),'a drink in the hand',await page.evaluate(()=>[document.body.className,g.stats.money,document.querySelector('#toast')?.innerText,g.ui.modal]));T(await page.evaluate(()=>g.stats.money+(g.stats.bank||0))<cash,'paid for',cash);await page.keyboard.press('KeyF');await sleep(300)
    T(await page.to(-13.4,8.9,true,.5),'up by the stairs and along the gallery',await page.at());T((await page.at()).y>4.7,'stands on the gallery',await page.at());await page.look(0,0);await sleep(400);await page.shot('06-rodu')
    T(await page.to(L.salon.x,-12.9,true,.5),'to the private room',await page.at());T(await page.offers(/Privaatsaal · avame peagi/),'the rope and its words',await page.prompt());await page.look(L.salon.x,-16);await sleep(300);await page.shot('07-privaatsaal')
    const v=await page.at();await page.keyboard.down('KeyW');await sleep(900);await page.keyboard.up('KeyW');T((await page.at()).z>-13.9,'the rope holds',[v,await page.at()])
    T(await page.to(L.lift.x+2,L.lift.z,true,.4)&&await page.offers(/Kutsu lift/),'along the gallery to the lift',[await page.at(),await page.prompt()])
    await page.look(L.lift.x,L.lift.z);await page.keyboard.press('KeyE');T(await until(page,()=>test.mallLift.car.at===1&&test.mallLift.car.open===1,null,12000),'the lift comes');T(await page.walk([{x:L.lift.x,z:L.lift.z}],.35,5000),'in',await page.at());await page.shot('08-lift')
    await page.keyboard.press('Digit1');T(await until(page,()=>test.mallLift.car.at===0&&test.mallLift.car.open===1,null,15000)&&(await page.at()).y<.4,'down by the lift',await page.at());T(await page.walk([{x:L.lift.x+2.6,z:L.lift.z}],.4,6000),'out of it',await page.at())
    T(await page.to(-14,-12.9,false,.5),'into the poker room',await page.at());await page.look(-14,-22);await sleep(300);await page.shot('09-pokker');T(await page.to(-11.3,-14.4,false,.7)&&await page.offers(/Istu pokkerilauda/),'a chair at the poker table',await page.prompt())
    T(await page.to(0,24.5),'back to the foyer',await page.at());await page.keyboard.down('KeyW');await page.look(0,40);T(await until(page,()=>!g.w.game,null,8000),'out by the door',await page.at());await page.keyboard.up('KeyW');await sleep(500)
    const d=spot(entrance,0,2.7),q=await page.at();T(Math.hypot(q.x-d.x,q.z-d.z)<4,'under the canopy again',q);T(!(await page.evaluate(()=>window.out)).length,'the camera stayed in the rooms',await page.evaluate(()=>window.out))
  },
  async two(a){
    const T=(y,t,m)=>say('two',y,t,m),b=await join('Bert');await Promise.all([a.street(3),b.street(3)]);for(const p of [a,b]){await p.keyboard.press('KeyE');T(await until(p,()=>g.w.game?.id==='kasiino'&&test.casino.done,null,30000),'in the hall')}
    const who=p=>p.evaluate(()=>test.casino.folk.list.filter(f=>f.kind==='guest').map(f=>[f.how,+f.x.toFixed(0),+f.z.toFixed(0)]));await sleep(400);const [u,v]=await Promise.all([who(a),who(b)]),same=u.filter((q,i)=>v[i]&&q[0]===v[i][0]&&Math.hypot(q[1]-v[i][1],q[2]-v[i][2])<2).length;T(u.length>=30&&same>=u.length-3,'the same guests in the same places: '+same+' of '+u.length,[u.slice(0,4),v.slice(0,4)])
    await Promise.all([[a,.35],[b,-.45]].map(([p,d])=>p.evaluate(([x,z])=>{g.w.warp(x,z,Math.PI/2);g.p.y=.09},[L.lift.x+2.1,L.lift.z+d])));await sleep(500);await a.keyboard.press('KeyE');const open=p=>until(p,()=>test.mallLift.car.at===0&&test.mallLift.car.open===1,null,12000);T((await Promise.all([open(a),open(b)])).every(Boolean),'called by one, open for both')
    T((await Promise.all([a.walk([{x:L.lift.x,z:L.lift.z+.3}],.35,5000),b.walk([{x:L.lift.x,z:L.lift.z-.3}],.35,5000)])).every(Boolean),'both in');await a.keyboard.press('Digit2');await sleep(2200);await b.shot('10-kahekesi');T((await Promise.all([a,b].map(p=>until(p,()=>test.mallLift.car.at===1&&g.p.y>4.6,null,12000)))).every(Boolean),'one lift takes both up',[await a.at(),await b.at()])
    T(await b.evaluate(()=>g.w.others.some(q=>q.y>4)),'the other one stands beside');T(!b.errors.length,'no error at the other',b.errors.slice(0,3));await b.close()
  },
  async phone(page){
    const T=(y,t,m)=>say('phone',y,t,m);await page.touchscreen.tap(200,240);await page.street(3);T(await page.offers(/Kuldne Tamm/),'the hint at the door',await page.prompt());await page.locator('#pad .act').first().tap();T(await until(page,()=>g.w.game?.id==='kasiino'&&test.casino.done,null,30000),'in by a tap');await sleep(600);await page.shot('11-telefon-fuajee')
    const s=await page.evaluate(()=>({...test.casino.rooms.stats,guests:test.casino.folk.list.filter(f=>f.kind==='guest').length}));T(s.triangles<200000&&!s.mirror&&s.guests<=9,'the lighter hall',s);await page.evaluate(()=>{g.w.warp(0,12.5,0);g.p.y=.09});await sleep(900);await page.shot('12-telefon-saal')
    const cdp=await page.context().newCDPSession(page),thumb=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}),{height}=page.viewportSize(),q={x:80,y:height-85};await thumb('touchStart',q);for(let i=1;i<6;i++)await thumb('touchMove',{x:q.x,y:q.y-i*10});await page.offers(/Osta juua/,9000);await thumb('touchEnd');T(/Osta juua/.test(await page.prompt()),'with the thumb to the bar',[await page.prompt(),await page.at()])
    await page.locator('#pad .act').first().tap();T(await until(page,()=>document.body.classList.contains('asking'),null,4000),'the drinks with a finger');await sleep(300);await page.shot('13-telefon-baar')
  },
  async pad(page){
    const T=(y,t,m)=>say('pad',y,t,m),q=hand(page);await page.street(3);await q.press('X',90,900);if(!await until(page,()=>g.w.game?.id==='kasiino',null,4000))await q.press('A',90,900);T(await until(page,()=>g.w.game?.id==='kasiino'&&test.casino.done,null,20000),'in by a button');await page.evaluate(()=>{g.w.warp(0,5.1,0);g.p.y=.09});await sleep(600)
    await q.press('X',90,700);T(await until(page,()=>document.body.classList.contains('asking'),null,4000),'the bar by a button',await page.prompt());await page.shot('14-pult');await q.press('B',90,500);T(await until(page,()=>!document.body.classList.contains('asking'),null,3000),'B shuts it')
  }
}
const names=o.part.split(','),run=async(n,page)=>{try{await parts[n](page);say(n,!page.errors.length,'no error in the page',page.errors.slice(0,3))}catch(e){say(n,false,'ran to the end',e.message.slice(0,300))}}
const first=names.filter(n=>n==='keys'||n==='two');if(first.length){const page=await join('Mari');await page.evaluate(()=>{for(let i=0;i<3;i++)setTimeout(()=>earning(g.stats,300,'game'),i*150)});for(const n of first)await run(n,page);await page.close()}
await Promise.all(names.filter(n=>!first.includes(n)).map(async n=>{const page=n==='phone'?await join('Telefon',[390,844]):await join('Pult',[1080,640],plug);await run(n,page);await page.close()}))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
