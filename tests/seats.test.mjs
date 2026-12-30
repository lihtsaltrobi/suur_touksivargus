import test from 'node:test'
import assert from 'node:assert/strict'
import {layouts,capacity,seatOf,crew,together,choose,offer,riding,seatPose,exits,sit,passengers,walkPace,mostSeats} from '../public/seats.js'
import {vehicles} from '../public/motion.js'

const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-9)

test('cars, SUVs, estates and vans seat three passengers, the sports car, motorbike and scooter one',()=>{
  assert.deepEqual(['Car','SUV','Estate','Van','Sport','Coupe','Crossover','Pemm','Laada','Aiksamm','Aukude','Toidujota','Tosla','Hiiluks','Fantoom','Moto','Bolt','Tram'].map(capacity),[3,3,3,3,1,1,3,3,3,1,3,3,3,3,3,1,1,0])
  for(const type in layouts){
    if(layouts[type].craft)continue // B2079: craft-mates.test.mjs
    const {seats}=layouts[type],{r,length}=vehicles[type]
    // Seats stay within the body, the front passenger first, and no two share a spot.
    for(const [x,z] of seats)assert.ok(Math.abs(x)<r&&Math.abs(z)<length+r)
    if(seats.length)assert.ok(seats[0][1]<=Math.min(...seats.map(s=>s[1])))
    assert.equal(new Set(seats.map(String)).size,seats.length)
  }
})

test('B2188: the people carrier seats seven with the driver, in three rows; the other cars as they did',()=>{
  assert.equal(capacity('Turist'),6);assert.equal(mostSeats,6);assert.ok(seatOf({seat:{with:4,at:6}}))
  assert.equal(new Set(layouts.Turist.seats.map(s=>Math.round(s[1]*2))).size,3)
  for(const type in layouts)if(!layouts[type].craft&&type!=='Turist')assert.ok(capacity(type)<=(type==='Kolija'||type==='Maaristleja'?5:4),type) // B2132: the van and the big off-roader
  const full=[1,2,3,4,5].map(at=>({id:at+1,seat:{with:1,at}}));assert.equal(choose(full,9,1,'Turist'),6)
  assert.equal(choose([...full,{id:8,seat:{with:1,at:6}}],9,1,'Turist'),0)
})

test('a seat field is read only when it names a driver and a seat number',()=>{
  assert.deepEqual(seatOf({seat:{with:4,at:2,type:'Car'}}),{with:4,at:2})
  for(const seat of [undefined,null,{with:'4',at:1},{with:4,at:0},{with:4,at:7},{with:0,at:1},[4,1],'4:1'])assert.equal(seatOf({seat}),null)
  assert.equal(seatOf(undefined),null)
})

test('the driver and passengers of one vehicle are together, nobody else',()=>{
  const driver={id:1,ride:'Car'},rider={id:2,seat:{with:1,at:1}},walker={id:3},other={id:4,ride:'Car'}
  assert.equal(crew(driver,1),1);assert.equal(crew(rider,2),1);assert.equal(crew(walker,3),0)
  const me={seat:{with:1,at:2}}
  assert.ok(together(driver,me,5)&&together(rider,me,5))
  assert.ok(!together(walker,me,5)&&!together(other,me,5))
  assert.ok(together(rider,{ride:'Car'},1))
  assert.ok(!together(walker,{},5))
})

