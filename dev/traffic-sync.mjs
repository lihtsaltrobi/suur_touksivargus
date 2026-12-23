// B1921: how alike two players in one car see the traffic. Two pages in one browser: the first drives through the
// streets (stopping, waiting behind cars, swerving), the second sits beside. Every 100 ms both write down where each
// vehicle near the car is drawn; then the two are compared, car by car.
//   node dev/traffic-sync.mjs --url http://127.0.0.1:8252 [--seconds 60] [--at 488,1300] [--levels best,fast]
//        [--wanted 25] [--lag 40,10] [--two] [--shots dir] [--json file] [--time 16:30]
// --levels: the graphics setting of the driver and the passenger (quality-rules.js presets); --wanted: the driver becomes
// wanted after so many seconds; --lag: ms and jitter each way on both; --two: the second player drives a car of their own close behind.
import {parseArgs} from 'node:util'
import {writeFileSync,mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},seconds:{type:'string',default:'60'},at:{type:'string',default:'488,1300'},levels:{type:'string',default:'auto,auto'},
  wanted:{type:'string'},lag:{type:'string'},two:{type:'boolean',default:false},shots:{type:'string'},json:{type:'string'},time:{type:'string',default:'16:30'},seed:{type:'string',default:'5'},pace:{type:'string',default:'11'}}})
