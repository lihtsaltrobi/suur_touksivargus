import test from 'node:test'
import assert from 'node:assert/strict'
import {fare,graph,nearest,plan,offset,follower,pace,depot,cruise,ride,charge,lane,touches,room,speedTo,unstick,nodeKey} from '../public/taxi.js'

// A square block with a long way round, a footpath shortcut and a cul-de-sac.
const ways=[
  {line:[[0,0],[100,0],[100,100]],width:7},
  {line:[[0,0],[0,100],[100,100]],width:7},
  {line:[[0,0],[100,100]],width:2},
  {line:[[100,0],[250,0]],width:4},
  {line:[[400,400],[500,400]],width:7}
]

test('fares start at €3 and add €1 per full 100 m',()=>{
  assert.deepEqual([fare(0),fare(99),fare(100),fare(1250),fare(-5)],[3,3,4,15,3])
})

test('the street graph joins shared vertices and skips footpaths',()=>{
  const g=graph(ways)
  const links=n=>{const out=[];for(let l=n.first;l;l=l.next)out.push(l);return out}
  assert.equal(links(g.nodes.get(nodeKey(0,0))).length,2)
  assert.equal(links(g.nodes.get(nodeKey(100,0))).length,3)
  // The same way sent by two tiles adds no second edge, and near-equal vertices snap together.
  const twice=graph([...ways,{line:[[0,0],[100.04,0]],width:7}])
  assert.equal(twice.segments.length,g.segments.length)
})

test('nearest finds the closest street point',()=>{
  const n=nearest(graph(ways),50,-8)
  assert.equal(n.x,50);assert.equal(n.z,0);assert.equal(n.d,8)
})

test('a route follows the streets, not the footpath, and ends near the pin',()=>{
  const r=plan(ways,{x:5,z:-3},{x:104,z:96})
  assert.ok(Math.abs(r.length-(95+96))<1e-9,String(r.length))
  assert.deepEqual(r.points,[[5,0],[100,0],[100,96]])
  // Across the block the shorter side wins: 95+100+4 m, not 5+100+96 m.
  assert.equal(plan(ways,{x:5,z:-3},{x:96,z:110}).length,199)
  const back=plan(ways,{x:-3,z:95},{x:240,z:2})
  assert.deepEqual(back.points,[[0,95],[0,0],[100,0],[240,0]])
  const same=plan(ways,{x:10,z:1},{x:60,z:-1})
  assert.equal(same.length,50)
})

test('disconnected streets or no streets give no route',()=>{
  assert.equal(plan(ways,{x:5,z:0},{x:450,z:401}),null)
  assert.equal(plan([],{x:0,z:0},{x:9,z:9}),null)
})

test('the lane runs on the right and keeps its distance at corners',()=>{
  // Heading +x, the right-hand side is +z, as in traffic.js.
  const lane=offset([[0,0],[100,0],[100,100]],1.5)
  assert.deepEqual(lane[0],[0,1.5])
  assert.ok(Math.abs(lane[1][0]-98.5)<1e-9&&Math.abs(lane[1][1]-1.5)<1e-9,String(lane[1]))
  assert.deepEqual(lane[2],[98.5,100])
  // A turnaround at a dead end does not shoot off sideways.
  const u=offset([[0,0],[50,0],[0,0]],1.5)
  assert.ok(Math.hypot(u[1][0]-50,u[1][1])<=3.01)
})

test('the follower moves smoothly and stops at the end',()=>{
  const path=follower([[0,0],[50,0],[50,50]])
  assert.equal(path.length,100)
  let last=path.at(0)
  for(let d=.25;d<=100;d+=.25){
    const q=path.at(d)
    assert.ok(Math.hypot(q.x-last.x,q.z-last.z)<=.2501)
    assert.ok(Math.abs(Math.hypot(q.dx,q.dz)-1)<1e-9)
    last=q
  }
  assert.deepEqual([path.at(500).x,path.at(500).z],[50,50])
})

test('the taxi pulls away, cruises and brakes to a stop',()=>{
  assert.ok(pace(0,500)<5)
  assert.equal(pace(200,200),cruise)
  assert.ok(pace(200,.1)<2)
})

test('an ordered taxi sets off from a corner some way off',()=>{
  const g=graph(ways),n=depot(g,0,-5)
  assert.ok(n&&Math.hypot(n.x,n.z+5)>50)
  assert.equal(depot(graph([{line:[[0,0],[10,0]],width:7}]),0,0),null)
})

// B948: the ordered taxi prices and drives the map's own way (wayTo in trip-rules.js).
test('the taxi fare is fixed by the map way, refuses what no road reaches and never charges more',()=>{
  const way={points:[[0,0],[100,0],[100,96]],metres:196,ferry:false}
  assert.deepEqual(ride(way,{x:104,z:96}),{why:'',quote:fare(196),tail:4})
  // The last bit past the main roads is estimated from the straight line.
  assert.equal(ride(way,{x:100,z:196}).quote,fare(196+130))
  assert.match(ride(way,{x:100,z:500}).why,/Sihtkohta tee ei vii · lähim on 404 m/)
  assert.match(ride(null,{x:0,z:0}).why,/ei vii ühtegi teed/)
  assert.match(ride({...way,ferry:true},{x:104,z:96}).why,/praamiga ei sõida/)
  assert.match(ride({wait:true},{x:0,z:0}).why,/Otsin teed/)
  // Getting out early pays the meter, capped at the quote.
  assert.deepEqual([charge(5,150),charge(5,950),charge(5,0)],[4,5,3])
})

