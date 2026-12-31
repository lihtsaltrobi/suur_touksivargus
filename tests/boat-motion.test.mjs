import test from 'node:test'
import assert from 'node:assert/strict'
import {boats,craft,stepBoat,afloat as wet} from '../public/boat-rules.js'
import {float,afloat,seaAt,swell,hulls,hump} from '../public/boat-motion-rules.js'

const sea=()=>true,own=Object.keys(hulls),way={x:.6,z:-.8}
// A boat driven for so many seconds: its state on the water, and the most of each.
function drive(type,input,seconds,power=0,dt=1/60){
  const b=craft(type,{x:0,z:0,a:0}),s=afloat(),most={y:0,pitch:-9,roll:-9,low:9};let t=0
  for(;t<seconds;t+=dt){stepBoat(b,input(t),dt,sea);float(s,type,boats[type],b.x,b.z,b.a,t,dt,power,way)
    most.y=Math.max(most.y,Math.abs(s.y));most.pitch=Math.max(most.pitch,s.pitch);most.roll=Math.max(most.roll,s.roll);most.low=Math.min(most.low,s.roll)}
  return {b,s,most}
}
test('B2332: every boat still reaches its speed and turns at its rate; the way it makes in a turn is as long as before',()=>{
  for(const type of own){
    const b=craft(type,{x:0,z:0,a:0}),spec=boats[type];for(let i=0;i<1500;i++)stepBoat(b,{throttle:1},1/60,sea)
    assert.ok(Math.abs(b.speed-spec.speed)<spec.speed*.01,type)
    let gone=0;const a=b.a;for(let i=0;i<120;i++){const x=b.x,z=b.z;stepBoat(b,{throttle:1,turn:1},1/60,sea);gone+=Math.hypot(b.x-x,b.z-z)}
    assert.ok(Math.abs(b.a-a-spec.turn*2)<.02*spec.turn*2,type+' turns '+(b.a-a));assert.ok(Math.abs(gone-spec.speed*2)<spec.speed*2*.02,type+' went '+gone)
  }
})
test('B2332: in a turn it slides to the outside, a rubber boat more than a fishing boat, and stops sliding after it',()=>{
  const slip=type=>{const b=craft(type,{x:0,z:0,a:0});for(let i=0;i<900;i++)stepBoat(b,{throttle:1},1/60,sea);for(let i=0;i<90;i++)stepBoat(b,{throttle:1,turn:1},1/60,sea);const most=b.slip/b.speed;for(let i=0;i<240;i++)stepBoat(b,{throttle:1},1/60,sea);assert.ok(Math.abs(b.slip)<.05,type+' '+b.slip);return most}
  assert.ok(slip('rib')>slip('kala')&&slip('kala')>.05);assert.ok(slip('kaater')<=.245)
})
test('B2332: along a quay met at a slant it scrapes on; straight at it, it still stops',()=>{
  const quay=x=>x<0 // open water west of x = 0
  const b=Object.assign(craft('kaater',{x:-6,z:0,a:-.35}),{speed:14}),seen=new Set();let z=b.z
  for(let i=0;i<180;i++){seen.add(stepBoat(b,{throttle:.4},1/60,quay));assert.ok(wet('kaater',b.x,b.z,b.a,quay))}
  assert.ok(seen.has('scrape')&&!seen.has('bump'),[...seen].join());assert.ok(z-b.z>20,'went on '+(z-b.z));assert.ok(b.speed>4)
  const c=Object.assign(craft('jaht',{x:-6,z:0,a:-Math.PI/2}),{speed:10}),ends=new Set();for(let i=0;i<60;i++)ends.add(stepBoat(c,{throttle:1},1/60,quay))
  assert.ok(ends.has('bump')&&!ends.has('scrape'))
})
test('B2332: the bow comes up as it gathers way and goes down again as it planes',()=>{
  assert.ok(hump(.32)>.99&&hump(1)<.5&&hump(0)===0)
  const {s,most}=drive('kaater',()=>({throttle:1}),14)
  assert.ok(most.pitch>.1&&most.pitch<.25,'most '+most.pitch);assert.ok(s.pitch<most.pitch*.6&&s.pitch>0)
})
test('B2332: a light boat leans into a left turn, a heavy one out of it',()=>{
  assert.ok(drive('rib',t=>({throttle:1,turn:t>5?1:0}),8).s.roll>.12);assert.ok(drive('kala',t=>({throttle:1,turn:t>8?1:0}),11).s.roll<-.04)
})
test('B2332: the swell grows with the wind, never lifts a boat out of the drawn water, and is the same for everybody',()=>{
  assert.ok(swell(0)<.05&&swell(2)<=.21&&swell(9)===swell(2))
  assert.equal(seaAt(3,4,5,1,way),seaAt(3,4,5,1,way))
  for(const type of own){const {most}=drive(type,()=>({throttle:0}),40,2);assert.ok(most.y>.02&&most.y<.4,type+' '+most.y);assert.ok(most.roll<.3&&most.low>-.3,type+' rolls '+most.roll)}
})
test('B2332: a slow page or a jump elsewhere does not throw it about',()=>{
  for(const type of own){const {most}=drive(type,t=>({throttle:1,turn:Math.sin(t)}),20,2,1/8);assert.ok(most.pitch<.4&&most.roll<.6&&Number.isFinite(most.y),type+JSON.stringify(most))}
  const s=afloat();float(s,'rib',boats.rib,0,0,0,0,1/60,1,way);float(s,'rib',boats.rib,5000,0,0,0,1/60,1,way);assert.equal(s.v,0)
})
