import test from 'node:test'
import assert from 'node:assert/strict'
import {cabin,eye,validStand} from '../public/buswalk-rules.js'
import {interior,seatEye} from '../public/bus-cabin-rules.js'

// B1478: the inside of a city bus was flat slabs on the floor under the sky.
test('a city bus inside has every seat with a backrest, a ceiling, windows, a driver and side seats at the back',()=>{
  const c=cabin(1),parts=interior(c)
  assert.equal(c.seats.length,41)
  assert.equal(c.seats.filter(s=>s.a===-Math.PI/2).length,4)
  for(const s of c.seats){
    const mine=parts.filter(q=>q.seat===s),cushion=mine.find(q=>q.k==='cushion'),back=mine.find(q=>q.k==='back')
    assert.ok(cushion&&back,JSON.stringify(s))
    // The back stands up behind the cushion (the way the seat faces is -z turned by a).
    assert.ok(back.h>.4&&back.y>cushion.y+.2)
    const behind=(back.x-cushion.x)*Math.sin(s.a)+(back.z-cushion.z)*Math.cos(s.a)
    assert.ok(behind>.15,String(behind))
  }
  const roof=parts.find(q=>q.k==='ceiling')
  assert.ok(roof&&roof.y>=c.ceil&&roof.w>1.8&&roof.d>11)
  assert.ok(parts.filter(q=>q.k==='pane').length>=15&&parts.some(q=>q.k==='windscreen')&&parts.some(q=>q.k==='driver'))
  assert.ok(parts.filter(q=>q.k==='rail').length===2)
  // A tram has a ceiling in every section.
  const tram=cabin(4)
  for(let i=0;i<tram.n;i++)assert.ok(interior(tram,i).some(q=>q.k==='ceiling'))
})
test('sitting puts the eye over the seat, out of the seat ahead, and others see you there',()=>{
  const c=cabin(1)
  for(const s of c.seats){
    const e=seatEye(c,s)
    assert.ok(Math.abs(e.x)<c.half&&e.y>1&&e.y+c.floor<c.ceil)
    assert.ok(!c.seats.some(q=>q!==s&&Math.abs(e.x-q.x)<q.hx&&Math.abs(e.z-q.z)<q.hz))
    assert.deepEqual(validStand({x:s.x,z:s.z,a:s.a,sit:1},1).sit,1)
  }
  // The camera behind someone standing by the cab does not go into it.
  const b=c.cab,e2=eye(c,{x:.25,z:-4,a:-Math.PI/2-.6})
  assert.ok(!(Math.abs(e2.x-b.x)<b.hx&&Math.abs(e2.z-b.z)<b.hz),JSON.stringify(e2))
})
