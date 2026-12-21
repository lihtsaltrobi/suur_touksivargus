import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {boats,craft,stepBoat,afloat,openSea,onIsland,aegna,landings,landingNear,validBoat,zoomFov,ride,surface,quay,quayFloors,underPier,mooredBeside,aegnaPier,aegnaFloors,standAt} from '../public/boat-rules.js'

const sea=()=>true
const run=(b,input,seconds,water=sea)=>{const seen=[];for(let i=0;i<seconds*60;i++){const e=stepBoat(b,input,1/60,water);if(e)seen.push(e)}return seen}

test('the jaht is faster than the kalapaat, both reach their top speed going north',()=>{
  const k=craft('kala',{x:0,z:-12000,a:0}),j=craft('jaht',{x:0,z:-12000,a:0})
  run(k,{throttle:1},20);run(j,{throttle:1},20)
  assert.ok(Math.abs(k.speed-boats.kala.speed)<.01&&Math.abs(j.speed-boats.jaht.speed)<.01,k.speed+' '+j.speed)
  assert.ok(j.z<k.z&&k.z< -12000,'heading 0 sails north (-z)')
  assert.ok(Math.abs(k.x)<1e-9&&Math.abs(j.x)<1e-9)
})

test('throttle off slows the boat, S backs up slowly, A turns left only while moving',()=>{
  const b=craft('kala',{x:0,z:-12000,a:0})
  run(b,{turn:1},2);assert.equal(b.a,0)
  run(b,{throttle:1},5);run(b,{},10);assert.equal(b.speed,0)
  run(b,{throttle:-1},10);assert.equal(b.speed,-boats.kala.back)
  const c=craft('jaht',{x:0,z:-12000,a:0});run(c,{throttle:1,turn:1},3)
  assert.ok(c.a>0&&c.x<0,'left turn bends toward -x')
})

test('a boat never sails onto land: the bow bounces off, the kalapaat keeps more way',()=>{
  const coast=(x,z)=>z<-100
  const k=craft('kala',{x:0,z:-130,a:Math.PI}),j=craft('jaht',{x:0,z:-130,a:Math.PI})
  const ek=run(k,{throttle:1},10,coast),ej=run(j,{throttle:1},10,coast)
  assert.ok(ek.includes('bump')&&ej.includes('bump'))
  for(const b of [k,j])assert.ok(afloat(b.type,b.x,b.z,b.a,coast),b.type+' stayed afloat at z '+b.z)
  // One hard bump from full speed: the sturdy fishing boat bounces back, the yacht stops dead.
  const a=Object.assign(craft('kala',{x:0,z:-105,a:Math.PI}),{speed:10}),y=Object.assign(craft('jaht',{x:0,z:-106,a:Math.PI}),{speed:10})
  stepBoat(a,{},.5,coast);stepBoat(y,{},.5,coast)
  assert.ok(a.speed<0&&y.speed===0)
})

test('open sea lies north of the coast data and around Aegna, the island itself is dry',()=>{
  assert.equal(openSea(0,-12000),true)
  assert.equal(openSea(0,-9000),false,'the coast data covers this')
  assert.equal(openSea(5000,-12000),false,'Viimsi side')
  assert.equal(onIsland(aegna.x,aegna.z),true)
  assert.equal(openSea(aegna.x,aegna.z),false)
  assert.equal(openSea(aegna.x,aegna.z+1100),true)
  assert.ok(Math.hypot(aegna.x,aegna.z)>14000&&Math.hypot(aegna.x,aegna.z)<17000,'about 15 km north of the office')
})

test('Aegna landings: berth in open water, step-off on dry island, found only near the berth',()=>{
  for(const l of landings.filter(l=>l.id!=='linnahall')){
    assert.ok(afloat('jaht',l.boat.x,l.boat.z,l.boat.a,openSea)&&afloat('kala',l.boat.x,l.boat.z,l.boat.a,openSea),l.id+' berth afloat')
    assert.ok(onIsland(l.step.x,l.step.z),l.id+' step on land')
    assert.equal(landingNear({x:l.boat.x+5,z:l.boat.z}).id,l.id)
  }
  assert.equal(landingNear({x:0,z:-12000}),null)
  // Sailing to the pier from the south ends beside it, never on it.
  const b=craft('jaht',{x:landings[1].boat.x,z:landings[1].boat.z+200,a:0})
  run(b,{throttle:.3},40,openSea)
  assert.ok(afloat('jaht',b.x,b.z,b.a,openSea))
})

