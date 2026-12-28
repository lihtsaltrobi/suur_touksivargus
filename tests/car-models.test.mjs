// B2127: any number of car models: fetched when they are needed, let go again (sport-model.js, car-models.js), and the mix of the
// streets with 65 kinds (car-mix-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync} from 'node:fs'
import {T,vehicle,models,dispose} from '../public/art.js'
import {kept as copies} from '../public/dents.js'
import {blender,late,need,bring,letGo,isIn,isSome,present,plainParts,loaderParts} from '../public/sport-model.js'
import {standIns} from '../public/far-cars.js'
import {closeUps,wholeShape,standing} from '../public/parked-cars.js'
import {worn} from '../public/vehicles-art.js'
import {bodywork} from '../public/traffic.js'
import {carsFor} from '../public/car-wait.js'
import {centres,towns,mixAt,kindsBy,carRows,useRows,districtOf,exotics,exoticOf,LANE,TILE} from '../public/car-mix-rules.js'

const sets=[['suburb','flats','small','country'],['centre','suburb','rich'],['small','country'],['flats','small'],['suburb','rich'],['centre','suburb','flats'],['country'],['suburb','flats','small'],['centre','rich'],['suburb','flats','country']]
const made=n=>Array.from({length:n},(_,i)=>({type:'M'+i,tags:sets[i%sets.length],share:1+i%4,...i%9===8&&{rare:true}}))
const places=[];for(let x=-150e3;x<210e3;x+=2100)for(let z=0;z<235e3;z+=5000)places.push([x,z])
for(const [u,v] of [[600,0],...centres,...towns.map(([,u,v])=>[u,v])])for(let x=-7500;x<=7500;x+=500)for(let z=-7500;z<=7500;z+=500)places.push([u+x,v+z])
const settle=async type=>{const until=Date.now()+20000;while(!isIn(type)&&Date.now()<until){bring(5);await new Promise(r=>setTimeout(r,2))}assert.ok(isIn(type),type)}
const tris=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=m.geometry.attributes.position.count/3});return n}

