// B2116: life on the road of the long-haul driver: what happens on the way and how one gets out of it, tiredness, rest stops, who comes
// along, the road ahead, and six lorries in one column.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from '../public/haul-life-rules.js'
import {words,riders,calls,yawns} from '../public/haul-life-lines.js'
import {stops,atStop,nearest,REACH} from '../public/haul-stops.js'
import {ahead,aside,on} from '../public/haul-ahead.js'
import * as H from '../public/haul-rules.js'
import {places,byId} from '../public/haul-places.js'
import {fuelStations} from '../server/geo.mjs'
import {haulKeeper,rideOf} from '../server/haul.mjs'
import {haul as handler,haulTick} from '../server/msg/haul.mjs'
import {moneyStore} from '../server/money.mjs'
import {rideKeeper} from '../server/rides.mjs'
import {apart,talk} from '../public/voicechat-rules.js'

const dice=(seed=1)=>()=>{seed=Math.imul(seed^seed>>>15,1|seed);seed=seed+Math.imul(seed^seed>>>7,61|seed)^seed;return((seed^seed>>>14)>>>0)/4294967296}
let ids=10
function world(t,opt={}){
  const money=moneyStore(':memory:'),city={rev:0,values:{}},w={haul:haulKeeper(':memory:',{test:true,...opt}),money,peers:new Map(),sent:[],room:()=>city,inRoom(){},rides:rideKeeper({online:id=>[...w.peers.values()].some(q=>q.id===id)}),leaps:{calm:()=>false},testState:true}
  w.send=(s,m)=>{s.got.push(m)};t.after(()=>{w.haul.close();money.close()})
  w.join=uid=>{money.open(uid,'tab-'+uid+'aaaaaaaa',1e12);const s={got:[]},p={id:++ids,uid,room:'city',x:0,z:0,a:0,ride:'',dead:0,speed:0,name:uid},c={},o={s,p,c,said(m,now){c.vedu=12;s.got.length=0;handler.vedu({vedu:m},{s,p,now,c,w});return s.got.filter(m=>m.vedu).map(m=>m.vedu)},say(m,now){return o.said(m,now).findLast(m=>m.me)||{}}};w.peers.set(s,p);return o}
  w.sit=(o,k)=>{const v=city.values['ride:'+rideOf(k)];city.values={...city.values,['ride:'+v.id]:{...v,owner:o.p.id}};Object.assign(o.p,{ride:'Rig',x:v.x,z:v.z,a:v.a,speed:0});return v}
  w.now=1e12;w.step=(s=1)=>{for(let k=0;k<s;k++){w.now+=1000;haulTick(w,w.now)}}
  return w
}
// Straight to the open road: the coupling has its own test (haul-server.test.mjs).
function hitch(w,o,me){
  const j=me.job,k=me.k;w.sit(o,k);w.step();Object.assign(o.p,H.before(j.tr,0));w.step();assert.equal(o.say({click:{v:.3}},w.now).did,'click')
  const lorry={x:o.p.x,z:o.p.z,a:o.p.a}
  for(const [what,q] of [['hoses',H.along(j.tr,-.6)],['legs',H.along(j.tr,1.6)],['lamps',H.tailOf(j.tr)]]){o.p.ride='';o.p.x=q[0];o.p.z=q[1];w.now+=1000;assert.equal(o.say({hand:what},w.now).did,what)}
  Object.assign(o.p,lorry,{ride:'Rig'});w.step();return k
}
function roll(w,l,m){for(const o of l)o.p.speed=20;for(let d=0;d<m;d+=20){for(const o of l){o.p.x-=20*Math.sin(o.p.a);o.p.z-=20*Math.cos(o.p.a)}w.step()}for(const o of l)o.p.speed=0}

