// B2099: the snow-shoveller's work: the snow is moved, not lost; the server does the same as the page; the pay follows the
// work; a cleaned path stays, then snows over; in summer there is no work and a running one ends with its pay.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as L from '../public/lumi-rules.js'
import {caps} from '../public/earn-rules.js'
import {reasons} from '../server/economy.mjs'
import {lumiKeeper} from '../server/lumi.mjs'
import {lumi as handler,lumiTick} from '../server/msg/lumi.mjs'
import {moneyStore} from '../server/money.mjs'

const s=L.sites[0],sum=a=>a.reduce((n,v)=>n+v,0)
let ids=0
const person=(uid,o={})=>({id:++ids,uid,room:'city',x:0,z:0,a:0,ride:'',dead:0,...o})
const put=(p,s,u,v,towards)=>{[p.x,p.z]=L.world(s,u,v);if(towards){const [x,z]=L.world(s,...towards);p.a=Math.atan2(p.x-x,p.z-z)}return p}
const ask=(p,s)=>{const q=L.askAt(s);p.x=q.x;p.z=q.z;return p}

test('a place of the world and one of the path are the same place', () => {
  for(const s of L.sites){
    const [x,z]=L.world(s,3.2,-.7),[u,v]=L.local(s,x,z)
    assert.ok(Math.abs(u-3.2)<1e-9&&Math.abs(v+.7)<1e-9)
    assert.deepEqual([s.nu,s.nv],[35,5])
    const q=put({},s,1,0,[5,0]);assert.ok(L.facing(s,q.a)[0]>.999)
    // Who asks and the neighbour stand clear of the path.
    for(const o of [L.askAt(s),L.byAt(s)]){const [u,v]=L.local(s,o.x,o.z);assert.ok(u<-.5||u>s.len+.5||Math.abs(v)>s.wide/2+.5)}
  }
})

test('no snow is lost or made between the path, the shovel and the banks', () => {
  const st=L.fresh(s,4),before=sum(st.cells);let load=0
  for(let u=-.4;u<14;u+=.2){
    const q=put({},s,u,.3,[u+1,.3]),got=L.scoop(st,L.under(s,st,q.x,q.z,q.a),load);load+=got
    assert.ok(load<=L.blade.load)
    if(load===L.blade.load){L.heap(st,L.sideOf(s,q.x,q.z,q.a),L.rowOf(s,q.x,q.z,q.a),load);load=0}
    assert.equal(sum(st.cells)+load+sum(st.bank[0])+sum(st.bank[1]),before)
  }
  assert.ok(sum(st.bank[1])>sum(st.bank[0]),'along the path it goes to the nearer side')
  assert.ok(sum(st.cells)<before*.8)
})

test('the packed text of a path reads back the same, and nonsense is refused', () => {
  const a=L.fresh(s,3),b=L.empty(s);L.heap(a,1,5,60);assert.ok(L.read(s,b,JSON.parse(JSON.stringify(L.full(a)))));assert.deepEqual(b,a)
  for(const bad of [null,{},{c:'1'},{...L.full(a),b:['x']}])assert.equal(L.read(s,L.empty(s),bad),false)
})

test('every round has ice, a wish, or both', () => {
  const seen=new Set()
  for(let n=0;n<60;n++){const st=L.fresh(s,n);assert.equal(st.gritty,st.ice.some(v=>v));assert.ok(st.gritty||st.wish);seen.add(+st.gritty+2*st.wish)}
  assert.equal(seen.size,3)
})

// Plays a whole path the way a player does, walking up and down it: returns how many throws, blows and handfuls it took.
function play(d,p,s,now,{side}={}){
  const did={toss:0,chop:0,sand:0},step=()=>now+=200
  const st=()=>{const st=L.empty(s);assert.ok(L.read(s,st,d.view(s.id)));return st}
  for(let round=0;round<4&&L.phase(st())==='lumi';round++)for(const v of [-.72,-.24,.24,.72])for(let u=-.6;u<s.len-.2;u+=.3){
    put(p,s,u,v,[u+1,v]);step();d.push(p,L.under(s,st(),p.x,p.z,p.a),now)
    if(d.you(p).load>=L.blade.load-6||u+.3>=s.len-.2){step();step();if(d.toss(p,side??(v>0?1:0),now))did.toss++}
  }
  for(let k;did.chop<200&&L.phase(st())==='jaa';){const i=st().ice.findIndex(v=>v);put(p,s,...L.middleOf(s,i));now+=400;k=L.iceNear(s,st(),p.x,p.z);assert.ok(d.chop(p,k,now));did.chop++}
  for(let u=-.8;u<s.len&&L.phase(st())==='liiv';u+=1.1){put(p,s,u,0,[u+1,0]);now+=600;if(d.strew(p,now))did.sand++}
  return {did,now,st:st()}
}

