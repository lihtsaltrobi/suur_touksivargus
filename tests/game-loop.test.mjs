// B1052: the game loop review (docs/game-loop-review.md). The same scenario stepped at 30, 60 and 144 Hz for the
// same time comes out the same, and at 60 Hz as it did with the old per-frame numbers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {toward,rateOf,linearRate,keepFor} from '../public/frame-rules.js'
import {follow} from '../public/wheel-travel-rules.js'
import {settle} from '../public/ground-contact-rules.js'
import {track} from '../public/interp.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n') // a Windows checkout has CRLF
const rates=[30,60,144]
// Steps x toward want for seconds at hz with step(x,dt) and returns where it ends.
function run(step,hz,seconds,x=0){
  const dt=1/hz
  for(let i=0;i<Math.round(seconds*hz);i++)x=step(x,dt)
  return x
}
const spread=values=>Math.max(...values)-Math.min(...values)

test('B1052 a per-frame lerp turned into a rate closes the same share per second at 30, 60 and 144 Hz',()=>{
  for(const f of [.25,.45]){
    const rate=rateOf(f),ends=rates.map(hz=>run((x,dt)=>x+(1-x)*toward(rate,dt),hz,1/6))
    assert.ok(spread(ends)<1e-9,f+': '+ends)
    // At 60 Hz exactly the old 10 frames of lerp(x,1,f).
    assert.ok(Math.abs(ends[1]-(1-(1-f)**10))<1e-9)
    // The old per-frame form ran away from it: 144 Hz closed far more of the gap than 30 Hz.
    const old=rates.map(hz=>run(x=>x+(1-x)*f,hz,1/6))
    assert.ok(1-old[0]>10*(1-old[2]),String(old))
  }
  assert.equal(toward(10,0),0)
  assert.equal(toward(10,-1),0)
})

test('B1052 a per-frame x*=keep becomes the same loss per second at 30, 60 and 144 Hz',()=>{
  // A sixth of a second of pushing against a tram or a rival car (transit-play.js, plugins/race).
  const ends=rates.map(hz=>run((v,dt)=>v*keepFor(.7,dt),hz,1/6,20))
  assert.ok(spread(ends)<1e-9,String(ends))
  assert.ok(Math.abs(ends[1]-20*.7**10)<1e-9)
  const old=rates.map(hz=>run(v=>v*.7,hz,1/6,20))
  assert.ok(old[0]>3&&old[2]<.01,String(old))
  assert.equal(keepFor(.7,0),1)
})

test('B1052 wheels on their springs and a body on its kerb ease alike at 30, 60 and 144 Hz',()=>{
  for(const [name,step,k] of [['wheel',follow,30],['tilt',settle,10]]){
    const ends=rates.map(hz=>run((x,dt)=>step(x,.12,dt),hz,1/6))
    assert.ok(spread(ends)<1e-9,name+': '+ends)
    // At 60 Hz the same as the old min(1,dt*k).
    const old=hz=>run((x,dt)=>x+(.12-x)*Math.min(1,dt*k),hz,1/6)
    assert.ok(Math.abs(ends[1]-old(60))<1e-12,name)
    // The old one did not: the wheel snapped in one frame at 30 Hz.
    if(name==='wheel')assert.equal(old(30),.12)
    assert.ok(ends[0]<.12)
    // Still fully there after a long while, and a missing number takes the target.
    assert.ok(Math.abs(step(0,.12,1)-.12)<1e-3)
    assert.equal(step(undefined,.12,1/60),.12)
  }
  assert.ok(Math.abs(toward(linearRate(8),1/60)-8/60)<1e-12)
})

