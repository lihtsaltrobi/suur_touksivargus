// B1122 (M040): what stands between the camera and the player turns see-through and back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {faded,fadeTime,every,cap,hold,aims,looks,blocks,touches,sizeOf,step,opacity,wanted,due,margin,partReach,unitReach,wideOf,clear} from '../public/see-through-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1122 a faded thing keeps about a third of its colour and gets there in 0.15 s, eased', () => {
  assert.ok(faded>=.25&&faded<=.35)
  assert.equal(fadeTime,.15)
  assert.equal(opacity(0),1);assert.equal(+opacity(1).toFixed(6),faded)
  assert.ok(opacity(.1)>.97&&opacity(.9)<faded+.03)
  for(let k=0;k<1;k+=.1)assert.ok(opacity(k+.1)<=opacity(k))
})

test('B1122 the fade goes by time, not frames: 60 fps and 8 fps end up in the same place', () => {
  let fast=0,slow=0
  for(let i=0;i<6;i++)fast=step(fast,true,1/60)
  assert.ok(Math.abs(fast-.1/fadeTime)<1e-9)
  slow=step(0,true,.1)
  assert.ok(Math.abs(fast-slow)<1e-9)
  assert.equal(step(.9,true,1),1);assert.equal(step(.1,false,1),0)
  // A frame of seconds does not jump past the end or go backwards.
  assert.equal(step(0,true,10),1);assert.equal(step(1,false,10),0)
})

test('B1122 a cleared view keeps things faded for a moment, so a low frame rate does not blink them', () => {
  assert.equal(wanted(0,0),true)
  assert.equal(wanted(.05,1),true)
  assert.equal(wanted(.1,5),true)   // seen 0.1 s ago: too soon
  assert.equal(wanted(1,1),true)    // missed one look only (one frame at 1 fps)
  assert.equal(wanted(hold,2),false)
  assert.ok(hold>=fadeTime)
})

test('B1122 looks at most every 50 ms and at most 24 meshes at a time', () => {
  assert.equal(due(0,.016),false);assert.equal(due(.04,.016),true)
  assert.equal(due(0,.5),true)  // at 2 fps every frame
  assert.ok(every<=.05&&cap<=24)
})

test('B1122 rays to head, chest and hips on foot, to roof and middle in a vehicle (higher in a lorry)', () => {
  assert.deepEqual(aims(''),[1.62,1.15,.6])
  const car=aims('Car'),lorry=aims('Truck',3.4)
  assert.equal(car.length,2);assert.ok(lorry[0]>car[0])
  const out=[];assert.equal(aims('',0,out),out)  // no new array each look
})

test('B1122 only what is in front of the player counts: not the ride, the bench or a thing beyond', () => {
  assert.equal(blocks(2,5,''),true)
  assert.equal(blocks(4.7,5,''),false)
  assert.equal(blocks(5.5,5,''),false)
  assert.equal(blocks(-.1,5,''),false)
  assert.ok(margin('Car')>margin(''))
  assert.equal(blocks(4,5,'Car'),false)
})

test('B1122 nothing to look through in first person, as a passenger, from the drone or through binoculars', () => {
  assert.equal(looks({}),true)
  for(const k of ['near','passenger','drone','bino'])assert.equal(looks({[k]:true}),false)
})

test('B1122 a sphere touches the sight line or not; houses and ground are too big to fade', () => {
  assert.equal(touches(0,1,0,0,1,10,0,1,5,.2),true)
  assert.equal(touches(0,1,0,0,1,10,2,1,5,.2),false)
  assert.equal(touches(0,1,0,0,1,10,.5,1,5,.2),true)  // within the widened line
  assert.equal(touches(0,1,0,0,1,10,0,1,12,.5),false) // past the player
  assert.equal(touches(0,1,0,0,1,0,0,1,0,.1),true)    // no length: the point itself
  assert.equal(sizeOf(3),'unit');assert.equal(sizeOf(40),'open')
  assert.ok(partReach<unitReach)
})

test('B1122 the game looks through what is in the way, locally, with reused materials and stand-ins', () => {
  const src=read('see-through.js')
  assert.match(read('features.js'),/import '\.\/see-through\.js'/)
  assert.doesNotMatch(src,/net\.(change|send)|w\.send/)
  assert.match(src,/spare\.get\(mat\)/)       // see-through copies are reused
  assert.match(src,/InstancedMesh/)           // one instance gets a stand-in
  assert.match(src,/onFrame\(600/)            // after every camera move (camera-blend.js at 595)
})

test('B1982 what is passed by on its place alone would have been clear of every ray, also after it has grown', () => {
  let seed=7,passed=0,met=0;const r=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<20000;i++){
    const eye=[r(-5,5),r(1,6),r(-5,5)],long=r(1,9),way=[r(-1,1),r(-.4,.4),r(-1,1)],l=Math.hypot(...way),end=eye.map((v,j)=>v+way[j]/l*long)
    // A sphere at c in its own measure, at a scale and a turn, in a thing placed at o; measured at another scale.
    const c=[r(-3,3),r(-1,4),r(-3,3)],own=r(.1,5),was=r(.001,2),k=was*r(.3,2),o=[r(-25,25),r(-3,3),r(-25,25)],a=r(0,7),s=Math.sin(a),q=Math.cos(a)
    const at=[o[0]+k*(q*c[0]+s*c[2]),o[1]+k*c[1],o[2]+k*(q*c[2]-s*c[0])]
    const hit=touches(...eye,...end,...at,own*k)
    if(hit)met++
    if(clear(o[0]-eye[0],o[1]-eye[1],o[2]-eye[2],wideOf(Math.hypot(...c)+own,was),long)){passed++;assert.equal(hit,false,'number '+i)}
  }
  assert.ok(passed>6000&&met>500,passed+' '+met)
})
