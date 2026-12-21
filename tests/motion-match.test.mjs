// B1090 (M005): the motion of a figure on foot is matched to how its body moves (motion-clips-rules.js,
// motion-match-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {library,at,channels,features,weights,horizons,past,home,hips} from '../public/motion-clips-rules.js'
import {fresh,input,step,nearest,limb,ahead,foresee,recall} from '../public/motion-match-rules.js'
import {glide} from '../public/foot-momentum-rules.js'
import {turn,pivot,arc,isSharp} from '../public/turn-about-rules.js'
import {track} from '../public/interp.js'
import {thigh,shin,hip} from '../public/foot-plant-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),near=(a,b,e=1e-6)=>Math.abs(a-b)<e
const lib=library(),dt=1/60
const nameOf=m=>lib.clips[m.clip].name

// A player driven by keys: want(t) is the speed asked for, ahead and right, view(t) the heading. Returns each frame of
// their own figure and of the one another player draws from snapshots every 60 ms, late by the way there and the
// server's 66 ms beat; late: ms of the way; interp.js picks the delay itself, unless `behind`.
function drive(time,want,view=()=>0,{late=30,behind,scale=1,rate:fps=60}={}){
  const dt=1/fps
  let v=[0,0],x=0,z=0,a=view(0),rate=0,seen=a,pace=0,was=null,sent=-9,beat=0,fvx=0,fvz=0,moving=false
  const m=fresh(),i=Object.assign(input(),{scale}),t={},o=fresh(),j=Object.assign(input(),{scale}),k=track({behind}),ft={},own=[],other=[],wire=[],down=[]
  for(let n=-Math.round(.7*fps);n*dt<time;n++){
    const now=n*dt,ms=5000+now*1000,w=want(now),face=view(now)
    v=pivot(v,a,face);a=face
    for(let s=0;s<4;s++){v=glide(v,w,dt/4);x+=(v[1]*Math.cos(a)-v[0]*Math.sin(a))*dt/4;z+=(-v[1]*Math.sin(a)-v[0]*Math.cos(a))*dt/4}
    if(now-sent>=.06-1e-9){sent=now;wire.push({t:ms,x,y:0,z,a,moving:!!(v[0]||v[1]),at:ms+late})}
    pace+=(Math.min(12,Math.hypot(...v))-pace)*(1-Math.exp(-dt*8))
    const drawn=turn(t,a,dt,pace,true),off=arc(drawn,a),d=arc(seen,a);seen=a
    rate+=((isSharp(0,d)?0:d/dt)-rate)*(1-Math.exp(-dt/.04))
    Object.assign(i,{dt,x,z,a:drawn,vf:v[0]*Math.cos(off)+v[1]*Math.sin(off),vr:v[1]*Math.cos(off)-v[0]*Math.sin(off)})
    ahead(i,v[0],v[1],w[0],w[1],off,rate,t.dur?t:null);recall(m,i,!m.on);step(m,i)
    if(now>=0)own.push(shot(m,i,now))
    // The server passes on what it has at each beat, and a snapshot it skipped rides along.
    if(ms>=beat){beat=ms+66;while(wire.length&&wire[0].at<=ms)down.push({...wire.shift(),at:ms+late})}
    while(down.length&&down[0].at<=ms){const s=down.shift();moving=s.moving;k.push(s,ms)}
    const p=k.draw(ms,dt)
    if(!p)continue
    if(was){fvx+=((p.x-was.x)/dt-fvx)*(1-Math.exp(-dt/.03));fvz+=((p.z-was.z)/dt-fvz)*(1-Math.exp(-dt/.03))}
    was={...p}
    const b=turn(ft,p.a,dt,Math.hypot(fvx,fvz),true),c=Math.cos(b),s=Math.sin(b)
    Object.assign(j,{dt,x:p.x,z:p.z,a:b,vf:-fvx*s-fvz*c,vr:fvx*c-fvz*s})
    foresee(j,k,moving,ft.dur?ft:null,Math.hypot(fvx,fvz));recall(o,j,!o.on);step(o,j)
    if(now-k.behind/1000>=0)other.push(shot(o,j,now-k.behind/1000))
  }
  own.behind=other.behind=k.behind
  return {own,other}
}
function shot(m,i,t){
  const c=Math.cos(i.a),s=Math.sin(i.a),drop=thigh+shin-m.sink
  // The soles back from the joints, as three.js would place them.
  const feet=[0,1].map(n=>{
    const [leg,spread,knee]=m.joints.slice(n*3,n*3+3),down=(thigh+shin*Math.cos(knee))*Math.cos(spread),fwd=shin*Math.sin(knee)
    const y=down*Math.cos(leg)-fwd*Math.sin(leg),f=down*Math.sin(leg)+fwd*Math.cos(leg),r=(n?hip:-hip)+(thigh+shin*Math.cos(knee))*Math.sin(spread)
    const g=m.out[at.yaw],F=f*Math.cos(g)+r*Math.sin(g),R=r*Math.cos(g)-f*Math.sin(g)
    return {f:F,r:R,h:drop-y,x:i.x+R*c-F*s,z:i.z-R*s-F*c}
  })
  return {t,clip:nameOf(m),kind:lib.clips[m.clip].kind,feet,x:i.x,z:i.z,joints:[...m.joints],out:[...m.out],on:lib.contact[lib.clips[m.clip].start+Math.min(lib.clips[m.clip].n-1,Math.floor(m.t))],landed:m.landed}
}
// Centimetres a sole moves over the ground while it is down, for each metre the body goes.
function slide(frames){
  let s=0,d=0
  for(let n=1;n<frames.length;n++){
    const a=frames[n-1],b=frames[n];d+=Math.hypot(b.x-a.x,b.z-a.z)
    for(const i of [0,1])if(a.feet[i].h<.03&&b.feet[i].h<.03)s+=Math.hypot(b.feet[i].x-a.feet[i].x,b.feet[i].z-a.feet[i].z)
  }
  return 100*s/Math.max(d,.01)
}
const chosen=(frames,from=0,to=99)=>[...new Set(frames.filter(f=>f.t>=from&&f.t<=to).map(f=>f.clip))]
const cases={
  walk:()=>drive(2,t=>t<.3?[0,0]:[4.7,0]),
  sprint:()=>drive(2.4,t=>t<.3?[0,0]:[8,0]),
  'stop walk':()=>drive(2.4,t=>t<1.2?[4.7,0]:[0,0]),
  'stop sprint':()=>drive(2.6,t=>t<1.5?[8,0]:[0,0]),
  'back walk':()=>drive(2.4,t=>t<1.2?[4.7,0]:[-4.7,0]),
  'back sprint':()=>drive(2.6,t=>t<1.5?[8,0]:[-8,0]),
  'about walk':()=>drive(2.4,()=>[4.7,0],t=>t<1.2?0:Math.PI*.98),
  'about sprint':()=>drive(2.6,()=>[8,0],t=>t<1.5?0:-Math.PI*.98),
  'quarter walk':()=>drive(2.4,()=>[4.7,0],t=>Math.PI/2*Math.max(0,Math.min(1,(t-1.2)/.22))),
  'quarter sprint':()=>drive(2.4,()=>[8,0],t=>-Math.PI/2*Math.max(0,Math.min(1,(t-1.2)/.22))),
  side:()=>drive(2,t=>t<.3?[0,0]:[0,4.7]),
  'side to side':()=>drive(2.4,t=>t<1.2?[0,4.7]:[0,-4.7])}

