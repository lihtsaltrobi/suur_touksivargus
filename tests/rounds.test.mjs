import test from 'node:test'
import assert from 'node:assert/strict'
import {network,edgeBetween,drive,driving,onWay} from '../public/traffic.js'
import {onward,heading,survey,round,passage,pack,unpack} from '../public/rounds.js'
import {lanePath,thin} from '../public/lane-path.js'

// B1441: the traffic never turns right back on a street: it drives a round, or on until it is out of sight.
const speed=7,step=1/60,key=([x,z])=>x+','+z
const turnOf=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
// Spots where the car has turned right round within 2 s and 9 m, and the sharpest jerk of its heading.
function check(path,name){
  const at=[];for(let t=0;t<path.seconds;t+=step)at.push(path.at(t))
  for(let i=1;i<at.length;i++){
    if(at[i].gone||at[i-1].gone)continue
    const moved=Math.hypot(at[i].x-at[i-1].x,at[i].z-at[i-1].z)
    assert.ok(moved<speed*step*1.05,name+': jumped '+moved+' m at '+key([at[i].x,at[i].z]))
    assert.ok(turnOf(at[i].heading,at[i-1].heading)<.35,name+': spun at '+key([at[i].x,at[i].z]))
    const o=at[i-120];if(o&&!o.gone)assert.ok(turnOf(at[i].heading,o.heading)<2.6||Math.hypot(at[i].x-o.x,at[i].z-o.z)>9,name+': turned right back at '+key([at[i].x,at[i].z]))
  }
  return at
}
const grid=(n,d)=>{const out=[];for(let i=0;i<=n;i++){out.push({line:Array.from({length:n+1},(_,k)=>[k*d,i*d]),width:7});out.push({line:Array.from({length:n+1},(_,k)=>[i*d,k*d]),width:7})}return out}

