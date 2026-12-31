// B2337: how long the cars of the traffic stand somewhere, and what stands in their way. The real game in one page with its clock
// running faster (--rate), a camera high over the place and nobody of flesh on the road. Every second of the game each car within
// --radius m is noted: a stand is the time it has not come a metre further. Those at a red light count apart from the rest.
//   node dev/jam-check.mjs --url http://127.0.0.1:9170 [--at muuga,kristiine | x,z] [--minutes 8] [--rate 3] [--time 08:00]
//        [--shots dir] [--json file] [--most 90] [--park Rig,x,z,a]
// --park: the player waits there in that vehicle, a its heading: whether the traffic gets by somebody who stands properly in their lane.
// `through`: how many seconds, over all pairs, a car or a trailer stood in another one by more than a hand's breadth.
// Ends with 1 when anybody stood longer than --most s anywhere but at a light.
import {parseArgs} from 'node:util'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {why} from './jam-why.mjs'

import {places} from './jam-places.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9170'},at:{type:'string',default:'muuga'},minutes:{type:'string',default:'8'},rate:{type:'string',default:'3'},time:{type:'string',default:'08:00'},
  radius:{type:'string',default:'150'},shots:{type:'string'},json:{type:'string'},park:{type:'string'},most:{type:'string',default:'90'}}})