test('with the first cars alone every street has the cars it had',()=>{
  const h=createHash('sha256');let n=0
  for(const [x,z] of places)h.update(JSON.stringify([mixAt(x,z),exoticOf(Math.round(x/TILE)*TILE,Math.round(z/TILE)*TILE),bodywork([x,z,n++%9].join())]))
  assert.equal(h.digest('hex').slice(0,16),'f9199156eeceebf4') // B2126: other paints on seven of them; which cars stand where is as it was
})
test('65 kinds: six in sight at most, each where it belongs, nearly all somewhere, the same for everybody',()=>{
  const all=[...carRows(),...made(49)];assert.ok(all.length+4>=65)
  for(const rows of [all,all.slice(0,23)]){
    useRows(rows)
    try{
      const of=Object.fromEntries(rows.map(q=>[q.type,q])),met=new Set(),first=places.map(([x,z])=>JSON.stringify(mixAt(x,z)))
      for(const [x,z] of places){
        const mix=mixAt(x,z),seen=new Set(['Car',...Object.keys(mix)]),here=districtOf(x,z)
        for(let k=0;k<16;k++)for(const r of [350,700])for(const kind in mixAt(x+r*Math.cos(k*Math.PI/8),z+r*Math.sin(k*Math.PI/8)))seen.add(kind)
        assert.ok(seen.size<=6,[x,z]+' '+[...seen])
        for(const kind in mix){met.add(kind);assert.ok(of[kind].tags.includes(here),kind+' in '+here);assert.ok(Number.isInteger(mix[kind])&&mix[kind]>0)}
        const rest=32-Object.values(mix).reduce((a,b)=>a+b,0);assert.ok(rest>=7&&rest<=23,[x,z]+' '+rest);assert.ok(!exotics.some(k=>mix[k]))
      }
      assert.ok(met.size>=(rows.length-exotics.length)*.93,met.size+' of '+rows.length)
      useRows(rows.map(q=>({...q})));assert.deepEqual(places.map(([x,z])=>JSON.stringify(mixAt(x,z))),first)
    }finally{useRows()}
  }
  assert.ok(LANE>1400)
})
test('the files are read in place as the loader reads them',async()=>{
  const at=new URL('../public/models/',import.meta.url);let n=0
  for(const type of ['car','hatch','cycles','laada','fantoom','suv'])for(const file of readdirSync(at).filter(f=>f===type+'.glb')){
    const b=readFileSync(new URL(file,at)),buffer=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),mine=plainParts(buffer),theirs=await loaderParts(buffer);n++
    assert.ok(mine,file);assert.deepEqual([...mine.keys()],[...theirs.keys()])
    for(const [name,g] of theirs)for(const [p,q] of [[g.attributes.position.array,mine.get(name).attributes.position.array],[g.index.array,mine.get(name).index.array]])assert.ok(p.length===q.length&&p.every((v,i)=>v===q[i]),file+' '+name)
  }
  assert.equal(n,6);assert.equal(plainParts(new ArrayBuffer(64)),null)
})
test('a kind is let go with all its shapes and comes back when something needs it',async()=>{
  const far=standIns(4),root=new T.Group(),near=closeUps(root,4),whole=closeUps(root,4,wholeShape,'terved'),sets=[far.meshes,near.meshes,whole.meshes],before=root.children.length
  const real=vehicle(new T.Group(),'Laada',0x8fb4cf),was=tris(real),crumpled=vehicle(new T.Group(),'Laada',0xefece2,2),dented=tris(crumpled),bare=wholeShape('Laada'),again=[...bare.attributes.position.array]
  assert.ok(isSome('Laada')&&!isSome('Car')&&present().length===late.length&&worn().has('Laada'))
  for(const m of sets)assert.ok(m.has('Laada'))
  assert.ok(letGo('Laada')&&!letGo('Laada')&&!letGo('Car'));assert.equal(blender.Laada,null);assert.ok(!isIn('Laada'))
  for(const m of sets)assert.ok(!m.has('Laada')&&m.has('Pemm'))
  assert.equal(root.children.length,before-2)
  // One that is made meanwhile stands in, asks for its file and gets its own body, bent as it was; one already thrown away does not.
  const g=new T.Group(),o=vehicle(g,'Laada',0x7a1f22),bent=vehicle(g,'Laada',0xefece2,2);assert.ok(tris(o)<was)
  // What asks for its whole shape meanwhile (stickers.js) gets the stand-in's, and the real one after.
  assert.ok(wholeShape('Laada').attributes.position.count<bare.attributes.position.count)
  const q=standing(new T.Group(),[{x:0,y:0,z:0,a:0,type:'Laada',color:1}])[0];assert.equal(near.fill([q]).length,1)
  const shape=bent.children[0].geometry
  await settle('Laada');bring(50)
  assert.equal(tris(o),was);assert.equal(tris(bent),dented);assert.notEqual(bent.children[0].geometry,shape);assert.ok(bent.children[0].userData.dent)
  for(const m of sets)assert.ok(m.has('Laada'));assert.equal(root.children.length,before)
  assert.deepEqual([...wholeShape('Laada').attributes.position.array],again);assert.equal(near.fill([q]).length,0)
  assert.equal(q.mesh.userData.join,'car Laada~');assert.equal(standing(new T.Group(),[{x:0,y:0,z:0,a:0,type:'Laada',color:1}])[0].mesh.userData.join,'car Laada')
  // The bent copies and the idle bodies of a kind go with it.
  const bentToo=vehicle(new T.Group(),'Laada',0x8fb4cf,2);assert.ok([...copies().values()].some(q=>q.base.userData.body==='Laada'))
  for(const q of [bentToo,bent,crumpled])dispose(q);dispose(o);dispose(real);assert.ok(!worn().has('Laada'));letGo('Laada')
  assert.ok(![...copies().values()].some(q=>q.base.userData.body==='Laada')&&![...models.values()].some(q=>q.userData.body==='Laada'))
  need('Laada');await settle('Laada')
})
test('a tile waits for the models of its own cars',async()=>{
  const t={x:0,z:0},kinds=[...kindsBy(0,0,200,80)].filter(isSome);assert.ok(kinds.length>1)
  assert.ok(carsFor(t)())
  for(const k of kinds)letGo(k)
  const ready=carsFor(t),until=Date.now()+20000;assert.ok(!ready())
  while(!ready()&&Date.now()<until)await new Promise(r=>setTimeout(r,2))
  assert.ok(kinds.every(isIn))
})
test('two rounds through many kinds leave no more behind than one',async()=>{
  const far=standIns(4),root=new T.Group();closeUps(root,4,wholeShape)
  const round=async()=>{for(const type of late){letGo(type);need(type);await settle(type)}return [far.meshes.size,root.children.length,present().length].join()}
  assert.equal(await round(),await round())
})
