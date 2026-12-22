import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {areas,along,glide,fresh,snow,atBottom} from '../public/ski.js'
import {feel,lift,launch,judge,tricks,score,run,add,combo,pack,unpack,validSki,poseAt,wrap,landing,summary} from '../public/ski-tricks-rules.js'
import {kickers,kickersAt,raised,rise,point,sizes} from '../public/ski-kickers.js'
import {terrain} from '../public/streets.js'
import {keyOf,B,skis} from '../public/gamepad-rules.js'
import {hear} from '../public/whoosh-rules.js'

const dem=JSON.parse(gunzipSync(readFileSync(new URL('../server/slopes.json.gz',import.meta.url)))).grids
const bare=(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300);return terrain({x:i*300,z:j*300,grid:dem[i+','+j]},x,z)}
const ground=(x,z)=>bare(x,z)+raised(kickers,x,z)
const plane=grade=>(x,z)=>grade*z // facing a=0 (towards −z) runs downhill for grade>0
const skier=(o={})=>({x:0,y:0,z:0,a:0,speed:0,...fresh(),...o})
// Runs plan(t,s) → input for `seconds`, at fps; gathers the landings, the crash, the highest point over the ground.
function ride(s,plan,seconds,height,{fps=60,type='Ski',surface=true,stop=()=>false}={}){
  const out={crash:0,lands:[],high:0,air:0}
  if(!s.air)s.vy=(height(s.x-Math.sin(s.a),s.z-Math.cos(s.a))-height(s.x,s.z))*s.speed // already gliding along the slope
  for(let i=0;i<Math.round(seconds*fps)&&!out.crash&&!stop(s);i++){
    const r=glide(s,plan(i/fps,s)||{},1/fps,height,undefined,surface,type)
    out.crash=r.crash;if(r.land)out.lands.push(r.land)
    if(s.air)out.air+=1/fps
    out.high=Math.max(out.high,s.y-height(s.x,s.z))
  }
  return out
}
// Loads for a second, pops at t=1 and holds `keys` from 1.05 s for `hold` seconds.
const trick=(keys,hold)=>t=>t<1?{jump:true}:t>1.05&&t<1.05+hold?keys:{}

test('the longer the jump is held the higher it goes, up to a limit',()=>{
  const peak=hold=>ride(skier({speed:8}),t=>({jump:t<hold}),3,plane(0)).high
  const tap=peak(.05),half=peak(.4),full=peak(.7),long=peak(2)
  assert.ok(tap>.3&&half>tap+.3&&full>half+.2,[tap,half,full].join())
  assert.ok(Math.abs(long-full)<.05&&long<2.2)
  assert.ok(lift(5)===lift(1))
})

test('going fast over a crest or a kicker gives air without jumping, slowly it does not',()=>{
  const crest=(x,z)=>z>-20?-.3*(z+20)*-1*-1:.3*(z+20) // up 30 %, then down 30 %
  const up=v=>ride(skier({speed:v,y:crest(0,0)}),()=>({}),6,crest).air
  assert.ok(up(17)>.8,'fast '+up(17));assert.ok(up(12.2)<up(17))
  // A bump as small as the ground's own kinks is only felt in the knees.
  const kink=(x,z)=>z>-10?0:.05*(z+10)
  assert.equal(ride(skier({speed:14}),()=>({}),2,kink).air,0)
  const k={x:0,z:-5,dx:0,dz:-1,...sizes.M},ramp=(x,z)=>rise(k,x,z)
  const jump=v=>ride(skier({speed:v}),()=>({}),3,ramp)
  assert.ok(jump(13).air>.6&&jump(13).crash===0,'air '+jump(13).air)
  assert.ok(jump(6).air<jump(13).air)
})

test('spins and flips turn the way the keys say and level out by themselves',()=>{
  const spin=ride(skier({speed:8}),trick({steer:1},.8),3,plane(.1)).lands[0]
  assert.ok(Math.abs(spin.spin-2*Math.PI)<.5,'spin '+spin.spin);assert.equal(spin.verdict,'clean')
  const right=ride(skier({speed:8}),trick({steer:-1},.8),3,plane(.1)).lands[0];assert.ok(right.spin<-5)
  const s=skier({speed:12})
  ride(s,trick({lean:1},.3),1.3,plane(.25));assert.ok(s.air&&s.flip<-1,'W goes forwards')
  const back=ride(skier({speed:12}),trick({lean:-1},.78),4,plane(.25)).lands[0]
  assert.ok(Math.abs(back.flip-2*Math.PI)<.6,'flip '+back.flip);assert.equal(back.verdict,'clean');assert.equal(tricks(back)[0].name,'Tagurpidi salto')
  // Both together.
  const both=ride(skier({speed:14}),trick({lean:-1,steer:1},.8),4,plane(.3)).lands[0]
  assert.match(score(both).name,/^Tagurpidi salto \+ Pööre 360$/)
})

