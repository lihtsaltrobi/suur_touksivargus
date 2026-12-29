// B1922: the people of the street are the same for all players near them: who stands where by the clock, one helper at a
// time, free again when the helper goes, and what the server lets through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kinds,book,clean,allow,parse,keyOf,keysNear,cellAt,middle,seedOf,slotAt,endOf,bornOf,present,happened,rolled,strolled,
  HOLD,LEFT,BEAT,MOST,LIST,TELL,ASK,CARE} from '../public/shared-people-rules.js'
import {places,apart} from '../public/helper-rules.js'
import {meeting,run,up} from '../public/gang-rules.js'
import {speed,gap,square} from '../public/motorcade-rules.js'
import {spot as garage} from '../public/kapajev-rules.js'
import {parting,parted} from '../public/shady-rules.js'
import {people,crowd,peopleTick} from '../server/msg/people.mjs'

const T0=1.8e12,who=(id,x=0,z=0,o={})=>({id,uid:'u'+id,room:'city',x,z,...o})
const here=(kind,x=0,z=0,now=T0)=>{const [i,j]=cellAt(kind,x,z);return keyOf(kind,i,j,slotAt(kind,i,j,now))}
const op=(k,o,x=0,z=0,more={})=>{const c=clean({k,o,x,z,...more});assert.ok(c,JSON.stringify({k,o,more}));return c}
// B2258: whoever needs help is at a place. H: some with somebody there now; at a place x, z are metres from it.
const H=places.filter(q=>T0<endOf('c',q.cx,q.cz,slotAt('c',q.cx,q.cz,T0))-300e3).slice(0,60),keyAt=q=>keyOf('c',q.cx,q.cz,slotAt('c',q.cx,q.cz,T0))
const at=(q,id,x=0,z=0,o={})=>who(id,q.x+x,q.z+z,o),to=(q,o,x=0,z=0,more={})=>op(keyAt(q),o,q.x+x,q.z+z,more)

test('who stands in a square is the clock and the place alone, a square is inside one tile, and neighbours change at other moments',()=>{
  for(const kind of ['s','g','m'])for(const [x,z] of [[0,0],[149,-149],[-151,151],[4321,-987],[120323,114221]]){
    const [i,j]=cellAt(kind,x,z),q=middle(kind,i,j),half=kinds[kind].cell/2
    assert.ok(Math.abs(q.x-x)<=half&&Math.abs(q.z-z)<=half)
    for(const d of [-half+.1,half-.1])assert.ok(Math.round((q.x+d)/300)===Math.round(q.x/300),kind+' leaves its tile')
    assert.ok(keysNear(kind,x,z,1,T0).includes(here(kind,x,z)))
    const n=slotAt(kind,i,j,T0),end=endOf(kind,i,j,n)
    assert.ok(end>T0&&end-T0<=kinds[kind].slot+1);assert.equal(slotAt(kind,i,j,end-1),n);assert.equal(slotAt(kind,i,j,end+1),n+1)
  }
  // B2258: those who need help stand at places; half an evening of the city's clock from one to the next, and nobody in between.
  const ends=new Set(places.map(q=>{const n=slotAt('c',q.cx,q.cz,T0),from=bornOf('c',q.cx,q.cz,n),end=endOf('c',q.cx,q.cz,n);assert.ok(from<=T0&&end-from===900e3&&bornOf('c',q.cx,q.cz,n+1)-end===450e3);return end}))
  assert.ok(ends.size>places.length*.9)
  let n=0;for(let i=0;i<3000;i++)if(present(seedOf('c:'+i+',7:99'),CARE))n++
  assert.ok(Math.abs(n/3000-CARE)<.03)
  assert.deepEqual(parse('c:-3,12:6000000'),{kind:'c',cx:-3,cz:12,n:6000000})
  for(const bad of [null,5,'','x:1,2:3','c:1,2','c:1,2:3:4','c:1.5,2:3','__proto__'])assert.equal(parse(bad),null)
})

