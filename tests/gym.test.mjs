import test from 'node:test'
import assert from 'node:assert/strict'
import {spot} from '../public/venues.js'
import {frames,local} from '../public/balta.js'
import {appearance,brawn,kits,BRAWN,FULL} from '../public/appearance.js'
import {manifest} from '../public/plugins/gym/index.js'
import * as T from '../public/plugins/gym/train.js'
import {lines,people,talker} from '../public/plugins/gym/talk.js'
import {gymKeeper,READY} from '../server/gym.mjs'
import {gymField} from '../server/msg/gym.mjs'
import {scoreBook} from '../server/scores.mjs'
import {scoresField} from '../server/msg/scores.mjs'
import {fair} from '../public/scores-rules.js'

test('the gym stands just past the station end of Balti Jaama Turg',()=>{
  const {x,z}=spot(manifest.at),[u,v]=local(frames.turg,x,z)
  // The hall runs to u = 76 towards the station; the marker is a few metres beyond, on the Kopli half.
  assert.ok(u>76&&u<95&&v<0&&v>-36,u+' '+v)
})
const K=T.keys
// Plays a set with a steady hand; miss: every so manieth try goes wrong.
function play(i,level,seed,miss=0){
  const s=T.start(i,level,seed),q=s.plan;let n=0
  const bad=()=>miss&&++n%miss===0
  if(s.kind==='lift')while(!s.over){T.advance(s,Math.max(s.n+1,s.free+5));if(s.over)break;const long=(1+q.low)/2/q.reps[s.p]*(bad()?.5:1);T.input(s,K.fDown);T.advance(s,s.n+Math.round(long));T.input(s,K.fUp)}
  else if(s.kind==='balance'){let way=0;while(!s.over){T.advance(s,s.n+3);if(s.over)break;const x=s.x+s.v*.35,to=x>.05?-1:x<-.05?1:0;if(to===way)continue;if(way)T.input(s,way<0?K.aUp:K.dUp);if(to)T.input(s,to<0?K.aDown:K.dDown);way=to}}
  else{for(const o of q.notes){T.advance(s,o.t+(bad()?q.window+2:0));if(s.over)break;T.input(s,o.side===1?K.aDown:o.side===2?K.dDown:K.fDown)}T.advance(s,1e4)}
  return s
}
const each=f=>T.machines.forEach((m,i)=>f(i,m))
test('B1940 a clean set passes at every machine and the server, given the keys, finds the same',()=>{
  each((i,m)=>{for(const level of [0,3,6])for(const seed of [1,77,123456]){
    const s=play(i,level,seed),r=T.result(s)
    assert.ok(r.pass&&r.accuracy>=(m.kind==='balance'&&level===6?60:80),m.id+' '+level+' '+JSON.stringify(r))
    assert.deepEqual(T.replay(i,level,seed,s.ev),r,m.id);assert.ok(s.ev.length<600)
  }})
})
test('B1940 sloppy work does not count: under half, nothing at all or blind mashing fails',()=>{
  assert.equal(T.PASS,50)
  const third=play(1,0,5,3);assert.equal(T.result(third).accuracy,67);assert.equal(T.result(third).pass,true)
  const half=T.start(1,0,5);half.over=true;half.good=2;half.bad=3;assert.deepEqual([T.result(half).accuracy,T.result(half).pass],[40,false]);half.good=3;assert.equal(T.result(half).pass,true)
  each((i,m)=>{
    const s=T.advance(T.start(i,0,9),1e4);assert.ok(s.over);assert.equal(T.result(s).pass,false,m.id)
    for(const level of [0,8,19])for(const gap of [7,17,30]){const q=T.start(i,level,gap);let n=0;while(!q.over){T.advance(q,q.n+gap);if(q.over)break;const k=m.kind==='lift'||m.kind==='beat'?K.fDown:n++%2?K.aDown:K.dDown;T.input(q,k);T.advance(q,q.n+3);T.input(q,k+1)}assert.equal(T.result(q).pass,false,[m.id,level,gap]+'')}
  })
})
test('B1940 the machines ask for different things',()=>{
  assert.equal(new Set(T.machines.map(m=>m.kind)).size,4)
  // The bar: short, good, dropped, waited too long.
  const s=T.start(1,0,3),r=s.plan.reps;T.advance(s,10);T.input(s,K.fDown);T.advance(s,10+Math.round(.9/r[0]));assert.equal(T.input(s,K.fUp),'good')
  T.advance(s,s.free);T.input(s,K.fDown);T.advance(s,s.n+Math.round(.4/r[1]));assert.equal(T.input(s,K.fUp),'short')
  T.advance(s,s.free);T.input(s,K.fDown);T.advance(s,s.n+Math.ceil(1/r[2])+1);assert.equal(s.last,'drop');T.advance(s,s.free+260);assert.equal(s.last,'late')
  // Keys kept from one set seldom do for the next; on the belt, whose steps come nearly evenly, luck helps now and then.
  each((i,m)=>{let same=0;for(let q=0;q<60;q++){const r=T.replay(i,5,1000+q,play(i,5,q).ev);if(r?.pass)same++}assert.ok(same<=(m.kind==='beat'?15:9),m.id+' '+same)})
  // Two hands: the wrong one does not lift. The belt: only near the step, once a step.
  const h=T.start(2,0,3),o=h.plan.notes[0];T.advance(h,o.t);assert.equal(T.input(h,o.side===1?K.dDown:K.aDown),'hand')
  const b=T.start(3,0,3);T.advance(b,b.plan.notes[0].t);assert.equal(T.input(b,K.fDown),'good');assert.equal(T.input(b,K.fDown),'miss')
  // The bar on the shoulders tips over when nobody holds it, and that ends the set.
  const t=T.advance(T.start(0,0,3),1e4);assert.ok(t.fell&&t.n<900)
})
test('B1940 every clean set is heavier and faster',()=>{
  each((i,m)=>{
    for(let level=1;level<T.LEVELS;level++){assert.ok(T.load(i,level)>T.load(i,level-1));assert.ok(T.tempo(level)>T.tempo(level-1))
      assert.ok(fair(m.game,T.worth(i,level,100))&&fair(m.game,T.worth(i,0,50)),m.id+' '+level)}
    for(let level=1;level<9;level++)for(const seed of [4,55,902])assert.ok(play(i,level,seed).n<play(i,level-1,seed+7).n,m.id+' '+level)
    assert.ok(play(i,5,4).n<play(i,0,4).n*.85,m.id)
  })
  // One set is no quicker a training than the 15 s it took before, with the countdown and the choice.
  each(i=>assert.ok(play(i,0,8).n*T.STEP+READY>11000))
})
const T0=1e6
function hall(){
  const book=scoreBook(),said=[],players=[],who=(name,room='gym')=>{const p={name,uid:'u'+name,room};players.push(p);return p}
  let seed=0
  const keeper=gymKeeper({seed:()=>++seed,tell:(p,o)=>said.push([p.name,o]),put:(p,g,v,now)=>p.uid?book.put(g,p.uid,p.name,v,now):{},view:(p,g)=>book.view(g,p.uid),others:p=>players.filter(q=>q!==p&&q.room==='gym')})
  const got=(name,k)=>said.filter(([n,o])=>n===name&&k in o).map(([,o])=>o[k])
  // Plays the set the server last asked for; returns the time it ended.
  const lift=(p,now,miss,play_=play)=>{const q=got(p.name,'set').at(-1),s=play_(q.i,q.level,q.seed,miss),end=now+READY+s.n*T.STEP+40;keeper.done(p,q.id,s.ev,end);return end}
  return {book,keeper,said,got,who,lift,players}
}
test('B1940 a series on the server: set after set, racked by choice, on the board with the people told',()=>{
  const {keeper,who,got,lift,book}=hall(),a=who('Anu'),b=who('Bo'),far=who('Cy','city')
  keeper.begin(a,1,T0);let now=lift(a,T0)
  assert.equal(got('Anu','judged')[0].pass,true);const id=got('Anu','set')[0].id;keeper.more(a,id,now)
  assert.equal(got('Anu','set')[1].level,1);now=lift(a,now);keeper.rack(a,got('Anu','set')[1].id,now)
  const r=got('Anu','racked')[0];assert.deepEqual([r.level,r.first,r.record,r.before],[1,true,true,null]);assert.equal(Math.floor(r.value),50)
  assert.equal(Math.floor(book.view('gym-bench','uAnu').mine.value),50);assert.equal(got('Bo','cheer')[0].name,'Anu');assert.equal(got('Cy','cheer').length,0)
  assert.equal(got('Bo','boards').at(-1).at(1).top.name,'Anu');assert.equal(keeper.of(a),null);void far;void b
  // A failed heavier set takes the lighter one along: that is the risk.
  keeper.begin(b,1,now);const first=lift(b,now);keeper.more(b,got('Bo','set')[0].id,first);const q=got('Bo','set')[1];keeper.done(b,q.id,[],first+READY+17060)
  assert.equal(got('Bo','judged')[1].pass,false);keeper.rack(b,q.id,first+30000);assert.equal(got('Bo','racked').length,0);assert.equal(book.view('gym-bench','uBo').mine,null)
})
test('B1940 forged results do not get on the board',()=>{
  const {keeper,who,got,book}=hall(),a=who('Anu'),none=()=>assert.equal(book.view('gym-run','uAnu').mine,null)
  keeper.begin(a,3,T0);const q=got('Anu','set')[0],s=play(3,0,q.seed)
  keeper.rack(a,q.id,T0+1);none();keeper.more(a,q.id,T0+1);assert.equal(got('Anu','set').length,1,'no choice before a clean set')
  keeper.done(a,q.id,s.ev,T0+3000);assert.equal(got('Anu','judged')[0].no,true,'sooner than it can be run');assert.equal(keeper.of(a),null)
  keeper.begin(a,3,T0);const w=got('Anu','set').at(-1);keeper.done(a,q.id,s.ev,T0+15000);assert.equal(got('Anu','judged').length,1,'an old set');keeper.leave(a,T0)
  keeper.begin(a,3,T0);keeper.done(a,got('Anu','set').at(-1).id,[],T0+READY+13000);assert.equal(got('Anu','judged').at(-1).pass,false,'no keys at all');none();void w
  keeper.begin(a,3,T0);const z=got('Anu','set').at(-1);keeper.done(a,z.id,play(3,0,z.seed).ev,T0+60000);assert.equal(got('Anu','judged').at(-1).no,true,'worked out at leisure')
  for(const bad of [null,'x',{},[1],[5,1,4,1],[1,9],[1.5,1],[-1,1],Array(700).fill(1),[7000,1]])assert.equal(T.replay(3,0,1,bad),null,JSON.stringify(bad)?.slice(0,40))
  keeper.begin(a,'1',T0);keeper.begin(a,9,T0);keeper.begin(a,-1,T0)
  const out=who('Uku','city');keeper.begin(out,1,T0);assert.equal(got('Uku','set').length,0)
  // The page's own word on these boards is refused.
  const told=[];scoresField.scores({scores:{put:{game:'gym-run',value:27}}},{s:1,p:a,now:T0,c:{},w:{scores:book,send:(s,o)=>told.push(o)}});assert.ok(told[0].scores.error);none()
})
test('B1940 two players at neighbouring machines, one machine for one, and whoever leaves in the middle',()=>{
  const {keeper,who,got,lift,book}=hall(),a=who('Anu'),b=who('Bo')
  keeper.begin(a,0,T0);keeper.begin(b,0,T0+10);assert.equal(got('Bo','busy')[0],'Anu');keeper.begin(b,1,T0+20)
  const end=lift(a,T0);lift(b,T0+20);assert.ok(got('Anu','judged')[0].pass&&got('Bo','judged')[0].pass)
  keeper.leave(a,end);assert.equal(Math.floor(book.view('gym-squat','uAnu').mine.value),60,'gone after a clean set: it is racked')
  keeper.more(b,got('Bo','set')[0].id,end);b.room='city';keeper.tick(end+100);assert.equal(keeper.of(b),null);assert.equal(book.view('gym-bench','uBo').mine,null,'gone in the middle of a set: nothing')
  keeper.begin(a,1,end);assert.equal(got('Anu','set').length,2,'the machine is free again')
  const n=lift(a,end);keeper.tick(n+21000);assert.ok(got('Anu','racked').length>=2,'who does not choose has racked')
  keeper.begin(a,2,n+22000);keeper.tick(n+22000+61000);assert.equal(keeper.of(a),null)
})
test('B1940 the message: only in the gym, a pause before the next series, none inside one',()=>{
  const calls=[],gym=Object.fromEntries(['look','begin','done','more','rack','leave'].map(k=>[k,()=>calls.push(k)])),c={credits:9},go=(m,now,room='gym')=>gymField.gym({gym:m},{p:{room},now,c,w:{gym}})
  go({look:true},100);go({begin:1},110);go({begin:1},200);go({done:3,ev:[]},300);go({more:3},301);go({rack:3},302);go({begin:'1'},600);go({leave:true},601);go({begin:1},900,'city');go(null,999);go('x',999)
  assert.deepEqual(calls,['look','begin','done','more','rack','leave'])
})
test('B1940 the people always find words, never the same twice in a row',()=>{
  for(const l of Object.values(lines))for(const [who,text] of l)assert.ok(people[who]&&text.length<60,text)
  const say=talker(()=>.1);assert.notEqual(say('fail').text,say('fail').text)
})
test('the body fills out gradually and stops at +15 % after 20 workouts',()=>{
  assert.equal(brawn(0),1);assert.equal(brawn(undefined),1);assert.equal(brawn(-5),1)
  assert.equal(brawn(FULL),1+BRAWN);assert.equal(brawn(500),1+BRAWN)
  for(let n=1;n<=FULL;n++){assert.ok(brawn(n)>brawn(n-1));assert.ok(brawn(n)-brawn(n-1)<=brawn(1)-brawn(0)+1e-12)}
})
test('the server keeps a valid workout count and gym clothes and drops anything else',()=>{
  const base={model:0,skin:1,hair:0,gear:1,hairColor:1,fit:[0,0,0,1,0,6],bag:0,jewel:0}
  assert.deepEqual(appearance({...base,gym:12,kit:2}),{...base,gym:12,kit:2})
  assert.deepEqual(appearance({...base,gym:0,kit:0}),base)
  for(const bad of [-1,1.5,'3',1e9,NaN,null,{}])assert.deepEqual(appearance({...base,gym:bad,kit:bad}),base,String(bad))
  assert.equal(appearance({kit:kits.length}).kit,undefined)
  for(let i=1;i<kits.length;i++)assert.equal(appearance({kit:i}).kit,i)
})
