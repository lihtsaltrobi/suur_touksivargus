// B1982: the squares a tile's build asks its houses and ways from (squares-rules.js) answer as the whole lists do.
import test from 'node:test'
import assert from 'node:assert/strict'
import {solidsBy,waysBy,ROUND,BESIDE} from '../public/squares-rules.js'
import {anyAt,distance,nearestEdge,solid} from '../public/shapes.js'
import {halfAt} from '../public/street-edge-rules.js'
import {rims} from '../public/car-parks-rules.js'

let seed=7
const rnd=()=>(seed=Math.imul(seed^seed>>>13,0x5bd1e995)+0x3c6ef372>>>0)/2**32,at=(w=150)=>(rnd()-.5)*2*w
const house=()=>{
  const x=at(),z=at(),a=rnd()*6,w=3+rnd()*20,d=3+rnd()*12,c=Math.cos(a),s=Math.sin(a)
  const line=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>[x+u*w/2*c+v*d/2*s,z-u*w/2*s+v*d/2*c]),X=line.map(p=>p[0]),Z=line.map(p=>p[1])
  return {line,h:9,minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z)}
}
const way=()=>{
  const line=[[at(),at()]];for(let i=0;i<1+rnd()*5;i++){const [x,z]=line.at(-1);line.push([x+at(40),z+at(40)])}
  const w={line,width:1.5+rnd()*14}
  if(rnd()<.3)w.flare=[{start:true,len:10,total:1e3,r:rnd()*3,l:rnd()*3}]
  return w
}
test('a point is clear of the houses by squares just when it is by the whole list',()=>{
  const list=[];let hits=0
  for(let n=0;n<4000;n++){
    if(n%25===0)list.push(rnd()<.7?house():solid(at(),at(),.2+rnd()*9,.2+rnd()*9,2,rnd()*6)) // it grows meanwhile
    const x=at(170),z=at(170),r=[0,.3,1.35,3,ROUND][n%5],want=anyAt(list,x,z,r)
    assert.equal(anyAt(solidsBy(list,x,z),x,z,r),want);hits+=want
  }
  assert.ok(hits>200&&hits<3000,String(hits))
})
test('the ways near a point are all found, in their order',()=>{
  const list=Array.from({length:120},way);let near=0,asked=0
  for(let n=0;n<4000;n++){
    const x=at(170),z=at(170),some=waysBy(list,x,z),want=list.filter(w=>distance(w.line,x,z)<=halfAt(w,x,z)+BESIDE)
    assert.deepEqual(some.filter(w=>want.includes(w)).map(w=>list.indexOf(w)),want.map(w=>list.indexOf(w)))
    near+=want.length;asked+=some.length
  }
  assert.ok(near>4000&&asked<near*2.5,near+' '+asked) // and not many more
})
test('the edge of the nearest way is as far as by the whole list',()=>{
  const list=Array.from({length:60},way)
  for(let n=0;n<3000;n++){
    const x=at(170),z=at(170),most=[60,30,5][n%3]
    assert.equal(nearestEdge(list,x,z,most),Math.min(most,...list.map(w=>distance(w.line,x,z,most)-w.width/2)))
  }
  assert.equal(nearestEdge([],0,0,60),60)
})
test('a list that was cut and filled again is looked through anew',()=>{
  const list=Array.from({length:30},(_,i)=>solid(i*20,0,2,2,3))
  assert.equal(anyAt(solidsBy(list,580,0),580,0,0),true)
  list.length=29;list.push(solid(900,0,2,2,3))
  assert.equal(anyAt(solidsBy(list,580,0),580,0,0),false)
  assert.equal(anyAt(solidsBy(list,900,0),900,0,0),true)
})
test('two car parks that meet have no kerb between them, asked by their boxes',()=>{
  const a=[[0,0],[20,0],[20,20],[0,20]],b=[[20,0],[40,0],[40,20],[20,20]],far=[[200,0],[220,0],[220,20],[200,20]]
  const alone=rims(a,[],[]),both=rims(a,[],[[...b,b[0]],far])
  assert.equal(alone.length,20);assert.equal(both.length,15)
  assert.ok(both.every(k=>k.x<19.9))
})
// B1982: the pieces of a line that cannot be nearest are passed over, with the same answer to the bit.
test('B1982 the distance to a line is that of its nearest piece, and nearer() says the same', async () => {
  const {distance,nearer}=await import('../public/shapes.js')
  let seed=7;const r=()=>(seed=(seed*48271)%2147483647)/2147483647
  const plain=(line,x,z)=>{let best=Infinity
    for(let i=1;i<line.length;i++){const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,(x-a-dx*f)**2+(z-b-dz*f)**2)}
    return Math.sqrt(best)}
  for(let i=0;i<20000;i++){
    const line=[[r()*300,r()*300]]
    for(let k=0;k<1+r()*20;k++){const [a,b]=line.at(-1);line.push(r()<.1?[a,b]:[a+(r()<.2?0:r()*30-15),b+(r()<.2?0:r()*30-15)])}
    const x=r()<.1?line[0][0]:r()*320-10,z=r()*320-10,far=r()*40,is=plain(line,x,z)
    assert.equal(distance(line,x,z),is)
    assert.equal(nearer(line,x,z,far),is<far)
    if(is<far)assert.equal(distance(line,x,z,far),is)
  }
})
