// B1191 (M124): overtaking and lane changes (overtake-rules.js), with a simulation of a three-lane road with a stopped
// van and of a two-lane road with a slow tractor and oncoming cars.
import test from 'node:test'
import assert from 'node:assert/strict'
import {temper,HOT,slowLead,gapOk,needFront,needBack,worth,lateral,lateralRate,yawOf,YAW,blink,inZone,zonesOf,BEFORE,
  passNeed,BOOST,lanesAt,laneGrid,edgeAt,scanLane,mover,decide,frame,reset,moving,mayRound,sideBlocked} from '../public/overtake-rules.js'
import {follow,react} from '../public/jams-rules.js'
import {impatient} from '../public/drivers-rules.js'
import {clearance,ahead} from '../public/spacing.js'
import {network} from '../public/traffic.js'

test('about a third of the drivers are impatient: a shorter wait, a smaller gap, a quicker move; the same by seed',()=>{
  let hot=0
  for(let s=0;s<3000;s++){
    const t=temper(s)
    assert.deepEqual(t,temper(s))
    if(t.hot)hot++
    assert.ok(t.dur>=1.5&&t.dur<=3,'dur '+t.dur)
    assert.ok(t.wait>=.6&&t.wait<=4.5&&t.head>=.55&&t.head<=1.4&&t.signal>=.5&&t.signal<=1.4)
  }
  assert.ok(Math.abs(hot/3000-HOT)<.03&&[...Array(300).keys()].every(s=>temper(s).hot===impatient(s)),'hot '+hot)
  const hots=[],calm=[]
  for(let s=0;s<400;s++)(temper(s).hot?hots:calm).push(temper(s))
  const mean=(a,k)=>a.reduce((s,t)=>s+t[k],0)/a.length
  for(const k of ['wait','head','dur','signal','stay','sight'])assert.ok(mean(hots,k)<mean(calm,k),k)
})

test('held up only behind a slow or standing vehicle, never a queue at a light or a stop line',()=>{
  assert.ok(slowLead({ride:true,v:0},5,7))
  assert.ok(slowLead({ride:true,v:4},5,7))
  assert.ok(!slowLead({ride:true,v:6},5,7))
  assert.ok(!slowLead({ride:true,v:0},20,7))
  assert.ok(!slowLead({ride:true,v:0,queued:true},5,7))
  assert.ok(!slowLead({x:0,z:0,stop:2.6},5,7))
  assert.ok(!slowLead({v:0},5,7),'a person is no vehicle to change lanes for')
  assert.ok(!slowLead(null,5,7))
})

test('gap acceptance by speeds: room ahead and behind, more for a closing speed, less for the impatient',()=>{
  const calm={head:1.2},hot={head:.6}
  assert.ok(gapOk(Infinity,0,Infinity,0,7,calm))
  assert.ok(!gapOk(5,7,Infinity,0,7,calm),'too close behind the one ahead')
  assert.ok(!gapOk(Infinity,0,6,7,0,calm),'a car coming up fast behind while it stands')
  assert.ok(gapOk(8,7,8,7,7,hot)&&!gapOk(8,7,8,7,7,calm))
  assert.ok(needBack(0,7,1)>needBack(7,7,1),'a closing car behind needs more room')
  assert.ok(needFront(7,0,1)>needFront(7,7,1),'a standing car ahead needs more room')
  assert.ok(!gapOk(-1,0,Infinity,0,0,hot),'never into a car alongside')
  assert.ok(worth(2,0,Infinity,0)&&worth(2,0,30,7)&&!worth(2,0,6,0)&&!worth(10,6,18,6.5))
})

test('the move over: smooth from lane to lane, a small yaw, indicator at 1.5 Hz',()=>{
  assert.equal(lateral(0,-3.4,0),0);assert.equal(lateral(0,-3.4,1),-3.4);assert.ok(Math.abs(lateral(0,-3.4,.5)+1.7)<1e-9)
  for(let u=0;u<1;u+=.05)assert.ok(lateral(0,-3.4,u+.05)<=lateral(0,-3.4,u)+1e-12)
  assert.equal(lateralRate(0,-3.4,0,2),0);assert.equal(lateralRate(0,-3.4,1,2),0)
  assert.ok(Math.abs(lateralRate(0,-3.4,.5,2)+3.4*Math.PI/4)<1e-9)
  assert.ok(yawOf(-2.7,7)<0&&yawOf(-2.7,7)>=-YAW&&Math.abs(yawOf(9,0))===YAW)
  let on=0;for(let t=0;t<10;t+=.01)if(blink(t))on++
  assert.ok(Math.abs(on-500)<5)
  let flips=0;for(let t=0;t<10;t+=.01)if(blink(t)!==blink(t+.01))flips++
  assert.ok(Math.abs(flips-30)<=1,'flips '+flips)
})

