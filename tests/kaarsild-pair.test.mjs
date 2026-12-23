// B1784: the two students in love on Tartu's Kaarsild.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/kaarsild-pair-rules.js'
import * as K from '../public/kaarsild-rules.js'
import {book,clean,endOf} from '../public/shared-people-rules.js'
import {inside} from '../public/shapes.js'
import {appearance} from '../public/appearance.js'
import {deck} from '../public/kaarsild-rules.js'
import {walkerPath} from '../public/traffic.js'
import {archiveWays} from '../server/geo.mjs'
import {dayMs,cityMinutes} from '../public/clock.js'

const noon=12*60
test('B1784: there is exactly one pair, two grown people in warm clothes',()=>{
  assert.equal(P.people.length,2);assert.equal(P.keys.length,2);assert.equal(new Set(P.people.map(q=>q.name)).size,2)
  for(const {profile:q} of P.people){
    assert.deepEqual(appearance(q).fit,q.fit,'a look the figures know');assert.ok(!('tall' in q),'a grown body')
    const [top,,bottom,,shoes]=q.fit;assert.ok([0,6,7,9].includes(top)&&bottom<2&&shoes===2)
  }
  const at=P.spot,op=k=>({k,o:'e',x:at.x,z:at.z,e:['h',0,100],t:1})
  for(const k of P.keys){assert.ok(clean(op(k)),k);assert.equal(clean({...op(k),o:'t'}),null,'nobody takes them away');assert.equal(endOf('l',0,0,0),Infinity)}
  for(const k of ['l:0,0:2','l:1,0:0','l:0,1:1'])assert.equal(clean(op(k)),null,k)
})
test('B1784: they stand on the deck by the railing at the middle, clear of the railing, the arch and the way along the walkway',()=>{
  const boxes=K.solids(0)
  for(const n of [0,1]){
    const q=P.at(n,noon),c=K.world(q.s,q.v),y=K.deckAt(q.s)
    assert.ok(Math.abs(q.s-K.long/2)<4&&!q.walking);assert.ok(q.v+.4<K.railing.at-K.railing.thick/2,'in the railing')
    assert.ok(!boxes.some(b=>b.h>y+.32&&(b.base??-99)<y+1.9&&inside(b,c.x,c.z,.36)),'in something')
    assert.ok(q.v-.45-(K.beam.width/2)>2,'two metres stay free beside them')
    assert.ok(q.v-.45>K.middle+.35,'nobody on the middle of the walkway meets them')
    for(const s of K.hangerSpots)assert.ok(Math.abs(s-q.s)>.8)
  }
  const [a,b]=[P.at(0,noon),P.at(1,noon)];assert.ok(Math.abs(b.s-a.s-P.place.gap)<1e-9);assert.equal(a.turn,0);assert.equal(b.turn,Math.PI)
})
test('B1784: from morning until late evening, and they walk there and away without a jump, always on the deck',()=>{
  assert.equal(P.at(0,7*60),null);assert.equal(P.at(1,23*60+30),null);assert.equal(P.at(0,3*60),null)
  for(let m=9*60;m<=22*60;m+=30)assert.ok(P.at(0,m)&&!P.at(0,m).walking,m)
  for(const n of [0,1]){
    let was=null
    for(let m=P.hours.from;m<P.hours.to+P.walkFor;m+=.02){
      const q=P.at(n,m);assert.ok(q.s>=0&&q.s<K.long&&q.v>K.beam.width/2+.4&&q.v<deck.half-.5)
      if(was)assert.ok(Math.hypot(q.s-was.s,q.v-was.v)<.1,'a jump at '+m)
      was=q
    }
  }
  // The same moment is the same for every page.
  const now=Date.UTC(2026,11,23,9,1);assert.deepEqual(P.at(1,cityMinutes(now)),P.at(1,cityMinutes(now+dayMs*3)))
})
test('B1784: quiet words with pauses, a kiss that is short and seldom, and never while they talk',()=>{
  const lines=P.talks.flat().map(l=>l[1]);assert.ok(lines.length>=5&&lines.length<=8);assert.equal(new Set(lines).size,lines.length)
  let kissing=0,talking=0,n=0;const heard=new Set()
  for(let t=0;t<P.round*P.talks.length;t+=.1){
    const a=P.act(t);n++;if(a.kiss>.05)kissing++;if(a.said){talking++;heard.add(a.said.text);assert.ok(a.kiss<.01&&a.hug<.01)}
    for(const k of ['kiss','hug','river'])assert.ok(a[k]>=0&&a[k]<=1)
  }
  assert.equal(heard.size,lines.length);assert.ok(kissing/n<.06&&kissing>0);assert.ok(talking/n<.25)
  assert.equal(P.act(P.kissAt+P.kissFor/2).kiss,1)
  const said=new Set();for(let t=0;t<200;t++){const r=P.remark(t);if(r)said.add(r.text)}
  assert.equal(said.size,P.above.length)
})
test('B1784: a hit on one of them goes to everybody near, and the other one is still up',()=>{
  const b=book(),{x,z}=P.spot,q={id:1,uid:'u',x,z,room:'city'},op=clean({k:P.keys[0],o:'e',x,z,e:['h',1,157],t:5000})
  const r=b.do(op,q,5000);assert.deepEqual(r.ev,[['h',5000,1,1,157]]);assert.equal(r.by,0);assert.equal(b.get(P.keys[1]),null)
  assert.equal(b.near(q).length,1);assert.equal(b.do({...op,x:x+300},{...q,x:x+300},6000),null)
  b.tick(5000+200e3,()=>true);assert.equal(b.notes.size,0)
})
test('B1784: the people of the street walk past them, both ways, and not through them',async()=>{
  const ways=(await archiveWays(393,383)).filter(w=>w.bridge&&w.line.length===2&&w.line.every(p=>Math.abs(Math.abs(K.local(...p).v)-K.middle)<.1&&K.local(...p).s>-1&&K.local(...p).s<K.long+1))
  assert.equal(ways.length,2);let least=9,n=0
  for(const way of ways)for(const [from,to] of [way.line,way.line.toReversed()]){
    const path=walkerPath([{from,to,width:way.width,len:K.long,way}]);n++
    for(let i=1;i<path.length;i++)for(let f=0;f<=1;f+=.005){
      const q=K.local(path[i-1][0]+(path[i][0]-path[i-1][0])*f,path[i-1][1]+(path[i][1]-path[i-1][1])*f)
      assert.ok(Math.abs(q.v)>K.beam.width/2+.3&&Math.abs(q.v)<K.railing.at-.3)
      for(const k of [0,1]){const o=P.at(k,noon);least=Math.min(least,Math.hypot(q.s-o.s,q.v-o.v))}
    }
  }
  assert.equal(n,4);assert.ok(least>.8,'as near as '+least)
})
