// B1837: who stands still asks for its height again only when its own tile has changed, and a way is only looked at
// again after a change by it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {serials,changedBy,tileKey,standing,reachOf,inReach,groundOf} from '../public/standing.js'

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
test('B1982 a way is planned again whenever a new tile, or the one it takes the place of, has a house by it, and else seldom',()=>{
  let s=5,again=0,left=0;const r=()=>(s=s*16807%2147483647)/2147483647
  const house=(x,z)=>{
    const X=x+r()*340-170,Z=z+r()*340-170,w=.5+r()*30,d=.5+r()*30
    return r()<.5?{line:[[X,Z],[X+w,Z],[X+w,Z+d]],minX:X,maxX:X+w,minZ:Z,maxZ:Z+d,...r()<.1&&{key:'uks'}}:{x:X,z:Z,w,d,...r()<.1&&{key:'uks'}}
  }
  for(let n=0;n<3000;n++){
    const x=Math.round(r()*2-1)*300,z=Math.round(r()*2-1)*300,tile=()=>({x,z,solids:Array.from({length:r()*12|0},()=>house(x,z))}),old=tile(),now=tile()
    let [a,b]=[r()*300-150,r()*300-150]
    const legs=Array.from({length:1+n%5},()=>{const from=[a,b];a+=r()*80-40;b+=r()*80-40;return {from,to:[a,b],width:3+r()*9}}),reach=reachOf(legs)
    const near=[old,now].some(t=>t.solids.some(q=>inReach(q,reach))),own=reach[0]<=x+150&&reach[1]>=x-150&&reach[2]<=z+150&&reach[3]>=z-150
    const said=changedBy([[1,x,z,groundOf(now,groundOf(old))]],0,legs),was=changedBy([[1,x,z]],0,legs)
    if(near||own)assert.equal(said,was)
    if(said)assert.ok(was)
    if(was)said?again++:left++
  }
  assert.ok(left>500&&again>300,left+' ways left as they are, '+again+' planned again')
})
test('a tile has the name its list knows it by',()=>{
  for(const [i,j] of [[0,0],[-0,-0],[3,-4],[-120,77],[1,-1],[0,65535-65536]])for(let k=0;k<2;k++)assert.equal(tileKey(i,j),[i,j].join(','))
})
