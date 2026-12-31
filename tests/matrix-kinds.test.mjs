// B2360: V8 keeps a matrix's numbers as plain numbers only as long as no line of code reads it beside a list of things (own/places.js grid).
import test from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import {put} from '../public/own/places.js'
import {Matrix3,Matrix4,Vector3,Quaternion} from '../public/kit/math.js'
v8.setFlagsFromString('--allow-natives-syntax')
const quick=vm.runInThisContext('(a=>%HasDoubleElements(a)||%HasSmiElements(a))')
const wait=ms=>new Promise(r=>setTimeout(r,ms))

test('matrices written for the card beside lists out of a message stay plain numbers',async()=>{
  const data=new Float32Array(400),list=structuredClone(Array.from({length:8},(_,i)=>i*1.5)),ms=Array.from({length:50},(_,i)=>new Matrix4().setPosition(i+.5,0,0)),m3=new Matrix3()
  assert.ok(!quick(list),'what comes out of a message is a list of things: if not, this test proves nothing')
  const at=new Vector3(1.5,2,3),turn=new Quaternion(),one=new Vector3(1,1,1),camera=new Matrix4()
  for(let part=0;part<2;part++){
    for(let r=0;r<3000;r++){for(const m of ms){m.elements[12]+=.25;put(data,0,'mat4',m);camera.compose(at,turn,one).multiply(m)}put(data,48,'mat3',m3);put(data,32,'float[8]',list)}
    await wait(60)
  }
  assert.equal(ms.filter(m=>!quick(m.elements)).length,0);assert.ok(quick(m3.elements)&&quick(camera.elements))
  assert.deepEqual([...data.slice(12,16)],[...ms.at(-1).elements.slice(12)]);assert.equal(data[32+4*3],4.5)
})
