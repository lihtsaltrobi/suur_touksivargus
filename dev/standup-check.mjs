// B1908: the morning ring in front of the office (public/standup.js) in play, with real keys: the ring comes out, a whole
// morning is told, a player steps in with E and speaks, everybody sees it, they go in again; then two players in one
// ring, a second try, and the boss's word at the desk. --phone: on a small touch screen with taps.
//   node dev/standup-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--weather rain|snow] [--phone] [--part morning|two]
// Needs a DEBUG=1 server: it moves the ring's clock.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},weather:{type:'string',default:'clear'},phone:{type:'boolean'},part:{type:'string',default:'morning'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),tag=(o.phone?'phone-':'')+(o.weather==='clear'?'':o.weather+'-')
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${tag}${name}.jpg`,type:'jpeg',quality:92})}
async function join(name){
  const size=o.phone?[844,390]:[1280,720]
  const wrap={newPage:async a=>(await browser.newContext({...a,...o.phone&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})).newPage()}
  const {page}=await open(wrap,o.url,{size,season:o.weather==='snow'?'winter':'summer',time:'09:35',weather:o.weather,'no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{window.g=await import('./game.js');window.V=await import('./venues.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('ring');g.p.input=g.net.now()},200)},name)
  return page
}
// To (u,v) of the office frame, looking at (lu,lv).
const go=async(page,u,v,lu=10.75,lv=-4.1)=>{
  await page.evaluate(([u,v])=>{const q=V.spot([u,v]);debug.teleport(q.x,q.z)},[u,v])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await page.evaluate(([u,v])=>{const {p}=g,q=V.spot([u,v]);p.a=Math.atan2(p.x-q.x,p.z-q.z)},[lu,lv]);await sleep(1200)
}
const at=page=>page.evaluate(()=>test.standup.time())
// The server's clock for the ring: second t of a morning whose number is n, always one to come (nobody has spoken in it).
const set=async(page,t,n=null)=>{
  shift=await page.evaluate(()=>g.net.standup?.shift||0)
  const now=await at(page),days=n===null?0:(n-now.day%16+16)%16||16;shift+=((t-now.t)+days*2700)*1000
  await page.evaluate(ms=>test.standup.shift(ms),shift);await sleep(500)
}
let shift=0
const until=async(page,t)=>{while((await at(page)).t<t)await sleep(120)}
const label=page=>page.evaluate(()=>[...document.querySelectorAll('#prompt,#hint,#action,.prompt')].map(e=>e.textContent).join('|')+'|'+(g.G.action?.text||g.G.action?.label||''))
const offered=async page=>{for(let i=0;i<40;i++){if(/koosolekul ka/.test(await label(page)))return;await sleep(100)}say(false,'no offer: '+await label(page))}
const press=async page=>{await offered(page);if(o.phone)await page.locator('.act[data-key=KeyE]').first().tap();else await page.keyboard.press('KeyE')}
const pick=async(page,k)=>{const b=page.locator('#choose button').nth(k);await b.waitFor({timeout:8000});const text=await b.textContent();if(o.phone)await b.tap();else{for(let i=0;i<k;i++)await page.keyboard.press('ArrowDown');await page.keyboard.press('KeyE')}return text}
const cash=page=>page.evaluate(()=>g.stats.money)
try{
  const a=await join('Mari')
  if(o.part==='morning'){
    await go(a,17,-3,10.75,-4.1)
    await set(a,-18,0)
    say((await a.evaluate(()=>test.standup.crew.length))===0,'nobody before 9.27');await picture(a,'0-empty')
    await until(a,-7);await picture(a,'1-coming')
    // Every bubble of the morning, as the page shows it.
    await a.evaluate(()=>{window.told=[];window.watcher=setInterval(()=>{for(const e of document.querySelectorAll('.chatsBubble:not([hidden])'))if(told.at(-1)!==e.textContent)told.push(e.textContent)},60)})
    await until(a,1);say((await a.evaluate(()=>test.standup.crew.filter(k=>k.seen).length))>=7,'seven in the ring at 9.30')
    await until(a,12);await picture(a,'2-ring')
    if(!o.phone)await a.evaluate(()=>{test.standupOwn.did('fish');test.standupOwn.did('gym');test.standupOwn.did('theft')})
    // On foot into the ring, with the keys.
    await go(a,15.2,-4.1);say(!(await label(a)).includes('koosolek'),'no offer outside the ring')
    if(o.phone)await go(a,13.6,-4.1);else{await a.locator('canvas').first().click({position:{x:640,y:300}});await a.keyboard.down('KeyW');await a.waitForFunction(()=>Math.hypot(g.p.x-test.standup.centre.x,g.p.z-test.standup.centre.z)<3.2,null,{timeout:8000}).catch(()=>{});await a.keyboard.up('KeyW')}
    await sleep(400);const offer=await label(a);say(/koosolek/i.test(offer),'the offer: '+offer.slice(0,120));await picture(a,'3-offer')
    const had=await cash(a);await press(a);await a.locator('#choose button').first().waitFor({timeout:8000});await sleep(300);await picture(a,'4-choice')
    const mine=[await pick(a,0),await pick(a,1),await pick(a,2)];console.log('     '+mine.join(' / '))
    await a.waitForFunction(()=>test.standup.guests.length===1,null,{timeout:8000});await sleep(1200)
    say((await cash(a))===had+5,'the bonus: '+had+' → '+await cash(a))
    const turn=await a.evaluate(()=>test.standup.script.lines.filter(l=>l.guest===0).map(l=>[l.at,l.at+l.long]))
    await until(a,turn[0][0]+1);await picture(a,'5-own');await until(a,turn[3][0]+1);await picture(a,'6-answer')
    const end=await a.evaluate(()=>test.standup.script.end);await until(a,end-1.5);await picture(a,'7-ten');await until(a,end+5);await picture(a,'8-leaving')
    await a.waitForFunction(()=>test.standup.crew.length===0,null,{timeout:25000}).catch(()=>{});say((await a.evaluate(()=>test.standup.crew.length))===0,'the ring is gone')
    const heard=await a.evaluate(()=>{clearInterval(watcher);return told}),script=await a.evaluate(()=>test.standup.script.lines.map(l=>l.text))
    console.log('     heard: '+heard.join(' | '));const missed=script.filter(t=>!heard.includes(t));say(missed.length<=2,'told of the script: '+(script.length-missed.length)+' of '+script.length+(missed.length?' · not seen: '+missed.join(' | '):''))
    for(const t of mine)say(heard.includes(t)||(await a.evaluate(()=>g.camera.position.distanceTo(g.p)))<1,'one\'s own words over the head: '+t)
    // The costs: with and without the ring at the same place.
    await go(a,14.5,-1);const cost=async t=>{await a.evaluate(t=>test.standup.hold(t,2),t);await sleep(2500);return a.evaluate(()=>new Promise(done=>{const s=test.standup.stats,m0=s.ms,f0=s.frames,times=[];let calls=0,tris=0,last=performance.now(),n=0;const old=test.sample;test.sample=(x,y,z,i)=>{calls+=i.drawCalls??i.calls;tris+=i.triangles;n++};const f=now=>{times.push(now-last);last=now;if(times.length<240)requestAnimationFrame(f);else{test.sample=old;times.sort((a,b)=>a-b);done({median:times[120].toFixed(1),mean:(times.reduce((a,b)=>a+b)/240).toFixed(1),calls:Math.round(calls/n),tris:Math.round(tris/n),own:((s.ms-m0)/Math.max(1,s.frames-f0)).toFixed(3)})}};requestAnimationFrame(f)}))}
    for(const [name,t] of [['without',-100],['with',20],['without',-100],['with',30]])console.log('     '+name+' the ring: '+JSON.stringify(await cost(t)))
  }else{
    const b=await join('Jaan')
    await go(a,13.6,-3.4);await go(b,13.4,-5.3);await set(a,3,1);await sleep(300)
    await b.evaluate(()=>{test.standupOwn.did('arrest')})
    const lines=page=>page.evaluate(()=>JSON.stringify([test.standup.time().day,test.standup.script?.lines.map(l=>[+l.at.toFixed(3),l.who,l.text])]))
    say(await lines(a)===await lines(b),'both hear the same morning')
    await press(a);for(const k of [0,0,1])await pick(a,k);await press(b);for(const k of [0,0,0])await pick(b,k)
    await b.waitForFunction(()=>test.standup.guests.length===2,null,{timeout:9000});await a.waitForFunction(()=>test.standup.guests.length===2,null,{timeout:9000});await sleep(1500)
    say(await lines(a)===await lines(b),'and the same turns: '+await a.evaluate(()=>test.standup.script.lines.filter(l=>l.who[0]==='g').map(l=>l.who+' '+l.text).join(' / ')))
    const where=await a.evaluate(()=>[g.p,...g.w.others].map(q=>({x:q.x,z:q.z})));say(Math.hypot(where[0].x-where[1].x,where[0].z-where[1].z)>.8,'side by side: '+JSON.stringify(where.map(q=>[q.x.toFixed(1),q.z.toFixed(1)])))
    const turns=await a.evaluate(()=>['g0','g1'].map(w=>test.standup.script.lines.find(l=>l.who===w).at))
    await until(a,turns[0]+1);await picture(a,'two-first-a');await picture(b,'two-first-b');await until(a,turns[1]+.8);await picture(a,'two-second-a');await picture(b,'two-second-b')
    const now2=await label(a);say(/Noogutad/.test(now2)&&!/Rööv/.test(now2),'after the turn E only nods: '+now2);const bend=()=>a.evaluate(()=>new Promise(done=>{let lo=9,hi=-9;const from=performance.now(),f=()=>{const r=g.G.actors.get('me').body.userData.joints.body.rotation.x;lo=Math.min(lo,r);hi=Math.max(hi,r);performance.now()-from<1800?requestAnimationFrame(f):done([lo,hi,r])};f()}));await a.keyboard.press('KeyE');const n=await bend();say(n[0]<-.1&&Math.abs(n[2])<.08&&!(await a.evaluate(()=>!!document.querySelector('dialog[open]'))),'a nod: '+n.map(v=>v.toFixed(2)));await a.evaluate(()=>g.net.send({standup:{say:['walk','nod','mail']}}));await sleep(700)
    say((await a.evaluate(()=>test.standup.guests.length))===2,'nor by hand')
    // The same people in the same places at the same moment.
    const pos=await Promise.all([a,b].map(q=>q.evaluate(()=>test.standup.crew.map(k=>[k.who,k.x,k.z]))))
    say(pos[0].every(([w,x,z])=>{const k=pos[1].find(q=>q[0]===w);return k&&Math.hypot(k[1]-x,k[2]-z)<.15}),'the eight stand in the same places on both pages')
    // Hit by a player: that one falls and says nothing.
    await a.evaluate(()=>test.folk.hit('Putuka-Paul'));await sleep(900);await picture(a,'two-hit')
  }
}catch(e){bad.push(e.message);console.log(e)}
finally{for(const e of [...new Set(errors)].slice(0,10))console.log('page:',e);await browser.close()}
console.log(tag,o.part,bad.length?bad.length+' BAD':'all well');process.exit(bad.length?1:0)