const [X,Z]=o.at.split(',').map(Number),levels=o.levels.split(','),seconds=+o.seconds,sleep=ms=>new Promise(r=>setTimeout(r,ms))
const {browser}=await launch(),size=o.shots?[900,560]:[640,400]
const pages=[],bytes=[]
async function join(i){
  const count={out:0,in:0,outCars:0,inCars:0,from:0};bytes.push(count)
  const wrap={newPage:async a=>{
    const page=await (await browser.newContext(a)).newPage()
    page.on('websocket',ws=>{
      ws.on('framesent',f=>{const n=f.payload.length;count.out+=n;if(String(f.payload).startsWith('{"cars":'))count.outCars+=n})
      ws.on('framereceived',f=>{const n=f.payload.length;count.in+=n;if(String(f.payload).startsWith('{"cars":'))count.inCars+=n})
    })
    return page
  }}
  const side=await open(wrap,o.url,{size,season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true},i?'passenger':'driver')
  pages.push(side);return side
}
const errors=[]
try{
  for(const i of [0,1]){
    const {page}=await join(i)
    await page.evaluate(async([x,z,level,lag])=>{
      const g=await import('./game.js');window.g=g
      if(level!=='auto'&&test.quality.choose)test.quality.choose(level)
      if(lag)g.net.lag={ms:lag[0],jitter:lag[1]||0}
      debug.teleport(x,z)
    },[X,Z,levels[i]||'auto',o.lag?.split(',').map(Number)])
  }
  for(const {page} of pages)await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:500})
  const [a,b]=pages.map(s=>s.page)
  // Both see a while of traffic of their own before they meet, as two players do.
  await sleep(12000)
  const driver=await a.evaluate(async([X,Z,seed,pace])=>{
    const T=await import('./traffic.js'),{p,town,net,onFrame,G}=g,t=town.current(X,Z)
    const nodes=T.network([...t.ways,...t.reach||[],...t.beyond||[]],t.bans||[])
    let best=null,d=1e9
    for(const l of nodes.values())for(const e of l){const m=Math.hypot((e.a[0]+e.b[0])/2-X,(e.a[1]+e.b[1])/2-Z);if(e.width>=7&&m<d){d=m;best=e}}
    const way=T.drive(nodes,best,best.a,seed,7,900,1)
    const car=window.__drive={s:0,v:0,off:0,want:0,stuck:0,wait:0,on:true,way}
    const start=way.at(0);p.x=start.x;p.z=start.z;p.a=start.heading+Math.PI
    Object.assign(p,{ride:'Car',color:0x2f7ad0,speed:0})
    let clock=0
    onFrame(465,dt=>{
      if(!car.on)return
      clock+=dt
      const q=way.at(car.s),fx=Math.sin(q.heading),fz=Math.cos(q.heading)
      let ahead=99
      for(const t of town.tiles.values())for(const c of t.cars){
        if(c.on===false||c.stolen)continue
        const u=c.actor.position,dx=u.x-p.x,dz=u.z-p.z,al=dx*fx+dz*fz,side=dx*fz-dz*fx
        if(al>0&&al<16&&Math.abs(side)<1.9)ahead=Math.min(ahead,al)
      }
      const rest=clock%17>12
      const goal=rest?0:ahead<7?0:ahead<14?4:pace
      car.stuck=!rest&&goal===0?car.stuck+dt:0
      if(car.stuck>5)car.want=car.want?0:-3.2,car.stuck=0
      else if(clock%23<dt)car.want=clock%46<23?1.4:-1.4
      car.v+=Math.max(-8*dt,Math.min(3.5*dt,goal-car.v));car.s+=car.v*dt
      car.off+=Math.max(-1.6*dt,Math.min(1.6*dt,car.want-car.off))
      const r=way.at(car.s)
      p.x=r.x-Math.cos(r.heading)*car.off;p.z=r.z+Math.sin(r.heading)*car.off;p.a=r.heading+Math.PI;p.speed=car.v
      p.y=g.floor(p.x,p.z,p.y+1)+.05
    })
    net.update();return {id:net.id,key:p.rideKey}
  },[X,Z,+o.seed,+o.pace])
  if(o.two)await b.evaluate(id=>{
    // A car of its own on the driver's track, 25 m or so behind.
    const {p,w,onFrame,floor}=g,trail=[]
    p.ride='Car';p.color=0xd0452f
    onFrame(465,()=>{
      const q=w.drawn(id);if(!q)return
      if(!trail.length||Math.hypot(trail.at(-1).x-q.x,trail.at(-1).z-q.z)>.5)trail.push({x:q.x,z:q.z,a:q.a})
      while(trail.length>50)trail.shift()
      const r=trail[0];p.speed=Math.min(12,Math.hypot(r.x-p.x,r.z-p.z)*60);Object.assign(p,{x:r.x,z:r.z,a:r.a});p.y=floor(p.x,p.z,p.y+1)+.05
    })
  },driver.id)
  else{
    await b.waitForFunction(id=>g.w.others.some(q=>q.id===id&&q.ride),driver.id)
    await b.evaluate(d=>g.seats.board({with:d.id,at:1,type:'Car',d:1,key:d.key}),driver)
  }
  const record=async me=>{
    const {allOfficers}=await import('./police-play.js'),{G,p,w,net,town,onFrame}=g,log=window.__log=[];let next=0
    // The town's own work a frame (its traffic, walkers, buses, tiles), ms.
    const update=town.update,work=window.__work=[];town.update=(...a)=>{const t=performance.now();update(...a);if(window.__rec)work.push(performance.now()-t)}
    onFrame(480,()=>{
      const t=net.now();if(t<next||!window.__rec)return
      next=t+100
      const car=G.actors.get(me??'me'),k=test.tracks.get(me)
      if(!car)return
      const c=car.position,cars=[],police=[],chase=me!=null&&G.chases.get(me)
      for(const tile of town.tiles.values())for(const v of tile.cars){
        const q=v.actor.position
        if(v.on===false||v.stolen||q.y<-50||!v.actor.parent||Math.hypot(q.x-c.x,q.z-c.z)>150)continue
        const row=[v.id,q.x,q.z,v.speed||0,v.crash?1:0];(v.pursuit?police:cars).push(row)
      }
      const units=chase?chase.officers.map(o=>[o.userData.unit,o.position.x,o.position.z]):allOfficers().map(o=>[o.userData.id,o.position.x,o.position.z])
      if(chase)for(const [id,m] of chase.cars)if(!m.twin)police.push([id,m.o.position.x,m.o.position.z])
      const s=test.police.squad;if(!chase&&s)police.push(['squad',s.x,s.z])
      log.push({t,view:test.viewClock.viewNow(),behind:p.seat?k?.behind||0:0,x:c.x,z:c.z,cars,police,units})
    })
  }
  await a.evaluate(record,null);await b.evaluate(record,driver.id)
  await sleep(4000)
  const before=bytes.map(q=>({...q}))
  for(const {page} of pages)await page.evaluate(()=>{window.__rec=true})
  const t0=Date.now()
  const shoot=async n=>{mkdirSync(o.shots,{recursive:true});await Promise.all([a,b].map((q,i)=>q.screenshot({path:`${o.shots}/${String(n).padStart(2,'0')}-${i?'passenger':'driver'}.png`})))}
  let n=0
  while(Date.now()-t0<seconds*1000){
    const s=(Date.now()-t0)/1000
    if(o.wanted&&s>=+o.wanted){await a.evaluate(()=>{g.w.wanted=2.5;g.w.crime='Car theft'});o.wanted=undefined}
    if(o.shots&&s>=n*5)await shoot(n++)
    await sleep(200)
  }
  const wall=(Date.now()-t0)/1000,used=bytes.map((q,i)=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,Math.round((v-before[i][k])/wall)])))
  const [la,lb]=await Promise.all([a,b].map(q=>q.evaluate(()=>window.__log)))
  const fps=await Promise.all([a,b].map(q=>q.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;if(performance.now()-t>1500)r(Math.round(n/1.5));else requestAnimationFrame(f)};f()}))))
  const work=await Promise.all([a,b].map(q=>q.evaluate(()=>{const l=window.__work.sort((x,y)=>x-y);return +l[l.length>>1].toFixed(2)})))
  const seated=o.two||await b.evaluate(()=>!!g.p.seat)
  // --- the comparison -------------------------------------------------------------------------------------------------
  const lerpAt=(log,key,t)=>{ // the driver's rows at a time, each vehicle between its two neighbours in time
    let i=log.findIndex(r=>r[key]>=t);if(i<1)return null
    const u=log[i-1],v=log[i],f=(t-u[key])/(v[key]-u[key]||1);if(v[key]-u[key]>400)return null
    const mix=k=>{const m=new Map(u[k].map(r=>[r[0],r]));return new Map(v[k].filter(r=>m.has(r[0])).map(r=>{const s=m.get(r[0]);return [r[0],Math.hypot(r[1]-s[1],r[2]-s[2])>12?r:[r[0],s[1]+(r[1]-s[1])*f,s[2]+(r[2]-s[2])*f]]}))}
    return {x:u.x+(v.x-u.x)*f,z:u.z+(v.z-u.z)*f,cars:mix('cars'),police:mix('police'),units:mix('units'),near:u}
  }
  const q=(l,f)=>l.length?+[...l].sort((x,y)=>x-y)[Math.min(l.length-1,Math.floor(l.length*f))].toFixed(2):null
  // shift: how much earlier than the passenger's moment the driver's screen is read (ms).
  function compare(R,shift,k='cars'){
    const d=[];let both=0,one=0
    for(const r of lb){
      const s=lerpAt(la,'t',r.t-shift(r));if(!s)continue
      const mine=new Map(r[k].map(c=>[c[0],c])),near=c=>Math.hypot(c[1]-s.x,c[2]-s.z)<R,far=c=>Math.hypot(c[1]-s.x,c[2]-s.z)>R+5
      for(const c of s[k].values())if(near(c)){const m=mine.get(c[0]);if(m){both++;d.push(Math.hypot(m[1]-c[1],m[2]-c[2]))}else one++}
      for(const c of mine.values())if(near(c)&&!s[k].has(c[0]))one++
    }
    return {within:R,pairs:both,onOneScreenOnly:one,oneOnlyShare:+(one/(both+one||1)).toFixed(3),median:q(d,.5),p90:q(d,.9),p99:q(d,.99),max:q(d,1),within1m:+(d.filter(v=>v<1).length/(d.length||1)).toFixed(3),
      sameWithin1m:+(d.filter(v=>v<1).length/(both+one||1)).toFixed(3)}
  }
  const moment=()=>0,scene=r=>o.two?0:r.behind // the car the passenger sees is this far behind the driver's own
  const out={url:o.url,seconds,levels,lag:o.lag||'0',two:o.two,rows:[la.length,lb.length],fps,townMs:work,seated:!!seated,
    delay:q(lb.map(r=>r.behind),.5),carsNear60:q(la.map(r=>r.cars.filter(c=>Math.hypot(c[1]-r.x,c[2]-r.z)<60).length),.5),
    sameMoment:[60,120].map(R=>compare(R,moment)),asTheSharedCarIsDrawn:[30,60,120].map(R=>compare(R,scene)),
    police:compare(150,scene,'police'),officers:compare(150,scene,'units'),bytesPerSecond:{driver:used[0],other:used[1]}}
  out.counts=await Promise.all([a,b].map(q=>q.evaluate(()=>test.sharedCars||null)))
  console.log(JSON.stringify(out,null,1))
  if(o.json)writeFileSync(o.json,JSON.stringify({...out,la,lb}))
  for(const s of pages)errors.push(...s.errors)
  if(errors.length)console.log('page errors:',[...new Set(errors)].slice(0,8))
}finally{await browser.close()}
