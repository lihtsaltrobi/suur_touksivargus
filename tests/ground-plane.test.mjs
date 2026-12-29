// B1982: the ground of a tile before its heights is a copy, not made anew from lists of numbers (ground-plane.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {groundPlane,heightsOf,mapped} from '../public/ground-plane.js'

test('the ground of a tile is the plane three.js makes, each tile with its own copy',()=>{
  for(const cells of [16,96]){
    const real=new T.PlaneGeometry(300,300,cells,cells).rotateX(-Math.PI/2),a=groundPlane(cells),b=groundPlane(cells)
    assert.deepEqual(Object.keys(a.attributes),Object.keys(real.attributes))
    for(const name in real.attributes)assert.deepEqual(a.attributes[name].array,real.attributes[name].array,name)
    assert.deepEqual(a.index.array,real.index.array)
    a.attributes.position.setY(5,7);a.index.array[0]=9
    assert.notEqual(b.attributes.position.getY(5),7);assert.equal(groundPlane(cells).index.array[0],real.index.array[0])
    const pos=b.attributes.position,uv=b.attributes.uv,size=256,step=300/(size-1)
    for(let i=0;i<pos.count;i++)pos.setY(i,i/7)
    assert.deepEqual(heightsOf(pos),Float32Array.from({length:pos.count},(_,i)=>pos.getY(i)))
    mapped(pos,uv,size)
    for(let i=0;i<pos.count;i+=37)assert.deepEqual([uv.getX(i),uv.getY(i)],[Math.fround(((pos.getX(i)+150)/step+.5)/size),Math.fround(((pos.getZ(i)+150)/step+.5)/size)])
  }
})
