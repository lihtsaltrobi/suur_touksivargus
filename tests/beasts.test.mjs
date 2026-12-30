// B2103: the wild mammals: their places, hours and ways, shapes, colours, voices, their trails in the snow, and what counts.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as B from '../public/beasts-rules.js'
import * as N from '../public/nature-rules.js'
import * as R from '../public/beast-tracks-rules.js'
import {natureBook,natureDesk} from '../server/nature.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
test('about twenty kinds, each with two places at least, a picture, colours, a shape, a voice and words',async()=>{
  const art=read('public/beasts-art.js'),tool=read('tools/blender/beasts.py'),{voices}=await import('../public/beast-voices.js'),{seats}=await import('../public/beasts-art.js')
  assert.ok(B.names.length>=20);assert.equal(new Set(B.names.map(n=>B.kinds[n].latin)).size,B.names.length);assert.equal(new Set(B.places.map(q=>q.id)).size,B.places.length)
  for(const n of B.names){
    const k=B.kinds[n];assert.ok(B.places.filter(q=>q.kind===n).length>=2,n+' lives in two places at least')
    assert.ok(existsSync(new URL('../public/beasts/'+n+'.webp',import.meta.url)),n+' has its picture');assert.ok(art.includes('\n  '+n+':{'),n+' has colours');assert.ok(/janes$/.test(n)||tool.includes("'"+n+"'"),n+' has a shape')
    assert.ok(k.say&&k.where&&k.when&&k.latin&&k.pay>0&&k.pay<=25&&k.len>0&&k.high>0,n);assert.ok(!k.seat||seats[k.seat],n+' has what it lives on')
    const v=voices[n];assert.ok(v&&v.every>=3&&v.far>=30&&typeof v.play==='function',n+' has a voice')
    for(const t of [k.say,k.where,k.when,k.sign||''])assert.ok(!/\bhiirt?\b/i.test(t),n)
  }
})
test('hedgehog, badger, raccoon dog, bear and bat sleep through the winter; a mountain hare is about in all seasons',()=>{
  for(const n of ['siil','mager','kahrik','karu','lendlane'])for(let h=0;h<24;h++)assert.ok(!B.about(n,{h,season:'winter'}),n)
  assert.ok(B.about('valgejanes',{h:8,season:'winter'})&&B.about('valgejanes',{h:8,season:'summer'}));assert.ok(B.about('lendorav',{h:21,season:'summer'})&&!B.about('lendorav',{h:13,season:'summer'}))
})
test('an animal is at the same place for everybody, moves no faster than its walk, and stays round its place',()=>{
  for(const q of B.places)for(let i=0;i<B.count(q);i++){
    const mem={},k=B.kinds[q.kind];let was=null
    for(let t=2000;t<2200;t+=.25){
      const a=B.where(q,i,t,null,mem);assert.deepEqual(a,B.where(q,i,t))
      assert.ok(Math.hypot(a.x-q.x,a.z-q.z)<=q.r+1.3,q.id);if(was)assert.ok(Math.hypot(a.x-was.x,a.z-was.z)<=(k.speed*1.25+.4)*.25+.02,q.id);was=a
    }
  }
})
test('a swimmer stays in the water it is told of, and the first of them lies on its stone much of the time',()=>{
  const q=B.places.find(q=>q.kind==='hallhuljes'),wet=(x,z)=>x>q.x;let rest=0
  for(let t=0;t<900;t+=7){const s=B.where(q,0,t+.01,wet);if(s.does==='rest')rest++;else assert.ok(s.x>q.x-1.3)}assert.ok(rest>20)
})
test('a slow walker comes nearest; running, a car and its lamps in the dark frighten from further off',()=>{
  for(const n of B.names){const d=B.kinds[n].shy;if(!d)continue;const at=(p,v,l)=>{let r=0;for(let x=0;x<400;x+=.5)if(B.fright(n,x,p,v,l))r=x;return r};assert.ok(at(2)<at(6)&&at(6)<at(2,true)&&at(2,true)<at(2,true,true),n);assert.ok(B.kinds[n].hears>d,n+' hears a shot further than it sees one coming')}
})
test('the trail in the snow comes from far off to the place, each kind with prints of its own, every face up',()=>{
  const with_=B.names.filter(n=>B.kinds[n].sign);assert.deepEqual(with_.sort(),Object.keys(R.trails).sort());assert.ok(with_.every(n=>B.kinds[n].seasons.includes('winter')))
  for(const q of B.places.filter(q=>B.kinds[q.kind].sign)){
    assert.ok(Number.isFinite(q.from),q.id);const a=R.along(q,0),b=R.along(q,R.long);assert.ok(Math.hypot(a.x-q.x,a.z-q.z)>R.long*.9);assert.ok(Math.hypot(b.x-q.x,b.z-q.z)<=q.r)
    let n=0;for(let i=0;i<R.stepsOf(q.kind);i++)for(const p of R.printsAt(q,i)){const f=R.flat(p);n+=f.length/3;for(let j=0;j<f.length;j+=3){const [u,v,w]=[f[j],f[j+1],f[j+2]];assert.ok((v[1]-u[1])*(w[0]-u[0])-(v[0]-u[0])*(w[1]-u[1])>-1e-9,q.kind+' '+p.mark)}}
    assert.ok(n<9000,q.kind+' '+n)
  }
  assert.equal(new Set(with_.map(n=>JSON.stringify(R.trails[n]))).size,with_.length)
  assert.deepEqual([0,90,180,270,315,359].map(d=>R.wayTo(d*Math.PI/180)),['põhja','itta','lõunasse','läände','loodesse','põhja'])
})
test('only an animal at one of its wild places counts: one of a zoo has no place in the book',()=>{
  const desk=natureDesk({store:natureBook(),here:()=>({h:8,season:'summer'}),money:{once:(w,k,n)=>({n,state:{}})}}),q=B.places.find(q=>q.kind==='karu'),p=(o={})=>({uid:'a',name:'Ann',room:'city',x:q.x,z:q.z,...o})
  const zoo=N.books.beast.seller;for(const at of ['zoo-karu','karu',null,B.places.find(q=>q.kind==='hunt').id])assert.deepEqual(desk.see(p(),{book:'beast',kind:'karu',at},1),[])
  assert.deepEqual(desk.see(p({x:zoo.x,z:zoo.z}),{book:'beast',kind:'karu',at:q.id},1),[]);assert.equal(desk.see(p(),{book:'beast',kind:'karu',at:q.id},1)[0][1].pay,25)
  for(const r of B.places)assert.ok(Math.hypot(r.x-zoo.x,r.z-zoo.z)>B.reach(r),r.id+' is out of sight of the zoo')
})
