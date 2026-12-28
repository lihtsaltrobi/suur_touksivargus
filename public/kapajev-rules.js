// B1568: Kapajev's chop shop in Hiinalinn, the big garage cooperative of Tartu. Kapajev (made up) buys any stolen car on
// the spot: it is driven into his box at the end of the garage rows, and the player helps him take it apart, a part at a
// time (wheels, doors, seats, the engine), each paid at once and put on his shelf; then the car is gone for everybody.
// He pays less than a fence with a list would, but asks nothing. A patrol car may come along the road past the door;
// working on while it looks in makes the police suspicious. Pure rules, so node tests can import them; kapajev-art.js
// builds the box, kapajev.js plays it.

// The garage rows: five double rows of boxes in the Tartu data (cities.bin, OSM buildings of 3.2 m, tile 401,381),
// in Jaamamõisa asum by Rõõmu tee on the north-east edge of the town, next to Annelinn. Their long sides run 57° from
// east towards south. The frame: u along the rows from their south ends to the north, v across them, 0 at the
// south-east corner of the first row (120323.5, 114221.7). The rows lie at v 0…17.5, 29…46.5, 54…70, 80…98 and
// 106…120, u about −3…97; a road crosses past their north ends at u ≈ 112 and their south ends at u ≈ −9.
const O={x:120323.5,z:114221.7},U=[.5409,.8411],V=[-U[1],U[0]]
import {isOwn} from './autod-rules.js' // B2066: a car of one's own is not his to take
export const frame={...O,a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:O.x+u*U[0]+v*V[0],z:O.z+u*U[1]+v*V[1]})
export const local=(x,z)=>{const dx=x-O.x,dz=z-O.z;return {u:dx*U[0]+dz*U[1],v:dx*V[0]+dz*V[1]}}
export const rows=[[0,17.5],[29,46.5],[54,70],[80,98],[106,120]]
export const road={u:112.3}
// His box: one more box at the north end of the second row, its open door to the road. Inside 4.8 × 7 m, 2.45 m high.
export const box={u0:99.4,u1:106.4,v:37.7,w:4.8,h:2.45,wall:.2}
export const door=world(box.u1,box.v)
export const middle=world((box.u0+box.u1)/2,box.v)
// Kapajev stands in the back corner, by the shelf on the back wall; the parts go on the shelf and on the floor by it.
export const kapajev={u:box.u0+.9,v:box.v+1.75}
export const shelf={u:box.u0+.3,v:box.v-.9,w:2.6,levels:[.55,1.15,1.75]}
export const spot=world(kapajev.u,kapajev.v)
export const reach=2.6
export const look={model:0,skin:0,hair:0,hairColor:6,gear:3,bag:3,jewel:0,fit:[10,3,1,3,2,2]} // grey hair, cap, overalls, boots
export const owns=(t,{x,z}=middle)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
export const clear=[middle.x,middle.z,9] // trees, benches and parked scooters keep off the box and its apron

// ---- The cars he takes: anything with four wheels that goes into the box. Not lorries, buses, bikes or patrol cars.
export const worth={Car:1,Estate:1,Wagon:.9,Saloon:1.1,Van:1.2,SUV:1.35,Crossover:1.9,Sport:2.6,Coupe:2.1,Pemm:1.5,Laada:.6,Aiksamm:.7,Aukude:1.6,Toidujota:1.5,Tosla:1.8,Hiiluks:1.4,Fantoom:3}
export const takes=v=>!!v&&!isOwn(v.id)&&Object.hasOwn(worth,v.type)&&!v.police&&!v.mupo&&!v.sank
// A car stands in the box: its middle inside, nose either way along the box.
export function inside(v){
  if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z))return false
  const {u,v:w}=local(v.x,v.z),turn=Math.abs(Math.sin((v.a||0)-frame.a+Math.PI/2))
  return u>box.u0+2&&u<box.u1+.3&&Math.abs(w-box.v)<1.1&&turn<.35
}

