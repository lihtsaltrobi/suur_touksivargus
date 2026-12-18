// B1611: every machine sounds like itself: the engine built from its firing pulses (engine-voices-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {kinds,types,voiceOf,kindOf,rpmAt,cycleHz,firingHz,pulses,cycle,series,wave,unevenness,layers,floorOf,knockFloor} from '../public/engine-voices-rules.js'
import {vehicles} from '../public/motion.js'
import {voice} from '../public/passing-rules.js'
import {update,status,forceEngine,engineVoice} from '../public/sound.js'

const near=(a,b,e=1e-9)=>Math.abs(a-b)<e

test('every vehicle type of the game (and the bus) maps to a kind', () => {
  for(const type of [...Object.keys(vehicles),'Bus']){
    assert.ok(types[type],type+' has a voice')
    assert.ok(kinds[kindOf(type)],type+' → '+kindOf(type))
  }
  assert.equal(kindOf('Sport'),'v8');assert.equal(kindOf('Car'),'i4');assert.equal(kindOf('SUV'),'diesel')
  assert.equal(kindOf('Truck'),'diesel');assert.equal(kindOf('Bus'),'diesel');assert.equal(kindOf('Tractor'),'diesel')
  assert.equal(kindOf('Moto'),'twostroke');assert.equal(kindOf('Quad'),'single');assert.equal(kindOf('Bolt'),'escooter')
  assert.equal(kindOf('Electric'),'electric');assert.equal(kindOf('Hover'),'i4','an unknown type sounds like a car')
})

test('the firing pitch is rpm/60 × cylinders/2 for a four-stroke, rpm/60 × cylinders for a two-stroke', () => {
  assert.ok(near(firingHz(voiceOf('Sport'),6000),400))
  assert.ok(near(firingHz(voiceOf('Car'),3000),100))
  assert.ok(near(firingHz(voiceOf('SUV'),1800),60))
  assert.ok(near(firingHz(voiceOf('Truck'),1500),75))
  assert.ok(near(firingHz(voiceOf('Tractor'),2000),50))
  assert.ok(near(firingHz(voiceOf('Wagon'),2400),100),'five cylinders')
  assert.ok(near(firingHz(voiceOf('Quad'),6000),50),'a four-stroke single fires every other turn')
  assert.ok(near(firingHz(voiceOf('Moto'),6000),100),'a two-stroke fires every turn')
  assert.ok(near(cycleHz(voiceOf('Sport'),6000),50)&&near(cycleHz(voiceOf('Moto'),6000),100))
  // Revs 0 to 1 are idle to the red line; each kind has its own range.
  for(const type in types){
    const v=voiceOf(type)
    if(v.electric)continue
    assert.equal(rpmAt(v,0),v.idleRpm);assert.equal(rpmAt(v,1),v.redline)
    assert.ok(v.idleRpm>=500&&v.redline>v.idleRpm*2.5,type)
  }
  // At idle the V8 and the diesel are deep, the two-stroke high; a lorry never revs like a car.
  const idle=t=>firingHz(voiceOf(t),rpmAt(voiceOf(t),0)),top=t=>firingHz(voiceOf(t),rpmAt(voiceOf(t),1))
  assert.ok(idle('Sport')>idle('Car')&&idle('SUV')<idle('Car'))
  assert.ok(top('Sport')>top('Car')&&top('Car')>top('SUV')&&top('SUV')>top('Truck')&&top('Truck')>top('Tractor'))
})

test('a cross-plane V8 fires unevenly (the burble), a straight four and six evenly, a diesel nearly so', () => {
  const v8=voiceOf('Sport'),gaps=pulses(v8).map((q,i,a)=>((a[(i+1)%a.length].at-q.at)%1+1)%1)
  assert.equal(gaps.length,8)
  assert.ok(Math.max(...gaps)-Math.min(...gaps)>.03,'bank to bank the pulses are not 90° apart: '+gaps.map(g=>g.toFixed(3)))
  assert.ok(new Set(pulses(v8).map(q=>q.amp)).size>1,'the banks are not equally loud')
  assert.ok(unevenness(v8)>.3,'V8 '+unevenness(v8))
  assert.ok(unevenness(voiceOf('Car'))<.01&&unevenness(voiceOf('Saloon'))<.01)
  assert.ok(unevenness(voiceOf('SUV'))<.15&&unevenness(voiceOf('SUV'))>unevenness(voiceOf('Car')))
  assert.ok(unevenness(v8)>3*unevenness(voiceOf('SUV')))
  // The wave of one cycle has energy at the firing harmonic.
  const {real,imag}=series(cycle(voiceOf('Car')),16),e=k=>real[k]**2+imag[k]**2
  assert.ok(e(4)>10*e(1)&&e(4)>10*e(3),'a four repeats at its firing pitch')
})