test('a whole path is cleaned, chopped and sanded in a sensible number of moves and paid once', () => {
  for(const seed of [0,1,2,30,31,32]){
    const d=lumiKeeper(':memory:',{test:true}),p=ask(person('a'),s);d.set({seed:{site:s.id,n:seed}},1e6)
    assert.equal(d.take(p,s.id,1e6).did,'take')
    const r=play(d,p,s,1e6,{side:1-s.house}),q=d.you(p)
    assert.equal(L.phase(r.st),'valmis','seed '+seed)
    assert.ok(r.did.toss>=18&&r.did.toss<60,'throws '+r.did.toss);assert.ok(r.did.chop<40,'blows '+r.did.chop)
    assert.ok(L.wished(q))
    assert.equal(d.back(put(p,s,8,0),r.now).error,'Vii labidas tagasi')
    const end=d.back(ask(p,s),r.now)
    assert.equal(end.over.how,'done');assert.ok(end.over.pay>=15&&end.over.pay<=L.pay.most,'pay '+end.over.pay)
    assert.equal(d.back(p,r.now),null);assert.equal(d.you(p),null)
    assert.ok(d.take(p,s.id,r.now).error,'a clean path has no work')
    d.close()
  }
  assert.ok(L.pay.most<=caps.lumi.each);assert.equal(reasons.lumi.kind,'in')
})

test('the server believes only what the player can reach', () => {
  const d=lumiKeeper(),p=ask(person('a'),s);let now=1e6
  assert.ok(d.take(put(person('b'),s,40,0),s.id,now).error);assert.ok(d.take({...p,uid:''},s.id,now).error);assert.ok(d.take(p,'nowhere',now).error)
  assert.equal(d.push(p,[0],now),null,'no shovel');d.take(p,s.id,now);assert.ok(d.take(p,s.id,now).error)
  put(p,s,0,0,[1,0]);const all=[...Array(L.cells(s)).keys()]
  assert.equal(d.push(p,all,now),null,'too many');assert.deepEqual([d.push(p,all.slice(-5),now).c.filter((v,i)=>i%2).every(v=>v>=7),d.you(p).load],[true,0],'the far end stays as it was')
  for(const bad of [null,'x',[-1],[1e9],[.5],[]])assert.equal(d.push(p,bad,now),null)
  assert.equal(d.toss(p,1,now),null,'an empty shovel')
  for(let i=0;i<20;i++)d.push(p,all.slice(0,20),now)
  assert.equal(d.you(p).load,L.blade.load);assert.equal(d.you(p).snow,0,'work counts once it is thrown')
  assert.equal(d.toss(p,2,now),null);assert.ok(d.toss(p,1,now));assert.equal(d.toss(p,1,now),null)
  assert.equal(d.strew(p,now+1e3),null,'no sand on snow')
  p.ride='Bike';assert.equal(d.push(p,all.slice(0,20),now),null)
  d.close()
})

test('a clean path stays for a while, then snows over and has work again', () => {
  const d=lumiKeeper(':memory:',{random:()=>.3}),p=ask(person('a'),s);let now=1e6
  d.take(p,s.id,now);const r=play(d,p,s,now);now=r.now;d.back(ask(p,s),now);d.tick(now,[])
  const depth=()=>{const st=L.empty(s);L.read(s,st,d.view(s.id));return L.mean(st)}
  const was=depth(),until=now+L.times.keep-2e3
  for(;now<until;now+=1000)assert.deepEqual(d.tick(now,[]).shown,[])
  assert.equal(depth(),was)
  for(let k=0;k<240;k++)d.tick(now+=1000,[])
  assert.ok(depth()>=3);assert.equal(d.take(p,s.id,now).did,'take')
  d.close()
})

test('while it snows the worked path gets new snow, and it is paid when cleared too', () => {
  const d=lumiKeeper(':memory:',{falling:()=>.6}),p=ask(person('a'),s);let now=1e6
  d.take(p,s.id,now);put(p,s,0,0,[1,0]);for(let k=0;k<5;k++)d.push(p,[0,1,2,3,4,5,6,7,8,9],now);d.toss(p,1,now)
  const sumOf=()=>{const st=L.empty(s);L.read(s,st,d.view(s.id));return sum(st.cells)},was=sumOf()
  for(let k=0;k<80;k++)d.tick(now+=1000,[p])
  assert.ok(sumOf()>was);assert.ok(d.you(p));d.close()
})