test('keys held since before a hop start no trick; after a loaded jump they do',()=>{
  const step=(x,z)=>z< -5?-1.5:0,s=skier({speed:12})
  const land=ride(s,()=>({push:1,lean:1,steer:.2}),1.2,step).lands[0]
  assert.ok(Math.abs(land.flip)<.01&&land.verdict==='clean')
})

test('landing: clean gives speed, across is sloppy, upside down or far across is a wipeout, backwards is fine',()=>{
  assert.equal(judge({yaw:.2,pitch:.2,into:6}),'clean');assert.equal(judge({yaw:.7}),'sloppy');assert.equal(judge({yaw:1.4}),'bad')
  assert.equal(judge({pitch:-.8}),'sloppy');assert.equal(judge({pitch:2}),'bad');assert.equal(judge({into:14}),'bad')
  // A half turn lands backwards and rides on; stopping turns the skier round again.
  const s=skier({speed:10}),half=ride(s,trick({steer:1},.4),2.8,plane(.12)).lands[0]
  assert.equal(half.sw,true);assert.notEqual(half.verdict,'bad');assert.equal(s.sw,true);assert.ok(Math.abs(Math.abs(s.yaw)-Math.PI)<.2)
  ride(s,()=>({brake:1}),4,plane(0));assert.equal(s.sw,false)
  // Upside down.
  const fall=ride(skier({speed:10}),trick({lean:-1},.42),3,plane(0))
  assert.ok(fall.crash>0);assert.equal(fall.lands[0].verdict,'bad')
  // The clean boost and the sloppy loss, on the flat, against the same jump without either.
  const v=(yaw)=>{const s=skier({speed:12,yaw,yaw0:0,air:true,y:3,airT:1});ride(s,()=>({}),2,plane(0),{stop:s=>!s.air});return s}
  const clean=v(0),bad=v(-1.5);assert.ok(clean.speed>12.3&&clean.speed<14.5,'speed '+clean.speed);assert.ok(bad.speed<clean.speed)
})

test('alike at 30 and 120 steps a second: the ride, the jump, the spin and the score',()=>{
  const go=(fps,type)=>{const s=skier({speed:10}),r=ride(s,t=>t<.5?{steer:.7}:trick({lean:-1},.78)(t-.5),6,plane(.25),{fps,type});return {s,r}}
  for(const type of ['Ski','Board']){
    const a=go(30,type),b=go(120,type)
    assert.ok(Math.hypot(a.s.x-b.s.x,a.s.z-b.s.z)<4,type+' '+Math.hypot(a.s.x-b.s.x,a.s.z-b.s.z))
    assert.ok(Math.abs(a.s.speed-b.s.speed)<.6);assert.ok(Math.abs(a.r.high-b.r.high)<.35)
    assert.equal(a.r.lands[0].verdict,b.r.lands[0].verdict);assert.equal(score(a.r.lands[0]).name,score(b.r.lands[0]).name)
  }
})

test('skis are faster and quicker onto the edge; the board turns wider and spins faster',()=>{
  const after=(type,input,sec=3)=>{const s=skier({speed:8});ride(s,()=>input,sec,plane(.2),{type});return s}
  assert.ok(after('Ski',{},12).speed>after('Board',{},12).speed+.8)
  assert.ok(after('Ski',{steer:1},.5).a>after('Board',{steer:1},.5).a*1.4)
  assert.ok(feel.Board.spin>feel.Ski.spin*1.2)
  // A turn is wider at speed, hard at speed the skis slide, and braking puts them across.
  const s=skier({speed:18});ride(s,()=>({steer:1}),.6,plane(.2));assert.ok(s.skid>.2)
  const slow=skier({speed:5});ride(slow,()=>({steer:1}),.6,plane(0));assert.ok(slow.skid<.15&&slow.a>s.a)
  const b=skier({speed:12});ride(b,()=>({brake:1}),.5,plane(.1));assert.ok(Math.abs(b.yaw)>1&&b.skid>.8)
  // Deep snow beside the piste slows, grass more.
  const on=skier({speed:12}),deep=skier({speed:12}),grass=skier({speed:12})
  ride(on,()=>({}),2,plane(.1));ride(deep,()=>({}),2,plane(.1),{surface:'deep'});ride(grass,()=>({}),2,plane(.1),{surface:false})
  assert.ok(on.speed>deep.speed+2&&deep.speed>grass.speed+1)
})

