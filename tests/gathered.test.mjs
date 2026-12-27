// B1982: what is handed to three.js without the way there (public/gathered.js): nothing that draws is missed, whatever is put in,
// changed or hidden since.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {sortOut,casting,settled,note,enter,forget,inRuns,heaps} from '../public/gathered.js'
import '../public/freeze.js'
import {none} from '../public/put-away.js'

const box=new T.BoxGeometry(),camera=new T.PerspectiveCamera(60,1,.1,100),frustum=new T.Frustum(),m=new T.Matrix4()
const see=root=>{
  root.updateMatrixWorld(true);camera.updateMatrixWorld();frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const direct=[],rest=[];sortOut(root,frustum,camera,o=>direct.push(o),rest);return [direct,rest]
}
const figure=()=>{const g=new T.Group(),body=new T.Group(),arm=new T.Group(),hand=new T.Group(),skin=new T.Mesh(box);g.position.z=-10;g.add(body,skin);body.add(arm);arm.add(hand);new T.Scene().add(g);return {g,body,arm,hand,skin}}
test('three.js sees to a thing once, then it goes straight in until something of it changes',()=>{
  const {g,skin}=figure()
  assert.deepEqual(see(g),[[],[skin]]);assert.deepEqual(see(g),[[skin],[]])
  const again=change=>{change();assert.deepEqual(see(g),[[],[skin]]);assert.deepEqual(see(g),[[skin],[]])}
  again(()=>{skin.geometry.attributes.position.needsUpdate=true});again(()=>{skin.geometry=new T.BoxGeometry(2,2,2)})
  again(()=>skin.geometry.setAttribute('color',new T.Float32BufferAttribute(new Array(72).fill(1),3)));again(()=>skin.geometry.dispose());again(forget)
  // Out of the picture three.js does not look at it, so nothing is noted either.
  skin.geometry.attributes.position.needsUpdate=true;g.position.z=10;assert.deepEqual(see(g),[[],[]]);g.position.z=-10;assert.deepEqual(see(g),[[],[skin]])
})
test('instances: their places, colours and their end count too; joints are always three.js\'s',()=>{
  const g=new T.Group(),o=new T.InstancedMesh(box.clone(),undefined,2);o.frustumCulled=false;g.add(o);new T.Scene().add(g)
  see(g);assert.deepEqual(see(g),[[o],[]]);o.instanceMatrix.needsUpdate=true;assert.deepEqual(see(g),[[],[o]]);see(g)
  o.setColorAt(0,new T.Color());assert.deepEqual(see(g),[[],[o]]);assert.deepEqual(see(g),[[o],[]]);o.dispose();assert.deepEqual(see(g),[[],[o]])
  const s=new T.SkinnedMesh(box.clone());note(s);assert.ok(!settled(s));note(s);assert.ok(!settled(s))
})
test('a branch with nothing in it is passed over until something is put into it, however deep',()=>{
  const {g,body,arm,hand,skin}=figure();see(g);see(g)
  assert.ok(body.barren&&arm.barren&&hand.barren&&!g.barren)
  const bag=new T.Mesh(box);hand.add(bag);assert.deepEqual(see(g)[1],[bag]);assert.ok(!body.barren)
  hand.remove(bag);see(g);assert.ok(body.barren);const hat=new T.Mesh(box);new T.Scene().add(hat);arm.attach(hat);assert.ok(see(g).flat().includes(hat))
  const list=[];casting(g,list);assert.deepEqual(list,[]);skin.castShadow=hat.castShadow=true;casting(g,list);assert.deepEqual(list,[hat,skin])
})
test('one whose children are off for this picture is not taken to be empty for good, nor one that is hidden',()=>{
  const {g,body,arm,hand}=figure(),bag=new T.Mesh(box);hand.add(bag)
  const own=arm.children;arm.children=none;see(g);casting(g,[]);assert.ok(!arm.barren&&!body.barren);arm.children=own;assert.ok(see(g).flat().includes(bag))
  body.visible=false;assert.ok(!see(g).flat().includes(bag));assert.ok(!body.barren);body.visible=true;assert.ok(see(g).flat().includes(bag))
})
test('lamps, signs and groups with an order of their own are left to three.js whole',()=>{
  const g=new T.Group(),lamp=new T.PointLight(),sign=new T.Sprite(),first=new T.Group();first.renderOrder=2;first.add(new T.Mesh(box));g.add(lamp,sign,first);new T.Scene().add(g)
  assert.deepEqual(see(g),[[],[lamp,sign,first]])
})
test('the depth in the list is three.js\'s own, each part of a thing with its material',()=>{
  const o=new T.Mesh(new T.BoxGeometry(),Array.from({length:6},(_,i)=>new T.MeshBasicMaterial({visible:i!==2})));o.position.set(1,2,-20);o.rotation.y=1;o.updateMatrixWorld()
  const got=[],e=m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),z=new T.Vector4(0,0,0,1).applyMatrix4(o.matrixWorld).applyMatrix4(e).z
  enter(o,{push:(...q)=>got.push(q)},e.elements);assert.equal(got.length,5);assert.ok(got.every(q=>q[0]===o&&q[2].visible&&q[3]===0&&Math.abs(q[4]-z)<1e-9&&q[5].count===6))
})
test('what casts comes in runs of one program, all of it and in the same order within a run',()=>{
  const plain=new T.MeshStandardMaterial(),both=new T.MeshStandardMaterial({side:T.DoubleSide}),leaf=new T.MeshStandardMaterial({alphaTest:.5})
  const make=(m,how)=>how==='S'?new T.SkinnedMesh(box,m):how==='I'?new T.InstancedMesh(box,m,1):new T.Mesh(box,m)
  const list=[make(plain),make(plain,'S'),make(plain),make(leaf,'I'),make(plain,'S'),make(both),make(plain,'I'),make([plain,both]),make(plain),make(both)],was=[...list]
  const word=o=>[o.isSkinnedMesh?'S':o.isInstancedMesh?'I':'-',Array.isArray(o.material)?0:o.material.side,Array.isArray(o.material)?0:o.material.alphaTest].join()
  assert.equal(inRuns(list),list);assert.deepEqual(new Set(list),new Set(was));assert.equal(list.length,was.length)
  assert.equal(list.filter((o,i)=>!i||word(o)!==word(list[i-1])).length,new Set(was.map(word)).size)
  assert.deepEqual(list.filter(o=>word(o)===word(was[0])),was.filter(o=>word(o)===word(was[0])))
  assert.deepEqual(inRuns([]),[])
})
test('B1982: a list of runs that got shorter keeps nothing of the longer one before',()=>{
  const many=Array.from({length:20},()=>new T.Mesh(box,new T.MeshBasicMaterial())),few=many.slice(0,4)
  inRuns(many.slice());inRuns(few.slice());assert.deepEqual(new Set(heaps.flat().filter(Boolean)),new Set(few))
  const other=[1,2,3].map(()=>new T.Mesh(box,new T.MeshBasicMaterial({side:T.DoubleSide})));inRuns(other.slice());assert.deepEqual(new Set(heaps.flat().filter(Boolean)),new Set(other))
  assert.deepEqual(new Set(inRuns(many.slice())),new Set(many))
})