test('no lane change inside a junction or within 25 m before a stop line',()=>{
  const zones=[{x:100,z:0,r:9,line:false},{x:300,z:1.7,r:0,line:true}]
  // Heading +x: forward (1, 0).
  assert.ok(!inZone(zones,0,0,1,0,30))
  assert.ok(inZone(zones,65,0,1,0,30),'the move would end in the junction')
  assert.ok(inZone(zones,100,0,1,0,30),'inside it')
  assert.ok(!inZone(zones,112,0,1,0,30),'past it')
  assert.ok(inZone(zones,300-BEFORE-10+1,0,1,0,10),'within 25 m of the stop line once moved')
  assert.ok(!inZone(zones,300-BEFORE-10-1,0,1,0,10))
  assert.ok(!inZone(zones,200,40,1,0,30),'a junction on another street')
  const nodes=network([{line:[[0,0],[100,0]],width:12},{line:[[100,0],[200,0]],width:12},{line:[[100,0],[100,80]],width:7},{line:[[0,50],[0,90]],width:3}])
  const z=zonesOf(nodes,[{arms:[{points:[{x:90,z:2}]}]}])
  assert.deepEqual(z.map(q=>[q.x,q.z,q.r,q.line]),[[100,0,10,false],[90,2,0,true]])
})

test('an overtake needs the opposing lane clear for its whole length, more past a faster vehicle',()=>{
  const van=passNeed(7*BOOST,0,4.9),tractor=passNeed(7*BOOST,3,4.6),cyclist=passNeed(7*BOOST,5,1.8)
  assert.ok(van.clear>50&&van.clear<80,'van '+van.clear)
  assert.ok(tractor.clear>van.clear&&tractor.clear<110,'tractor '+tractor.clear)
  assert.ok(cyclist.clear>tractor.clear)
  assert.ok(tractor.own<tractor.clear&&tractor.time>4&&tractor.time<7)
})

test('the lanes where a car is: same way, the other way, on a one-way dual carriageway and a two-way road',()=>{
  const wide={a:[0,0],b:[100,0],len:100,width:10.2,oneway:true,lanes:3,way:{}},out={}
  const r=lanesAt(wide,50,-.1,1,0,out)
  assert.equal(r.info.n,3);assert.deepEqual(r.info.offs.map(v=>+v.toFixed(2)),[3.4,0,-3.4]);assert.equal(r.k,1)
  assert.equal(lanesAt(wide,50,3,1,0,out).k,0)
  assert.equal(lanesAt(wide,50,0,-1,0,out),null,'never against a one-way')
  const two={a:[0,0],b:[100,0],len:100,width:7,oneway:false,lanes:2,way:{}}
  const e=lanesAt(two,50,1.5,1,0,{}),w=lanesAt(two,50,-1.5,-1,0,{})
  assert.equal(e.info.n,1);assert.deepEqual(e.info.opp.map(v=>+v.toFixed(2)),[-1.52]);assert.equal(w.info.n,1);assert.ok(w.right>1.4)
  const four={a:[0,0],b:[100,0],len:100,width:14,oneway:false,lanes:4,way:{}}
  assert.equal(lanesAt(four,50,1,1,0,{}).info.n,2)
  const nodes=network([{line:[[0,0],[100,0]],width:7},{line:[[100,0],[100,100]],width:7},{line:[[0,10],[60,10]],width:3}])
  const grid=laneGrid(nodes)
  assert.equal(edgeAt(grid,50,1.5,1,0).b[0],100)
  assert.equal(edgeAt(grid,100.5,50,0,1).b[1],100)
  assert.equal(edgeAt(grid,50,1.5,0,1),null,'across the street is no lane')
  assert.equal(edgeAt(grid,30,10,1,0),null,'a path is no road')
})

