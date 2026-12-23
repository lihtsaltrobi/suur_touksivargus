// B896, B1942: the city run's rules and the server's keeper.
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/run-rules.js'
import {runKeeper,ghostBook,GAME} from '../server/city-run.mjs'
import {scoreBook} from '../server/scores.mjs'
import {scoresField} from '../server/msg/scores.mjs'
import {cityrun} from '../server/msg/city-run.mjs'
import {SPRINT} from '../public/boost.js'

const T0=1.79e12
// A runner along points at v m/s, a position every 60 ms; side: metres off the line at the hurdles.
function walk(points,v,each,{from=0,off=()=>0}={}){
  let t=from,left=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=R.gap(a,b),dx=(b.x-a.x)/n,dz=(b.z-a.z)/n
    for(let d=left;d<n;d+=v*.06){const q={x:a.x+dx*d,z:a.z+dz*d},o=off(q);t+=60;left=d+v*.06-n;if(each({x:q.x+dz*o,y:5,z:q.z-dx*o},t)===false)return t}
  }
  each({...points.at(-1),y:5},t+=60)
  return t
}
function setup(){
  const ghosts=ghostBook(),scores=scoreBook(),sent=[],said=[]
  const keeper=runKeeper({ghosts,tell:(p,o)=>sent.push([p.name,o]),near:(p,t)=>said.push(t),put:(p,ms,now)=>scores.put(GAME,p.uid,p.name,ms,now)})
  const player=(name,id=1)=>({id,uid:'u'+name,name,room:'city',ride:'',x:R.start.x-2,y:5,z:R.start.z})
  const got=(name,k)=>sent.filter(([n,o])=>n===name&&k in o).map(([,o])=>o[k])
  const run=(p,at,v=6.5,way=0,o={})=>walk(R.pathOf(way),v,(q,t)=>{Object.assign(p,q);keeper.pos(p,at+t)},o)
  return {ghosts,scores,keeper,sent,said,player,got,run}
}