test('B1052 the per-frame smoothing and spins left in the game use the frame time',()=>{
  const gone={
    'pets.js':['dx*.25'],
    'sync.js':["distance(q,o.position)>50?1:.45)"],
    'acts.js':['o.rotation.y+=.2'],
    'vosu.js':['ball.rotation.x+=.2'],
    'transit-play.js':['p.speed*=.7\n'],
    'jostle.js':['Math.min(1,dt*12)'],
    'thief.js':['Math.min(1,dt*8)'],
    'grab.js':['Math.min(1,dt*8)'],
    'plugins/ctf/index.js':['.32),.45)','o.rotation.y+=.02'],
    'plugins/skate/index.js':['o.position.lerp(q,.45)'],
    'plugins/race/index.js':['p.speed*=.7}'],
    'plugins/blocks/index.js':['Math.min(1,dt*20)'],
    'plugins/home/index.js':['Math.min(1,dt*8)'],
  }
  for(const [file,olds] of Object.entries(gone)){
    const src=read(file)
    for(const old of olds)assert.ok(!src.includes(old),file+' still has '+old)
    assert.ok(src.includes('frame-rules.js')||file==='acts.js'||file==='vosu.js',file)
  }
  assert.ok(read('acts.js').includes('o.rotation.y=turn+12*age'))
  assert.ok(read('vosu.js').includes('ball.rotation.x+=12*dt')&&read('vosu.js').includes('hoops(ph,t,dt)'))
  assert.ok(read('pets.js').includes('onFrame(475,dt=>{'))
  assert.ok(read('transit-play.js').includes('onFrame(222,dt=>{'))
  assert.ok(read('plugins/ctf/index.js').includes('place(flags[t],fl[t],t,me,dt)'))
})

test('B1052 a fast car or the jet with a late packet keeps gliding; a real warp still snaps',()=>{
  for(const speed of [72,68]){
    const k=track({behind:100})
    for(let t=0;t<=600;t+=60)k.push({t,x:speed*t/1000,y:0,z:0,a:0})
    // Three packets lost: 300 ms later it is 21.6 m further on.
    k.push({t:960,x:speed*.96,y:0,z:0,a:0})
    assert.ok(k.list.length>2,speed+' m/s restarted the track')
  }
  const k=track()
  k.push({t:0,x:0,y:0,z:0,a:0});k.push({t:60,x:1,y:0,z:0,a:0});k.push({t:120,x:60,y:0,z:0,a:0})
  assert.equal(k.list.length,1)
})

// A sender moving at 10 m/s whose frames come at hz; its 60 ms timer sends the newest frame's position.
// stamp 'send' is the old way (the clock when the timer fires), 'frame' the new one (net.stamp, main.js).
function drawnSpeeds(hz,stamp){
  const k=track({behind:150,keep:1e9}),speed=10
  let frame=0
  for(let s=13;s<3000;s+=60){
    while((frame+1)*1000/hz<=s)frame++
    const at=frame*1000/hz
    k.push({t:stamp==='frame'?at:s,x:speed*at/1000,y:0,z:0,a:0})
  }
  const out=[]
  for(let T=600;T<2600;T+=1000/60)out.push((k.sample(T+1000/60).x-k.sample(T).x)/(1/60))
  return out
}

test('B1052 the others see a steady speed from a sender at 30, 60 or 144 Hz once snapshots carry the frame time',()=>{
  for(const hz of rates){
    const v=drawnSpeeds(hz,'frame')
    assert.ok(v.every(s=>Math.abs(s-10)<.01),hz+' Hz: '+Math.min(...v).toFixed(2)+'..'+Math.max(...v).toFixed(2))
  }
  // Stamped when the timer fired, a 30 Hz sender's speed wobbled by over a third.
  const old=drawnSpeeds(30,'send')
  assert.ok(Math.max(...old)-Math.min(...old)>3.5,String(spread(old)))
  const main=read('main.js'),net=read('net.js')
  assert.ok(main.includes('runFrame(dt)\n  net.stamp=net.clock()'))
  assert.ok(net.includes('setInterval(()=>net.update(net.stamp),60)')&&net.includes('t:t??net.clock()'))
})

test('B1052 the frame loop clamps a long frame and a background tab to 75 ms and never steps backwards',()=>{
  const main=read('main.js')
  assert.ok(main.includes('const dt=Math.max(.001,Math.min(.075,(now-last)/1000))*(G.slow||1)'))
  // The foot clock and the vehicles take the same cap and step at most 1/120 s (B1113, B1341).
  assert.ok(read('foot-clock.js').includes('left+=Math.min(.075,Math.max(0,dt))'))
})
