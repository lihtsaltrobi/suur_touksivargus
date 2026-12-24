// B1837: the tile build's pieces that were made cheaper or divided give the same as the plain way of working them out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {network,networking} from '../public/traffic.js'
import {freeRuns} from '../public/shop-sign-rules.js'
import {vertexNormals} from '../public/vertex-normals.js'
import {hang,load} from '../public/person-model.js'
import {begin,late,finish} from '../public/build-steps.js'

const chance=(seed=7)=>()=>(seed=seed*16807%2147483647)/2147483647
test('the streets joined some at a time are the network made at once',()=>{
  const r=chance(),ways=Array.from({length:60},(_,i)=>{let x=r()*300,z=r()*300;return {id:i,width:4+i%5,oneway:i%4===0,line:Array.from({length:2+i%5},()=>[Math.round(x+=r()*40-20),Math.round(z+=r()*40-20)])}})
  for(let i=1;i<60;i+=2)ways[i].line[0]=ways[i-1].line.at(-1)
  const once=network(ways),steps=finish(networking(ways))
  assert.ok(once.size>40);assert.deepEqual(steps,once)
})
test('the free stretches of a wall are the same from rects in order and in none',()=>{
  const r=chance(3)
  // The plain way: every start and end tried against every rect.
  for(let k=0;k<300;k++){
    const rects=Array.from({length:k%9},()=>{const a=r()*20,b=r()*4;return [a,a+r()*5,b,b+r()*3]}),runs=freeRuns(rects,1,19,1,3)
    const sorted=rects.filter(q=>q[2]<3&&q[3]>1).sort((p,q)=>p[0]-q[0])
    assert.deepEqual(freeRuns(sorted,1,19,1,3,true),runs)
    for(const [a,b] of runs){assert.ok(a>=1&&b<=19&&b>a);assert.ok(!rects.some(q=>q[2]<3&&q[3]>1&&q[0]<b-1e-9&&q[1]>a+1e-9),'free')}
  }
})
test('a bent piece of a person has the corners and the normals three.js would give it',async()=>{
  const made=await load(),g=new T.Group(),wide={key:'test',fn(v){v.x*=1.1;v.z*=v.y>1?1.2:.9}},look={skin:0xffccaa,coat:0x334455,under:0xffffff,upper:0x334455,low:0x222222}
  const [m]=hang(g,made,'torso1',look,0,wide),[[,geo]]=made.pieces.get('torso1')[0].parts,was=geo.clone(),p=was.attributes.position,v=new T.Vector3()
  for(let i=0;i<p.count;i++){wide.fn(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z)}
  was.computeVertexNormals();was.computeBoundingBox()
  assert.notEqual(m.geometry,geo,'its own shape')
  assert.deepEqual(m.geometry.attributes.position.array,p.array)
  assert.deepEqual(m.geometry.attributes.normal.array,was.attributes.normal.array)
  assert.deepEqual(m.geometry.boundingBox,was.boundingBox)
  assert.equal(hang(g,made,'torso1',look,0,wide)[0].geometry,m.geometry,'made once')
})
test('a long step says it is late, a new one is not',()=>{
  begin();assert.ok(!late());const from=performance.now();while(performance.now()-from<1.5);assert.ok(late());begin();assert.ok(!late())
  finish(vertexNormals(new T.PlaneGeometry(1,1,40,40)))
})
