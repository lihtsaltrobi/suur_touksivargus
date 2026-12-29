import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Pieces,SHAPES,isPiece} from '../public/loose-pieces-rules.js'
import {T,box,orb,cyl,spire,lit,bake,simple,group} from '../public/prims-art.js'

test('B1982: every simple shape in a plain colour is a loose piece, and nothing else is',()=>{
  const g=new T.Group(),all=[box,orb,cyl,spire].map(f=>f(g,0x336699,1,2,3,.4,.5,.6))
  assert.equal(simple.length,SHAPES)
  assert.deepEqual(all.map(o=>o.geometry.simple),[0,1,2,3])
  for(const o of all)assert.equal(isPiece(o,true),true)
  assert.equal(isPiece(lit(g,0xffeeaa,1,0,0,0,1,1,1),true),false,'a lamp glows by a material of its own')
  const dark=box(g,0x112233,0,0,0,1,1,1);dark.receiveShadow=false
  assert.equal(isPiece(dark,true),false);assert.equal(isPiece(dark,false),true,'a shadow map does not ask that')
  const painted=box(g,0x112233,0,0,0,1,1,1);painted.material=new T.MeshBasicMaterial()
  assert.equal(isPiece(painted,true),false,'whoever wears another paint is drawn by itself')
  const o=group(g);box(o,0xff0000,0,0,0,1,1,1);bake(o,'pieces-test')
  assert.equal(isPiece(o.children[0],true),false)
})
test('B1982: the crowd holds each piece where it stands, told from the eye, in its colour',()=>{
  const q=new Pieces(2),g=new T.Group(),list=[]
  g.position.set(118000,3,-47000)
  for(let i=0;i<5;i++)list.push(box(g,0x203040+i*0x050505,i,.5,-i,.3,.2+i*.1,.4))
  g.updateMatrixWorld(true)
  q.begin(118000,2,-47000)
  list.forEach((o,i)=>q.add(o.matrixWorld.elements,o.material.color,10-i))
  assert.equal(q.n,5);assert.equal(q.near,6);assert.ok(q.room>=5&&q.grown>1)
  const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),r=new T.Quaternion()
  list.forEach((o,i)=>{
    m.fromArray(q.places,i*16).decompose(p,r,s)
    assert.ok(p.distanceTo(new T.Vector3(i,1.5,-i))<1e-6,'piece '+i)
    assert.ok(Math.abs(s.y-(.2+i*.1))<1e-6)
    assert.ok(Math.abs(q.colours[i*3+2]-o.material.color.b)<1e-6)
  })
  q.begin(0,0,0);assert.equal(q.n,0)
})
test('B1982: the picture and the sun\'s maps both gather them, only of what moves',()=>{
  const text=readFileSync(new URL('../public/draw-list.js',import.meta.url),'utf8')
  assert.match(text,/pooling=crowds&&list\[i\]\.matrixAutoUpdate/)
  assert.match(text,/pooling=crowds&&c\.matrixAutoUpdate&&!keep\.cast\?\.set\.has\(c\)/)
})
