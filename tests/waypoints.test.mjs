// B2024: the points of the way on the map, and the starts of stories on it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from '../public/waypoints-rules.js'
import * as M from '../public/mission-starts.js'
import '../public/mission-list.js'
import {follow} from '../public/trip-rules.js'
import {guides,share,hide,seen,leadTo} from '../public/map-guides.js'

const kinds={place:1,town:1,story:1,shop:1}
const at=(n,x,o={})=>({kind:'place',name:n,x,z:0,...o})
const list=[at('a',100),at('b',2000),at('c',4000)].reduce(W.add,[]),names=l=>l.map(q=>q.name).join('')

test('points go to the end, up to eight, and one tap twice is one point',()=>{
  assert.equal(names(list),'abc');assert.equal(list[0].reach,45);assert.equal(W.point(at('T',0,{kind:'town'})).reach,120);assert.equal(W.point(at('T',0,{reach:12})).reach,12)
  assert.equal(W.add(list,at('c',4003)),list);assert.match(W.refuse(list,at('c',4003)),/juba/)
  assert.equal(names(W.add(list,at('a',100))),'abca','a round trip may end where it began')
  let l=[];for(let i=0;i<12;i++)l=W.add(l,at(String(i),i*1000));assert.equal(l.length,W.most);assert.equal(W.most,8);assert.match(W.refuse(l,at('x',-9000)),/kuni 8/)
})
test('order: a point goes sooner, later or away, and the others stay the same objects',()=>{
  assert.equal(names(W.move(list,2,0)),'cab');assert.equal(names(W.move(list,0,1)),'bac')
  for(const [i,to] of [[0,-1],[2,3],[1,1],[7,0]])assert.equal(W.move(list,i,to),list)
  assert.equal(names(W.remove(list,1)),'ac');assert.equal(W.move(list,2,0)[1],list[0])
  const l=W.replace(list,1,at('B',2500));assert.equal(names(l),'aBc');assert.equal(l[0],list[0]);assert.equal(list[1].x,2000)
})
test('a point on the way is passed at any speed, the last one only when one stops there',()=>{
  const goal=list[0],here={x:80,z:0},far={x:0,z:0}
  assert.equal(W.passed({goal,at:here,speed:30,last:false}),true);assert.equal(W.passed({goal,at:here,speed:30,last:true}),false)
  assert.equal(W.passed({goal,at:here,speed:5,last:true}),true);assert.equal(W.passed({goal,at:far,last:false}),false)
  // The road ends 50 m from the point: its end counts on the way, not at the end of it, and not from 80 m.
  const f=follow([[0,0],[1000,0]]),off=W.point(at('järv',1000,{z:50,reach:25})),now=f.at({x:990,z:0}),q={x:990,z:0}
  assert.equal(W.passed({goal:off,at:q,speed:20,last:false,now,tail:50}),true);assert.equal(W.passed({goal:off,at:q,last:true,now,tail:50}),false)
  assert.equal(W.passed({goal:off,at:q,last:false,now,tail:80}),false);assert.equal(W.passed({goal:off,at:{x:900,z:0},last:false,now:f.at({x:900,z:0}),tail:50}),false)
})
test('the whole way adds up, and says when a part of it is only a straight line',()=>{
  assert.deepEqual(W.whole({x:0,z:0},list,[{metres:150},{metres:2500},{metres:2100}]),{metres:4750,sure:true})
  assert.deepEqual(W.whole({x:0,z:0},list,[{metres:150},{metres:null},null]),{metres:150+1900+2000,sure:false})
  assert.deepEqual(W.whole({x:0,z:0},[],[]),{metres:0,sure:true})
})
test('kept over a reload; broken data gives what can be saved of it, never an error',()=>{
  assert.deepEqual(W.decode(W.encode(list),kinds),list)
  for(const raw of [null,undefined,'','{','null','[]','5','{"v":2,"points":[]}','{"v":1,"points":{}}','{"v":1}'])assert.deepEqual(W.decode(raw,kinds),[])
  const bad={v:1,points:[null,7,{name:'x',x:'1',z:2},{name:'',x:1,z:2},{name:'far',x:9e9,z:2},{name:' hea ',x:1,z:2,kind:'__proto__',reach:1e9},{name:'n',x:null,z:2}]}
  assert.deepEqual(W.decode(JSON.stringify(bad),kinds),[{kind:'place',name:'hea',x:1,z:2,reach:45}])
  assert.equal(W.decode(JSON.stringify({v:1,points:Array.from({length:50},(_,i)=>at('p'+i,i*100))}),kinds).length,8)
  assert.equal(W.decode(JSON.stringify({v:1,points:[at('p'.repeat(999),1)]}),kinds)[0].name.length,80)
})

