// B1387: guests at the tables of eateries (diners-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {layouts,shopLayout,busy,parties,turn,bite,overheard,lines,stay} from '../public/diners-rules.js'
import {shops} from '../public/shop-rules.js'

test('every guest sits beside a table, facing it, at the height of the seat', () => {
  for(const [name,list] of Object.entries(layouts))for(const t of list){
    assert.ok(t.seats.length>=2&&t.top>.7&&t.top<1,name)
    for(const s of t.seats){
      const d=Math.hypot(s.x-t.x,s.z-t.z),fx=-Math.sin(s.a),fz=-Math.cos(s.a)
      assert.ok(d>.5&&d<1.3,name+' seat '+d)
      // Looking towards the table: straight across it, not past it.
      const dx=t.x-s.x,dz=t.z-s.z,along=fx*dx+fz*dz
      assert.ok(along>.5,name+' facing '+along)
      assert.ok(s.y<-.3&&s.y>-.45,name)
    }
    // No two guests on top of each other.
    for(let i=0;i<t.seats.length;i++)for(let k=i+1;k<t.seats.length;k++)assert.ok(Math.hypot(t.seats[i].x-t.seats[k].x,t.seats[i].z-t.seats[k].z)>.6,name)
  }
  // Only rooms with tables to sit at; every one of them is a shop with a room.
  for(const id of Object.keys(shopLayout))assert.ok(shops.find(s=>s.id===id)?.room,id)
})

test('busy at lunch and dinner, nearly empty at night', () => {
  assert.ok(busy(12.5*60)>.6&&busy(18*60)>.45&&busy(3*60)<.1&&busy(9*60)>busy(5*60))
  for(let m=0;m<1440;m+=15)assert.ok(busy(m)>0&&busy(m)<1)
  assert.equal(busy(1440+60),busy(60))
})

test('the same parties for everybody in the same window, mostly pairs, never more than the table seats', () => {
  const t=123456,a=parties('shop-purks',layouts.shop,t,750)
  assert.deepEqual(parties('shop-purks',layouts.shop,t+30,750),a)
  let taken=0,tables=0,sizes=[0,0,0,0,0],changed=0
  for(let i=0;i<400;i++){
    const list=parties('place-'+i,layouts.place,i*stay,750)
    tables+=layouts.place.length;taken+=list.length
    for(const q of list){
      sizes[q.people.length]++
      const seats=q.people.map(o=>o.seat);assert.equal(new Set(seats).size,seats.length)
      assert.ok(q.people.length<=layouts.place[q.table].seats.length)
      // A pair sits face to face.
      if(q.people.length===2){const [u,v]=seats.map(k=>layouts.place[q.table].seats[k]);assert.ok(Math.abs(Math.abs(u.a-v.a)-Math.PI)<1e-9)}
    }
    if(JSON.stringify(list)!==JSON.stringify(parties('place-'+i,layouts.place,(i+1)*stay,750)))changed++
  }
  assert.ok(taken/tables>.5&&taken/tables<.7,'lunch '+taken/tables)
  assert.ok(sizes[2]>sizes[1]&&sizes[2]>sizes[3]&&sizes[1]>0&&sizes[4]>0,JSON.stringify(sizes))
  assert.ok(changed>300,'the guests change with the window')
  // Late at night most eateries are empty.
  let night=0;for(let i=0;i<400;i++)night+=parties('place-'+i,layouts.place,i*stay,180).length
  assert.ok(night/(400*layouts.place.length)<.1)
})

test('one speaks at a time and only with company; bites come and go; the lines are heard in the table\'s language', () => {
  assert.equal(turn(5,10,1).talking,false)
  let who=new Set()
  for(let t=0;t<200;t+=4){const q=turn(77,t+1,3);assert.ok(q.talking&&q.who>=0&&q.who<3);who.add(q.who);assert.ok(!turn(77,t+.1,3).talking&&!turn(77,t+3.8,3).talking)}
  assert.equal(who.size,3)
  let up=0;for(let t=0;t<60;t+=.1){const b=bite(1234,t);assert.ok(b>=0&&b<=1);up+=b>.5}
  assert.ok(up>20&&up<200,'bites '+up)
  assert.ok(lines.et.includes(overheard(9,'et',100))&&lines.ru.includes(overheard(9,'ru',100)))
  assert.equal(overheard(9,'et',100),overheard(9,'et',103))
  assert.ok(lines.et.length>=12&&lines.ru.length>=5)
})
