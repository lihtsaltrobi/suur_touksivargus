// B2107: the bin lorry's crew: every round is another one and can be done, a bin behaves by its weight, haste at the lift spills, the
// server counts the load and pays once, two share a round, and a restart loses nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as R from '../public/waste-rules.js'
import * as B from '../public/waste-bin-rules.js'
import * as L from '../public/waste-lorry-rules.js'
import {places} from '../public/waste-places.js'
import {caps} from '../public/earn-rules.js'
import {reasons} from '../server/economy.mjs'
import {wasteKeeper,rideOf} from '../server/waste.mjs'
import {prygi,wasteTick} from '../server/msg/waste.mjs'
import {moneyStore} from '../server/money.mjs'

test('the stops: enough in every district, each bin some way from where the lorry stands, none twice',()=>{
  assert.ok(places.length>=4)
  for(const d of places){
    assert.ok(d.stops.length>=9,d.id+' '+d.stops.length);assert.equal(new Set(d.stops.map(q=>q.x+','+q.z)).size,d.stops.length)
    for(const q of d.stops){const lift=L.dockAt({x:q.lorry[0],z:q.lorry[1],a:q.lorry[2]}),pts=[[q.x,q.z],...q.way,[lift.x,lift.z]];let n=0;for(let i=1;i<pts.length;i++)n+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);assert.ok(n>7&&n<38,q.address+' '+n)}
  }
})
test('a round has six to nine stops, is the same from the same number and another from the next, and pays by the money rules',()=>{
  const seen=new Set(),odd=new Set(),finds=new Set(),pays=[],perHour=[]
  for(let s=1;s<500;s++){
    const q=R.round(s);assert.deepEqual(R.round(s),q)
    assert.ok(q.stops.length>=6&&q.stops.length<=9);assert.ok(q.bins.length>=q.stops.length&&q.bins.length<=18);assert.equal(new Set(q.stops.map(o=>o.i)).size,q.stops.length)
    seen.add(q.district+q.stops.map(o=>o.i));for(const o of q.stops)if(o.trouble)odd.add(o.trouble);for(const b of q.bins){if(b.find)finds.add(b.find);assert.ok(b.kg>=B.own&&b.kg<=B.most)}
    assert.ok(q.stops.filter(o=>o.trouble).length<=3)
    const kg=q.bins.reduce((n,b)=>n+R.rubbish(b.kg),0),pay=R.payFor({kg,tidy:q.bins.length,fixed:q.stops.map(o=>o.trouble).filter(Boolean),worth:q.bins.reduce((n,b)=>n+(R.goodOf[b.find]?.[2]||0),0),late:0,crew:1})
    pays.push(pay);perHour.push(pay/(R.allowed(q)/3600000));assert.ok(kg<L.hold)
  }
  assert.ok(seen.size>480);assert.equal(odd.size,R.troubles.length);assert.equal(finds.size,R.good.length+R.odd.length)
  perHour.sort((a,b)=>a-b);assert.ok(perHour[250]>100&&perHour[250]<caps.waste.hour,'an hour '+perHour[250])
  assert.ok(Math.max(...pays)<=caps.waste.each&&R.pay.most<=caps.waste.each);assert.equal(reasons.waste.kind,'in')
  const q={kg:400,tidy:4,fixed:[],worth:0,late:0,crew:1};assert.ok(R.payFor({...q,late:200000})<R.payFor(q));assert.ok(R.payFor({...q,crew:2})<R.payFor(q)&&2*R.payFor({...q,crew:2})>R.payFor(q));assert.equal(R.payFor({...q,kg:0}),0)
})
test('the page and the server deal the same round whatever sorts for them',()=>{
  const sort=Array.prototype.sort
  const calls=[];try{Array.prototype.sort=function(...o){calls.push(1);return sort.apply(this,o)};R.round(7)}finally{Array.prototype.sort=sort}
  assert.equal(calls.length,0,'no sorting by chance')
})
// Pulls a bin straight and then round a corner; the most it leaned, or 'tip'.
function corner(kg,v,ground=''){
  const b=B.take({x:0,z:0,a:0});let x=0,z=-1.34,a=0,most=0
  for(let t=0;t<4;t+=1/60){if(t>1.5)a+=Math.min(.13,Math.max(0,1.57-a));x-=Math.sin(a)*v/60;z-=Math.cos(a)*v/60;if(B.drag(b,{x,z,head:a,moving:true},1/60,kg,{ground}))return 'tip';most=Math.max(most,Math.abs(b.roll));assert.ok(Math.abs(Math.hypot(x-b.x,z-b.z)-B.LONG-B.ARM)<.35,'in the hand')}
  return most
}
test('a full bin goes over in a corner taken at a run, an empty one does not; ice makes it worse; walking is safe',()=>{
  assert.equal(corner(78,4.5),'tip');assert.ok(corner(14,4.5)<.4);assert.ok(corner(78,1.6)<.2)
  assert.ok(corner(45,2.6,'ice')>corner(45,2.6)*1.4);assert.equal(corner(78,2.6,'ice'),'tip')
  assert.ok(B.pace(78)<.6&&B.pace(B.own)>.9&&B.pace(78,'ice')<B.pace(78))
})
test('a bin is pushed when one walks at it, and stays before one',()=>{
  const b=B.take({x:0,z:0,a:0});let x=.1,z=-1.3;const a=Math.PI+.3
  for(let t=0;t<3;t+=1/60){x-=Math.sin(a)/60;z-=Math.cos(a)/60;assert.equal(B.drag(b,{x,z,head:a,moving:true},1/60,60),'')}
  assert.ok(b.push&&b.z>z+.8,'before the walker');assert.ok(Math.abs(Math.atan2(Math.sin(b.a-.3),Math.cos(b.a-.3)))<.1,'steered his way')
})
test('the lift: held all the way it spills, eased off before the edge it does not; steps of any length give the same',()=>{
  const go=until=>{const l=L.fresh();for(let t=0;t<12&&!l.out;t+=1/60)L.raise(l,t<until||l.v<.3,1/60);return l}
  assert.ok(go(9).spill>.2);assert.equal(go(1.1).spill,0);assert.equal(go(1.4).spill,0)
  const a=L.fresh(),b=L.fresh();for(let i=0;i<60;i++)L.raise(a,true,1/60);L.raise(b,true,1);assert.ok(Math.abs(a.y-b.y)<1e-9)
  const v={x:10,z:20,a:.7},d=L.dockAt(v);assert.ok(L.lined(v,d).ok);assert.ok(!L.lined(v,{...d,a:d.a+.8}).ok);assert.ok(!L.lined(v,{...d,x:d.x+.7}).ok)
  // Beside it or the wrong way round: swung into its place, the shorter way.
  for(const o of [0,2,3.1,-3.1]){const from={x:d.x+1,z:d.z+.6,a:d.a+o};assert.deepEqual(Object.values(L.swung(v,from,0)).map(n=>+n.toFixed(6)),Object.values(from).map(n=>+n.toFixed(6)));const end=L.swung(v,from,1);assert.ok(L.lined(v,end).ok&&Math.abs(end.a-from.a)<=Math.PI)}
  assert.ok(L.swingTime(1)>L.swingTime(0))
})

