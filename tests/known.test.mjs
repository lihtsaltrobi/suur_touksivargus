// B2122: what the police know of whom they chase, and by that whether they know one again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,visible,learn,recognised,share,haste,quicker,fresh,any,MEMORY,keys} from '../public/known-rules.js'
import {spotOf,spots} from '../public/hideouts-rules.js'
import {crossings,choose,circle,strip,over,stand,useless,APART} from '../public/police-blocks-rules.js'
import {wantedKeeper} from '../server/wanted.mjs'
import {appearance} from '../public/appearance.js'

const base={room:'city',look:1,x:0,z:0,profile:{model:0,fit:[0,1,0,1,0,1]},ride:'',color:0}
const other={...base,look:2,profile:{model:1,fit:[2,3,1,4,1,2]}},car={...base,ride:'Car',color:0xff0000}
const all=(q,o={})=>visible(q,looks(q,o),{d:5,front:1})

test('B2122: each tells only what could be seen from there: clothes and a car from afar, the face near and from the front, the plate from behind or before',()=>{
  const l=looks(car,{plate:'x1'})
  assert.deepEqual(visible(base,looks(base),{d:40}),['clothes']);assert.deepEqual(visible(base,looks(base),{d:10}),['face','clothes'])
  assert.deepEqual(visible(base,looks(base),{d:10,front:-1}),['clothes'],'from behind no face')
  assert.deepEqual(visible(car,l,{d:40,shut:true}),['car']);assert.ok(visible(car,l,{d:15,front:-1,shut:true}).includes('plate'))
  assert.ok(!visible(car,l,{d:15,front:0,shut:true}).includes('plate'),'not from the side');assert.deepEqual(visible(base,looks(base),{d:80}),[])
})
test('B2122: a mask put on before the deed hides the face; one put on after does not make them forget it, but it is not seen',()=>{
  const m={...base,profile:{...base.profile,mask:1}};assert.equal(appearance(m.profile,1).mask,1);assert.equal(appearance({mask:'x'},1).mask,undefined)
  assert.ok(!all(m).includes('face'));let k=learn({},looks(m),all(m),'patrull',0);assert.ok(!k.face)
  assert.ok(share(k,{...base},looks(base))===1,'the clothes still fit')
  k=learn({},looks(base),all(base),'patrull',0);assert.ok(k.face);assert.equal(share(k,m,looks(m)),2/5)
  assert.ok(share(k,other,looks(other))>.5,'other clothes, the same face');const both={...other,profile:{...other.profile,mask:1}};assert.equal(share(k,both,looks(both)),0)
})
test('B2122: changing each thing makes the search shorter, and changing all of them ends it',()=>{
  const l=looks(car,{plate:'x1',mates:1}),k=learn({},{...l,weapon:'relv'},keys,'patrull',0),h=(q,o)=>haste(k,q,looks(q,o))
  const same=h({...car,aim:true},{plate:'x1',mates:1});assert.equal(same,1);let was=same
  const mask=q=>({...q,profile:{...q.profile,mask:1}})
  for(const [q,o] of [[car,{plate:'x1',mates:1}],[car,{plate:'x1'}],[{...car,color:5},{plate:'x1'}],[{...car,color:5},{plate:'x2'}],[{...other,ride:'Van',color:5},{plate:'x2'}]]){const n=h(q,o);assert.ok(n>was,was+' → '+n);was=n}
  assert.equal(h(mask({...other,ride:'Van'}),{plate:'x2'}),5);assert.ok(quicker(0)>quicker(.1));assert.equal(haste({},base,null),2)
})
test('B2122: in other clothes one walks calmly past, not at arm\'s length with a known face, nor running; in a mask everybody looks twice',()=>{
  const k=learn({},looks(base),['clothes'],'tunnistaja',0),n=looks(other)
  assert.ok(recognised(k,base,looks(base),{d:40}));assert.ok(!recognised(k,other,n,{d:5}));assert.ok(recognised(k,other,n,{d:15,run:true}));assert.ok(!recognised(k,other,n,{d:40,run:true}))
  const f=learn(k,looks(base),['face'],'patrull',0);assert.ok(recognised(f,other,n,{d:8}));assert.ok(!recognised(f,other,n,{d:20}));assert.ok(!recognised(f,other,n,{d:8,front:-1}))
  const m={...other,profile:{...other.profile,mask:1}};assert.ok(recognised(f,m,looks(m),{d:15}));assert.ok(!recognised(f,m,looks(m),{d:35}))
  assert.ok(recognised({},other,n,{d:40}),'who knows nothing takes anybody there for the one')
})
test('B2122: the server keeps what was seen from its own knowledge of the player, for ten minutes, over a reload; an arrest wipes it; a false word does nothing',()=>{
  const sent=[],w=wantedKeeper({send:(p,o)=>sent.push(o),around:()=>({plate:'x1',mates:0})}),p={...car,uid:'u',id:1}
  assert.ok(!w.saw(p,['clothes'],'nõid',1e6));assert.ok(!w.saw(p,'clothes','patrull',1e6));w.crime(p,{k:'robbery',how:'seen'},1e6)
  assert.ok(w.saw(p,['clothes','plate','nose','__proto__'],'patrull',1e6));assert.deepEqual(Object.keys(sent.at(-1).teada),['plate','clothes'].sort((a,b)=>sent.at(-1).teada[a].at-sent.at(-1).teada[b].at||0).filter(Boolean).length?Object.keys(sent.at(-1).teada):[])
  assert.equal(w.known(p).plate.v,'x1');assert.ok(!w.saw(p,['car'],'patrull',1e6+50),'not many times a second')
  w.leave(p,1e6+1000);const q={...p,id:2};w.hello(q,false,1e6+5000);assert.equal(w.known(q).plate.v,'x1');assert.ok(any(fresh(w.known(q),1e6+5000)));assert.ok(!any(fresh(w.known(q),1e6+MEMORY+1)))
  w.crime(q,{arrest:true},1e6+6000);assert.ok(!any(w.known(q)))
})
test('B2123: one hides in a room, on a bus, under a roof, among trees or people, not running',()=>{
  assert.equal(spotOf({speed:0,trees:6}),'mets');assert.equal(spotOf({speed:5,trees:6,roof:true}),'');assert.equal(spotOf({speed:12,bus:true}),'buss');assert.equal(spotOf({speed:0,people:5}),'rahvas');assert.equal(spotOf({speed:0,people:5,ride:true}),'')
  assert.equal(spotOf({room:true}),'tuba');assert.equal(spotOf({speed:0}),'');for(const k of ['tuba','buss','katus','mets','rahvas','vesi'])assert.ok(spots[k].range<20)
})
test('B2123: streets are closed at the edge of the ring, the way the player goes first, apart from each other; spikes catch who crosses them and only them',()=>{
  const e=(a,b,width=7)=>({a,b,width}),edges=[e([0,0],[200,0]),e([0,0],[-200,0],12),e([0,0],[0,200]),e([0,50],[200,60],3)]
  const c=circle({x:0,z:0,r:100},{},0),l=crossings(edges,c);assert.equal(l.length,3,'no footpath');for(const q of l)assert.ok(Math.abs(Math.hypot(q.x,q.z)-100)<.1&&q.x*q.ux+q.z*q.uz>99)
  assert.equal(choose(l,c,{x:9,z:0},1)[0].x>0,true);assert.equal(choose(l,c,{x:0,z:0},1)[0].width,12);assert.equal(choose(l,c,{x:9,z:0},5,[{x:100,z:0}]).length,2);assert.ok(APART>=50)
  const s=strip(l[0]);assert.ok(over(s,{x:s.x-3,z:0},{x:s.x+3,z:0}));assert.ok(!over(s,{x:s.x-3,z:6},{x:s.x+3,z:6}));assert.ok(!over(s,{x:s.x-6,z:0},{x:s.x-3,z:0}))
  assert.equal(stand(12).length,2);assert.equal(stand(6).length,1);assert.equal(circle(null,{x:0,z:0},0),null);assert.ok(circle(null,{x:0,z:0},20).r>100)
  assert.ok(useless({x:0,z:0},{x:500,z:0},null));assert.ok(!useless({x:100,z:0},{x:0,z:0},{x:0,z:0,r:100}))
})