test('scanning a lane: the nearest ahead and behind by free metres, oncoming ahead, overlaps below zero',()=>{
  const me={x:0,y:0,z:0,a:-Math.PI/2,half:2.25},east=-Math.PI/2,west=Math.PI/2,out={}
  const obs=[{x:20,y:0,z:-3.4,a:east,v:5,ride:true,flow:true},{x:40,y:0,z:-3.4,a:east,v:5,ride:true,flow:true},{x:-15,y:0,z:-3.4,a:east,v:8,ride:true,flow:true},
    {x:60,y:0,z:-3.3,a:west,v:7,ride:true,flow:true},{x:10,y:0,z:0,a:east,v:0,ride:true,flow:true},{x:5,y:0,z:-3.4,stop:2.6}]
  scanLane(obs,me,-3.4,out,100)
  assert.ok(Math.abs(out.front-(20-4.65))<1e-9&&out.vf===5&&Math.abs(out.front2-(40-4.65))<1e-9)
  assert.ok(Math.abs(out.back-(15-4.65))<1e-9&&out.vb===8)
  assert.ok(Math.abs(out.oncoming-(60-4.65))<1e-9&&out.vo===7)
  scanLane([{x:1,y:0,z:-3.4,a:east,v:5,ride:true,flow:true}],me,-3.4,out)
  assert.ok(out.front<0)
})

// ---- The simulation. A straight road along +x; eastbound cars face a=-π/2 (forward +x, right +z), westbound a=π/2.
function rng(seed){let s=seed>>>0;return ()=>(s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9>>>0)/4294967296}
function simulate({edge,zones=[],spawnEast,spawnWest=()=>false,slow=[],seconds=240,dt=.05,end=1000,seed=1}){
  const cars=[],obstacles=[],out={},roadOut={}
  let id=0,time=0
  const add=(dir,lane,x,v0,half=2.25,extra={})=>{
    const s=id++*7+seed*1000,car={id:s,dir,lane,x,v:v0,v0,half,mv:mover(s),follower:{wait:0},delay:react(s),o:{y:0,ride:true,flow:true,half},log:[],...extra}
    car.a=dir>0?-Math.PI/2:Math.PI/2
    cars.push(car);return car
  }
  for(const q of slow)add(1,q.lane,q.x,q.v0,q.half,{slow:true})
  const stats={changes:0,passes:0,backs:0,aborts:0,overlaps:0,starts:[],headOn:Infinity,movingIn:[],signalled:0,moves:0}
  const lat=car=>{const info=lanesAt(edge,car.x,car.dir>0?1:-1,car.dir>0?1:-1,0,roadOut).info;return info.offs[car.lane]+car.mv.shift}
  const pos=car=>{car.z=car.dir*lat(car)}
  for(const c of cars)pos(c)
  const free=(dir,lane,x)=>cars.every(c=>c.dir!==dir||Math.abs(c.x-x)>18||c.lane!==lane&&Math.abs(c.mv.shift)<.5)
  for(;time<seconds;time+=dt){
    for(const [lane,go] of spawnEast(time,dt))if(go&&free(1,lane,0))add(1,lane,0,7)
    if(spawnWest(time,dt)&&free(-1,0,end))add(-1,0,end,7)
    obstacles.length=0
    for(const c of cars){
      Object.assign(c.o,{x:c.x,z:c.z,a:c.a-c.mv.yaw,v:c.v})
      // Where a blinking car goes (spacing.js trafficObstacles does the same in the game).
      if(c.mv.sig){const d=c.mv.to-c.mv.shift;c.o.tx=c.x+Math.cos(c.a)*d;c.o.tz=c.z-Math.sin(c.a)*d}else c.o.tx=c.o.tz=undefined
      obstacles.push(c.o)
    }
    for(const c of cars){
      if(c.slow&&c.v0===0){c.v=0;continue}
      const me={x:c.x,y:0,z:c.z}
      const gap=clearance(me,c.a,c.half,obstacles),lead=ahead.p
      const w={obstacles,zones,road:()=>lanesAt(edge,c.x,c.z,c.dir>0?1:-1,0,out)}
      if(!c.slow){
        const was=c.mv.sig
        decide(c.mv,time,dt,{x:c.x,y:0,z:c.z,a:c.a,half:c.half,v:c.v,v0:c.v0,gap,lead},w)
        if(c.mv.sig&&!was){{
            stats.starts.push({car:c,x:c.x,kind:c.mv.kind,t:time,dur:c.mv.dur,dir:c.dir})
            if(c.mv.kind==='pass'){
              const S={};scanLane(obstacles,{x:c.x,y:0,z:c.z,a:c.a,half:c.half},lanesAt(edge,c.x,c.z,1,0,out).info.opp[0]-lat(c),S,400)
              stats.headOn=Math.min(stats.headOn,S.oncoming);stats.starts.at(-1).clear=S.oncoming
            }
          }
        }
      }
      c.v=follow(c.follower,c.v,dt,gap,lead&&lead.flow&&lead.v||0,c.v0*c.mv.boost,c.delay)
      const on=moving(c.mv)
      if(on)c.v=Math.max(c.v,Math.min(1,gap)) // a crawl while it pulls out
      if(c.mv.sig&&!on)c.signalledSince??=time
      if(on&&!c.wasMoving){stats.moves++;if(c.signalledSince!=null&&time-c.signalledSince>=.25)stats.signalled++;c.signalledSince=null}
      c.wasMoving=on
      frame(c.mv,time,c.v,d=>sideBlocked(obstacles,{x:c.x,y:0,z:c.z,a:c.a,half:c.half},d))
      if(on)for(const q of zones)if(!q.line&&Math.abs(c.x-q.x)<q.r)stats.movingIn.push(c.x)
    }
    for(const c of cars){c.x+=c.dir*c.v*dt;pos(c);c.a=(c.dir>0?-Math.PI/2:Math.PI/2)}
    // Bodies 1.9 m wide overlapping anywhere.
    for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
      const p=cars[i],q=cars[j]
      if(Math.abs(p.x-q.x)<p.half+q.half&&Math.abs(p.z-q.z)<1.9)stats.overlaps++
    }
    // Oncoming bumpers facing each other in one lane.
    for(const p of cars)if(p.dir>0)for(const q of cars)if(q.dir<0&&Math.abs(p.z-q.z)<1.9&&q.x>p.x)stats.headOn=Math.min(stats.headOn,q.x-p.x-p.half-q.half)
    for(let i=cars.length-1;i>=0;i--)if(cars[i].x>end+20||cars[i].x<-20){const c=cars.splice(i,1)[0];stats.done=(stats.done||[]);stats.done.push(c)}
  }
  for(const c of [...cars,...stats.done||[]]){stats.changes+=c.mv.changes;stats.passes+=c.mv.passes;stats.backs+=c.mv.backs;stats.aborts+=c.mv.aborts}
  return {stats,cars}
}

