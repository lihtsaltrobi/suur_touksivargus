// B2212: the wrecks in the bay and what is found in them (wreck-rules.js), the sonar (sonar-rules.js), the places aboard a submarine
// (sub-crew-rules.js) and what the server lets a crew do (server/msg/wrecks.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../public/wreck-rules.js'
import * as S from '../public/sonar-rules.js'
import * as C from '../public/sub-crew-rules.js'
import * as N from '../public/nature-rules.js'
import {depthAt,clear,offshore,inside,things,cell} from '../public/deep-rules.js'
import {subs,room,divable,plumb,fresh,under,ahead,covers,dent} from '../public/sub-rules.js'
import {natureBook,natureDesk} from '../server/nature.mjs'
import {wrecksField,crewOf} from '../server/msg/wrecks.mjs'
import {plan,find} from '../public/wreck-art.js'

const {wrecks,ids}=W
test('a handful of wrecks, each its own, all in reach of the smallest submarine',()=>{
  assert.ok(ids.length>=5&&ids.length<=8);assert.equal(new Set(ids.map(id=>wrecks[id].find.name)).size,ids.length)
  for(const id of ids){
    const w=wrecks[id];assert.ok(inside(w.x,w.z)&&offshore(w.x,w.z)>150,id)
    assert.ok(Math.abs(depthAt(w.x,w.z)-w.floor)<.3,id+' lies as deep as the server believes: '+depthAt(w.x,w.z))
    assert.ok(Math.abs(depthAt(w.find.x,w.find.z)-w.floor)<.3,id)
    const d=room('vaatleja',clear(w.find.x,w.find.z));assert.ok(d>=w.floor-14&&w.floor-d-w.find.up<C.grab.wire,id+': the wire reaches from '+d)
    assert.ok(divable('vaatleja',clear(w.x,w.z)),id)
    for(const o of ids)if(o!==id)assert.ok(Math.hypot(w.x-wrecks[o].x,w.z-wrecks[o].z)>700,id+' '+o)
  }
  // The nearest is a short trip from the harbour at Lennusadam, none is half an hour away.
  const far=ids.map(id=>Math.hypot(wrecks[id].x-23,wrecks[id].z+1619)).sort((a,b)=>a-b);assert.ok(far[0]<1300&&far.at(-1)/subs.vaatleja.speed<600,far)
})
test('the ground under a wreck is even and goes over into the floor without a step; nothing grows inside',()=>{
  for(const id of ids){
    const w=wrecks[id];let was=depthAt(w.x,w.z)
    for(let d=0;d<w.r+W.shelf+20;d+=.5){const q=depthAt(w.x+d,w.z);assert.ok(Math.abs(q-was)<.75,id+' '+d);was=q}
    const i=Math.floor(w.x/cell),j=Math.floor(w.z/cell);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const t of things(a,b))assert.equal(W.rise(t.x,t.z),0)
    const [x,z]=W.outOf(w,1.5,-3),[u,v]=W.into(w,x,z);assert.ok(Math.abs(u-1.5)<1e-9&&Math.abs(v+3)<1e-9)
    assert.ok(w.blocks.some(([a,b])=>b>a)&&w.blocks.every(q=>q[3]<w.floor-10))
  }
})
test('each wreck and each find can be made, in parts, and is no heavier than a piece of the floor',()=>{
  for(const id of ids){
    const p=plan(id);let n=1,was=0;while(p.step()){n++;assert.ok(p.size-was<5200,id);was=p.size}
    assert.equal(n,p.parts);assert.ok(p.size>1500&&p.size<17000,id+' '+p.size)
    const g=p.mesh(null).geometry;g.computeBoundingBox();const b=g.boundingBox,w=wrecks[id]
    assert.ok(![...g.attributes.position.array].some(Number.isNaN)&&b.max.z-b.min.z>w.long*.8&&b.max.z-b.min.z<w.long*1.5&&b.max.y<w.floor-8,id)
    const f=find(id,null).geometry;f.computeBoundingBox();assert.ok(f.boundingBox.max.y<1.5&&f.boundingBox.max.y>.4,id)
  }
})

