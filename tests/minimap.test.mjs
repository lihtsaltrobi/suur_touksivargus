import test from 'node:test'
import assert from 'node:assert/strict'
import {short,metres,bearing,beside,fit} from '../public/minimap.js'

test('names shorten to ten characters and distances round',()=>{
  assert.equal(short('Mari'),'Mari')
  assert.equal(short('Maria-Liisa Kask'),'Maria-Lii…')
  assert.equal(short('Maria-Lii…').length,10)
  assert.deepEqual([metres(243),metres(994),metres(1260)],['240 m','990 m','1.3 km'])
})

test('rim bearing is north-up: north-east is up and right',()=>{
  const d=bearing(300,-300,{})
  assert.ok(Math.abs(d.ux-Math.SQRT1_2)<1e-9&&Math.abs(d.uz+Math.SQRT1_2)<1e-9)
  assert.deepEqual(bearing(0,0,{}),{ux:0,uz:0})
})

test('rim labels stay inside the circle and do not overlap',()=>{
  for(let a=0;a<6.3;a+=.35){
    const ux=Math.cos(a),uz=Math.sin(a),w=120,h=30,c=beside(ux,uz,188,174,w,h,{})
    for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]])assert.ok(Math.hypot(c.x+sx*w/2,c.y+sy*h/2)<=174+1e-9,a)
    assert.ok(Math.sign(c.y)===Math.sign(uz)||Math.abs(uz)<.1,a)
  }
  const boxes=[100,50,120,30]
  assert.equal(fit(boxes,0,100,50,120,30),50)
  const y=fit(boxes,1,110,55,120,30)
  assert.ok(Math.abs(y-50)>=30)
  assert.equal(fit([0,0,9,9],1,100,0,10,10),0)
})