test('one helps, the other is told by whom; whoever finishes is the only one, and nobody helps the same one again',()=>{
  const b=book(),k=keyAt(H[0]),a=at(H[0],1),c=at(H[0],2,5)
  const r=b.do(to(H[0],'t',1,1,{g:[H[0].x+60,H[0].z+80,0,-1]}),a,T0)
  assert.equal(r.by,1);assert.deepEqual(r.g,[H[0].x+60,H[0].z+80,0,-1]);assert.equal(r.uid,undefined,'the identity stays on the server')
  assert.equal(b.do(to(H[0],'t',1,1),c,T0+100),null);assert.equal(b.get(k).by,1)
  for(const o of ['u','f','d'])assert.equal(b.do(to(H[0],o,1,1),c,T0+200),null,'only the helper: '+o)
  assert.equal(b.do(to(H[0],'u',1,1),a,T0+1000),undefined,'nothing new: nobody is told')
  assert.equal(b.do(to(H[0],'u',9,1,{m:1}),a,T0+2000).x,H[0].x+9)
  const done=b.do(to(H[0],'d',20,1),a,T0+3000);assert.equal(done.gone,T0+3000);assert.equal(done.by,1)
  for(const q of [a,c])for(const o of ['t','d','f'])assert.equal(b.do(to(H[0],o,9,1),q,T0+4000),null)
  const {cx,cz,n}=parse(k),end=bornOf('c',cx,cz,n+1)-1000
  b.tick(endOf('c',cx,cz,n)-1,()=>true);assert.ok(b.has(k),'kept as long as they would have stood there')
  b.tick(end,()=>true);assert.equal(b.has(k),false)
  assert.equal(b.do(to(H[0],'t'),a,end),null,'their time is over, and nobody else is there yet')
  assert.equal(b.do(to(H[0],'t'),a,end+200e3+1e6),null,'their time is long over')
})

test('nobody helps two of a kind at once, nor from far off, nor from a room, nor where there is no place',()=>{
  const b=book(),[h,h2,h3]=H
  assert.ok(b.do(to(h,'t'),at(h,1),T0));assert.equal(b.do(to(h2,'t'),at(h2,1),T0),null)
  assert.equal(b.do(to(h2,'t'),at(h2,2,90),T0),null);assert.equal(b.do(to(h2,'t'),at(h2,2,10,0,{room:'poker'}),T0),null)
  assert.equal(b.do(to(h2,'t',300,0),at(h2,2,300),T0),null,'not at their own place')
  assert.ok(b.do(to(h2,'t'),at(h2,2,20),T0))
  const none=keyOf('c',h.cx+1,h.cz,parse(keyAt(h)).n);assert.equal(b.do(op(none,'t',h.x+100,h.z),who(3,h.x+100,h.z),T0),null,'B2258')
  // B1795: whoever has been helped does not count: the next one may be helped at once.
  assert.ok(b.do(to(h,'d'),at(h,1),T0+1000));assert.equal(b.do(to(h3,'t'),at(h3,1,5),T0+2000).by,1)
})

