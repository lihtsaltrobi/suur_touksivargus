// B2142: at the Viru Gate with real keys: through both arches and between the towers, against the towers and walls, up and
// down the steps to the terrace over the kiosks and along it, by car through the gate; feet, floor and camera are looked at
// every frame. Then the walkers and the cars that go there by themselves. Needs a DEBUG=1 server.
//   node dev/viru-check.mjs --url http://127.0.0.1:9110 [--shots dir] [--size 390x844] [--only arch,steps,walls,car,people]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string'},size:{type:'string',default:'960x600'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),does=k=>!o.only||o.only.split(',').includes(k)
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {page}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari')
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,200))})
await page.evaluate(async()=>{
  window.g=await import('./game.js');window.R=await import('./viru-gate-rules.js');window.S=await import('./shapes.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('test');g.p.input=g.net.now()},200)
  // A solid of the gate that holds x,z at height y.
  window.within=(x,z,y,room=0)=>(g.town.current(x,z)?.solids||[]).find(b=>y>(b.base??-99)&&y<b.h-.05&&S.inside(b,x,z,room))
  window.follow=way=>{window.way=way.map(q=>[...q]);window.track=[];window.still=0;window.best=1e9
    const step=()=>{if(!window.way)return;const {p}=g;if(window.way.length){const [x,z]=window.way[0],d=Math.hypot(p.x-x,p.z-z)
        if(d<(p.ride?2:.5)){window.way.shift();window.best=1e9;window.still=performance.now()}
        else{if(d<window.best-.05){window.best=d;window.still=performance.now()}else window.still||=performance.now();const want=Math.atan2(p.x-x,p.z-z);if(p.ride){let da=want-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));p.a+=Math.max(-.07,Math.min(.07,da));if(p.speed>6)p.speed=6}else p.a=want;g.G.yaw=p.a}}
      const c=g.camera.position;track.push([performance.now(),p.x,p.z,p.y,g.floor(p.x,p.z,p.y),g.G.air>0?1:0,c.y<g.town.height(c.x,c.z)-.05?'under the ground':within(c.x,c.z,c.y,-.05)?'in a wall':''])
      requestAnimationFrame(step)};step()}
})
const picture=async name=>{if(o.shots)await page.screenshot({path:`${o.shots}/${name}.jpg`,type:'jpeg',quality:92})}
async function go(name,way,{keys=['KeyW'],ride='',seconds=60,stop=false,shot}={}){
  await page.evaluate(([x,z])=>debug.teleport(x,z),way[0]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await page.evaluate(([x,z,ride,nx,nz])=>{const {p,G,floor}=g;p.ride='';Object.assign(p,{x,z,y:floor(x,z)+.09,speed:0,a:Math.atan2(x-nx,z-nz)});G.yaw=p.a;G.vy=G.kick=0;p.ride=ride;if(ride){G.rideId='check';p.power=1}},[...way[0],ride,...way[1]]);await sleep(500)
  await page.evaluate(w=>follow(w),way);for(const k of keys)await page.keyboard.down(k)
  const end=Date.now()+seconds*1000;let left=9,n=0
  while(Date.now()<end){await sleep(120);const [l,s,held]=await page.evaluate(()=>[way.length,performance.now()-still,g.G.keys.size]);left=l;if(!l||s>(stop?1500:4000))break
    if(!held)for(const k of keys){await page.keyboard.up(k);await page.keyboard.down(k)}
    if(shot&&++n===14)await picture(shot)}
  for(const k of keys)await page.keyboard.up(k)
  const t=await page.evaluate(()=>{const t=track;window.way=null;return t}),at=t.at(-1);let turns=0,dir=0,jolt=0;const wrong={}
  for(let i=1;i<t.length;i++){const d=t[i][3]-t[i-1][3];jolt=Math.max(jolt,Math.abs(d));if(Math.abs(d)>.012){const s=Math.sign(d);if(dir&&s!==dir)turns++;dir=s}if(t[i][6])wrong[t[i][6]]=(wrong[t[i][6]]||0)+1}
  const off=Math.max(...t.filter(q=>!q[5]).map(q=>Math.abs(q[3]-q[4])))
  const inside=await page.evaluate(([x,z,y])=>!!within(x,z,y+.9),[at[1],at[2],at[3]])
  say((stop?!!left&&!inside:!left)&&off<.35&&jolt<.35,`${name}: ${left?'stopped at':'there,'} ${at.slice(1,3).map(v=>v.toFixed(1))}, ${(at[3]+14.8).toFixed(2)} m up, ${t.length} frames, at most ${off.toFixed(2)} m off the floor, ${jolt.toFixed(2)} m in one frame, ${turns} turns up and down${inside?', IN A WALL':''}`)
  for(const [k,v] of Object.entries(wrong))say(v<4,`${name}: the camera ${k} in ${v} frames`)
}
try{
  const south=[[896,211.65],[903,211.65],[907.4,211.65],[912,211.65],[925,209]],north=[[903,188],[907,188.7],[912.6,189],[917,190.2],[925,194]],up=[[912.62,211.2],[912.62,221.4],[912.95,223.3],[914.1,225],[916,228]]
  if(does('arch')){await go('through the southern arch',south,{shot:'arch-south'});await go('and back',south.toReversed());await go('through the northern arch',north,{shot:'arch-north'});await go('and back',north.toReversed());await go('ran between the towers',[[935,200],[909,200],[885,199]],{keys:['KeyW','ShiftLeft'],shot:'between'})}
  if(does('steps')){await go('up to the terrace',up,{shot:'steps'});await go('down from it',up.toReversed());await go('ran up',up,{keys:['KeyW','ShiftLeft']});await go('ran down',up.toReversed(),{keys:['KeyW','ShiftLeft']})
    await go('up from Valli street',[[900,223.45],[906,223.45],[909.5,223.45],[912.8,223.1],[914.1,225]],{shot:'west'});await go('along the terrace over the kiosks',[[918,218],[930,215],[950,213],[974,211]],{shot:'terrace'})}
  if(does('walls')){for(const [n,w] of [['the southern tower',[[920,205],[907.6,207.5]]],['the northern tower from the street',[[903,196],[911.3,193.1]]],['the gatehouse',[[898,218],[908,218]]],['the flower stalls',[[930,206],[930,214]]],['the hill\'s wall',[[892,233],[903,238]]],['over the terrace\'s rail',[[930,216],[930,208]]]])await go('against '+n,w,{stop:true})}
  if(does('car')){await go('a car into the town',[[960,199],[935,200.5],[912,200.3],[890,199.5]],{ride:'Car',shot:'car'});await go('and out',[[885,199],[905,200],[930,200.5],[955,199]],{ride:'Car'})}
  if(does('people')){
    await page.evaluate(()=>debug.teleport(893,203));await page.waitForFunction(()=>debug.ready()&&!test.loading.active,null,{timeout:150000,polling:300})
    await page.evaluate(()=>{const s=window.seen={all:new Set(),arch:new Set(),steps:new Set(),cars:new Set(),inside:{},off:0,n:0}
      const look=()=>{if(!window.seen)return;s.n++;const near=(x,z)=>x>890&&x<982&&z>186&&z<229
        for(const t of g.town.tiles.values()){for(const w of t.walkers){const q=w.actor.position;if(q.y<-50||!near(q.x,q.z)||w.actor.userData.unseen===true)continue
            s.all.add(w.id);if(R.wings.some(k=>Math.hypot(q.x-R.on(k,k.at,0)[0],q.z-R.on(k,k.at,0)[1])<1.2))s.arch.add(w.id);if(R.climbing(q.x,q.z))s.steps.add(w.id)
            s.off=Math.max(s.off,Math.abs(q.y-.08-g.town.height(q.x,q.z,q.y+.3)));const b=within(q.x,q.z,q.y+.9);if(b)(s.inside[w.id]??=[]).push([+q.x.toFixed(1),+q.z.toFixed(1)])}
          for(const c of t.cars){const q=c.actor.position;if(q.y>-50&&near(q.x,q.z)){s.cars.add(c.id);if(within(q.x,q.z,q.y+.6))(s.inside[c.id]??=[]).push([+q.x.toFixed(1),+q.z.toFixed(1)])}}}
        requestAnimationFrame(look)};look()})
    for(let k=0;k<6;k++){await sleep(5000);if(k%3===2)await picture('people-'+k)}
    const s=await page.evaluate(()=>{const s=seen;window.seen=null;return {n:s.n,off:s.off,all:s.all.size,arch:s.arch.size,steps:s.steps.size,cars:s.cars.size,inside:Object.entries(s.inside).map(([k,v])=>[k,v.length,v[0]])}})
    say(!s.inside.length&&s.off<.4,`30 s, ${s.n} frames: ${s.all} walkers, ${s.arch} through an arch, ${s.steps} on the steps, ${s.cars} cars; at most ${s.off.toFixed(2)} m off the floor; in a wall: ${JSON.stringify(s.inside)}`)
  }
  say(!errors.length,'errors: '+([...new Set(errors)].slice(0,5).join(' | ')||'none'))
}finally{await browser.close()}
console.log(bad.length?'VIGU '+bad.length:'KORRAS');process.exitCode=bad.length?1:0