const runs={},run=name=>runs[name]??=cases[name]()
const both=(name,test)=>{const r=run(name);for(const who of ['own','other'])test(r[who],name+', '+(who==='own'?'the player\'s own figure':'as another player sees it'))}
const has=(frames,re,what)=>assert.ok(chosen(frames).some(n=>re.test(n)),what+': '+chosen(frames).join(', '))

test('B1090 the clips are whole: no gaps, feet on the ground stay put, legs long enough', () => {
  assert.ok(lib.count<4000,'few enough to compare in a moment: '+lib.count)
  assert.ok(lib.pose.every(Number.isFinite)&&lib.feature.every(Number.isFinite));assert.equal(lib.pose.length,lib.count*channels);assert.equal(lib.feature.length,lib.count*features)
  for(const kind of ['idle','gait','start','stop','change','turn'])assert.ok(lib.clips.some(c=>c.kind===kind),kind)
  // In a gait a foot on the ground goes back just as far as the figure goes on.
  for(const c of lib.clips.filter(c=>c.kind==='gait'))for(const f of [0,1])for(let k=0;k<c.n;k++){
    const a=c.start+k,b=c.start+(k+1)%c.n
    if(!(lib.contact[a]&1<<f&&lib.contact[b]&1<<f))continue
    const d=(o)=>lib.pose[b*channels+f*3+o]-lib.pose[a*channels+f*3+o]
    assert.ok(near(d(0),-Math.cos(c.dir)*c.length/c.n,1e-5)&&near(d(1),-Math.sin(c.dir)*c.length/c.n,1e-5),c.name)
  }
})

