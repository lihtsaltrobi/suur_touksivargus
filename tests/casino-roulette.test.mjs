// B2080: roulette: the cloth and the wheel (public/roulette-rules.js), the game on the casino's base (server/casino-roulette.mjs), how the ball falls
// (plugins/kasiino/rulett/ball.js). The house keeps 1 of 37 of every bet and no more; a late bet is refused; nothing that breaks changes a result.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spots,spotOf,spotAt,next,nameOf,odds,back,pays,calls,inWords,order,reds,colourOf,BETS,SHOW,HURRY,LANDS} from '../public/roulette-rules.js'
import {fall,ballAt,pocketOf,wheelAt,idle,idleNumber,guestBets,TAU,PERIOD,TRACK,REST} from '../public/plugins/kasiino/rulett/ball.js'
import {roulette} from '../server/casino-roulette.mjs'
import {moneyStore} from '../server/money.mjs'
import {chipStore} from '../server/casino-chips.mjs'
import {casinoKeeper,ROOM} from '../server/casino-tables.mjs'
import {places} from '../public/plugins/kasiino/places.js'
import {limits} from '../public/casino-rules.js'
import {byKind,longRun,evenings,systems,throughGame} from '../dev/casino-roulette-sim.mjs'

const T0=Date.UTC(2026,11,29,12)
// A chance that repeats (mulberry32).
const chance=(a=7)=>n=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*n)}

test('the wheel and the cloth: one zero, 157 places, each pays so that the house keeps exactly 1 of 37',()=>{
  assert.deepEqual([...order].sort((a,b)=>a-b),Array.from({length:37},(_,i)=>i));assert.equal(reds.size,18)
  for(let i=1;i<37;i++)assert.notEqual(colourOf(order[i]),colourOf(order[(i+1)%37]),'colours take turns')
  const count={};for(const s of spots)count[s.kind]=(count[s.kind]||0)+1
  assert.deepEqual(count,{number:37,split:60,street:12,corner:22,line:11,trio:2,four:1,column:3,dozen:3,even:6});assert.equal(new Set(spots.map(s=>s.id)).size,157)
  for(const s of spots){
    let sum=0;for(let n=0;n<37;n++)sum+=pays(n,s.id,5)
    assert.equal(sum,36*5,s.id);assert.ok(Number.isInteger(back(s)),s.id);assert.equal(new Set(s.n).size,s.n.length);assert.ok(nameOf(s).length<40)
  }
  assert.deepEqual(['n7','s1-2','r1','c1','l1','d1','k1','red'].map(i=>odds(spotOf(i))),[35,17,11,8,5,2,2,1]);for(const id of ['red','even','low','d1','k1'])assert.equal(pays(0,id,10),0)
  assert.deepEqual([spotOf('c25').n,spotOf('l28').n,spotOf('k1').n.slice(0,3),spotOf('f0').n],[[25,26,28,29],[28,29,30,31,32,33],[1,4,7],[0,1,2,3]]);assert.equal(pays(3,'nonsense',5),0)
  assert.deepEqual([0,7,10,11,17,20,36].map(inWords),['null','seitse','kümme','üksteist','seitseteist','kakskümmend','kolmkümmend kuus']);assert.equal(calls(17),'Seitseteist, must, paaritu.')
})
test('a finger finds every place, the arrows reach every place from every other',()=>{
  for(const s of spots){assert.equal(spotAt(s.u,s.v),s);assert.equal(spotAt(s.u+4,s.v-4),s,s.id+' with a shaky hand')}
  assert.equal(spotAt(20,20),null);assert.equal(spotAt(1010,300),null)
  const ways=[[1,0],[-1,0],[0,1],[0,-1]],reach=from=>{const seen=new Set([from]),q=[from];while(q.length){const s=q.pop();for(const d of ways){const t=next(s,...d);if(!seen.has(t)){seen.add(t);q.push(t)}}}return seen.size}
  for(const id of ['n17','n0','k3','low','high'])assert.equal(reach(spotOf(id)),spots.length,id)
  assert.equal(next(spotOf('n17'),1,0).id,'s17-20');assert.equal(next(spotOf('n17'),0,1).id,'s16-17')
})
test('a million rounds: the house keeps about 2.7 % of every kind of bet; the game itself pays the same',()=>{
  const pick=chance(11),r=byKind(1e6,pick);for(const [k,v] of Object.entries(r)){const n=spots.find(s=>s.kind===k).n.length,err=Math.sqrt(36/n-1)/1000;assert.ok(Math.abs(v-1/37)<4*err,k+' '+v)}
  assert.ok(Math.abs(throughGame(157*200,chance(3))-1/37)<.07)
})
test('no betting system wins in the long run within the limits',()=>{
  for(const [name,s] of Object.entries(systems)){
    const {staked,result}=longRun(s,1e6,chance(5));assert.ok(-result/staked>.012&&-result/staked<.043,name+' '+-result/staked)
    const e=evenings(s,6000,chance(9));assert.ok(e.mean<0,name+' '+e.mean)
  }
})

