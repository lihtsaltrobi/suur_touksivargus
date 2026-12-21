import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {inBay,bay,seaMaterial,pondMaterial,tide,knownShore,adoptShore,seaOf} from '../public/sea.js'
import {shoreField,softField} from '../public/shore-rules.js'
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

test('B1728 the bay reaches over every cell its smooth shore touches, on the ground, with a shore map of its own',()=>{
  const grid=Array.from({length:289},(_,i)=>(i*31%13)*.28)
  const tile={x:-300,z:-600,grid,ways:[],g:new T.Group(),sea:[[-150,-148,-750,-562],[-148,-104,-750,-558],[-104,150,-750,-560]]}
  // Until its shore comes (from the ground job) the strips answer; the field, once taken in, then.
  assert.equal(knownShore(tile),null)
  assert.equal(inBay(tile,-300,-561.5),true,'in the strips')
  const {rects,near}=seaOf(tile),field=shoreField(rects,-450,-750,{near})
  adoptShore(tile,field,softField(field))
  assert.equal(knownShore(tile).field,field)
  bay(tile)
  const {geometry,material}=tile.g.children[0],p=geometry.attributes.position,index=geometry.index.array
  // The shared material's program and live uniforms, its own shore.
  assert.equal(material.fragmentShader,seaMaterial.fragmentShader)
  assert.equal(Object.getPrototypeOf(material.uniforms),seaMaterial.uniforms)
  assert.equal(material.uniforms.time,tide)
  assert.equal(material.uniforms.shoreBox.value.w,1)
  assert.equal(seaMaterial.uniforms.shoreBox.value.w,0)
  const cells=new Set(),cell=300/16
  for(let i=0;i<index.length;i+=3){
    const [a,b,c]=Array.from(index.slice(i,i+3),j=>new T.Vector3().fromBufferAttribute(p,j))
    assert.ok((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z)>0)
    for(const q of [a,b,c,a.clone().add(b).add(c).divideScalar(3)])assert.ok(Math.abs(q.y-terrain(tile,q.x,q.z)-rise)<1e-5)
    const m=a.clone().add(b).add(c).divideScalar(3)
    cells.add(Math.floor((m.x+450)/cell)+','+Math.floor((m.z+750)/cell))
  }
  // Every point of the strips lies on the mesh, and the water stops a cell or so past their end.
  for(const [a,b,c,d] of tile.sea)for(let x=tile.x+a+.5;x<tile.x+b;x+=3)for(let z=c+.5;z<d;z+=3)
    assert.ok(cells.has(Math.floor((x+450)/cell)+','+Math.floor((z+750)/cell)),x+','+z)
  assert.ok([...cells].every(k=>+k.split(',')[1]*cell-750<-558+cell))
  assert.equal(inBay(tile,-300,-600),true)
  assert.equal(inBay(tile,-300,-540),false)
  assert.equal(inBay(tile,-300,-563),true)
  assert.equal(inBay(tile,-300,-557),false)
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