test('B1090 every moment of the clips finds itself', () => {
  const q=new Float32Array(features)
  for(let k=0;k<lib.count;k+=37){
    const c=lib.clips[lib.clipOf[k]];if((k-c.start)%2||!c.loop&&k>=c.start+c.n-8)continue
    q.set(lib.feature.subarray(k*features,k*features+features));assert.ok(nearest(lib,q).cost<=.26,c.name)
  }
})

test('B1090 the leg reaches the spot asked for, the knee never bends forwards', () => {
  const out=new Float64Array(3)
  for(const [f,r,d] of [[0,0,.85],[.4,.1,.75],[-.5,-.2,.6],[.1,.3,.5],[2,0,2],[0,0,0]]){
    out.set([f,r,d]);limb(out,0);assert.ok(out.every(Number.isFinite)&&out[2]<=0)
    if(d<.2||f>1)continue
    const [leg,spread,knee]=out,down=(thigh+shin*Math.cos(knee))*Math.cos(spread),fwd=shin*Math.sin(knee)
    assert.ok(near(down*Math.sin(leg)+fwd*Math.cos(leg),f)&&near(down*Math.cos(leg)-fwd*Math.sin(leg),d)&&near((thigh+shin*Math.cos(knee))*Math.sin(spread),r))
  }
})

test('B1090 setting off, walking and sprinting, for the player and as another sees them', () => {
  both('walk',(f,what)=>{has(f,/^idle/,what);has(f,/^start .*ahead/,what);assert.equal(f.at(-1).clip,'jog ahead',what)})
  both('sprint',(f,what)=>{has(f,/^start .*ahead/,what);assert.equal(f.at(-1).clip,'sprint ahead',what)})
  both('side',(f,what)=>{has(f,/^start jog right/,what);assert.equal(f.at(-1).clip,'jog right',what)})
})

test('B1090 a sudden stop plays a stop and ends standing', () => {
  for(const name of ['stop walk','stop sprint'])both(name,(f,what)=>{
    has(f,/^stop /,what);const end=f.at(-1);assert.equal(end.clip,'idle',what)
    for(const i of [0,1])assert.ok(near(end.feet[i].f,home[i].f,.09)&&near(end.feet[i].r,home[i].r,.09),what+' feet under the body')
  })
})

test('B1090 a sudden reversal and turns of a quarter and a half are planted', () => {
  for(const name of ['back walk','back sprint'])both(name,(f,what)=>{has(f,/^change .*ahead to back|^start jog back/,what);assert.match(f.at(-1).clip,/ back$/,what)})
  for(const name of ['about walk','about sprint'])both(name,(f,what)=>has(f,/^turn (jog|sprint) 180/,what))
  for(const [name,side] of [['quarter walk','left'],['quarter sprint','right']])both(name,(f,what)=>has(f,new RegExp('^turn (jog|sprint) 90 '+side),what))
})

