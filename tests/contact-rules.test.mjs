// B1284 (M228), B1212 (M147): contact shadows and how things meet the ground (public/contact-rules.js, the pads of
// public/contact-pads-rules.js) and their wiring.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {KINDS,FADE,DAY_END,LIGHT,lightOf,profile,glsl,lampNear,nearestLamp,vehicleShape,tierOf,LOW,plinthOf,PLINTH,
  skirtBottom,footprintSamples,levelOn,benchFeet,shelterFeet,CREASE,crease} from '../public/contact-rules.js'
import {PADS,padsOf,padShape,padColour,padLamp,TREES} from '../public/contact-pads-rules.js'
import {things,hulls} from '../public/thing-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {daylightAt} from '../public/clock.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const noon=lightOf({day:daylightAt(780)}),dusk=lightOf({day:daylightAt(1260)}),night=lightOf({day:daylightAt(60)})

test('by day sharp and dark, at dusk wider and softer, at night only a faint darkening', () => {
  assert.ok(noon.strength>.95&&noon.soft<.05,'noon: full strength, a tight edge')
  assert.ok(dusk.strength<noon.strength&&dusk.strength>night.strength,'dusk between day and night')
  assert.ok(dusk.soft>.8,'dusk: soft')
  assert.ok(Math.abs(night.strength-LIGHT.night)<1e-9&&night.soft===1,'night: the faint ambient darkening')
  // Wider at dusk: the fade reaches further out before it is gone.
  const reach=l=>{let r=0;while(r<1&&profile(r,l.soft)>.02)r+=.01;return r}
  assert.ok(reach(dusk)>reach(noon)+.2,'dusk reaches further')
  assert.ok(profile(.3,noon.soft)<profile(.3,dusk.soft)||profile(.1,noon.soft)>=.99,'day: dark right at the foot')
  // The strength never rises as the light goes.
  let last=2
  for(let m=1200;m<=1340;m+=10){const s=lightOf({day:daylightAt(m)}).strength;assert.ok(s<=last+1e-9);last=s}
})
test('a cloud cover softens the sun\'s contact shadow; lit lamps add a little only at night', () => {
  const grey=lightOf({day:1,cloud:1})
  assert.ok(grey.soft>noon.soft+.5&&grey.strength<noon.strength)
  assert.equal(lightOf({day:1,lamps:1}).lamp,0,'no lamp boost by day')
  const lit=lightOf({day:0,lamps:1});assert.ok(lit.lamp>.15&&lit.lamp<=LIGHT.lamp)
  assert.equal(lightOf({day:0,lamps:0}).lamp,0,'lamps off')
  assert.equal(lampNear(0),1);assert.equal(lampNear(20),0);assert.ok(lampNear(5)>0&&lampNear(5)<1)
  assert.equal(nearestLamp([[3,5,4],[10,5,0]],0,0),5);assert.equal(nearestLamp([],0,0),Infinity)
})
test('the profile: full at the foot, gone by DAY_END by day and only at the end at dusk; the shader has the same', () => {
  assert.equal(profile(0,0),1);assert.equal(profile(0,1),1)
  assert.equal(profile(DAY_END,0),0);assert.ok(profile(DAY_END,1)>.2);assert.equal(profile(1,1),0)
  for(const s of [0,.5,1])for(let r=0;r<1;r+=.05)assert.ok(profile(r,s)>=profile(r+.05,s)-1e-12,'never darker further out')
  assert.ok(glsl.includes('float contactProfile(float r,float soft)')&&glsl.includes(DAY_END.toFixed(3)))
})
test('every standing thing of the street has a contact shadow; tyres darker than the body\'s shade', () => {
  for(const [k,q] of Object.entries(things))if(!q.loose)assert.ok(KINDS[k]?.dark>0,k)
  for(const k of ['tree','person','body','wheel'])assert.ok(KINDS[k].dark>0&&KINDS[k].dark<=.75,k)
  assert.ok(KINDS.wheel.dark>KINDS.body.dark)
})
test('a vehicle\'s quad covers its body and its wheels; a tram stands on two bogies', () => {
  for(const type of ['Car','SUV','Van','Truck']){
    const s=vehicleShape(hulls[type].size,wheelSpots[type])
    assert.equal(s.wheels.length,4)
    for(const [u,v] of s.wheels)assert.ok(Math.abs(u)<s.hw&&Math.abs(v)<s.hl,type)
    assert.ok(s.hw>s.w&&s.hl>s.l)
  }
  const tram=vehicleShape([2.4,9.6],null)
  assert.ok(tram.wheels.every(([u,v])=>Math.abs(Math.abs(v)-3.2)<1e-6&&Math.abs(u)<1.2))
})
test('weaker devices keep only the cheap blobs', () => {
  const full=tierOf(0),low=tierOf(LOW)
  assert.ok(full.wheels&&full.ring&&full.crease&&full.parked&&!full.low)
  assert.ok(low.low&&!low.wheels&&!low.ring&&!low.crease&&!low.parked)
  assert.ok(low.range<full.range&&low.most<full.most)
  assert.deepEqual(tierOf(LOW+2),low);assert.deepEqual(tierOf(LOW-1),full)
})
test('a house on a slope stands on its uphill side with a plinth down to its lowest ground', () => {
  const flat=plinthOf([3,3,3,3]);assert.equal(flat.base,3);assert.equal(flat.need,false)
  const gentle=plinthOf([10,10.4,10.8,10.2]);assert.equal(gentle.base,10.8);assert.ok(gentle.need);assert.ok(Math.abs(gentle.drop-.8)<1e-9)
  const steep=plinthOf([0,5,2]);assert.equal(steep.base,PLINTH.cap,'past the cap the uphill side is dug in');assert.equal(steep.low,0)
  assert.equal(plinthOf([]).need,false);assert.equal(plinthOf([NaN,2]).base,2)
  assert.ok(skirtBottom(10.8,10)<10-PLINTH.below+1e-9,'the skirt goes below the lowest ground')
  assert.equal(skirtBottom(5,5),5-PLINTH.deep,'as deep as before on flat ground')
  assert.ok(skirtBottom(10,1)<1,'and further down past a drop of more than the old 4 m')
  const s=footprintSamples([[0,0],[20,0],[20,5],[0,5]])
  assert.equal(s.length,4+2+0+2+0,'corners and every 8 m along a long wall')
  assert.ok(s.some(([x,z])=>z===0&&x>0&&x<20))
})
test('a bench or a shelter on a slope stands level, its lower feet reaching down', () => {
  const {y,drops}=levelOn([1,1.1,1.05,.9]);assert.equal(y,1.1);assert.deepEqual(drops.map(d=>+d.toFixed(3)),[.1,0,.05,.2])
  assert.deepEqual(levelOn([2,2,2,2]).drops,[0,0,0,0])
  assert.equal(benchFeet.length,4);assert.equal(shelterFeet.length,4)
})
test('the crease is darkest right in the corner and gone a hand\'s width out', () => {
  assert.equal(crease(0,CREASE.wall),CREASE.dark);assert.equal(crease(CREASE.wall,CREASE.wall),0)
  assert.ok(crease(CREASE.kerb/2,CREASE.kerb)>0&&crease(CREASE.kerb/2,CREASE.kerb)<CREASE.dark)
  assert.ok(CREASE.wall<.3&&CREASE.kerb<.2,'tight, under the grime band (B1243)')
})
test('pads round the street trees\' trunks; a round pad is marked for its foot ring', () => {
  const pads=padsOf([{kind:'bench',solids:[{x:5,z:5,w:.62,d:1.9}]}],[],[[0,0,1],[4,0,2]])
  assert.equal(pads.length,3);assert.ok(pads[1].round&&pads[2].round&&pads[2].w>pads[1].w)
  assert.equal(pads[1].dark,PADS.dark.tree);assert.equal(padsOf([],[],Array(TREES.most+50).fill([0,0,1])).length,TREES.most)
  const {points}=padShape(pads[1])
  assert.ok(points.some(q=>q[3]===0&&q[2]===q[4])&&points.some(q=>q[3]===1&&q[2]===0))
  const far=Math.max(...points.map(([x,z])=>Math.hypot(x,z)));assert.ok(Math.abs(far-(pads[1].w/2+FADE))<1e-9)
  assert.ok(padColour(points[0],1,true)[2]<0&&padColour(points[0],1,false)[2]>0)
  assert.equal(padLamp({x:0,z:0},[[1,5,0]]),1);assert.equal(padLamp({x:0,z:0},[]),0)
})
test('every pad\'s triangles face up, so the renderer does not cull them as back faces', () => {
  for(const p of [...padsOf([{kind:'bench',solids:[{x:5,z:5,w:.62,d:1.9,a:.7}]},{kind:'lamp',solids:[{x:1,z:2,w:.24,d:.24}]}],[[3,3,.12]],[[0,0,1]])]){
    const {points,faces}=padShape(p)
    for(let k=0;k<faces.length;k+=3){
      const [a,b,c]=[faces[k],faces[k+1],faces[k+2]].map(i=>points[i])
      // y of (b-a)×(c-a) with x east, z south: three.js's front face is counter-clockwise, so it must point up.
      assert.ok((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0)
    }
  }
})
test('wired: the moving shadows load, the houses and benches use the rules, the creases are in the shaders', () => {
  assert.ok(read('features.js').includes("import './contact.js'"))
  const c=read('contact.js')
  assert.ok(c.includes('tierOf(state.level??level())')&&c.includes('new T.InstancedMesh(')&&c.includes('lightOf({day'))
  assert.ok(c.includes('creaseOn.value=on&&tier.crease'))
  assert.ok(read('house-job-rules.js').includes('plinthOf(footprintSamples(line)'))
  assert.ok(read('facade-walls.js').includes('skirtBottom(y,'))
  assert.ok(read('grime.js').includes('CREASE.wall')&&read('winter.js').includes('CREASE.kerb'))
  assert.ok(read('verges.js').includes('levelOn(')&&read('buses.js').includes('shelterFeet.forEach'))
  assert.ok(read('grove.js').includes('userData.trunks'))
  assert.ok(read('contact-pads.js').includes('fogFactor')&&read('contact-pads.js').includes('uContactOn'))
})
