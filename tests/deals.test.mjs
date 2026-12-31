// B2317: the bank's deals: the sums, the three hitches, and that no money is lost or doubled whatever happens on the way.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as D from '../public/deal-rules.js'
import {moneyStore} from '../server/money.mjs'
import {dealStore} from '../server/deals.mjs'
import {dealsField as field,dealsTick} from '../server/msg/deals.mjs'
import {capOf} from '../public/earn-rules.js'
import {dealWay,dealMinutes} from '../dev/tale-times.mjs'

const T0=Date.UTC(2027,0,12,9),{R}=D
function world({luck=.99,path}={}){
  const dir=path?null:mkdtempSync(join(tmpdir(),'touks-deals-')),file=path||join(dir,'g.sqlite'),money=moneyStore(file,{},false,{now:T0}),deals=dealStore(money,{luck:()=>luck})
  const g={file,money,deals,now:T0,w:{peers:new Map(),send:(s,m)=>s.got.push(m),money,deals}}
  g.join=(uid,cash=6000)=>{
    if(!money.has(uid)){money.open(uid,'tab-aaaaaaaa',g.now);if(cash){money.adjust(uid,cash,g.now,'cash','bourse','test');money.bank(uid,'tab-aaaaaaaa',2,{choose:banks[0].id},g.now);money.bank(uid,'tab-aaaaaaaa',3,{deposit:cash},g.now)}}
    const s={got:[]},p={uid,room:'city',x:0,z:0,ride:''},c={};g.w.peers.set(s,p)
    const me={s,p,all:()=>{money.adjust(uid,0,g.now);const st=money.state(uid,g.now);return st.cash+st.bank.balance-(money.books.rows('0000','9999').find(b=>b.why==='interest')?.up||0)}, // less the account's own interest
      raw(o){g.now+=600;s.got.length=0;field.deals({deals:o},{s,p,now:g.now,c,w:g.w});return s.got.map(m=>m.deals).filter(Boolean)[0]},
      go(who,ride=''){Object.assign(p,{x:D.people[who].x,z:D.people[who].z,ride})},
      open:()=>deals.view(uid,g.now).open,
      act(op,o={}){const n=me.open();return me.raw({op,id:n?.id,n:n?.n,...o})},
      answer(who,a,ride){me.go(who,ride);return me.act('answer',{who,a})}}
    return me}
  g.begin=(me,firm,how='bold',cap=1000)=>{assert.ok(me.raw({op:'take',firm}).ok,firm);const who=D.firms[firm].owner;me.go(who);const r=me.act('agree',{who,how,cap});assert.ok(r.ok,r.error);return r}
  g.close=()=>money.close();g.done=()=>{g.close();if(dir)rmSync(dir,{recursive:true,force:true})}
  return g
}
import {banks} from '../public/bank-rules.js'
// Plays the hitch: well (two things right), or badly.
function play(g,me,well){
  for(let i=0;i<20;i++){
    const s=g.deals.peek(me.p.uid),h=D.hitch(s);if(s.step==='end')return
    if(s.step==='part')me.answer('onne','p'+h.parts.findIndex(o=>!!o.ok===well))
    else if(s.step==='haggle')me.answer('onne',well?D.moods[h.mood].right:Object.keys(D.ways).find(k=>k!==D.moods[h.mood].right))
    else if(s.step==='load')me.answer('onne','car','Car')
    else if(s.step==='bring')me.answer('rein','car','Car')
    else if(s.step==='seek')me.answer(D.buyers.find(b=>h.wants[b][0]===h.good&&!!h.wants[b][1]===well),'sell')
    else if(s.step==='why')me.answer(s.picked,'f'+(well?h.fact:(h.fact+1)%3))
    else if(s.step==='count')me.answer('elle','l'+(well?h.bad:(h.bad+1)%5))
    else if(s.step==='claim')me.answer('valdek','a'+h.asks.findIndex(n=>(n===h.over)===well))
  }
  assert.fail('the hitch does not end')
}
test('the pay goes by the time and stays on the scale of docs/economy.md',async()=>{
  for(const id of D.ids){
    const f=D.firms[id],m=await dealMinutes(id);assert.ok(Math.abs(m-f.minutes)<=.5,id+' takes '+m.toFixed(2))
    assert.ok(f.least<await dealWay(id)*60,id+' can be done in its shortest time')
    for(const how of Object.keys(D.terms)){
      let was=0
      for(const cap of R.caps){
        const q=D.sums(id,how,cap),mean=w=>{const b=D.terms[how].bad[w]/100;return (q.win*(1-b)-q.lose*b)*60/f.minutes}
        assert.ok(q.lose<=cap&&q.win<=capOf('deal').each);assert.ok(mean(2)>=100&&mean(2)<=800,id+' '+how+' '+cap+' '+mean(2))
        assert.ok(mean(0)<mean(1)&&mean(1)<mean(2),'playing well pays');assert.ok(q.win>=was&&(!was||q.win<was*1.3),'more capital raises it slowly');was=q.win
      }
      assert.ok(D.sums(id,how,5000).win<=D.sums(id,how,200).win*2,'and it is flat at the top')
    }
  }
  assert.equal(D.sums('kohvik','bold',300),null);assert.equal(D.sums('constructor','bold',200),null);assert.ok(capOf('deal').own)
})
test('the hitches can be solved: one right answer each, whatever the numbers',()=>{
  for(let seed=0;seed<400;seed++)for(const firm of D.ids){
    const h=D.hitch({firm,seed})
    if(firm==='tookoda'){assert.equal(h.parts.filter(o=>o.teeth===h.teeth&&o.hole===h.hole&&!o.cracked).length,1);assert.equal(h.teeth,h.old+h.more)}
    if(firm==='talupood'){const fit=D.buyers.filter(b=>h.wants[b][0]===h.good);assert.equal(fit.length,2);assert.equal(fit.filter(b=>h.wants[b][1]).length,1)}
    if(firm==='kohvik'){
      const wrong=h.lines.filter(l=>l.n!==l.came||l.sum!==l.n*l.price);assert.deepEqual(wrong,[h.lines[h.bad]]);assert.ok(h.over>0);assert.ok(h.asks.length>=3&&h.asks.every(n=>n>0));assert.equal(h.asks.filter(n=>n===h.over).length,1)
    }
  }
})
test('the page never hears the luck, the numbers of the hitch or the way it is solved',()=>{
  const g=world(),me=g.join('u1');g.begin(me,'kohvik');const s=JSON.stringify(me.raw({view:true}));assert.doesNotMatch(s,/"seed"|"luck"|"over":\d|"bad":\{/)
  const o=me.open();assert.equal(o.bad,55);assert.ok(o.talk.elle&&!o.talk.valdek);g.done()
})
for(const firm of D.ids){
  test(firm+': a good end brings the capital back and the pay, a bad one takes the loss told beforehand',()=>{
    for(const [luck,well,how] of [[.99,true,'good'],[0,false,'bad']]){
      const g=world({luck}),me=g.join('u1'),was=me.all(),q=D.sums(firm,'bold',1000);g.begin(me,firm);assert.equal(me.all(),was-1000)
      play(g,me,well);const s=me.open();assert.equal(s.well,well?2:0);assert.equal(s.bad,D.terms.bold.bad[well?2:0])
      const o=D.firms[firm].owner;g.now+=6e5;const r=me.answer(o,'done');assert.equal(r.over,how);assert.equal(me.all(),was+(how==='good'?q.win:-q.lose))
      assert.equal(r.view.last.d,how==='good'?q.win:-q.lose);assert.equal(r.view.open,null)
      const rows=Object.fromEntries(g.money.books.rows('0000','9999').map(b=>[b.why,b]));assert.equal(rows['deal-put'].down,1000);assert.equal(rows['deal-back'].up,1000);assert.equal(how==='good'?rows.deal.up:rows['deal-lost'].down,how==='good'?q.win:q.lose)
      assert.match(me.raw({op:'take',firm}).error,/täna/);g.done()
    }
  })
}
test('told twice, by two tabs, or after a restart: every step counts once',()=>{
  const g=world({luck:.99}),a=g.join('u1'),b=g.join('u1'),was=a.all()
  a.raw({op:'take',firm:'talupood'});b.raw({op:'take',firm:'talupood'});assert.match(b.raw({op:'take',firm:'kohvik'}).error,/pooleli/)
  a.go('maie');b.go('maie');const s=a.open(),o={op:'agree',id:s.id,n:s.n,who:'maie',how:'careful',cap:500}
  assert.ok(a.raw(o).ok);assert.ok(!a.raw(o).ok);assert.ok(!b.raw(o).ok);assert.equal(a.all(),was-500)
  play(g,a,true);const n=a.open();g.now+=6e5;g.close()
  const h=world({path:g.file,luck:0});h.now=g.now;const c=h.join('u1'),d=h.join('u1');c.go('maie');d.go('maie') // the luck stays the one drawn when the money went in
  const end={op:'answer',id:n.id,n:n.n,who:'maie',a:'done'};assert.equal(c.raw(end).over,'good');assert.ok(!d.raw(end).ok);assert.ok(!c.raw(end).ok)
  assert.equal(c.all(),was+D.sums('talupood','careful',500).win);h.close();rmSync(join(g.file,'..'),{recursive:true,force:true})
})
test('one has to be there, on foot or by car, with the money, and not too soon',()=>{
  const g=world(),me=g.join('u1'),poor=g.join('u2',0)
  me.raw({op:'take',firm:'tookoda'});assert.match(me.act('agree',{who:'rein',how:'bold',cap:200}).error,/jalgsi/)
  me.go('rein','Car');assert.match(me.act('agree',{who:'rein',how:'bold',cap:200}).error,/jalgsi/);me.go('rein');assert.equal(me.act('agree',{who:'rein',how:'bold',cap:200.5}).error,'?')
  assert.ok(me.act('agree',{who:'rein',how:'bold',cap:200}).ok);assert.ok(me.answer('rein','p0').error);const h=D.hitch(g.deals.peek('u1'))
  me.answer('onne','p0');me.answer('onne',D.moods[h.mood].right);assert.match(me.answer('onne','car').error,/autoga/);assert.match(me.answer('onne','car','Bike').error,/autoga/);assert.ok(me.answer('onne','car','Car').ok);assert.ok(me.answer('rein','car','Car').ok)
  assert.match(me.answer('rein','done').error,/loeb raha/);assert.equal(me.open().step,'end')
  poor.raw({op:'take',firm:'kohvik'});poor.go('lembit');assert.match(poor.act('agree',{who:'lembit',how:'bold',cap:200}).error,/kontol/);assert.equal(poor.all(),250)
  for(const o of [null,7,{op:'take',firm:'__proto__'},{op:'answer'},{op:'agree',id:1},{op:'x'}])assert.doesNotThrow(()=>me.raw(o))
  g.done()
})
test('given up or past its last day: the capital comes back less the fee told, once',()=>{
  const g=world(),me=g.join('u1'),was=me.all();me.raw({op:'take',firm:'kohvik'});assert.equal(me.act('quit').over,'quit');assert.equal(me.all(),was,'before the money goes in it costs nothing')
  g.begin(me,'kohvik','bold',1000);const s=me.open();assert.equal(s.fee,50);const quit={op:'quit',id:s.id,n:s.n};assert.equal(me.raw(quit).over,'quit');me.raw(quit);assert.equal(me.all(),was-50)
  g.begin(me,'talupood','bold',200);assert.deepEqual(g.deals.tick(g.now),[]);g.now+=R.days*D.DAY+1;const now=me.all();g.w.peers.clear();dealsTick(g.w,g.now);dealsTick(g.w,g.now)
  assert.equal(me.all()-now,190);assert.equal(me.open(),null);g.done()
})
test('the same three offers for everybody all day; every line of theirs is in one voice',()=>{
  const d=D.dayOf(T0);assert.deepEqual(D.offers(d),D.offers(d));assert.equal(D.offers(d).length,3)
  const by=new Map();for(const v of D.voiced){assert.equal(by.get(v.text)??v.voice,v.voice,v.text);by.set(v.text,v.voice)}
})
