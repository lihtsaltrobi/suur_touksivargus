// B1941: Klotsisõda: the rules, the match on the server, the computer's player and the row of wins.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/plugins/blocks/rules.js'
import {match,blocksKeeper,BOT} from '../server/blocks.mjs'
import {brain,nature} from '../server/blocks-bot.mjs'
import {blocksField} from '../server/msg/blocks.mjs'
import {fair,games} from '../public/scores-rules.js'
import {prizes,caps} from '../public/earn-rules.js'

const dice=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const T0=1e6,play=T0+R.time.ready+50
const at=(c,r,a=0,y=.09)=>({x:R.cellX(c),z:R.cellZ(r),y,a})
// A match with people who stand where they are put; the round has begun.
function yard(...teams){
  const said=[],m=match({rnd:dice(1),on:e=>said.push(e)}),men=teams.map((t,i)=>{const b={...R.home(t),y:.09};m.add(i+1,t,{body:b});return b})
  m.reset(T0);m.tick(play);return {m,said,men,put:(i,b)=>{Object.assign(men[i],b);m.people.get(i+1).at=null}}
}
const lane=(m,c,rows)=>{const free=m.blocks.filter(b=>b.h===0);rows.forEach((r,i)=>Object.assign(free[i],{c,r,h:-1}))}
// Two computers (null: nobody) until somebody has rounds points.
function duel(a,b,seed,rounds=1,secs=200){
  const rnd=dice(seed),points=[],m=match({rnd,on:e=>{if(e.point!==undefined)points.push({team:e.point,s:e.took/1000})}})
  const men=[a,b].map((s,t)=>s===null?null:brain(m,{id:-1-t,team:t,skill:s,rnd}))
  men.forEach((q,t)=>q&&m.add(-1-t,t,{body:q.body,home:q.home}))
  let now=T0;m.reset(now)
  for(let i=0;i<secs*20&&points.length<rounds;i++){now+=50;for(const q of men)q?.think(now,.05);m.tick(now)}
  return points
}

