// B2001: over Linnahall with real keys: on foot, running and on wheels from the city to the sea and back, up from the
// street under the terrace, onto the roofs, down to the water, into every court and out again. Every frame the height of the
// feet is held against the drawn mesh (a ray down onto it), so nobody floats or sinks. Needs a DEBUG=1 server.
//   node dev/linnahall-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--only foot,run,Bolt,Bike,Skate,Moto,Quad,Car,Van,pit,roof,quay,courts,road,rails]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),does=k=>!o.only||o.only.split(',').includes(k)
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {page:a}=await open(browser,o.url,{size:[960,600],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari')
a.on('pageerror',e=>errors.push(e.message));a.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,200))})
const picture=async name=>{if(o.shots)await a.screenshot({path:`${o.shots}/${name}.jpg`,type:'jpeg',quality:90})}
await a.evaluate(async()=>{
  window.g=await import('./game.js');window.R=await import('./linnahall-rules.js');g.p.name='Mari'
  const {T}=await import('./art.js'),ray=new T.Raycaster()
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('test');g.p.input=g.net.now()},200)
  // The drawn surface nearest under a point a step over the feet.
  window.drawn=(x,y,z)=>{let mesh=null;for(const t of g.town.tiles.values())t.g?.traverse(q=>{if(q.isMesh&&q.name==='Linnahall')mesh=q});if(!mesh)return null
    ray.set(new T.Vector3(x,y+.7,z),new T.Vector3(0,-1,0));ray.far=8;return ray.intersectObject(mesh)[0]?.point.y??null}
  // Whether the floor there is the building's (not the bare ground its lowest steps lie under).
  window.onStone=(w,v,y)=>{const q=R.partAt(w,v);return !!q&&!q.hole&&Math.abs(R.topOf(q,w,v)-R.datum-y)<.02}
  // Steers towards each place of the way in turn; the keys do the walking.
  window.follow=way=>{window.way=way.map(([w,v])=>R.world(w,v));window.track=[];window.best=Infinity;window.still=0
    const step=()=>{if(!window.way)return;const {p}=g;if(way.length&&window.way.length){
      const [x,z]=window.way[0],d=Math.hypot(p.x-x,p.z-z);if(d<(p.ride?2.2:.7)){window.way.shift();window.best=Infinity;window.still=0}
      else{if(d<window.best-.05){window.best=d;window.still=performance.now()}else window.still||=performance.now();const want=Math.atan2(p.x-x,p.z-z);if(p.ride){let da=want-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));p.a+=Math.max(-.05,Math.min(.05,da))}else p.a=want}}
      const [w,v]=R.local(p.x,p.z)
      if(p.ride&&p.speed>6.5&&(R.onSteps(p.x,p.z,p.y)||[2,5].some(d=>R.onSteps(p.x-Math.sin(p.a)*d,p.z-Math.cos(p.a)*d,p.y))))p.speed=6.5 // a careful rider: flat out down a stair he flies off it (airborne-rules.js) and is thrown
      track.push([performance.now(),w,v,p.y,g.floor(p.x,p.z,p.y),track.length%3||!onStone(w,v,g.floor(p.x,p.z,p.y))?NaN:drawn(p.x,p.y,p.z)??NaN,g.G.grounded===false||g.G.air>0?1:0]);requestAnimationFrame(step)};step()}
})
async function put(w,v,ride='',y=null){
  await a.evaluate(([w,v])=>{const [x,z]=R.world(w,v);debug.teleport(x,z)},[w,v])
  await a.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await a.evaluate(([w,v,ride,y])=>{const [x,z]=R.world(w,v),{p,G,floor}=g;p.ride='';Object.assign(p,{x,z,y:y==null?floor(x,z)+.09:y-R.datum+.09,speed:0});G.vy=G.kick=0;p.ride=ride;if(ride){G.rideId='check';p.power=1;if(ride==='Bolt')p.charge=1}},[w,v,ride,y]);await sleep(400)
}
async function go(name,way,{keys=['KeyW'],ride='',from=null,seconds=130,y=null,shot=null}={}){
  await put(...(from||way[0]),ride,y)
  await a.evaluate(way=>follow(way),way);for(const k of keys)await a.keyboard.down(k)
  const end=Date.now()+seconds*1000;let left=9,stuck=false,half=false
  while(Date.now()<end){await sleep(150);const s=await a.evaluate(()=>[way.length,way.length&&still?performance.now()-still:0,g.G.keys.size]);left=s[0];if(!left)break
    if(!s[2]){for(const k of keys)await a.keyboard.up(k);for(const k of keys)await a.keyboard.down(k);await a.evaluate(()=>{window.still=performance.now()});continue} // the story's first scene lets go of the keys
    if(s[1]>4000){stuck=true;break}
    if(shot&&!half&&left<way.length/2){half=true;await picture(shot)}}
  for(const k of keys)await a.keyboard.up(k)
  const {t,at,rode}=await a.evaluate(()=>{const t=track;window.way=null;return {t,at:R.local(g.p.x,g.p.z).map(n=>+n.toFixed(1)).concat(+(g.p.y+R.datum).toFixed(2)),rode:g.p.ride}})
  const on=t.filter(q=>!q[6]&&q[5]===q[5]),off=on.map(q=>q[3]-q[5]),lo=Math.min(...off),hi=Math.max(...off),jump=Math.max(0,...t.slice(1).map((q,k)=>Math.abs(q[3]-t[k][3])))
  say(!left&&!stuck&&rode===ride,`${name}: ${left?'STOPPED at ':'there, '}${at} ${rode||''} ${((t.at(-1)[0]-t[0][0])/1000).toFixed(0)} s, ${on.length?`feet ${lo.toFixed(2)}..${hi.toFixed(2)} m over the stone (${on.length} looks)`:'on the bare ground'}, greatest step a frame ${jump.toFixed(2)}`)
  if(left)console.log('     beside it: '+await a.evaluate(async()=>{const {p,G}=g,S=await import('./shapes.js'),near=q=>Math.hypot(q.x-p.x,q.z-p.z);const o=[];for(const b of G.walls)if(b.h>p.y+.32&&!(b.base>p.y+1.8)&&S.inside(b,p.x,p.z,.6))o.push('wall '+JSON.stringify(b).slice(0,160));for(const t of test.town.tiles.values()){for(const c of t.cars)if(near(c.actor.position)<4)o.push('car '+c.type);for(const c of t.walkers)if(near(c.actor.position)<2)o.push('walker')}return o.join(' | ')||'nothing'}))
  if(lo<-.25||hi>.45)say(false,name+': off the stone at '+JSON.stringify(on.filter((q,k)=>off[k]<-.25||off[k]>.45).slice(0,4).map(q=>q.slice(1,6).map(n=>+n.toFixed(2)))))
  return !left
}
const north=[[-17,-6],[-17,12],[-9,30],[-9,72],[-17,100],[-17,295],[-17,345],[-18,397],[-18,411]],south=[[18,411],[18,398],[18,340],[18,298],[18,160],[10,80],[10,30],[17,14],[17,-6]]
try{
  if(does('foot'))await go('walked city to sea',north,{shot:'foot'})
  if(does('run')){await go('ran sea to city',south,{keys:['KeyW','ShiftLeft'],shot:'run'})}
  for(const ride of ['Bolt','Bike','Skate','Moto','Quad','Car','Van'])if(does(ride)){const known=await a.evaluate(async r=>r in (await import('./motion.js')).vehicles,ride);if(!known){console.log('     no',ride);continue}
    await go(ride+' city to sea',north,{ride,shot:ride});if(ride==='Bolt'||ride==='Car')await go(ride+' sea to city',south,{ride})}
  if(does('pit')){await go('up from the street',[[-16,49],[-16,70],[-9,75]],{y:null,shot:'pit'});await go('down to the street',[[18,72],[18,50]],{from:[18,72]});await go('under the terrace along the street',[[-40,42],[40,42]])}
  if(does('roof')){await go('walkway to the west roof and back',[[-17,200],[-17,224.5],[-27,224.5],[-40,240],[-27,224.5],[-17,224.5],[-17,235]],{shot:'roof'});await go('and between the walkways',[[18,235],[18,224.5],[7,224.5],[-7,224.5],[-17,224.5]])}
  if(does('quay'))await go('the quay down to the water',[[-37,376],[-43,376],[-49.7,376]],{shot:'quay'})
  if(does('courts')){
    await go('out of the pool',[[0,340],[0,322],[0,312]],{from:[0,340]});await go('middle court to the sea',[[0,276],[0,312]])
    await go('upper court out',[[0,264],[-9,269.7],[-17,269.7]]);await go('lower court out',[[0,180],[-9,175.3],[-17,175.3]])
    await go('service yard out',[[-60,171],[-32.6,171],[-32.6,150]])
  }
  if(does('road'))await go('service road through',[[-50,171],[50,171],[32,171],[32,150]])
  if(does('courts')){
    await go('up the west side',[[-95,221.5],[-75,221.5],[-75,282],[-24,282],[-24,295],[-17,296]]);await go('slot',[[.5,10],[.5,-6]])
  }
  if(does('rails'))for(const [w,v,W,V] of [[-22,100,-34,100],[22,120,34,120],[-17,230,-30,238],[0,20,8,20],[-24,350,-32,350]])for(const keys of [['KeyW'],['KeyW','ShiftLeft']]){
    await put(w,v);await a.evaluate(q=>follow([q]),[W,V]);for(const k of keys)await a.keyboard.down(k);await sleep(3500);for(const k of keys)await a.keyboard.up(k)
    const q=await a.evaluate(()=>{window.way=null;return [...R.local(g.p.x,g.p.z),g.p.y+R.datum].map(n=>+n.toFixed(2))});console.log('     '+keys.join('+')+' from '+[w,v]+' towards '+[W,V]+': '+q)}
  say(!errors.length,'errors: '+(errors.slice(0,5).join(' | ')||'none'))
}finally{await browser.close()}
console.log(bad.length?'VIGU '+bad.length:'KORRAS');process.exitCode=bad.length?1:0
