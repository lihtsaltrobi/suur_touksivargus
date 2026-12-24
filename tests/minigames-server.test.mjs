import {logged} from './helpers/inbox.mjs' // B1832
// B1633 (docs/architecture-review.md step 12, part 2): the money minigames by the server's rules (server/minigames.mjs,
// GAMES_SERVER and DUEL_SERVER, ARENA_SERVER, CTF_SERVER, BLOCKS_SERVER, RACE_SERVER): each room write checked against the
// game's transitions, the prizes paid by the server once per round and winner, the pages' own prizes dropped (games:1).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gamesKeeper,modesOf,GAMES,SLACK,GRACE,OWED,HIT,blockGoal} from '../server/minigames.mjs'
import {lapKeeper} from '../server/laps.mjs'
import {moneyStore,start as startCash} from '../server/money.mjs'
import {next,knock,PAUSE,AFTER} from '../public/plugins/duel/rules.js'
import {touch,stand,GOAL as flagGoal} from '../public/plugins/ctf/rules.js'
import {tracks,gates,at,lapLength,gateCount,pace,rivals} from '../public/plugins/race/laps.js'
import {prizes,caps} from '../public/earn-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const all=mode=>Object.fromEntries(GAMES.map(g=>[g,mode]))
// The keeper with a real purse (its caps on), players by id and each room's values.
function rig(modes=all('on')){
  const money=moneyStore(':memory:',{})
  const players=new Map(),rooms={},sent=[],told=[],logs=[]
  const k=gamesKeeper({modes,money,tell:(u,st)=>told.push([u,st.cash]),send:(p,o)=>sent.push([p.id,o]),
    members:room=>[...players.values()].filter(q=>q.room===room).map(q=>q.id).sort((a,b)=>a-b),peer:id=>players.get(id)||null,
    diffLog:{hit:(...a)=>{logs.push(a);return true}}})
  const join=(id,room,{cap=true,x=0,z=0}={})=>{
    const p={id,room,name:'P'+id,uid:'u'+id,x,z}
    money.open(p.uid,'tab-'+p.uid.padEnd(8,'x'),0)
    players.set(id,p);k.hello(p,cap)
    return p
  }
  // A page's write, as world.mjs change runs it: judged, applied unless dropped, then committed.
  const write=(p,patch,now)=>{
    const before=rooms[p.room]||{},after={...before,...patch}
    const v=k.judge(p,p.room,before,after,now)
    if(v?.drop)return v
    rooms[p.room]=after
    k.commit(v,p,now)
    return v
  }
  const cash=p=>money.state(p.uid,0).cash
  const paid=id=>sent.filter(([to,o])=>to===id&&o.games?.paid).map(([,o])=>o.games.paid.n)
  return {money,k,players,rooms,sent,told,logs,join,write,cash,paid}
}

test('modes: GAMES_SERVER for all, a game\'s own variable over it, shadow by default; the hello lists the games on',()=>{
  assert.deepEqual(modesOf({}),all('shadow'))
  assert.deepEqual(modesOf({GAMES_SERVER:'on'}),all('on'))
  assert.deepEqual(modesOf({GAMES_SERVER:'on',RACE_SERVER:'off',DUEL_SERVER:''}),{...all('on'),race:'off'})
  assert.deepEqual(modesOf({DUEL_SERVER:'on',GAMES_SERVER:'x'}),{...all('shadow'),duel:'on'})
  const r=rig({...all('shadow'),duel:'on'})
  assert.deepEqual(r.k.hello({id:1},true),{on:['duel']})
  assert.equal(r.k.hello({id:2},false),null,'a page from before is not told')
  assert.equal(rig(all('shadow')).k.hello({id:1},true),null)
})