test('turn rules at a junction and where a street only bends',()=>{
  const exit=(x,z)=>{const l=Math.hypot(x,z);return {near:[x/l,z/l],far:[x/l,z/l]}},back=exit(1,-10),right=exit(10,0)
  assert.deepEqual(onward([0,1],[back,right]),[right])
  assert.deepEqual(onward([0,1],[back]),[],'a car does not turn back even where nothing else leaves')
  assert.deepEqual(onward([0,1],[exit(10,-9)],[],true).length,1,'a street may bend sharply')
  // Came west, turned south a few metres ago; turning east now would be a U-turn round a short link.
  let ref=heading([null,0,null],[-1,0],25);ref=heading(ref,[0,1],8)
  const east=exit(30,0),south=exit(0,30)
  assert.deepEqual(onward([0,1],[east,south],[ref[0],ref[2]]),[south])
})
test('every car in a town drives a round, smoothly and without turning back',()=>{
  const nodes=network(grid(5,90))
  for(let seed=0;seed<24;seed++){
    const a=[(seed%5)*90,90*(seed%4)],b=[a[0]+90,a[1]],first=edgeBetween(nodes,a,b),legs=round(nodes,first,a,seed,5,320)
    assert.ok(legs,'a round for seed '+seed)
    legs.forEach((l,i)=>assert.equal(key(l.to),key(legs[(i+1)%legs.length].from)))
    const at=check(drive(nodes,first,a,seed,5,320,speed),'seed '+seed)
    assert.ok(at.every(q=>!q.gone))
    assert.ok(Math.hypot(at[0].x-at.at(-1).x,at[0].z-at.at(-1).z)<.3,'closed')
  }
})
test('a car keeps to the right-hand lane',()=>{
  const nodes=network(grid(3,100)),path=drive(nodes,edgeBetween(nodes,[0,0],[100,0]),[0,0],2,5,320,speed)
  for(let t=0;t<path.seconds;t+=.5){
    const q=path.at(t),near=v=>Math.abs(v-Math.round(v/100)*100),along=Math.abs(Math.sin(q.heading))>.999?'x':Math.abs(Math.cos(q.heading))>.999?'z':null
    if(!along||along==='x'&&near(q.x)<15||along==='z'&&near(q.z)<15)continue
    const side=along==='x'?(q.z-Math.round(q.z/100)*100)*Math.sign(Math.sin(q.heading)):-(q.x-Math.round(q.x/100)*100)*Math.sign(Math.cos(q.heading))
    assert.ok(Math.abs(side-1.52)<.02,'lane '+side)
  }
})
test('no round on a lone road or a village street: from one end to the other, and over again out of sight',()=>{
  // A street drawn in many short pieces with a side street halfway.
  const nodes=network([{line:Array.from({length:41},(_,i)=>[i*30,0]),width:7},{line:[[600,0],[600,80]],width:7}])
  for(let seed=0;seed<6;seed++){
    const first=edgeBetween(nodes,[300,0],[330,0]);assert.equal(round(nodes,first,[300,0],seed,5,320),null)
    const legs=passage(nodes,first,[300,0],seed,5);legs.slice(1).forEach((l,i)=>assert.equal(key(l.from),key(legs[i].to)))
    const at=check(drive(nodes,first,[300,0],seed,5,320,speed),'seed '+seed),ends=at.slice(0,at.findIndex(q=>q.gone))
    assert.ok(at.some(q=>q.gone));assert.ok(Math.hypot(ends.at(-1).x-ends[0].x,ends.at(-1).z-ends[0].z)>500)
  }
})
// A two-way road from the north parts at the origin into a one-way pair; a cross street joins their far ends.
const split=[
  {line:[[0,100],[0,0]],width:15},
  {line:[[0,0],[6,-30],[12,-150]],width:8,oneway:true},
  {line:[[-12,-150],[-6,-30],[0,0]],width:7,oneway:true},
  {line:[[12,-150],[-12,-150]],width:7},
  {line:[[12,-150],[80,-150]],width:7},{line:[[-12,-150],[-80,-150]],width:7},
]
test('where a road splits nobody turns from one carriageway into the other or drives against the traffic',()=>{
  const nodes=network(split)
  for(let seed=0;seed<24;seed++)for(const [a,b] of [[[-6,-30],[0,0]],[[0,100],[0,0]],[[6,-30],[12,-150]]]){
    const first=edgeBetween(nodes,a,b)
    for(const l of round(nodes,first,a,seed,5,400)||passage(nodes,first,a,seed,5)){const e=edgeBetween(nodes,l.from,l.to);assert.ok(!e.oneway||key(e.a)===key(l.from))}
    check(drive(nodes,first,a,seed,5,400,speed),a+' seed '+seed)
  }
})
test('a lorry keeps to streets wide enough for it',()=>{
  const ways=grid(3,100);ways[0].width=ways[3].width=5
  const nodes=network(ways),s=survey(nodes,7);assert.ok(s.list.length&&s.list.every(q=>q.e.width>=7))
  assert.equal(survey(nodes,7),s,'found once for the tile')
})
test('over to another lane gradually, and round close corners without a zigzag',()=>{
  const leg=(from,to,width=7)=>({from,to,width,len:Math.hypot(to[0]-from[0],to[1]-from[1])}),offset=l=>l.width/4
  const wider=lanePath([leg([0,0],[60,0],6),leg([60,0],[62,0],14),leg([62,0],[120,0],14)],offset)
  for(let i=1;i<wider.length;i++){const dx=wider[i][0]-wider[i-1][0],dz=wider[i][1]-wider[i-1][1];assert.ok(dx>0&&Math.abs(dz)<dx*.4,'sideways at '+wider[i])}
  assert.ok(Math.abs(wider[0][1]-1.5)<.01&&Math.abs(wider.at(-1)[1]-3.5)<.01)
  // Right, and right again 2 m on: the short piece between lies wholly inside the corner.
  const tight=lanePath([leg([0,0],[50,0]),leg([50,0],[50,2]),leg([50,2],[10,30])],offset)
  for(let i=2;i<tight.length;i++){const u=[tight[i-1][0]-tight[i-2][0],tight[i-1][1]-tight[i-2][1]],v=[tight[i][0]-tight[i-1][0],tight[i][1]-tight[i-1][1]];assert.ok(u[0]*v[0]+u[1]*v[1]>=0,'back at '+tight[i-1])}
})
test('streets past the tile come as rows of numbers and join the tile exactly',()=>{
  const way={line:[[-67.8,211.3],[-64,202.4],[117890.1,-3.7]],width:5.5,oneway:true,lanes:2}
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack(way)))),way)
  const bow=Array.from({length:41},(_,i)=>[i,Math.sin(i/13)*8]),few=thin(bow,p=>p===bow[20])
  assert.ok(few.length<14&&few.includes(bow[20])&&few[0]===bow[0]&&few.at(-1)===bow[40])
})
test('B1982 a car\'s way found in steps, others searching between them, is the one found at once',()=>{
  const nodes=network(grid(9,60)),street=nodes.values().next().value[0]
  let steps=0,disturbed=0
  for(const seed of [3,8,17,42]){
    const want=drive(nodes,street,street.a,seed,4,900,7),job=driving(nodes,street,street.a,seed,4,900,7)
    let r=job.next()
    // No step of a build has begun here, so it stops wherever it may.
    while(!r.done){steps++;if(steps%5===0&&disturbed++<12)drive(nodes,street,street.a,seed+1,4,900,7);r=job.next()}
    assert.equal(r.value.seconds,want.seconds)
    for(let s=0;s<want.seconds;s+=want.seconds/40)assert.deepEqual(r.value.peek(s),want.peek(s))
  }
  assert.ok(steps>20,steps+' steps')
})

