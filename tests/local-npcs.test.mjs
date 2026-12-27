// B1504: shady types join the targets of shots, blows and cars through local-npcs.js until they are down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {locals,standing} from '../public/local-npcs.js'

test('a local person stands among the targets until hit, hidden or down',()=>{
  const o={actor:{visible:true,position:{x:0,y:0,z:0}},name:'Tõnu',hit(){o.down=true}}
  locals.add(o)
  assert.deepEqual(standing(),[o])
  o.hit('shot');assert.deepEqual(standing(),[])
  o.down=false;o.actor.visible=false;assert.deepEqual(standing(),[])
  locals.delete(o)
})

test('B1982: whoever is far is not asked in every picture, and nobody near is missed',()=>{
  let asked=0
  const at=(x,z)=>{const q={x,z};const o={q,down:false,name:'',away:(u,v,r)=>{asked++;return Math.abs(q.x-u)>r||Math.abs(q.z-v)>r},actor:{visible:true,position:q}};locals.add(o);return o}
  const near=at(5,5),far=[];for(let i=0;i<200;i++)far.push(at(500+i,0))
  assert.deepEqual(standing(0,0,9),[near]);assert.ok(asked>=201)
  asked=0;assert.deepEqual(standing(0,0,9),[near]);assert.ok(asked<=2,'only the near one again: '+asked)
  // One that goes and one that comes count at once, a hit too.
  const late=at(2,2);assert.deepEqual(standing(0,0,9),[near,late])
  near.down=true;assert.deepEqual(standing(0,0,9),[late]);locals.delete(late);assert.deepEqual(standing(0,0,9),[])
  // Somebody asks from elsewhere, or of all of them.
  assert.equal(standing(500,0,9).length,10);assert.equal(standing().length,200)
  // One goes and another comes: as many as before.
  const one=at(1,1);standing(0,0,9);locals.delete(one);const two=at(3,3)
  assert.ok(!standing(0,0,9).includes(one));for(const o of [near,two,...far])locals.delete(o)
})
