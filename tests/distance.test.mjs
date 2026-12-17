import test from 'node:test'
import assert from 'node:assert/strict'
import {distance} from '../public/city.js'
import {growVerge,vergeDetails} from '../public/verges.js'

test('a limit only skips lines that are further away than it',()=>{
  let s=11;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<4000;i++){
    const line=Array.from({length:2+Math.floor(r()*6)},()=>[r()*300-150,r()*300-150]),x=r()*400-200,z=r()*400-200,limit=.5+r()*20
    const full=distance(line,x,z),quick=distance(line,x,z,limit)
    assert.equal(quick<limit,full<limit);if(quick!==Infinity)assert.equal(quick,full)
  }
})
test('a verge built in pieces is the same as one built at once',()=>{
  const tile=()=>({x:0,z:0,g:{add(){}},details:[['wire',40,40,40,44]],solids:[],ways:[],rails:[],props:[],height:()=>0})
  const a=tile(),b=tile();vergeDetails(a,[],()=>false,distance,()=>true);let steps=0;for(const _ of growVerge(b,[],()=>false,distance,()=>true))steps++
  assert.ok(steps>0);assert.deepEqual([a.greens,a.furniture,a.schools],[b.greens,b.furniture,b.schools])
})