// B2337: a trip that stopped in the middle of a road that goes on held up everybody behind it.
test('B2337 a trip goes on past its free end to where the road ends, a lorry over a narrower road too',()=>{
  const way=(x,w)=>({name:'Tee',width:w,line:[[x,0],[x+100,0]]}),nodes=network(Array.from({length:24},(_,i)=>way(i*100,i<4?5.5:7)))
  const legs=passage(nodes,edgeBetween(nodes,[1200,0],[1300,0]),[1200,0],3,6.5),run=legs.slice(0,legs.free).reduce((n,l)=>n+Math.hypot(l.to[0]-l.from[0],l.to[1]-l.from[1]),0)
  const from=legs[0].from[0],to=legs.at(-1).to[0]
  assert.ok(legs.free<legs.length);assert.ok(legs[legs.free].to[0]>=400&&run<=2000,'free no later than before: '+run)
  assert.equal(to,0,'over the narrow part to where the road ends, from '+from)
})
test('B2337 who may go from the road goes when nobody looks, drives on while somebody does and stops only at the real end',()=>{
  const trip=()=>onWay({line:[[0,0],[1000,0]],closed:false,free:400},10)
  let way=trip(),last=way.now(0,()=>true,'told'),t=0;const run=(to,seen)=>{for(;t<to;t+=.1){const q=way.now(t,seen);if(!q.gone)assert.ok(q.x>=last.x-.01,'never back');last={...q}}}
  run(60,()=>true);assert.ok(!last.gone&&last.x>500&&!last.stopped)
  run(63,()=>false);assert.ok(last.gone,'gone within a second or so of nobody looking')
  way=trip();t=0;last=way.now(0,()=>true,'told');run(way.ends+20,()=>true);assert.ok(last.stopped&&last.x>990)
  way=trip();t=0;last=way.now(0,()=>true,'told');run(39,()=>false);assert.ok(!last.gone,'not before');run(44,()=>false);assert.ok(last.gone)
})
