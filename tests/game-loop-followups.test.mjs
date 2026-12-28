// B1636: the game loop review's follow-ups R2, R4, R5 and R6 (docs/game-loop-review.md, section 6).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {toward,linearRate} from '../public/frame-rules.js'
import {toward as footingToward,ease} from '../public/footing-rules.js'
import {paced} from '../public/temper-rules.js'
import {wobble,phases,each,hz as shakeHz} from '../public/shake-rules.js'
import {frameSpeed,held,speed,moment} from '../public/slowmo-rules.js'
import {follow,least} from '../public/view-clock-rules.js'
import {effect} from '../public/hitfx-rules.js'
import {track,alongside} from '../public/interp.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n')
const rates=[30,60,144]
const spread=values=>Math.max(...values)-Math.min(...values)
function run(step,hz,seconds,x){
  const dt=1/hz
  for(let i=0;i<Math.round(seconds*hz);i++)x=step(x,dt)
  return x
}
// A small seeded random source, so a test run is the same each time.
function seeded(s=1){return ()=>(s=(s*16807)%2147483647)/2147483647}

// ---- R6
test('B1636 R6 the last min(1,dt*k) smoothings agree at 30, 60 and 144 Hz and equal the old formula at 60 Hz',()=>{
  for(const k of [2.2,6,5,3,4,1]){
    assert.ok(Math.abs(toward(linearRate(k),1/60)-k/60)<1e-12,'k='+k)
    const ends=rates.map(hz=>run((x,dt)=>x+(1-x)*toward(linearRate(k),dt),hz,.5,0))
    assert.ok(spread(ends)<1e-9,k+': '+ends)
  }
  // footing-rules.js: the weight of a way eases in.
  assert.equal(ease,3)
  const w=rates.map(hz=>run((x,dt)=>footingToward(x,1,dt),hz,.5,0))
  assert.ok(spread(w)<1e-9,String(w))
  const old=(x,want,dt)=>x+(want-x)*Math.min(1,dt*3)
  assert.ok(Math.abs(footingToward(.2,1,1/60)-old(.2,1,1/60))<1e-12)
  assert.ok(Math.abs(run((x,dt)=>footingToward(x,1,dt),60,.5,0)-run((x,dt)=>old(x,1,dt),60,.5,0))<1e-12)
  // temper-rules.js: the player's speed from its moves, at 5 m/s.
  const v=rates.map(hz=>run((was,dt)=>paced(was,5*dt,dt),hz,.5,0))
  assert.ok(spread(v)<1e-9,String(v))
  assert.ok(Math.abs(paced(1,5/60,1/60)-(1+(5-1)*Math.min(1,3/60)))<1e-12)
  assert.equal(paced(3,1,1/60),0,'a teleport still reads as standing')
  assert.equal(paced(3,1,0),3)
  // The modules that are not pure: the old forms are gone, each with the same k at its rate.
  const moved={
    'camps.js':['Math.min(1,dt*2.2)','linearRate(2.2)'],
    'cycle-pose.js':['Math.min(1,dt*6)','linearRate(6)','Math.min(1,dt*5)','linearRate(5)'],
    'daam.js':['Math.min(1,dt*3)','linearRate(3)'],
    'farm-animals.js':['Math.min(1,dt*4)','linearRate(4)'],
    'road-art.js':['Math.min(1,dt*5)','linearRate(5)'],
    'flight.js':['*Math.min(1,dt)','linearRate(1)'],
  }
  for(const [file,pairs] of Object.entries(moved)){
    const src=read(file)
    for(let i=0;i<pairs.length;i+=2){
      assert.ok(!src.includes(pairs[i]),file+' still has '+pairs[i])
      assert.ok(src.includes(pairs[i+1]),file+' lacks '+pairs[i+1])
    }
    assert.ok(src.includes("from './frame-rules.js'"),file)
  }
  // maestro.js: a linear catch-up with a capped dt, already alike at any frame rate, stays as it was.
  assert.ok(read('maestro.js').includes('c.lag=catchUp(c.lag,Math.min(1,dt))'))
})