test('duel on: only next() and knock() move the match; a forged winner or knock is refused; the server pays €30 once',()=>{
  const r=rig(),a=r.join(1,'duel'),b=r.join(2,'duel')
  let now=1e6
  assert.equal(r.write(a,next(undefined,[1,2],now),now).kind,'match')
  const d=()=>r.rooms.duel.duel
  // A forged winner, a match written over a live one, a knock of the opponent without a hit: refused, nothing changes.
  const before=JSON.stringify(r.rooms.duel)
  assert.deepEqual([r.write(a,{duel:{...d(),winner:1,done:now+AFTER}},now)].map(v=>[v.drop,v.why]),[[true,'winner']])
  assert.equal(r.write(a,{duel:{...d(),wins:{1:2}}},now).why,'shape')
  assert.equal(r.write(a,next(undefined,[1,2],now+1),now+1).why,'match')
  assert.equal(r.write(a,knock(d(),2,now),now).why,'knock')
  assert.equal(r.write(a,{duel:null},now).why,'clear')
  assert.equal(JSON.stringify(r.rooms.duel),before)
  // B's own knockout: A takes the round. A knock by A right after a hit the server relayed on B: also taken.
  now+=PAUSE+100
  assert.equal(r.write(b,knock(d(),2,now),now).kind,'knock')
  now+=PAUSE+100
  r.k.hit(a,2,now-100)
  assert.equal(r.write(a,knock(d(),2,now),now).kind,'knock-hit')
  assert.equal(d().winner,1)
  assert.equal(r.cash(a),startCash+prizes.duel)
  assert.deepEqual(r.paid(1),[prizes.duel]);assert.deepEqual(r.told.map(x=>x[0]),['u1'])
  // The same match pays once, however it is written again; a stale hit no longer counts.
  assert.equal(knock(d(),2,now),null,'a page writes no knock after the match')
  assert.equal(r.write(b,{duel:{...d()}},now).kind,'same')
  assert.equal(r.write(b,{duel:{...d(),wins:{1:3}}},now).why,'winner')
  assert.equal(r.cash(a),startCash+prizes.duel)
  const again=now+1000,fresh={duel:{pair:[1,2],wins:{},round:0,start:again+PAUSE,winner:null,done:0}}
  assert.equal(r.write(a,fresh,again).why,'match','not before the match is over')
  // The next match: B wins by forfeit when A leaves; it is paid for that match.
  now+=2*AFTER+100
  assert.equal(r.write(a,next(d(),[1,2],now),now).kind,'match')
  now+=PAUSE+HIT+1
  r.k.hit(b,1,now-HIT-1)
  assert.equal(r.write(b,knock(d(),1,now),now).why,'knock','a hit too long ago')
  assert.equal(r.write(b,next(d(),[2],now,9999),now).why,'forfeit','A is still in the room')
  a.room='city'
  assert.equal(r.write(b,next(d(),[2],now,9999),now).kind,'forfeit')
  assert.equal(r.cash(b),startCash+prizes.duel)
  assert.deepEqual([r.k.counts.games.duel.prizes,r.k.counts.games.duel.euros],[2,2*prizes.duel])
  assert.deepEqual(r.k.counts.games.duel.refused,{winner:2,shape:1,match:2,knock:2,clear:1,forfeit:1})
  assert.ok(r.logs.some(l=>l[1]==='duel-refused'))
})

test('duel on: a knock before the round starts is refused; a page from before pays itself (legacy); the caps hold',()=>{
  const r=rig(),a=r.join(1,'duel',{cap:false}),b=r.join(2,'duel')
  let now=1e6
  r.write(a,next(undefined,[1,2],now),now)
  const d=()=>r.rooms.duel.duel
  assert.equal(r.write(b,knock({...d()},2,now),now).kind,'knock')
  // Written for a round that starts far ahead: early.
  const far={...d(),start:now+PAUSE+SLACK+10}
  r.rooms.duel.duel=far
  assert.equal(r.write(b,knock(far,2,now),now).why,'early')
  r.rooms.duel.duel={...far,start:now}
  assert.equal(r.write(b,knock(d(),2,now),now).kind,'knock')
  assert.equal(d().winner,1)
  // A cannot take the server's prize: it pays itself, as before, and the server notes the prize it owes.
  assert.equal(r.cash(a),startCash)
  assert.deepEqual([r.k.counts.games.duel.legacy,r.k.counts.games.duel.owed],[1,1])
  r.k.earned(a,'duel',prizes.duel,now+10)
  assert.equal(r.k.counts.games.duel.agree,1)
  // A capable page's own duel earn is a difference (it should not pay itself).
  r.k.earned(b,'duel',prizes.duel,now+20)
  assert.equal(r.k.counts.games.duel.diffs.page,1)
  // money.earn keeps duel's own caps: a forged second winner write is refused anyway, but no more than an hour's worth pays.
  assert.ok(caps.duel.each===prizes.duel)
})

