// B2113: the long-haul driver on the server: the haul's store, its messages, what is refused, and that only the server pays, once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as H from '../public/haul-rules.js'
import {byId,spotOf,harbour} from '../public/haul-places.js'
import {lines,landing} from '../public/ferry-rules.js'
import {haulKeeper,rideOf,ofRide} from '../server/haul.mjs'
import {haul as handler,haulTick,haulGone,driving} from '../server/msg/haul.mjs'
import {moneyStore} from '../server/money.mjs'
import {reasons} from '../server/economy.mjs'
import {rideKeeper} from '../server/rides.mjs'
import {validState} from '../server/state.mjs'

let ids=10
function world(t,path=':memory:'){
  const money=moneyStore(':memory:'),city={rev:0,values:{}},w={haul:haulKeeper(path,{test:true}),money,peers:new Map(),sent:[],room:()=>city,inRoom(){},rides:rideKeeper({online:id=>[...w.peers.values()].some(q=>q.id===id)}),leaps:{calm:()=>false},testState:true}
  w.send=(s,m)=>{w.sent.push([s,m]);s.got.push(m)};t.after(()=>{w.haul.close();money.close()})
  w.join=uid=>{money.open(uid,'tab-'+uid+'aaaaaaaa',1e12);const s={got:[]},p={id:++ids,uid,room:'city',x:0,z:0,a:0,ride:'',dead:0,speed:0,name:uid},c={};w.peers.set(s,p);const o={s,p,c,say(m,now){c.vedu=12;s.got.length=0;handler.vedu({vedu:m},{s,p,now,c,w});return s.got.map(m=>m.vedu).filter(Boolean)}};return o}
  w.sit=(o,k)=>{const v=city.values['ride:'+rideOf(k)];city.values={...city.values,['ride:'+v.id]:{...v,owner:o.p.id}};Object.assign(o.p,{ride:'Rig',x:v.x,z:v.z,a:v.a,speed:0});return v}
  return w
}
const at=(o,[x,z])=>{o.p.x=x;o.p.z=z}
// A whole haul by the rules: 1 s of the clock at a time.
function coupled(w,o,n=0,i=0){
  let now=1e12;const step=(s=1)=>{for(let k=0;k<s;k++){now+=1000;haulTick(w,now)}}
  o.say({look:true},now);if(n)o.say({test:{n}},now)
  const me=o.say({take:i},now).at(-1).me;assert.ok(me.job,'taken');const k=me.k
  w.sit(o,k);step();const t=me.job.tr;Object.assign(o.p,H.before(t,0));step()
  assert.equal(o.say({click:{v:.4}},now).at(-1).did,'click')
  const walk=(what,spot)=>{o.p.ride='';const {owner,...v}=w.room().values['ride:'+rideOf(k)];w.room().values={...w.room().values,['ride:'+v.id]:{...v,x:o.p.x,z:o.p.z}};at(o,spot);step(2);return o.say({hand:what},now).at(-1)}
  const lorry={x:o.p.x,z:o.p.z,a:o.p.a}
  assert.match(walk('hoses',[lorry.x+80,lorry.z]).error,/lähemale/)
  Object.assign(o.p,lorry);assert.equal(walk('hoses',H.along(t,-.6)).did,'hoses');Object.assign(o.p,lorry);assert.equal(walk('legs',H.along(t,1.6)).did,'legs');Object.assign(o.p,lorry);assert.equal(walk('lamps',H.tailOf(t)).did,'lamps')
  Object.assign(o.p,lorry);w.sit(o,k);Object.assign(o.p,lorry);step()
  return {k,step,get now(){return now},job:()=>o.say({look:true},now).at(-1).me.job,
    roll(m){o.p.speed=20;for(let d=0;d<m;d+=20){o.p.x-=20*Math.sin(o.p.a);o.p.z-=20*Math.cos(o.p.a);step()}o.p.speed=0}}
}
test('a haul from the offer to the dock is paid once, by the server',t=>{
  const w=world(t),o=w.join('u1'),q=coupled(w,o),job=q.job();assert.equal(job.step,'road');assert.equal(job.first,true)
  assert.match(o.say({skip:true},q.now).at(-1).error,/maanteele/);q.roll(1000)
  const r=o.say({skip:true},q.now).at(-1),s=spotOf('muuga',job.to);assert.equal(r.hop.x,s.x);assert.deepEqual({x:o.c.leap.haul.x,z:o.c.leap.haul.z},{x:s.x,z:s.z})
  Object.assign(o.p,{x:s.x,z:s.z,a:s.a});q.step();assert.ok(q.job(),'a granted jump goes on')
  // At the dock: first too far off, then as near as it should be.
  const to=byId[job.to],near=g=>{const b=H.atBay(to,job.bay,g);Object.assign(o.p,H.before(b,0));o.p.rig=[0,0,0]}
  const dx=()=>{const b=H.before(H.atBay(to,job.bay,.2),0);return b};w.haul.set('u1',{rolled:5200})
  // The last way there in steps a lorry can go.
  const end=dx(),x0=o.p.x,z0=o.p.z,n=Math.ceil(Math.hypot(end.x-x0,end.z-z0)/20);for(let i=1;i<=n;i++){o.p.x=x0+(end.x-x0)*i/n;o.p.z=z0+(end.z-z0)*i/n;q.step()}
  near(3);assert.match(o.say({dock:{v:.2}},q.now).at(-1).error,/silla/);near(.2);o.p.speed=2;assert.match(o.say({dock:{v:.2}},q.now).at(-1).error,/Peatu/);o.p.speed=0
  const before=w.money.state('u1',q.now).cash,over=o.say({dock:{v:.2}},q.now).at(-1);assert.equal(over.over.how,'done');assert.equal(over.over.clean,true);assert.equal(w.money.state('u1',q.now).cash-before,over.over.pay);assert.ok(over.over.pay>30&&over.over.pay<120,String(over.over.pay));assert.equal(over.me.n,1);assert.equal(over.me.at,job.to)
  assert.equal(over.me.offers.length,4)
  o.say({dock:{v:.2}},q.now);assert.ok(!o.s.got.some(m=>m.vedu?.over),'told again it pays nothing');assert.equal(reasons.haul.kind,'in')
  assert.ok(w.haul.trailers().some(b=>b.step==='dock'),'the trailer stays at the dock')
})
test('a jump with the trailer on ends the haul, without pay, and says so',t=>{
  const w=world(t),o=w.join('u2'),q=coupled(w,o);q.roll(300);o.s.got.length=0;o.p.x+=9000;q.step()
  const over=o.s.got.find(m=>m.vedu?.over).vedu;assert.equal(over.over.how,'hop');assert.equal(over.over.pay,0);assert.ok(!over.me.job)
})
test('across to the island by the ferry\'s own skip it goes on, and the next skip leads to the island\'s yard',t=>{
  const w=world(t),o=w.join('u3');w.haul.set('u3',{n:1,at:'parnu'});const now=1e12
  // Any offer: the trailer is made to go to the island.
  o.say({look:true},now);const q=coupled(w,o,1);const d=w.haul.of('u3');d.job.to='muhu';d.job.ferry=true
  assert.equal(spotOf('parnu','muhu').near,'main');const quay=landing(lines[0],0),land=landing(lines[0],1)
  // Brought near the quay by a granted jump.
  d.live.hop={x:quay.x,z:quay.z,until:q.now+9000};Object.assign(o.p,{x:quay.x,z:quay.z,a:0});q.step();assert.ok(d.job);Object.assign(o.p,{x:land.x,z:land.z});q.step()
  // The ferry's K also from the half of the sea that is already the other side's.
  const half=(f,q0,q1)=>({x:q0.x+(q1.x-q0.x)*f,z:q0.z+(q1.z-q0.z)*f});for(const f of [.3,.7]){Object.assign(d.live,half(f,quay,land));q.step();assert.ok(d.job,'from '+f+' of the way')}
  assert.ok(d.job,'the ferry is no teleport');assert.equal(d.job.crossed,true);const r=o.say({skip:true},q.now).at(-1);assert.ok(Math.hypot(r.hop.x-byId.muhu.x,r.hop.z-byId.muhu.z)<3200);assert.ok(harbour.main)
})
test('gone in the middle, the lorry and its trailer stand where they were, also after the server has begun anew',t=>{
  const dir=mkdtempSync(join(tmpdir(),'vedu-')),path=join(dir,'g.sqlite');t.after(()=>{try{rmSync(dir,{recursive:true,force:true})}catch{}})
  const w=world(t,path),o=w.join('u4'),q=coupled(w,o);q.roll(500);o.p.rig=[.3,0,0];q.step()
  const p={x:o.p.x,z:o.p.z};haulGone(w,o.p);w.peers.delete(o.s)
  const v=w.room().values['ride:'+rideOf(q.k)];assert.ok(!v.owner&&Math.hypot(v.x-p.x,v.z-p.z)<.1);const before=w.haul.view('u4',q.now).job
  q.step(120);assert.equal(w.haul.view('u4',q.now).job.used,before.used,'a break costs no time')
  // Nobody's gate stays blocked: after three minutes both go, and are back where they stood with their driver.
  assert.equal(w.haul.trailers().length,1);q.step(90);assert.equal(w.haul.trailers().length,0);assert.ok(!w.room().values['ride:'+rideOf(q.k)])
  w.peers.set(o.s,o.p);Object.assign(o.p,{ride:'',x:p.x+300});o.say({look:true},q.now);const back=w.room().values['ride:'+rideOf(q.k)];assert.ok(Math.hypot(back.x-p.x,back.z-p.z)<.1);assert.equal(w.haul.trailers().length,1);w.peers.delete(o.s)
  w.haul.save(q.now);const again=haulKeeper(path),a=again.view('u4',q.now);t.after(()=>again.close())
  assert.equal(a.job.step,'road');assert.ok(Math.abs(H.wrap(a.job.tr.a-o.p.a-.3))<.01);assert.ok(Math.hypot(a.lorry.x-p.x,a.lorry.z-p.z)<.1)
})
test('over it goes: half the load is lost, the crane sets it up, and it can still be delivered',t=>{
  const w=world(t),o=w.join('u5'),q=coupled(w,o);q.roll(200);assert.equal(o.say({over:-1},q.now).at(-1).did,'over');const j=q.job();assert.equal(j.state,48);assert.equal(j.step,'over')
  assert.ok(w.haul.trailers()[0].lie===-1);assert.ok(!o.say({crane:true},q.now).at(-1).did);q.step(5);assert.equal(o.say({crane:true},q.now).at(-1).did,'crane');assert.equal(q.job().step,'road')
})
test('knocks count, no faster than a ride can make them, and a load that is ruined ends it',t=>{
  const w=world(t),o=w.join('u6'),q=coupled(w,o);q.step(3);o.say({harm:{k:'bump',n:9}},q.now);assert.equal(q.job().state,91);o.say({harm:{k:'bump',n:1e9}},q.now);assert.equal(q.job().state,83)
  for(const bad of [{n:-5},{n:'x'},{n:NaN},{}])o.say({harm:bad},q.now);assert.equal(q.job().state,83)
  let over=null;for(let i=0;i<12&&!over;i++){q.step(6);over=o.say({harm:{k:'bump',n:45}},q.now).find(m=>m.over)?.over}assert.equal(over.how,'spoilt');assert.equal(over.pay,0)
})
test('nobody else moves it, and nonsense changes nothing',t=>{
  const w=world(t),a=w.join('u7'),b=w.join('u8'),q=coupled(w,a);b.p.ride='Rig';Object.assign(b.p,{x:a.p.x,z:a.p.z,a:a.p.a})
  for(const m of [{click:{v:0}},{hand:'legs'},{dock:{v:0}},{skip:true},{over:1},{crane:true},{harm:{n:5}},{quit:true},{take:99},{take:-1},{hand:'x'},{},{look:1}])b.say(m,q.now)
  assert.equal(q.job().step,'road');assert.ok(driving(w,a.p,q.k)&&!driving(w,b.p,q.k));assert.equal(ofRide(rideOf(7)),7);assert.equal(ofRide('haul-x'),0);assert.ok(validState('city',w.room().values))
  assert.match(a.say({take:0},q.now).at(-1).error,/pooleli/)
})
