import test from 'node:test'
import assert from 'node:assert/strict'
import {short,metres,bearing,beside,fit,projection,travelHeading} from '../public/minimap.js'

test('travel projects ahead on foot, while strafing, and in reverse',()=>{
  for(const [x,z] of [[0,-3],[3,0],[0,3],[-3,0],[4,3],[-3,-4]]){
    const heading=travelHeading()
    assert.equal(heading({x:10,z:30,a:.4}),.4)
    const angle=heading({x:10+x,z:30+z,a:.4})
    const {X,Y}=projection(10,30,2,420,420,angle)
    assert.ok(Math.abs(X(10+x,30+z)-210)<1e-8)
    assert.ok(Math.abs(Y(10+x,30+z)-(210-2*Math.hypot(x,z)))<1e-8)
    const dir=bearing(X(10+100*x,30+100*z)-210,Y(10+100*x,30+100*z)-210,{})
    assert.ok(Math.abs(dir.ux)<1e-8&&dir.uz<-.999)
    assert.equal(heading({x:10+x,z:30+z,a:.2}),.2)
    assert.equal(heading({x:500,z:500,a:.9}),.9)
  }
})

test('north-up atlas stays centred at a panned location at every zoom',()=>{
  for(const scale of [.1,2,10]){
    const {X,Y}=projection(-125,307,scale,960,720,0)
    assert.equal(X(-120,306),480+5*scale)
    assert.equal(Y(-120,306),360-scale)
  }
})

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