test('duel shadow: every write goes through, a forged winner is logged, the page\'s own prize compared; off does nothing',()=>{
  const r=rig(all('shadow')),a=r.join(1,'duel'),b=r.join(2,'duel')
  let now=1e6
  r.write(a,next(undefined,[1,2],now),now)
  const v=r.write(a,{duel:{...r.rooms.duel.duel,winner:1,done:now+AFTER}},now)
  assert.deepEqual([v.ok,v.drop,v.why],[false,undefined,'winner'])
  assert.equal(r.rooms.duel.duel.winner,1,'let through')
  assert.equal(r.cash(a),startCash,'shadow never pays')
  // A's page pays itself for the forged win: no prize of the server's matches it within GRACE.
  r.k.earned(a,'duel',prizes.duel,now)
  r.k.sweep(now+GRACE+1)
  assert.deepEqual(r.k.counts.games.duel.diffs,{winner:1,prize:1})
  assert.deepEqual(r.logs.map(l=>[l[1],l[2].why]),[['duel-diff','winner'],['duel-diff','prize']])
  // An honest match: the page's prize and the server's agree, whichever comes first; one never taken is unpaid.
  now+=1e5
  r.write(a,next(r.rooms.duel.duel,[1,2],now),now)
  r.write(b,knock(r.rooms.duel.duel,2,now+PAUSE),now+PAUSE)
  r.k.earned(a,'duel',prizes.duel,now+PAUSE+5)
  r.write(b,knock(r.rooms.duel.duel,2,now+PAUSE+10),now+PAUSE+10)
  assert.equal(r.k.counts.games.duel.agree,1)
  now+=1e5
  r.write(a,next(r.rooms.duel.duel,[1,2],now),now)
  r.write(a,knock(r.rooms.duel.duel,1,now+PAUSE),now+PAUSE);r.write(a,knock(r.rooms.duel.duel,1,now+PAUSE+1),now+PAUSE+1)
  r.k.sweep(now+PAUSE+OWED+10)
  assert.equal(r.k.counts.games.duel.unpaid,1)
  assert.ok(r.k.summary());assert.equal(r.k.summary(),false)
  const off=rig(all('off')),x=off.join(1,'duel')
  assert.equal(off.k.judge(x,'duel',{},{duel:{winner:1}},0),null)
  assert.equal(off.k.judge(x,'city',{},{},0),null)
})

test('arena on: a point only by the knocked-out player\'s own write or a solo bot knockout; €20 to the scoring team',()=>{
  const r=rig(),a=r.join(1,'arena'),b=r.join(2,'arena'),c=r.join(3,'arena')
  let now=1e6
  assert.equal(r.write(a,{teams:{1:0,2:1,3:0},end:now+60000},now).kind,'same')
  // B (red) is knocked out: blue scores; A and C are paid. Without a hit the server saw it is noted (unhit).
  assert.equal(r.write(b,{scores:[1,0],round:1,end:now+60000},now).kind,'knockout')
  assert.deepEqual([r.cash(a),r.cash(b),r.cash(c)],[startCash+20,startCash,startCash+20])
  assert.equal(r.k.counts.games.arena.notes.unhit,1)
  r.k.hit(a,2,now+1)
  assert.equal(r.write(b,{scores:[2,0],round:2,end:now+60000},now+2).note,undefined)
  // Forged: A gives its own team a point, two points at once, a round skipped, a score lowered.
  assert.equal(r.write(a,{scores:[3,0],round:3},now).why,'score')
  assert.equal(r.write(b,{scores:[4,0],round:3},now).why,'score')
  assert.equal(r.write(b,{scores:[3,0],round:4},now).why,'round')
  assert.equal(r.write(b,{scores:[1,0],round:3},now).why,'score')
  // The round runs out: only at its end.
  assert.equal(r.write(a,{round:3,end:now+70000},now).why,'early')
  assert.equal(r.write(a,{round:3,end:now+70000},now+60000).kind,'timeout')
  assert.deepEqual([r.cash(a),r.cash(c)],[startCash+40,startCash+40])
  // Alone with the bot: a point for one's own team.
  b.room=c.room='city'
  assert.equal(r.write(a,{scores:[3,0],round:4,end:now+1e5},now+1e5).kind,'bot')
  assert.equal(r.cash(a),startCash+60)
})

