// B1657: the Purjekas: wind, polar curve, stall, boom side, heel and the sail state the others see.
import test from 'node:test'
import assert from 'node:assert/strict'
import {MOSTLY} from '../public/wind-rules.js'
import {readFileSync} from 'node:fs'
import {windOf,offBow,noGo,polar,sailTop,boomAngle,heelOf,rigged,stepSail,packSail,unpackSail,validSail,isSailboat,windWords,rig} from '../public/sail-rules.js'
import {boats,craft,stepBoat,berths,berthBeside,landingNear,quay,mooredBeside} from '../public/boat-rules.js'

const sea=()=>true,deg=Math.PI/180
// The heading whose bow points θ off the wind (0 = straight into it), the wind coming from the right for θ>0.
const facing=(w,θ)=>Math.atan2(w.x,w.z)+θ
const sail=(b,w,seconds,input={})=>{let last;for(let i=0;i<seconds*60;i++)last=stepSail(b,input,1/60,sea,w);return last}
const boat=(w,θ,up=true)=>{const b=rigged(craft('purje',{x:0,z:-12000,a:facing(w,θ)}));b.up=up;return b}

test('the wind blows the way the trees lean, from the west-north-west, harder in worse weather, the same for everyone',()=>{
  const calm=windOf(.45,100),storm=windOf(2,100)
  assert.ok(calm.x*MOSTLY.x+calm.z*MOSTLY.z>.5&&Math.abs(Math.hypot(calm.x,calm.z)-1)<1e-9)
  assert.ok(storm.speed>calm.speed&&calm.speed>=3&&storm.speed<12)
  assert.deepEqual(windOf(1,1234.5),windOf(1,1234.5))
  assert.ok(sailTop(storm.speed)<45,'within the server\'s top speed for a boat (leap.mjs)')
})

test('offBow: 0 into the wind, ±π running, positive with the wind from the right',()=>{
  const w=windOf(1,0)
  for(const θ of [0,30,60,90,135,179])assert.ok(Math.abs(Math.abs(offBow(facing(w,θ*deg),w))-θ*deg)<1e-9,θ+'°')
  // Heading north (a=0) in a wind blowing to +x (from the west): the wind comes from the left.
  assert.ok(offBow(0,{x:1,z:0})<0)
  assert.ok(Math.abs(offBow(0,{x:1,z:0})+Math.PI/2)<1e-9)
  assert.ok(offBow(Math.PI,{x:1,z:0})>0)
})

test('the polar curve: nothing inside ~40° of the wind, fastest on a beam reach, a bit slower downwind',()=>{
  assert.ok(Math.abs(noGo-40*deg)<1e-9)
  for(const θ of [0,20,39])assert.equal(polar(θ*deg),0,θ+'°')
  assert.ok(polar(41*deg)>.4&&polar(41*deg)<.5)
  assert.equal(polar(90*deg),1)
  for(const θ of [45,60,75,105,120,150,180])assert.ok(polar(θ*deg)<1,θ+'°')
  assert.ok(polar(180*deg)>=.7&&polar(180*deg)<.8,'downwind a quarter slower')
  assert.ok(polar(60*deg)<polar(80*deg)&&polar(120*deg)>polar(160*deg))
  assert.equal(polar(-90*deg),polar(90*deg))
})

test('under sail: stalled into the wind (it drifts downwind), beam reach fastest, downwind slower',()=>{
  const w=windOf(1,0),top=sailTop(w.speed),speed={}
  for(const θ of [20,50,90,135,180]){const b=boat(w,θ*deg);sail(b,w,60);speed[θ]=b.speed}
  assert.ok(Math.abs(speed[90]-top)<.05,'beam reach reaches the top '+speed[90])
  assert.ok(speed[90]>speed[135]&&speed[135]>speed[180]&&speed[180]>speed[50],JSON.stringify(speed))
  assert.equal(speed[20],0)
  // In irons: no headway, it reports the stall and slides downwind.
  const b=boat(w,10*deg),x=b.x,z=b.z,r=sail(b,w,10)
  assert.ok(r.stalled&&r.share===0)
  const moved=[b.x-x,b.z-z];assert.ok(moved[0]*w.x+moved[1]*w.z>4,'drifted downwind '+moved)
  // A stalled boat still answers the helm a little, so one can bear away out of irons.
  const a=b.a;sail(b,w,1,{turn:1});assert.ok(b.a>a)
})