// ---- The sonar.
test('the later and the fainter, the farther; nothing beyond its reach or behind its back',()=>{
  const at=d=>[{x:0,z:-d,big:1}],one=(d,way=0,o={})=>S.echoes({x:0,z:0,way,reach:600,things:at(d),...o})[0]
  let last=2,late=0,hz=9e3;for(const d of [40,120,250,400,580]){const e=one(d),t=S.tone(e);assert.ok(e.level<last&&t.after>late&&t.hz<=hz,d);last=e.level;late=t.after;hz=t.hz}
  assert.ok(Math.abs(S.delay(300)-1)<1e-9);assert.equal(one(640),undefined);assert.equal(one(200,Math.PI),undefined);assert.equal(one(200,.7),undefined)
  assert.ok(S.period(600)>S.delay(600),'all echoes are in before the next ping')
  // Turned to it from either side it grows: that is how one finds the direction.
  const by=[-.3,-.2,-.1,0,.1,.2,.3].map(a=>one(200,a)?.level||0);assert.ok(by[3]>by[2]&&by[2]>by[1]&&by[1]>by[0]);assert.ok(Math.abs(by[2]-by[4])<1e-9)
  // The world's heading is a boat's: 0 looks along −z, a quarter turn to the left along −x.
  assert.ok(S.echoes({x:0,z:0,way:Math.PI/2,reach:600,things:[{x:-100,z:0,big:1}]}).length===1)
})
test('it does not say what it is: noise hides, fish are dull, a big one is louder than a small one',()=>{
  const hear=o=>S.echoes({x:0,z:0,way:0,reach:600,...o});
  const q={things:[{x:0,z:-420,big:.5}]};assert.ok(hear(q).length);assert.equal(hear({...q,noise:S.noiseOf(1,20)}).length,0,'at full speed the far one is lost')
  assert.ok(S.noiseOf(0,20)===0&&S.noiseOf(0,0)>0&&S.noiseOf(9,0)<=.8)
  const [fish,wreck]=[S.tone(hear({things:[{x:0,z:-100,big:.34,soft:true}]})[0]),S.tone(hear({things:[{x:0,z:-100,big:.75}]})[0])]
  assert.ok(!fish.clean&&wreck.clean&&fish.hz<wreck.hz&&fish.long>wreck.long&&fish.loud<wreck.loud)
  for(const e of hear({things:[{x:0,z:-100,big:1}]}))assert.deepEqual(Object.keys(e).sort(),['d','kind','level','x','z'],'no name comes back')
  const bank=hear({floor:(x,z)=>z<-200?12:30});assert.equal(bank.length,1);assert.ok(bank[0].kind==='bank'&&Math.abs(bank[0].d-200)<45&&bank[0].level<=.45);assert.equal(hear({floor:()=>30}).length,0)
})
test('every wreck can be heard from where a hint sends one, by turning round once or twice',()=>{
  for(const id of ids){
    const w=wrecks[id];let heard=0
    for(let k=0;k<30;k++){const way=k/30*2*Math.PI,e=S.echoes({x:w.x+260,z:w.z+190,way,reach:600,things:[{x:w.x,z:w.z,big:w.big}],floor:depthAt}).filter(q=>q.kind==='hard');if(e.length){heard++;assert.ok(Math.abs(e[0].d-Math.hypot(260,190))<1)}}
    assert.ok(heard>=2&&heard<=8,id+' '+heard)
  }
})
test('a call to the captain: a side and a round distance, nothing else gets through',()=>{
  assert.equal(S.inWords(0,184),'otse ees, umbes 200 m');assert.equal(S.inWords(Math.PI/4,42),'paremal ees, umbes 40 m');assert.equal(S.side(-Math.PI/2),'vasakul');assert.equal(S.side(Math.PI),'taga')
  assert.deepEqual(S.validCall({b:.5,r:120.4,x:'<b>'}),{b:.5,r:120});for(const o of [null,{b:NaN,r:1},{b:0,r:-1},{b:0,r:9e9},{b:'0',r:5}])assert.equal(S.validCall(o),null)
})

