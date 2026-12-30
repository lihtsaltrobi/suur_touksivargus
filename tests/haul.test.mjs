import test from 'node:test'
import assert from 'node:assert/strict'
import * as H from '../public/haul-rules.js'
import {places,byId,roads,spotOf,onIsland} from '../public/haul-places.js'
import {between,spots} from '../public/haul-roads.js'
import {controls} from '../public/motion.js'
import {caps} from '../public/earn-rules.js'

// The lorry by the game's own driving, the trailer after it.
function rig(at=before(),bend=0){const p={ride:'Rig',speed:0,burden:H.massOf('luugid'),...at};return {p,t:{...H.straight(p),a:p.a+bend},want:bend}}
const before=()=>({x:0,z:0,a:0})
function go(r,{gas=0,wheel=0,s=1,level='off',top=9,dt=1/60}){
  let jam=false
  for(let i=0;i<s/dt;i++){
    const {p}=r,back=gas<0;let w=wheel
    if(back&&level!=='off')[r.want,w]=H.helm(r.want,wheel,H.bendOf(r.t,p),p.speed,dt,level);else r.want=H.bendOf(r.t,p)
    const turn=controls(p,Math.abs(p.speed)>top?0:gas,w,false,dt),[X,Y]=p.move||[p.speed*dt,0]
    p.x+=-Math.sin(p.a)*X-Math.cos(p.a)*Y;p.z+=-Math.cos(p.a)*X+Math.sin(p.a)*Y;p.a+=turn;r.t=H.roll(r.t,p);if(r.t.jam)jam=true
  }
  return jam
}
test('forwards the trailer comes into line, backwards the least bend grows',()=>{
  const r=rig(before(),.5);go(r,{gas:1,s:9,top:5});assert.ok(Math.abs(H.bendOf(r.t,r.p))<.05)
  const q=rig(before(),.06);go(q,{gas:-1,s:14,top:2});assert.ok(H.bendOf(q.t,q.p)>.3,'it folds by itself: '+H.bendOf(q.t,q.p))
})
test('held over it folds up against the cab, and pulling forward straightens it again',()=>{
  for(const level of ['off','normal']){
    const r=rig();assert.ok(go(r,{gas:-1,wheel:1,s:9,top:2,level}),level+' jackknifes');go(r,{gas:1,s:14,top:4});assert.ok(Math.abs(H.bendOf(r.t,r.p))<.1)
  }
  const r=rig();assert.equal(go(r,{gas:-1,wheel:1,s:9,top:2,level:'strong'}),false)
})
test('with the aids a straight way back stays straight, and the wheel bends it to that side',()=>{
  const r=rig(before(),.1);go(r,{gas:-1,s:12,top:2,level:'normal'});assert.ok(Math.abs(H.bendOf(r.t,r.p))<.03);assert.ok(r.p.z>15)
  for(const w of [1,-1]){const q=rig();go(q,{gas:-1,wheel:w*.4,s:8,top:2,level:'normal'});assert.ok(H.bendOf(q.t,q.p)*w>.25)}
})
test('turned left backwards, the tail goes to the driver\'s right',()=>{ // as a real one
  const r=rig(),x0=H.tailOf(r.t)[0];go(r,{gas:-1,wheel:1,s:2.4,top:2});assert.ok(H.tailOf(r.t)[0]>x0+.1)
})
test('the first trailer is coupled by backing straight',()=>{
  const q=byId.muuga,t=H.atBay(q,3),r=rig(H.before(t,6));let m
  for(let i=0;i<900;i++){m=H.coupling(r.p,t,r.p.speed);if(m.how!=='under'&&m.how!=='free')break;go({...r,t:H.straight(r.p),p:r.p},{gas:-1,s:1/60,top:.8})}
  assert.equal(m.how,'click');assert.equal(m.hard,false)
})
test('beside the pin it goes past or hits, never clicks',()=>{
  const t={x:0,z:0,a:0},at=(back,side,turn=0)=>{const p={a:-turn};p.x=-side-Math.sin(p.a)*H.T.hitch;p.z=-back-Math.cos(p.a)*H.T.hitch;return H.coupling(p,t)}
  assert.equal(at(.1,.1).how,'click');assert.equal(at(.1,.6).how,'past');assert.equal(at(1,1.4).how,'hit');assert.equal(at(1,0,.8).how,'hit');assert.equal(at(5,0).how,'free');assert.equal(at(1.5,.2).how,'under')
  assert.ok(at(3,1).side>0&&/paremal/.test(H.hookHint(at(3,1))))
})
test('a yard\'s own measures go there and back, and the bay\'s trailer is at the dock',()=>{
  for(const q of places){
    for(const [u,v] of [[0,0],[12,40],[-19,62]]){const w=H.toWorld(q,u,v),b=H.toYard(q,w.x,w.z);assert.ok(Math.hypot(b.u-u,b.v-v)<.02)}
    assert.ok(Math.abs(Math.hypot(...q.out)-1)<.001)
    for(let b=0;b<4;b++){const d=H.docking(q,b,H.atBay(q,b,.1));assert.ok(H.docked(d)&&H.isClean(d,.2)&&!H.isClean(d,2));assert.equal(H.dockHint(d),'Kohal')}
  }
  // The hint says the driver's own side: at the wheel, looking out of the yard, u grows to the left.
  assert.match(H.dockHint({gap:5,side:-1,turn:0}),/vasakule/);assert.match(H.dockHint({gap:5,side:1,turn:0}),/paremale/)
})
test('heavy goods need a longer way to stop and climb slower',()=>{
  assert.ok(H.brakeWay(H.massOf('luugid'),25)>H.brakeWay(H.EMPTY,25)*1.4)
  const time=load=>{const p={ride:'Rig',speed:0,x:0,z:0,a:0,burden:H.massOf(load)};let s=0;while(p.speed<15&&s<90){controls(p,1,0,false,1/60,.03);s+=1/60}return s}
  assert.ok(time('luugid')>time('maasikad')*1.4,time('luugid')+' '+time('maasikad'))
})
test('it goes over when much too fast, creaks first, and not at a fit speed',()=>{
  const bend=(load,v,r,s=6)=>{const o=H.upright();let first=0;for(let i=0;i<s*60;i++){H.sway(o,load,v,v/r,1/60);if(o.lift>.25&&!first)first=i/60;if(o.lift>=1)return {t:i/60,first}}return {t:0,first,o}}
  for(const load of Object.keys(H.loads)){
    assert.equal(bend(load,7,20).t,0,load+' in a roundabout at 25 km/h')
    assert.equal(bend(load,25,300).t,0,load+' on a highway bend')
    const o=bend(load,15,30);assert.ok(o.t>.4&&o.first<o.t-.15,load+' at 54 km/h: '+JSON.stringify(o))
  }
  const peak=load=>{const o=H.upright();let most=0;for(let i=0;i<240;i++){H.sway(o,load,12,i<60?12/48:0,1/60);most=Math.max(most,Math.abs(o.wave))}return most}
  assert.ok(peak('piim')>.25&&peak('luugid')===0) // the milk goes on moving
})
test('what the load does not like',()=>{
  assert.ok(H.bumpHarm('klaas',2)>3*H.bumpHarm('palgid',2));assert.equal(H.bumpHarm('klaas',.4),0)
  assert.ok(H.brakeHarm('klaas',-4.5,1)>1);assert.equal(H.brakeHarm('klaas',-2,1),0)
})
test('every place has a way to every other, and the skip leads near its end',()=>{
  for(const a of places)for(const b of places)if(a!==b){
    const q=between[a.id+'-'+b.id],r=roads(a.id,b.id);assert.ok(q&&q[0]>15000&&q[0]<4e5,a.id+b.id);assert.equal(q[0],r.m)
    assert.ok(q[0]>Math.hypot(a.x-b.x,a.z-b.z)*.95);assert.equal(q.length,r.ferry?3:2)
    for(const crossed of r.ferry?[false,true]:[false]){const s=spotOf(a.id,b.id,crossed);assert.ok(s,a.id+b.id);if(!r.ferry||crossed)assert.ok(Math.hypot(s.x-b.x,s.z-b.z)<3200)}
  }
  assert.ok(spots.length<60);assert.equal(places.filter(q=>onIsland(q)).map(q=>q.id).join(),'muhu')
})
test('four offers of four kinds; the first one is easy, near and alone',()=>{
  const ids=places.map(q=>q.id)
  for(const q of ids){
    const first=H.offers(q,ids,roads,0);assert.equal(first.length,1);assert.equal(first[0].first,true)
    for(let n=1;n<30;n++){
      const l=H.offers(q,ids,roads,n,n%7);assert.equal(l.length,4);assert.equal(new Set(l.map(o=>o.load)).size,4,JSON.stringify(l));assert.equal(new Set(l.map(o=>o.to)).size,4)
      assert.ok(l.every(o=>o.to!==q&&H.loads[o.load]));assert.ok(roads(q,l[0].to).m<roads(q,l[1].to).m)
    }
  }
})
test('the pay: by the way, the load, its state and the time, and within its caps',()=>{
  const o={load:'klaas',metres:180000,rolled:4200,state:100,used:500,limit:H.minutesFor('klaas')*60},full=H.payFor(o)
  assert.equal(full,H.base('klaas',180000));assert.ok(H.payFor({...o,state:50})<full*.75);assert.equal(H.payFor({...o,state:10}),0)
  assert.ok(H.payFor({...o,used:3000})<full);assert.ok(H.payFor({...o,clean:true})>full);assert.ok(H.payFor({...o,rolled:180000})>full*4)
  // An hour of it is worth what other work of the same effort is: some 12 minutes a haul.
  for(const load in H.loads)for(const m of [21000,100000,300000]){const h=H.payFor({...o,load,metres:m})*5;assert.ok(h>150&&h<650,load+m+': '+h)}
  assert.ok(caps.haul.each>=H.payFor({...o,load:'maasikad',metres:356000,rolled:60000,clean:true}))
})
test('what others are told of a trailer is checked',()=>{
  assert.deepEqual(H.validRig([.1234,.05,0]),[.125,.05,0]);for(const bad of [null,[1],[2,0,0],[0,0,3],[NaN,0,0],'x'])assert.equal(H.validRig(bad),undefined)
})
