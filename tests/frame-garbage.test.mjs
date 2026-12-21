// B1730: functions asked many times a frame were rewritten to leave no garbage. Each gives what the plain way of
// writing it, kept here, gives.
import test from 'node:test'
import assert from 'node:assert/strict'
import {trafficObstacles,nearbyPeople} from '../public/spacing.js'
import {swerve,look} from '../public/give-way-rules.js'
import {sampler} from '../public/traffic.js'
import {trains,cars,closed,crossings} from '../public/trains-rules.js'
import {route,point,laneSide} from '../public/transit.js'
import {doorsAt} from '../public/transit-folk-rules.js'
import {terrain,datum} from '../public/streets.js'

let seed=1
const u=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)

test('a walker steps aside for the same one whether it looks at everybody or only at those the grid gives',()=>{
  let aside=0
  for(let f=0;f<20;f++){
    const walkers=Array.from({length:300},()=>({actor:{position:{x:u(-90,90),y:u(0,2),z:u(-90,90)}}})),all=[]
    trafficObstacles(all,[],[],[{walkers,cars:[]}])
    for(const {actor:{position:q}} of walkers){
      const a=u(0,6.28),near=nearbyPeople(all,q.x,q.z,look+.1,[]),want=swerve(q.x,q.z,q.y,Math.sin(a),Math.cos(a),all,q)
      if(want)aside++
      assert.ok(near.length<40)
      assert.deepEqual(swerve(q.x,q.z,q.y,Math.sin(a),Math.cos(a),near,q),want)
    }
  }
  assert.ok(aside>50)
})

test('the heading on a path eases towards the next edge and from the last one',()=>{
  const points=[[0,0],[10,0],[10,8],[-4,9],[0,0]],way=sampler(points,2)
  const edges=points.slice(1).map((b,i)=>{const a=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len}})
  let from=0
  for(const [i,e] of edges.entries()){
    for(let d=.05;d<e.len;d+=.3){
      const half=Math.min(2.2,e.len/2),back=d<half,left=back?d:e.len-d;let hx=e.dx,hz=e.dz
      if(left<half){const o=edges[(i+(back?3:1))%4],f=.5*(1-left/half);hx+=(o.dx-hx)*f;hz+=(o.dz-hz)*f}
      const q=way.at((from+d)/2),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ${b}`)
      close(q.x,e.a[0]+e.dx*d);close(q.z,e.a[1]+e.dz*d);close(q.heading,Math.atan2(hx,hz))
    }
    from+=e.len
  }
})

test('a crossing is closed when a car of a moving train is at it or it will be there in seven seconds',()=>{
  let shut=0
  for(let t=0;t<840;t+=3){
    const list=trains(1.7e9+t),gates=closed(list);shut+=gates.length
    // A train whose own cars stand over the crossing always closes it.
    for(const train of list)if(train.speed)for(const c of cars(train))for(const q of crossings)if(Math.hypot(c.x-q[0],c.z-q[1])<3)assert.ok(gates.includes(q))
  }
  assert.ok(shut>20)
})

test('a point of a route, its lane and the doors at a stop',()=>{
  const r=route([1,'1','x',[0,0,100,0,0,100],[50,150]])
  assert.deepEqual(point(r,50,2),{x:50,z:2,dx:1,dz:0})
  assert.deepEqual(point(r,150,2),{x:98,z:50,dx:0,dz:1})
  assert.equal(laneSide(r,50,1.5),1.5)
  const before=doorsAt(r,0)
  assert.equal(doorsAt(r,0),before,'worked out once')
  r.lanes=[[0,200,4]]
  assert.equal(laneSide(r,50,1.5),4)
  assert.ok(doorsAt(r,0)[0].z>before[0].z,'and again when the line gets its bus lanes')
})

test('the ground between the points of the height model, flat round the plaza',()=>{
  const step=300/16,grid=Float32Array.from({length:289},()=>u(0,40)),smooth=r=>{const t=Math.max(0,Math.min(1,(r-32)/58));return t*t*(3-2*t)}
  for(const x0 of [0,300])for(let n=0;n<500;n++){
    const tile={x:x0,z:0,grid,ways:[]},x=x0+u(-149,149),z=u(-149,149),U=(x-x0+150)/step,V=(z+150)/step,i=Math.floor(U),j=Math.floor(V),a=U-i,b=V-j
    const h=(p,q)=>(grid[(j+q)*17+i+p]-datum)*smooth(Math.hypot(x0-150+(i+p)*step,-150+(j+q)*step))
    const want=a+b<=1?h(0,0)*(1-a-b)+h(1,0)*a+h(0,1)*b:h(1,1)*(a+b-1)+h(1,0)*(1-b)+h(0,1)*(1-a)
    assert.ok(Math.abs(terrain(tile,x,z)-want)<1e-6)
  }
})
