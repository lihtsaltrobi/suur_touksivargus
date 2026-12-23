// B1510: paragliding from high places (public/glider-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {MOSTLY} from '../public/wind-rules.js'
import {readFileSync} from 'node:fs'
import {wing,spots,fee,canOpen,openHeight,windAt,open,fly,hitWall,land,validGlide,collapse} from '../public/glider-rules.js'
import {stops,roofDoor} from '../public/office-rules.js'
import {bindings} from '../public/controls-data.js'

// Fly dt steps for seconds; returns the path's ends and the last move per second.
function flight(s,input,wind,seconds,dt=1/60){
  let x=0,y=0,z=0
  for(let i=0;i<seconds/dt;i++){const m=fly(s,input,wind,dt);x+=m.dx;y+=m.dy;z+=m.dz}
  return {x,y,z}
}
test('a wing at trim flies about 10 m/s forward and sinks 1 to 1.5 m/s',()=>{
  const s=open(0,-8,6)
  flight(s,{},undefined,8)
  const m=flight(s,{},undefined,1)
  assert.ok(Math.abs(Math.hypot(m.x,m.z)-10)<.3,'speed '+Math.hypot(m.x,m.z))
  assert.ok(-m.y>=1&&-m.y<=1.5,'sink '+-m.y)
  // Heading 0 is towards -z, as the player walks.
  assert.ok(m.z<-9&&Math.abs(m.x)<.1)
})
test('opening brakes a fall within a couple of seconds',()=>{
  const s=open(0,-12,6)
  flight(s,{},undefined,2)
  assert.ok(s.vy>-2.5,'still falling at '+s.vy)
  assert.equal(s.fill,1)
})
test('the speed bar flies faster and sinks more, the brakes slower and sink less',()=>{
  const go=trim=>{const s=open(0,-1.2,10);flight(s,{trim},undefined,10);return s}
  const fast=go(1),trimmed=go(0),slow=go(-1)
  assert.ok(fast.speed>trimmed.speed&&trimmed.speed>slow.speed)
  assert.ok(fast.vy<trimmed.vy&&trimmed.vy<slow.vy)
  assert.ok(Math.abs(fast.speed-wing.fast)<.2&&Math.abs(slow.speed-wing.slow)<.2)
})
test('steering turns the way the arrow keys turn the player and sinks a little more',()=>{
  const left=open(0,-1.2,10),right=open(0,-1.2,10),straight=open(0,-1.2,10)
  flight(left,{steer:1},undefined,3);flight(right,{steer:-1},undefined,3);flight(straight,{},undefined,3)
  assert.ok(left.a>1&&right.a< -1,'turned '+left.a+' '+right.a)
  assert.ok(Math.abs(left.a+right.a)<1e-9)
  assert.ok(left.vy<straight.vy)
  // A full circle takes about ten seconds.
  assert.ok(2*Math.PI/wing.turn>8&&2*Math.PI/wing.turn<12)
})
test('the wind drifts the wing along the trees\' lean and is stronger in a storm',()=>{
  assert.deepEqual(windAt(0,0),{x:0,z:0})
  const calm=windAt(.45,10),storm=windAt(2,10)
  assert.ok(Math.hypot(storm.x,storm.z)>Math.hypot(calm.x,calm.z))
  assert.ok(Math.hypot(storm.x,storm.z)<3.5)
  assert.ok(calm.x*MOSTLY.x+calm.z*MOSTLY.z>0) // B1258: it turns about its usual way
  const still=open(0,-1.2,10),blown=open(0,-1.2,10)
  const a=flight(still,{},undefined,5),b=flight(blown,{},storm,5)
  assert.ok(((b.x-a.x)*storm.x+(b.z-a.z)*storm.z)/Math.hypot(storm.x,storm.z)>5)
})
test('a carried wing opens only in the air with metres under the feet, never in a vehicle or the water',()=>{
  const ok={carried:true,air:.5,high:openHeight+1}
  assert.equal(canOpen(ok),true)
  assert.equal(canOpen({...ok,carried:false}),false)
  assert.equal(canOpen({...ok,high:openHeight-.5}),false)
  assert.equal(canOpen({...ok,air:.1}),false)
  assert.equal(canOpen({...ok,ride:'Car'}),false)
  assert.equal(canOpen({...ok,swimming:true}),false)
  assert.equal(canOpen({...ok,seat:{with:2}}),false)
})
test('landing at glide speeds does no harm; water never; a hard fast one stumbles',()=>{
  const s=open(0,-1.2,10);flight(s,{},undefined,5)
  assert.deepEqual(land(s,'ground'),{kind:'ground',harm:0,stumble:false})
  assert.equal(land(s,'roof').kind,'roof')
  assert.deepEqual(land({...s,vy:-25,speed:12},'water'),{kind:'water',harm:0,stumble:false})
  const hard=land({...s,vy:-14,speed:12},'ground')
  assert.ok(hard.harm>0&&hard.stumble)
  assert.ok(land({...s,vy:-14},'snow').harm<hard.harm)
})
test('a wall folds the wing, hurts a little but never kills, and swings the pilot round',()=>{
  const s=open(0,-1.2,12.5);s.speed=12.5;s.fill=1
  const harm=hitWall(s)
  assert.ok(harm>0&&harm<=30,'harm '+harm)
  assert.equal(s.limp,collapse);assert.equal(s.speed,0);assert.ok(Math.abs(s.a-Math.PI)<1e-9)
  // Folded it sinks faster, but slowly enough that the landing does no harm.
  const m=flight(s,{},undefined,1)
  assert.ok(-m.y>3&&s.vy>-6.5)
  assert.equal(land(s,'ground').harm,0)
  flight(s,{},undefined,collapse+3)
  assert.ok(s.vy>-2,'filled again '+s.vy)
  const slow=open(0,-1.2,7.5);slow.speed=7.5
  assert.ok(hitWall(slow)<=harm)
})
test('the bank sent to others is a small number or nothing',()=>{
  assert.equal(validGlide(0),0)
  assert.equal(validGlide(.333),.33)
  assert.equal(validGlide(2),undefined)
  assert.equal(validGlide('x'),undefined)
  assert.equal(validGlide(NaN),undefined)
})
test('rental boxes on the Patkuli platform and on the roof of Toompuiestee 35, for a small fee',()=>{
  assert.ok(fee>0&&fee<=10)
  assert.deepEqual(spots.map(s=>s.id),['patkuli','office'])
  // The Patkuli box stands on the plateau above the bank (server/patkuli.json), the drop is to the north (-z).
  const {patch}=JSON.parse(readFileSync(new URL('../server/patkuli.json',import.meta.url)))
  const h=(x,z)=>patch.h[Math.round((z-patch.z)/patch.step)*patch.cols+Math.round((x-patch.x)/patch.step)]
  const s=spots[0]
  assert.ok(h(s.x,s.z)>44,'on the plateau '+h(s.x,s.z))
  assert.ok(h(s.x,s.z-20)<h(s.x,s.z)-10,'the bank drops to the north')
  // The stairwell goes up to the roof once its height is known, next to the box.
  assert.equal(stops().length,4)
  const roof=stops(29).at(-1)
  assert.equal(roof[1].y,29);assert.match(roof[0],/Katus/)
  assert.ok(Math.hypot(roof[1].u-spots[1].u,roof[1].v-spots[1].v)<6)
  assert.deepEqual([roofDoor.u,roofDoor.v],[roof[1].u,roof[1].v])
})
test('the controls list says how to fly',()=>{
  const b=bindings.find(b=>b.where==='paraplaaniga')
  assert.ok(b&&b.keys.includes('Space')&&b.keys.includes('KeyE'))
})
