// B1572: the military camps in Paldiski, Tapa and at Ämari: where they stand in the real camps, the fence with its gate
// and hole, the guards' beats and what they see, the meter and the alarm that shuts the gate, the supply truck, the
// tank (slow, heavy, crushes cars) and the jet; the server takes the tank and the second plane.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import {built,turret,about} from '../public/camps-art.js'
import {inside as within} from '../public/shapes.js'
import {inverse} from '../public/projection.js'
import {camps,campOf,inside,middle,onFence,pieces,gateOf,posts,booth,along,beat,pace,roster,look,eye,reach,sees,daylight,
  watch,mark,meter,interest,alarm,raise,sounding,shut,hitChance,known,olive,truckAt,supply,nearest,tankId,gateWide,holeWide,lines,say} from '../public/camps-rules.js'
import {tank,crushable,under,flat,ready,muzzle,impact,blast,aim} from '../public/tank-rules.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {impact as crash,weight} from '../public/mass-rules.js'
import {hangars,jet,plane,run} from '../public/plane-rules.js'
import {validHeli} from '../public/heli-rules.js'
import {army,cars} from '../public/parody-names.js'
import {validState} from '../server/state.mjs'

const inPoly=(poly,x,z)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
const toPoly=(poly,x,z)=>Math.min(...poly.map((a,i)=>{const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)}))
// The real camps in game metres (OSM, projection.js): Paldiski's fenced part (way 83710110) and its checkpoint (way
// 88271172), Tapa Kaitseväelinnak (way 150567961) and its checkpoint node 2140127922, the hangar apron at Ämari.
const real={
  paldiski:{area:[[-37185,11011],[-37178,11005],[-37132,11011],[-37130,11011],[-36944,11035],[-36943,11027],[-36926,11029],[-36926,11036],[-36933,11104],[-36933,11111],[-36910,11113],[-36808,11189],
    [-36802,11230],[-36834,11278],[-36835,11300],[-36954,11285],[-37018,11276],[-37060,11246],[-37057,11212],[-37056,11194],[-37078,11194],[-37083,11188],[-37086,11185],[-37092,11178],[-37146,11163],[-37154,11140],[-37161,11124],[-37182,11071]],
    checkpoint:[-37091,11183],lat:[59.33,59.35],lon:[24.07,24.10]},
  tapa:{area:[[69448,19943],[70109,19691],[70262,19725],[70421,19765],[70579,19759],[70770,19948],[70780,20088],[70684,20232],[70702,20267],[70530,20374],[70394,20457],[70522,20661],[69899,21040],
    [69220,21456],[68840,21689],[68483,21573],[68597,21215],[68771,20663],[68927,20173],[69388,20059],[69430,20048],[69425,20029],[69463,20021],[69468,20018]],
    checkpoint:[69463,20022],lat:[59.23,59.26],lon:[25.92,25.98]},
  amari:{apron:[[-29600,20278],[-29506,20235],[-29508,20229],[-29524,20192],[-29620,20236]],aerodrome:[-31687,-27932,19310,21141],lat:[59.24,59.27],lon:[24.17,24.24]}
}