test('points: by rotation, grabs and air; a chain of clean tricks multiplies, a sloppy one halves and breaks it',()=>{
  assert.equal(score({air:.5}),null)
  assert.equal(tricks({spin:6.1})[0].name,'Pööre 360');assert.equal(tricks({spin:-9.3})[0].name,'Pööre 540')
  assert.equal(tricks({flip:-6.3})[0].name,'Salto');assert.equal(tricks({flip:12.5})[0].name,'Tagurpidi topeltsalto');assert.equal(tricks({flip:-12.5})[0].name,'Topeltsalto')
  assert.ok(score({spin:9.4,air:1}).points>score({spin:6.28,air:1}).points)
  assert.ok(score({spin:6.28,nose:1,air:1}).points>score({spin:6.28,air:1}).points+90)
  const r=run(),a=add(r,'clean',{flip:6.28,air:1.2}),b=add(r,'clean',{flip:6.28,air:1.2}),c=add(r,'sloppy',{flip:6.28,air:1.2}),d=add(r,'clean',{flip:6.28,air:1.2})
  assert.equal(b.points,Math.round(a.points*1.25));assert.equal(c.points,Math.round(a.points/2));assert.equal(d.points,a.points)
  assert.equal(r.total,a.points+b.points+c.points+d.points);assert.equal(r.best.points,b.points);assert.equal(r.count,4)
  assert.equal(add(r,'bad',{flip:6.28,air:2}),null);assert.equal(r.chain,0);assert.equal(combo(50),3)
  assert.match(landing(b),/^\+\d+ · ×1,25 · puhas maandumine$/);assert.match(summary(r)[0],/punkti$/)
})

test('the kickers lie on their piste, clear of the lifts, a few on each slope, and are ordinary ground',()=>{
  for(const a of areas)assert.ok(kickers.filter(k=>k.area===a).length>=2,a.name)
  for(const k of kickers){
    const q=k.area.pistes[k.piste],name=k.area.name+' '+k.piste+' '+k.at
    for(const u of [0,k.long+1])for(const v of [-k.wide/2-.8,k.wide/2+.8]){
      const [x,z]=point(k,u,v)
      assert.ok(along(q.line,x,z).d<q.width/2,name+' off the piste')
      for(const l of k.area.lifts)assert.ok(along(l.line,x,z).d>4.5,name+' by the lift '+along(l.line,x,z).d)
    }
    assert.ok(k.at+k.long+40<q.length,name+' has room to land')
    const [x,z]=point(k,k.long-.01,0);assert.ok(Math.abs(rise(k,x,z)-k.high)<.02)
    const [u,v]=point(k,-.1,0);assert.equal(rise(k,u,v),0)
    const list=kickersAt(Math.round(x/300)*300,Math.round(z/300)*300);assert.ok(list?.includes(k))
    for(const o of kickers)if(o!==k)assert.ok(Math.hypot(o.x-k.x,o.z-k.z)>12,name+' on another')
  }
  assert.equal(kickersAt(0,0),null)
})

test('every kicker, from 45 m above it: air, a landing that can be clean, never to the sky, never stuck',()=>{
  for(const k of kickers)for(const type of ['Ski','Board'])for(const held of [false,true]){
    const from=point(k,-45,0),s=skier({x:from[0],z:from[1],y:ground(...from),a:k.a,speed:4}),name=[k.area.name,k.piste,k.at,k.size,type,held].join(' ')
    const u=s=>(s.x-k.x)*k.dx+(s.z-k.z)*k.dz
    // Steers for the middle of the ramp; the jump is loaded before the lip and let go on it.
    const plan=(t,s)=>{const w=u(s);if(w>k.long)return {};const [tx,tz]=point(k,Math.min(k.long,w+8),0),off=wrap(Math.atan2(s.x-tx,s.z-tz)-s.a);return {steer:Math.max(-1,Math.min(1,off*3)),push:1,jump:held&&w>-9&&w<k.long-.4}}
    const r=ride(s,plan,14,ground,{type,stop:s=>u(s)>k.long+45&&!s.air})
    assert.equal(r.crash,0,name+' crashed at '+JSON.stringify(r.lands.at(-1)));assert.ok(r.high<8,name+' high '+r.high)
    assert.ok(u(s)>k.long+44||s.speed>1,name+' stuck')
    const best=Math.max(0,...r.lands.map(l=>l.air));assert.ok(best>(held?.9:.3),name+' air '+best.toFixed(2)+JSON.stringify(r.lands))
    assert.ok(r.lands.every(l=>l.verdict==='clean'),name+' '+JSON.stringify(r.lands))
  }
})

