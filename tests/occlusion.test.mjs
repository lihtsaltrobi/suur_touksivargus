import test from 'node:test'
import assert from 'node:assert/strict'
import {edge,screen,covered,blockers,registerWalls} from '../public/occlusion.js'

const eye={x:0,y:2,z:0},way={x:0,y:0,z:-1}
const wall=edge([-5,-10],[5,-10],-2,8,10)
test('a complete sphere must fit beyond the facade, away from all four edges',()=>{
  for(const w of [wall,edge([5,-10],[-5,-10],-2,8,10)]){
    const s={}
    assert.ok(screen(w,eye,way,.1,s))
    assert.ok(covered(s,0,0,-20,3))
    for(const [x,y,z] of [[0,0,-9],[0,0,-11],[9,0,-20],[-9,0,-20],[0,-7,-20],[0,11,-20]]){
      assert.equal(covered(s,x,y,z,1),false)
    }
    assert.ok(covered(s,-8,0,-20,1))
    assert.equal(covered(s,0,0,-20,16),false)
  }
})
test('oblique walls, a clipped edge and looking away',()=>{
  const s={},w=edge([4,-2],[10,6],0,6,10),dir={x:1,y:0,z:0}
  assert.ok(screen(w,eye,dir,.1,s))
  assert.ok(covered(s,14,0,4,.9))
  assert.equal(covered(s,14,0,12,.9),false)
  // B1982: only what is before the camera of a wall that begins behind it, and that hides no more than it does.
  assert.ok(screen(w,eye,dir,4.1,s));assert.ok(covered(s,14,0,4,.9));assert.ok(!covered(s,14,0,-6,.5))
  assert.equal(screen(w,eye,dir,10.1,s),false)
  assert.equal(screen(w,eye,{x:-1,y:0,z:0},.1,s),false)
  assert.equal(screen(wall,{...eye,z:-9.8},way,.1,s),false)
})
test('B1982: of more walls than are asked the largest stay, and a tile may have several meshes of them',()=>{
  const g={visible:true},of=()=>({parent:g,material:{transparent:false},visible:true}),small=Array.from({length:50},(_,i)=>edge([60+i,-40],[62+i,-40],0,3,2))
  registerWalls(g,of(),small);registerWalls(g,of(),[wall])
  const b=blockers(4),camera={position:eye,near:.1,quaternion:{x:0,y:0,z:0,w:1}},tiles=new Map([[0,{x:0,z:0,g}]])
  assert.ok(!b.of(camera));b.prepare(tiles,camera,way);assert.ok(b.of(camera))
  assert.ok(b.hides(eye,{center:{x:0,y:1,z:-23},radius:2}));assert.ok(b.veils([0,1,-23,2],[0,2,0]));assert.ok(!b.veils([0,1,-9,2],[0,2,0]))
  assert.ok(!b.of({...camera,position:{...eye,x:1}}));b.clear();assert.ok(!b.veils([0,1,-23,2],[0,2,0]))
})
test('detached, unbuilt or transparent geometry never hides traffic, even after a camera move',()=>{
  const g={visible:true},mesh={parent:g,material:{transparent:false},visible:true}
  registerWalls(g,mesh,[wall])
  const tiles=new Map([[0,{x:0,z:0,g}]]),b=blockers()
  function hides(){
    b.prepare(tiles,{position:eye,near:.1},way)
    return b.hides(eye,{center:{x:0,y:1,z:-23},radius:2})
  }
  assert.ok(hides())
  g.visible=false;assert.equal(hides(),false)
  g.visible=true;mesh.visible=false;assert.equal(hides(),false)
  mesh.visible=true;mesh.material.transparent=true;assert.equal(hides(),false)
  mesh.material.transparent=false;mesh.parent=null;assert.equal(hides(),false)
  mesh.parent=g;assert.ok(hides())
  tiles.clear();assert.equal(hides(),false)
})
