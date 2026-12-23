import test from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../public/kaarsild-rules.js'
import {inside} from '../public/shapes.js'
import {roof} from '../public/game.js'
import {lift} from '../public/jump-rules.js'
import {mantle} from '../public/climb-rules.js'
import {prepare,surface,shape,decks,carrier} from '../public/grades.js'
import {fresh,record,revive,saved} from '../public/stats-rules.js'
import {carve,seams} from '../public/water-level-rules.js'
import {archiveWays,gradedAt} from '../server/geo.mjs'
import {kaarsildFix} from '../server/kaarsild.mjs'

const {long,world,local}=K,near=(a,b,d,m)=>assert.ok(Math.abs(a-b)<=d,(m||'')+' '+a+' / '+b),step=.05
const along=fn=>{for(let s=0;s<=long;s+=step)fn(s)}
const boxes=K.solids(0),part=k=>boxes.filter(b=>b.part===k)
// Movement's own rules: the highest top within a step of the feet, and whether something stands in the way.
const reach=y=>boxes.filter(b=>!b.base||y+1.9>b.base)
const stand=(x,z,y,floor)=>Math.max(floor,...reach(y).filter(b=>inside(b,x,z)).map(b=>roof(b,x,z)).filter(h=>h<=y+.32))
const blocked=(x,z,y)=>reach(y).some(b=>b.h>y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>y+.32)
const gravity=19,highest=lift*lift/2/gravity