test('one starts ten seconds after joining; who joins gets time to line up, nobody waits longer than 25 s',()=>{
  let h={at:T0+R.waits.first,opened:T0}
  assert.equal(R.joined(h,T0+1000),T0+10e3,'an early one changes nothing')
  assert.ok(R.open(h,T0+6000));h.at=R.joined(h,T0+6000);assert.equal(h.at,T0+14e3)
  for(let t=T0+6000;R.open(h,t);t+=1500)h.at=R.joined(h,t)
  assert.ok(h.at<=T0+25e3)
  assert.equal(R.open(h,h.at-1000),false);assert.equal(R.open(h,h.at+5e3),false,'not in the middle of a run')
  assert.equal(R.open(null,T0),false)
})
test('both ways round pass every gate; the short one is shorter and has more hurdles, the smooth one more drinks',()=>{
  assert.ok(R.lengths[0]>400&&R.lengths[1]<560&&R.lengths[1]-R.lengths[0]>=25)
  const met=[0,1].map(way=>{const r=R.fresh();let a=R.start;walk(R.pathOf(way),6,q=>{R.advance(r,a,q);a=q});assert.equal(r.next,R.gates);assert.equal(r.round,0);return [...r.met.toString(2)].filter(c=>c==='1').length})
  assert.deepEqual(met,[7,2])
  assert.ok(R.drinks.filter(d=>d.way).length>R.drinks.filter(d=>!d.way&&R.course[d.gate].ways.length>1).length)
})
test('a gate counts only in its turn, and a short cut over the lawn passes none',()=>{
  const r=R.fresh();assert.equal(R.advance(r,R.spotsOf(3)[0],R.spotsOf(3)[0]).gate,false)
  r.next=2;const a=R.spotsOf(1)[0],b=R.spotsOf(3)[0]
  assert.equal(R.advance(r,a,b).gate,false,'straight between the two ways of the first fork')
  r.next=7;assert.equal(R.advance(r,R.spotsOf(6)[0],R.spotsOf(8)[0]).gate,false,'and of the second')
})
test('going round a hurdle is noticed and counted once',()=>{
  const h=R.hurdles[0],r=R.fresh();r.next=h.gate
  const at=(d,s)=>({x:h.x+h.dx*d+h.dz*s,z:h.z+h.dz*d-h.dx*s})
  assert.deepEqual(R.advance(r,at(-1,3),at(1,3)).hurdle,{i:0,round:true});assert.equal(r.round,1)
  assert.equal(R.advance(r,at(-1,3),at(1,3)).hurdle,null)
  const q=R.fresh();q.next=h.gate;assert.equal(R.advance(q,at(1,0),at(-1,0)).hurdle,null,'backwards is no crossing')
  assert.deepEqual(R.advance(q,at(-1,1),at(1,1)).hurdle,{i:0,round:false});assert.equal(q.round,0)
})
test('breath: holding Shift all the way is slower than sprinting and jogging in turns',()=>{
  const go=plan=>{const s=R.freshBreath();let d=0,t=0;while(d<R.lengths[0]){const sprint=plan(s);R.breathe(s,.05,{sprint,moving:true});d+=(sprint?SPRINT:4.7)*R.paceOf(s,sprint,0)*.05;t+=.05}return t}
  let rest=false
  const held=go(()=>true),clever=go(s=>{if(s.wind<6)rest=true;if(s.wind>50)rest=false;return !rest})
  assert.ok(clever<held-5,clever+' '+held);assert.ok(held<R.lengths[1]/R.pacer.speed*1.2)
  const s=R.freshBreath();R.breathe(s,100,{sprint:true,moving:true});assert.ok(s.out&&R.paceOf(s,true,0)<1&&R.paceOf(s,false,0)===1)
  R.breathe(s,5,{sprint:false,moving:true});assert.equal(s.out,false);assert.ok(R.paceOf({...s,tail:9},true,5)>1)
})
test('the ghost: small, checked, and it says how far ahead or behind one is',()=>{
  const list=[];walk(R.pathOf(0),7,(q,t)=>{if(!list.length||t-list.at(-1)[0]>=R.trace.every||q.x===R.start.x&&t>3e4)list.push([t,q.x,q.y,q.z])})
  const a=R.pack(list);assert.ok(R.validTrace(a));assert.ok(JSON.stringify(a).length<5000,JSON.stringify(a).length+'')
  const back=R.unpack(a);back.forEach((q,i)=>q.forEach((v,k)=>assert.ok(Math.abs(v-list[i][k])<(k?.06:6))))
  for(const bad of [null,'x',[1,2,3],a.slice(0,30),a.slice(0,-1),a.map((v,i)=>i===41?90000:v),a.map((v,i)=>i===40?-v:v),a.map((v,i)=>i===9?1.5:v),a.slice(0,200)])assert.equal(R.validTrace(bad),false)
  const g=R.ghostOf(back),r=R.fresh();let p=R.start,seen=0,sum=0,shown=2000,was=0
  // The same way two seconds later: two seconds behind, as the page smooths it. Where the way turns sharply at the
  // fourth gate it is up to 0.7 s off for a moment.
  walk(R.pathOf(0),7,(q,t)=>{R.advance(r,p,q);p=q;if(r.next<R.gates&&t>1500){const d=t+2000-g.when(R.progress(r,q));shown+=(d-shown)*Math.min(1,(t-was)*.003);assert.ok(Math.abs(shown-2000)<750,shown+' at '+r.next);sum+=d;seen++}was=t})
  assert.ok(seen>500);assert.ok(Math.abs(sum/seen-2000)<100,sum/seen+'');assert.equal(R.gapText(-1430),'−1,4 s');assert.equal(R.gapText(2000),'+2,0 s')
  const pace=R.pacerTrace(),w=R.ghostOf(pace);assert.ok(Math.abs(w.time-R.lengths[1]/R.pacer.speed*1000)<400);assert.ok(pace.some(q=>q[2]>.8),'the pace runner jumps too');assert.ok(w.when(R.total)>w.when(200))
})
test('a whole run: the server starts, times and records it, and its trace is the next one\'s opponent',()=>{
  const {keeper,ghosts,scores,player,got,run,said}=setup(),a=player('Anu')
  keeper.join(a,T0);assert.equal(got('Anu','ghost')[0],null,'no record yet: the pace runner');assert.equal(said.length,1)
  const at=got('Anu','heat')[0].at;assert.equal(at,T0+10e3);keeper.pos(a,at-100)
  const t=run(a,at),d=got('Anu','done')[0];assert.ok(Math.abs(d.time-t)<900,d.time+' '+t);assert.equal(d.first,true);assert.equal(d.record,null);assert.equal(d.place,1)
  assert.equal(scores.view(GAME,'uAnu').mine.value,d.time);assert.equal(ghosts.best.name,'Anu');assert.equal(ghosts.best.time,d.time);assert.ok(R.validTrace(ghosts.best.trace))
  const b=player('Bert',2),T1=T0+3e5;keeper.join(b,T1,99e3);const g=got('Bert','ghost')[0];assert.equal(g.name,'Anu');assert.equal(g.own,false)
  keeper.pos(b,T1+9900);run(b,T1+10e3,5.5);const e=got('Bert','done')[0]
  assert.equal(e.best,99e3);assert.deepEqual(e.record,{name:'Anu',time:d.time});assert.equal(e.first,false);assert.equal(e.rank,2);assert.equal(ghosts.best.name,'Anu')
  keeper.tick(T1+2e5);assert.equal(keeper.heats.size,0)
})
test('hurdles left aside cost two seconds each on the server\'s clock too, and such a run is no ghost',()=>{
  const {keeper,ghosts,player,got,run}=setup(),a=player('Anu');keeper.join(a,T0);keeper.pos(a,T0+9900)
  const h=R.hurdles[0],t=run(a,T0+10e3,6.5,1,{off:q=>R.gap(q,h)<3?3:0}),d=got('Anu','done')[0]
  assert.equal(d.round,1);assert.ok(Math.abs(d.time-t-2000)<900);assert.equal(ghosts.best,null)
})
test('two at once: one start, each a time of their own; who comes in the middle gets a start soon',()=>{
  const {keeper,player,got}=setup(),a=player('Anu',1),b=player('Bert',2),c=player('Cil',3)
  keeper.join(a,T0);keeper.join(b,T0+5000);assert.equal(got('Anu','heat').at(-1).at,T0+13e3);assert.equal(got('Bert','heat').at(-1).runners.length,2);assert.equal(keeper.heats.size,1)
  keeper.pos(a,T0+12900);keeper.pos(b,T0+12900)
  const at=T0+13e3,A=[],B=[];walk(R.pathOf(0),7,(q,t)=>A.push([t,a,q]));walk(R.pathOf(1),6,(q,t)=>B.push([t,b,q]))
  let late=false
  for(const [t,p,q] of [...A,...B].sort((x,y)=>x[0]-y[0])){Object.assign(p,q);keeper.pos(p,at+t);if(!late&&t>20e3){late=true;keeper.join(c,at+t);assert.equal(got('Cil','heat').at(-1).at,at+t+10e3);assert.equal(keeper.heats.size,2)}}
  assert.equal(got('Anu','done')[0].place,1);assert.equal(got('Bert','done')[0].place,2);assert.equal(got('Bert','done')[0].of,2);assert.ok(got('Bert','done')[0].time>got('Anu','done')[0].time)
})
test('cheating: a leap, a run too fast, a ride, a wrong place and a sent time bring nothing',()=>{
  const {keeper,scores,player,got,run,ghosts}=setup()
  const a=player('Anu');keeper.join(a,T0);keeper.pos(a,T0+9900);keeper.pos(a,T0+10050);Object.assign(a,R.spotsOf(4)[0]);keeper.pos(a,T0+10110);assert.match(got('Anu','out')[0],/hüppasid/)
  const b=player('Bert',2);keeper.join(b,T0);keeper.pos(b,T0+9900);run(b,T0+10e3,13);assert.match(got('Bert','out')[0],/kiiresti/)
  const c=player('Cil',3);keeper.join(c,T0);keeper.pos(c,T0+9900);c.ride='Bolt';keeper.pos(c,T0+11e3);assert.match(got('Cil','out')[0],/jalgsi/)
  const d=player('Dan',4);d.x+=60;keeper.join(d,T0);assert.ok(got('Dan','error')[0]);assert.equal(keeper.of(d),null)
  // Ahead of the line at the signal nothing counts until one has been behind it.
  const e=player('Eha',5);keeper.join(e,T0+5e5);e.x=R.start.x+8;keeper.pos(e,T0+5e5+9900);keeper.pos(e,T0+5e5+10100);assert.equal(keeper.of(e).began,false)
  assert.deepEqual(scores.view(GAME).top,[]);assert.equal(ghosts.best,null)
  // The page's own put for this game is refused, a wrong packet does nothing.
  const sent=[],w={scores,send:(s,o)=>sent.push(o),all:()=>{},runs:keeper};scoresField.scores({scores:{put:{game:GAME,value:20000}}},{s:1,p:{uid:'x',name:'X'},now:5e6,c:{},w})
  assert.ok(sent[0].scores.error);assert.deepEqual(scores.view(GAME).top,[])
  for(const m of [{join:'yes'},{time:5},null,7,{done:{time:1}}])cityrun.cityrun({cityrun:m},{p:player('Fin',6),now:9e6,c:{},w});assert.equal(got('Fin','heat').length,0)
})
test('leaving frees the place, an old run ends by itself, and a broken stored ghost is no ghost',()=>{
  const {keeper,player,got}=setup(),a=player('Anu'),b=player('Bert',2)
  keeper.join(a,T0);keeper.join(b,T0+500);keeper.leave(b);assert.equal(got('Anu','heat').at(-1).runners.find(r=>r.id===2).out,true);assert.equal(R.ranking(got('Anu','heat').at(-1).runners).length,1)
  keeper.pos(a,T0+9900);keeper.tick(T0+10e3+R.slowest+1);assert.ok(got('Anu','out').length);assert.equal(keeper.heats.size,0)
  assert.equal(ghostBook().keep('u','U',50e3,[1,2,3],1),false)
})
test('times and the order of a start',()=>{
  assert.equal(R.timeText(72340),'1:12,3');assert.equal(R.timeText(59960),'1:00,0')
  assert.deepEqual(R.ranking([{id:1,next:3},{id:2,next:10,time:70e3},{id:3,next:5},{id:4,next:10,time:66e3},{id:5,next:9,out:true}]).map(q=>q.id),[4,2,3,1])
})

test('only lying down now stops the breath: p.fall is the time of the last fall and stays',()=>{
  assert.doesNotMatch(readFileSync(new URL('../public/run.js',import.meta.url),'utf8'),/p\.fall/)
  assert.match(readFileSync(new URL('../public/city-run.js',import.meta.url),'utf8'),/lying:\(\)=>down\(\)/)
})