test('sails down: the slow motor; the sails go up and down over a few seconds, not at once',()=>{
  const w=windOf(1,0),b=boat(w,90*deg,false)
  sail(b,w,20,{throttle:1});assert.ok(Math.abs(b.speed-boats.purje.speed)<.01&&b.hoist===0)
  assert.ok(boats.purje.speed<boats.kala.speed/2,'a low top speed')
  b.up=true;sail(b,w,1);assert.ok(b.hoist>.3&&b.hoist<.5,'hoisting '+b.hoist)
  sail(b,w,rig.hoist);assert.equal(b.hoist,1)
  sail(b,w,30,{throttle:1});assert.ok(b.speed>boats.purje.speed*2,'the wind drives it '+b.speed)
  b.up=false;sail(b,w,rig.hoist+.1);assert.equal(b.hoist,0)
  sail(b,w,40,{throttle:1});assert.ok(Math.abs(b.speed-boats.purje.speed)<.01,'back to the motor')
})

test('the boom swings to leeward, further out off the wind; the boat heels that way with speed',()=>{
  // Wind from the right (θ>0): the boom goes to the left (-), and the other way round.
  assert.ok(boomAngle(90*deg)<0&&boomAngle(-90*deg)>0)
  assert.equal(boomAngle(20*deg),0,'luffing on the centreline in the no-go zone')
  const close=Math.abs(boomAngle(45*deg)),beam=Math.abs(boomAngle(90*deg)),run=Math.abs(boomAngle(175*deg))
  assert.ok(close<beam&&beam<run&&run<=rig.boomMax+1e-9,[close,beam,run].join())
  assert.ok(beam>35*deg&&beam<50*deg)
  assert.equal(heelOf(10,0,-.7)+0,0,'no heel with the sails down')
  assert.ok(heelOf(14,1,-.7)<0&&heelOf(14,1,.7)>0,'heels to the boom side')
  assert.ok(Math.abs(heelOf(5,1,.7))<Math.abs(heelOf(12,1,.7))&&Math.abs(heelOf(40,1,.7))<=rig.heelMax)
  const w=windOf(1,0),b=boat(w,90*deg);sail(b,w,30)
  assert.ok(b.boom<0&&Math.abs(b.boom-boomAngle(90*deg))<.01&&b.heel<0)
})

test('the sail state packs into one small integer and the server keeps only valid ones',()=>{
  for(const [h,boom] of [[0,0],[1,-.7],[.5,.3],[1,85*deg],[.3,-85*deg]]){
    const v=packSail(h,boom),u=unpackSail(v)
    assert.ok(Number.isInteger(v)&&v>=0&&v<=1090&&validSail(v)===v,String(v))
    assert.ok(Math.abs(u.hoist-h)<.051&&Math.abs(u.boom-boom)<.021,JSON.stringify(u))
    assert.ok(JSON.stringify(v).length<=4)
  }
  for(const v of [-1,1.5,1091,'50',null,{},5,99,1100,Infinity])assert.equal(validSail(v),undefined,String(v))
  assert.deepEqual(unpackSail(undefined),{hoist:0,boom:0})
  assert.equal(isSailboat('purje'),true);assert.equal(isSailboat('jaht'),false);assert.equal(isSailboat('__proto__'),false)
  // The server takes the sails only from a Purjekas (server/msg/position.mjs).
  const src=readFileSync(new URL('../server/msg/position.mjs',import.meta.url),'utf8')
  assert.match(src,/sail:r==='city'&&!ride&&!seatOf\(m\.pos\)&&isSailboat\(m\.pos\.boat\)\?validSail\(m\.pos\.sail\):undefined/)
})

