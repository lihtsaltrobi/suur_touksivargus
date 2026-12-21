import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {inBay,bay,seaMaterial,pondMaterial,tide} from '../public/sea.js'
import {terrain} from '../public/streets.js'
import {rise} from '../public/water-rules.js'
import {T} from '../public/art.js'
import {validState} from '../server/state.mjs'

test('Tallinn Bay follows the same spans on adjacent tiles and excludes dry land and bridges',async()=>{
  const sea={x:0,z:-2400,...await data('tile',0,-8)}
  const east={x:300,z:-2400,...await data('tile',1,-8)}
  const city={x:0,z:0,...await data('tile',0,0)}
  assert.equal(inBay(city,0,0),false)
  assert.equal(inBay(sea,0,-2400),true)
  assert.equal(inBay(sea,149.99,-2400),true)
  assert.equal(inBay(east,150,-2400),true)
  sea.ways=[{bridge:true,width:3,line:[[-10,-2400],[10,-2400]]}]
  assert.equal(inBay(sea,0,-2400),false)
  assert.equal(inBay(sea,0,-2405),true)
})

test('unequal coastal strips cover exactly their area and stay on the terrain across diagonals',()=>{
  const grid=Array.from({length:289},(_,i)=>(i*31%13)*.28)
  const tile={x:-300,z:-600,grid,g:new T.Group(),sea:[[-150,-148,-750,-562],[-148,-104,-750,-558],[-104,150,-750,-560]]}
  bay(tile)
  const {geometry,material}=tile.g.children[0],p=geometry.attributes.position,index=geometry.index.array
  assert.equal(material,seaMaterial)
  let area=0
  for(let i=0;i<index.length;i+=3){
    const [a,b,c]=Array.from(index.slice(i,i+3),j=>new T.Vector3().fromBufferAttribute(p,j))
    const twice=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z)
    assert.ok(twice>0)
    area+=twice/2
    for(const q of [a,b,c,a.clone().add(b).add(c).divideScalar(3)]){
      assert.ok(Math.abs(q.y-terrain(tile,q.x,q.z)-rise)<1e-5)
    }
  }
  assert.equal(area,tile.sea.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0))
})

test('sea and pond share one mipmapped wave field, tier and clock',()=>{
  const u=seaMaterial.uniforms,map=u.waves.value
  assert.equal(map,pondMaterial.uniforms.waves.value)
  assert.equal(u.time,tide)
  assert.equal(pondMaterial.uniforms.time,tide)
  assert.equal(u.waterState,pondMaterial.uniforms.waterState)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.ok(map.generateMipmaps)
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
})

test('only numeric sink times can enter shared vehicle state',()=>{
  const ride={id:'a',type:'Car',x:0,z:-2400,a:0}
  const valid=sank=>validState('city',{'ride:a':{...ride,sank}})
  assert.equal(valid(1000),true)
  assert.equal(valid('1000'),false)
  assert.equal(valid(Infinity),false)
})