// ---- R5
// A whole shake of size 0.3 (a strong hit) stepped at hz: the offsets drawn, each frame's jump and the energy.
function shake(hz,ph,size=.3){
  const dt=1/hz,out=[]
  let s=size,t=0,energy=0
  while(s>.01){
    const n=wobble(t,ph),x=n.x*s,y=n.y*s*.6
    out.push([x,y]);energy+=(x*x+y*y)*dt
    s*=Math.exp(-dt*2.4);t+=dt
  }
  return {out,energy,seconds:t}
}
test('B1636 R5 the camera shake is smooth noise: the same energy at 30, 60 and 144 Hz and no buzz at 144 Hz',()=>{
  // The unit noise has the old uniform(-.5,.5)'s root mean square.
  let sx=0,sy=0,n=0
  const ph=phases(seeded(7))
  for(let t=0;t<200;t+=1/997){const w=wobble(t,ph);sx+=w.x*w.x;sy+=w.y*w.y;n++}
  assert.ok(Math.abs(Math.sqrt(sx/n)-1/Math.sqrt(12))<.005,String(Math.sqrt(sx/n)))
  assert.ok(Math.abs(Math.sqrt(sy/n)-1/Math.sqrt(12))<.005,String(Math.sqrt(sy/n)))
  assert.ok(Math.abs(each-Math.sqrt(2/(12*shakeHz.length)))<1e-12)
  // Over many shakes the energy is the same at every frame rate, and the old random one's.
  const random=seeded(11),many=Array.from({length:200},()=>phases(random))
  const energy=hz=>many.reduce((u,ph)=>u+shake(hz,ph).energy,0)/many.length
  // Each against the old random one's at the same rate (the same frame-by-frame envelope, which a coarse frame
  // rate sums a few per cent high either way).
  const oldEnergy=hz=>{let e=0;for(let s=.3,dt=1/hz;s>.01;s*=Math.exp(-dt*2.4))e+=s*s*(1+.36)/12*dt;return e}
  const e=rates.map(hz=>energy(hz)/oldEnergy(hz)),length=shake(60,many[0]).seconds
  assert.ok(e.every(r=>Math.abs(r-1)<.03),String(e))
  assert.ok(length>1.4&&length<1.45,'the envelope is the old one: '+length)
  // Each frame's jump: at 60 Hz about the old random one's (root mean square 1/sqrt(6) of the size), at 144 Hz
  // far smaller and never a big one.
  const jumps=hz=>{
    let sum=0,count=0,most=0
    for(const ph of many.slice(0,40)){
      for(let t=0;t<2;t+=1/hz){const a=wobble(t,ph),b=wobble(t+1/hz,ph),d=Math.abs(b.x-a.x);sum+=d*d;count++;most=Math.max(most,d)}
    }
    return {rms:Math.sqrt(sum/count),most}
  }
  const j60=jumps(60),j144=jumps(144)
  assert.ok(Math.abs(j60.rms-1/Math.sqrt(6))<.06,'60 Hz '+j60.rms)
  assert.ok(j144.rms<.25&&j144.most<.5,'144 Hz '+JSON.stringify(j144))
  // The old one jumped as far at 144 Hz as at 60 Hz: up to the whole size each frame.
  const view=read('view.js')
  assert.ok(!view.includes('Math.random()-.5)*jolt')&&view.includes('wobble(G.elapsed,shook??=phases())'))
  assert.ok(view.includes('const jolt=G.shake*shakeAmount()')&&view.includes('G.shake*=Math.exp(-dt*2.4)'))
})

// ---- R4
// The frame loop around a hit at real second .5, as main.js, view-clock.js, slowmo.js and hitfx.js run it.
// mode 'slow' is the new hit-stop (the game at 5 %), 'skip' the old one (frames not drawn until it ends).
function hitLoop(hz,mode,stopMs=60){
  const real=1/hz,frames=[]
  let now=0,slow=1,elapsed=0,lag=0,hitStop=0,stopDraw=0,hit=false
  for(let i=0;i<Math.round(3*hz);i++){
    now+=real
    const dt=real*slow;elapsed+=dt // main.js
    lag=follow(lag,real,slow) // view-clock.js (2.5)
    slow=frameSpeed(null,0,hitStop-now) // slowmo.js (3)
    if(!hit&&now>=.5){ // hitfx.js, later in the frame
      hit=true
      if(mode==='slow'){hitStop=now+stopMs/1000;slow=Math.min(slow,held)}
      else stopDraw=now+stopMs/1000
    }
    const drawn=!(stopDraw>now)
    frames.push({now,elapsed,view:now-lag,lag,drawn})
  }
  return frames
}
test('B1636 R4 a hit-stop runs the game at 5 % instead of skipping frames, so nothing jumps ahead afterwards',()=>{
  assert.equal(effect('strong','landed').stop,60)
  assert.equal(held,.05)
  assert.equal(frameSpeed(null,0,.03),held)
  assert.equal(frameSpeed(null,0,0),1)
  // With a slow-motion moment on, the slower of the two wins; the moment itself is unchanged.
  const m=moment('down',0,{level:'strong'})
  assert.equal(frameSpeed(m,.3,0),speed(m,.3))
  assert.equal(frameSpeed(m,0,.02),held)
  for(const hz of rates){
    const f=hitLoop(hz,'slow'),real=1/hz
    // Every drawn frame moves the game on by at most one frame of real time: no 60 ms jump.
    for(let i=1;i<f.length;i++)assert.ok(f[i].elapsed-f[i-1].elapsed<=real+1e-9,hz+' Hz frame '+i)
    // During the stop the game all but halts: over the 60 ms it runs under a frame's time plus 5 %.
    const during=f.filter(x=>x.now>.5+real&&x.now<=.56+real)
    const ran=during.at(-1).elapsed-f.find(x=>x.now>.5).elapsed
    assert.ok(ran<.06*held+real+1e-9,hz+' Hz ran '+ran)
    // The game time lost is the stop's, about 57 ms, within a frame; it is not made up (the others are not on this clock).
    const lost=f.at(-1).now-f.at(-1).elapsed
    assert.ok(Math.abs(lost-.06*(1-held))<real+1e-9,hz+' Hz lost '+lost)
    // The town (view-clock.js) halts alike and catches up gently: its lag peaks at the lost time and is gone
    // within a second, never running more than 1+least times as fast, and it never jumps.
    const most=Math.max(...f.map(x=>x.lag))
    assert.ok(Math.abs(most-lost)<1e-9,hz+' Hz lag '+most)
    assert.equal(f.find(x=>x.now>1.5).lag,0)
    for(let i=1;i<f.length;i++){
      const rate=(f[i].view-f[i-1].view)/real
      assert.ok(rate>=-1e-9&&rate<=1+least+1e-9,hz+' Hz view rate '+rate)
    }
  }
  // The old hit-stop let the game run on unseen: the first frame drawn after it jumped 60 ms ahead.
  const old=hitLoop(60,'skip'),drawn=old.filter(x=>x.drawn)
  const jump=Math.max(...drawn.slice(1).map((x,i)=>x.elapsed-drawn[i].elapsed))
  assert.ok(jump>.06,String(jump))
  // The wiring: hitfx.js asks for the slow game, slowmo.js applies it, main.js keeps G.stop for the loading screen.
  const fx=read('hitfx.js'),slow=read('slowmo.js'),main=read('main.js')
  assert.ok(!fx.includes('G.stop=')&&fx.includes('G.hitStop=Math.max(G.hitStop||0,performance.now()/1000+fx.stop/1000);G.slow=Math.min(G.slow??1,held)'))
  assert.ok(slow.includes('G.slow=frameSpeed(now,t,(G.hitStop||0)-clock())'))
  assert.ok(slow.includes('G.slowLook=look(now?speed(now,t):1)'),'a hit-stop does not drain the colours')
  assert.ok(main.includes('if(!(G.stop>now||G.covered))')&&read('loading.js').includes('G.stop=Math.max(G.stop||0,performance.now())'))
})

