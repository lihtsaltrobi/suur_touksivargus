// B2119: every direction of the reputation is felt in at least three places, a little and never for good; the word of a deed travels.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as F from '../public/fame-effects.js'
import {fameStore} from '../server/fame.mjs'
import {fineKeeper} from '../server/fines.mjs'
import {offer,lending,fresh} from '../public/bank-rules.js'
import {pickMeeting} from '../public/turg-rules.js'
import {scores,done,keys} from '../public/fame-rules.js'
const T=1.8e12,zero={law:0,folk:0,under:0,trade:0,fame:0},at=(k,v)=>({...zero,[k]:v})
const places={law:[F.fineBy,F.bailBy,F.strictBy,F.searchBy],folk:[F.shopBy,F.noticeBy,F.mood],under:[F.dealBy,F.robBy,F.mood],trade:[F.loanBy,F.payBy,F.mood],fame:[F.known,F.seekBy,F.mood,s=>F.arrived({x:0,z:0,at:0},60000,0,20*60e3,s.fame)]}

test('each direction moves at least three things, and a new player nothing',()=>{
  for(const k of keys){
    const moved=places[k].filter(f=>f(at(k,70))!==f(zero)||k!=='fame'&&f(at(k,-70))!==f(zero))
    assert.ok(moved.length>=3,k+' moves '+moved.length)
  }
  for(const f of [F.fineBy,F.bailBy,F.strictBy,F.searchBy,F.shopBy,F.noticeBy,F.dealBy,F.robBy,F.loanBy,F.payBy,F.seekBy])assert.equal(f(zero),1)
  assert.equal(F.effects(zero).length,0)
})
test('the worst name still leaves a price, a loan and full pay, the best is no gold mine',()=>{
  for(const v of [-100,100])for(const k of keys){
    const s=at(k,v)
    assert.ok(F.shopBy(s)>=.85&&F.shopBy(s)<=1.15);assert.ok(F.dealBy(s)>=.94&&F.dealBy(s)<=1.06);assert.ok(F.payBy(s)>=1&&F.payBy(s)<=1.08);assert.ok(F.fineBy(s)<=1.3&&F.fineBy(s)>=1)
    assert.ok(offer({...fresh(),bank:'kuldne',balance:0},T,F.loanBy(s))===0||offer({...fresh(),bank:'kuldne'},T,F.loanBy(s))>=lending.starter)
    for(const [,words] of F.effects(s))assert.ok(words.length<=90,words)
  }
})
test('smugglers meet the police less when respected, robbers less when known in the underworld',()=>{
  const share=(s,what)=>{let n=0;for(let i=0;i<1000;i++)n+=pickMeeting(i/1000,{},s)===what;return n}
  assert.ok(share(at('law',80),'politsei')<share(null,'politsei'));assert.ok(share(at('law',-80),'politsei')>share(null,'politsei'))
  assert.ok(share(at('under',80),'roovel')<share(null,'roovel'));assert.deepEqual(['politsei','roovel','konkurent'].map(k=>share(zero,k)),['politsei','roovel','konkurent'].map(k=>share(null,k)))
})
test('what is done in Tartu is not known in Narva at once, and is later',()=>{
  const f=fameStore(),p={uid:'a',x:100000,z:90000};f.act('a','pedestrian',T,0,1,p);f.act('a','shots',T,0,1,p)
  const there=f.near(p,T+1000),far=f.near({uid:'a',x:190000,z:0},T+1000),later=f.near({uid:'a',x:190000,z:0},T+3*36e5)
  assert.ok(there.folk<0);assert.equal(far.folk,0);assert.equal(later.folk,f.view('a',T+3*36e5).s.folk);assert.ok(!f.view('a',T+1000,p).near);assert.ok(f.view('a',T+1000,{uid:'a',x:190000,z:0}).near)
  f.close()
})
test('one the police think well of gets a word instead of a fine, but not twice in a row; a bad name pays more',()=>{
  const took=[],money={fine:(u,n)=>(took.push(n),{took:n,state:{}})},k=fineKeeper({money,cams:[]});let s=at('law',60),spent=false
  k.fame={near:()=>s,warns:()=>s.law>=F.HIGH&&!spent&&(spent=true)}
  const ask=(seq,now)=>k.ask(q,{seq,kind:'stop',kmh:80,limit:50},now).reply,q={uid:'a',x:0,z:0,room:'city'}
  const a=ask(1,T);assert.ok(a.ok&&a.warned&&a.took===0);const b=ask(2,T+60e3);assert.ok(b.ok&&!b.warned&&b.took>0)
  s=at('law',-60);const c=ask(3,T+120e3);assert.ok(c.took>b.took&&c.took<=Math.round(b.took*1.3));assert.equal(took.length,2)
})
test('the arrest of a respected businessman at home in the underworld brings it out once',()=>{
  const f=fameStore();let b={};for(const k of ['business','deal','haul','crewjob','smuggle'])for(let i=0;i<40;i++)b=done(b,k,T)
  const s=scores(b,T);if(F.twoLives(s)){for(const k of Object.keys(b))for(let i=0;i<40;i++)f.act('a',k,T);const was=f.view('a',T).s.trade;f.arrested({uid:'a',x:0,z:0},T+1);f.arrested({uid:'a',x:0,z:0},T+2);f.tick(T+3);assert.ok(f.view('a',T+3).s.trade<was);assert.equal(f.view('a',T+3).log.filter(e=>e.k==='paljastus').length,1)}
  else assert.fail('nobody can have two lives: '+JSON.stringify(s))
  f.arrested({uid:'b'},T);f.tick(T);assert.equal(f.view('b',T).log.length,0);f.close()
})
test('people say something short, by what one is known for',()=>{
  assert.equal(F.mood(zero),null);assert.equal(F.mood(at('fame',80)),'fame');assert.equal(F.mood(at('folk',-60)),'folkLow')
  let n=0;for(let i=0;i<500;i++){const t=F.remark(at('folk',60),i*7919);if(t){n++;assert.ok(F.says.folkHigh.includes(t))}}assert.ok(n>100&&n<300)
  for(const l of Object.values(F.says))for(const t of l)assert.ok(t.length<=60,t)
})