test('blocks on: points to GOAL, then the match (40, no point prize); a forged match is refused',()=>{
  const r=rig(),a=r.join(1,'blocks'),b=r.join(2,'blocks')
  let now=1e6
  r.write(a,{teams:{1:0,2:1}},now)
  for(let i=1;i<blockGoal;i++)assert.equal(r.write(b,{scores:[i,0],round:i,b0:null},now+i).kind,'knockout')
  assert.equal(r.k.counts.games.blocks.notes.unhit,blockGoal-1)
  // A block A slammed into B stands for the hit.
  r.rooms.blocks.b2={x:0,z:0,by:1,hit:2,t:now,ms:300}
  assert.equal(r.cash(a),startCash+(blockGoal-1)*prizes.blocks.point)
  // Not the goal yet: a match is refused.
  assert.equal(r.write(a,{scores:[0,0],round:blockGoal,won:{team:1,t:now}},now).why,'score')
  // The round runs out? Not in blocks.
  assert.equal(r.write(a,{round:blockGoal},now).why,'round')
  const won=r.write(b,{scores:[0,0],round:blockGoal,won:{team:0,t:now+10}},now+10)
  assert.deepEqual([won.kind,won.note],['knockout',undefined])
  assert.equal(r.cash(a),startCash+(blockGoal-1)*prizes.blocks.point+prizes.blocks.match)
  assert.equal(r.cash(b),startCash)
  // Moving blocks is no score.
  assert.equal(r.write(b,{b3:{x:1,z:2,o:2}},now+20).kind,'same')
})

test('ctf on: flags taken and dropped only by their player, a capture only by the carrier; 10 a capture, 40 the round',()=>{
  const r=rig(),home=stand(0),a=r.join(1,'ctf',home),b=r.join(2,'ctf',stand(1)),c=r.join(3,'ctf',{x:0,z:0})
  let now=1e6
  r.write(a,{teams:{1:0,2:1,3:0}},now)
  // B may not take its own flag nor A's carried one; C may not send A's carried flag home.
  assert.equal(r.write(b,{f1:{by:2}},now).why,'flag')
  assert.equal(r.write(b,{f0:{by:1}},now).why,'flag','only oneself')
  assert.equal(r.write(a,{f1:{by:1}},now).kind,'flags')
  assert.equal(r.write(c,{f1:null},now).why,'flag')
  assert.equal(r.write(b,{f1:{x:0,y:0,z:0,t:now}},now).why,'flag','only the carrier drops it')
  // A forged capture by C (not the carrier) and one that skips the score: refused.
  assert.equal(r.write(c,{f1:null,scores:[1,0],last:{by:3,team:0,t:now}},now).why,'flag')
  assert.equal(r.write(a,{f1:null,scores:[2,0],last:{by:1,team:0,t:now}},now).why,'score')
  // A's capture: blue's two members are paid 10 each.
  assert.equal(r.write(a,touch(r.rooms.ctf,0,1,home,[1,2,3],now),now).kind,'capture')
  assert.deepEqual([r.cash(a),r.cash(b),r.cash(c)],[startCash+10,startCash,startCash+10])
  // The round: to GOAL, the last capture pays 10 and 40.
  for(let i=2;i<=flagGoal;i++){
    now+=1000
    r.write(a,{f1:{by:1}},now)
    assert.ok(r.write(a,touch(r.rooms.ctf,0,1,home,[1,2,3],now),now).ok)
  }
  assert.equal(r.rooms.ctf.won.team,0)
  assert.equal(r.cash(c),startCash+flagGoal*10+40)
  // A capture far from the stand on the server's positions is noted, not refused.
  now+=1000
  r.write(a,{f1:{by:1}},now);a.x=50
  assert.equal(r.write(a,touch(r.rooms.ctf,0,1,home,[1,2,3],now),now).note,'far')
})