test('seats go to the first claim, the lower id wins a tie and a full vehicle has no seat',()=>{
  const at=(id,n,driver=1)=>({id,seat:{with:driver,at:n}})
  assert.equal(choose([],5,1,'Car'),1)
  assert.equal(choose([at(2,1)],5,1,'Car'),2)
  assert.equal(choose([at(2,1),at(3,1,9)],5,1,'Car'),2)
  // Both pressed E at once and claimed seat 1: the lower id stays, the higher moves on.
  assert.equal(choose([at(7,1)],5,1,'Car',1),1)
  assert.equal(choose([at(5,1)],7,1,'Car',1),2)
  assert.equal(choose([at(2,1),at(3,2),at(4,3)],5,1,'Car'),0)
  assert.equal(choose([at(2,1),at(3,2)],5,1,'Van'),3)
  assert.equal(choose([at(2,1)],5,1,'Bolt'),0)
  assert.equal(choose([at(2,1)],5,1,'Moto',1),0)
  assert.equal(choose([at(2,1)],1,1,'Moto',1),1)
  // Every player reaches the same unique seats from the same broadcast.
  let players=[at(3,1),at(8,1),at(5,1)]
  for(let round=0;round<3;round++)players=players.map(q=>at(q.id,choose(players,q.id,1,'Car',q.seat.at)))
  assert.deepEqual(players.map(q=>q.seat.at),[1,3,2])
})

test('a ride is offered beside a slow driver with a free seat, never at speed or out of reach',()=>{
  const me={x:0,y:0,z:0,room:'city'},car={id:2,ride:'Car',x:2,y:0,z:0,a:0,room:'city',speed:0}
  assert.deepEqual(offer([car],9,me),{with:2,at:1,type:'Car',d:2})
  assert.equal(offer([{...car,speed:walkPace+.1}],9,me),null)
  assert.equal(offer([{...car,speed:-walkPace}],9,me)?.with,2)
  assert.equal(offer([{...car,x:3.5}],9,me),null)
  assert.equal(offer([{...car,ride:'Bolt'}],9,me)?.type,'Bolt')
  assert.equal(offer([{...car,ride:'Bolt',x:2.6}],9,me),null)
  assert.equal(offer([{...car,ride:'Van',x:2.9}],9,me)?.at,1)
  assert.equal(offer([{...car,wear:3}],9,me),null)
  assert.equal(offer([{...car,y:2}],9,me),null)
  assert.equal(offer([{...car,ride:'Moto'},{id:3,seat:{with:2,at:1}}],9,me),null)
  assert.equal(offer([car,{...car,id:4,x:1}],9,me).with,4)
  assert.equal(offer([car,{id:3,seat:{with:2,at:1}}],9,me).at,2)
})

test('the ride ends when the driver leaves, gets out, crashes off or wrecks the vehicle',()=>{
  const d={room:'city',ride:'Car'}
  assert.equal(riding(d,'Car',0),'')
  assert.equal(riding(undefined,'Car',0),'gone')
  assert.equal(riding({...d,room:'arena'},'Car',0),'gone')
  assert.equal(riding({...d,ride:''},'Car',0),'out')
  assert.equal(riding({...d,ride:'Van'},'Car',0),'out')
  assert.equal(riding({...d,wear:3},'Car',0),'wreck')
  assert.equal(riding({...d,ride:'',fall:1000},'Moto',2000),'crash')
  assert.equal(riding({...d,ride:'',fall:1000},'Moto',3000),'out')
})

test('seats and exits turn with the vehicle, beside the seat on its own side first',()=>{
  // Facing -z the right-hand side is +x; turned a quarter left it faces -x and the right is -z.
  assert.ok(near(Object.values(seatPose({x:10,y:1,z:5,a:0},'Car',1)),[10.42,1,4.95,0]))
  const turned=seatPose({x:0,y:0,z:0,a:Math.PI/2},'Car',1)
  assert.ok(near([turned.x,turned.z],[-.05,-.42]))
  assert.ok(near(exits({x:0,z:0,a:0},'Car',1)[0],[1.5,-.05]))
  assert.ok(near(exits({x:0,z:0,a:0},'Car',2)[0],[-1.5,.85]))
  assert.ok(near(exits({x:0,z:0,a:0},'Car',2)[1],[1.5,.85]))
  assert.ok(near(exits({x:0,z:0,a:0},'Moto',1)[2],[0,1.4]))
})

const v3=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}})
const actor=(x=0,z=0,a=0)=>{const o={position:v3(),rotation:v3()};o.position.set(x,0,z);o.rotation.set(0,a,0);return o}