test('B2138: whoever went in at a door lets go from in there, and may help the next one at once',()=>{
  const b=book(),[h,h2]=H,inside=id=>who(id,9000,9000,{room:'place-7'})
  assert.equal(b.do(to(h,'t'),at(h,1),T0).by,1)
  assert.equal(b.do(to(h,'f'),inside(2),T0+1e3),null,'nobody else does it for them');assert.equal(b.do(to(h,'d'),inside(1),T0+1e3),null,'done is not said from a room')
  assert.equal(b.do(to(h,'f',900,0),inside(1),T0+1e3),null,'nor puts them far away');assert.equal(b.do(to(h,'f'),inside(1),T0+1e3).by,0)
  assert.equal(b.do(to(h2,'t'),at(h2,1),T0+2e3).by,1)
})
test('the helper gone, silent or struck: free again within seconds, where they were left; the same identity may go on',()=>{
  const b=book(),k=keyAt(H[0]),on=()=>true
  b.do(to(H[0],'t'),at(H[0],1),T0);b.do(to(H[0],'u',30,0,{m:1}),at(H[0],1,30),T0+1000)
  assert.deepEqual(b.tick(T0+2000,()=>false),[])
  assert.equal(b.do(to(H[0],'t',30,0),at(H[0],2,30),T0+3000),null,'a short while kept for the one who may come back')
  const back=b.do(to(H[0],'t',30,0),{...at(H[0],7,30),uid:'u1'},T0+4000);assert.equal(back.by,7)
  assert.deepEqual(b.tick(T0+5000,()=>false),[])
  const [freed]=b.tick(T0+5000+LEFT,()=>false)
  assert.equal(freed.by,0);assert.equal(freed.x,H[0].x+30);assert.equal((freed.m||0)&1,0,'not on anybody\'s back any more')
  assert.equal(b.do(to(H[0],'t',30,0),at(H[0],2,30),T0+14e3).by,2)
  // A page that stops (a hidden tab) but keeps its connection.
  assert.deepEqual(b.tick(T0+14e3+HOLD-1,on),[]);assert.equal(b.tick(T0+14e3+HOLD+1,on)[0].by,0)
  assert.ok(BEAT*5<HOLD)
  // Shot while helped.
  b.do(to(H[0],'t',30,0),at(H[0],2,30),T0+60e3)
  const hit=b.do(to(H[0],'e',31,0,{e:['h',0,120],t:T0+61e3-50}),at(H[0],3,100),T0+61e3)
  assert.equal(hit.by,0);assert.deepEqual(happened(hit,'h'),['h',T0+61e3-50,3,0,120])
  assert.equal(b.do(to(H[0],'d',31,0),at(H[0],2,30),T0+62e3),null,'no pay for one who lies there')
  assert.equal(b.do(to(H[0],'t',31,0),at(H[0],2,30),T0+90e3).by,2)
})

test('a shady one: one hit and he is out of it, and leaves by the same way on every page',()=>{
  const b=book(),k=here('s'),r=b.do(op(k,'e',2,2,{e:['h',1,0],t:T0}),who(1),T0)
  assert.equal(r.gone,T0);assert.equal(b.do(op(k,'t',2,2),who(2),T0+1),null)
  for(let a=-3;a<3;a+=.37){const q=parted(parting(a,true));assert.ok(q.ran);assert.ok(Math.abs(Math.sin(q.a-a))<.06&&Math.cos(q.a-a)>0)}
  assert.deepEqual(strolled({x:1,z:1},0,2000,1.5),{x:1,z:4})
})

test('the gang fight is the same whenever a page hears of it, and only the one asked decides',()=>{
  const seconds=(ev,t0)=>ev.map(e=>[e[0],(e[1]-t0)/1000,...e.slice(2)])
  const b=book(),k=here('g'),{cx,cz,n}=parse(k),t0=endOf('g',cx,cz,n)-kinds.g.slot,seed=seedOf(k),at=T0
  assert.ok(b.do(op(k,'e',0,0,{e:['s'],t:at}),who(1),at));assert.equal(b.do(op(k,'e',0,0,{e:['s'],t:at}),who(2),at+50),null,'it begins once')
  assert.equal(b.do(op(k,'e',0,0,{e:['b',1],t:at}),who(2),at+60),null,'not asked')
  b.do(op(k,'t',0,0),who(2),at+4000)
  b.do(op(k,'e',0,0,{e:['h',1,0,100],t:at+5000}),who(1),at+5000)
  assert.equal(b.do(op(k,'e',0,0,{e:['h',1,0,100],t:at+5100}),who(1),at+5100),null,'he lies already')
  assert.ok(b.do(op(k,'e',0,0,{e:['b',1],t:at+6000}),who(2),at+6000))
  assert.equal(b.do(op(k,'e',0,0,{e:['e'],t:at+6100}),who(2),at+6100),null,'one answer, one pay')
  b.do(op(k,'f'),who(2),at+7000);assert.equal(b.do(op(k,'t'),who(3),at+7100),null,'nobody is asked after that')
  const ev=seconds(b.get(k).ev,t0),end=(at-t0)/1000+90
  const steady=meeting(seed),late=meeting(seed)
  for(let t=(at-t0)/1000;t<end;t+=.0167)run(steady,ev,t)
  const started=performance.now();run(late,ev,end);const took=performance.now()-started
  assert.deepEqual(late.lads.map(q=>[q.x,q.z,q.hp,q.down]),steady.lads.map(q=>[q.x,q.z,q.hp,q.down]));assert.equal(late.winner,steady.winner)
  assert.equal(late.winner,'voru','the side that was backed');assert.ok(!up(late.lads[1]));assert.ok(took<60,took+' ms')
  assert.ok(late.over>0,'it comes to an end')
})
test('every meeting ends, by itself or once somebody has let go',()=>{
  for(let i=0;i<60;i++){
    const c=meeting(seedOf('g:1,'+i+':5'));run(c,[['s',10],['q',12],['u',20]],170);assert.ok(c.winner&&c.over<170,i+' '+c.mood)
  }
})

