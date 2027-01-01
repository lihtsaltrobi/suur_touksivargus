import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/island-place.js'
import * as R from '../public/island-work-rules.js'
import {caps} from '../public/earn-rules.js'
import {Sheet} from '../public/old-farm-kit.js'
import * as C from '../public/castle-rules.js'
import * as M from '../public/island-market-rules.js'
import {shopOf} from '../public/shop-rules.js'
import {inside} from '../public/shapes.js'
import {vehicles} from '../public/motion.js'
import {standing as sidecars,paints} from '../public/sidecar-rules.js'

test('B2031 every bigger island has a work, its pay within the cap',()=>{
  assert.deepEqual([...new Set(R.works.map(w=>w.island))].sort(),['Hiiumaa','Kihnu','Muhu','Saaremaa','Vormsi'])
  for(const w of R.works){assert.ok(w.pay>0&&w.pay<=caps[R.reason].each,w.id);assert.ok(R.total(w)>=2,w.id);assert.ok(w.ask&&w.done&&w.who&&w.title,w.id)}
  assert.equal(new Set(P.mills.map(m=>m.id)).size,P.mills.length)
})
test('B2031 the torches are lit in any order, each once',()=>{
  const w=R.byId.linnus,run=R.begin(w);assert.equal(R.act(run,{x:0,z:0}),'')
  for(const q of [...w.points].reverse()){assert.equal(R.act(run,q),'do');if(run.phase==='on')assert.equal(R.offer(run,q),null)}
  assert.equal(run.phase,'done')
  // None of them is in the castle's wall.
  const c=Math.cos(P.castle.a),s=Math.sin(P.castle.a);for(const q of [w.at,...w.points]){const x=q.x-P.castle.x,z=q.z-P.castle.z,u=x*c-z*s,v=x*s+z*c;assert.ok(Math.abs(u)>P.castle.l/2+1||Math.abs(v)>P.castle.d/2+1,u+','+v)}
})
test('B2031 stones and wood are carried one load at a time',()=>{
  for(const id of ['koguva','kopu']){const w=R.byId[id],run=R.begin(w);assert.equal(R.act(run,w.to),'');for(let i=0;i<w.n;i++){assert.equal(R.act(run,w.from),'take');assert.equal(R.act(run,w.from),'');assert.equal(R.target(run,w.from),w.to);assert.equal(R.act(run,w.to),'put')}assert.equal(run.phase,'done')}
})
test('B2276 Kihnu Manni gets into a free seat, rides along, and waits where the player leaves the vehicle',()=>{
  const k=R.begin(R.byId.kihnu),home=k.w.at,q=k.w.points[0]
  assert.equal(R.step(k,.1,q,'Sidecar',0),'','not without her');assert.deepEqual(R.target(k,q),home);assert.ok(/peale/.test(R.status(k)))
  assert.equal(R.step(k,.1,home,'',0),'');assert.equal(R.step(k,.1,home,'Sidecar',9),'');assert.equal(R.step(k,.1,home,'Sidecar',0,0),'','no seat free');assert.equal(R.step(k,.1,home,'Bike',0),'');assert.equal(R.step(k,.1,home,'Sidecar',0,1),'aboard')
  assert.equal(R.target(k,home),q);assert.equal(R.step(k,.1,q,'Sidecar',9),'');assert.equal(R.step(k,.1,q,'Sidecar',0),'point')
  const mid={x:q.x+300,z:q.z,a:0};R.step(k,.1,mid,'Sidecar',5);assert.equal(R.step(k,.1,{x:mid.x-1.5,z:mid.z},'',0),'off');const wait=R.target(k,home);assert.ok(Math.abs(wait.x-mid.x-R.side)<1e-9&&wait.z===mid.z,'on its right');assert.equal(R.step(k,.1,home,'Wagon',0),'');assert.equal(R.step(k,.1,mid,'Wagon',0),'aboard')
  for(const o of k.w.points.slice(1))assert.equal(R.step(k,.1,o,'Wagon',0),'point');assert.equal(k.phase,'done')
})
test('B2276 the sidecars of Kihnu stand apart, on the island, one beside Manni',()=>{
  assert.ok(sidecars.length>=4);assert.equal(new Set(sidecars.map(q=>q[0])).size,sidecars.length);assert.ok(Math.hypot(sidecars[0][1]-R.byId.kihnu.at.x,sidecars[0][2]-R.byId.kihnu.at.z)<9)
  for(const [,x,z,,k] of sidecars){assert.ok(x<-40000&&x>-44500&&z>143000&&z<151000);assert.ok(k<paints.length)}
})
test('B2276 the castle: one way in, from the front to the yard, and nothing else open',()=>{
  const flat=()=>0,{solids,lids,props}=C.bodies(flat,0),hit=(u,v,list=solids)=>{const q=C.inCastle(u,v);return list.some(b=>inside(b,q.x,q.z,.32))},L=C.castle
  for(let v=-L.d/2-3;v<L.yard.v0+1;v+=.25)assert.ok(!hit(C.gateU,v)&&!hit(C.gateU,v,props),'free '+v)
  for(let u=L.yard.u0+.5;u<L.yard.u1-.4;u+=.5)for(let v=L.yard.v0+.5;v<L.yard.v1-.4;v+=.5)assert.ok(!hit(u,v),u+','+v)
  // All round the yard and the passage there is wall.
  for(let u=-L.l/2;u<=L.l/2;u+=.5){assert.ok(hit(u,L.d/2-.5));if(Math.abs(u-C.gateU)>1.9)assert.ok(hit(u,-L.d/2+.5),'front '+u)}
  for(let v=-L.d/2;v<=L.d/2;v+=.5)for(const u of [-L.l/2+.5,L.l/2-.5])assert.ok(hit(u,v))
  const q=C.inCastle(C.gateU,-12);assert.ok(inside(lids[0],q.x,q.z,0)&&lids[0].base>3&&lids[0].minX<q.x&&lids[0].maxX>q.x)
  assert.deepEqual(C.toCastle(...Object.values(C.inCastle(3,-7))).map(v=>+v.toFixed(6)),[3,-7])
})
test('B2276 the market: stalls that do not stand in each other, each with a shop of the game, open by day',()=>{
  for(const q of M.stalls){
    const s=shopOf('saare'+q.id);assert.ok(s&&!s.room&&s.inside&&s.line===q.line&&s.menu.length>=3,q.id);assert.deepEqual([s.x,s.z],[q.front.x,q.front.z])
    for(const i of s.menu)assert.ok(i.price>0&&(i.heal||i.boost||i.stock),i.id)
    assert.equal(M.nearest(q.front),q);assert.ok(Math.hypot(q.front.x-q.seller.x,q.front.z-q.seller.z)>1.5)
    for(const o of M.stalls)if(o!==q)assert.ok(Math.hypot(o.x-q.x,o.z-q.z)>4.5)
  }
  assert.ok(M.open(12*60)&&!M.open(3*60)&&!M.open(22*60));assert.equal(M.nearest({x:0,z:0}),null)
})
test('B2276 the letter round fits a bicycle: its four kilometres by road at two thirds of its top speed',()=>{
  assert.ok(3980/(vehicles.Bike.speed*.66)<R.byId.vormsi.time)
})
test('B2276 from who asks to the road the ground is kept free, and nothing where no road is near',()=>{
  const k=R.wayIn({x:0,z:10},[{line:[[-50,0],[50,0]],width:7},{line:[[-5,8],[5,8]],width:2}]);assert.ok(k.length>6&&k.every(([x,z,r])=>Math.abs(x)<1e-9&&z>=0&&z<=10&&r>1));assert.deepEqual(k.at(-1).slice(0,2),[0,0])
  for(let i=1;i<k.length;i++)assert.ok(Math.hypot(k[i][0]-k[i-1][0],k[i][1]-k[i-1][1])<k[i][2]);assert.deepEqual(R.wayIn({x:0,z:90},[{line:[[-50,0],[50,0]],width:7}]),[])
})
test('B2031 the letters want a bicycle and time',()=>{
  const v=R.begin(R.byId.vormsi);for(const o of v.w.points)assert.equal(R.step(v,1,o,'Bike',5),'point');assert.equal(v.phase,'done')
  const l=R.begin(R.byId.vormsi);assert.equal(R.step(l,l.w.time+1,{x:0,z:0},'Bike',5),'late')
})
test('B2031 a mapped house gives way only where ours stands',()=>{
  const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
  assert.ok(P.replaced(box(P.castle.x,P.castle.z,15)));assert.ok(P.replaced(box(-145374,57042,9)));assert.ok(!P.replaced(box(P.castle.x+60,P.castle.z,6)));assert.ok(!P.replaced(box(0,0,6)))
  assert.ok(P.near({x:Math.round(P.castle.x/300)*300,z:Math.round(P.castle.z/300)*300}));assert.ok(!P.near({x:0,z:0}))
})