test('a passenger model sits in its seat, posed and scaled, and leans with a motorbike',()=>{
  const posed=[]
  // The body keeps its own 1.8 m scale; a seat scales relative to it.
  const scale=s=>({s,clone(){return scale(this.s)},copy(b){this.s=b.s;return this},multiplyScalar(k){this.s*=k;return this}})
  const o=actor(),body={position:v3(),scale:scale(.9),userData:{animate:(...args)=>posed.push(args)}}
  o.body=body
  const bike=actor(4,0);bike.bike={rotation:{z:.3}}
  sit(o,bike,'Moto',1,2)
  assert.ok(near([o.position.x,o.position.z,o.rotation.z],[4,.45,.3]))
  assert.deepEqual(posed,[[2,false,'Moto']])
  assert.equal(body.scale.s,.9)
  sit(o,actor(),'Bolt',1,3)
  assert.deepEqual(posed.at(-1),[3,false,'Bolt'])
  assert.equal(body.position.y,.23)
  sit(o,actor(7,0),'Car',4,2)
  assert.equal(o.position.x,0)
  sit(o,actor(1,0),'Car',1,2)
  assert.ok(Math.abs(body.scale.s-.72)<1e-9)
})

test('a local passenger follows the vehicle and steps out beside it when the driver gets out',()=>{
  const p={x:0,y:0,z:0,a:0,room:'city'},toasts=[],sent=[]
  const driver={id:2,name:'Mari',ride:'Car',room:'city',x:2,y:0,z:0,a:0,speed:0}
  let list=[driver],wall=false,all=null
  const actors=new Map([[2,actor(2,0)]])
  const seats=passengers({p,actors,net:{id:9,now:()=>0,update:()=>sent.push({...p})},others:()=>list,players:()=>all||list,toast:m=>toasts.push(m),
    name:id=>id===2?'Mari':'P'+id,blocked:x=>wall&&x>5,reset(){}})
  const lift=seats.offer()
  seats.board(lift)
  assert.deepEqual(sent.at(-1).seat,{with:2,at:1,type:'Car'})
  actors.get(2).position.set(5,0,-3)
  seats.update()
  assert.ok(near([p.x,p.z],[5.42,-3.05]))
  assert.equal(seats.heard().ride,'Car')
  // The right-hand side is a wall here, so the passenger gets out on the left.
  wall=true;list=[{...driver,ride:''}]
  seats.update()
  assert.equal(p.seat,undefined)
  assert.ok(near([p.x,p.z],[3.5,-3.05]))
  assert.deepEqual(toasts,['Mari läks maha'])
  assert.equal(seats.heard(),p)
  // A driver who went through a door (still online, another room) puts the passenger out at once.
  seats.board(lift);list=[]
  all=[{...driver,room:'shop-1'}]
  seats.update()
  assert.equal(p.seat,undefined)
  assert.equal(toasts.at(-1),'Mari läks ära')
})

test('the driver hears who gets in and out',()=>{
  const p={x:0,y:0,z:0,a:0,ride:'Car',room:'city'},toasts=[]
  let list=[]
  const seats=passengers({p,actors:new Map(),net:{id:1,now:()=>0,update(){}},others:()=>list,toast:m=>toasts.push(m),
    name:id=>'P'+id,blocked:()=>false,reset(){}})
  seats.update()
  list=[{id:3,seat:{with:1,at:1}},{id:4,seat:{with:7,at:1}}]
  seats.update();seats.update()
  list=[]
  seats.update()
  assert.deepEqual(toasts,['P3 tuli kaasa','P3 läks maha'])
  // A driver who got out first is not told about passengers leaving after.
  list=[{id:3,seat:{with:1,at:1}}];seats.update()
  p.ride='';list=[];seats.update()
  assert.deepEqual(toasts,['P3 tuli kaasa','P3 läks maha','P3 tuli kaasa'])
})