test('B1572 the camps stand in the real ones: Paldiski by its checkpoint, Tapa on the road from its checkpoint, Ämari on the hangar apron',()=>{
  for(const c of camps){
    const m=middle(c),[lon,lat]=inverse(m.x,m.z),r=real[c.id]
    assert.ok(lat>r.lat[0]&&lat<r.lat[1]&&lon>r.lon[0]&&lon<r.lon[1],c.id+' '+lat+' '+lon)
    // Inside the real area, but for the corner by Paldiski's gate that takes in the checkpoint booth.
    if(r.area)for(const [x,z] of c.fence)assert.ok(inPoly(r.area,x,z)||toPoly(r.area,x,z)<15,c.id+' '+x+','+z)
  }
  const pal=campOf('paldiski'),tapa=campOf('tapa'),amari=campOf('amari')
  assert.ok(Math.hypot(pal.gate.x-real.paldiski.checkpoint[0],pal.gate.z-real.paldiski.checkpoint[1])<15)
  assert.ok(Math.hypot(tapa.gate.x-real.tapa.checkpoint[0],tapa.gate.z-real.tapa.checkpoint[1])<70)
  assert.deepEqual(tapa.truck[0],real.tapa.checkpoint.map((v,i)=>i?v-1:v))
  const [x0,x1,z0,z1]=real.amari.aerodrome
  for(const [x,z] of amari.fence)assert.ok(x>x0&&x<x1&&z>z0&&z<z1)
  assert.ok(inPoly(real.amari.apron,amari.plane.x,amari.plane.z))
  assert.equal(amari.plane,hangars.find(q=>q.key==='plane2'))
  assert.ok(pal.tank&&tapa.tank&&!amari.tank&&!pal.plane)
})
test('B1572 made-up units only, and the tank and the jet have made-up makes',()=>{
  for(const c of camps)assert.equal(c.unit,army.units[c.id])
  for(const name of [...Object.values(army.units),army.name,army.tank,army.jet])assert.doesNotMatch(name,/Kaitsevä|Kaitseliit|Õhuvä|NATO|Leopard|CV90|T-72|Abrams|L-39|Gripen|F-16/i)
  assert.equal(cars.Tank,army.tank)
  assert.match(say(lines.ask,0),/Seis! Kes tuleb\?/)
  assert.ok(lines.alarm.every(l=>/Häire/.test(l)))
})
test('B1572 the fence goes round with the gate and the hole open, and the gate guards and booth stand inside',()=>{
  for(const c of camps){
    const all=pieces(c),len=c.fence.reduce((s,a,i)=>{const b=c.fence[(i+1)%c.fence.length];return s+Math.hypot(b[0]-a[0],b[1]-a[1])},0)
    const fenced=all.reduce((s,[x0,z0,x1,z1])=>s+Math.hypot(x1-x0,z1-z0),0)
    assert.ok(Math.abs(fenced-(len-gateWide-holeWide))<.2,c.id+' '+fenced+' '+len)
    assert.ok(all.every(([x0,z0,x1,z1])=>Math.hypot(x1-x0,z1-z0)<=6.01))
    const open=q=>!all.some(([x0,z0,x1,z1])=>{const s={x:(x0+x1)/2,z:(z0+z1)/2,w:.3,d:Math.hypot(x1-x0,z1-z0),a:Math.atan2(x1-x0,z1-z0)};s.c=Math.cos(s.a);s.s=Math.sin(s.a);return within(s,q.x,q.z,.3)})
    assert.ok(open(c.gate)&&open(c.hole),c.id)
    assert.ok(onFence(c,c.gate).off<.1&&onFence(c,c.hole).off<.1)
    assert.ok(Math.hypot(c.gate.x-c.hole.x,c.gate.z-c.hole.z)>60,'the hole is away from the gate')
    const g=gateOf(c)
    assert.ok(inside(c,g.x+g.nx*2,g.z+g.nz*2)&&!inside(c,g.x-g.nx*2,g.z-g.nz*2))
    for(const q of posts(c)){assert.ok(inside(c,q.x,q.z));assert.ok(Math.abs(Math.atan2(Math.sin(q.a-g.out),Math.cos(q.a-g.out)))<1e-9)}
    const b=booth(c);assert.ok(inside(c,b.x,b.z))
    // The truck comes from outside through the gate to its stand inside.
    assert.ok(!inside(c,...c.truck[0])&&inside(c,...c.truck.at(-1)))
    assert.ok(c.truck.some(([x,z])=>Math.hypot(x-c.gate.x,z-c.gate.z)<.1))
    if(c.tank)assert.ok(inside(c,c.tank.x,c.tank.z))
    if(c.plane)assert.ok(inside(c,c.plane.x,c.plane.z))
  }
})
test('B1572 the tile builds the fence as solids a car stops at, the netting see-through for the guards, and parks the tank',()=>{
  const c=campOf('tapa'),t={x:69600,z:20100,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>50}
  const before=built
  for(const f of floors)f(t)
  const fence=t.solids.filter(s=>s.fence==='tapa')
  assert.ok(fence.length>10&&built-before===fence.length)
  assert.ok(fence.every(s=>s.h===52.6))
  t.solids.length=0;const t2={x:69300,z:20100,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>50}
  for(const f of floors)f(t2)
  assert.deepEqual(t2.rides.filter(v=>v.type==='Tank').map(v=>v.id),[tankId(c)])
  assert.equal(t2.rides[0].color,olive)
  const o=turret(new T.Group());assert.ok(o.children.length===1)
})
test('B1982 a tile away from every camp is told by a few numbers, and no piece of a fence is lost at the seams',()=>{
  for(const c of camps){
    const {x0,x1,z0,z1}=about.find(q=>q.c===c),all=pieces(c);let n=0
    for(let i=Math.floor(x0/300)-1;i<=Math.ceil(x1/300)+1;i++)for(let j=Math.floor(z0/300)-1;j<=Math.ceil(z1/300)+1;j++){
      const t={x:i*300,z:j*300,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>50};for(const f of floors)f(t)
      n+=t.solids.filter(s=>s.fence===c.id).length
    }
    assert.equal(n,all.length,c.id)
    assert.ok(x1-x0<1500&&z1-z0<1500,'its box is a camp and not the country')
  }
})
test('B1572 the beats are walked to and fro at a walking pace, the same on every client, and stay inside the fence',()=>{
  for(const c of camps){
    for(const r of roster(c).filter(r=>r.kind==='beat')){
      for(let t=0;t<400;t+=3.7){const q=beat(r.line,t,r.phase);assert.ok(inside(c,q.x,q.z),c.id+' '+t)}
      assert.deepEqual(beat(r.line,42,r.phase),beat(r.line,42,r.phase))
      const a=beat(r.line,10,r.phase),b=beat(r.line,10.5,r.phase);assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<=pace*.5+1e-9)
    }
    assert.equal(roster(c).filter(r=>r.kind==='gate').length,2)
    assert.ok(roster(c).length<=6,'few guards')
  }
  const line=[[0,0],[10,0]]
  assert.deepEqual(along(line,4),{x:4,z:0,a:Math.atan2(-10,-0)})
  const there=beat(line,10/pace),back=beat(line,15/pace)
  assert.ok(Math.abs(there.x-10)<1e-9&&Math.abs(back.x-5)<1e-9&&Math.abs(back.a-Math.atan2(10,0))<1e-9)
  assert.ok(Math.abs(look(1,0,0)-1)<.6)
})
test('B1572 a guard sees in a cone by angle and distance, not through houses, less far in the dark or from one who stands still',()=>{
  const g={x:0,z:0,a:0} // looking to -z
  assert.ok(sees(g,{x:0,z:-10})>0)
  assert.ok(sees(g,{x:0,z:-5})>sees(g,{x:0,z:-20}))
  assert.equal(sees(g,{x:0,z:-eye.range-1}),0)
  assert.equal(sees(g,{x:0,z:10}),0,'behind')
  assert.equal(sees(g,{x:10,z:-1}),0,'beside, out of the cone')
  assert.ok(sees(g,{x:6,z:-8})>0,'inside the 55° half angle')
  assert.ok(sees(g,{x:0,z:2.5})>0,'close behind is heard')
  assert.equal(sees(g,{x:0,z:-10},{blocked:()=>true}),0,'a house between')
  const night={light:daylight(0)},day={light:daylight(12*60)}
  assert.ok(daylight(0)<.01&&daylight(12*60)>.99)
  assert.ok(reach(night)<reach(day)*.6)
  assert.ok(sees(g,{x:0,z:-20},night)===0&&sees(g,{x:0,z:-20},day)>0)
  assert.ok(sees(g,{x:0,z:-20},{...night,lit:true})>0,'the floodlit gate')
  assert.ok(reach({still:true})<reach({})&&reach({still:true,ride:'Car'})>reach({}))
  assert.ok(reach({ride:'Tank'})>reach({ride:'Car'}))
  assert.ok(sees(g,{x:0,z:12},{ride:'Tank'})>0,'a tank is heard behind')
  assert.ok(sees(g,{x:0,z:-30},{alert:true})>0,'alert, they look further')
})
test('B1572 the meter fills while seen and empties after, ? then !, and only inside the fence or at the gate',()=>{
  let m=0
  for(let i=0;i<10;i++)m=watch(m,1,.1)
  assert.ok(m>=1-1e-9&&mark(m)==='!')
  m=watch(.5,0,1);assert.ok(Math.abs(m-(.5-meter.fall))<1e-9)
  assert.equal(mark(.1),'');assert.equal(mark(.3),'?')
  assert.equal(interest(false,false),0);assert.ok(interest(false,true)<1);assert.equal(interest(true,false),1)
  assert.ok(known('Truck',olive)&&!known('Truck',0x2f6db3)&&!known('Car',olive))
})
test('B1572 the alarm shuts the gate for its hold, a tank breaks it, and the guards hit less far off and at a vehicle',()=>{
  const s=raise(null,1000)
  assert.ok(sounding(s,1000+alarm.hold*1000-1)&&!sounding(s,1000+alarm.hold*1000+1))
  assert.ok(shut(s,2000)&&!shut(s,2000,true)&&!shut(null,2000))
  assert.equal(raise(s,5000).since,1000)
  assert.ok(hitChance(5,false)>hitChance(60,false)&&hitChance(10,true)<hitChance(10,false)&&hitChance(500,false)>0)
})
test('B1572 the supply truck waits outside, drives in through the gate, stands inside and drives out, on one clock',()=>{
  const c=campOf('paldiski'),base=supply.every*1000
  const wait=truckAt(c,base+1000);assert.equal(wait.phase,'wait');assert.ok(!inside(c,wait.x,wait.z))
  const seen=new Set();let through=false
  for(let t=0;t<supply.every;t+=500){const q=truckAt(c,base+t);seen.add(q.phase);if(q.phase==='in'&&Math.hypot(q.x-c.gate.x,q.z-c.gate.z)<3)through=true}
  assert.deepEqual([...seen],['wait','in','park','out',''])
  assert.ok(through)
  const parked=[...Array(360)].map((_,i)=>truckAt(c,base+i*500)).find(q=>q.phase==='park');assert.ok(inside(c,parked.x,parked.z))
  assert.deepEqual(truckAt(c,base+7000),truckAt(c,base+7000))
  assert.equal(nearest(c.gate.x,c.gate.z),c);assert.equal(nearest(0,0),null)
})
test('B1572 the tank is slow and heavy, breaks posts, rolls over cars and leaves them flat',()=>{
  const spec=vehicles.Tank
  assert.ok(spec.speed<10&&spec.mass>=40000&&hulls.Tank)
  assert.ok(spec.speed<vehicles.Car.speed/3)
  // The one crash rule: a lamp post breaks in front of it at walking pace; a car is pushed aside; a house stops it.
  assert.equal(crash(weight('Tank'),4,'lamp').gives,'breaks')
  assert.equal(crash(weight('Car'),4,'lamp').gives,'stops')
  assert.equal(crash(weight('Tank'),3,'Car',weight('Car',false)).gives,'knocked')
  assert.equal(crash(weight('Tank'),3,'house').gives,'stops')
  for(const type of ['Car','Van','SUV','Truck'])assert.ok(crushable(type),type)
  for(const type of ['Tank','Rig','Timber','Dozer'])assert.ok(!crushable(type),type)
  const t={x:0,z:0,a:0},car=hulls.Car.size
  assert.ok(under(t,{x:0,z:-5,a:0},car,3),'ahead')
  assert.ok(!under(t,{x:0,z:-5,a:0},car,.2),'too slow')
  assert.ok(!under(t,{x:0,z:-9,a:0},car,3),'too far')
  assert.ok(!under(t,{x:4.5,z:-4,a:0},car,3),'beside')
  assert.ok(under(t,{x:0,z:5,a:0},car,-2)&&!under(t,{x:0,z:5,a:0},car,2),'backing over it')
  const f=flat({id:'traffic:1',type:'Car',x:1,z:2,a:0,owner:5});assert.ok(f.wear===3&&f.tyres===15&&f.crushed&&f.owner===undefined)
  assert.ok(validState('city',{['ride:traffic:1']:JSON.parse(JSON.stringify(f))}))
})
test('B1572 the gun fires along the turret every few seconds and bursts at the first thing in the way',()=>{
  assert.ok(!ready(0,1000)&&ready(0,tank.gun.every*1000))
  const m=muzzle({x:0,z:0,a:0},Math.PI/2);assert.ok(Math.abs(m.x+tank.gun.muzzle)<1e-9&&Math.abs(m.z)<1e-9)
  const hit=impact({x:0,z:0,a:0},(x,z)=>z<-20);assert.ok(Math.abs(hit.x)<1e-9&&hit.z===-21&&hit.s===21)
  assert.equal(impact({x:0,z:0,a:0},()=>false).s,tank.gun.range)
  assert.ok(blast(1)>blast(5)&&blast(tank.gun.reach)===0)
  assert.ok(Math.abs(aim(0,1,.1)-tank.turn*.1)<1e-9&&Math.abs(aim(0,.01,1)-.01)<1e-12)
})
test('B1572 the server takes the tank and the second plane; the jet flies faster and still lifts off an apron',()=>{
  assert.ok(validState('city',{'ride:tank:paldiski':{id:'tank:paldiski',type:'Tank',x:-37105,z:11095,a:0,color:olive}}))
  assert.ok(validState('city',{plane2:{x:1,y:2,z:3,a:0,owner:4}}))
  assert.equal(validState('city',{plane3:{x:1,y:2,z:3,a:0}}),false)
  assert.deepEqual(validHeli({s:.5,p:.1,r:.9,k:2}),{s:.5,p:.1,r:.9,k:2})
  assert.equal(validHeli({s:.5,p:.1,r:.9,k:4}).k,undefined) // B1653: 3 is the jetpack
  assert.ok(jet.most>plane.most&&jet.lift>plane.lift)
  assert.ok(run(jet)<120)
  assert.deepEqual(hangars.map(q=>q.key),['plane','plane2'])
})