test('boat snapshots and binocular zoom',()=>{
  assert.equal(validBoat('jaht'),'jaht');assert.equal(validBoat('kala'),'kala')
  assert.equal(validBoat('toString'),undefined);assert.equal(validBoat(1),undefined)
  assert.equal(zoomFov(60),10)
})

// B1658: the Linnahall pier and its two boats stood 15 m over the sea. B889 wrote their heights over the game's 0
// while all ground lay at 0; B1012 put 0 at the office's street (streets.js datum) and the sea went down with it.
const datum=+readFileSync(new URL('../public/streets.js',import.meta.url),'utf8').match(/export const datum=([\d.]+)/)[1]
test('B1658: the Linnahall pier deck and its moored boats lie just over the sea, with or without the ground heights',()=>{
  for(const bed of [-datum,0]){
    const ground=()=>bed,sea=bed+surface,[deck,way]=quayFloors(ground)
    const top=deck.roofAt(quay.pier.x,quay.pier.z)
    assert.ok(top-sea>.5&&top-sea<1.2,`pier deck ${(top-sea).toFixed(2)} m over the sea (bed ${bed})`)
    // The gangway starts on the shore at the step-off point and rises gently onto the deck.
    const g=quay.gangway,foot=way.roofAt(g.x0,g.z)
    assert.ok(Math.abs(foot-bed)<.1,'gangway foot on the shore')
    assert.equal(way.roofAt(g.x1,g.z),top)
    assert.ok((top-foot)/(g.x1-g.x0)<1/6,'a gentle slope')
    assert.ok(Math.abs(landings[0].step.x-g.x0)<1.5&&Math.abs(landings[0].step.z-g.z)<1.5,'the gangway starts at the step-off point')
    assert.ok(g.x1>=quay.pier.x-quay.pier.w/2,'the gangway reaches the pier')
    // A boat's deck floats a little over the surface, moored or sailing.
    assert.ok(ride-surface>0&&ride-surface<.3)
  }
})
test('B1658: on the pier beside a moored boat one finds it; the boats lie afloat clear of the pier, which stops a boat',()=>{
  const sea=(x,z)=>x>1447.5&&!underPier(x,z,.2)
  for(const m of quay.moored){
    assert.equal(mooredBeside(quay.pier.x+1,m.z)?.type,m.type)
    assert.ok(afloat(m.type,m.x,m.z,m.a,sea),m.type+' afloat at its berth')
  }
  assert.equal(mooredBeside(1442,-1160),null,'not from the shore')
  const b=craft('kala',{x:1460,z:-1170,a:Math.PI/2})
  assert.ok(run(b,{throttle:1},6,sea).includes('bump'),'a boat bumps into the pier')
  assert.ok(b.x>quay.pier.x+quay.pier.w/2)
})
test('B1658: boats.js seats the quay on the ground under it, never at a fixed height',()=>{
  const src=readFileSync(new URL('../public/boats.js',import.meta.url),'utf8'),marina=src.slice(src.indexOf('function buildMarina'),src.indexOf('\n}\n',src.indexOf('function buildMarina')))
  for(const part of ['pier.position.y=ground(','o.position.y=ground(m.x,m.z)+ride','way.position.y=shore'])assert.ok(marina.includes(part),part)
  assert.ok(/y:floor\(b\.x,b\.z\)\+ride|groundOr\(b\.x,b\.z,bed\(\)\)\+ride/.test(src),'a sailing boat rides the same height over the ground')
})
test('B1658: Aegna pier: the deck lies just over the sea, the ramp starts on the shore, the step-off point stands on the deck',()=>{
  for(const bed of [-datum,0]){
    const shoreUp=1.5,ground=(x,z)=>z<aegnaPier.z0+2?bed+shoreUp:bed,[deck,ramp]=aegnaFloors(ground)
    const top=deck.roofAt(aegnaPier.x,aegnaPier.z1-1)
    assert.ok(top-(bed+surface)>.5&&top-(bed+surface)<1.2,'deck over the sea')
    assert.ok(Math.abs(ramp.roofAt(aegnaPier.x,aegnaPier.z0)-(bed+shoreUp))<.1,'ramp foot on the shore')
    assert.equal(ramp.roofAt(aegnaPier.x,aegnaPier.z0+aegnaPier.ramp),top)
    const l=landings.find(l=>l.id==='aegna')
    assert.equal(standAt(l.step.x,l.step.z,ground),top,'one steps off onto the deck, not under it')
    assert.equal(standAt(l.step.x+20,l.step.z,ground),bed,'off the pier the ground')
    assert.equal(standAt(landings[0].step.x,landings[0].step.z,()=>bed),bed+.05,'the Linnahall step-off point is the gangway foot')
  }
})
