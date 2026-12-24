import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {breeds,moods} from '../public/pet-rules.js'
import {animalKind,animal,kinds,flee,perch,scare,flightTime,pigeon,catchFish} from '../public/animals.js'
import {kinds as fishes} from '../public/fish-rules.js'
import {statSync} from 'node:fs'
import {modelled,shapeNames,street,leashed} from '../public/animal-model.js'
import {strip,standoff} from '../public/stroke-rules.js'

test('wildlife keeps its ground height and independent ear and tail motion',()=>{
  const root=new T.Group()
  for(const kind of ['hare','squirrel']){
    const a=animal(root,kind,0),b=animal(root,kind,2)
    const {ears,tail,animate}=a.userData
    assert.equal(ears.length,2)
    assert.equal(tail.children[0].geometry,b.userData.tail.children[0].geometry)
    const rest=ears[0].rotation.x
    a.userData.ground=3
    animate(Math.PI/2)
    assert.notEqual(ears[0].rotation.x,rest)
    assert.notEqual(tail.rotation.x,b.userData.tail.rotation.x)
    assert.equal(a.position.y,kind==='hare'?3.18:3.03)
    animate(0)
    assert.equal(a.position.y,3)
  }
})

test('each real catch has a moving tail and shares both meshes across weights',()=>{
  const root=new T.Group()
  for(const [name,{kg}] of Object.entries(fishes)){
    const small=catchFish(root,name,kg[0]),large=catchFish(root,name,kg[1])
    assert.ok(small.scale.x<large.scale.x)
    // B1943: the kinds of the sea and the river stand in a group of their build.
    const parts=o=>o.children.length===1?o.children[0].children:o.children
    assert.equal(parts(small).length,2)
    parts(small).forEach((g,i)=>assert.equal(g.children[0].geometry,parts(large)[i].children[0].geometry))
    small.userData.animate(.12)
    assert.notEqual(parts(small)[1].rotation.y,parts(large)[1].rotation.y)
    assert.ok(catchFish(root,name,1,60).scale.x>catchFish(root,name,1,20).scale.x)
  }
  assert.equal(catchFish(root,'ahven',NaN),null)
  assert.equal(catchFish(root,'unknown',1),null);assert.equal(catchFish(root,'kummik',1),null)
})

test('the seed cycles through every kind of animal',()=>{
  const seen=new Set()
  for(let seed=0;seed<8;seed++)seen.add(animalKind(seed))
  assert.deepEqual([...seen].sort(),Object.keys(kinds).sort())
})

test('every animal builds, stands on its legs and animates',()=>{
  for(const kind of Object.keys(kinds)){
    const o=animal(new T.Group(),kind)
    assert.ok(o.children.length>=6,kind+' has too few parts')
    o.userData.animate(1.2)
    if(kind==='hare'||kind==='squirrel')assert.ok(o.position.y>=0)
  }
})

test('street animals share geometry and pets keep their ear and tail pivots',()=>{
  const root=new T.Group()
  assert.equal(pigeon(root).children[0].geometry,pigeon(root).children[0].geometry)
  for(const kind of ['cat','dog']){
    const a=animal(root,kind,0),b=animal(root,kind,3)
    const meshes=g=>{const out=[];g.traverse(m=>{if(m.isMesh)out.push(m.geometry)});return out}
    const one=meshes(a),two=meshes(b)
    assert.equal(one.length,6)
    one.forEach((g,i)=>assert.equal(g,two[i]))
    for(const breed of breeds[kind]){
      const pet=animal(root,kind,0,breed,moods.kartlik)
      assert.equal(pet.userData.ears.length,2)
      for(const pivot of [...pet.userData.ears,pet.userData.tail]){
        assert.equal(pivot.parent,pet)
        assert.ok(pivot.children.length)
        pivot.rotation.x=.4
      }
      pet.userData.ground=7
      pet.userData.animate(.9)
      assert.ok(pet.position.y>6.9&&pet.position.y<7.1)
      assert.equal(pet.userData.tail.rotation.x,.4)
      assert.equal(pet.scale.z,breed.size)
    }
  }
})