test('every start in the list is complete, and what one gets is in words from the book',()=>{
  const ids=M.missions().map(m=>m.id)
  for(const id of ['story','udunefoto','hobusevaras','kilekott'])assert.ok(ids.includes(id),id)
  for(const s of M.starts()){
    assert.ok(Number.isFinite(s.x)&&s.name);const c=M.card(s)
    for(const t of [c.name,c.line,c.gets,...c.facts])assert.ok(t&&!/undefined|NaN/.test(t),s.mission+': '+t)
  }
  assert.throws(()=>M.mission({id:'story',kind:'main'}),/double/);assert.throws(()=>M.mission({id:'uus',kind:'side',name:'x'}),/complete/)
})
test('open, found and done: hidden, a question mark without the name, pale',()=>{
  const of=id=>M.starts().find(s=>s.mission===id)
  M.mission({id:'proov',kind:'crew',name:'Proov',line:'Rida.',at:{x:1,z:2},minutes:10,players:[1,4],gets:'au',hint:'Kuuldus.',again:true})
  assert.deepEqual(M.card(of('proov')).facts,['Jõugu töö','umbes 10 min','1–4 mängijat'])
  let open=false,found=false,done=false;M.follow('proov',{open:()=>open,found:()=>found,done:()=>done})
  assert.equal(of('proov'),undefined);open=true
  const s=of('proov'),c=M.card(s);assert.equal(s.found,false);assert.ok(!JSON.stringify([s.name,c]).includes('Proov'));assert.equal(c.line,'Kuuldus.');assert.equal(c.go,true)
  done=true;assert.equal(of('proov').found,true,'one done has been found');assert.equal(M.card(of('proov')).go,true);assert.match(M.card(of('proov')).state,/uuesti/)
  M.follow('proov',{again:false});assert.equal(M.card(of('proov')).go,false);assert.equal(M.card(of('proov')).state,'Tehtud')
  M.follow('proov',{at:()=>null});assert.equal(of('proov'),undefined)
})
test('never by what it brings: the order is by kind only, and no code of it reads the pay',()=>{
  const parts=M.starts().map(s=>s.part),order=['main','side','crew'];assert.deepEqual(parts,[...parts].sort((a,b)=>order.indexOf(a)-order.indexOf(b)))
  assert.ok(M.starts().every(s=>!('gets' in s)&&!('pay' in s)))
  assert.doesNotMatch(readFileSync(new URL('../public/mission-starts.js',import.meta.url),'utf8'),/sort\([^\n]*gets/)
})
test('the hooks for a party and a mission take only what is a place',()=>{
  leadTo({x:1,z:2,name:'Siht'});assert.equal(guides.target.name,'Siht');leadTo({x:NaN,z:0});assert.equal(guides.target,null)
  share('m1',{name:'Mari',color:'#f00',points:[{x:1,z:1},{x:'a'},null,...Array(20).fill({x:2,z:2})]});assert.equal(seen()[0].points.length,8)
  hide('m1');assert.equal(seen().length,0);hide('m1',false);assert.equal(seen().length,1);share('m1',{points:[]});assert.equal(guides.shared.size,0);share('m2',{points:null});assert.equal(guides.shared.size,0)
})
test('B2423: a place chosen without a name still gets one',()=>{
  assert.equal(W.point({kind:'place',x:1,z:2}).name,'Koht kaardil')
  assert.equal(W.point({kind:'place',x:1,z:2,label:'Sadam'}).name,'Sadam')
  assert.equal(W.point({kind:'place',x:1,z:2,name:'Turg',label:'Sadam'}).name,'Turg')
})
