// B956: what a wall does to a vehicle and to a walker (public/wall-hit-rules.js, physics.js drive(), movement.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drive,vehicles,lastHit} from '../public/physics.js'
import {normalAt} from '../public/crash.js'
import {inside,solid} from '../public/city.js'
import {rebound,springy,slideAlong,deflect} from '../public/wall-hit-rules.js'

const R=Math.PI/180
// A long wall 12 m ahead of a vehicle that drives along -z, turned so that it is met at deg degrees from along it.
const wallAt=deg=>solid(0,-12,300,1,3,Math.PI/2-deg*R)
function run(ride,speed,deg,{fps=60,secs=3,after=Infinity,throttle=0,walls=[wallAt(deg)]}={}){
  const p={ride,x:0,y:0,z:0,a:0,speed},blows=[];let turn=0,since=null
  for(let i=0;i<secs*fps;i++){
    const a=p.a,impact=drive(p,throttle,1/fps,walls,[])
    turn=Math.max(turn,Math.abs(p.a-a)*fps/60)
    if(impact){blows.push(impact);since??=i}
    if(since!==null&&i-since>=after*fps)break
  }
  return {p,blows,turn:turn/R,v:Math.hypot(p.speed,p.side||0)}
}

test('a car that meets a wall at a slant is turned along it over many frames and drives on, not stopped dead or snapped round',()=>{
  // Before: over 30° it stopped dead, under 30° its nose turned all the way within one frame.
  for(const [deg,least] of [[15,.79],[29,.6],[31,.6],[45,.3]]){
    const {p,turn,v}=run('Car',14,deg,{after:.5})
    assert.ok(v>14*least,deg+'° keeps '+(v/14).toFixed(2))
    assert.ok(turn<6,deg+'° turns '+turn.toFixed(1)+'° in a frame')
    assert.ok(p.a<0,'away from the wall')
  }
  // Nothing jumps at 30°, or anywhere.
  let last=null
  for(let deg=10;deg<=80;deg+=2){const {v}=run('Car',14,deg,{after:.2});if(last!==null)assert.ok(Math.abs(v-last)<2,deg+'° '+last+' '+v);last=v}
})
test('straight into a wall it stops and springs back a little; the blow is the speed into the wall, as it was',()=>{
  const {p,blows}=run('Car',14,90,{after:.05})
  assert.equal(blows.length,1);assert.ok(blows[0]>13&&blows[0]<14)
  assert.ok(p.speed<0&&p.speed>-3,'back: '+p.speed)
  assert.ok(Math.abs(run('Car',14,35,{after:.02}).blows[0]-13.7*Math.sin(35*R))<.4)
  assert.ok(springy(1)>springy(20)&&springy(20)>.05&&springy(.3)===0)
})
test('30, 60 and 144 frames a second give the same crash',()=>{
  for(const [ride,v] of [['Car',14],['Sport',25],['Van',14],['Bolt',5.5]])for(const deg of [12,25,40,55]){
    const all=[30,60,144].map(fps=>run(ride,v,deg,{fps,after:.6})),vs=all.map(o=>o.v),as=all.map(o=>o.p.a/R)
    assert.ok(Math.max(...vs)-Math.min(...vs)<1.3,ride+' '+deg+'° '+vs.map(q=>q.toFixed(1)))
    if(ride!=='Bolt')assert.ok(Math.max(...as)-Math.min(...as)<12,ride+' '+deg+'° heading '+as.map(q=>q.toFixed(0)))
  }
})
test('no vehicle goes through a thin wall or into it, at any speed, angle and frame rate',()=>{
  for(const ride of ['Car','Sport','Truck','Bolt','Moto','Aiksamm','Quad'])for(const speed of [6,20,vehicles[ride].speed])for(const deg of [10,30,50,70,90])for(const fps of [14,60]){
    const thin=solid(0,-14,300,.05,3,Math.PI/2-deg*R),n=[Math.sin(thin.a),Math.cos(thin.a)],{r,length}=vehicles[ride]
    const side=q=>q.x*n[0]+(q.z+14)*n[1],start=Math.sign(side({x:0,z:0})),p={ride,x:0,y:0,z:0,a:0,speed}
    for(let i=0;i<fps*2;i++){
      drive(p,1,1/fps,[thin],[],{steer:Math.sin(i/9)})
      assert.ok(side(p)*start>0,[ride,speed,deg,fps].join(' ')+' went through')
      for(const o of [length,0,-length])assert.ok(side({x:p.x-Math.sin(p.a)*o,z:p.z-Math.cos(p.a)*o})*start>r-.12,[ride,speed,deg,fps].join(' ')+' is in the wall')
    }
  }
})
test('held against a wall a car stands still: no trembling, no blows, and it can back out',()=>{
  const wall=wallAt(90),p={ride:'Car',x:0,y:0,z:-7,a:0,speed:3}
  for(let i=0;i<180;i++)drive(p,1,1/60,[wall],[])
  const z=p.z;let most=0,blows=0
  for(let i=0;i<120;i++){blows+=drive(p,1,1/60,[wall],[]);most=Math.max(most,Math.abs(p.z-z))}
  assert.ok(most<.03,'moves '+most);assert.equal(blows,0)
  for(let i=0;i<90;i++)drive(p,-1,1/60,[wall],[])
  assert.ok(p.z>z+1)
})
test('in the corner of two walls it comes to rest and is not thrown about',()=>{
  const walls=[solid(0,-10,60,1,3),solid(-6,0,1,60,3)],p={ride:'Car',x:0,y:0,z:0,a:35*R,speed:14}
  for(let i=0;i<240;i++)drive(p,1,1/60,walls,[])
  const {x,z,a}=p;for(let i=0;i<60;i++)drive(p,1,1/60,walls,[])
  assert.ok(Math.hypot(p.x-x,p.z-z)<.3&&Math.abs(p.a-a)<.2,'still moves '+Math.hypot(p.x-x,p.z-z))
})
test('a scooter is turned along a wall as a wheel is, and thrown back only when it meets it squarely',()=>{
  const along=run('Bolt',5,40,{throttle:1}),square=run('Bolt',8,85,{after:.03})
  assert.ok(along.p.speed>5&&Math.abs(along.p.a/R+40)<3,'goes on along it: '+along.p.speed+' '+along.p.a/R)
  assert.ok(along.turn<=deflect.turn/60/R+1);assert.equal(along.blows.length,1,'one blow, not one a frame')
  assert.ok(square.p.speed<=.1)
  // A fast one is still thrown off as before (rides.js, over 6 m/s into the wall).
  assert.ok(run('Moto',20,40).blows[0]>12)
})
test('a car that catches up with one it cannot push goes on at its pace, dented by the difference only',()=>{
  const p={ride:'Car',x:0,y:0,z:0,a:0,speed:14},bus={type:'Van',x:0,z:-6,a:0,speed:10};let felt=0
  for(let i=0;i<60;i++){bus.z-=10/60;felt=Math.max(felt,drive(p,0,1/60,[],[bus],{shove:()=>false}))}
  assert.ok(felt>2&&felt<5,'felt '+felt);assert.ok(p.speed>7,'speed '+p.speed);assert.ok(lastHit.theirs<-9)
})
test('the push off a wall keeps the rules: no energy made, nothing taken along the wall but the rub',()=>{
  for(const w of [-3,0,3])for(const cx of [-.9,0,.9]){
    const o={...rebound('Car',0,0,6,-12,w,cx,-2.2,0,1)}
    if(!o.closing)continue
    const I=(1.95**2+4.48**2)/12,e=(x,z,q)=>x*x+z*z+I*q*q
    assert.ok(e(o.vx,o.vz,o.w)<=e(6,-12,w)+1e-6);assert.ok(o.vz>-12);if(!w)assert.ok(o.vx>=0&&o.vx<=6+1e-9)
  }
})
test('a post off the middle of the bumper turns the car round it, one in the middle does not',()=>{
  const go=x=>{const p={ride:'Car',x,y:0,z:0,a:0,speed:14};for(let i=0;i<120;i++)drive(p,0,1/60,[solid(0,-8,.24,.24,5)],[]);return p.a/R}
  assert.ok(Math.abs(go(0))<.5);assert.ok(go(.8)>8&&go(-.8)<-8,go(.8)+' '+go(-.8))
})
test('on foot one slides along a wall alike whichever way it is turned on the map, a box, a house line or a row of pieces',()=>{
  // Before: at a wall turned 45° to the map one stood still (0–16 % of the pace) from half of the directions.
  const step=4.7/120
  for(const kind of ['box','line','pieces'])for(let turn=0;turn<180;turn+=15)for(const from of [1,-1])for(const deg of [10,30,60]){
    const b=solid(0,0,60,1,5,turn*R),tx=b.c*from,tz=-b.s*from,nx=b.s,nz=b.c
    const at=(u,v)=>[b.c*u+nx*v,-b.s*u+nz*v],line=[at(-30,.5),at(30,.5),at(30,-9),at(-30,-9),at(-30,.5)],xs=line.map(q=>q[0]),zs=line.map(q=>q[1])
    const walls=kind==='box'?[b]:kind==='line'?[{line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}]:
      Array.from({length:40},(_,i)=>solid(...at((i-20)*1.5,0),1.5,1,5,turn*R))
    const dx=(tx*Math.cos(deg*R)-nx*Math.sin(deg*R))*step,dz=(tz*Math.cos(deg*R)-nz*Math.sin(deg*R))*step
    const p={x:nx*.85,z:nz*.85},hit=(x0,z0,x,z)=>walls.find(w=>inside(w,x,z,.32))
    let from0=null
    for(let i=0;i<240;i++){slideAlong(p,dx,dz,hit,normalAt);assert.ok(!hit(0,0,p.x,p.z));if(i===119)from0={...p}}
    const pace=Math.hypot(p.x-from0.x,p.z-from0.z)/(120*step)
    assert.ok(Math.abs(pace-Math.cos(deg*R))<.03,[kind,turn,from,deg,pace.toFixed(2)].join(' '))
  }
})
test('a car scrapes along a house front made of many pieces as along one wall',()=>{
  const go=walls=>run('Car',14,25,{walls,after:1}),one=go([wallAt(25)]),w=wallAt(25)
  const many=go(Array.from({length:100},(_,i)=>solid(w.x+w.c*(i-50)*1.5,w.z-w.s*(i-50)*1.5,1.5,1,3,w.a)))
  assert.ok(Math.abs(one.v-many.v)<1,one.v+' '+many.v)
})
test('on foot a corner stops, a courtyard wall pushes into the yard, and free ground is left alone',()=>{
  const walls=[solid(0,-2,20,1,3,.3),solid(-2,0,1,20,3,.3)],hit=(x0,z0,x,z)=>walls.find(w=>inside(w,x,z,.32)),p={x:0,z:0}
  for(let i=0;i<600;i++){const b=slideAlong(p,-.03,-.04,hit,normalAt);assert.ok(!hit(0,0,p.x,p.z));if(i>500)assert.ok(b)}
  const q={...p};for(let i=0;i<60;i++)slideAlong(p,-.03,-.04,hit,normalAt)
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.02,'rests')
  const free={x:0,z:0};assert.equal(slideAlong(free,.1,.2,()=>null,normalAt),null);assert.deepEqual(free,{x:.1,z:.2})
  const ring=(r)=>[[-r,-r],[r,-r],[r,r],[-r,r],[-r,-r]],yard={line:ring(12),holes:[ring(5)],minX:-12,maxX:12,minZ:-12,maxZ:12}
  assert.deepEqual(normalAt(yard,4,0).map(v=>Math.round(v)+0),[-1,0]);assert.deepEqual(normalAt(yard,14,0).map(v=>Math.round(v)+0),[1,0])
})
test('wired in: the player on foot goes by it',()=>{
  const src=readFileSync(new URL('../public/movement.js',import.meta.url),'utf8')
  assert.match(src,/slideAlong\(p,l\*cos-f\*sin,-l\*sin-f\*cos,inWay,normalAt\)/)
})
