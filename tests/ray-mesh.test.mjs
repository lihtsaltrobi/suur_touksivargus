// B1837: the direct ray test of see-through.js says what three's own raycast says.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {meets,plain} from '../public/ray-mesh.js'

let seed=7
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,span=(a,b)=>a+(b-a)*rnd()

test('B1837 the direct ray test finds what three finds: any side, scale, mirror and draw range', () => {
  const rc=new T.Raycaster(),mesh=new T.Mesh(),eye=new T.Vector3(),way=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion()
  const shapes=[new T.IcosahedronGeometry(1.2,1),new T.BoxGeometry(1,3,.4),new T.CylinderGeometry(.2,.3,4,7,1,true),new T.PlaneGeometry(2,2),new T.TorusGeometry(1,.3,5,9)]
  const tall=shapes[0].clone();tall.setDrawRange(9,60);shapes.push(tall)
  let yes=0,no=0
  for(let n=0;n<6000;n++){
    const geometry=shapes[n%shapes.length],side=[T.FrontSide,T.BackSide,T.DoubleSide][n%7%3]
    q.setFromEuler(new T.Euler(span(-3,3),span(-3,3),span(-3,3)))
    m.compose(new T.Vector3(span(-1,1)+500,span(-1,1),span(-1,1)-900),q,new T.Vector3(span(.3,2)*(n%5?1:-1),span(.3,2),span(.3,2)))
    eye.set(500+span(-6,6),span(-6,6),-900+span(-6,6))
    way.set(500+span(-1,1),span(-1,1),-900+span(-1,1)).sub(eye).normalize()
    const far=span(3,14)
    mesh.geometry=geometry;mesh.material.side=side;mesh.matrixWorld.copy(m);rc.set(eye,way);rc.far=far+1
    const hits=[];mesh.raycast(rc,hits)
    const want=hits.some(h=>h.distance<far),got=meets(geometry,side,m.clone().invert().elements,eye,way,t=>t<far)
    if(want)yes++;else no++
    assert.equal(got,want,`case ${n}: ${hits.map(h=>h.distance)} far ${far}`)
  }
  assert.ok(yes>800&&no>800,`${yes} hits, ${no} misses`)
})
test('B1837 a shape put away (scale 0) is never met, and packed shapes are left to three', () => {
  const g=new T.BoxGeometry(2,2,2),zero=new T.Matrix4().makeScale(0,0,0).invert().elements
  assert.equal(meets(g,2,zero,new T.Vector3(0,0,5),new T.Vector3(0,0,-1),()=>true),false)
  assert.ok(plain(g,{}));assert.ok(!plain(g,[{},{}]));assert.ok(!plain({attributes:{position:{isInterleavedBufferAttribute:true,itemSize:3}}},{}))
})
