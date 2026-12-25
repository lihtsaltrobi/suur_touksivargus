// B1996: a vehicle leaves the ground over a crest at speed and lands again (public/airborne-rules.js, airborne.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {aloft,hover,settle,drift,pitching,landed,droopOf,gravity,above,standing,climbing,steepest} from '../public/airborne-rules.js'
import {drive,vehicles} from '../public/physics.js'
import {jolt} from '../public/puffs-rules.js'

// Goes at speed over a road whose height at d metres is road(d); answers its flights.
function go(road,speed,{type='Car',fps=60,length=200}={}){
  const s=settle(aloft(),road(0)),flights=[];let was=false,lowest=Infinity
  for(let d=0;d<length;d+=speed/fps){
    const y=hover(s,type,road(d),d?speed/fps:0,1/fps)
    lowest=Math.min(lowest,y-road(d))
    if(s.up&&!was)flights.push({from:d,top:0,time:0,hit:0})
    if(s.up)Object.assign(flights.at(-1),{top:s.top,time:s.time,to:d})
    else if(was)flights.at(-1).hit=s.hit
    was=s.up
  }
  assert.ok(lowest>=-1e-9,'never in the ground')
  return flights
}
const hill=(high,long)=>d=>d<60||d>60+long?0:high/2*(1-Math.cos((d-60)/long*2*Math.PI))
const kerb=(high,at=60)=>d=>d<at?0:high
const ramp=(high,long)=>d=>d<60||d>60+long?0:(d-60)/long*high