// B1770: the models of tools/blender/animals.py.
const low=o=>{o.updateMatrixWorld(true);const b=new T.Box3(),v=new T.Vector3();o.traverse(m=>{if(m.isMesh&&m.parent.visible){const q=m.geometry.attributes.position;for(let i=0;i<q.count;i++)b.expandByPoint(v.fromBufferAttribute(q,i).applyMatrix4(m.matrixWorld))}});return b}
const cost=o=>{let draws=0,tris=0;o.traverse(m=>{if(m.isMesh){draws++;tris+=m.geometry.attributes.position.count/3}});return {draws,tris}}
test('B1770 the animals from Blender are there, small, and no dearer than the ones of balls',()=>{
  assert.ok(modelled())
  assert.deepEqual(shapeNames().sort(),['cat','dachshund','retriever','shepherd','terrier'])
  assert.ok(statSync(new URL('../public/models/animals.glb',import.meta.url)).size<150e3)
  for(const kind of ['cat','dog'])for(let i=0;i<3;i++){
    const {draws,tris}=cost(animal(new T.Group(),kind,i))
    assert.equal(draws,6);assert.ok(tris>500&&tris<1000,kind+i+' '+tris)
    for(const breed of breeds[kind]){const c=cost(animal(new T.Group(),kind,0,breed,moods.kuri));assert.equal(c.draws,8);assert.ok(c.tris<1100,breed.name+' '+c.tris)}
  }
  assert.equal(new Set(street.dog.map(c=>c.shape)).size,3)
})
test('B1770 the feet are on the ground through the whole walk, sitting, sniffing and lying; the nose of a dog looks along -z',()=>{
  const all=[];for(const kind of ['cat','dog']){for(let i=0;i<3;i++)all.push([kind,i]);for(const b of breeds[kind])all.push([kind,0,b,moods.rahulik])}
  for(const [kind,i,b,m] of all){
    const holder=new T.Group(),o=animal(holder,kind,i,b,m),u=o.userData,name=(b?.name||kind+i)+' '
    const near=(what,e=.022)=>{const y=low(o).min.y;assert.ok(Math.abs(y)<e,name+what+' '+y.toFixed(3))}
    u.animate(0);near('stands',.004)
    const box=low(o);assert.ok(-box.min.z>.3&&box.max.y<1.3)
    for(let p=.1;p<13;p+=.37){u.animate(p);near('walks at '+p.toFixed(1))}
    u.rest(1);near('rests',.035);assert.equal(u.resting,true)
    u.sit();near('sits',.035);assert.equal(o.children.filter(q=>!q.visible).length,2)
    u.pleased(1);near('is petted',.02);assert.equal(u.resting,false);assert.ok(o.children.every(q=>q.visible))
    u.lie();holder.position.y=-u.belly;const y=low(holder).min.y;assert.ok(y>-.1&&y<.03,name+'lies '+y)
  }
})
test('B1770 the hand finds the back of each dog, a small one lower',()=>{
  const [big,small]=[0,1].map(i=>animal(new T.Group(),'dog',i).userData.girth)
  assert.ok(small.back<big.back*.75&&small.long<big.long)
  for(const g of [big,small]){const at={x:0,y:0,z:0,a:0,...g},to=standoff(at,{x:1,z:0});assert.ok(to.x>g.wide/2&&strip(at,to).every(p=>Math.abs(p.z)<g.long/2&&p.y===g.back))}
})
test('B1770 the dog on a leash is one skinned mesh that walks in step',()=>{
  const hand=[.34,.86,-.05]
  for(let i=0;i<3;i++){
    const g=new T.Group(),dog=leashed(g,i,.5,-1.25,hand),other=leashed(new T.Group(),i,.5,-1.25,hand)
    assert.equal(dog.mesh.geometry,other.mesh.geometry);assert.ok(dog.mesh.isSkinnedMesh&&dog.mesh.userData.walker)
    assert.deepEqual(cost(g).draws,1);assert.ok(cost(g).tris<1050)
    const foot=()=>{g.updateMatrixWorld(true);dog.mesh.skeleton.update();const v=new T.Vector3(),q=dog.mesh.geometry.attributes.position;let y=9,near=9;for(let k=0;k<q.count;k++){dog.mesh.getVertexPosition(k,v).applyMatrix4(dog.mesh.matrixWorld);y=Math.min(y,v.y);near=Math.min(near,Math.hypot(v.x-hand[0],v.y-hand[1],v.z-hand[2]))}return [y,near]}
    for(let p=0;p<6.3;p+=.3){dog.step(p,1.2,p);const [y,near]=foot();assert.ok(Math.abs(y)<.022,'dog '+i+' '+y);assert.ok(near<.06,'the leash is in the hand '+near)}
    dog.step(1,0,1);assert.ok(Math.abs(foot()[0])<.004)
  }
})

test('a pigeon takes off only when a player comes close, and lands eight metres away',()=>{
  const resting={x:0,z:0}
  assert.equal(flee(resting,{x:10,z:0},5),resting)
  const flight=flee(resting,{x:scare-1,z:0},5)
  assert.ok(Math.abs(flight.x+8)<1e-9,'flew to '+flight.x)
  assert.equal(flight.until,5+flightTime)
  assert.equal(flee(flight,{x:flight.x,z:0},6),flight)
})

test('during the flight the pigeon rises along an arc and is down when it lands',()=>{
  const flight=flee({x:0,z:0},{x:1,z:0},0)
  const mid=perch(flight,flightTime/2),end=perch(flight,flightTime)
  assert.ok(mid.flying&&mid.y>2)
  assert.ok(!end.flying&&end.y===0&&Math.abs(end.x-flight.x)<1e-9)
})
