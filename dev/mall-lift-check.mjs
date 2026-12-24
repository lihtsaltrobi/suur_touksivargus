// B1969: the shared lift of a shopping centre (public/mall-lift.js) in play, with real keys: in from the street, called,
// every level by its button, a fall in mid ride; two players in one car, one of whom leaves the game on the way up, the
// other the centre; on a phone by touch; and what a frame costs in the centre.
//   node dev/mall-lift-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--part all|two|phone|cost] [--upright] [--first]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},part:{type:'string',default:'all'},upright:{type:'boolean'},first:{type:'boolean'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),phone=o.part==='phone',tag=o.part+(o.upright?'-upright':'')+(o.first?'-first':'')+'-'
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${tag}${name}.jpg`,type:'jpeg',quality:92})}
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext({...a,...phone&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})).newPage()}
  const {page}=await open(wrap,o.url,{size:phone?(o.upright?[390,844]:[844,390]):[1280,720],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async([name,first])=>{window.g=await import('./game.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('lift');g.p.input=g.net.now()},50)},[name])
  // A new player's first key starts Jasper's scene, which takes the keys; the line above stops it.
  if(phone)await page.touchscreen.tap(o.upright?200:420,240);else await page.keyboard.press('KeyD')
  await sleep(3500);if(o.first)await page.keyboard.press('Comma')
  return page
}
// To the door on foot is the city's matter: put before it, E, in.
async function enter(page,id='laikmaa'){
  await page.evaluate(()=>debug.teleport(1300,226));await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  const d=await page.waitForFunction(id=>test.mall.doors[id],id,{timeout:60000,polling:300}).then(h=>h.jsonValue())
  await page.evaluate(d=>{debug.teleport(d.x+Math.sin(d.a)*.4,d.z+Math.cos(d.a)*.4)},d);await sleep(1500)
  const text=await page.evaluate(()=>g.G.action?.text||g.G.action?.label||'')
  if(phone)await page.locator('.act[data-key=KeyE]').first().tap();else await page.keyboard.press('KeyE')
  say(await page.waitForFunction(()=>g.w.game?.id==='keskus-viru',null,{timeout:10000}).then(()=>true,()=>false),'in by the street door: '+text)
  await page.waitForFunction(()=>test.mall.state?.built.length===5,null,{timeout:60000});await sleep(500)
}
const L={x:32.2,z:7.2}
const at=page=>page.evaluate(()=>({x:+g.p.x.toFixed(2),y:+g.p.y.toFixed(2),z:+g.p.z.toFixed(2),n:test.mall.state?.n,riding:test.mallLift.riding}))
const face=(page,x,z)=>page.evaluate(([x,z])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z)},[x,z])
const label=page=>page.evaluate(()=>g.G.action?.text||g.G.action?.label||'')
const until=(page,f,arg,ms=15000)=>page.waitForFunction(f,arg,{timeout:ms,polling:50}).then(()=>true,()=>false)
const stands=(page,i)=>until(page,i=>test.mallLift.car.at===i&&test.mallLift.car.open===1,i)
const walk=async(page,x,z,{near=.35,ms=20000}={})=>{
  const cdp=phone&&(page.cdp??=await page.context().newCDPSession(page)),thumb=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  if(phone){const {width,height}=page.viewportSize(),q={x:width>height?90:80,y:height-85};await thumb('touchStart',q);for(let i=1;i<6;i++)await thumb('touchMove',{x:q.x,y:q.y-i*10})}
  else await page.keyboard.down('KeyW')
  let ok=false
  for(const end=Date.now()+ms;Date.now()<end&&!ok;){await face(page,x,z);const m=await at(page);ok=Math.hypot(m.x-x,m.z-z)<near;if(!ok)await sleep(25)}
  if(phone)await thumb('touchEnd');else await page.keyboard.up('KeyW')
  await sleep(150);return ok
}
const before=(page,n,z=0)=>page.evaluate(([n,x,z,a])=>test.mall.look(n,x,z,a),[n,L.x+2.2,L.z+z,Math.PI/2])
const enterCar=async(page,i,key=()=>page.keyboard.press('KeyE'))=>{if(!(await page.evaluate(i=>test.mallLift.car.at===i&&test.mallLift.car.open===1&&!test.mallLift.car.shut,i))){await key();if(!(await stands(page,i)))return false}return walk(page,L.x-.1,L.z)}
try{
  const a=await join('Mari');await enter(a)
  if(o.part==='all'){
    await sleep(500);await picture(a,'01-door')
    say(await walk(a,56,10.5)&&await walk(a,48,7.4)&&await walk(a,L.x+2.2,L.z),'on foot from the door to the lift');say(/Kutsu lift/.test(await label(a)),'the offer: '+await label(a));await picture(a,'02-call')
    await a.keyboard.press('KeyE');await sleep(500);await picture(a,'03-lit');say(await stands(a,2),'it comes and opens');say(await walk(a,L.x-.1,L.z),'in');await sleep(400);console.log('     '+await label(a));await picture(a,'04-panel')
    for(const [key,n,i] of [['Digit3',3,4],['Digit2',2,3],['Digit0',0,1],['Minus',-1,0],['Digit1',1,2]]){
      const t=Date.now();await a.keyboard.press(key);if(!(await until(a,()=>test.mallLift.car.moving,null,4000)))say(false,'does not go to '+n)
      await sleep(900);const mid=await at(a),car=await a.evaluate(()=>test.mallLift.car.y);if(n===3||n===-1)await picture(a,'05-ride-'+n)
      const there=await stands(a,i),m=await at(a);say(there&&m.n===n&&Math.abs(m.y-(n+1)*5-.09)<.05&&Math.abs(mid.y-car-.09)<.5,'to '+n+' by its key in '+((Date.now()-t)/1000).toFixed(1)+' s, y '+m.y)
      say(await walk(a,L.x+3,L.z),'out on '+n);await face(a,L.x,L.z);await sleep(300);await picture(a,'06-level-'+n);say(await enterCar(a,i),'in again')
    }
    // By looking at a button: the one under the crosshair.
    await a.evaluate(()=>{g.p.a=Math.PI/2});for(const want of ['3','-1']){
      let got=null;for(let p=-.35;p<.6&&got!==want;p+=.03){await a.evaluate(([p,s])=>{g.G.pitch=p;g.p.a=Math.PI/2+s},[p,.0]);await sleep(60);for(const s of [0,.12,.24,.36]){await a.evaluate(s=>{g.p.a=Math.PI/2+s},s);await sleep(50);got=await a.evaluate(()=>test.mallLift.looked);if(got===want)break}}
      say(got===want,'the look on button '+want+': '+await label(a))
    }
    await a.evaluate(()=>{g.G.pitch=.126;g.p.a=Math.PI/2})
    // Falls down in mid ride: comes along all the same, and out by X in the next ride.
    await a.keyboard.press('Digit3');await until(a,()=>test.mallLift.car.moving);await a.evaluate(()=>{g.p.fall=g.net.now()});say(await stands(a,4),'up, lying');say(Math.abs((await at(a)).y-20.09)<.1,'with the car');await sleep(2500)
    // Into an empty shaft: put before the doors.
    await walk(a,L.x+3,L.z);await a.keyboard.press('KeyE');await a.evaluate(()=>test.mall.look(0,32.2,7.2,1.57));await sleep(500);const r=await at(a);say(r.x>34,'out of the empty shaft: '+JSON.stringify(r))
    await before(a,1);await sleep(300);await enterCar(a,2);await a.keyboard.press('Digit3');await until(a,()=>test.mallLift.car.moving);await sleep(600);await a.keyboard.press('KeyX')
    say(await until(a,()=>!g.w.game),'left the centre in mid ride');say(!(await a.evaluate(()=>document.body.classList.contains('inLift'))),'nothing of the lift left behind')
  }else if(o.part==='two'){
    const b=await join('Jaan');await enter(b);console.log('     health '+await a.evaluate(()=>g.stats.health??g.p.health));await before(a,1);await before(b,1,-1.2);await sleep(500);await a.keyboard.press('KeyE');await stands(a,2)
    say(await walk(a,L.x-.6,L.z-.5)&&await walk(b,L.x+1.6,L.z)&&await walk(b,L.x-.2,L.z+.55),'both in one car');await face(a,L.x+1,L.z+1);await sleep(400);await picture(a,'1-both')
    await b.keyboard.press('Digit3');await until(a,()=>test.mallLift.car.moving);await sleep(1200)
    const gap=page=>page.evaluate(()=>{const o=g.net.players.find(o=>o.id!==g.net.id&&o.room===g.p.room),q=g.G.actors.get(o.id);return {other:+q.position.y.toFixed(2),me:+g.p.y.toFixed(2),car:test.mallLift.car.y}})
    const both=[await gap(a),await gap(b)];console.log('     health '+await a.evaluate(()=>g.stats.health??g.p.health));say(both.every(q=>Math.abs(q.other-q.car-.09)<.05&&Math.abs(q.me-q.car-.09)<.05),'each stands on the car\'s floor for the other: '+JSON.stringify(both));await picture(b,'2-ride')
    await stands(b,4);say(await walk(b,L.x+2.2,L.z),'one gets out on 3');await a.keyboard.press('Minus');await until(b,()=>test.mallLift.car.moving);await b.keyboard.press('KeyE');await sleep(700);await picture(b,'3-called')
    await a.close();say(await until(b,()=>test.mallLift.car.at===4&&test.mallLift.car.open===1&&test.mallLift.car.from===0,null,30000),'the other left the game half way; it has been on -1 and comes back')
    say(await walk(b,L.x-.1,L.z),'in');await b.keyboard.press('Digit1');say(await stands(b,2),'and down to 1');await b.evaluate(()=>{g.p.x=33.35;g.p.z=7.2});await until(b,()=>test.mallLift.car.shut&&test.mallLift.car.open<.4,null,9000);await sleep(700)
    const s=await at(b);say(Math.abs(s.x-L.x-1.2)>.4,'not between the doors: '+s.x)
  }else if(phone){
    const tap=async()=>{const b=a.locator('.act[data-key=KeyE]').first();await b.waitFor({timeout:5000});const t=await b.textContent();await b.tap();return t}
    await before(a,1);await sleep(600);await picture(a,'1-hall');say(/Kutsu lift/.test(await tap()),'the call by touch');await stands(a,2);say(await walk(a,L.x-.2,L.z),'in by the stick');await face(a,L.x-3,L.z);await sleep(700);await picture(a,'2-panel')
    const q=await a.evaluate(()=>test.mallLift.screen('3'));console.log('     the button is at '+JSON.stringify(q));await a.touchscreen.tap(q.x,q.y);say(await until(a,()=>test.mallLift.car.to===4,null,3000),'level 3 by a touch on its button');await until(a,()=>test.mallLift.car.moving);await sleep(900);await picture(a,'3-ride')
    say(await stands(a,4),'there');const t=await tap();say(/1\. korrus/.test(t),'back by the E button: '+t);say(await stands(a,2),'down again');say(await walk(a,L.x+3,L.z),'out by the stick');await picture(a,'4-out')
  }else{
    for(let i=0;i<2;i++)for(const [name,n,x,z,yaw] of [['hall 1',1,10,8,-1.2],['before the lift',1,36.4,7.2,Math.PI/2],['level 3',3,36,8,1.8]]){
      await a.evaluate(q=>test.mall.look(...q),[n,x,z,yaw]);await sleep(2500)
      const r=await a.evaluate(()=>new Promise(done=>{const times=[];let calls=0,tris=0,n=0,last=performance.now();const old=test.sample;test.sample=(x,y,z,i)=>{calls+=i.drawCalls??i.calls;tris+=i.triangles;n++};const f=now=>{times.push(now-last);last=now;if(times.length<300)requestAnimationFrame(f);else{test.sample=old;times.sort((a,b)=>a-b);done({median:times[150].toFixed(1),mean:(times.reduce((a,b)=>a+b)/300).toFixed(1),calls:Math.round(calls/n),tris:Math.round(tris/n)})}};requestAnimationFrame(f)}));console.log('     '+name+': '+JSON.stringify(r))
    }
  }
}catch(e){bad.push(e);console.log(e)}
for(const e of errors.slice(0,6)){console.log(e);bad.push(e)}
console.log(tag+(bad.length?' '+bad.length+' BAD':' all well'));await browser.close();process.exit(bad.length?1:0)
