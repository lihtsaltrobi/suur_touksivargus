import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {terrain,within} from '../public/streets.js'
import {pavement} from '../public/road-mesh.js'

function tile(x){
  const t={x,z:0,g:new T.Group(),
    grid:Array.from({length:289},(_,i)=>14.8+(Math.floor(i/17)+i%17)%2*12)}
  t.height=(u,v)=>terrain(t,u,v)
  return t
}

test('terrain uses the diagonal of the rendered triangles and shares tile edges',()=>{
  const a=tile(0),b=tile(300)
  assert.equal(a.height(0,0),0)
  for(let z=-150;z<=150;z+=2)assert.ok(Math.abs(a.height(150,z)-b.height(150,z))<1e-9)
  assert.equal(a.height(140.625,140.625),12)
  assert.equal(a.height(150,150),0)
})

test('every road triangle follows steep terrain even across tile boundaries',()=>{
  for(const t of [tile(0),tile(300)]){
    const road=pavement(t)
    road.add((d,s)=>[150+.8*d-.6*s,35+.6*d+.8*s],0,28,7)
    road.finish()
    const {geometry:g}=t.g.children[0]
    assert.ok(g.index.count>6)
    const p=g.attributes.position
    for(let i=0;i<g.index.count;i+=3){
      const center=new T.Vector3()
      for(let j=0;j<3;j++)center.add(new T.Vector3().fromBufferAttribute(p,g.index.getX(i+j)))
      center.multiplyScalar(1/3)
      assert.ok(Math.abs(center.x-t.x)<=150)
      const lift=center.y-t.height(center.x,center.z)
      assert.ok(lift>.06&&lift<.1,'lift '+lift)
    }
    let disposed=false
    g.addEventListener('dispose',()=>{disposed=true})
    dispose(t.g)
    assert.ok(disposed)
  }
})
// B1446: a street with pavements gets a 50 cm kerb on each side, just over the pavement, whose corners say how far
// from the road (4.05..4.55) and how far along the piece (metres from its start) they lie, for the stones and drains.
test('a street with pavements has kerbs that know across and along',()=>{
  const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0)};t.height=(u,v)=>terrain(t,u,v)
  const road=pavement(t)
  road.add((d,s)=>[d,-s],20,10,8)
  road.finish()
  const g=t.g.children[0].geometry,p=g.attributes.position,slush=g.attributes.slush,along=g.attributes.along
  const kerb=[...Array(p.count).keys()].filter(i=>slush.getX(i)>4&&slush.getX(i)<4.6)
  assert.ok(kerb.filter(i=>p.getY(i)>0).length>=8)
  for(const i of kerb){
    const x=p.getX(i),z=p.getZ(i),from=Math.abs(z)-4
    assert.ok(from>-1e-6&&from<.5+1e-6,'kerb at '+z)
    assert.ok(Math.abs(slush.getX(i)-(4.05+from))<1e-6,'across '+slush.getX(i)+' at '+z)
    assert.ok(Math.abs(along.getX(i)-x)<1e-6,'along '+along.getX(i)+' at '+x)
    assert.ok(p.getY(i)<0||Math.abs(p.getY(i)-.067)<1e-6,'kerb top '+p.getY(i)) // the rest drop under the ground
  }
  // Lanes know along too; the pavement keeps one value, so its pavers stay on the world's axes.
  for(let i=0;i<p.count;i++){
    const s=slush.getX(i)
    if(s===5)assert.equal(along.getX(i),0)
    if(Math.abs(s)<=1)assert.ok(Math.abs(along.getX(i)-p.getX(i))<1e-6)
  }
})
// B1652: the paving between a street's pavement and a house goes on counting metres from the carriageway, so winter's
// snow bank (walk under SNOW.bank) lies by the kerb, not where the paving meets the pavement.
test('the paving to a house counts on from the pavement, not from 0',()=>{
  const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0),solids:[{line:[[-30,8],[30,8],[30,20],[-30,20]],minX:-30,maxX:30,minZ:8,maxZ:20,kind:'functionalist'}]}
  t.height=(u,v)=>terrain(t,u,v)
  const road=pavement(t)
  road.add((d,s=0)=>[d,-s],0,20,8)
  road.finish()
  const g=t.g.children[0].geometry,p=g.attributes.position,slush=g.attributes.slush
  const walks=[...Array(p.count).keys()].filter(i=>slush.getX(i)>5.25&&slush.getX(i)<6&&p.getZ(i)>0)
  assert.ok(walks.some(i=>p.getZ(i)>6.5),'the paving to the house is laid')
  for(const i of walks){
    const from=p.getZ(i)-4,walk=(slush.getX(i)-5.3)*10
    assert.ok(Math.abs(walk-Math.min(6.5,from))<1e-3,'walk '+walk.toFixed(3)+' at '+from.toFixed(3)+' m from the road')
  }
})

