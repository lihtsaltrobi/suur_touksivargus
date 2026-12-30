// B2265: unpaved roads (public/gravel-rules.js): what lies where is the same for everyone, the grip is that of real ones, asphalt is untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/gravel-rules.js'
import {drive} from '../public/physics.js'
import {roadAt,surfaceAt,classes,loose} from '../public/road-surface.js'
import {fresh,heave,rock,swing} from '../public/lean-rules.js'
import {wheels,plume} from '../public/puffs-rules.js'

const f=Math.fround
test('the dice hold in the graphics card\'s 32-bit numbers, over the whole country',()=>{
  // The GLSL's own steps (glsl in gravel-rules.js) with every result rounded to 32 bits.
  const mod=v=>f(v-f(289*Math.floor(f(f(v+.5)/289)))),perm=v=>mod(f(f(f(v*34)+1)*v))
  const card=(x,y,k)=>perm(mod(f(perm(mod(f(perm(mod(x))+mod(y))))+k)))
  for(let i=0;i<4000;i++){
    const x=Math.floor((Math.random()-.5)*6e5),y=Math.floor((Math.random()-.5)*6e5),k=i%15
    assert.equal(card(x,y,k),Math.round(R.dice(x,y,k)*289),[x,y,k].join())
  }
})
test('holes and washboard come in stretches, on loose ground only',()=>{
  const share=(kind,at)=>{let n=0;for(let i=0;i<60000;i++)if(at(kind,i%300*.7+1000,Math.floor(i/300)*3.7)>0)n++;return n/60000}
  assert.ok(share('gravel',R.holeAt)>.002&&share('gravel',R.holeAt)<.04);assert.equal(share('asphalt',R.holeAt),0)
  assert.ok(share('gravel',R.washAt)>.1&&share('gravel',R.washAt)<.6);assert.equal(share('dirt',R.washAt),0);assert.equal(share('asphalt',R.washAt),0)
  for(const c of classes)assert.equal(!!R.KINDS[c],loose(c),c)
})
test('a road has its tracks where the wheels go',()=>{
  const mean=(m,half)=>{let s=0;for(let i=0;i<500;i++)s+=R.trackAt(m,half,i*7.3,i*3.1);return s/500}
  assert.ok(mean(.75,2)>.9&&mean(0,2)<.1&&mean(1.7,2)<.2,'a narrow one: one pair down the middle')
  assert.ok(mean(.45*3.5+.75,3.5)>.9&&mean(-(.45*3.5+.75),3.5)>.9&&mean(3.4,3.5)<.1,'a wide one: a pair each way')
})
test('where on a road a point lies',()=>{
  const ways=[{line:[[0,0],[100,0]],width:7,surface:'gravel'},{line:[[0,40],[0,90]],width:4}],q=roadAt(ways,50,2)
  assert.equal(q.kind,'gravel');assert.equal(Math.abs(q.m),2);assert.equal(q.half,3.5);assert.deepEqual([q.dx,q.dz],[1,0])
  assert.equal(roadAt(ways,50,-2).m,-q.m);assert.equal(roadAt(ways,50,20).kind,null);assert.equal(surfaceAt(ways,50,2),'gravel')
})
const stop=(ride,kind,track,more={})=>{
  const p={ride,x:0,y:0,z:0,a:0,speed:80/3.6}
  for(let i=0;p.speed>.05&&i<3000;i++)drive(p,-1,1/60,[],[],kind?{steer:0,hold:R.holdOn(kind,{track,ride,speed:p.speed,...more}),loose:R.looseOn(kind,track,more.snow)}:{steer:0})
  return (80/3.6)**2/2/-p.z/9.81
}
test('braking is that of real roads: docs/gravel.md',()=>{
  const loose=stop('Car','gravel',0),track=stop('Car','gravel',1),kept=stop('Car','compacted',1)
  assert.ok(loose>.42&&loose<.56,'loose '+loose);assert.ok(track>.55&&track<.7,'track '+track);assert.ok(kept>track&&kept<.8)
  assert.ok(stop('Car','gravel',1,{wash:1})<track*.8,'washboard');assert.ok(stop('Car','gravel',1,{snow:true})<.42,'snow')
  assert.ok(stop('Car','dirt',1,{wet:1})<stop('Car','dirt',1)*.75,'mud');assert.ok(stop('SUV','gravel',0)/stop('SUV')>loose/stop('Car')*1.1,'an off-roader loses less')
})
test('asphalt is as it was, to the last bit',()=>{
  const go=o=>{const p={ride:'Car',x:0,y:0,z:0,a:0,speed:20};for(let i=0;i<300;i++)drive(p,i<150?1:-1,1/60,[],[],{steer:Math.sin(i/30),...o});return [p.x,p.z,p.a,p.speed]}
  assert.deepEqual(go({}),go({hold:1,loose:0,pace:1}));assert.equal(R.holdOn('asphalt'),1);assert.equal(R.looseOn('asphalt'),0)
  for(const ride of ['Bolt','Car'])assert.equal(R.waver('Car',5,5,20),0)
})
test('small wheels go slower there and waver, by the place',()=>{
  const top=pace=>{const p={ride:'Bolt',x:0,y:0,z:0,a:0,speed:0};for(let i=0;i<1200;i++)drive(p,1,1/60,[],[],{steer:0,pace});return p.speed}
  assert.ok(top(R.paceOn('Bolt',0))<top(1)*.6&&top(R.paceOn('Bolt',1))<top(1)*.8);assert.equal(R.paceOn('Car',0),1)
  assert.equal(R.waver('Bolt',12.3,45.6,6),R.waver('Bolt',12.3,45.6,6));assert.ok(Math.abs(R.waver('Bolt',12.3,45.6,6))<.3)
})
test('a hole rocks the body the same on every screen, and it comes to rest',()=>{
  const run=()=>{const s=fresh(0,0,0);let most=0;for(let i=0;i<240;i++){const b=i>30&&i<34?-.05:0;rock(s,b,1/60);swing(s,'Car',1/60);heave(s,0,1/60,1,b/2);most=Math.max(most,Math.abs(s.roll),Math.abs(s.h))}return [most,s.roll,s.h]}
  const a=run();assert.deepEqual(a,run());assert.ok(a[0]>.004&&a[0]<.09,'most '+a[0]);assert.ok(Math.abs(a[1])<1e-3&&Math.abs(a[2])<1e-3)
})
test('the dust: more on gravel than on grass, bigger the faster, none in the rain',()=>{
  const rate=q=>wheels({speed:18,road:true,loose:true,...q}).find(w=>w[0]==='dust')?.[1]||0
  assert.ok(rate({dust:R.KINDS.gravel.dust})>3*rate({dust:R.KINDS.grass.dust}));assert.equal(rate({rain:.6}),0)
  assert.ok(plume(22)>plume(3)*1.5)
})
test('a stone cracks a windscreen only close behind and fast on stones',()=>{
  const p={x:0,z:0,a:0}
  assert.equal(R.follows(p,{x:0,z:-12,a:0}),12);assert.equal(R.follows(p,{x:0,z:12,a:0}),0);assert.equal(R.follows(p,{x:5,z:-12,a:0}),0);assert.equal(R.follows(p,{x:0,z:-12,a:Math.PI}),0)
  assert.ok(R.chip('gravel',25,25,8)>0);for(const q of [R.chip('dirt',25,25,8)*10,R.chip('asphalt',25,25,8),R.chip('gravel',8,8,8),R.chip('gravel',25,25,40)])assert.ok(q<=R.chip('gravel',25,25,8)*2)
  assert.equal(R.chip('asphalt',25,25,8),0);assert.equal(R.chip('gravel',25,25,40),0)
})