test('nobody is thrown to the sky or gets stuck, whatever the keys and the ground do',()=>{
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let n=0;n<40;n++){
    const k=kickers[n%kickers.length],[x,z]=point(k,-30*rnd()-5,4*rnd()-2),s=skier({x,z,y:ground(x,z),a:k.a+rnd()-.5,speed:22*rnd()})
    let input={}
    const r=ride(s,t=>{if(rnd()<.1)input={steer:Math.floor(rnd()*3)-1,push:+(rnd()<.4),lean:Math.floor(rnd()*3)-1,brake:+(rnd()<.1),jump:rnd()<.5,grab:Math.floor(rnd()*3)};return input},12,ground,{fps:n%2?30:120})
    assert.ok(r.high<12,'high '+r.high);for(const v of Object.values(s))if(typeof v==='number')assert.ok(Number.isFinite(v))
    assert.ok(s.speed<=snow.top)
  }
  assert.ok(launch(40,20,-.3)<=10.5);assert.ok(launch(40,0,1)<=11.5)
  // Ground that jumps up under a standing skier (a tile's elevation arrives) carries them, no more.
  const s=skier();glide(s,{},1/60,()=>0);glide(s,{},1/60,()=>30);glide(s,{},1/60,()=>30);assert.equal(s.y,30);assert.ok(!s.air&&s.vy<=0)
  // Facing the back of a kicker from the flat stops, and a turn gets away.
  const k={x:0,z:0,dx:0,dz:1,...sizes.L},wall=(x,z)=>rise(k,x,z),b=skier({z:14,speed:5})
  ride(b,()=>({push:1}),4,wall);assert.ok(b.y<2.5)
  const from=[b.x,b.z];ride(b,t=>t<1.5?{steer:1}:{push:1},6,wall);assert.ok(Math.hypot(b.x-from[0],b.z-from[1])>4)
})

test('what the others see: small whole numbers, checked, mixed at the time they are drawn',()=>{
  assert.equal(pack({}),undefined);assert.equal(pack({pitch:.001}),undefined)
  const v=pack({pitch:7,yaw:-3,lean:.3,crouch:.5,grab:2});assert.deepEqual(v,[72,-300,30,5,2]);assert.deepEqual(validSki(v),v);assert.notEqual(validSki(v),v)
  for(const bad of [undefined,'x',[1,2,3],[1,2,3,4,5,6],[400,0,0,0,0],[0,0,0,-1,0],[0,0,0,0,3],[.5,0,0,0,0],[NaN,0,0,0,0],[0,0,0,0,'1'],{length:5}])assert.equal(validSki(bad),undefined)
  const p=poseAt([[1000,[300,0,0,0,0]],[1100,[-300,100,0,10,1]]],1050)
  assert.ok(Math.abs(Math.abs(p.pitch)-Math.PI)<.05,'the short way over the top');assert.ok(Math.abs(p.yaw-.5)<1e-9);assert.equal(p.crouch,.5)
  assert.deepEqual(poseAt([],5),unpack());assert.equal(poseAt([[1000,v]],2000).yaw,-3)
})

test('the pad, the sound and the foot of the slope know about skis',()=>{
  assert.equal(keyOf(B.l1,{driving:true,ski:true}),'KeyQ');assert.equal(keyOf(B.r1,{driving:true,ski:true}),'KeyF');assert.equal(keyOf(B.l1,{driving:true}),'KeyC')
  assert.ok(skis(0,0,0,-1).forward>.9&&skis(0,0,0,1).forward<-.9&&skis(1,0,0,0).forward>.9);assert.equal(skis(0,0,.1,.2).forward,0)
  const at=(o)=>hear({ride:'Ski',kind:'snow',speed:14,...o}).hiss.gain
  assert.ok(at({})>0&&at({skid:1})>at({})*2&&at({ground:false})===0)
  for(const a of areas)for(const q of a.pistes){assert.ok(atBottom(a,...q.line.at(-1)),a.name+q.name)}
  const a=areas[0];assert.equal(atBottom(a,...a.pistes[0].line[0]),false)
})