// ---- Taking it apart: the steps in order, each a part, how long it takes and what he pays for it.
export const parts={
  wheel:{name:'ratas',pay:12,ms:2200},
  door:{name:'uks',pay:16,ms:2800},
  seat:{name:'iste',pay:8,ms:1800},
  engine:{name:'mootor',pay:70,ms:5500},
}
const doors=type=>type==='Sport'||type==='Coupe'||type==='Aiksamm'?2:type==='Van'?3:4
export function plan(type){
  if(!Object.hasOwn(worth,type))return []
  return [...[0,1,2,3].map(i=>({part:'wheel',i})),...Array.from({length:doors(type)},(_,i)=>({part:'door',i})),
    {part:'seat',i:0},{part:'seat',i:1},{part:'engine',i:0}]
}
// The pay for a part: the make's worth, less for a car that was already knocked about (wear when it came in, 0…3).
export const price=(part,type,wear=0)=>Math.max(1,Math.round(parts[part].pay*(worth[type]||1)*(1-.12*Math.min(3,Math.max(0,wear||0)))))
export const total=(type,wear=0)=>plan(type).reduce((s,q)=>s+price(q.part,type,wear),0)
// The shared ride after a step, so everybody sees it go: a wheel off is a flat, doors and seats wear it down, the
// engine out and it is gone (null: the server drops the ride).
export function after(v,step){
  if(step.part==='engine')return null
  if(step.part==='wheel')return {...v,tyres:(v.tyres||0)|1<<step.i}
  return {...v,wear:Math.min(2.4,Math.round(((v.wear||0)+(step.part==='door'?.3:.15))*100)/100)}
}
// The job on one car: which car, its make and wear when he started, the next step, and the step under way (its start).
export const fresh=(v,now=0)=>({id:v.id,type:v.type,wear:v.wear||0,tyres:v.tyres||0,step:0,since:0,paid:0,at:now})
// The shared ride as the steps done so far leave it (null once the engine is out), from the car as it came in; the
// client sends it until the server has it, so a lost change is sent again and a repeated one changes nothing.
export const shape=(v,job)=>plan(job.type).slice(0,job.step).reduce((r,q)=>r&&after(r,q),{...v,wear:job.wear,tyres:job.tyres})
export function same(a,b){
  if(!a||!b)return !a&&!b
  return (a.wear||0)===(b.wear||0)&&(a.tyres||0)===(b.tyres||0)
}
export const current=job=>job?plan(job.type)[job.step]||null:null
export const done=job=>!!job&&job.step>=plan(job.type).length
export const begin=(job,now)=>job&&!job.since&&!done(job)?{...job,since:now}:job
export const stop=job=>job&&{...job,since:0}
export const progress=(job,now)=>job?.since?Math.min(1,(now-job.since)/parts[current(job).part].ms):0
// A step that has run its time: the part is off and paid, the next one waits.
export function finish(job,now){
  if(!job?.since||progress(job,now)<1)return {job,pay:0,step:null}
  const step=current(job),pay=price(step.part,job.type,job.wear)
  return {job:{...job,step:job.step+1,since:0,paid:job.paid+pay},pay,step}
}
// He does not work with the police on the player's tail.
export const hot=wanted=>wanted>0

// ---- The patrol: now and then a patrol car comes along the road past the door, and whoever is still at work while it
// can look in gets the police suspicious (the car-theft heat of chase.js).
export const patrol={from:-70,to:170,speed:8.5,gap:50e3,chance:.035,sees:16}
export const pathMs=(patrol.to-patrol.from)/patrol.speed*1000
// Where it is t ms after it set off (null once it has passed), nose along the road (+v).
export function patrolAt(t){
  if(t<0||t>pathMs)return null
  const v=patrol.from+t/1000*patrol.speed,q=world(road.u,v)
  return {...q,v,a:frame.a-Math.PI}
}
// Whether a pass starts this second: only during a job, not too soon after the last, r random 0…1.
export const starts=(working,now,last,r)=>working&&now-last>patrol.gap&&r<patrol.chance
export const looksIn=car=>!!car&&Math.abs(car.v-box.v)<patrol.sees
export const suspicious=(car,working)=>working&&looksIn(car)