// ---- The places aboard.
test('R goes round the places, the window and the grab only below',()=>{
  assert.deepEqual([C.nextPost(''),C.nextPost('sonar'),C.nextPost('grab'),C.nextPost('lamp')],['sonar','grab','','sonar'])
  assert.ok(C.open('sonar','vaatleja',0)&&!C.open('grab','vaatleja',1)&&!C.open('lamp','vaatleja',1)&&C.open('lamp','vaatleja',4))
})
test('the lamp has in its light what it is held on',()=>{
  const l={x:0,y:-10,z:0},way={x:0,y:-Math.SQRT1_2,z:-Math.SQRT1_2};assert.ok(C.lights(l,way,{x:0,y:-18,z:-8})&&!C.lights(l,way,{x:0,y:-10,z:-8})&&!C.lights(l,way,{x:0,y:-50,z:-40}))
  assert.deepEqual(C.aimed(9,-9),{a:C.lampReach.a,b:C.lampReach.b[0]})
})
test('the grab goes down, shuts and comes up by itself; it catches near, and not from a boat that moves',()=>{
  const run=(o={})=>{const g=C.fresh(),said=[];C.work(g,{go:true,floor:7},.05);for(let t=0;t<14;t+=.05){const q=C.work(g,{floor:7,...o},.05);if(q)said.push([q,Math.round(g.down*10)/10])}return said}
  assert.deepEqual(run().map(q=>q[0]),['shut','up']);assert.equal(run()[0][1],7);assert.deepEqual(run({going:2}).map(q=>q[0]),['swung','up']);assert.equal(run({floor:99})[0][1],C.grab.wire)
  const g=C.fresh();for(let t=0;t<9;t+=.05)C.work(g,{way:{u:1,v:1}},.05);assert.deepEqual([g.u,g.v],[C.grab.side,C.grab.ahead[1]])
  assert.ok(C.catches({x:0,z:0},{x:.8,z:.3})&&!C.catches({x:0,z:0},{x:1,z:.9}))
})
test('what a page tells of its place is cut to what can be; the berth over a reload too',()=>{
  const lamp={a:.5,b:-.4},claw={...C.fresh(),u:1,v:3,down:4,state:'up',held:'muret'}
  assert.deepEqual(C.validPost(C.pack('lamp',{lamp}),'vaatleja'),{k:'lamp',a:.5,b:-.4});assert.deepEqual(C.validPost(C.pack('grab',{claw}),'aknalaev'),{k:'grab',a:1,b:3,c:4,s:1,h:'muret'});assert.deepEqual(C.validPost({k:'sonar',z:1},'kuldkala'),{k:'sonar'});assert.equal(C.pack(''),undefined)
  for(const [o,t] of [[{k:'sonar'},'kala'],[{k:'toString'},'vaatleja'],[{k:'lamp',a:NaN,b:0},'vaatleja'],[{k:'grab',a:0,b:1},'vaatleja'],[null,'vaatleja'],[{k:'sonar'},undefined]])assert.equal(C.validPost(o,t),undefined)
  assert.deepEqual(C.validPost({k:'grab',a:99,b:99,c:99,h:'<i>'},'vaatleja'),{k:'grab',a:C.grab.side,b:C.grab.ahead[1],c:C.grab.wire})
  const b={type:'aknalaev',key:'abcdef123456',at:2,post:'sonar'};assert.deepEqual(C.validBerth({...b,x:1}),b);for(const o of [null,{...b,type:'jaht'},{...b,key:'x'},{...b,at:0},{...b,at:7}])assert.equal(C.validBerth(o),null)
})
test('a ship that comes over a submarine just under the surface pushes it down in time, not at once',()=>{
  const type='vaatleja',s=fresh(type);s.depth=under(type)+.3;let was=s.depth
  for(let t=0;t<8;t+=.05){plumb(type,s,{floor:30,roof:ahead.ship},.05);assert.ok(s.depth-was<.2&&s.depth>=was-1e-9);was=s.depth}
  assert.ok(s.depth>=ahead.ship-.01);for(let t=0;t<9;t+=.05)plumb(type,s,{up:1,floor:30,roof:ahead.ship},.05);assert.ok(s.depth>=ahead.ship-.01,'and it stays there')
  for(let t=0;t<30;t+=.05)plumb(type,s,{up:1,floor:30},.05);assert.equal(s.depth,0,'up when it is gone')
  const ferry={x:0,z:0,a:Math.PI/2,beam:30,length:200};assert.ok(covers(ferry,90,0,7)&&!covers(ferry,0,60,7)&&covers({...ferry,a:0},0,90,7))
})

