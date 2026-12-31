// B2117: the trading challenge: the same prices for all, nothing out of nothing, no rule that always wins.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../public/kohver-rules.js'
import * as L from '../public/kohver-lines.js'
import {kohverKeeper} from '../server/kohver.mjs'
const G=Object.keys(K.goods),M=Object.keys(K.markets),mid=g=>(K.goods[g].lo+K.goods[g].hi)/2

test('B2117: a run can be played to its end, and no move makes money or goods out of nothing',()=>{
  for(let i=0;i<300;i++){
    const s=K.fresh('t'+i);let n=0
    const r=k=>K.roll('mov'+i,n,k)
    while(!s.over&&n++<4000){
      const a=s.meet?{answer:K.answers[s.meet.k][Math.floor(r(1)*K.answers[s.meet.k].length)]}:[{go:M[Math.floor(r(2)*M.length)]},{buy:[G[Math.floor(r(3)*G.length)],r(4)*90]},{sell:[G[Math.floor(r(5)*G.length)],1e12]},{pay:r(6)*9000},{borrow:r(7)*3e4},{hide:{n:(r(8)-.5)*1e4}},{hide:{g:G[Math.floor(r(9)*G.length)],n:(r(10)-.5)*60}},{buy:['kuld',-5]},{sell:['udu',-9]},{pay:-50},{go:'__proto__'},{buy:['constructor',1]}][Math.floor(r(0)*12)]
      const was=JSON.parse(JSON.stringify(s)),got=K.act(s,a),all=q=>q.cash+q.hid.cash-q.debt,own=q=>G.reduce((t,g)=>t+(q.bag[g]||0)+(q.hid.bag[g]||0),0)
      for(const v of [s.cash,s.debt,s.hid.cash,...Object.values(s.bag),...Object.values(s.hid.bag)])assert.ok(Number.isInteger(v)&&v>=0,JSON.stringify(a))
      assert.ok(K.load(s)<=s.room)
      if(a.pay!==undefined||a.borrow!==undefined||a.hide)assert.equal(all(s),all(was))
      if(a.hide)assert.equal(own(s),own(was))
      if(got.did==='ost'||got.did==='muuk')assert.equal(Math.abs(s.cash-was.cash),got.n*K.price(s.seed,s.day,s.at,got.g))
    }
    assert.ok(s.over&&s.day<=K.DAYS)
  }
})
test('B2117: prices keep their range, raids make dear, ships make cheap, and about a third of the talk is wrong',()=>{
  let raids=0,ships=0,right=0,all=0
  for(let i=0;i<60;i++)for(let d=1;d<=K.DAYS;d++){
    for(const m of M)for(const g of G){const p=K.price('p'+i,d,m,g),e=K.eventOf('p'+i,d,m,g),q=K.goods[g];if(e==='reid'){raids++;assert.ok(p>q.lo*2.5)}else if(e==='laev'){ships++;assert.ok(p<q.hi*.5)}else if(p)assert.ok(p>=q.lo*.8&&p<=q.hi*1.2)}
    const r=K.rumour('p'+i,d);if(r&&d>1){all++;if(K.eventOf('p'+i,r.day,r.m,r.g)===r.e)right++}
  }
  assert.ok(raids>100&&ships>100);assert.ok(right/all>.58&&right/all<.78,right/all)
})
test('B2117: no fixed way of playing is the best one every time',()=>{
  const play=(seed,o)=>{
    const s=K.fresh(seed)
    while(!s.over){
      if(s.meet){K.act(s,{answer:K.answers[s.meet.k][o.meet%K.answers[s.meet.k].length]});continue}
      const b=K.board(s);if(o.borrow&&s.day===1)K.act(s,{borrow:1e6});if(s.at==='kopli'&&s.cash>s.debt*1.5)K.act(s,{pay:s.debt})
      for(const g of G)if(s.bag[g]&&b[g]&&(b[g]>mid(g)*o.sell||s.day>26))K.act(s,{sell:[g,1e9]})
      const c=G.filter(g=>b[g]&&b[g]<=s.cash&&b[g]<mid(g)*o.buy&&(!o.only||o.only.includes(g))).sort((x,y)=>(mid(y)-b[y])*Math.floor(s.cash/b[y])-(mid(x)-b[x])*Math.floor(s.cash/b[x]))[0]
      if(c&&s.day<29)K.act(s,{buy:[c,1e9]})
      K.act(s,{go:o.loop?o.loop[(o.loop.indexOf(s.at)+1)%o.loop.length]:M[(M.indexOf(s.at)+1+s.day%5)%M.length]})
    }
    return K.score(s)
  }
  const ways=[{meet:2,sell:1.1,buy:.85},{meet:0,sell:1.1,buy:.85},{meet:2,sell:.95,buy:1},{meet:0,sell:1.35,buy:.65},{meet:2,sell:1.1,buy:.85,borrow:1},{meet:2,sell:1.1,buy:.85,only:['udu','kiir','kuu']},{meet:2,sell:1.1,buy:.85,only:['vaikus','kuld']},{meet:2,sell:1.1,buy:.85,loop:['kopli','lasna','kesk','nomme']}]
  const won=ways.map(()=>0);for(let i=0;i<300;i++){const v=ways.map(o=>play('w'+i,o));won[v.indexOf(Math.max(...v))]++}
  assert.ok(Math.max(...won)<165,won.join(' '))
})
test('B2117: the server gives all the same prices, one run a week, and tells nobody the seed',()=>{
  const k=kohverKeeper(),now=Date.UTC(2026,11,31,3)
  assert.equal(k.start('a','Mari',false,now).did,'algus');k.start('b','Jüri',false,now);assert.ok(k.start('a','Mari',false,now).error)
  const a=k.view('a',now),b=k.view('b',now);assert.deepEqual(a.run.board,b.run.board);assert.ok(!JSON.stringify(a).includes('seed'))
  k.start('a','Mari',true,now);assert.ok(k.view('a',now).practice)
  assert.ok(k.act('c','X',false,{go:'tartu'},now).error)
  const r=k.act('a','Mari',false,{end:true},now);assert.equal(r.score,K.START.cash-K.START.debt)
  const v=k.view('a',now);assert.equal(v.top.length,1);assert.equal(v.rank,1);assert.ok(v.ends>now&&v.ends-now<=7*864e5)
  assert.equal(k.view('a',v.ends-1).week,v.week);assert.equal(k.view('a',v.ends).week,v.week+1);assert.equal(k.view('a',v.ends).last.length,1)
  k.close()
})
test('B2117: every meeting, end and good has its words',()=>{
  for(const k in K.answers){assert.ok(L.meets[k]);for(const a of K.answers[k])assert.ok(L.meets[k].how[a],k+a)}
  for(const g of G)assert.ok(L.notes[g])
  for(const e of ['paasesid','visatud','makstud','vahele','andsid','kukkusid','haiglas','voitsid','kaotasid','suletud','kott','leid','tais','kolakas','ei'])assert.ok(L.ends[e],e)
})