// ---- R2
// An owner running along x at 7 m/s with the pet a metre behind; packets every 60 ms, arriving delay ms late
// give or take jitter (in order).
function walk(delay,jitter){
  const owner=track(),pet=track({behind:0}),speed=7,out=[],random=seeded(3),arrive=[]
  for(let t=0,last=0;t<=3000;t+=60)arrive.push(last=Math.max(last,t+delay+jitter*(random()*2-1)))
  let sent=-1
  for(let now=0;now<=3000;now+=1000/60){
    // Every packet sent by now that has arrived.
    while(sent+1<arrive.length&&arrive[sent+1]<=now){
      sent++
      const t=sent*60,x=speed*t/1000
      owner.push({t,x,y:0,z:0,a:0},arrive[sent])
      out.newest={t,x:x-1,y:0,z:0,a:0}
    }
    if(!owner.list.length)continue
    const me=owner.draw(now,1/60),at=alongside(owner,pet,out.newest,1/60)
    out.push({now,owner:me.x,pet:at.x,raw:out.newest.x})
  }
  return out
}
test('B1636 R2 a pet, a flag or a board follows the owner as drawn, not the newest packet',()=>{
  assert.equal(alongside(track(),track(),{t:0,x:0,y:0,z:0,a:0},1/60),null,'nothing before the owner is drawn')
  const gaps=[]
  for(const [delay,jitter] of [[50,0],[50,30],[200,80]]){
    const frames=walk(delay,jitter).filter(f=>f.now>1500)
    // The pet keeps its metre behind the owner as drawn, whatever the network does.
    for(const f of frames)assert.ok(Math.abs(f.owner-f.pet-1)<1e-6,delay+'±'+jitter+' ms: owner '+f.owner+' pet '+f.pet)
    // The newest packet runs ahead of the drawn owner by the buffer's slack (or now and then
    // a little behind while the drawn owner glides on past it).
    const ahead=frames.map(f=>f.raw+1-f.owner)
    gaps.push(ahead.reduce((u,v)=>u+v)/ahead.length)
  }
  assert.ok(gaps.every(g=>g>.2),String(gaps)) // a quarter metre and more, where the old follower went
  // The wiring: this frame's poses are drawn before the minigames' tick and offered as w.drawn.
  const sync=read('sync.js')
  assert.ok(sync.includes('onFrame(290,dt=>{')&&sync.includes('onSetup(()=>{w.drawn=drawn})'))
  assert.ok(sync.includes('poses.has(q.id)?poses.get(q.id):smoothed(q)'))
  assert.ok(read('main.js').includes('onFrame(300,dt=>{\n  if(w.game)G.objective=w.game.tick?.(dt)'))
  assert.ok(read('pets.js').includes('alongside(tracks.get(q.id),k,'))
  assert.ok(read('plugins/ctf/index.js').includes('w.drawn?.(q.id)||q'))
  assert.ok(read('plugins/skate/index.js').includes('const at=w.drawn?.(q.id);draw(at||q,q.id,dt,!!at)'))
})
