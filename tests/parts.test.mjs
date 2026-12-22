import test from 'node:test'
import assert from 'node:assert/strict'
import {detailRange,start,follow,steered,roll,blurred,wipe,sweep,stroke,most} from '../public/parts-rules.js'
import {T,vehicle,dispose} from '../public/art.js'
import {split} from '../public/pieces.js'
import '../public/patrol.js'

test('B1343: screen resolution and zoom control the distance for animating vehicle parts',()=>{
  const normal=detailRange(590,59)
  assert.ok(normal>36&&normal<37)
  assert.ok(detailRange(590,38)>normal)
  assert.ok(detailRange(420,59)<normal)
  assert.equal(detailRange(180,75),22)
  assert.equal(detailRange(2160,15),72)
})

test('wheels follow the road covered, forwards and backwards, and point into the bend',()=>{
  for(const way of [1,-1]){
    // A left bend of radius 12 m at 6 m/s: the nose's angle grows going forwards and shrinks in reverse.
    let a=0,x=0,z=0;const s=start(0,0,0),dt=1/60;let far=0
    for(let i=0;i<120;i++){a+=way*6/12*dt;x-=way*6*dt*Math.sin(a);z-=way*6*dt*Math.cos(a);follow(s,x,z,a,dt,2.7);far+=s.moved}
    assert.ok(Math.abs(far-way*12)<.2,String(far));assert.ok(Math.abs(s.turn-Math.atan(2.7/12))<.01,String(s.turn))
    const kept=s.turn;follow(s,x,z,a,dt,2.7);assert.equal(s.turn,kept)
    follow(s,x+400,z,a,dt,2.7);assert.equal(s.moved,0)
  }
})
test('the own wheel gives full lock when parking and little at speed',()=>{
  assert.equal(steered(1,0,.6),most);assert.ok(steered(-1,30,.6)>-.2&&steered(-1,30,.6)<0);assert.equal(steered(0,10,.6),0)
})
test('spokes never seem to run backwards',()=>{
  const gap=Math.PI/5
  for(const v of [.1,3,9,30,50])assert.ok(roll(v/30,.35,gap)<gap/2&&roll(v/30,.35,gap)>0)
  assert.ok(!blurred(1,.35,gap)&&blurred(20,.35,gap)&&blurred(-20,.35,gap))
})
test('wipers start with the rain, pause, and finish the stroke when it ends',()=>{
  assert.equal(wipe(0,0,.1),0);assert.equal(sweep(0),0);assert.ok(sweep(stroke/2)>1.4);assert.ok(sweep(stroke-.001)<.01&&sweep(.9)===0)
  let phase=0,rounds=0;for(let i=0;i<600;i++){const next=wipe(phase,.8,1/60);if(next<phase)rounds++;phase=next;assert.ok(phase>=0&&phase<1)}
  assert.ok(rounds>=8&&rounds<=9,String(rounds))
  phase=.3;let seen=0;for(let i=0;i<600;i++){const next=wipe(phase,0,1/60);assert.ok(next===0||next>phase);phase=next;if(sweep(phase)>1)seen++}
  assert.equal(phase,0);assert.ok(seen>0)
})
test('a model comes apart into its body and moving pieces and nothing is lost',()=>{
  const root=new T.Group()
  for(const [type,body,wheels,wipers] of [['Car','Car',4,2],['Sport','Sport',4,2],['Coupe','Coupe',4,2],['Crossover','Crossover',4,2],['Pemm','Pemm',4,2],['Laada','Laada',4,2],['Aiksamm','Aiksamm',4,2],['Aukude','Aukude',4,2],['Toidujota','Toidujota',4,2],['Tosla','Tosla',4,2],['Hiiluks','Hiiluks',4,2],['Fantoom','Fantoom',4,2],['SUV','SUV',4,2],['Estate','Estate',4,2],['Van','Van',4,2],['Moto','Moto',2,0],['Car','Patrol',4,2],['Van','PatrolVan',4,2]]){
    const o=vehicle(root,type,undefined,0,0,body),geo=o.children[0].geometry,cut=split(geo),count=k=>cut.pieces.filter(q=>q.kind===k).length
    assert.deepEqual([count('wheel'),count('wiper')],[wheels,wipers],body)
    const away=geo.userData.pieces.filter(q=>q.kind==='stand').reduce((n,q)=>n+q.count,0) // B1822: the motorbike's side stand, folded while it is ridden
    assert.equal(away+cut.rest.attributes.position.count+cut.pieces.reduce((n,q)=>n+q.geometry.attributes.position.count,0),geo.attributes.position.count)
    assert.equal(split(geo),cut)
    for(const q of cut.pieces.filter(q=>q.kind==='wheel')){
      q.geometry.computeBoundingSphere();assert.ok(q.geometry.boundingSphere.center.length()<.08,body+' wheel turns about its own centre')
      const low=new T.Vector3(0,-q.radius,0).applyMatrix4(q.matrix);assert.ok(Math.abs(low.y)<.02,body+' wheel stands on the road')
    }
    dispose(o)
  }
})