test('simulation: on a three-lane road the cars behind a stopped van change lanes, pass it and come back; no overlap',()=>{
  const edge={a:[-100,0],b:[1200,0],len:1300,width:10.2,oneway:true,lanes:3,way:{}}
  const zones=[{x:500,z:0,r:9,line:false},{x:640,z:3.4,r:0,line:true}]
  const r=rng(7),van={lane:0,x:250,v0:0,half:2.45}
  const {stats,cars}=simulate({edge,zones,slow:[van],end:800,
    spawnEast:(t,dt)=>[[0,r()<dt/5],[1,r()<dt/7],[2,r()<dt/9]]})
  const passed=(stats.done||[]).filter(c=>!c.slow&&c.lane===0).length
  const behind=cars.filter(c=>!c.slow&&c.lane===0&&c.x<250&&c.x>150&&Math.abs(c.mv.shift)<.5).length
  console.log('three lanes:',JSON.stringify({changes:stats.changes,backs:stats.backs,passedVan:passed,waitingBehind:behind,overlaps:stats.overlaps,moves:stats.moves,signalled:stats.signalled}))
  assert.equal(stats.overlaps,0,'no two cars overlap')
  assert.ok(stats.changes>=15,'lane changes '+stats.changes)
  assert.ok(passed>=15,'cars of the van lane past it '+passed)
  assert.ok(behind<=4,'still waiting behind the van '+behind)
  assert.ok(stats.backs>=5,'back to their own lane '+stats.backs)
  assert.equal(stats.signalled,stats.moves,'every move blinked first')
  assert.deepEqual(stats.movingIn,[],'no lane change inside the junction')
  for(const s of stats.starts)assert.ok(!(s.x>640-BEFORE-1&&s.x<641),'no change within 25 m before the stop line: '+s.x)
  for(const s of stats.starts)assert.ok(s.dur>=1.5&&s.dur<=3)
})