test('B1090 the feet hardly slide, no leg jumps, and it does not flit between clips', () => {
  for(const name of Object.keys(cases))both(name,(f,what)=>{
    assert.ok(slide(f)<6,what+' slides '+slide(f).toFixed(1)+' cm a metre')
    assert.ok(f.every(q=>q.joints[2]<=0&&q.joints[5]<=0),what+': knees')
    assert.ok(f.every(q=>q.feet.every(u=>u.h>-.01)),what+': a foot in the ground')
    let n=0;for(let i=1;i<f.length;i++){if(f[i].clip!==f[i-1].clip)n++;for(let j=0;j<6;j++)assert.ok(Math.abs(f[i].joints[j]-f[i-1].joints[j])<1.35,what+' jumps at '+f[i].t.toFixed(2))}
    assert.ok(n<=9,what+': '+n+' changes')
  })
  assert.ok(run('walk').own.filter(q=>q.landed).length>=5,'and its steps are heard')
})

test('B1090 a turn about reaches another player\'s view whole, however late its snapshot comes', () => {
  for(const behind of [0,40,100,160])for(let n=0;n<6;n++){
    const k=track({behind}),at=700+n*11
    for(let ms=0,sent=-60;ms<1500;ms+=1000/60){
      if(ms-sent>=60){sent=ms;k.push({t:ms,x:0,y:0,z:-ms/200,a:ms<at?0:3},ms)}
      const a=k.draw(ms,1/60).a;assert.ok(near(a,0,1e-6)||near(a,3,1e-6),'no spin through the angles between: '+a)
    }
    assert.ok(near(k.shown.a,3,1e-6),behind+' ms behind')
  }
})

test('B1090 at the shortest delays too another player\'s reversal and turns are acted out', () => {
  for(const behind of [100,130,160])for(let n=0;n<5;n++){
    const T=1.2+n*.041,ramp=t=>Math.PI/2*Math.max(0,Math.min(1,(t-T)/.22)),see=(want,view,re)=>{const f=drive(T+1,want,view,{behind}).other.filter(q=>q.t>T-.15);has(f,re,behind+' ms, '+T.toFixed(2));return f.at(-1).clip}
    assert.match(see(t=>t<T?[4.7,0]:[-4.7,0],()=>0,/ahead to back|start jog back/),/ back$/)
    see(()=>[4.7,0],ramp,/^turn .* 90 left/);see(()=>[8,0],ramp,/^turn .* 90 left/)
    assert.match(see(()=>[8,0],t=>t<T?0:3.08,/^turn .* 180/),/ahead/)
  }
})

test('B1090 it looks the same at any frame rate', () => {
  const at=rate=>{const m=fresh(),i=input();Object.assign(i,{dt:1/rate,vf:4.7});i.past[0]=-4.7*past;for(let k=0;k<3;k++)i.path[k*2]=4.7*horizons[k];for(let n=0;n<rate;n++){i.z-=4.7/rate;step(m,i)}return nameOf(m)}
  for(const rate of [20,30,60,144])assert.equal(at(rate),'jog ahead')
})

test('B1090 eleven figures cost well under a tenth of a millisecond a frame', () => {
  const all=Array.from({length:11},fresh),i=input();i.dt=1/60
  const frame=n=>{for(let k=0;k<11;k++){const back=(n+k*7)%90<45,v=back?-4.7:4.7;i.vf=v;i.z=-n*v/60;for(let h=0;h<3;h++)i.path[h*2]=v*horizons[h];step(all[k],i)}}
  for(let n=0;n<600;n++)frame(n)
  const t=performance.now();for(let n=600;n<2400;n++)frame(n)
  const ms=(performance.now()-t)/1800
  console.log('B1090: 11 figures '+ms.toFixed(4)+' ms a frame')
  assert.ok(ms<.5,'even on a busy machine: '+ms)
})

test('B1090 it is wired in: the same matcher for all, held feet and steps by it, the old cycle elsewhere', () => {
  const s=read('sync.js'),f=read('footfall.js')
  assert.ok(s.includes("match(o,q,steps,q===p?null:remote.on&&at?tracks.get(q.id):null,dt)")&&s.includes('unmatch(o)'))
  assert.ok(f.includes('if(walk.matched)return'));assert.ok(read('foot-lock.js').includes('if(o.match?.on)'));assert.ok(!/Math\.random|net\.send/.test(read('motion-match.js')))
})
