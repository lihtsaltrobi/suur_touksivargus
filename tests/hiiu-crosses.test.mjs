import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as R from '../public/hiiu-cross-rules.js'
import {cross,heap} from '../public/hiiu-things.js'
import {crossHill} from '../server/crosses.mjs'
import {crosses} from '../server/msg/crosses.mjs'
import {Sheet} from '../public/old-farm-kit.js'

// A player at the nth free place along the path, looking at the hill's side.
const stands=[];for(let x=-119300;x<-119232;x+=1.1)for(const dz of [-3,3]){const z=47183+(x-R.hill.x)*.13+dz;stands.push({x,z})}
const player=(uid,i=0)=>({uid,room:'city',...stands[i]})
const place=(p,taken=[])=>({at:R.spot(p,1,taken),a:1,wood:1})

test('B2378 the hill: hundreds of crosses off the path, none in a tree, the heaps within reach of it',()=>{
  assert.ok(R.old.length>500,String(R.old.length));assert.ok(R.pines.length>=20)
  for(const [x,z,,h] of R.old){assert.ok(R.onHill(x,z)&&R.offPath(x,z)>R.CLEAR);assert.ok(h>.25&&h<2.5);assert.ok(R.pines.every(q=>Math.hypot(q[0]-x,q[1]-z)>.4))}
  for(const [x,z,wood] of R.heaps){assert.ok(R.offPath(x,z)>1&&R.offPath(x,z)<4);assert.ok(R.woods[wood]);assert.equal(R.heapBy({x:x+1,z})[2],wood)}
  assert.equal(R.heapBy({x:0,z:0}),null);assert.ok(!R.onHill(NaN,0)&&!R.onHill(R.hill.x,R.hill.z+40))
})
test('B2378 a cross is drawn whole for every wood and paint, in winter too',()=>{
  for(const snow of [false,true])for(let look=0;look<6;look++){const s=new Sheet();cross(s,0,0,0,0,1,.1,look,snow);assert.ok(s.triangles>20&&s.at.every(Number.isFinite));assert.ok(Math.max(...s.at.filter((_,i)=>i%3===1))>.9)}
  const s=new Sheet();heap(s,0,0,0,1,true);assert.ok(s.triangles>100&&s.at.every(Number.isFinite))
})
test('B2378 one cross of each player: a new one in place of the old, the others see where and not whose',()=>{
  const h=crossHill(),a=player('a'),b=player('b',1);let r=h.set(a,place(a),1e6);assert.ok(r.add&&r.mine[4]===1e6&&!r.gone.length)
  const first=r.add;r=h.set(b,place(b,[first]),1e6);assert.ok(r.add)
  assert.match(h.set(a,place(a),1e6+100).error,/Oota/)
  r=h.set(a,place(a,[first]),1e6+9000);assert.deepEqual(r.gone,[first]);assert.equal(h.size,2)
  const v=h.view('b');assert.equal(v.list.length,1);assert.deepEqual(v.list[0],r.add);assert.equal(v.mine.length,5);assert.ok(!JSON.stringify(h.view('c')).includes('"a"'));assert.equal(h.view('c').mine,undefined);h.close()
})
test('B2378 no cross on the path, off the hill, on another one, out of reach, from a vehicle or of no known wood',()=>{
  const h=crossHill(),a=player('a'),good=place(a)
  const no=(q,o,why)=>assert.ok(h.set(q,o,1e6).error,why)
  no(a,{...good,at:[R.path[1][0],R.path[1][1]]},'path');no(a,{...good,at:[a.x+9,a.z]},'far');no({...a,ride:'Bike'},good,'ride');no(a,{...good,wood:7},'wood');no(a,{...good,wood:'__proto__'},'wood');no(a,{...good,a:'x'},'turn');no(a,{...good,at:null},'at');no({...a,x:0,z:0},{...good,at:[0,0]},'elsewhere')
  const r=h.set(a,good,1e6),b={...a,uid:'b'};assert.ok(h.set(b,{...good,at:r.add.slice(0,2)},1e6).error,'on another');h.close()
})
test('B2378 they are there after a restart; over the number kept the oldest gives way',()=>{
  const dir=mkdtempSync(join(tmpdir(),'rist-')),file=join(dir,'g.sqlite');try{
    let h=crossHill(file,{kept:3});const taken=[];for(let i=0;i<4;i++){const q=player('p'+i,i*3),r=h.set(q,place(q,taken),1e6+i);assert.ok(r.add,r.error);taken.push(r.add);assert.equal(r.gone.length,i>2?1:0);if(i>2)assert.deepEqual(r.gone[0],taken[0])}
    h.close();h=crossHill(file,{kept:3});assert.equal(h.size,3);assert.ok(!h.view('p0').mine&&h.view('p3').mine);h.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('B2378 the messages: the list to who asks, a new cross to those near the hill',()=>{
  const a=player('a'),b=player('b',5),far={uid:'c',room:'city',x:0,z:0},sent=[],peers=new Map([['A',a],['B',b],['C',far]]),w={peers,crosses:crossHill(),send:(s,m)=>sent.push([s,m.rist])}
  crosses.rist({rist:{o:'list'}},{s:'A',p:a,now:1e6,c:{},w});assert.deepEqual(sent.pop(),['A',{list:[]}])
  crosses.rist({rist:{o:'set',...place(a)}},{s:'A',p:a,now:1e6,c:{},w})
  assert.deepEqual(sent.map(q=>q[0]),['A','B']);assert.ok(sent[0][1].mine&&!sent[1][1].mine&&!('who' in sent[1][1]))
  const n=sent.length;for(const bad of [null,5,{},{o:'set'}])crosses.rist({rist:bad},{s:'B',p:b,now:1e6,c:{},w});assert.ok(sent.slice(n).every(q=>q[1].error));w.crosses.close()
})