test('simulation: on a two-lane road the cars overtake a slow tractor only in clear gaps of the oncoming traffic',()=>{
  const edge={a:[-100,0],b:[2400,0],len:2500,width:7,oneway:false,lanes:2,way:{}}
  const r=rng(11),tractor={lane:0,x:80,v0:3,half:2.3}
  // The oncoming cars come in bunches every 4 s for half a minute, then the road is clear for half a minute.
  const {stats}=simulate({edge,slow:[tractor],end:900,seconds:300,
    spawnEast:(t,dt)=>[[0,t<200&&r()<dt/10]],spawnWest:(t,dt)=>t%60<30&&(t%4)<dt})
  console.log('two lanes:',JSON.stringify({passes:stats.passes,aborts:stats.aborts,backs:stats.backs,overlaps:stats.overlaps,closestHeadOn:+stats.headOn.toFixed(1),moves:stats.moves,signalled:stats.signalled}))
  assert.equal(stats.overlaps,0)
  assert.ok(stats.passes>=3,'overtakes '+stats.passes)
  assert.ok(stats.headOn>15,'never close to an oncoming car head on: '+stats.headOn)
  // Bunched oncoming cars come every 4 s at 7 m/s (28 m apart): an overtake starts only with the lane clear far ahead.
  for(const s of stats.starts.filter(s=>s.kind==='pass'))assert.ok(s.clear>passNeed(7*BOOST,3,4.6).clear,'clear '+s.clear)
  assert.equal(stats.signalled,stats.moves)
  // Without oncoming traffic all of them get past the tractor; with a wall of it none does.
  const open=simulate({edge,slow:[tractor],end:600,seconds:160,spawnEast:(t,dt)=>[[0,t>40&&t<100&&(t%12)<dt]]}).stats
  const shut=simulate({edge,slow:[tractor],end:600,seconds:160,spawnEast:(t,dt)=>[[0,t>40&&t<100&&(t%12)<dt]],spawnWest:(t,dt)=>(t%3)<dt}).stats
  console.log('open road passes',open.passes,'busy road passes',shut.passes,'aborts',shut.aborts)
  assert.ok(open.passes>=3);assert.equal(shut.passes,0);assert.equal(shut.overlaps,0)
})

test('never into opposing traffic on a road with more lanes each way; going round over the centre line needs sight',()=>{
  const four={a:[0,0],b:[500,0],len:500,width:14,oneway:false,lanes:4,way:{}},east=-Math.PI/2
  for(let seed=0;seed<40;seed++){
    const m=mover(seed),lead={x:108,y:0,z:1.75,a:east,v:0,ride:true,flow:true}
    const c={x:100,y:0,z:1.75,a:east,half:2.25,v:0,v0:7,gap:2,lead},w={obstacles:[lead],zones:[],road:()=>lanesAt(four,c.x,c.z,1,0,{})}
    for(let t=0;t<8;t+=.05)decide(m,t,.05,c,w)
    assert.ok(m.kind==='lane'&&m.to>0,'seed '+seed+': '+m.kind+' '+m.to)
    assert.ok(1.75+m.to>0,'stays right of the centre line')
  }
  const r=lanesAt(four,100,1.75,1,0,{}),two={a:[0,0],b:[500,0],len:500,width:7,oneway:false,lanes:2,way:{}},q=lanesAt(two,100,1.52,1,0,{})
  assert.equal(mayRound(r.info,r.right,-2.4),'never')
  assert.equal(mayRound(r.info,5.25,-2.4),'free')
  assert.equal(mayRound(q.info,q.right,-2.4),'sight')
  assert.equal(mayRound(q.info,q.right,1.9),'free')
  assert.equal(mayRound({oneway:true,n:1},1,-3),'free')
})

test('the same seeds make the same choices',()=>{
  const m=mover(42),n=mover(42)
  assert.deepEqual(m.t,n.t)
  reset(m);assert.equal(m.shift,0)
})