test('the taxi route is the map route: streets when loaded, country roads otherwise, ending at the pin',async()=>{
  const {wayTo}=await import('../public/trip-rules.js')
  const all=()=>true,none=()=>false
  const r=wayTo({streets:ways,net:null,loaded:all},{x:5,z:-3},{x:104,z:96})
  assert.deepEqual(r,{points:[[5,0],[100,0],[100,96]],metres:191,ferry:false})
  // Outside the loaded streets the country roads are needed: wait for them, then use them.
  assert.deepEqual(wayTo({streets:ways,net:null,loaded:none},{x:5,z:-3},{x:104,z:96}),{wait:true})
  const {network}=await import('../public/trip-rules.js')
  const net=network({roads:[[2,0,0,1,0,0,1000,0]]})
  const far=wayTo({streets:[],net,loaded:none},{x:0,z:5},{x:990,z:20})
  assert.deepEqual(far.points.at(-1),[990,0]);assert.equal(Math.round(far.metres),990)
  // The taxi follows that line on its right lane and stops at its end.
  const path=follower(offset(r.points)),end=path.at(path.length)
  assert.ok(Math.hypot(end.x-100,end.z-96)<lane+.01)
  for(let d=0;d<=path.length;d+=2){
    const q=path.at(d),off=Math.min(...[[[5,0],[100,0]],[[100,0],[100,96]]].map(([a,b])=>{
      const f=Math.max(0,Math.min(1,((q.x-a[0])*(b[0]-a[0])+(q.z-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2)))
      return Math.hypot(q.x-a[0]-f*(b[0]-a[0]),q.z-a[1]-f*(b[1]-a[1]))
    }))
    assert.ok(off<=lane*Math.SQRT2+.01,d+' '+off)
  }
})

// B976: the ordered taxi in traffic.
test('the taxi sees a car in its lane ahead, not one in the other lane or behind', () => {
  const path=follower([[0,0],[0,-200]])
  const car={x:0,y:0,z:-20,a:0,ride:true,type:'Car'}
  const r=room(path,0,[car],{y:0})
  assert.equal(r.by,car)
  // Nose at 2.3, the car's back at 20-2.65: about 15 m free.
  assert.ok(r.gap>14&&r.gap<16,String(r.gap))
  assert.equal(room(path,0,[{...car,x:-3.04}]).gap,Infinity)
  assert.equal(room(path,0,[{...car,z:10}]).gap,Infinity)
  assert.equal(room(path,0,[{...car,y:6}],{y:0}).gap,Infinity,'a bridge above')
  // Moved 3 m to the left it passes the car in its own lane.
  assert.equal(room(path,0,[car],{aside:3}).gap,Infinity)
  // Driving through: vehicles do not count, a walker still does.
  const walker={x:.5,y:0,z:-10}
  assert.equal(room(path,0,[car,walker],{ghost:true}).by,walker)
  assert.ok(touches(car,0,-17.5)&&!touches(car,2.2,-20)&&touches(walker,1.2,-10))
})
test('the taxi brakes smoothly to a stop short of what is ahead', () => {
  let v=15,d=0
  const obstacle=60
  for(let i=0;i<600;i++){const before=v;v=speedTo(v,1/60,cruise,obstacle-d);assert.ok(before-v<=.2,'no hard stop');d+=v/60}
  assert.ok(d<obstacle&&d>obstacle-1,String(d))
  assert.ok(v<.05)
  assert.equal(speedTo(0,.1,cruise,Infinity),.4,'pulls away gently')
  assert.equal(speedTo(10,.1,6,Infinity),6,'never faster than the pace')
})
test('a held-up taxi waits for people, passes a stopped car, and is never stuck for good', () => {
  const car={ride:true},walker={}
  assert.equal(unstick(3,car,true),'wait')
  assert.equal(unstick(7,car,true),'pass')
  assert.equal(unstick(7,car,false),'wait','oncoming traffic')
  assert.equal(unstick(21,car,false),'ghost')
  assert.equal(unstick(100,walker,true),'wait')
  assert.equal(unstick(100,null,true),'wait')
})

test('B1016: a route keeps to one-way streets, also round the block, unless nothing else leads there',()=>{
  // The long side of a block is one-way east; the way back goes round by the other three sides.
  const one={line:[[0,0],[200,0]],width:7,oneway:true},rest={line:[[200,0],[200,80],[0,80],[0,0]],width:7}
  assert.deepEqual(plan([one,rest],{x:20,z:1},{x:180,z:1}).points,[[20,0],[180,0]])
  const back=plan([one,rest],{x:180,z:1},{x:20,z:1})
  assert.deepEqual(back.points,[[180,0],[200,0],[200,80],[0,80],[0,0],[20,0]]);assert.equal(back.length,20+80+200+80+20)
  // A one-way street alone: better against it than no way at all.
  assert.equal(plan([one],{x:180,z:1},{x:20,z:1}).length,160)
  // A divided road: the pin by the far carriageway is reached on this one, not by going round its end.
  const far={line:[[200,-9],[0,-9]],width:7,oneway:true},ends=[{line:[[200,0],[200,-9]],width:7},{line:[[0,-9],[0,0]],width:7}]
  assert.ok(plan([one,far,...ends],{x:20,z:1},{x:150,z:-6}).length<135)
})

test('B1016: the ordered taxi sets off where the legal way to the pickup is short',()=>{
  // A one-way street east past the pickup: the taxi comes from the west end, though the east end is as near.
  const g=graph([{line:[[0,0],[100,0],[250,0],[400,0],[500,0]],width:7,oneway:true}]),n=depot(g,250,2)
  assert.ok(n.x<250);assert.equal(plan(g,n,{x:250,z:2}).length,250-n.x)
})
