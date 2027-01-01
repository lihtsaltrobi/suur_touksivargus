// B2276: the sidecar motorcycle by two players on two pages: one rides it, by the keys, a finger or a made-up controller, the other sits in
// the boat, and Kihnu Manni takes the seat that is left. Both pages must see the same people in the same seats.
//   node dev/sidecar-check.mjs --url http://127.0.0.1:8675 [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug} from './pad-hand.mjs'
import {keysHand,thumbs,stickHand} from './hands.mjs'
import {standing} from '../public/sidecar-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:3000'},shots:{type:'string'}}}),sleep=ms=>new Promise(r=>setTimeout(r,ms));let bad=0
const say=(what,ok,more='')=>{if(!ok)bad++;console.log((ok?'ok   ':'VIGA ')+what+(more?'  · '+(typeof more==='string'?more:JSON.stringify(more)):''))}
if(o.shots)mkdirSync(o.shots,{recursive:true});const {browser}=await launch()
async function join(name,size,{touch=false,init}={}){
  const {page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...touch&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors;page.nick=name
  await page.evaluate(async()=>{window.g=await import('./game.js');const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(e,ms=9000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  page.put=async(x,z,a,tries=3)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(1500);const q=await page.me();if(tries>1&&Math.hypot(q.x-x,q.z-z)>6){console.log('     put down '+Math.hypot(q.x-x,q.z-z).toFixed(0)+' m off, again');return page.put(x,z,a,tries-1)}await page.evaluate(a=>{g.p.a=a;document.querySelectorAll('dialog[open]').forEach(d=>d.close())},a)}
  page.me=()=>page.evaluate(()=>({id:g.net.id,x:g.p.x,z:g.p.z,a:g.p.a,ride:g.p.ride||'',speed:g.p.speed||0,seat:g.p.seat||null,hitch:g.p.hitch||null,prompt:document.querySelector('#prompt')?.textContent||g.G.action?.label||''}))
  // What this page sees of another player.
  page.sees=id=>page.evaluate(id=>{const q=g.w.others.find(q=>q.id===id),c=g.G.actors.get(id)?.position;return q&&{ride:q.ride||'',seat:q.seat||null,hitch:q.hitch||null,x:c?.x,z:c?.z}},id)
  page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.png'})}
  return page
}
const beside=([,x,z,a],s,f=0)=>[x+Math.cos(a)*s-Math.sin(a)*f,z-Math.sin(a)*s-Math.cos(a)*f]
async function ride(page,h,q,who){
  await page.put(...beside(q,-1.7),q[3]);await page.until(`/Istu külgkorviga/.test(document.querySelector('#prompt')?.textContent||g.G.action?.label||'')`);await h.use()
  say(who+': on it',await page.until(`g.p.ride==='Sidecar'`),(await page.me()).prompt)
}
async function roll(page,h,who){
  const a=await page.me();for(const t=Date.now();Date.now()-t<3500;){await h.drive(1,Date.now()-t>2200?.35:0);await sleep(60)}const v=await page.me();for(let i=0;i<70&&(await page.me()).speed>.4;i++){await h.drive(-1,0);await sleep(40)}await h.rest();const b=await page.me()
  say(who+': goes, turns and stops',v.speed>4&&Math.abs(b.a-a.a)>.02&&Math.abs(b.speed)<2&&b.ride==='Sidecar',{top:+v.speed.toFixed(1),turned:+(b.a-a.a).toFixed(2),went:+Math.hypot(b.x-a.x,b.z-a.z).toFixed(0)})
}
try{
  const A=await join('Külgkorvi Kalle',[960,540]),B=await join('Korvi Kati',[740,360],{touch:true}),ha=keysHand(A),hb=await thumbs(B),lemsi=standing[5],harbour=standing[0]
  // ---- The keys ride, the finger sits in the boat.
  await ride(A,ha,lemsi,'keys');const a=await A.me(),right=[a.x+Math.cos(a.a)*1.9,a.z-Math.sin(a.a)*1.9]
  await B.put(...right,a.a+Math.PI/2);say('finger: the button offers the seat',await B.until(`/ist|kaasa|kõrval|korv/i.test(g.G.action?.label||'')`),(await B.me()).prompt);await hb.use()
  say('finger: sits in the boat',await B.until(`g.p.seat?.at===1`),(await B.me()).seat);await sleep(1200);await A.shot('kaks-juht');await B.shot('kaks-korvis')
  await roll(A,ha,'keys, two on it');const b=await B.me(),seen=await A.sees(b.id),mine=await B.sees(a.id);say('both pages: the same seat and vehicle',seen?.seat?.at===1&&mine?.ride==='Sidecar',{seen,mine});await A.shot('kaks-sõidus')
  const s=await A.me();say('the boat is where the rider is, on both pages',Math.hypot(mine.x-s.x,mine.z-s.z)<1.5,Math.hypot(mine.x-s.x,mine.z-s.z).toFixed(2)+' m')
  await hb.use();say('finger: out again',await B.until(`!g.p.seat`))
  // ---- The finger rides.
  await ha.use();await sleep(1500);await ride(B,hb,standing[3],'finger');await roll(B,hb,'finger');await hb.use();await sleep(800)
  // ---- Kihnu Manni: the boat is hers when it is free, the seat behind when a player has it. Both pages see her.
  for(const full of [false,true]){
    await ride(A,ha,full?standing[1]:harbour,'keys');const m=await A.me()
    if(full){await B.put(m.x+Math.cos(m.a)*1.9,m.z-Math.sin(m.a)*1.9,m.a);await B.until(`!!g.G.action`);await hb.use();say('finger: in the boat before her',await B.until(`g.p.seat?.at===1`));await A.until(`g.w.others.some(q=>q.seat?.at===1)`)}else await B.put(m.x+Math.cos(m.a)*4,m.z-Math.sin(m.a)*4,m.a+Math.PI/2)
    await A.evaluate(()=>test.islands.start(test.islands.works.find(w=>w.id==='kihnu')))
    const at=await A.evaluate(()=>test.islands.target());if(Math.hypot(at.x-m.x,at.z-m.z)>7.5){for(const t=Date.now();Date.now()-t<9000;){const q=await A.me();if(Math.hypot(at.x-q.x,at.z-q.z)<7)break;await ha.drive(q.speed<2?1:0,Math.max(-1,Math.min(1,2*Math.atan2(Math.sin(Math.atan2(q.x-at.x,q.z-at.z)-q.a),Math.cos(Math.atan2(q.x-at.x,q.z-at.z)-q.a)))));await sleep(50)}for(let i=0;i<40&&(await A.me()).speed>.5;i++){await ha.drive(-1,0);await sleep(40)}await ha.rest()}
    const want=full?2:1;say('Manni takes seat '+want,await A.until(`g.p.hitch?.at===${want}`),(await A.me()).hitch);await sleep(1200);const h=await B.sees(m.id);say('the other page sees her there',h?.hitch?.at===want&&h.hitch.look===4,h);await A.shot('manni-'+want+'-juht');await B.shot('manni-'+want+'-teine')
    await ha.use();say('she waits where the vehicle is left',await A.until(`!g.p.hitch&&!g.p.ride&&!test.islands.run?.aboard`));await sleep(1200);await A.shot('manni-'+want+'-ootab');await A.evaluate(()=>test.islands.stop(''));if(full)await hb.use();await sleep(900)
  }
  say('no errors of the pages',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].join(' | ').slice(0,300));await A.context().close();await B.context().close()
  // ---- The controller.
  const C=await join('Puldi Peeter',[960,540],{init:plug}),hc=stickHand(C);await ride(C,hc,lemsi,'controller');await roll(C,hc,'controller');await C.shot('pult');await hc.use();say('controller: off it',await C.until(`!g.p.ride`));say('no errors of the page',!C.errors.length,C.errors.join(' | ').slice(0,300))
}catch(e){bad++;console.log('VIGA '+e.stack)}finally{await browser.close()}
console.log(bad?bad+' viga':'kõik korras');process.exit(bad?1:0)