// ---- The server, with players of paper.
let ids=0
function world(path,o={}){
  const w={peers:new Map(),out:[],state:{rev:0,values:{}},leaps:null,waste:wasteKeeper(path,{test:true,random:()=>.123,...o}),money:moneyStore(':memory:',{})}
  w.room=()=>w.state;w.inRoom=()=>{};w.send=(s,m)=>{w.out.push([s,m])};return w
}
function player(w,uid){w.money.open(uid,'tab-'+uid+'aaaaaaa',1e9);const p={id:++ids,uid,name:uid,room:'city',x:0,z:0,y:0,a:0,ride:'',dead:0,speed:0},s={};w.peers.set(s,p);p.say=(m,now)=>prygi.prygi({prygi:m},{s,p,now,c:p.c??={},w});p.s=s;return p}
const put=(p,x,z)=>{p.x=x;p.z=z;return p}
const lorry=w=>Object.values(w.state.values).find(v=>v.type==='BinLorry')
const run=w=>w.waste.all()[0]
function park(w,x,z,a){Object.assign(lorry(w),{x,z,a,owner:0})}
// A whole round by one or two players, everything solved on the way. Gives the time it ended.
function play(w,crew,now,{haste=false}={}){
  const tick=()=>{now+=1000;wasteTick(w,now)},wait=n=>{for(let i=0;i<n;i++)tick()}
  const q=R.round(run(w).seed);let turn=0
  for(let k=0;k<q.stops.length;k++){
    const s=q.stops[k],home=()=>{for(const p of crew)put(p,s.x+.5,s.z)};park(w,...s.lorry);tick()
    if(s.trouble==='auto'){for(let i=0;i<R.needs.auto;i++){put(crew[0],s.lorry[0]+1.5,s.lorry[1]);tick();crew[0].say({knock:k},now)}assert.equal(run(w).odd[k],2)}
    for(let i=0;i<q.bins.length;i++){
      if(q.bins[i].stop!==k)continue
      const p=crew[turn++%crew.length],b=()=>run(w).bins[i];home();tick()
      if(q.bins[i].trouble){p.say({grab:i},now);assert.equal(b().st,'home','not while '+q.bins[i].trouble)}
      if(q.bins[i].trouble==='kass')p.say({lid:i},now)
      if(q.bins[i].trouble==='kinni')for(let n=0;n<R.needs.kinni;n++){tick();p.say({kick:i},now)}
      p.say({grab:i},now);assert.equal(b().st,'held');if(s.trouble==='naaber'&&q.bins[i].squeak)assert.ok(run(w).odd[k]>0)
      const d=L.dockAt(lorry(w));put(p,d.x+Math.sin(d.a)*-1,d.z-Math.cos(d.a));tick()
      p.say({dock:{x:d.x,z:d.z,a:d.a}},now);assert.equal(b().st,'lift');const load=run(w).load
      p.say({lift:1},now);if(haste)now+=3000
      // By the eye: held while it is slow, let go once it is quick.
      for(let n=0;n<60&&!b().out;n++){now+=150;p.say({lift:haste||run(w).lift.s.v<.36?1:0},now)}
      assert.equal(b().out,1);assert.ok(run(w).load>load||R.rubbish(q.bins[i].kg)<2)
      if(run(w).ask)p.say({odd:'jata'},now)
      if(haste)assert.ok(b().bags>0)
      wait(4);while(b().bags){tick();p.say({bag:i},now)}
      p.say({grab:i},now);home();p.say({drop:{x:s.x,z:s.z,a:0}},now);assert.equal(b().tidy,1)
      if(s.trouble==='naaber'&&q.bins[i].squeak){p.say({oil:i},now);assert.equal(run(w).odd[k],2)}
    }
    if(s.trouble==='jooksja'){assert.equal(run(w).odd[k],1);wait(6);crew[0].say({caught:k},now);assert.equal(run(w).odd[k],2)}
  }
  const e=R.at(R.tip,R.weigh.u,R.weigh.v);park(w,e.x,e.z,e.a);for(const p of crew)put(p,e.x+2,e.z);tick();crew[0].say({weigh:true},now);assert.ok(run(w).kg>50)
  // The tail over the pit: the lorry's front away from the wall.
  const f=R.at(R.tip,R.pit.u,R.pit.v-5);park(w,f.x,f.z,f.a);for(const p of crew)put(p,f.x+2,f.z);tick();assert.ok(R.atPit(lorry(w)));crew[0].say({empty:true},now);assert.ok(run(w).out);crew[0].say({empty:true},now)
  wait(8);return now
}
test('alone a whole round is played from the yard to the pay, for many numbers',()=>{
  for(const seed of [1,2,3,5,8,13,21,34,55,89,144,233]){
    const w=world(':memory:'),p=put(player(w,'mina'),R.bossAt.x,R.bossAt.z);let now=1e9
    p.say({take:true},now);assert.ok(run(w)&&lorry(w));assert.equal(lorry(w).id,rideOf(run(w).id));w.waste.set({seed},now)
    now=play(w,[p],now,{haste:seed%2===0});assert.equal(w.waste.all().length,0)
    const over=w.out.map(([,m])=>m.prygi?.over).filter(Boolean);assert.equal(over.length,1);assert.ok(over[0].pay>20&&over[0].pay<=R.pay.most,seed+': '+over[0].pay)
    // Nothing is left to be paid again.
    p.say({empty:true},now);p.say({weigh:true},now);wasteTick(w,now+1000);assert.equal(w.out.filter(([,m])=>m.prygi?.over).length,1)
    // The lorry goes once nobody needs it.
    for(let i=0;i<100;i++)wasteTick(w,now+=1000);assert.equal(lorry(w),undefined);w.waste.close()
  }
})
test('two do a round together, see the same, and each is paid once',()=>{
  const w=world(':memory:'),a=put(player(w,'ats'),R.bossAt.x,R.bossAt.z),b=put(player(w,'bella'),R.bossAt.x,R.bossAt.z),c=put(player(w,'carl'),R.bossAt.x,R.bossAt.z);let now=1e9
  a.say({take:true},now);b.say({look:true},now);assert.equal(w.out.at(-1)[1].prygi.crews.length,1)
  b.say({join:run(w).id},now);c.say({join:run(w).id},now);assert.deepEqual(run(w).crew,['ats','bella']);w.waste.set({seed:77},now)
  // Only one of them can hold a bin, and only one bin each.
  assert.ok(R.bays.every((q,i)=>R.bays.every((o,k)=>i===k||Math.hypot(q.x-o.x,q.z-o.z)>3)),'the lorries stand beside each other')
  const s=run(w).bins.findIndex((q,i)=>!q.trouble);put(a,run(w).bins[s].x,run(w).bins[s].z);put(b,a.x,a.z);w.out.length=0;a.say({grab:s},now);b.say({grab:s},now);assert.equal(run(w).bins[s].by,'ats')
  const views=[a,b].map(p=>w.out.filter(([t,m])=>t===p.s&&m.prygi?.run).at(-1)[1].prygi.run);assert.deepEqual(views[0],views[1]);assert.equal(views[0].bins[s][1],a.id)
  a.say({drop:{x:a.x,z:a.z,a:0}},now);w.waste.set({seed:77},now)
  play(w,[a,b],now);const over=w.out.map(([,m])=>m.prygi?.over).filter(Boolean);assert.equal(over.length,2);assert.ok(over.every(o=>o.pay>15));w.waste.close()
})
test('the lift: presses that come late lose no bin, and none is emptied sooner than the lift can',()=>{
  const w=world(':memory:'),p=put(player(w,'mina'),R.bossAt.x,R.bossAt.z);let now=1e9;p.say({take:true},now);w.waste.set({seed:12},now)
  const q=R.round(12),i=q.bins.findIndex(b=>!b.trouble),b=()=>run(w).bins[i];park(w,...q.stops[q.bins[i].stop].lorry);put(p,b().x,b().z);p.say({grab:i},now+=500)
  const d=L.dockAt(lorry(w));put(p,d.x,d.z);p.say({dock:{x:d.x,z:d.z,a:d.a}},now+=500);assert.equal(b().st,'lift')
  p.say({lift:1},now+=100);p.say({lift:2,v:.3},now+=300);assert.equal(b().out,0)
  p.say({lift:0},now+=300);p.say({lift:2,v:.3},now+=1200);assert.equal(b().out,1);assert.equal(b().bags,0);w.waste.close()
})
test('the server believes only what can be reached',()=>{
  const w=world(':memory:'),p=player(w,'kaugel');let now=1e9
  p.say({take:true},now);assert.equal(run(w),undefined,'far from the boss');put(p,R.bossAt.x,R.bossAt.z);p.say({take:true},now);p.say({take:true},now);assert.equal(w.waste.all().length,1)
  const r=run(w);w.waste.set({seed:5},now);const i=r.bins.findIndex(b=>!b.trouble)
  p.say({grab:i},now);assert.equal(r.bins[i].st,'home');put(p,r.bins[i].x,r.bins[i].z);p.say({grab:i},now);assert.equal(r.bins[i].st,'held')
  p.say({drop:{x:p.x+500,z:p.z,a:0}},now);assert.ok(Math.abs(r.bins[i].x-p.x)<3.3,'no throwing across the town')
  p.say({grab:i},now);p.say({dock:{x:p.x,z:p.z,a:0}},now);assert.equal(r.bins[i].st,'held','the lorry is elsewhere')
  for(const m of [{weigh:true},{empty:true},{lift:1},{odd:'jata'},{caught:0},{grab:'x'},{grab:-1},{drop:{}},{dock:{}},{knock:99},{join:7},null,5])p.say(m,now+=300)
  assert.equal(r.kg,0);assert.equal(r.load,0)
  // It falls over: the rubbish lies about, is picked up, and the bin weighs what it did.
  const kg=r.bins[i].kg;p.say({drop:{x:p.x,z:p.z,a:0,fell:1}},now);assert.equal(r.bins[i].st,'tipped');assert.ok(r.bins[i].kg<kg)
  while(r.bins[i].bags)p.say({bag:i},now+=300);p.say({up:i},now+=300);assert.equal(r.bins[i].st,'free');assert.ok(Math.abs(r.bins[i].kg-kg)<1)
  p.say({quit:true},now);assert.equal(w.waste.all().length,0);assert.equal(w.out.at(-1)[1].prygi.gone??w.out.at(-2)[1].prygi.gone,r.id);w.waste.close()
})
test('odd finds are kept for good, a round survives a restart, and one nobody comes back to ends',()=>{
  const dir=mkdtempSync(join(tmpdir(),'waste-')),path=join(dir,'g.sqlite');let w
  try{
    w=world(path);let p=put(player(w,'mina'),R.bossAt.x,R.bossAt.z),now=Date.now(),seed=1
    while(!R.round(seed).bins.some(b=>R.oddOf[b.find]))seed++
    p.say({take:true},now);w.waste.set({seed},now);const was=JSON.stringify(w.waste.view(run(w)).bins);w.waste.close()
    w=world(path);p=put(player(w,'mina'),R.bossAt.x,R.bossAt.z);w.state.values={};wasteTick(w,now+=1000);assert.equal(JSON.stringify(w.waste.view(run(w)).bins),was);assert.ok(lorry(w),'its lorry too')
    play(w,[p],now);assert.deepEqual(w.waste.finds('mina').map(f=>f.choice),['jata']);w.waste.close()
    w=world(path);assert.equal(w.waste.finds('mina').length,1);assert.equal(w.waste.all().length,0)
    p=put(player(w,'mina'),R.bossAt.x,R.bossAt.z);now=1e9;p.say({take:true},now);w.peers.clear();wasteTick(w,now+1000);assert.equal(w.waste.all().length,1);wasteTick(w,now+11*60000);assert.equal(w.waste.all().length,0);w.waste.close()
  }finally{try{w.waste.close()}catch{}rmSync(dir,{recursive:true,force:true})}
})
