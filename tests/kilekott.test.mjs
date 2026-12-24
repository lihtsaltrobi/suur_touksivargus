// B913: the story "Pink, mida pole": three parts in order, judged by the server's places, a choice made once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {S,steps,choices,places,placeOf,people,words,refuse,near} from '../public/kilekott-rules.js'
import {kilekottStore} from '../server/kilekott.mjs'
import {kilekott} from '../server/msg/kilekott.mjs'
import {stories,sections} from '../public/news-rules.js'
import {capOf} from '../public/earn-rules.js'

function world(){
  let now=1e6,paid=[],news=[],broke=false
  const money={earn:(who,n,_,why)=>broke?null:(paid.push([who,n,why]),{cash:n})},store=kilekottStore(':memory:',money),w={kilekott:store,peers:new Map(),send:(s,m)=>s.got.push(m),news:(k,o)=>news.push([k,o])}
  const join=(uid,crew=0)=>{const s={got:[]},p={id:'p'+uid,uid,name:uid,room:'city',x:0,z:0,crew},c={};w.peers.set(s,p)
    return {p,s,at(step,dx=0){Object.assign(p,{x:placeOf(step).x+dx,z:placeOf(step).z});return this},ask(o){s.got=[];kilekott.kilekott({kilekott:o},{s,p,now:now+=1000,c,w});return s.got.map(m=>m.kilekott).find(Boolean)}}}
  return {join,store,paid,news,broke:v=>{broke=v}}
}
test('the parts go in order, at their places, on foot; the choice is made once',()=>{
  const g=world(),a=g.join('a')
  assert.deepEqual(a.at(0).ask({view:true}),{step:0,choice:''})
  assert.equal(a.at(2).ask({do:'give',choice:'keep'}).error,'order','no skipping to the money');assert.equal(a.at(1).ask({do:'bag'}).error,'order')
  assert.equal(a.at(0,30).ask({do:'leili'}).error,'far');a.p.ride='Car';assert.equal(a.at(0).ask({do:'leili'}).error,'far');a.p.ride=''
  assert.equal(a.at(0).ask({do:'leili'}).step,1);assert.equal(a.at(1).ask({do:'bag'}).step,2)
  for(const bad of [undefined,'__proto__','all',7])assert.equal(a.at(2).ask({do:'give',choice:bad}).error,'order')
  assert.deepEqual(a.at(2).ask({do:'give',choice:'keep'}),{step:3,choice:'keep',did:'give'});assert.deepEqual(g.paid,[['a',S.keep,'kilekott']])
  assert.equal(a.ask({do:'give',choice:'paper'}).error,'order');assert.equal(a.ask({do:'give',choice:'keep'}).error,'order');assert.equal(g.paid.length,1);assert.equal(g.news.length,0)
  g.store.close()
})
test('the paper writes about it once; refused money leaves the choice open',()=>{
  const g=world(),a=g.join('a');a.at(0).ask({do:'leili'});a.at(1).ask({do:'bag'});a.at(2)
  g.broke(true);assert.equal(a.ask({do:'give',choice:'keep'}).error,'money');assert.equal(g.store.view('a').choice,'')
  assert.equal(a.ask({do:'give',choice:'paper'}).choice,'paper');assert.deepEqual(g.news,[['kilekott',{key:'a',by:'a'}]]);assert.equal(g.paid.length,0)
  for(const f of stories.kilekott.fresh){const [h,b]=f({by:'Mari'});assert.ok([...h].length<=120&&[...b].length<=220&&h.includes('Mari'))}
  assert.ok(sections.kilekott);g.store.close()
})
test('the gang near by comes along through the first two parts, not the choice; others do not',()=>{
  const g=world(),a=g.join('a',5),b=g.join('b',5),far=g.join('far',5),x=g.join('x',6)
  a.at(0);b.at(0,20);far.at(0,S.crew+30);x.at(0,2);a.ask({do:'leili'})
  assert.equal(g.store.view('b').step,1);assert.deepEqual(b.s.got.at(-1).kilekott,{step:1,choice:'',did:'leili',by:'a'});assert.equal(g.store.view('far').step,0);assert.equal(g.store.view('x').step,0)
  a.at(1);b.at(1,3);a.ask({do:'bag'});a.at(2);b.at(2,3);a.ask({do:'give',choice:'back'});assert.deepEqual(g.store.view('b'),{step:2,choice:''},'their own choice')
  g.store.close()
})
test('places and words are whole',()=>{
  assert.equal(steps.length,3);assert.ok(S.keep<=capOf('kilekott').each);assert.ok(near(places.leili,0,0)&&near(places.tempel,1,0)&&near(places.pidulint,2,0),'E beside the person is within the server\'s reach')
  for(const c of choices)assert.ok(words.done[c]&&words.sign[c]&&words.leiliNow[c]&&words.pidulintNow[c]&&words.give[c],c)
  for(const o of Object.values(places))assert.ok(Math.hypot(o.x-places.bench.x,o.z-places.bench.z)<S.far)
  assert.equal(refuse({step:0,choice:''},{room:'city',...places.leili,dead:1},'leili'),'far');assert.equal(Object.keys(people).length,4)
})
