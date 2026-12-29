// B2201: round Jaani kirik with real keys: along the front, both sides and behind the chancel, and against its walls and doors from every side; feet and
// camera are looked at every frame. Then who walks there by themselves. Needs a DEBUG=1 server.
//   node dev/jaani-check.mjs --url http://127.0.0.1:9100 [--shots dir] [--size 390x844] [--only round,walls,people]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {at} from '../public/jaani-kirik-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string'},size:{type:'string',default:'960x600'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),does=k=>!o.only||o.only.split(',').includes(k)
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {page}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari')
page.on('pageerror',e=>errors.push(e.message))
await page.evaluate(async()=>{
  window.g=await import('./game.js');window.R=await import('./jaani-kirik-rules.js');window.S=await import('./shapes.js');window.solids=R.solids()
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('test');g.p.input=g.net.now()},200)
  window.within=(x,z,y,room=0)=>solids.some(b=>y<b.h-.05&&S.inside(b,x,z,room))
  window.follow=way=>{window.way=way.map(q=>[...q]);window.track=[];window.still=0;window.best=1e9
    const step=()=>{if(!window.way)return;const {p}=g;if(window.way.length){const [x,z]=window.way[0],d=Math.hypot(p.x-x,p.z-z)
        if(d<1){window.way.shift();window.best=1e9;window.still=performance.now()}
        else{if(d<window.best-.05){window.best=d;window.still=performance.now()}else window.still||=performance.now();g.G.yaw=p.a=Math.atan2(p.x-x,p.z-z)}}
      const c=g.camera.position;track.push([p.x,p.z,p.y,within(p.x,p.z,p.y+.9),within(c.x,c.z,c.y,-.05)||c.y<g.town.height(c.x,c.z)-.05]);requestAnimationFrame(step)};step()}
})
async function go(name,way,stop=false){
  const pts=way.map(q=>at(...q));await page.evaluate(([x,z])=>debug.teleport(x,z),pts[0]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:150000,polling:300})
  await page.evaluate(([x,z,nx,nz])=>{const {p,G,floor}=g;p.ride='';Object.assign(p,{x,z,y:floor(x,z)+.09,speed:0,a:Math.atan2(x-nx,z-nz)});G.yaw=p.a;G.vy=0},[...pts[0],...pts[1]]);await sleep(400)
  await page.evaluate(w=>follow(w),pts);const keys=['KeyW','ShiftLeft'],down=async()=>{for(const k of keys)await page.keyboard.down(k)},up=async()=>{for(const k of keys)await page.keyboard.up(k)}
  await down()
  const end=Date.now()+50000;let left=9
  while(Date.now()<end){await sleep(120);const [l,s,held]=await page.evaluate(()=>[way.length,performance.now()-still,g.G.keys.size]);left=l;if(!l||s>(stop?1500:4000))break;if(!held){await up();await down()}}
  await up()
  const t=await page.evaluate(()=>{const t=track;window.way=null;return t}),e=t.at(-1);let jolt=0;for(let i=1;i<t.length;i++)jolt=Math.max(jolt,Math.abs(t[i][2]-t[i-1][2]))
  if(o.shots)await page.screenshot({path:`${o.shots}/${name.replace(/\W+/g,'-')}.jpg`,type:'jpeg',quality:90})
  const camera=t.filter(q=>q[4]).length;say((stop?!!left:!left)&&!t.some(q=>q[3])&&jolt<.35&&camera<4,`${name}: ${left?'stopped at':'there,'} ${e.slice(0,2).map(v=>v.toFixed(1))}, ${t.length} frames, ${jolt.toFixed(2)} m in one frame, the camera in a wall in ${camera}`)
}
try{
  if(does('round')){await go('along the front',[[-3,-15.5],[-3,15.5]]);await go('past the south',[[3,17],[22,17.2],[22.6,23],[36,23.2],[50,24]]);await go('behind the chancel',[[56.5,10],[61,3.5],[61,-3.5],[56.5,-10]]);await go('past the north',[[50,-22.5],[23,-23],[22.4,-17],[3,-17]])}
  if(does('walls'))for(const [n,a,b] of [['the front door',[-5,0],[3,0]],['the front beside it',[-3,8.4],[10,8.4]],['the south aisle',[11.7,19],[11.7,8]],['a buttress',[16,19],[16,8]],['the south door',[29.15,26],[29.15,16]],['the south aisle in the east',[38,18.5],[38,8]],['the chancel',[63,0],[54,0]],['its slant',[60,-7],[54,-2]],['the north aisle in the east',[47.3,-18],[47.3,-8]],['the north door',[29.15,-26],[29.15,-16]],['the north aisle',[11.7,-19],[11.7,-8]]])await go('against '+n,[a,b],true)
  if(does('people')){
    const [x,z]=at(-6,10);await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!test.loading.active,null,{timeout:150000,polling:300})
    await page.evaluate(()=>{const s=window.seen={all:new Set(),inside:{}};const look=()=>{for(const t of g.town.tiles.values())for(const w of t.walkers){const q=w.actor.position;if(q.y<-50||w.actor.userData.unseen===true)continue;const [u,v]=R.own(q.x,q.z);if(u<-12||u>66||Math.abs(v)>28)continue;s.all.add(w.id);if(within(q.x,q.z,q.y+.9))(s.inside[w.id]??=[]).push([+q.x.toFixed(1),+q.z.toFixed(1)])}requestAnimationFrame(look)};look()})
    await sleep(25000);const s=await page.evaluate(()=>({all:seen.all.size,inside:seen.inside}));say(s.all>0&&!Object.keys(s.inside).length,`${s.all} walkers round the church, through its walls ${JSON.stringify(Object.entries(s.inside).map(([k,v])=>[k,v.length,v[0]]))}`)
  }
  say(!errors.length,'no errors on the page '+errors.slice(0,3).join(' | '))
}finally{await browser.close()}
console.log(bad.length?`${bad.length} BAD`:'KORRAS');process.exit(bad.length?1:0)