test('an electric motor has no firing pulse: a whine rising with the speed, the scooter higher and thinner', () => {
  for(const type of ['Electric','Bolt','Solo']){
    const v=voiceOf(type),still=layers(v,.1,.5),fast=layers(v,1,.5)
    assert.equal(firingHz(v,3000),0);assert.equal(cycleHz(v,3000),0)
    assert.ok(still.tone===0&&still.firing===0&&still.clatter.level===0&&still.intake.level===0&&still.turbo.level===0)
    assert.ok(fast.whine.hz>still.whine.hz&&fast.whine.level>0&&fast.inverter.hz>fast.whine.hz)
    assert.deepEqual(Array.from(wave(type).imag).slice(0,2),[0,1],'a whine is mostly its fundamental')
  }
  assert.ok(layers(voiceOf('Bolt'),.5,.5).whine.hz>layers(voiceOf('Electric'),.5,.5).whine.hz)
  assert.ok(kinds.escooter.inverter[0]>kinds.electric.inverter[0])
  // Pedals have no motor at all.
  assert.equal(layers(voiceOf('Bike'),.8,1).whine.level,0)
})

test('the layers follow revs and load: diesel knock at idle, intake with load, turbo only on lorries pulling', () => {
  const suv=voiceOf('SUV'),truck=voiceOf('Truck'),car=voiceOf('Car'),sport=voiceOf('Sport')
  assert.ok(layers(suv,0,0).clatter.level>layers(suv,1,0).clatter.level,'the knock is loudest at idle')
  assert.ok(layers(suv,0,0).clatter.level>.5&&layers(car,0,0).clatter.level===0&&layers(sport,0,0).clatter.level===0)
  assert.ok(near(layers(suv,.3,.5).clatter.rate,layers(suv,.3,.5).cycle),'the knock follows the pulses')
  assert.ok(layers(car,.5,1).intake.level>2*layers(car,.5,0).intake.level)
  assert.equal(layers(truck,.2,1).turbo.level,0);assert.equal(layers(truck,.9,0).turbo.level,0)
  assert.ok(layers(truck,.9,1).turbo.level>0&&layers(car,.9,1).turbo.level===0)
  assert.ok(layers(sport,.8,1).body.hz>layers(sport,0,1).body.hz)
  assert.ok(sport.body[0]<car.body[0]&&suv.body[0]<car.body[0],'the V8 and the diesel resonate deep')
  // The knock wave's floor (between the clicks) lies below zero and well under the clicks.
  const floor=knockFloor('SUV');assert.ok(floor>0&&floor<.4,'floor '+floor)
  assert.ok(near(floorOf({real:new Float32Array([0,0]),imag:new Float32Array([0,1])}),1,1e-6))
})

test('passing cars play a cheaper version of the same voice', () => {
  const sport=voice('Sport','Sport',20,10),bus=voice('Bus','bus',8,10),bolt=voice('Bolt','Bolt',6,10),tram=voice('','tram',8,10)
  assert.ok(sport.engine.kind==='v8'&&sport.engine.cycle>0&&near(sport.engine.firing,sport.engine.cycle*8)&&sport.engine.tone===1)
  assert.ok(bus.engine.kind==='diesel'&&bus.engine.type==='Bus'&&bus.engine.extra.wave==='knock'&&bus.engine.extra.level>0)
  assert.ok(bolt.engine.kind==='escooter'&&bolt.engine.tone===0&&bolt.engine.extra.wave==='whine'&&bolt.engine.extra.hz>100)
  assert.ok(tram.engine.level===0&&tram.engine.type==='')
})

test('through the sound module: the ride has its voice; the check can hold the revs', () => {
  const p={x:0,z:0,y:0,ride:'Sport',speed:0,gear:1,shift:0}
  forceEngine({revs:0,load:0});update(1/60,p,true)
  const idle=status().voice
  assert.ok(idle.kind==='v8'&&near(idle.firing,750/60*4),'idle '+idle.firing)
  forceEngine({revs:1,load:1});update(1/60,p,true)
  assert.ok(near(status().firing,7200/60*4))
  assert.equal(engineVoice().kind,'v8')
  forceEngine(null);update(1/60,{...p,ride:'Bolt',speed:5},true)
  assert.ok(status().voice.kind==='escooter'&&status().firing===0)
  update(1/60,{x:0,z:0,y:0,ride:''},true)
  assert.equal(status().voice,null);assert.equal(engineVoice(),null)
})