const list=/^-?[\d.]+,/.test(o.at)?[[o.at,o.at.split(',').map(Number)]]:o.at.split(',').map(n=>[n,places[n]])
const {browser}=await launch(),out=[];let bad=0
try{
  const {page,errors}=await open(browser,o.url,{size:[800,600],season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:false},'jam')
  for(const [name,[X,Z]] of list){
    await page.evaluate(async([X,Z,rate])=>{
      const g=await import('./game.js');window.g=g
      const {net,p,town}=g
      if(!window.__clock){const f=net.clock,from=f();window.__clock=true;window.__rate=1;let at=from,was=from;net.clock=()=>{const t=f();at+=(t-was)*window.__rate;was=t;return at}}
      window.__rate=1
      debug.teleport(X,Z)
    },[X,Z,+o.rate])
    await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:500})
    await why(page)
    const spot=await page.evaluate(async([X,Z,rate,radius,park])=>{
      const {net,p,town,onFrame,floor}=g
      // The free place nearest by, well off every street.
      const ways=[...town.tiles.values()].flatMap(t=>t.ways),far=(x,z)=>{let d=99;for(const w of ways)for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[u,v]=w.line[i],l=(u-a)**2+(v-b)**2||1,f=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/l));d=Math.min(d,Math.hypot(a+(u-a)*f-x,b+(v-b)*f-z)-w.width/2)}return d}
      let best=null;for(let r=15;r<90;r+=5)for(let k=0;k<16;k++){const x=X+Math.sin(k*.3927)*r,z=Z+Math.cos(k*.3927)*r,d=Math.min(12,far(x,z))-r*.05;if(!best||d>best.d)best={x,z,d}}
      if(park)best={x:+park[1],z:+park[2],a:+park[3]}
      debug.teleport(best.x,best.z);window.__park=park&&{ride:park[0],...best}
      if(park)Object.defineProperty(p,'a',{get:()=>window.__park.a,set(){},configurable:true}) // the free camera turns the player
      if(park&&!window.__parkhook)window.__parkhook=onFrame(465,()=>{const k=window.__park;if(!k)return;Object.assign(p,{ride:k.ride,x:k.x,z:k.z,a:k.a,speed:0,color:0x2f6db3,input:Math.round(net.clock())});p.y=floor(k.x,k.z,p.y+1)+.05})
      debug.flyMode(true,{x:X,y:floor(X,Z,50)+95,z:Z+1,yaw:0,pitch:1.5})
      const q=window.__jam={cars:new Map(),n:0,next:0,t0:0,on:false,stands:[],stood:0,light:0,seen:0,metres:0,touch:0,touches:new Map()}
      if(!window.__jamhook)window.__jamhook=onFrame(481,()=>{
        const q=window.__jam,t=net.clock()/1000;if(!q.on||t<q.next)return
        const {X,Z,radius}=window.__where;window.__touch(q,X,Z,radius,t)
        ;q.t0||=t;q.next=t+1;q.n++;q.t=t-q.t0
        for(const tile of town.tiles.values())for(const c of tile.cars){
          const a=c.actor.position;if(c.on===false||c.stolen||c.crash||a.y<-50||Math.hypot(a.x-X,a.z-Z)>radius){const s=q.cars.get(c.id);if(s){if(s.for>20)q.stands.push(s);q.cars.delete(c.id)}continue}
          let s=q.cars.get(c.id);const d=s?Math.hypot(a.x-s.x,a.z-s.z):0
          q.seen++;q.metres+=s?Math.hypot(a.x-s.px,a.z-s.pz):0
          if(!s||d>1){if(s?.for>20)q.stands.push(s);s={id:c.id,type:c.type,x:a.x,z:a.z,a:c.actor.rotation.y,since:t-q.t0,for:0,light:0};q.cars.set(c.id,s)}
          else{s.for=t-q.t0-s.since;if(c.queued)s.light++;if(s.for>3){c.queued?q.light++:q.stood++}}
          s.px=a.x;s.pz=a.z;s.v=c.speed
          if(s.for>25&&(s.why??=[]).length<4&&s.for>25*(s.why.length+1))s.why.push(window.__why(c,s.for))
        }
      })
      return best
    },[X,Z,+o.rate,+o.radius,o.park?.split(',')])
    await page.evaluate(()=>{window.__cut??={};setInterval(()=>{if(window.__cut.active?.())window.__cut.stop('jam')},200)})
    await page.waitForTimeout(6000)
    await page.evaluate(([X,Z,radius,rate])=>{window.__where={X,Z,radius};window.__rate=rate;window.__jam.on=true},[X,Z,+o.radius,+o.rate])
    const until=+o.minutes*60;let shot=0
    for(;;){
      await page.waitForTimeout(2000)
      const t=await page.evaluate(()=>window.__jam.t)
      if(o.shots&&t>=shot*60){mkdirSync(o.shots,{recursive:true});await page.screenshot({path:join(o.shots,name+'-'+String(shot).padStart(2,'0')+'.jpg'),type:'jpeg',quality:80});shot++}
      if(t>=until)break
    }
    const r=await page.evaluate(()=>{const q=window.__jam;q.on=false;window.__rate=1;for(const s of q.cars.values())if(s.for>20)q.stands.push(s);return {n:q.n,seen:q.seen,stood:q.stood,light:q.light,touch:q.touch,touches:[...q.touches.values()].filter(v=>v.secs>1).sort((a,b)=>b.secs-a.secs).slice(0,12),metres:q.metres,stands:q.stands}})
    const free=r.stands.filter(s=>s.light<s.for*.5).sort((a,b)=>b.for-a.for),row={name,cars:+(r.seen/r.n).toFixed(1),kmh:+(r.metres/r.seen*3.6).toFixed(1),stood:+(100*r.stood/r.seen).toFixed(1),queued:+(100*r.light/r.seen).toFixed(1),
      longest:Math.round(free[0]?.for||0),anyLongest:Math.round(Math.max(0,...r.stands.map(s=>s.for))),through:r.touch,over60:r.stands.filter(s=>s.for>60).length,over30:r.stands.filter(s=>s.for>30).length}
    if(row.longest>+o.most)bad++
    out.push({...row,spot,stands:r.stands})
    console.log(JSON.stringify(row))
    for(const c of r.touches.slice(0,5))console.log('    one in the other',JSON.stringify(c))
    for(const s of r.stands.sort((a,b)=>b.for-a.for).slice(0,8))console.log('   ',s.type,s.id,'at',s.x.toFixed(1),s.z.toFixed(1),'a',s.a.toFixed(2),'from',s.since.toFixed(0),'for',s.for.toFixed(0),'queued',s.light,JSON.stringify(s.why||[]))
  }
  if(errors.length)console.log('page errors',errors.slice(0,4))
}finally{await browser.close()}
if(o.json)writeFileSync(o.json,JSON.stringify(out))
console.log(bad?'UMMIK '+bad:'KORRAS');process.exit(bad?1:0)