test('the yard is fair: both sides alike, the canal too wide for a jump, room for the flags',()=>{
  assert.equal(R.spots.length,12)
  for(const [i,[c,r]] of R.spots.entries()){assert.ok(!R.wet(r)&&R.within(c,r)&&!R.kept(c,r));if(i<6)assert.deepEqual(R.spots[i+6],[R.COLS-1-c,R.ROWS-1-r])}
  // A sprint jump is about 6.4 m (movement.js: 8 m/s, .8 s): three missing blocks are jumped, the whole canal never.
  const wide=(R.WET[1]-R.WET[0]+1)*R.S,jump=8*.8
  assert.ok(wide>jump+4&&3*R.S<jump&&(wide-2*3*R.S)<jump)
  for(const t of [0,1]){assert.ok(R.touches(t,{...R.flag(1-t),y:0}));assert.ok(!R.touches(t,{...R.home(t),y:0}))}
})
test('F takes the block ahead and puts it into the water: a bridge to stand on',()=>{
  const {m,men,put}=yard(0),dry=R.WET[1]+1
  put(0,at(1,17));assert.equal(m.lift(1,play),'took');assert.equal(m.blocks[0].by,1)
  put(0,at(1,dry));assert.equal(m.lift(1,play+10),'','the hands need a moment');assert.equal(m.lift(1,play+300),'bridge')
  assert.ok(R.bridged(m.blocks,1,R.WET[1]));assert.ok(!R.sinks(m.blocks,R.cellX(1),0,R.cellZ(R.WET[1]),0))
  assert.ok(R.sinks(m.blocks,R.cellX(3),0,R.cellZ(R.WET[1]),0));assert.ok(!R.sinks(m.blocks,R.cellX(3),1.2,R.cellZ(R.WET[1]),0),'over it in a jump')
  assert.ok(!R.sinks(m.blocks,R.cellX(3),0,R.cellZ(R.WET[1])+R.S/2-.1,0),'on the edge')
  // On land it is a wall, and a second one goes on top; not a third, and nothing round the flags.
  const s=R.fresh();assert.equal(R.room(s,1,16,0),1);Object.assign(s[5],{c:1,r:16,h:1});assert.equal(R.room(s,1,16,0),null);assert.equal(R.room(s,4,20,0),null);assert.equal(R.room(s,0,15,0),0);void men
})
test('E shoves a block over land and bridges into the first gap, and knocks down who stands there',()=>{
  const {m,said,put}=yard(0,1),r=R.WET[1]
  lane(m,1,[r,r-1]);const b=m.blocks.find(b=>b.h===0)
  Object.assign(b,{c:1,r:16});put(0,at(1,17));assert.equal(m.shove(1,play),'bridge');assert.deepEqual([b.c,b.r,b.h],[1,r-2,-1])
  const {m:n,said:heard,put:set}=yard(0,1);lane(n,1,[r,r-1,r-2]);Object.assign(n.blocks.find(b=>b.h===0),{c:1,r:16})
  set(0,at(1,17));set(1,at(1,r-2,Math.PI));assert.equal(n.shove(1,play),'bridge')
  for(let t=play;t<play+900;t+=50)n.tick(t)
  assert.deepEqual(heard.filter(e=>e.down),[{down:2,why:'hit',by:1}]);assert.ok(n.people.get(2).out);void said
  // Nobody is hit by a block of their own team.
  const {m:o,said:own,put:go}=yard(0,0);lane(o,1,[r]);Object.assign(o.blocks.find(b=>b.h===0),{c:1,r:16});go(0,at(1,17));go(1,at(1,r));o.shove(1,play);for(let t=play;t<play+400;t+=50)o.tick(t);assert.equal(own.filter(e=>e.down).length,0)
})
test('a bridge is pushed away from its end; who stood on it falls in and is back a moment later',()=>{
  const {m,said,put}=yard(0,1),r=R.WET[0];lane(m,4,[r,r+1])
  put(0,at(4,r,0));put(1,at(4,r-1,Math.PI));m.tick(play+50)
  assert.equal(m.lift(2,play+60),'','not lifted from under somebody');assert.equal(m.shove(2,play+60),'kick');assert.ok(!R.bridged(m.blocks,4,r))
  assert.equal(m.shove(2,play+300),'','and not two at once')
  m.tick(play+350);m.tick(play+400);assert.equal(said.at(-1).why,'water');const q=m.people.get(1);assert.ok(q.out)
  put(0,{...R.home(0),y:.09});m.tick(play+500+R.time.out);assert.equal(q.out,0)
  // The block comes back on land, once.
  m.tick(play+400+R.time.back);assert.equal(m.blocks.filter(b=>R.lies(b)).length,12)
})
test('the ebb: a round always ends',()=>{
  const {m}=yard(0,1);assert.ok(R.sinks(m.blocks,0,0,R.cellZ(R.WET[0]),0))
  m.tick(play+R.time.limit[0]+100);assert.equal(m.dry,1);assert.ok(!R.wet(R.WET[0],m.dry)&&R.wet(R.WET[0]+1,m.dry))
  m.tick(play+R.time.limit[2]+100);assert.equal(m.dry,3);assert.ok((R.WET[1]-R.WET[0]+1-2*m.dry)*R.S<4)
})
test('nobody flies, leaps or runs through: such a body goes back to its flag without a point',()=>{
  const {m,said,men}=yard(0,1)
  Object.assign(men[0],{...R.flag(1),y:.09});m.tick(play+50);m.tick(play+100);assert.ok(!said.some(e=>e.point!==undefined));assert.equal(said[0].why,'leap')
  const {m:n,said:s,men:f}=yard(0,1);let t=play;n.people.get(1).at=null;Object.assign(f[0],at(4,R.WET[1]+1,0,1.5))
  for(;t<play+4000&&!s.length;t+=50){f[0].z-=.12;n.tick(t)}
  assert.equal(s[0]?.why,'water','in the air over the water for longer than a jump')
  // Out of play the keys do nothing.
  assert.equal(n.lift(1,t),'');assert.equal(m.lift(99,play),'')
})
test('the computer gets over by itself at every level, never stands still for good, and gets better',()=>{
  const mid=l=>l.sort((a,b)=>a-b)[l.length>>1],times=[0,2,6,12].map(n=>{const l=[];for(let seed=1;seed<=30;seed++){const p=duel(null,R.skill(n),seed);assert.equal(p.length,1,'level '+n+' seed '+seed);assert.ok(p[0].s<130);l.push(p[0].s)}return mid(l)})
  for(let i=1;i<times.length;i++)assert.ok(times[i]<times[i-1]*.9,times.join())
  assert.ok(times[0]>45,'a beginner has time: '+times[0])
  const wins=(a,b)=>{let w=0;for(let seed=1;seed<=40;seed++)w+=duel(R.skill(a),R.skill(b),seed)[0]?.team===1;return w}
  assert.ok(wins(0,3)>=30);assert.ok(wins(3,10)>=26)
  for(let n=1;n<12;n++){const a=nature(R.skill(n-1)),b=nature(R.skill(n));assert.ok(b.speed>a.speed&&b.think<a.think&&b.wrong<a.wrong&&b.guard>a.guard)}
  assert.ok(nature(1).speed<8,'never faster than a player runs')
})
test('the computer of a first match does not run over the bridge its opponent built; a good one does',()=>{
  const first=k=>{const rnd=dice(5),m=match({rnd,on:e=>{if(e.point!==undefined)done=e.took}});let done=0;m.add(1,0,{body:{...R.home(0),y:.09}});const b=brain(m,{id:BOT,team:1,skill:k,rnd});m.add(BOT,1,{body:b.body,home:b.home});m.reset(T0);m.tick(play)
    lane(m,1,[8,9,10,11,12,13]);for(let t=play;t<play+30000&&!done;t+=50){b.think(t,.05);m.tick(t)}return done}
  assert.equal(first(0),0);assert.ok(first(.9)>0)
})
test('the computer defends: it pushes a bridge away or a block at who comes over',()=>{
  let did=0
  for(let seed=1;seed<=20;seed++){
    const rnd=dice(seed),m=match({rnd}),you={...R.home(0),y:.09};m.add(1,0,{body:you});const b=brain(m,{id:BOT,team:1,skill:.95,rnd});m.add(BOT,1,{body:b.body,home:b.home});m.reset(T0);m.tick(play)
    lane(m,4,[7,8,9,10,11,12]);Object.assign(you,at(4,10));m.people.get(1).at=null
    for(let t=play;t<play+3000;t+=50){const k=b.think(t,.05);m.tick(t);if(k==='kick'||m.people.get(1).why==='hit'){did++;break}}
  }
  assert.ok(did>=12,String(did))
})
function hall(){
  const said=[],paid=[],board=new Map(),k=blocksKeeper({rnd:dice(3),prizes:prizes.blocks,tell:(p,o)=>said.push([p.name,o]),pay:(p,n)=>{paid.push([p.name,n]);return n},best:p=>board.get(p.uid)??null,
    put:(p,n)=>{const was=board.get(p.uid)||0;if(n>was)board.set(p.uid,n);return {mine:{value:Math.max(n,was)},record:n>was,first:n>was}}})
  const who=(name,id)=>({name,id,uid:'u'+id,room:'blocks',...R.home(0),y:.09}),got=(name,key)=>said.filter(([n,o])=>n===name&&key in o).map(([,o])=>o[key])
  let now=T0;const run=(ms,f)=>{for(const end=now+ms;now<end;now+=50){f?.();k.tick(now)}return now}
  // A point for p: over the bridge the test lays, at a runner's pace.
  const score=p=>{const m=k.match;run(R.time.ready+100,()=>{});assert.equal(m.phase,'play');const t=m.people.get(p.id).team;for(const b of m.blocks)if(b.h!==-1)Object.assign(b,{by:0,s:null});for(const q of m.people.values())q.carry=null
    m.blocks.slice(0,8).forEach((b,i)=>Object.assign(b,{c:4,r:7+i,h:-1}));m.blocks.slice(8).forEach((b,i)=>Object.assign(b,{c:i,r:t?18:3,h:0}))
    const n=m.score[t];Object.assign(p,{x:0,z:R.home(t).z});for(let i=0;i<200&&m.score[t]===n;i++){p.z-=R.side(t)*.4;run(50);if(m.people.get(p.id).out)throw new Error('fell '+m.people.get(p.id).why)}
    Object.assign(p,{...R.home(t),y:.09});return m.score[t]}
  return {k,who,got,run,score,paid,board,get now(){return now},say:(p,o)=>blocksField.blocks({blocks:o},{p,now,c:p.c??={},w:{klotsid:k}})}
}
test('a match alone: three points, paid within the prizes, a row of wins on the board and a stronger computer',()=>{
  const h=hall(),a=h.who('Anu',1);h.say(a,{join:true});assert.ok(h.k.bot);h.run(100);assert.equal(h.got('Anu','state').at(-1).level,0)
  for(let i=1;i<=3;i++){h.k.bot.think=()=>'';assert.equal(h.score(a),i);if(i<3)h.run(R.time.point+100)}
  const d=h.got('Anu','done')[0];assert.deepEqual([d.won,d.solo,d.streak,d.record,d.paid],[true,true,1,true,3*prizes.blocks.point+prizes.blocks.match]);assert.equal(h.board.get('u1'),1)
  assert.ok(prizes.blocks.match<=caps.blocks.each)
  h.run(1200);h.say(a,{again:true});assert.equal(h.k.match.phase,'ready');assert.equal(h.k.bot.level,1);assert.deepEqual(h.k.match.score,[0,0])
  // Gone in the middle: the row ends, so a lost match is not walked away from.
  h.k.bot.think=()=>'';h.score(a);h.say(a,{leave:true});assert.equal(h.k.streak(a),0);assert.equal(h.k.match,null)
  assert.ok(fair('blocks-streak',1)&&games['blocks-streak'].server)
})
test('two players: no computer, no row of wins; one leaves and the computer plays on with the score',()=>{
  const h=hall(),a=h.who('Anu',1),b=h.who('Bo',2);h.say(a,{join:true});h.say(b,{join:true})
  assert.equal(h.k.bot,null);assert.notEqual(h.k.match.people.get(1).team,h.k.match.people.get(2).team);Object.assign(b,{...R.home(1),y:.09})
  assert.equal(h.score(a),1);h.run(100);b.room='city';h.run(100)
  assert.ok(h.k.bot);assert.deepEqual([...h.k.match.score],[1,0]);assert.match(h.got('Anu','say')[0],/Bo lahkus · arvuti/)
  for(let i=2;i<=3;i++){h.run(R.time.point+100);h.k.bot.think=()=>'';h.score(a)}
  assert.equal(h.got('Anu','done')[0].solo,false);assert.equal(h.board.size,0)
  // A third one goes to the smaller team, and the hall is empty when all have gone.
  const c=h.who('Cy',3);h.say(c,{join:true});assert.equal(h.k.match.people.get(3).team,1);h.say(c,{leave:true});h.say(a,{leave:true});assert.equal(h.k.match,null);h.run(200)
})
test('the messages: only in the room, and nonsense changes nothing',()=>{
  const h=hall(),a=h.who('Anu',1);h.say({...a,room:'city'},{join:true});assert.equal(h.k.match,null)
  for(const o of [null,1,'x',[],{key:'F'},{again:true},{fell:true}])h.say(a,o)
  h.say(a,{join:true});h.run(R.time.ready+100);const n=h.k.match.rev;for(const o of [{key:'Q'},{key:{}},{fell:true},{again:true},{point:0},{score:[3,0]}])h.say(a,o);assert.equal(h.k.match.rev,n);assert.deepEqual(h.k.match.score,[0,0])
})
test('one short Estonian line for every moment',()=>{
  const base={phase:'play',team:0,p:{...R.home(0),y:0},blocks:R.fresh(),dry:0},b=R.fresh();for(let i=0;i<5;i++)Object.assign(b[i],{c:4,r:R.WET[1]-i,h:-1})
  const lines=[R.hint({...base,phase:'ready'}),R.hint(base),R.hint({...base,handy:b[0]}),R.hint({...base,carry:true}),R.hint({...base,carry:true,wall:true}),R.hint({...base,blocks:b}),R.hint({...base,p:R.flag(1)}),R.hint({...base,out:'water'}),R.hint({...base,out:'hit'})]
  assert.equal(new Set(lines).size,lines.length);for(const l of lines)assert.ok(l.length<=42,l)
})
