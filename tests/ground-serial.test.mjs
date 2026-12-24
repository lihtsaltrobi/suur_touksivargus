// B1837: who stands still asks for its height again only when its own tile has changed, and a way is only looked at
// again after a change by it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {serials,changedBy,tileKey,standing} from '../public/standing.js'

test('a new tile far ahead leaves the height of one that stands alone; its own tile does not',()=>{
  const count=serials(),x=140,z=-20;let asked=0,ground=1
  const stood=standing(()=>{asked++;return ground});let y=0
  const ask=()=>y=stood(count.of(x,z),x,z,y)
  ask();ask();const was=asked
  count.raise(300,0);count.raise(-300,300);ask();assert.equal(asked,was)
  ground=2;count.raise(0,0);assert.equal(ask(),2);assert.ok(asked>was)
  assert.equal(count.of(-149,149),count.of(149,-149),'one count for the whole tile')
  assert.equal(count.of(-151,0),0);assert.equal(count.of(299,-1),1)
})
test('the changes by a way are the ones found by trying every one against every end',()=>{
  let s=11;const r=()=>(s=s*16807%2147483647)/2147483647,seen={true:0,false:0}
  for(let n=0;n<3000;n++){
    const changes=Array.from({length:n%40},(_,i)=>[i+5,Math.round(r()*8-4)*300,Math.round(r()*8-4)*300])
    const legs=Array.from({length:1+n%5},()=>({from:[r()*2400-1200,r()*2400-1200],to:[r()*2400-1200,r()*2400-1200]})),since=40-Math.floor(r()*8)
    const plain=changes.some(([v,X,Z])=>v>since&&legs.some(({from,to})=>[from,to].some(([x,z])=>Math.abs(x-X)<270&&Math.abs(z-Z)<270)))
    assert.equal(changedBy(changes,since,legs),plain);seen[plain]++
  }
  assert.ok(seen.true>100&&seen.false>100)
})
test('a tile has the name its list knows it by',()=>{
  for(const [i,j] of [[0,0],[-0,-0],[3,-4],[-120,77],[1,-1],[0,65535-65536]])for(let k=0;k<2;k++)assert.equal(tileKey(i,j),[i,j].join(','))
})
