// B1634: the others' snapshot buffer against a simulated network. A sender moves on a known path (runs, bends,
// sudden stops) and sends its frame's position every 60 ms; the uplink and downlink each take 50±30 ms in order
// (like net.lag); the server broadcasts every 66 ms; the receiver draws at 60 Hz. The old buffer (fixed 100 ms,
// no p.was) against the new one (adaptive delay, the snapshots the server's beat replaced put back in).
import test from 'node:test'
import assert from 'node:assert/strict'
import {track,delayFor,missed,buffer} from '../public/interp.js'
import {clockSync} from '../public/clock-sync.js'

function random(seed){
  return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}

// The true path, one entry per ms: legs of straight running, bends and stops.
function path(rand,ms){
  const pts=new Array(ms+1),stops=[]
  let x=0,z=0,a=0,v=0,turn=0,until=0
  for(let t=0;t<=ms;t++){
    if(t>=until){
      const was=v,r=rand()
      if(r<.3){v=0;turn=0;until=t+500+rand()*1000}
      else{v=3+rand()*9;turn=r<.65?0:(rand()*2-1)*2;until=t+1000+rand()*2500}
      if(was>0&&v===0)stops.push({t,x,z,dx:Math.sin(a),dz:Math.cos(a),until})
    }
    pts[t]={x,z,a}
    a+=turn/1000;x+=Math.sin(a)*v/1000;z+=Math.cos(a)*v/1000
  }
  return {at:T=>pts[Math.max(0,Math.min(ms,Math.round(T)))],stops}
}

function simulate({adaptive,kept=adaptive,seed=1,lag=50,jitter=30,ms=60000}){
  const rand=random(seed),truth=path(random(seed+100),ms)
  const delay=q=>(q.at=Math.max(q.at,q.base+lag+(rand()*2-1)*jitter))
  // Sender: 60 Hz frames, the 60 ms timer sends the last frame's state stamped with that frame's time.
  const up=[],frame0=rand()*16,timer0=rand()*60,link={at:0}
  for(let s=timer0;s<ms;s+=60+rand()*3){
    const f=Math.floor((s-frame0)/(1000/60))*(1000/60)+frame0
    if(f<0)continue
    const q=truth.at(f);link.base=s
    up.push({t:f,x:q.x,y:0,z:q.z,a:q.a,arrive:delay(link)})
  }
  // Server: the newest snapshot per 66 ms beat; with adaptive on, the replaced ones ride along in was.
  const down=[],dl={at:0}
  let i=0,cur=null,was,unsent=false
  for(let beat=rand()*66;beat<ms;beat+=66){
    while(i<up.length&&up[i].arrive<=beat){
      const n=up[i++]
      if(kept&&unsent&&cur)was=missed(was,cur,n)
      cur=n;unsent=true
    }
    if(!cur)continue
    dl.base=beat
    down.push({q:{...cur,was},arrive:delay(dl)})
    was=undefined;unsent=false
  }
  // Receiver: 60 Hz frames.
  const k=adaptive?track():track({behind:100})
  let j=0,q=null,errs=[],worst=0,over=0,counting=false
  const shown=[]
  for(let now=rand()*16;now<ms;now+=1000/60){
    while(j<down.length&&down[j].arrive<=now)q=down[j++].q
    if(!q)continue
    if(adaptive){
      if(q.was)for(const [t,x,y,z,a] of q.was)k.push({t,x,y,z,a})
      k.push(q,now)
    }else k.push(q)
    const s=adaptive?k.draw(now,1/60):k.step(now-100,1/60)
    if(now<3000)continue
    if(!counting){k.count();counting=true}
    const T=k.time,p=truth.at(T),e=Math.hypot(s.x-p.x,s.z-p.z)
    errs.push(e);worst=Math.max(worst,e);shown.push({T,x:s.x,z:s.z})
  }
  // Overshoot: how far past a stop the figure is drawn along the way it was going, while it stands there.
  const overs=[]
  for(const st of truth.stops){
    if(st.t<4000)continue
    let o=0
    for(const s of shown)if(s.T>=st.t&&s.T<st.until)o=Math.max(o,(s.x-st.x)*st.dx+(s.z-st.z)*st.dz)
    overs.push(o);over=Math.max(over,o)
  }
  return {share:k.extrapolated/k.frames,mean:errs.reduce((u,v)=>u+v)/errs.length,worst,over,overMean:overs.reduce((u,v)=>u+v,0)/overs.length,delay:k.behind}
}

test('B1634 with 50±30 ms each way, under 5 % of frames are extrapolated, the path is closer and stops do not overshoot',()=>{
  for(const seed of [1,2,3]){
    const old=simulate({adaptive:false,seed}),now=simulate({adaptive:true,seed})
    const f=r=>`share ${(r.share*100).toFixed(1)} %, error mean ${r.mean.toFixed(3)} max ${r.worst.toFixed(2)} m, stop overshoot max ${r.over.toFixed(2)} mean ${r.overMean.toFixed(3)} m, delay ${Math.round(r.delay)} ms`
    console.log(`seed ${seed} old: ${f(old)}\nseed ${seed} new: ${f(now)}`)
    assert.ok(now.share<.05,'extrapolated '+now.share)
    assert.ok(old.share>.5,'the old 100 ms buffer extrapolated most frames: '+old.share)
    assert.ok(now.delay>=buffer.min&&now.delay<=buffer.max)
    assert.ok(now.mean<old.mean/2,'mean error '+now.mean+' vs '+old.mean)
    assert.ok(now.worst<old.worst,'max error '+now.worst+' vs '+old.worst)
    assert.ok(now.over<.3,'overshoot '+now.over)
    assert.ok(now.over<old.over)
    // Without the replaced snapshots (p.was) the buffer interpolates across a 120 ms gap about every 11th beat.
    const gaps=simulate({adaptive:true,kept:false,seed})
    assert.ok(now.mean<gaps.mean&&now.worst<=gaps.worst,'with was '+now.mean+' / '+now.worst+', without '+gaps.mean+' / '+gaps.worst)
  }
})