test('over a hill of 4 m a car takes off at 25 m/s, not at 10',()=>{
  const [f]=go(hill(4,60),25)
  assert.ok(f&&f.time>.6&&f.top>.5,JSON.stringify(f))
  assert.equal(go(hill(4,60),10).length,0)
  for(const type of ['Moto','Bolt'])assert.ok(go(hill(4,60),Math.min(25,vehicles[type].speed),{type}).length<=1)
})
test('off a ramp it flies as thrown: along the slope, by gravity alone, the same at 30, 60 and 144 frames a second',()=>{
  const speed=20,slope=.2,vy=speed*slope,all=[30,60,144].map(fps=>go(ramp(2,10),speed,{fps})[0])
  // Up by vy²/2g over the lip, less what the springs hang down and what the last metres of the slope still owe.
  const top=2+vy*vy/2/gravity-droopOf('Car')
  for(const f of all){assert.ok(Math.abs(f.top-top)<.25,f.top+' '+top);assert.ok(f.hit>5&&f.hit<8)}
  assert.ok(Math.max(...all.map(f=>f.time))-Math.min(...all.map(f=>f.time))<.07,all.map(f=>f.time))
})
test('kerbs, bridge joints and the facets of the ground are taken by the springs',()=>{
  for(const type of Object.keys(vehicles))for(const fps of [30,60,144]){
    const speed=Math.min(vehicles[type].speed,25)
    assert.equal(go(kerb(.12),speed,{type,fps}).length,0,type+' up a kerb')
    assert.equal(go(d=>d%20<10?0:.12,speed,{type,fps}).length,0,type+' over kerbs')
    assert.equal(go(d=>.05*Math.sin(d/3)+.02*Math.sin(d*2.1),Math.min(speed,14),{type,fps}).length,0,type+' on uneven ground')
  }
  // A road that bends down by 5% at 50 km/h; 4 cm joints at 90.
  assert.equal(go(d=>d<80?0:-(d-80)*.05,14).length,0)
  assert.equal(go(d=>(Math.floor(d/30)%2)*.04,25).length,0)
})
test('another level under it is no ramp: onto a deck it is not thrown up, off a roof it falls',()=>{
  assert.equal(go(kerb(1),25).length,0)
  const [f]=go(d=>d<60?6:0,14)
  assert.ok(Math.abs(f.time-Math.sqrt(2*6/gravity))<.1,String(f.time))
  assert.ok(Math.abs(f.hit-Math.sqrt(2*6*gravity))<.5,String(f.hit))
})
test('a landing onto a falling slope is softer than onto the level',()=>{
  const flat=go(d=>d<60?3:0,20)[0],slope=go(d=>d<60?3:d<68?0:.19*(79-d),20)[0]
  assert.ok(slope.hit<flat.hit*.6,slope.hit+' '+flat.hit)
  assert.equal(landed('Car',2),0);assert.ok(landed('Car',8)<6&&landed('Car',11)>6)
  assert.ok(landed('Bolt',8)>6)
})
test('in the air the pedals, the brake and the wheel move nothing; it keeps its way and its spin',()=>{
  for(const ride of ['Car','Sport','Truck','Moto','Bolt','Quad'])for(const [throttle,steer,brake] of [[1,1,false],[-1,-1,true],[0,0,false]]){
    const p={ride,x:0,y:9,z:0,a:0,speed:10,side:0,yaw:vehicles[ride].mass?.4:0,lean:0}
    for(let i=0;i<60;i++)drive(p,throttle,1/60,[],[],{air:true,steer,brake})
    assert.ok(Math.abs(p.z+10)<1e-6&&Math.abs(p.x)<1e-6,ride+' '+p.x+' '+p.z)
    assert.ok(Math.abs(Math.hypot(p.speed,p.side)-10)<1e-9)
    assert.ok(Math.abs(p.a-(vehicles[ride].mass?.4:0))<1e-9)
    assert.equal(p.skid,0)
  }
  const p={ride:'Car',speed:5};drift(p,0,0,1/60);const {move}=p;drift(p,0,0,1/60);assert.equal(p.move,move,'the same list every frame')
})
test('over a low wall in the air, against it on the ground',()=>{
  const wall={x:0,z:-5,w:10,d:.3,h:1,a:0,c:1,s:0}
  for(const y of [0,2]){const p={ride:'Car',x:0,y,z:0,a:0,speed:15};for(let i=0;i<60;i++)drive(p,0,1/60,[wall],[],{air:y>0});assert.equal(p.z<-10,y>0)}
})
test('the nose follows the flight and comes down onto the road; on the road nothing changes',()=>{
  const s={pitch:NaN,up:false}
  assert.equal(pitching(s,false,.123,5,20,1/60),.123)
  pitching(s,false,.2,4,20,1/60)
  let last=pitching(s,true,-.4,4,20,1/60) // over the lip the ground falls away under it;assert.ok(Math.abs(last-.2)<.02,'no jump at the take-off')
  for(let i=0;i<60;i++){const q=pitching(s,true,0,4-gravity*i/60,20,1/60);assert.ok(Math.abs(q-last)<.03);last=q}
  assert.ok(last<-.05,'nose down as it falls: '+last)
  let n=0;while(pitching(s,false,0,0,20,1/60)!==0&&n++<200);assert.ok(n>5&&n<60,'settled after '+n)
})
test('at the lip of a ramp it stands on the axle that is still on it',()=>{
  const lip=(x,z)=>z<0?0:Math.max(0,1.6-z*1.6/9),flat=()=>0 // forward is -z
  assert.ok(standing('Car',0,.3,0,lip,-.6)>.1,'nose up still');assert.equal(standing('Car',0,.3,0,flat,-.05),-.05)
  assert.equal(standing('Car',0,20,0,lip,0),0)
})
test('another player\'s flight is seen from the height sent, a kerb is none',()=>{
  assert.ok(!above(.12)&&!above(.25)&&above(.4))
  const s={y:0,climb:0};for(let i=1;i<=30;i++)climbing(s,i*.05,1/60);assert.ok(Math.abs(s.climb-3)<.1)
})
test('a landing throws up dust once',()=>{
  const s={};let n=0
  for(let i=0;i<60;i++){const t=i/60,y=Math.max(0,1+2*t-gravity*t*t/2);if(jolt(s,y,20,1/60,y>0)>.15)n++}
  assert.equal(n,1)
})
test('the height, the landing and the drawing are wired (movement.js, rides.js, sync.js)',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('movement.js'),/if\(p\.ride\)\{const hit=height\(y,dt\);if\(hit\)touchdown\(hit\);return\}/)
  assert.match(read('sync.js'),/o\.aloft=q===p\?G\.grounded===false/)
  assert.ok(steepest<=.5)
})