test('the motorcade is as far on every page; its stops and guards are in the note; the car is had once',()=>{
  const b=book(),[x,z]=square,k=here('m',x,z),q=middle('m',...cellAt('m',x,z)),a=who(1,x,z),e=(what,p,now,...v)=>b.do(op(k,'e',x,z,{e:[what,...v],t:now}),p,now)
  assert.ok(e('s',a,T0));assert.equal(e('s',a,T0+1),null,'once a visit')
  assert.equal(e('g',a,T0+500),null);assert.equal(e('h',a,T0+500,0,0,0),null,'nobody to hit while it drives')
  const r=e('x',a,T0+10e3);assert.ok(Math.abs(r.h[0]-(3*gap+1+10*speed))<.02);assert.equal(rolled(r.h,T0+60e3),r.h[0])
  assert.equal(e('f',a,T0+11e3),null,'the fight is for the one who is asked');assert.equal(e('t',a,T0+11e3),null,'locked')
  e('h',who(2,x,z),T0+12e3,0,0,10);assert.equal(happened(b.get(k),'a')[2],2);assert.equal(happened(b.get(k),'f'),undefined)
  e('h',who(2,x,z),T0+13e3,1,0,10);assert.ok(happened(b.get(k),'f'))
  assert.ok(e('t',a,T0+14e3));assert.equal(e('t',who(2,x,z),T0+14e3),null)
  const on=e('g',a,T0+15e3);assert.equal(on.h[2],1);assert.equal(happened(on,'h'),undefined);assert.ok(Math.abs(rolled(on.h,T0+16e3)-on.h[0]-speed)<1e-6)
  assert.equal(b.do(op(here('m',9e4,0),'e',9e4,0,{e:['s'],t:T0}),who(1,9e4),T0),null,'in the centre only');assert.ok(q)
})

test('Kapajev works with one at a time, and the next one goes on from the parts already off',()=>{
  const b=book(),k='k:0,0:0',{x,z}=garage,a=who(1,x,z)
  assert.ok(b.do(op(k,'t',x,z,{c:'traffic:300,0,7',m:0,g:[16]}),a,T0));assert.equal(b.do(op(k,'t',x,z),who(2,x,z),T0+1),null)
  b.do(op(k,'u',x,z,{m:3<<1|1}),a,T0+9e3);b.do(op(k,'f',x,z,{m:3<<1}),a,T0+10e3)
  const r=b.do(op(k,'t',x,z,{c:'traffic:300,0,7',m:6}),who(2,x,z),T0+11e3)
  assert.equal(r.m>>1,3);assert.deepEqual(r.g,[16]);assert.equal(b.do(op(k,'t',x+100,z),who(3,x+100,z),T0),null)
  assert.ok(b.do(op(k,'e',x,z,{e:['p'],t:T0+12e3}),who(2,x,z),T0+12e3));assert.equal(b.do(op(k,'e',x,z,{e:['p'],t:T0+20e3}),who(2,x,z),T0+20e3),null)
  assert.equal(book().do(op(k,'t',0,0),who(1),T0),null)
})