// B1668: in winter the plough's bank is laid along the kerb into the surface mesh (no draw call of its own), cut where
// another way comes across; none at all in summer.
test('B1668 a snow bank along the kerb in winter, cut where a path crosses, none in summer',()=>{
  const make=()=>{const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0),ways:[{line:[[10,-30],[10,30]],width:2}]};t.height=(u,v)=>terrain(t,u,v);return t}
  const laid=snow=>{
    const t=make(),road=pavement(t,{snow})
    road.add((d,s=0)=>[d,-s],0,60,8)
    road.finish()
    assert.equal(t.g.children.length,1,'one mesh, one draw call')
    const g=t.g.children[0].geometry,p=g.attributes.position,slush=g.attributes.slush,meet=g.attributes.meet
    return {g,p,banks:[...Array(p.count).keys()].filter(i=>slush.getX(i)>9.5&&slush.getX(i)<11.5),meet}
  }
  assert.equal(laid(false).banks.length,0)
  const {g,p,banks,meet}=laid(true)
  assert.ok(banks.length>100)
  for(const i of banks){
    const from=Math.abs(p.getZ(i))-4
    assert.ok(from>-.3&&from<1.4,'on the kerb, a foot on the road: '+from.toFixed(2))
    assert.ok(p.getY(i)<1.2)
    assert.ok(meet.getX(i)>=0&&meet.getX(i)<=1)
  }
  // Both sides of the street, high in places.
  assert.ok(banks.some(i=>p.getZ(i)>0)&&banks.some(i=>p.getZ(i)<0))
  assert.ok(banks.some(i=>p.getY(i)>.4))
  // The path at x 10 keeps its way across: no part of the heap stands over it.
  const tall=banks.filter(i=>p.getY(i)>.15)
  assert.ok(!tall.some(i=>Math.abs(p.getX(i)-10)<1+1.4),'cut at the path')
  // Lit from above: its faces turn up.
  const idx=g.index.array,set=new Set(banks)
  let up=0,down=0
  for(let k=0;k<idx.length;k+=3)if(set.has(idx[k])){
    const [a,b,c]=[idx[k],idx[k+1],idx[k+2]].map(i=>new T.Vector3().fromBufferAttribute(p,i))
    const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a))
    if(n.y>1e-6)up++;else if(n.y<-1e-6)down++
  }
  assert.ok(up>0&&down===0,'up '+up+' down '+down)
})

test('B1923 a piece of ground is cut along the edge of a ramp, the two parts fill it',()=>{
  const size=list=>list.reduce((sum,q)=>sum+Math.abs(q.reduce((a,[x,z],i)=>{const [u,w]=q[(i+1)%q.length];return a+x*w-u*z},0))/2,0)
  const square=[[0,0],[4,0],[4,4],[0,4]],ramp=(x,z)=>z<1+.4*x
  const on=within(square,ramp),off=within(square,(x,z)=>!ramp(x,z))
  assert.ok(Math.abs(size(on)-7.2)<.1,'under the line, '+size(on));assert.ok(Math.abs(size(on)+size(off)-16)<.1)
  for(const q of on)for(const [x,z] of q)assert.ok(z<=1+.4*x+.03,'no corner past the edge')
  assert.deepEqual(within(square,()=>true),[square]);assert.deepEqual(within(square,()=>false),[])
  // Two edges that cross in the square: halved until each part has one.
  const both=within(square,(x,z)=>(x-1.8)*(z-2.2)>0)
  assert.ok(Math.abs(size(both)-7.92)<.4,'both corners, '+size(both))
})