test('the hint words name the wind\'s side, "vastu" in the no-go zone',()=>{
  assert.equal(windWords(10*deg),'vastu')
  assert.equal(windWords(90*deg),'külje pealt paremalt')
  assert.equal(windWords(-90*deg),'külje pealt vasakult')
  assert.equal(windWords(179*deg),'otse tagant')
})

test('Purjekas berths: at the Linnahall pier and the Noblessner jetty, found beside them and on arrival',()=>{
  const m=quay.moored.find(m=>m.type==='purje')
  assert.ok(m&&mooredBeside(quay.pier.x+1,m.z)===m)
  for(const o of quay.moored)if(o!==m)assert.ok(Math.abs(o.z-m.z)>boats.purje.length/2+boats[o.type].length/2+1,'clear of the '+o.type)
  const r=berths.find(r=>r.id==='noblessner')
  assert.equal(r.type,'purje')
  assert.equal(berthBeside(r.step.x+1,r.step.z),r);assert.equal(berthBeside(r.step.x+10,r.step.z),null)
  assert.ok(Math.hypot(r.step.x-r.boat.x,r.step.z-r.boat.z)<3.5,'the step is beside the boat')
  assert.equal(landingNear({x:r.boat.x+3,z:r.boat.z}),r)
  // The other boats keep their own way: stepBoat without a drive is unchanged.
  const k=craft('kala',{x:0,z:-12000,a:0});for(let i=0;i<600;i++)stepBoat(k,{throttle:1,turn:1},1/60,sea)
  const j=craft('kala',{x:0,z:-12000,a:0});for(let i=0;i<600;i++)stepBoat(j,{throttle:1,turn:1},1/60,sea,null)
  assert.deepEqual(k,j)
})

test('the Noblessner berth lies afloat beside its jetty, clear of the moored yachts, with open water ahead of the bow',async()=>{
  const {jetties,moorings}=await import('../public/harbour-data.js')
  const r=berths.find(r=>r.id==='noblessner'),{length:L,beam:B}=boats.purje,fx=-Math.sin(r.boat.a),fz=-Math.cos(r.boat.a)
  const seg=(px,pz,[x,z,u,v])=>{const dx=u-x,dz=v-z,t=Math.max(0,Math.min(1,((px-x)*dx+(pz-z)*dz)/(dx*dx+dz*dz)));return Math.hypot(px-x-dx*t,pz-z-dz*t)}
  const jetty=(x,z)=>Math.min(...jetties.noblessner.map(q=>seg(x,z,q)-q[4]/2))
  const yacht=(x,z)=>Math.min(...moorings.noblessner.map(([u,v])=>Math.hypot(x-u,z-v)))
  // Points over the hull, and over a lane as wide as the boat from its bow 40 m on.
  const at=(along,across)=>[r.boat.x+fx*along-fz*across,r.boat.z+fz*along+fx*across]
  for(let s=-L/2;s<=L/2;s+=.5)for(const c of [-B/2,0,B/2]){const [x,z]=at(s,c);assert.ok(jetty(x,z)>.3,'hull clear of the jetties');assert.ok(yacht(x,z)>3,'hull clear of the yachts')}
  for(let s=L/2;s<=L/2+40;s+=1)for(const c of [-B/2,B/2]){const [x,z]=at(s,c);assert.ok(jetty(x,z)>.2&&yacht(x,z)>2.5,'lane ahead clear at '+s)}
  // The step lies on the jetty beside the boat's middle.
  assert.ok(jetty(r.step.x,r.step.z)<0,'the step is on a jetty')
})