// ---- On the base, with the keeper of the tables.
function rig(file=':memory:',host='h1',now=T0){
  const money=moneyStore(file,{},true),chips=chipStore(money,{host}),peers=new Map(),sent=[],toss=[]
  const k=casinoKeeper({chips,games:[roulette],places,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o.casino]),random:{rand:()=>.5,pick:n=>(toss.shift()??0)%n}});k.tick(now)
  const at=places.find(p=>p.id==='rulett-1');let n=host==='h1'?0:50
  const join=uid=>{const p={id:++n,uid,name:'P'+n,room:ROOM,x:at.x,z:at.z},s={id:n};if(!money.has(uid)){money.open(uid,'tab-'+uid.padEnd(8,'x'),now)}peers.set(s,p);let i=0
    return {p,s,op:(o,t=now)=>k.answer(p,{op:'op-'+host+p.id+'-'+(++i),...o},t),ask:(o,t=now)=>k.answer(p,{op:'op-'+host+p.id+'-'+(++i),ask:o},t),again:(op,o,t=now)=>k.answer(p,{op,ask:o},t),heard:()=>sent.filter(([id])=>id===p.id).map(([,o])=>o)}}
  return {k,money,chips,toss,join,peers,sent,g:()=>k.table('rulett-1').g,has:u=>chips.me(u,now).chips}
}
test('a round: bets of two, taken back, all or none, the time shortened, the number only when the bets are closed',()=>{
  const r=rig(),a=r.join('ua'),b=r.join('ub'),c=r.join('uc');for(const x of [a,b,c]){x.op({buy:200});if(x!==c)assert.equal(x.op({sit:'rulett-1'}).ok,true)}
  assert.ok(r.g().since);assert.equal(a.ask({bets:[{on:'n17',n:5},{on:'red',n:20},{on:'n17',n:2}]}).ok,true);assert.equal(r.has('ua'),173)
  assert.equal(a.ask({bets:[{on:'n1',n:5},{on:'n1',n:limits.bet.rulett.max}]}).why,'max');assert.equal(a.ask({bets:[{on:'n1',n:5},{on:'n99',n:5}]}).why,'bet');assert.equal(r.has('ua'),173,'all or none')
  assert.equal(a.ask({bets:[]}).why,'bet');assert.equal(a.ask({bets:'x'}).why,'bet');assert.equal(a.ask({bets:[null]}).why,'bet')
  assert.equal(a.ask({back:{on:'n17',n:3}}).ok,true);assert.equal(a.ask({back:{on:'n17',n:9}}).why,'bet');assert.equal(a.ask({back:{on:'n18',n:1}}).why,'bet');assert.equal(r.has('ua'),176)
  assert.equal(a.ask({ready:true}).ok,true);assert.equal(r.g().st,'open','the neighbour gets a moment');assert.equal(r.g().until,T0+HURRY)
  assert.equal(b.ask({bet:{on:'d2',n:30}},T0+1000).ok,true);assert.equal(b.ask({clear:true},T0+1100).ok,true);assert.equal(r.has('ub'),200);assert.equal(b.ask({bet:{on:'d2',n:30}},T0+1200).ok,true)
  assert.equal(JSON.stringify(r.sent).includes('"r":{'),false,'no message has told a number')
  r.toss.push(17);assert.equal(b.ask({ready:true},T0+1300).ok,true)
  const g=r.g();assert.deepEqual([g.st,g.r.n,g.until],['show',17,T0+1300+SHOW]);assert.deepEqual([r.has('ua'),r.has('ub')],[176+4*36,170+90]);assert.deepEqual(g.last,[17])
  const last=[a,b,c].map(x=>x.heard().filter(o=>o.table).at(-1).table.g);assert.deepEqual(last[0],last[1]);assert.deepEqual(last[0],last[2],'the looker-on sees the same')
  assert.equal(a.ask({bet:{on:'red',n:5}},T0+1400).why,'shut');assert.equal(a.ask({back:{on:'red',n:20}},T0+1400).why,'shut');assert.equal(a.ask({clear:true},T0+1400).why,'shut')
  r.k.tick(T0+1300+SHOW);assert.deepEqual([r.g().st,r.g().n,r.g().bets.length,r.g().last],['open',2,0,[17]])
})
test('a late bet is refused even before the clock has closed the round',()=>{
  const r=rig(),a=r.join('ua');a.op({buy:200});a.op({sit:'rulett-1'});a.ask({bet:{on:'red',n:10}})
  assert.equal(a.ask({bet:{on:'n5',n:10}},T0+BETS-1).ok,true);for(const what of [{bet:{on:'n5',n:10}},{bets:[{on:'n5',n:10}]},{back:{on:'n5',n:10}},{clear:true},{ready:true}])assert.equal(a.ask(what,T0+BETS).why,'shut')
  assert.equal(r.has('ua'),180);r.toss.push(5);r.k.tick(T0+BETS);assert.equal(r.g().r.n,5);assert.equal(r.has('ua'),180+360+20)
})
test('a lost connection and a server that starts anew change no result and lose no chip',()=>{
  const dir=mkdtempSync(join(tmpdir(),'rulett-')),file=join(dir,'m.sqlite')
  try{
    const r=rig(file),a=r.join('ua');a.op({buy:200});a.op({sit:'rulett-1'});a.ask({bet:{on:'n8',n:10}})
    // The answer is lost and the page asks again: once.
    const bet={bet:{on:'black',n:20}};a.again('kordus-0001',bet);assert.equal(a.again('kordus-0001',bet).again,true);assert.equal(r.has('ua'),170)
    // The page is gone while the ball runs: the bets stay, the win comes.
    r.toss.push(8);r.peers.delete(a.s);r.k.tick(T0+BETS);r.k.tick(T0+BETS+1000);assert.equal(r.has('ua'),170+360+40)
    // A crash while the ball runs: the result is paid already and is not paid again.
    const r2=rig(file,'h2',T0+9e5);assert.equal(r2.chips.me('ua',T0+9e5).chips,570);const b=r2.join('ua');b.op({sit:'rulett-1'},T0+9e5);b.ask({bet:{on:'n1',n:50}},T0+9e5);assert.equal(r2.chips.me('ua',T0+9e5).chips,520)
    // A crash while the bets are open: they come back once.
    const r3=rig(file,'h3',T0+18e5);assert.equal(r3.chips.me('ua',T0+18e5).chips,570);const r4=rig(file,'h4',T0+27e5);assert.equal(r4.chips.me('ua',T0+27e5).chips,570)
    for(const x of [r,r2,r3,r4])x.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('the ball ends in the pocket of the number the server drew, runs against the wheel and never jumps',()=>{
  const off=(a,b)=>{const d=((a-b)%TAU+TAU)%TAU;return Math.min(d,TAU-d)}
  for(let n=0;n<37;n++)for(const seed of [1,2,3,4,5]){
    const start=T0+n*7919+seed*1234,f=fall(start,n,seed);assert.ok(f.t1>4&&f.t2<f.end&&f.tc>f.t1&&f.tc<f.t2);assert.equal(f.end*1000,LANDS);assert.ok(LANDS<SHOW)
    let was=null
    for(let ms=300;ms<LANDS+2000;ms+=10){const b={...ballAt(f,start+ms)};if(was){const step=off(b.a,was.a)*Math.max(b.r,was.r);assert.ok(step<.075,n+' at '+ms+' turns '+step);assert.ok(Math.abs(b.r-was.r)<.03&&Math.abs(b.y-was.y)<.03,n+' at '+ms)}was=b}
    const b=ballAt(f,start+LANDS+50);assert.ok(off(b.a,wheelAt(start+LANDS+50)+pocketOf(n))<1e-6);assert.equal(b.r,REST.r);assert.equal(ballAt(f,start+1000).r,TRACK.r);assert.ok(f.round(1)>f.round(2),'against the wheel')
    assert.ok(f.marks.every((m,i)=>!i||m.s>=f.marks[i-1].s))
  }
})
test('a table without players keeps a calm rhythm of its own that everybody sees alike',()=>{
  const seen=new Set();for(let i=0;i<400;i++){const r=idle(1,T0+i*PERIOD);assert.ok(r.start<=T0+i*PERIOD&&r.start+PERIOD>T0+i*PERIOD);assert.equal(r.n,idleNumber(1,r.k));seen.add(r.n)}assert.equal(seen.size,37)
  for(let s=0;s<200;s++)for(const b of guestBets(s,s%6,spots))assert.ok(spotOf(b.on)&&b.k>0&&b.k<4&&b.at<1)
})