test('the server lets through only such words, made anew, and not too many',()=>{
  const k=here('c'),good={k,o:'t',x:1.23456,z:0,m:2,g:[10,20,0,1],c:'a:1'}
  assert.deepEqual(clean({...good,by:9,ev:[1],uid:'x'}),{k,o:'t',x:1.23,z:0,m:2,g:[10,20,0,1],c:'a:1'})
  assert.deepEqual(clean({o:'near',x:5}),{o:'near'})
  const bad=[null,5,'near',[],{},{o:'t'},{...good,k:'z:0,0:1'},{...good,k:'k:1,0:0'},{...good,o:'x'},{...good,o:'__proto__'},{...good,x:'1'},{...good,x:NaN},{...good,z:2e6},
    {...good,m:256},{...good,m:-1},{...good,m:1.5},{...good,g:[1,2,3,4,5]},{...good,g:['1']},{...good,g:[900,0]},{...good,c:'<b>'},{...good,c:'x'.repeat(61)},
    {...good,o:'e'},{...good,o:'e',e:['h']},{...good,o:'e',e:['h',1,2,3]},{...good,o:'e',e:['h','1',2]},{...good,o:'e',e:['constructor']},{...good,o:'e',e:['s']},{...good,o:'e',e:[['h'],1,2,{}]}]
  for(const m of bad)assert.equal(clean(m),null,JSON.stringify(m))
  const s={};let n=0;for(let i=0;i<400;i++)if(allow(s,i*10))n++
  assert.ok(n>=20&&n<=37,n)
})

test('the book is bounded, however many squares a page names',()=>{
  const b=book();let n=0
  for(let i=0;i<60;i++)for(let j=0;j<60;j++){const x=i*150,z=j*150,k=here('s',x,z);if(b.do(op(k,'e',x,z,{e:['h',0,0],t:T0}),who(1,x,z),T0))n++}
  assert.equal(n,MOST);assert.equal(b.notes.size,MOST);assert.equal(b.near(who(1,300,3000)).length,LIST)
  b.tick(T0+1e6,()=>true);assert.equal(b.notes.size,0)
  assert.ok(JSON.stringify(book().do(to(H[0],'t',1,1,{g:[H[0].x+60.55,H[0].z+80.55,0,-1]}),at(H[0],1),T0)).length<140)
})

test('the relay: those near by hear it, a late one gets what there is, a refusal says how it really is',()=>{
  const sent=[],peers=new Map(),add=(id,x,o)=>{const s={id};peers.set(s,at(H[0],id,x,0,o));return s}
  const one=add(1,0),two=add(2,20),far=add(3,TELL+200),out=add(4,5,{room:'poker'}),w={peers,folk:crowd(),send:(s,m)=>sent.push([[s.id],m]),some:(to,m)=>sent.push([to.map(s=>s.id),m])}
  const say=(s,m,now,c={})=>people.people({people:m},{s,p:peers.get(s),now,c,w}),k=keyAt(H[0]),{x,z}=H[0]
  say(one,{k,o:'t',x,z},T0)
  assert.deepEqual(sent[0][0],[1,2]);assert.equal(sent[0][1].people.by,1)
  say(two,{k,o:'t',x,z},T0+10);assert.deepEqual(sent[1],[[2],{people:w.folk.get(k)}])
  say(one,{k,o:'u',x,z},T0+20);assert.equal(sent.length,2)
  const late=add(5,30);say(late,{o:'near'},T0+30);assert.deepEqual(sent[2],[[5],{people:{list:[w.folk.get(k)]}}])
  say(far,{o:'near'},T0+30);assert.deepEqual(sent[3][1].people.list,[])
  peers.delete(one);peopleTick(w,T0+1000);assert.equal(sent.length,4)
  peopleTick(w,T0+1000+LEFT);assert.deepEqual(sent[4][0],[2,5]);assert.equal(sent[4][1].people.by,0)
  const c={};for(let i=0;i<100;i++)say(two,{o:'near'},T0+30,c);assert.ok(sent.length<25);assert.ok(ASK<TELL/2);assert.ok(out)
  assert.doesNotMatch(readFileSync(new URL('../server/msg/people.mjs',import.meta.url),'utf8'),/w\.room\(|w\.money|Object\.assign\(p/)
})

test('somebody on a player\'s back does not push that player',async()=>{
  const {folk,entryOf}=await import('../public/folk.js'),{Object3D}=await import('three').catch(()=>import('../public/art.js').then(m=>m.T))
  const o=folk(new Object3D(),{name:'Härra Arvo'}),e=entryOf.get(o)
  assert.equal(e.actor.carried,false)
  o.userData.carried=true
  assert.equal(e.actor.carried,true) // jostle.js and movement.js leave him out by it
})