// The race: the server's laps (server/laps.mjs) tell each finish; the place counts the players before and the rivals.
const t0=tracks[0]
const gate=k=>{const [x,z]=gates(t0)[k%gateCount],a=at(t0,(k%gateCount)*lapLength(t0)/gateCount).a;return {x,z,a}}
function race(modes=all('on')){
  const r=rig(modes)
  const laps=lapKeeper({mode:'on',diffLog:{hit:()=>true},onFinish:(p,v,now)=>r.k.finish(p,v,now)})
  // Drives p over every gate of the race, the last one at time end.
  const drive=(p,from,end)=>{const n=t0.laps*gateCount;for(let i=0;i<=n;i++){Object.assign(p,gate(i));laps.pos(p,r.rooms.race,from+(end-from)*i/n)}}
  return {...r,laps,drive}
}
const rivalAt=(start,i,slot)=>start+pace(t0,rivals[i].skill,-8-Math.floor(slot/2)*7).finish*1000

test('race on: places from the server\'s own finish times and the rivals\' pace; 50/20/10 once; others\' entries are theirs',()=>{
  const r=race(),a=r.join(1,'race'),b=r.join(2,'race'),c=r.join(3,'race')
  const start=1e6
  assert.equal(r.write(a,{start,track:0,round:0,racers:3,done:{},laps:{}},start-6000).kind,'arm')
  // One rival (slot 3): A and B beat it, C finishes after it.
  const rival=rivalAt(start,0,3)
  r.drive(a,start+10,start+1000);r.drive(b,start+10,start+2000);r.drive(c,start+10,rival+1000)
  assert.deepEqual([r.cash(a),r.cash(b),r.cash(c)],[startCash+50,startCash+20,startCash])
  assert.equal(r.laps.counts.finishes,3)
  // Driving on does not pay again.
  r.drive(a,rival+2000,rival+3000)
  assert.equal(r.cash(a),startCash+50)
  // A page writes its own done and laps; another's are not its to write.
  assert.equal(r.write(a,{laps:{1:25},done:{1:start+1000}},start+1000).kind,'own')
  assert.equal(r.write(a,{done:{...r.rooms.race.done,2:start}},start+1000).why,'other')
  assert.equal(r.write(a,{laps:{1:25,3:99}},start+1000).why,'other')
})

test('race on: a forged racers count cannot drop the rivals; shadow compares the page\'s place prize',()=>{
  const r=race(),a=r.join(1,'race')
  const start=1e6
  // Alone in the room but writing racers 4 (no rivals): the server counts three rivals all the same.
  r.write(a,{start,track:0,round:0,racers:4,done:{},laps:{}},start-6000)
  r.drive(a,start+10,rivalAt(start,2,3)+1000)
  assert.equal(r.cash(a),startCash,'behind all three rivals: fourth, no prize')
  const s=race(all('shadow')),x=s.join(1,'race')
  s.write(x,{start,track:0,round:0,racers:1,done:{},laps:{}},start-6000)
  // The page pays itself its 50 before the server's position crosses the line: they agree.
  s.k.earned(x,'race',50,start+990)
  s.drive(x,start+10,start+1000)
  assert.deepEqual([s.cash(x),s.k.counts.games.race.agree],[startCash,1])
})

test('the pages drop their own prize when the server pays it, and say games:1',()=>{
  const net=read('public/net.js')
  assert.match(net,/poker:1,games:1\}/)
  assert.match(net,/net\.games=new Set\(m\.games\.on\)/)
  for(const [g,n] of [['duel',1],['arena',1],['ctf',2],['race',1]]){
    const page=read('public/plugins/'+g+'/index.js')
    assert.equal(page.match(/\bearn\(w\.stats/g).length,n,g)
    assert.equal(page.match(new RegExp("!w\\.net\\.games\\?\\.has\\('"+g+"'\\)\\)earn\\(","g")).length,n,g+': every earn is behind the server\'s word')
  }
  // B1941: the match of Klotsisõda is the server's own (server/blocks.mjs), so its page pays itself nothing.
  assert.doesNotMatch(read('public/plugins/blocks/index.js'),/\bearn\(/)
  const order=read('server.mjs').match(/const fieldOrder=\[([^\]]*)\]/)[1]
  assert.ok(order.indexOf("'games'")>0&&order.indexOf("'games'")<order.indexOf("'|'"))
})

