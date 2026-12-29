// B1672: the ground job (ground-job-rules.js) a tile worker does gives what the page made itself: the painted map and
// the normals of a fine ground; and without workers the pool does it on the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {groundJob,gridNormals} from '../public/ground-job-rules.js'
import {groundPaint} from '../public/ground-paint-rules.js'
import {ground,working} from '../public/tile-pool.js'
import {groundPlane,heightsOf} from '../public/ground-plane.js'
import {terrain} from '../public/streets.js'

const height=(x,z)=>4*Math.sin(x/23)+3*Math.cos(z/17)+(x>20&&x<60?-5:0)
function plane(side){
  const geo=new T.PlaneGeometry(300,300,side,side).rotateX(-Math.PI/2),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)))
  geo.computeVertexNormals()
  return {y:Float32Array.from({length:pos.count},(_,i)=>pos.getY(i)),normals:geo.attributes.normal.array}
}
test('B1672 the normals of a grid are those three.js computes for its mesh',()=>{
  for(const side of [16,96]){
    const {y,normals}=plane(side),got=gridNormals(y,side,300/side)
    assert.equal(got.length,normals.length)
    for(let i=0;i<got.length;i++)assert.ok(Math.abs(got[i]-normals[i])<2e-4,side+' '+i+': '+got[i]+' '+normals[i])
  }
})
test('B1672 the job paints the same map, also after the copy to the worker',()=>{
  const cover=Array.from({length:900},(_,i)=>(i*7+(i>>4))%5).join(''),roads=[{line:[[-150,3],[40,20],[150,-60]],half:4}]
  const job={cover,x0:-150,z0:-150,roads,heights:null,side:16},got=groundJob(structuredClone(job))
  assert.deepEqual(got.data,groundPaint(cover,-150,-150,roads).data)
  assert.equal(got.normals,null)
  const work=ground(job) // Node has no Worker
  assert.ok(work.done)
  assert.deepEqual(work.take().data,got.data)
})
test('B1982 a fine ground raised by the worker is the one the page would make',()=>{
  assert.equal(working(),false) // Node has no Worker: the page raises it itself, in steps
  const grid=Float32Array.from({length:289},(_,i)=>20+3*Math.sin(i/7)),tile=()=>({x:1500,z:-900,grid,grades:[{kind:'road',half:4,length:200,blend:20,line:[[1400,-880,2,0],[1600,-930,4,206]]}]})
  const mine=tile(),plane=groundPlane(96),pos=plane.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,terrain(mine,mine.x+pos.getX(i),mine.z+pos.getZ(i)))
  const cover='0'.repeat(900),base={cover,x0:1350,z0:-1050,roads:[],side:96},there=tile(),at=groundPlane(96).attributes.position.array
  const got=groundJob(structuredClone({...base,heights:null,field:{...there,lie:undefined,at}})),want=groundJob({...base,heights:heightsOf(pos)})
  assert.deepEqual(got.at,pos.array);assert.deepEqual(got.fine,mine.fine);assert.deepEqual(got.normals,want.normals);assert.deepEqual(got.data,want.data)
  assert(mine.fine.some((y,k)=>y!==mine.fine[0]))
  // What the page has asked for one by one meanwhile is the same.
  for(let i=0;i<pos.count;i+=37)assert.equal(Math.fround(terrain(there,there.x+at[3*i],there.z+at[3*i+2])),got.at[3*i+1])
})
