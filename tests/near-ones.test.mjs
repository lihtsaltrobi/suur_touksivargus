// B1982: everybody within REACH of the camera or of the player is in the short lists, though they are looked for five times a second.
import test from 'node:test'
import assert from 'node:assert/strict'
import {nearOnes,REACH,KEEP} from '../public/near-ones-rules.js'

const one=(x,z)=>({actor:{position:{x,z},parent:{}}})
test('nobody within reach is ever missing, whoever moves',()=>{
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  const all={walkers:Array.from({length:240},()=>one(rnd()*900-450,rnd()*900-450)),cars:Array.from({length:80},()=>one(rnd()*900-450,rnd()*900-450))}
  const way=new Map([...all.walkers,...all.cars].map(o=>{const a=rnd()*6.3,v=(all.cars.includes(o)?38:8)*rnd();return [o,[Math.cos(a)*v,Math.sin(a)*v]]}))
  const find=nearOnes(),a={x:0,z:0},b={x:3,z:4};let asked=0,given=0
  for(let i=0,t=0;i<2500;i++,t+=.02){
    for(const [o,[u,v]] of way){const q=o.actor.position;q.x+=u*.02;q.z+=v*.02;if(Math.abs(q.x)>450)q.x=-q.x;if(Math.abs(q.z)>450)q.z=-q.z}
    b.x+=.5;if(b.x>300)b.x=-300
    // The camera follows, and is somewhere else after a cut.
    const far=i%700>600;a.x=far?-b.x:b.x-6;a.z=far?90:b.z+3
    const got=find(all,t,1,a,b)
    for(const k of ['walkers','cars']){
      asked+=all[k].length;given+=got[k].length
      for(const o of all[k]){
        const q=o.actor.position,near=u=>Math.abs(q.x-u.x)<REACH&&Math.abs(q.z-u.z)<REACH
        if((near(a)||near(b))&&Math.abs(q.x)<449-38*KEEP&&Math.abs(q.z)<449-38*KEEP)assert.ok(got[k].includes(o),k+' '+i)
      }
    }
  }
  assert.ok(given<asked*.12,given+' of '+asked)
})
test('those gone with their tile or taken away are out of it at once, and a new tile\'s are in',()=>{
  const find=nearOnes(),all={walkers:[one(1,1),one(2,2)],cars:[one(5,5)]},o={x:0,z:0}
  assert.equal(find(all,1,1,o,o).walkers.length,2)
  all.cars[0].actor.parent=null;assert.equal(find(all,1.02,1,o,o).cars.length,0)
  all.walkers=[one(3,3)];assert.equal(find(all,1.04,1,o,o).walkers.length,2)
  assert.deepEqual(find(all,1.04,2,o,o).walkers.map(q=>q.actor.position.x),[3])
  // Indoors far below and far away (road-art.js): their place says so.
  all.walkers[0].actor.position.x=5e5;assert.equal(find(all,1.06,2,o,o).walkers.length,0)
})
test('while the clock stands still only the places of the two that look count',()=>{
  const find=nearOnes(),all={walkers:[one(200,0)],cars:[]},a={x:0,z:0},b={x:0,z:0}
  assert.equal(find(all,5,1,a,b).walkers.length,0)
  a.x=180;assert.equal(find(all,5,1,a,b).walkers.length,1)
})