test('when the snow melts the running work ends with its pay, and there is none in summer', () => {
  let cold=true
  const d=lumiKeeper(':memory:',{winter:()=>cold}),p=ask(person('a'),s);let now=1e6
  d.take(p,s.id,now);const r=play(d,p,s,now);now=r.now;cold=false
  const {over}=d.tick(now,[p]);assert.equal(over.length,1);assert.equal(over[0].how,'melted');assert.ok(over[0].pay>=10)
  assert.equal(d.tick(now+1000,[p]).over.length,0);assert.equal(d.take(ask(p,s),s.id,now).error,'Lund ei ole')
  cold=true;assert.equal(d.take(p,s.id,now+2000).did,'take','the next winter starts with whole snow');d.close()
})

test('a restart keeps the path, the banks and the running work', () => {
  const dir=mkdtempSync(join(tmpdir(),'lumi-')),path=join(dir,'g.sqlite')
  try{
    const p=ask(person('a'),s);let d=lumiKeeper(path);d.take(p,s.id,1e6);put(p,s,0,0,[1,0]);d.push(p,[0,1,2,3,4],1e6);d.toss(p,0,1e6)
    const {p:who,...was}=d.view(s.id),mine=d.you(p);assert.deepEqual(who,[p.id]);d.close()
    d=lumiKeeper(path);p.id=++ids;const {p:nobody,...now}=d.view(s.id);assert.deepEqual(now,was);assert.deepEqual(nobody,[])
    assert.equal(d.look(p),s.id);assert.deepEqual(d.view(s.id).p,[p.id]);assert.deepEqual(d.you(p),mine);d.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('who goes away or stays away is paid for the work and the shovel is free', () => {
  const d=lumiKeeper(),p=ask(person('a'),s);let now=1e6
  d.take(p,s.id,now);d.tick(now,[p]);d.tick(now+=L.times.idle-5e3,[]);assert.ok(d.you(p));const {over}=d.tick(now+=20e3,[]);assert.equal(over[0].how,'left');assert.equal(over[0].pay,0)
  d.take(p,s.id,now);p.x+=500;assert.equal(d.tick(now+1000,[p]).over[0].how,'left');d.close()
})

test('the handler shows the snow to those near and pays from the server’s purse', () => {
  const d=lumiKeeper(),money=moneyStore(':memory:',{}),out=new Map(),a=ask(person('a'),s),b=ask(person('b'),s),far=person('c',{x:9e3})
  const S=[{},{},{}],w={lumi:d,money,peers:new Map([[S[0],a],[S[1],b],[S[2],far]]),leaps:{calm:l=>!!l},send:(t,m)=>{if(!out.has(t))out.set(t,[]);out.get(t).push(m)}},c={};let now=1e6
  money.open('a','tab-aaaaaaaa',now)
  const say=o=>{out.clear();now+=250;handler.lumi({lumi:o},{s:S[0],p:a,now,c,w});return (out.get(S[0])||[]).map(m=>m.lumi).filter(Boolean)}
  assert.equal(say({take:s.id}).at(-1).did,'take');assert.deepEqual(out.get(S[1])[0].lumi.p,[a.id]);assert.equal(out.has(S[2]),false)
  put(a,s,0,0,[1,0]);say({push:[0,1,2,3,4,5,6,7]});const seen=out.get(S[1])[0].lumi;assert.equal(seen.id,s.id);assert.ok(seen.c.length>=8)
  c.leap={};assert.deepEqual(say({toss:1}),[]);c.leap=null
  for(const bad of [null,5,'x',[],{},{take:1},{push:'x'},{toss:9},{chop:-1}])for(const m of say(bad))assert.equal(m.c||m.b||m.i||m.did,undefined)
  assert.equal(say({test:{winter:false}}).some(m=>m.did),false)
  const had=money.state('a',now).cash;a.snow=0;d.you(a)
  now=play(d,a,s,now).now;ask(a,s);const end=say({back:true}).find(m=>m.over).over
  assert.equal(end.how,'done');assert.equal(money.state('a',now).cash-had,end.pay);assert.ok(end.pay>=15)
  lumiTick(w,now);d.close();money.close?.()
})