test('B1634 a fast network needs little more than the server beat, and a slow one stops at the 300 ms ceiling',()=>{
  const fast=simulate({adaptive:true,lag:5,jitter:2,ms:10000}),slow=simulate({adaptive:true,lag:250,jitter:50,ms:10000})
  // Even on a LAN a snapshot waits up to one 66 ms beat on the server, so the delay stays near 150 ms.
  assert.ok(fast.delay<170,'fast '+fast.delay)
  assert.ok(fast.share<.05,'fast '+fast.share)
  assert.equal(Math.round(slow.delay),300)
})

test('B1634 the delay is the 95th percentile of arrival ages plus one beat, clamped, and slews at most 10 % a second',()=>{
  const ages=Array.from({length:40},(_,i)=>50+i*2) // 50..128: the 95th percentile is the 39th, 126
  assert.equal(delayFor(ages),126+buffer.beat)
  assert.equal(delayFor([]),100)
  assert.equal(delayFor([1,2,3]),100)
  assert.equal(delayFor([900]),300)
  // A track that learned 150 ms meets a network that needs 290: one second later it is only 100 ms further.
  const k=track()
  for(let t=0;t<40*60;t+=60)k.push({t,x:t/100,y:0,z:0,a:0},t+84)
  k.draw(40*60,1/60)
  assert.equal(Math.round(k.behind),150)
  for(let n=0,t=2400;n<60;n++,t+=1000/60){
    if(n%4===0)k.push({t,x:t/100,y:0,z:0,a:0},t+224)
    k.draw(t+224,1/60)
  }
  assert.ok(k.behind>150&&k.behind<=250.01,'after 1 s: '+k.behind)
  // The rendered time never runs backwards, whatever the delay does.
  let last=-Infinity
  const j=track()
  for(let t=0;t<3000;t+=60)j.push({t,x:0,y:0,z:0,a:0},t+(t<1500?200:20))
  for(let now=1000;now<3000;now+=1000/60){j.draw(now,1/60);assert.ok(j.time>=last);last=j.time}
})

test('B1634 a fixed delay stays fixed (the police mirror asks for 150 ms)',()=>{
  const k=track({behind:150})
  for(let t=0;t<3000;t+=60)k.push({t,x:0,y:0,z:0,a:0},t+280)
  k.draw(3000,1/60)
  assert.equal(k.behind,150)
})

test('B1634 a faster ping eases the clock offset in at 1 ms per 100 ms instead of jumping, and a big change snaps',()=>{
  const c=clockSync()
  assert.equal(c.offset(0),null)
  c.pong(80,530,0)
  assert.equal(c.offset(0),530)
  c.pong(70,510,300);c.pong(80,520,1000) // the first three are taken as they come: a page's first ping is often slow
  assert.equal(c.offset(1000),510)
  c.pong(40,502,2000) // after those, a faster ping says the offset is 8 ms less
  assert.equal(c.target,502)
  assert.equal(c.offset(2000),510)
  assert.equal(c.offset(2100),509)
  assert.equal(c.offset(2500),505)
  assert.equal(c.offset(4000),502)
  // So rendered time (local + offset) keeps running forward through the change.
  const d=clockSync({settle:1});d.pong(80,500,0)
  let last=-Infinity
  for(let now=0;now<3000;now+=16){if(now===1600)d.pong(20,450,now);const T=now+d.offset(now);assert.ok(T>last);last=T}
  // A server restart or a clock change of seconds is taken at once.
  c.pong(10,9000,5000)
  assert.equal(c.offset(5000),9000)
})

test('B1634 the server keeps a replaced snapshot of a moving player for the next broadcast, not a standing one',()=>{
  const prev={t:1000,x:1.234,y:0,z:2,a:.5}
  assert.deepEqual(missed(undefined,prev,{t:1060,x:1.5,y:0,z:2,a:.5}),[[1000,1.23,0,2,.5]])
  assert.equal(missed(undefined,prev,{t:1060,x:1.234,y:0,z:2,a:.5}),undefined)
  assert.equal(missed(undefined,prev,{t:900,x:5,y:0,z:2,a:.5}),undefined)
  assert.equal(missed(undefined,{t:undefined,x:1,y:0,z:2},{t:1060,x:5,y:0,z:2,a:0}),undefined)
  let was
  for(let i=0;i<5;i++)was=missed(was,{t:i*60,x:i,y:0,z:0,a:0},{t:i*60+60,x:i+1,y:0,z:0,a:0})
  assert.deepEqual(was.map(s=>s[0]),[120,180,240])
})

test('B2453: after a cut the next snapshot is where they are, with the delay learnt so far',()=>{
  const k=track();for(let i=0;i<20;i++)k.push({t:i*60,x:0,y:0,z:0,a:1.5},i*60+80)
  k.draw(1200,.016);const was=k.behind;k.cut();assert.equal(k.push({t:1200,x:2,y:0,z:0,a:0},1280),true)
  const at=k.draw(1216,.016);assert.deepEqual([at.x,at.a],[2,0]);assert.ok(Math.abs(k.behind-was)<5)
})
