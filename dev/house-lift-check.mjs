// B1968: the lift and the stairs of Toompuiestee 35 (public/office-core.js) in play, with real keys: from the street
// through the door to a desk by lift, down by the stairs, up to the roof; two players in one car, one of whom leaves the
// game in mid ride; a saved place in the shaft; on a phone by touch; and what it all costs.
//   node dev/house-lift-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--part walk|two|phone|cost] [--time 11:00] [--weather clear] [--season summer] [--first]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},part:{type:'string',default:'walk'},time:{type:'string',default:'11:00'},weather:{type:'string',default:'clear'},season:{type:'string',default:'summer'},first:{type:'boolean'},upright:{type:'boolean'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),phone=o.part==='phone',tag=o.part+(o.first?'-first':'')+(o.upright?'-upright':'')+'-'
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${tag}${name}.jpg`,type:'jpeg',quality:92})}
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext({...a,...phone&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})).newPage()}
  const {page}=await open(wrap,o.url,{size:phone?(o.upright?[390,844]:[844,390]):[1280,720],season:o.season,time:o.time,weather:o.weather,'no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{window.g=await import('./game.js');window.V=await import('./venues.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('lift');g.p.input=g.net.now()},50)},name)
  return page
}
const go=async(page,u,v,lu,lv)=>{
  await page.evaluate(([u,v])=>{const q=V.spot([u,v]);debug.teleport(q.x,q.z)},[u,v])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await page.waitForFunction(()=>test.core?.ready||Math.hypot(g.p.x,g.p.z)>45,null,{timeout:30000});await face(page,lu,lv);await sleep(700)
}
const face=(page,u,v)=>page.evaluate(([u,v])=>{const {p}=g,q=V.spot([u,v]);p.a=Math.atan2(p.x-q.x,p.z-q.z)},[u,v])
const at=page=>page.evaluate(()=>({...test.core.me,car:test.core.car,room:g.p.room}))
const label=page=>page.evaluate(()=>[...document.querySelectorAll('#prompt,#hint,#action,.prompt')].map(e=>e.textContent).join('|')+'|'+(g.G.action?.text||g.G.action?.label||''))
const until=(page,f,ms=12000)=>page.waitForFunction(f,null,{timeout:ms,polling:50}).then(()=>true,()=>false)
// Walks with W to (u,v), turning towards it all the way; true when there.
const walk=async(page,u,v,{near=.35,ms=15000,run=false}={})=>{
  // On a phone the left thumb pushes the stick.
  const cdp=phone&&(page.cdp??=await page.context().newCDPSession(page)),thumb=async(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(phone){const {width,height}=page.viewportSize(),at={x:width>height?90:80,y:height-85};await thumb('touchStart',at);for(let i=1;i<6;i++)await thumb('touchMove',{x:at.x,y:at.y-i*10})}
  else{if(run)await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW')}
  let ok=false
  for(const end=Date.now()+ms;Date.now()<end&&!ok;){await face(page,u,v);const m=await at(page);ok=Math.hypot(m.u-u,m.v-v)<near;if(!ok)await sleep(25)}
  if(phone)await thumb('touchEnd');else{await page.keyboard.up('KeyW');if(run)await page.keyboard.up('ShiftLeft')}
  await sleep(120);return ok
}
// The mouse turns the view; here the keys do, as somebody without a mouse has it.
const smooth=page=>page.evaluate(()=>new Promise(done=>{const ys=[],rows=[];let last=performance.now();const f=now=>{ys.push([g.p.y,g.camera.position.y-g.p.y,test.core.car.moving]);rows.push(now-last);last=now;if(!test.core.car.moving&&ys.some(q=>q[2])||ys.length>900){const m=ys.filter(q=>q[2]);done({frames:m.length,jump:+Math.max(...m.slice(1).map((q,i)=>Math.abs(q[0]-m[i][0]))).toFixed(2),down:+Math.min(...m.slice(1).map((q,i)=>(m.at(-1)[0]>m[0][0]?1:-1)*(q[0]-m[i][0]))).toFixed(3),view:[Math.min(...m.map(q=>q[1])),Math.max(...m.map(q=>q[1]))].map(v=>+v.toFixed(2))})}else requestAnimationFrame(f)};requestAnimationFrame(f)}))
try{
  const a=await join('Mari')
  if(o.first)await a.evaluate(()=>localStorage.setItem('firstPerson','1'))
  if(o.part==='walk'){
    await go(a,15,0,0,0)
    // A new player's first key starts Jasper's scene, which takes the keys; join() stops it.
    await a.keyboard.press('KeyD');await sleep(3500);await go(a,15,0,0,0)
    if(o.first)await a.keyboard.press('Comma')
    say((await a.evaluate(()=>test.core.street.map(Math.abs).every(z=>z<.1))),'the street door is shut with nobody about');await picture(a,'01-street')
    const t0=Date.now();say(await walk(a,5.5,0),'through the street door on foot');say(await a.evaluate(()=>test.core.street.every(z=>Math.abs(z)>1)),'it slid open by itself');await picture(a,'02-lobby')
    say(await walk(a,-5.6,1.6),'to the lift');say(/Kutsu lift/.test(await label(a)),'the offer: '+await label(a));await picture(a,'03-call')
    await a.keyboard.press('KeyE');say(await until(a,()=>test.core.car.at===0&&test.core.car.open===1),'it comes and opens')
    say(await walk(a,-8.4,1.6),'into the car');await sleep(300);say(/3\. korrus/.test(await label(a)),'the button: '+await label(a));await picture(a,'04-panel')
    const t1=Date.now();await a.keyboard.press('KeyE');const s=smooth(a);await sleep(2300);await picture(a,'05-ride');say(await a.evaluate(()=>test.core.car.moving),'it goes');console.log('     '+JSON.stringify(await s))
    say(await until(a,()=>test.core.car.at===1&&test.core.car.open===1),'the 3rd floor');console.log('     the ride: '+((Date.now()-t1)/1000).toFixed(1)+' s')
    await face(a,0,1.6);await sleep(250);await picture(a,'06-third');say(await walk(a,-5.2,1.6)&&await walk(a,-3,-1.4)&&await walk(a,-1,-2.6,{near:.5}),'to a desk')
    console.log('     street to desk: '+((Date.now()-t0)/1000).toFixed(1)+' s (with the pictures) · '+await label(a));say(/arvuti|töö|Arvuti|laud/i.test(await label(a)),'the desk offers its work');await picture(a,'07-desk')
    // Down by the stairs, running.
    await walk(a,-3,-1);await walk(a,-4,4.05);const t2=Date.now(),run={run:true,near:.45}
    say(await walk(a,-6,4,run)&&await walk(a,-9.2,4,run),'into the stairs');await picture(a,'08-stairs-top')
    for(let k=2;k>=0;k--){await walk(a,-9.2,8.2,run);if(k===1)await picture(a,'09-stairs');await walk(a,-7.9,8.2,run);await walk(a,-7.9,4,run);if(k)await walk(a,-9.2,4,run)}
    const m=await at(a);say(m.y<.4,'on the ground: '+m.y);say(await walk(a,-5.6,4),'out of the stairs');console.log('     down the stairs: '+((Date.now()-t2)/1000).toFixed(1)+' s · health '+await a.evaluate(()=>g.stats.health))
    // Up again on foot, a knock on the way.
    say(await walk(a,-7.9,4)&&await walk(a,-7.9,8.2)&&await walk(a,-9.2,8.2)&&await walk(a,-9.2,4)&&await walk(a,-7.9,4),'up two flights');const k=await at(a);say(Math.abs(k.y-4.09)<.2,'on the 1st floor: '+k.y);say(/Koputa/.test(await label(a)),await label(a));await picture(a,'10-first');await a.keyboard.press('KeyE');await sleep(300)
    // The roof by the number key, from the ground.
    await go(a,-5.6,1.6,-9,1.6);await a.keyboard.press('KeyE');await until(a,()=>test.core.car.at===0&&test.core.car.open===1);await walk(a,-8.4,1.6);await a.keyboard.press('Digit2');await sleep(250);say((await at(a)).car.at===0,'the 2nd floor\'s button does nothing')
    await a.keyboard.press('Digit4');say(await until(a,()=>test.core.car.at===2&&test.core.car.open===1),'the roof');say(await walk(a,-6,1.6)&&await walk(a,-6,-4)&&await walk(a,-3,-9,{near:1}),'out to the paragliders');await picture(a,'11-roof');say((await at(a)).y>28,'on the roof: '+(await at(a)).y);console.log('     '+await label(a))
    await walk(a,-6,-4);await walk(a,-6,1.6,{near:.25});await face(a,-9,1.6);await sleep(200);await picture(a,'12-roof-lift');if(!(await a.evaluate(()=>test.core.car.at===2&&test.core.car.open===1))){await a.keyboard.press('KeyE');await until(a,()=>test.core.car.at===2&&test.core.car.open===1)}
    say(await walk(a,-8.4,1.6),'into the car again')
    // A blow of fate in mid ride: he lies in the car, and it opens all the same.
    await a.keyboard.press('Digit0');await until(a,()=>test.core.car.moving);await a.evaluate(()=>{g.p.fall=g.net.now()});say(await until(a,()=>test.core.car.at===0&&test.core.car.open===1),'down, lying');const l=await at(a);say(l.y<.3&&l.where==='car','with the car: '+l.y);await sleep(1800)
    // A saved place in the empty shaft, 7 m up.
    await walk(a,-5.4,1.6);await a.evaluate(()=>{const q=V.spot([-8.5,1.6]);g.w.warp(q.x,q.z,0);g.p.y=7});await sleep(500);const r=await at(a);say(r.u>-6.6&&(Math.abs(r.y-12)<.3||r.y<.3),'out of the shaft: '+JSON.stringify([r.u,r.v,r.y]))
  }else if(o.part==='two'){
    const b=await join('Jaan')
    await go(a,-5.6,1.6,-9,1.6);await go(b,-5.6,.2,-9,1.6);await a.keyboard.press('KeyE');await b.keyboard.press('KeyE');await until(a,()=>test.core.car.at===0&&test.core.car.open===1)
    say(await walk(a,-9,1)&&await walk(b,-5.6,1.6)&&await walk(b,-8,2.1),'both in one car');await face(a,-7,2);await sleep(400);await picture(a,'1-both');await picture(b,'2-both-b')
    await b.keyboard.press('KeyE')
    await until(a,()=>test.core.car.moving);await sleep(900)
    const gap=page=>page.evaluate(()=>{const o=g.net.players.find(o=>o.id!==g.net.id&&o.room==='city'),q=g.G.actors.get(o.id);return {other:+q.position.y.toFixed(2),me:+g.p.y.toFixed(2),car:test.core.car.y,shown:q.visible}})
    const ga=await gap(a),gb=await gap(b);say([ga,gb].every(q=>Math.abs(q.other-q.car-.09)<.03&&Math.abs(q.me-q.car-.09)<.03),'each sees the other on the car\'s floor: '+JSON.stringify([ga,gb]));await picture(a,'3-ride')
    const [ca,cb]=await Promise.all([a,b].map(q=>q.evaluate(()=>({leg:g.net.houseLift.t35}))));say(JSON.stringify(ca)===JSON.stringify(cb),'one leg on both pages')
    await until(b,()=>test.core.car.at===1&&test.core.car.open===1);await sleep(200)
    // Two calls at once: one goes out and calls it down, the other wants the roof; then he leaves the game on the way.
    say(await walk(b,-5.4,1.6),'one gets out');await a.keyboard.press('Digit4');await sleep(200);say(await until(a,()=>test.core.car.moving),'the other goes on up');await b.keyboard.press('KeyE');await sleep(500);await picture(b,'4-called')
    await a.close();say(await until(b,()=>test.core.car.at===1&&test.core.car.open===1&&test.core.car.from===2,25000),'he left the game half way; it has been on the roof and comes to the 3rd floor')
    say(await walk(b,-8.4,1.6),'in');await b.keyboard.press('Digit0');say(await until(b,()=>test.core.car.at===0&&test.core.car.open===1),'and down');await face(b,0,1.6);await sleep(200);say(await walk(b,-4,1.6),'out into the lobby')
    // The doors as they shut: he stands in them.
    await b.evaluate(()=>{const q=V.spot([-7.05,1.6]);g.p.x=q.x;g.p.z=q.z});await until(b,()=>test.core.car.shut&&test.core.car.open<.4,9000);await sleep(700);const s=await at(b);say(s.u>-6.5||s.u<-7.55,'not between the doors: '+s.u)
  }else if(phone){
    await go(a,-5.4,1.6,-9,1.6)
    // A new player's first touch starts Jasper's scene over the whole screen; join() stops it.
    await a.touchscreen.tap(phone&&o.upright?200:420,240).catch(()=>{});await sleep(3500);await face(a,-9,1.6);await sleep(400);await picture(a,'1-lobby')
    const tap=async()=>{const b=a.locator('.act[data-key=KeyE]').first();await b.waitFor({timeout:5000});const t=await b.textContent();await b.tap();return t}
    say(/Kutsu lift/.test(await tap()),'the call by touch');await until(a,()=>test.core.car.at===0&&test.core.car.open===1);say(await walk(a,-8.2,1.6),'in by the stick');await face(a,-10,1.6);await sleep(400);await picture(a,'2-panel')
    // A finger on the button of the 3rd floor itself.
    const xy=await a.evaluate(()=>test.core.screen('3'));console.log('     the button is at '+JSON.stringify(xy));await a.touchscreen.tap(xy.x,xy.y);say(await until(a,()=>test.core.car.to===1,2500),'the 3rd floor by a touch on its button');await until(a,()=>test.core.car.moving);await sleep(800);await picture(a,'3-ride')
    say(await until(a,()=>test.core.car.at===1&&test.core.car.open===1),'there');const t=await tap();say(/tänavale/.test(t),'and back by the E button: '+t);say(await until(a,()=>test.core.car.at===0&&test.core.car.open===1),'down again');await face(a,0,1.6);await sleep(300);await picture(a,'4-out')
    await go(a,-6,4,-9,4);await walk(a,-7.9,4);await face(a,-7.9,8);await sleep(300);await picture(a,'5-stairs')
  }else{
    const cost=async(name,u,v,lu,lv)=>{await go(a,u,v,lu,lv);await sleep(2500);const r=await a.evaluate(()=>new Promise(done=>{const s=test.core?.stats||{ms:0,frames:0},m0=s.ms,f0=s.frames,times=[];let calls=0,tris=0,n=0,last=performance.now();const old=test.sample;test.sample=(x,y,z,i)=>{calls+=i.drawCalls??i.calls;tris+=i.triangles;n++};const f=now=>{times.push(now-last);last=now;if(times.length<300)requestAnimationFrame(f);else{test.sample=old;times.sort((a,b)=>a-b);done({median:times[150].toFixed(1),mean:(times.reduce((a,b)=>a+b)/300).toFixed(1),calls:Math.round(calls/n),tris:Math.round(tris/n),own:((s.ms-m0)/Math.max(1,s.frames-f0)).toFixed(3)})}};requestAnimationFrame(f)}));console.log('     '+name+': '+JSON.stringify(r))}
    for(let i=0;i<2;i++){await cost('street',17,.5,0,.5);await cost('lobby',4,1,-7,1.6);await cost('at the lift',-5.2,1.6,-9,1.6)}
  }
}catch(e){bad.push(e);console.log(e)}
for(const e of errors.slice(0,6)){console.log(e);bad.push(e)}
console.log(tag+(bad.length?' '+bad.length+' BAD':' all well'));await browser.close();process.exit(bad.length?1:0)