test('what happens on the way: never the same on two hauls running, two at most, nothing on the first haul, always a way out for free',()=>{
  const r=dice(7);assert.deepEqual(L.plan(r,{n:0}),[]);let had=[],none=0;const seen={}
  for(let i=1;i<4000;i++){
    const ferry=i%5===0,l=L.plan(r,{n:i,had,ferry}),ids=l.map(e=>e.id);assert.ok(l.length<=2);assert.equal(new Set(ids).size,ids.length)
    for(const id of ids){assert.ok(!had.includes(id),id+' twice running');assert.ok(L.events[id].at!=='quay'||ferry);seen[id]=(seen[id]||0)+1}
    if(!l.length)none++;had=ids
  }
  assert.deepEqual(Object.keys(seen).sort(),Object.keys(L.events).sort());assert.ok(none>300&&none<1000,'now and then a quiet haul: '+none)
  for(const [id,e] of Object.entries(L.events)){
    assert.ok(e.ways.some(q=>!q.cost&&!(q.harm>0)&&(q.sec||0)<=60),id+' has a way out that costs no money and no load')
    for(const q of [...e.ways,e.pass])assert.ok((q.cost||0)<=25&&(q.harm||0)<=6&&(q.sec||0)<=60,id)
    assert.equal(words[id].ways.length,e.ways.length,id);assert.ok(words[id].see&&words[id].head)
  }
  assert.equal(L.wayOf('puu',9),null);assert.equal(L.wayOf('constructor',0),null);assert.equal(L.fineOf('politsei',3),0);assert.equal(L.fineOf('politsei',30),15);assert.equal(L.fineOf('puu',30),0)
})
test('when it comes: not by a yard, not two at once, the second after the skip or far along',()=>{
  const q={since:900,gap:1e9,left:9000,from:900,skipped:false},e=id=>({id,at:800,st:0})
  assert.ok(L.opens(e('puu'),0,q));assert.ok(!L.opens(e('puu'),0,{...q,since:700}));assert.ok(!L.opens(e('puu'),0,{...q,left:400}));assert.ok(!L.opens(e('puu'),0,{...q,from:200}));assert.ok(!L.opens(e('puu'),0,{...q,gap:200}));assert.ok(!L.opens({...e('puu'),st:2},0,q))
  assert.ok(!L.opens(e('puu'),1,q));assert.ok(L.opens(e('puu'),1,{...q,skipped:true}));assert.ok(L.opens(e('puu'),1,{...q,since:6000}))
  assert.ok(!L.opens(e('varas'),0,q));assert.ok(L.opens(e('varas'),0,{...q,rested:true}));assert.ok(!L.opens(e('praam'),0,q));assert.ok(L.opens(e('praam'),0,{...q,quay:true}))
})
test('tired: some hauls long, never more than an edge to the picture; it goes by itself',()=>{
  assert.equal(L.edge(L.tired.yawn),0);assert.equal(L.edge(100),1);assert.equal(L.edge(0),0);const one=4*L.tired.perKm+L.tired.skip(200000);assert.ok(one>15&&one<L.tired.yawn,'one long haul does not make one yawn: '+one);assert.ok(2*one>L.tired.yawn)
  assert.ok(L.tired.away(3600)>=80);assert.equal(L.rests.uinak.cost,0);assert.ok(yawns.length>2)
})
test('the words: short, and there is one for each',()=>{
  assert.deepEqual(riders.map(r=>r.id).sort(),[...L.riderIds].sort());for(const r of riders){assert.equal(r.pieces.length,5);for(const s of [r.ask,...r.pieces])assert.ok(s.length<120,s)}
  for(const s of calls)assert.ok(s.length<34);assert.equal(L.pieceAt(0,5),0);assert.equal(L.pieceAt(500,5),1);assert.equal(L.pieceAt(9e9,5),3)
})
test('a rest stop for every yard, each at a real station with a shop',()=>{
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length)
  for(const s of stops){const f=fuelStations.find(f=>Math.hypot(f[0]-s.at[0],f[1]-s.at[1])<2);assert.ok(f?.[5].shop,s.id);assert.equal(s.tales.length,2);assert.ok(s.advice);assert.equal(atStop(...s.at)?.id,s.id);assert.equal(atStop(s.at[0]+REACH+5,s.at[1]),null)}
  for(const q of places)assert.ok(nearest(q.x,q.z).d<16000,q.id)
})
test('the road ahead: along the line, over a joint on to the straightest road, against the line too',()=>{
  const w=(line,o={})=>({line,width:7,...o}),ways=[w([[0,0],[0,-100]]),w([[0,-100],[60,-100]]),w([[0,-100],[10,-200],[10,-400]]),w([[0,-100],[0,-300]],{width:2})]
  const q=ahead(ways,1,-10,0,50);assert.ok(Math.abs(q.x)<.01&&Math.abs(q.z+60)<.01&&Math.abs(q.a)<.01);const far=ahead(ways,0,-10,0,290);assert.ok(Math.abs(far.x-10)<.01&&far.z<-290)
  const back=ahead(ways,0,-90,Math.PI,50);assert.ok(Math.abs(back.z+40)<.01);assert.equal(ahead(ways,0,-90,Math.PI,200),null);assert.equal(on(ways,0,-50,Math.PI/2),null);assert.equal(ahead(ways,80,-50,0,20),null)
  const r=aside(q,3);assert.ok(Math.abs(r.x-3)<.01,'to the right of one who drives north is east')
})
test('on the server: the tree is told, sawn, and counted; a wish needs money, a fine lets a poor one off',t=>{
  const w=world(t),o=w.join('l1');o.say({look:true},w.now);o.say({test:{n:3}},w.now);const k=hitch(w,o,o.say({take:0},w.now).me)
  w.haul.set('l1',{ev:[{id:'puu',at:650,st:0},{id:'politsei',at:400,st:0}]});roll(w,[o],1000)
  let me=o.say({look:true},w.now).me;assert.equal(me.life.id,'puu');assert.ok(me.tired>0)
  assert.match(o.say({skip:true},w.now).error,/juhtus/);assert.match(o.say({rest:'uinak'},w.now).error,/Enne/)
  const used=me.job.used;w.now+=100;assert.equal(o.say({life:{id:'poder',way:0}},w.now).did,undefined,'another one is not answered')
  w.now+=9000;let r=o.say({life:{id:'puu',way:0}},w.now);assert.equal(r.did,'life');assert.equal(r.me.life,null);assert.ok(r.me.job.used>=used+10)
  assert.equal(o.say({life:{id:'puu',way:0}},w.now).did,undefined,'once')
  const was=o.say({look:true},w.now).me.tired;w.haul.set('l1',{tired:90});r=o.say({rest:'uinak'},w.now);assert.equal(r.did,'rest');assert.equal(r.me.tired,30);assert.ok(was<90);assert.match(o.say({rest:'supp'},w.now).error,/teepeatuses/)
  w.haul.set('l1',{fast:20,skipped:true,since:900,ev:[{id:'politsei',at:400,st:0}]});roll(w,[o],600);me=o.say({look:true},w.now).me;assert.equal(me.life.id,'politsei');assert.equal(me.life.fast,true)
  const cash=w.money.state('l1',w.now).cash;w.now+=3000;r=o.say({life:{id:'politsei',way:0}},w.now);assert.equal(r.fine,15);assert.equal(r.waived,cash<15&&w.money.state('l1',w.now).bank<15?true:undefined);assert.equal(r.me.life,null);assert.ok(k)
})
test('who comes along tells the story to the end, once each till all are heard',t=>{
  const w=world(t),o=w.join('l2');o.say({look:true},w.now);o.say({test:{n:3}},w.now);hitch(w,o,o.say({take:0},w.now).me)
  w.haul.set('l2',{heard:['tuba'],ev:[{id:'haal',at:650,st:0,who:'lamp'}]});roll(w,[o],1000);w.now+=2000
  const r=o.say({life:{id:'haal',way:0}},w.now);assert.equal(r.me.hitch.id,'lamp')
  const j=r.me.job,to=byId[j.to],exp=r.me.exp;w.haul.set('l2',{rolled:9000,hop:H.before(H.atBay(to,j.bay,.2),0)});Object.assign(o.p,H.before(H.atBay(to,j.bay,.2),0));o.p.rig=[0,0,0];w.step()
  const d=o.say({dock:{v:.2}},w.now);assert.equal(d.over.how,'done');assert.equal(d.over.hitch,'lamp');assert.ok(d.me.exp>=exp+L.company);assert.equal(d.me.hitch,null)
  assert.deepEqual(w.haul.of('l2').heard,['tuba','lamp']);assert.deepEqual(w.haul.of('l2').had,['haal'])
})
test('a column of six: the same order, bays by turns, one radio, a little more pay for those who drove it together',t=>{
  const w=world(t,{dice:()=>0}),l=Array.from({length:7},(_,i)=>w.join('c'+i));for(const o of l){o.say({look:true},w.now);o.say({test:{n:3,exp:50}},w.now)}
  const first=l[0].say({take:0},w.now).me,load=first.job.load,to=first.job.to,taken=[];w.step()
  const list=l[1].said({near:true},w.now).at(-1).along;assert.equal(list.length,1);assert.equal(list[0].name,'c0');assert.equal(list[0].n,1)
  for(const o of l.slice(1,4)){const r=o.say({join:first.k},w.now);assert.equal(r.me.job?.load,load,JSON.stringify(r.error));assert.equal(r.me.job.to,to);taken.push(r.me.job.out)}
  assert.equal(new Set([first.job.out,...taken]).size,4,'each trailer at a bay of its own')
  assert.match(l[4].say({join:first.k},w.now).error,/sillad/)
  const bays=l.slice(0,4).map(o=>{const me=o.say({look:true},w.now).me;hitch(w,o,me);return me.job.bay})
  roll(w,l.slice(0,4),60);for(const o of l.slice(4,6)){const r=o.say({join:first.k},w.now);assert.ok(r.me.job,r.error);bays.push(r.me.job.bay);hitch(w,o,r.me)}
  assert.match(l[6].say({join:first.k},w.now).error,/juba 6/);assert.ok(new Set(bays).size>=3,bays.join())
  l[0].s.got.length=0;w.step();for(const o of l.slice(0,6))assert.equal(o.p.col,first.k)
  l[2].s.got.length=0;l[6].s.got.length=0;l[0].said({cb:6},w.now);assert.equal(l[2].s.got.at(-1).vedu.cb.i,6);assert.ok(!l[6].s.got.length);l[2].s.got.length=0;l[0].said({cb:6},w.now+200);assert.ok(!l[2].s.got.length,'not twice in a breath')
  assert.equal(apart(l[0].p,{...l[3].p,x:l[0].p.x+5000}),talk.radio);assert.ok(apart(l[0].p,{...l[6].p,x:l[0].p.x+5000})>4000)
  for(const o of l.slice(0,6))w.haul.set(o.p.uid,{ev:[]});roll(w,l.slice(0,6),1000)
  // The skip: one after another, never on top of each other.
  const hop=l[0].say({skip:true},w.now);assert.ok(hop.hop,hop.error);Object.assign(l[0].p,{x:hop.hop.x,z:hop.hop.z,a:hop.hop.a});w.step();assert.match(l[1].say({skip:true},w.now).error,/kohe ees/);roll(w,[l[0]],60);assert.ok(l[1].say({skip:true},w.now).hop)
  const pays=[];for(const o of l.slice(0,6)){const j=o.say({look:true},w.now).me.job,end=H.before(H.atBay(byId[to],j.bay,.2),0);w.haul.set(o.p.uid,{rolled:6000,hop:end});Object.assign(o.p,end,{rig:[0,0,0]});w.step();const r=o.say({dock:{v:.2}},w.now);assert.equal(r.over?.how,'done',JSON.stringify(r.error));assert.equal(r.over.column,15);pays.push(r.over.pay);o.p.ride='';o.p.x+=400;w.step()}
  assert.ok(pays.every(n=>n>20&&n<200),pays.join());w.step();assert.equal(l[0].p.col,undefined)
})