test('B1782: the arch has the measures of the real one',()=>{
  near(long,61.2,.1);assert.equal(K.arch.span,57.4);assert.equal(K.arch.width,1.08);assert.equal(K.deck.walk,3.15)
  near((K.archTop(long/2)+K.archUnder(long/2))/2-K.beamTop(0),8,.05,'its rise')
  assert.ok(K.middle-K.deck.walk/2>K.beam.width/2&&K.middle+K.deck.walk/2<K.railing.at,'a walkway fits between the tie beam and the railing')
  for(const p of [[0,0],[12,2],[60,-3]]){const q=local(...Object.values(world(...p)));near(q.s,p[0],1e-6);near(q.v,p[1],1e-6)}
})
test('B1782: the deck rises gently and meets both banks, without a step',()=>{
  near(K.deckAt(0),K.ends[0],1e-9);near(K.deckAt(long),K.ends[1],1e-9)
  along(s=>assert.ok(Math.abs(K.deckAt(s+step)-K.deckAt(s))<step*.05,'steeper than 1 in 20 at '+s))
  // The measured line the server sends lies on the same curve.
  const g=prepare([{kind:'deck',width:K.deck.half*2,blend:[0,0],line:K.deckLine()}],0)
  along(s=>{const q=world(s,2),h=decks(g,q.x,q.z,0);assert.equal(h.length,1,'no deck at '+s);near(h[0],K.deckAt(s),.012,'at '+s)})
})
test('B1782: the way over the arch has no step one could not walk, and nothing to slip through',()=>{
  let last=null
  for(let s=-K.block.out;s<=long+K.block.out;s+=step)for(const v of [-.5,0,.5]){
    const q=world(s,v),y=stand(q.x,q.z,K.topAt(s)+.1,-99);near(y,K.topAt(s),.02,'at '+s)
    assert.ok(!blocked(q.x,q.z,y),'something in the way at '+s)
    if(v===.5){if(last!==null)assert.ok(Math.abs(y-last)<step*.7,'steep at '+s);last=y}
  }
  // Walked: each step from where the last one left the feet, fast and slow, both ways.
  for(const d of [.05,.35,-.35]){
    let s=d>0?-1:long+1,y=K.topAt(s)
    while(s>=-1&&s<=long+1){const q=world(s,.3);assert.ok(!blocked(q.x,q.z,y),'stopped at '+s);y=stand(q.x,q.z,y,-99);near(y,K.topAt(s),.02,'at '+s);s+=d}
  }
})
test('B1782: one jump gets on to the foot of the arch and on to the tie beam, no jump on to its middle',()=>{
  assert.ok(K.topAt(1)-K.deckAt(1)-.09<highest+.32,'too high for a jump')
  assert.ok(K.topAt(1)-K.deckAt(1)>1.3,'no step either')
  assert.ok(K.topAt(0)-K.ends[0]<=mantle.high+1e-9,'nor for a pull up')
  assert.ok(K.beam.high<highest)
  assert.ok(K.topAt(8)-K.deckAt(8)>highest+.4)
  // Under it one walks along the tie beam and between the hangers.
  const s=(K.hangerSpots[5]+K.hangerSpots[6])/2,q=world(s,0),y=K.beamTop(s)
  assert.ok(!blocked(q.x,q.z,y));near(stand(q.x,q.z,y,-99),y,.01)
  const h=world(K.hangerSpots[6],0);assert.ok(blocked(h.x,h.z,y),'a hanger stands in the way')
})
test('B1782: the railing holds whoever walks, all along, and a jump goes over it; a boat and a swimmer pass under all of it',()=>{
  for(const side of [-1,1]){
    along(s=>{
      const y=K.deckAt(s)+.09,q=world(s,side*K.railing.at);assert.ok(blocked(q.x,q.z,y),'open at '+s)
      // No gap one could pass through, coming a hand's breadth at a time.
      const inner=world(s,side*(K.railing.at-.5));assert.ok(!blocked(inner.x,inner.z,y),'the walkway is shut at '+s)
      assert.ok(!blocked(q.x,q.z,y+highest-.05),'a jump does not get over at '+s)
    })
  }
  assert.ok(K.railing.high-.32<highest&&K.railing.high>.6)
  for(const b of boxes)assert.ok(b.base>31.58+2.5,b.part+' stands in the river')
})
test('B1782: the path over the bridge parts in two round the arch, and both walkways ride the deck',async()=>{
  const ways=[...await archiveWays(392,383),...await archiveWays(393,383)],bridges=(await archiveWays(393,383)).filter(w=>w.bridge&&local(...w.line[0]).s<1&&Math.abs(local(...w.line[0]).v)<4)
  assert.equal(bridges.length,2)
  const key=p=>p.map(n=>n.toFixed(1)).join()
  for(const w of bridges){
    for(const p of w.line){
      near(Math.abs(local(...p).v),K.middle,.1)
      assert.ok(ways.some(o=>!o.bridge&&o.line.some(q=>key(q)===key(p))),'no path goes on from '+p)
    }
    const g=prepare(await gradedAt(393,383),0),d=g.find(l=>l.arch);assert.ok(d);assert.equal(carrier(g,w),d)
  }
  assert.equal(new Set(bridges.map(w=>Math.sign(local(...w.line[0]).v))).size,2)
  // Other ways come back untouched, and a second time nothing changes.
  const other=[{line:[[0,0],[5,5]],width:2}];assert.equal(K.parted(other),other)
  const again=K.parted(ways);assert.deepEqual(again,ways)
})
test('B1782: the banks come up to the deck at both ends',async()=>{
  const g=prepare(await gradedAt(392,383),0).concat(prepare(await gradedAt(393,383),0))
  for(const [s,out] of [[0,-1],[long,1]])for(const v of [-2,2])for(let d=.1;d<4;d+=.3){
    const q=world(s+out*d,v),y=shape(g,q.x,q.z,33);near(y,K.ends[s?1:0],.12,'the ground '+d+' m before the end')
  }
  const fix={id:'x',lines:[]};assert.equal(kaarsildFix(fix),fix)
})
test('B1782: over the arch from foot to foot counts once, there and back twice, half way not',()=>{
  const go=(list,s={from:0,at:0})=>{let t=0;return list.map(q=>K.walk(s,q===null?null:{s:q},t+=200)).filter(Boolean)}
  const run=(a,b)=>Array.from({length:40},(_,k)=>a+(b-a)*k/39)
  assert.deepEqual(go(run(0,long)),['top','over'])
  assert.deepEqual(go([...run(long,0),...run(0,long)]),['top','over','top','over'])
  assert.deepEqual(go([...run(0,40),...run(40,0)]),['top'])
  assert.deepEqual(go(run(25,long)),[]) // on it from the middle
  assert.deepEqual(go([...run(0,20),null,null,...run(20,long)]),['top','over']) // a jump on the way
  assert.deepEqual(go([...run(0,20),...Array(15).fill(null),...run(20,long)]),[]) // off it and up again
  const q=world(20,.2);assert.ok(K.onArch(q.x,q.z,K.topAt(20)));assert.equal(K.onArch(q.x,q.z,K.deckAt(20)),null)
  const r=world(20,1.5);assert.equal(K.onArch(r.x,r.z,K.topAt(20)),null)
})
test('B1782: the police mostly do not mind, warn first and fine whoever was told a short while ago',()=>{
  const m=K.minded,t=1e9
  assert.equal(m(.5,t,null),'');assert.equal(m(.1,t,null),'warning')
  assert.equal(m(.4,t,t-60000),'fine');assert.equal(m(.9,t,t-60000),'')
  assert.equal(m(.1,t,t-K.police.memory-1),'warning');assert.equal(m(.4,t,t-K.police.memory-1),'')
  assert.ok(K.police.chance<=.2&&K.police.fine<=30)
})
test('B1782: the first time over the arch gives a word and reputation, the later ones only count',()=>{
  const b=fresh(),one=record(b,'kaarsild',{},1)
  assert.equal(one.first,K.words.first);assert.equal(b.score,3);assert.equal(b.all.kaarsild,1)
  const two=record(b,'kaarsild',{},2);assert.equal(two.first,undefined);assert.equal(b.score,3);assert.equal(b.all.kaarsild,2)
  const back=revive(JSON.parse(JSON.stringify(saved(b))));assert.equal(back.all.kaarsild,2);assert.equal(record(back,'kaarsild',{},3).first,undefined)
})
test('B1782: two pieces of one river have no bank between them, two ponds of different levels do',()=>{
  const grid=Array(17*17).fill(33),west=[-60,-200,0,-200,0,200,-60,200],east=[0,-200,60,-200,60,200,0,200]
  const bed=(...levels)=>{const {bed,wet}=carve({X:0,Z:0,grid,bodies:[{level:levels[0],rings:[west]},{level:levels[1],rings:[east]}]}),m=48*97+48;return {h:bed[m],wet:wet[m]}}
  assert.ok(bed(31,31).h<29.2,'a bank in the river');assert.ok(bed(31,31).wet)
  assert.ok(bed(31,30).h>29.9)
  assert.deepEqual(seams([{level:31,rings:[west]},{level:31,rings:[[70,0,90,0,90,9]]}]),[undefined,undefined])
})
