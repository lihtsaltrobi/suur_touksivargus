import test from 'node:test'
import assert from 'node:assert/strict'
import {route} from '../public/transit.js'
import {reach,claim,claimBoxes,shove,ease,gathered} from '../public/transit-yield.js'
import {clearance} from '../public/spacing.js'
import {hurryTo,stopExit} from '../public/busride-rules.js'

// A tram heading +x (yaw -π/2 in the game's facing -z convention) centred at the origin, 12 m long.
const tram={x:0,z:0,a:-Math.PI/2,hl:6,hw:1.27}
test('a car ahead of or beside a tram is pushed sideways out of it, one queued behind is left alone or backs off',()=>{
  // Dead ahead in the same lane, facing the same way: out to the right of travel (+z for +x).
  const ahead=shove([tram],6.5,0,-Math.PI/2)
  assert.ok(Math.abs(ahead.x)<1e-9&&ahead.z>2.2)
  // Beside it, a little to the left: further left.
  assert.ok(shove([tram],0,-1.5,Math.PI/2).z<-.7)
  // Queued behind its rear, or well clear alongside: left alone.
  assert.equal(shove([tram],-9.4,0,-Math.PI/2),null)
  // Squarely behind with its nose inside the rear: backed off along the line.
  const back=shove([tram],-7.5,.3,-Math.PI/2)
  assert.ok(Math.abs(back.x+.85)<1e-9&&Math.abs(back.z)<1e-9)
  assert.equal(shove([tram],0,3,-Math.PI/2),null)
  // Left behind alongside, its nose still by the rear corner: pushed on out sideways.
  assert.ok(shove([tram],-7,-1.9,-Math.PI/2).z<-.3)
  // A car at an angle reaches further across with its corners.
  assert.equal(shove([tram],0,2.6,-Math.PI/2),null)
  assert.ok(shove([tram],0,2.6,-Math.PI/4).z>.9)
  // Once pushed to one side it stays on that side, even when its own lane drifts over the middle.
  assert.ok(shove([tram],3,-.2,-Math.PI/2).z<0)
  assert.ok(shove([tram],3,-.2,-Math.PI/2,2.3,1,{x:0,z:2.5}).z>=2.5)
  // Pushed clear really is clear.
  const o=shove([tram],2,.4,0)
  assert.equal(shove([tram],2+o.x,.4+o.z,0),null)
})
test('a tram claims the road ahead while it drives or pulls away, not while it stands',()=>{
  assert.equal(reach({wait:8,speed:0}),0)
  assert.equal(reach({wait:2,speed:0}),10)
  assert.equal(reach({wait:0,speed:9}),28.5)
  assert.equal(reach({state:'end',wait:0,speed:0}),0)
  const r=route([4,'1','Kopli',[0,0,200,0],[50,150]]),c=claim(r,60,10,0,0)
  assert.deepEqual(c.map(q=>Math.round(q.x*10)/10),[61.5,64.5,67.5])
  assert.ok(c.every(q=>q.hard&&q.claim&&Math.abs(q.z)<1e-9))
  assert.equal(claimBoxes(c).length,3)
})
test('a crossing car waits before the claimed road, a car alongside does not, and patience never pushes into a bus',()=>{
  const r=route([4,'1','Kopli',[0,0,200,0],[50,150]]),c=claim(r,60,20,0,0)
  // Crossing from the south heading north (-z, yaw 0), 8 m short of the track.
  assert.ok(clearance({x:66,y:0,z:8},0,false,c)<4)
  assert.equal(clearance({x:40,y:0,z:1.5},-Math.PI/2,false,c),Infinity)
  const body=[{x:66,y:0,z:0,a:-Math.PI/2,ride:true,flow:true,hard:true}]
  assert.ok(clearance({x:66,y:0,z:8},0,false,body,true)<4.5);assert.ok(clearance({x:66,y:0,z:8},0,false,body,2)<4.5)
  // B2136: past a car that stands across its way only after a long while (2).
  const car=[{...body[0],hard:false}];assert.ok(clearance({x:66,y:0,z:8},0,false,car,1)<4.5);assert.equal(clearance({x:66,y:0,z:8},0,false,car,2),Infinity)
})
test('the offset eases out fast and back slowly',()=>{
  const o={x:0,z:0}
  ease(o,{x:0,z:2.4},.1);assert.ok(Math.abs(o.z-.8)<1e-9)
  ease(o,null,.1);assert.ok(Math.abs(o.z-.68)<1e-9)
})
test('fast-forward goes to the chosen stop ahead and steps out beside the doors there',()=>{
  const r=route([1,'5','Männiku',[0,0,500,0],[100,200,300,400]])
  assert.equal(hurryTo({r,next:1,dest:3}),3)
  assert.equal(hurryTo({r,next:2,dest:1}),null)
  assert.equal(hurryTo({r,next:1,dest:null}),null)
  // A 12 m bus at stop 2 (x=300) in the lane 1.75 m right of the line: out on the kerb side.
  const q=stopExit(r,2,12,1.75)
  assert.ok(Math.abs(q.x-(300-6+3.5-3.5))<1e-6&&Math.abs(q.z-4.05)<1e-6)
})
test('B1982 the vehicles near a car are all whose pieces it could meet, in their order, and the lists are whole without it',()=>{
  let s=9,left=0;const r=()=>(s=s*16807%2147483647)/2147483647
  for(let n=0;n<400;n++){
    const live=Array.from({length:n%12},(_,i)=>{
      const k={sections:1+i%4,length:9+r()*18},x=r()*900-450,z=r()*900-450,a=r()*7,pieces=[]
      for(let j=0;j<k.sections;j++)for(const s of [-k.length/3,0,k.length/3])pieces.push({x:x+Math.sin(a)*(j*(k.length+.6)+s),z:z+Math.cos(a)*(j*(k.length+.6)+s)})
      return {k,x,z,pieces,claim:[{i}],boxes:[{i},{i}]}
    })
    const p={x:r()*400-200,z:r()*400-200},close=q=>Math.hypot(q.x-p.x,q.z-p.z)<14,all=live.flatMap(v=>v.pieces),near=gathered(live,'pieces',[],p)
    assert.deepEqual(near.filter(close),all.filter(close));left+=all.length-near.length
    assert.deepEqual(gathered(live,'claim',gathered(live,'pieces',[1])),[1,...all,...live.flatMap(v=>v.claim)])
    assert.deepEqual(gathered(live,'boxes'),live.flatMap(v=>v.boxes))
  }
  assert.ok(left>1000)
})
