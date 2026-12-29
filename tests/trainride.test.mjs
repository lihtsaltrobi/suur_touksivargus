// B1438: riding a Vikerrong train the long way: the cars inside, sitting and walking, staying in the moving train.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {measure,meetings,continuity,platformOf} from '../server/train-stops.mjs'
import {doorsAt} from '../public/transit-folk-rules.js'
import {trainSets,trainCabin,openAt,car,carAt,boardSeat,seatEye,atDoor,doorStep,half} from '../public/trainride-rules.js'
import {cabin,clamp,step,toWorld,validStand,freeSeat,doorway} from '../public/buswalk-rules.js'
import {leave,stopExit} from '../public/busride-rules.js'
import {lines,timetable,point,trip} from '../public/transit.js'

const json=JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url)))
const routes=lines(json.routes)
const blocked=(c,x,z)=>c.blocks.some(b=>Math.abs(x-b.x)<b.hx+c.r-1e-6&&Math.abs(z-b.z)<b.hz+c.r-1e-6)

test('both kinds of train have bays of facing seats, vestibules at the doors, a WC and a bike corner',()=>{
  for(const mode of [16,32]){
    const set=trainSets[mode],c=cabin(mode)
    assert.equal(c,cabin(mode));assert.ok(c.train&&c.seats.length>100,mode+' '+c.seats.length)
    assert.ok(c.seats.every(s=>Math.abs(s.x)<half&&s.z>c.front&&s.z<c.back))
    // No seat in a vestibule, and seats face each other in pairs.
    assert.ok(c.seats.every(s=>c.doorsAt.every(d=>Math.abs(s.z-d)>1)))
    assert.equal(c.seats.filter(s=>s.face<0).length,c.seats.filter(s=>s.face>0).length)
    const cars=[...Array(set.n)].map((_,i)=>car(set,i))
    assert.equal(cars.filter(k=>k.wc).length,1);assert.equal(cars.filter(k=>k.bikes).length,1)
    assert.ok(cars.every(k=>k.doors.length===2))
  }
})
test('walking stays in the aisle of the cabin, out of the seats, the WC and past the cab walls',()=>{
  const c=cabin(16)
  let s={...clamp(c,0,0),a:0},seed=7
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  for(let i=0;i<3000;i++){
    if(i%40===0)s.a=rnd()*Math.PI*2
    s=step(c,s,1,rnd()-.5,2.6,.05)
    assert.ok(Math.abs(s.x)<=c.half-c.r+1e-6&&s.z>=c.front-1e-6&&s.z<=c.back+1e-6,JSON.stringify(s))
    assert.ok(!blocked(c,s.x,s.z),JSON.stringify(s))
  }
  // From the first car to the last through the gangways.
  let t={...clamp(c,0,0),a:Math.PI}
  for(let i=0;i<400;i++)t=step(c,t,1,0,2.6,.1)
  assert.ok(t.z>c.back-.5&&carAt(trainSets[16],t.z).i===2,JSON.stringify(t))
})
test('a spot in the cabin moves with the car through every curve: the same seat in the world each frame',()=>{
  const c=cabin(32),r=routes.find(r=>r.mode===32),set=trainSets[32]
  const placed=d=>[...Array(set.n)].map((_,i)=>{const f=d-i*(set.L+.4),a=point(r,f-set.L*.16),b=point(r,f-set.L*.84);return {x:(a.x+b.x)/2,y:0,z:(a.z+b.z)/2,a:Math.atan2(-(a.x-b.x),-(a.z-b.z))}})
  const s=c.seats[30],q=carAt(set,s.z)
  for(const d of [2000,2500,9000]){
    const boxes=placed(d),w=toWorld(c,boxes,s.x,s.z),b=boxes[q.i]
    // The seat is inside its car's footprint, as far from the car's middle as in the cabin.
    assert.ok(Math.abs(Math.hypot(w.x-b.x,w.z-b.z)-Math.hypot(s.x,q.z))<1e-6)
    const along=-(w.x-b.x)*Math.sin(b.a)-(w.z-b.z)*Math.cos(b.a)
    assert.ok(Math.abs(along+q.z)<1e-6,along+' '+q.z)
  }
})
test('a rider sits in a window seat in the middle car; the server keeps a seat spot for others to draw',()=>{
  const c=cabin(16),s=boardSeat(c,5)
  assert.ok(s.window&&carAt(trainSets[16],s.z).i===1)
  assert.notDeepEqual(boardSeat(c,5,[s]),s)
  // Sitting goes out with sit; a standing spot on a seat is pushed into the aisle.
  assert.deepEqual(validStand({x:s.x,z:s.z,a:0,sit:1},16),{x:Math.round(s.x*100)/100,z:Math.round(s.z*100)/100,a:0,sit:1})
  const up=validStand({x:s.x,z:s.z,a:0},16)
  assert.ok(!up.sit&&!blocked(c,up.x,up.z))
  // Standing next to a seat, the nearest free one is offered.
  assert.ok(freeSeat(c,0,s.z,[],1.3))
  // The eye turns to the window and with the free look.
  const e=seatEye(s,0),f=seatEye(s,.5)
  assert.ok(Math.abs(f.yaw-e.yaw-.5)<1e-9&&e.y>1.6)
})
test('the doors open on the platform side and stepping out lands beside the train',()=>{
  const c=cabin(32),d=c.doorsAt[2]
  assert.ok(atDoor(c,{x:c.half-c.r,z:d},1));assert.ok(!atDoor(c,{x:c.half-c.r,z:d},-1));assert.ok(!atDoor(c,{x:0,z:d},1))
  assert.deepEqual(doorway(c,d+.3),{x:c.half+1.1,z:d})
  const o=doorStep(c,d+.3,-1);assert.ok(o.x<-c.half&&o.z===d)
})
test('a train lets you stay on at your station; a bus still drops you there',()=>{
  const v={state:'wait',wait:20,next:3,boarded:1,dest:2,off:false,r:{stops:[0,1,2,3,4]}}
  assert.equal(leave(v),'dest')
  assert.equal(leave({...v,k:{rail:true}}),'')
  assert.equal(leave({...v,k:{rail:true},off:true}),'asked')
})
test('the Vikerrong lines call at the stations in order, stand on rails at both ends and keep a timetable',()=>{
  assert.ok(routes.length>=14&&routes.every(r=>r.company==='Vikerrong'&&(r.mode===16||r.mode===32)))
  for(const r of routes){
    const set=trainSets[r.mode]
    assert.ok(r.stops.every((d,i)=>!i||d>r.stops[i-1]),r.ref)
    assert.ok(r.stops[0]>=set.length&&r.stops.at(-1)<=r.length,r.ref)
    assert.ok(r.sides.length===r.stops.length&&r.sides.every(s=>s===1||s===-1))
    // Each stop has the middle of the train by its station.
    r.names.forEach((name,i)=>{
      const s=platformOf(r,i),q=point(r,r.stops[i]-set.length/2)
      assert.ok(s&&Math.hypot(q.x-s.x,q.z-s.z)<60,r.ref+' '+name)
      // Stepping out at a station lands on its platform side.
      const e=stopExit(r,i,set.length,0);assert.ok(Math.hypot(e.x-q.x,e.z-q.z)>2.5)
    })
    const t=timetable(r)
    assert.ok(t.arrive.at(-1)>300&&t.arrive.at(-1)<3*3600,r.ref)
    assert.equal(trip(r,10).state,'wait')
  }
  // Tallinn to Tartu takes about as long as the real train.
  const tartu=routes.find(r=>r.ref==='T1'&&r.to==='Tartu')
  assert.ok(Math.abs(timetable(tartu).arrive.at(-1)/60-100)<25)
})
test('B1840: every train stops at the platform with its doors to it, over the rails all the way, one train a track',()=>{
  const short=new Set()
  for(const r of routes){
    const way=continuity(r)
    r.names.forEach((name,i)=>{
      const what=r.ref+' → '+r.to+' '+name,q=measure(r,i,platformOf(r,i)),n=q.doors.length
      assert.ok(way[i].kink<12&&way[i].gap===0,what+' '+JSON.stringify(way[i]));assert.ok(q.right,what)
      // B1875: no points join the Narva line to the first platform of Tapa: the Narva trains call at the second one.
      if(name==='Tapa')assert.equal(platformOf(r,i).name,r.ref==='T2'?'Tapa 2':'Tapa')
      assert.ok(q.at>=2&&q.least>.05&&q.least<.25,what+' '+JSON.stringify(q))
      // At a short platform only the doors at it open, for the people there and for you.
      const open=r.doors?.[i]
      assert.deepEqual(open??null,q.at<n?q.doors.flatMap((g,k)=>g===null?[]:[k]):null,what)
      assert.equal(doorsAt(r,i).length,q.at);assert.equal(openAt(cabin(r.mode),r,i).doorsAt.length,q.at);if(open)short.add(name)
      const e=stopExit(r,i,trainSets[r.mode].length,0);assert.ok(doorsAt(r,i).some(d=>Math.hypot(d.x-e.x,d.z-e.z)<1.4),what+' out by an open door')
    })
  }
  assert.deepEqual([...short].sort(),['Holvandi','Ilumetsa','Jaanika','Jäneda','Kabala','Keeni','Kiidjärve','Kohtla-Nõmme','Koidula','Kulli','Kulna','Kärevere','Kärkna','Käru','Lahinguvälja','Laoküla','Mustjõe','Mägiste','Nelijärve','Ollepa','Orava','Padula','Paldiski','Palupera','Parila','Pedja','Piusa','Põllküla','Rapla','Rebase','Reola','Ruusa','Sonda','Sürgavere','Taevaskoja','Taikse','Uhti','Vaivara','Valgemetsa','Vana-Kuuste','Vastse-Kuuste','Vesse','Vägeva','Ülenurme']);assert.deepEqual(meetings(routes),[])
})