// ---- The server.
const till=()=>{const had=new Set();return {fee:()=>({money:1}),once:(uid,key,n)=>{if(had.has(uid+key))return {n,again:true};had.add(uid+key);return {n,state:{money:n}}}}}
function crewed(){
  const w0=wrecks.jonnakas,sent=[],s1={},s2={},s3={},store=natureBook()
  const captain={id:1,uid:'a',name:'Mari',room:'city',boat:'vaatleja',sub:{d:12,p:0},x:w0.find.x,z:w0.find.z+8},mate={id:2,uid:'b',name:'Juri',room:'city',seat:{with:1,at:1},x:captain.x,z:captain.z},away={id:3,uid:'c',name:'Kati',room:'city',x:captain.x,z:captain.z}
  const w={nature:natureDesk({store,here:()=>({season:'summer',h:12}),money:till()}),peers:new Map([[s1,captain],[s2,mate],[s3,away]]),send:(s,m)=>sent.push([s===s1?1:s===s2?2:3,m]),money:{state:()=>null}}
  const cs={1:{},2:{},3:{}};let now=1e6
  const say=(who,o,after=500)=>{now+=after;sent.length=0;const p=[captain,mate,away][who-1];wrecksField.wreck({wreck:o},{s:[s1,s2,s3][who-1],p,now,c:cs[who],w});return sent.filter(q=>q[1].wreck)}
  return {w,captain,mate,away,say,sent,store}
}
test('two find together: one lights it, the other lifts it, both have it, once',()=>{
  const {say,w,mate,captain,sent,store}=crewed()
  assert.equal(crewOf(w,mate).boat,captain);assert.equal(crewOf(w,captain).all.length,2)
  assert.match(say(1,{o:'take',id:'jonnakas'})[0][1].wreck.error,/lambiga/)
  assert.deepEqual(say(2,{o:'light',id:'jonnakas'}).map(q=>[q[0],q[1].wreck.lit]),[[1,'jonnakas'],[2,'jonnakas']])
  assert.match(say(1,{o:'take',id:'jonnakas'})[0][1].wreck.error,/laskub/,'not in the same breath')
  const got=say(2,{o:'take',id:'jonnakas'},4000);assert.deepEqual(got.filter(q=>q[1].wreck.got).map(q=>[q[0],q[1].wreck.pay]),[[1,15],[2,15]]);assert.ok(sent.some(q=>q[1].nature?.saw?.kind==='jonnakas'))
  assert.equal(store.view('b','wreck').seen.jonnakas.n,1)
  say(1,{o:'light',id:'jonnakas'});const again=say(1,{o:'take',id:'jonnakas'},4000);assert.match(again[0][1].wreck.error,/juba/);assert.equal(store.view('a','wreck').seen.jonnakas.n,1);assert.ok(!sent.some(q=>q[1].nature))
})
test('one who comes later gets theirs too; who has it gets no more money',()=>{
  const {say,w,store,mate}=crewed();mate.seat=undefined;say(1,{o:'light',id:'jonnakas'});assert.equal(say(1,{o:'take',id:'jonnakas'},4000).length,1);assert.deepEqual(store.view('b','wreck').seen,{})
  mate.seat={with:1,at:1};say(1,{o:'light',id:'jonnakas'});const r=say(1,{o:'take',id:'jonnakas'},4000);assert.deepEqual(r.filter(q=>q[1].wreck.got).map(q=>q[0]),[2]);assert.equal(w.nature.view(mate,'wreck').seen.jonnakas.n,1)
})
test('what the server refuses',()=>{
  const {say,captain,away}=crewed(),why=(o,who=1,after=4000)=>say(who,o,after)[0]?.[1].wreck.error||''
  assert.match(why({o:'light',id:'jonnakas'},3),/allveelaeva/,'beside the boat is not aboard');assert.match(why({o:'light',id:'constructor'}),/pole/);assert.match(why({o:'light',id:5}),/pole/);assert.match(why({o:'light',id:'leena'}),/kaugel/)
  captain.x+=2000;assert.match(why({o:'light',id:'jonnakas'}),/kaugel/);captain.x-=2000
  say(1,{o:'light',id:'jonnakas'});captain.sub.d=.4;assert.match(why({o:'take',id:'jonnakas'}),/ei ulatu/);captain.sub.d=12;captain.x+=30;assert.match(why({o:'take',id:'jonnakas'}),/kaugel/);captain.x-=30
  captain.sub=undefined;assert.match(why({o:'take',id:'jonnakas'}),/allveelaeva/);captain.sub={d:12,p:0};captain.uid=undefined;assert.equal(why({o:'take',id:'jonnakas'}),'');captain.uid='a'
  for(const o of [null,7,'x',{o:'nope',id:'jonnakas'},{}])assert.equal(say(1,o).length,0)
  let many=0;for(let i=0;i<40;i++)many+=say(3,{o:'light',id:'jonnakas'},1).length;assert.ok(many<8,'a flood is not answered');void away
})
test('the sonar tells the captain, and only the captain\'s own crew can',()=>{
  const {say,sent}=crewed();assert.deepEqual(say(2,{o:'call',b:.8,r:140}),[[1,{wreck:{call:{b:.8,r:140},by:2}}]]);assert.equal(say(1,{o:'call',b:0,r:10}).length,0);assert.equal(say(3,{o:'call',b:0,r:10}).length,0);assert.equal(say(2,{o:'call',b:0,r:-4}).length,0);void sent
})
test('the book of wrecks: its hints lead to the place, its steps can be reached',()=>{
  const b=N.books.wreck;assert.equal(N.total('wreck'),ids.length);let was=0;for(const [n,pay] of N.steps('wreck')){assert.ok(n>was&&n<=ids.length&&pay>0);was=n}assert.equal(was,ids.length)
  for(const id of ids){const t=N.hintText('wreck',id);assert.ok(t.length<200&&t.includes(wrecks[id].floor+' m')&&!t.includes(wrecks[id].find.name),t);assert.ok(b.rules.kinds[id].pay>=10&&b.rules.kinds[id].pay<=30)}
  assert.equal(b.rules.placeOf('jonnakas@laht'),null,'a page cannot say it saw one')
})
test('the lamp lights what it falls on alike from near and from far',()=>{
  const lit=(d,s)=>s/(1+d*d*.005)*Math.exp(-d/34);for(const h of [2,4,8,14])for(const b of [-1,-.6,-.4]){const d=h/Math.sin(-b),v=lit(d,C.lampPower(h,b));assert.ok(d>28||v>.9&&v<1.2,[h,b,v].join())}
  assert.equal(C.lampPower(20,.2),10);assert.equal(C.lampPower(20,-.1,7),7)
})
test('a hard run at the shore dents the hull, more so under water, and in the end it sinks; a touch does nothing',()=>{
  assert.equal(dent(3.9,9),0);assert.ok(dent(8,9)>dent(8,0)&&dent(8,0)>0);for(const t of Object.keys(subs)){const n=Math.ceil(3/dent(subs[t].speed,0));assert.ok(n>=3&&n<=16,t+' '+n)}
})