// Over the socket: a test server (OFFLINE, :memory:; its purse has no caps).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  let n=0,tabs=0
  const open=async({cap=1,room='duel'}={})=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send(cap?{who:null,games:1}:{who:null})
    await box.next(m=>m.who)
    send({money:{hello:{tab:'tab-game'+String(++tabs).padStart(4,'0')}}})
    const cash=(await box.next(m=>m.money?.hello)).money.cash
    send({pos:{room,x:0,y:0,z:6,a:0,look:0,name:'P'+id,health:100,t:Date.now()}})
    await sync()
    return {s,box,id,send,sync,cash}
  }
  const probe=async a=>{a.send({games:{test:true}});return (await a.box.next(m=>m.gamesTest!==undefined)).gamesTest}
  return {open,probe,get err(){return err}}
}

test('over the socket (GAMES_SERVER=on): a duel to a winner, a forged winner refused, €30 paid once by the server',{timeout:30000},async t=>{
  const r=await server(t,{GAMES_SERVER:'on'})
  const a=await r.open(),b=await r.open()
  assert.deepEqual((await a.box.next(m=>m.games?.on)).games,{on:GAMES})
  const d0={pair:[a.id,b.id],wins:{},round:0,start:Date.now()+PAUSE,winner:null,done:0}
  a.send({change:{duel:d0},rev:0,seq:1})
  await a.box.next(m=>m.key==='duel'&&m.seq===1)
  // A forged winner: refused, the writer gets the room back.
  a.send({change:{duel:{...d0,winner:a.id,done:Date.now()+AFTER}},rev:1,seq:2})
  const back=await a.box.next(m=>m.retry===2)
  assert.equal(back.state.values.duel.winner,null,JSON.stringify(back))
  // B is knocked out twice: A wins.
  let d=d0
  for(const [i,rev] of [[3,1],[4,2]]){
    d=knock(d,b.id,Date.now()).duel
    b.send({change:{duel:d},rev,seq:i})
    await b.box.next(m=>m.key==='duel'&&m.seq===i)
  }
  assert.equal(d.winner,a.id)
  assert.deepEqual((await a.box.next(m=>m.games?.paid)).games.paid,{game:'duel',n:prizes.duel})
  assert.equal((await a.box.next(m=>m.money&&!m.money.hello)).money.cash,a.cash+prizes.duel)
  // Written again: refused, paid nothing more.
  b.send({change:{duel:{...d,wins:{[a.id]:3}}},rev:3,seq:5})
  await b.box.next(m=>m.retry===5)
  await a.sync()
  const n=(await r.probe(a)).counts.games.duel
  assert.deepEqual([n.prizes,n.euros,n.refused.winner,n.ok.match,n.ok.knock],[1,prizes.duel,2,1,2])
  // A page from before is not told; its win would be its own to pay.
  const old=await r.open({cap:0})
  await old.sync()
  assert.equal(old.box.queue.filter(m=>m.games).length,0)
})

test('over the socket: shadow (the default) lets a forged winner through and logs it; off is as before',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open(),b=await r.open()
  assert.equal(a.box.queue.filter(m=>m.games).length,0,'nothing is on: no hello')
  const d0={pair:[a.id,b.id],wins:{},round:0,start:Date.now()+PAUSE,winner:null,done:0}
  a.send({change:{duel:{...d0,winner:a.id,done:Date.now()+AFTER}},rev:0,seq:1})
  await a.box.next(m=>m.key==='duel'&&m.seq===1)
  const n=(await r.probe(a)).counts
  assert.deepEqual([n.modes.duel,n.games.duel.diffs.winner],['shadow',1])
  await logged(()=>r.err,/"event":"duel-diff".*"why":"winner".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
  const off=await server(t,{GAMES_SERVER:'off'})
  const x=await off.open()
  assert.equal(await off.probe(x),null)
  x.send({change:{duel:{winner:x.id}},rev:0,seq:1})
  await x.box.next(m=>m.key==='duel'&&m.seq===1)
})
