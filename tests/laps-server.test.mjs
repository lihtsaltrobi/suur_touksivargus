import {logged} from './helpers/inbox.mjs' // B1832
// B1631 (docs/architecture-review.md step 12, part 3): the race's lap time measured by the server (server/laps.mjs,
// LAPS_SERVER) from the racers' positions with the race's own gates (plugins/race/laps.js), and the board's put
// (server/msg/scores.mjs) that takes it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lapKeeper,modeOf,slack,LATE} from '../server/laps.mjs'
import {tracks,gates,at,lapLength,gateCount} from '../public/plugins/race/laps.js'

const t=tracks[0]
// Where a car is at gate k, facing the way round.
const gate=(k,back=false)=>{const [x,z]=gates(t)[k%gateCount],a=at(t,(k%gateCount)*lapLength(t)/gateCount).a;return {x,z,a:back?a+Math.PI:a}}
const log=()=>{const lines=[];return {lines,hit:(...a)=>{lines.push(a);return true}}}
// Drives p round n laps from time from, one gate every step ms; returns the time of the last gate.
function drive(k,p,values,from,n,step=2000){
  let now=from
  for(let i=0;i<=n*gateCount;i++){Object.assign(p,gate(i));k.pos(p,values,now);now+=step}
  return now-step
}

test('the server times each lap between start-line crossings, the first from the start signal, on its own clock',()=>{
  const k=lapKeeper({mode:'on',diffLog:log()}),p={id:1,room:'race',x:0,z:0,a:0},values={start:1000,track:0,round:0}
  // Before the start nothing counts.
  Object.assign(p,gate(0));assert.equal(k.pos(p,values,900),null)
  const laps=[]
  let now=1500
  for(let i=0;i<=2*gateCount;i++){Object.assign(p,gate(i));const l=k.pos(p,values,now);if(l)laps.push(l);now+=2000}
  assert.deepEqual(laps.map(l=>[l.game,l.value]),[['race-ovaal',1500+8*2000-1000],['race-ovaal',8*2000]])
  // Driving backwards, or skipping gates, never makes a lap.
  const q={id:2,room:'race'}
  for(let i=2*gateCount;i>=0;i--){Object.assign(q,gate(i,true));assert.equal(k.pos(q,values,5000+i),null)}
  const r={id:3,room:'race'}
  for(let i=0;i<=2*gateCount;i+=2){Object.assign(r,gate(i));assert.equal(k.pos(r,values,5000+i),null)}
  // A new round (or track) starts the gates again.
  const s={id:4,room:'race'}
  Object.assign(s,gate(0));k.pos(s,values,2000)
  for(let i=1;i<gateCount;i++){Object.assign(s,gate(i));k.pos(s,values,2000+i)}
  Object.assign(s,gate(0));assert.equal(k.pos(s,{...values,round:1},3000),null,'the new round\'s first crossing is its start')
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(),modeOf('1')],['on','off','shadow','shadow'])
})

test('on: the board takes the server\'s lap, once; a lap the server did not see is refused; other games pass',()=>{
  const k=lapKeeper({mode:'on',diffLog:log()}),p={id:1,room:'race'},values={start:0,track:0,round:0}
  const end=drive(k,p,values,500,1)
  const lap=end
  assert.equal(k.put(p,'race-ovaal',3000,end+100),lap,'the page\'s 3-second lap becomes the server\'s')
  assert.equal(k.put(p,'race-ovaal',3000,end+200),null,'used once')
  assert.equal(k.put(p,'race-sadam',20000,end+200),null,'another track')
  assert.equal(k.put({id:9},'race-ovaal',20000,end),null,'never raced')
  assert.equal(k.put(p,'tehvandi',123,end),123)
  // Too late after the lap: refused.
  const end2=drive(k,p,{...values,round:2},end+1000,1)
  assert.equal(k.put(p,'race-ovaal',1,end2+LATE+1),null)
  assert.deepEqual([k.counts.laps,k.counts.used,k.counts.refused],[2,1,4])
})

test('shadow: the page\'s lap goes on the board as before; a lap far from the server\'s is logged; off does nothing',()=>{
  const diffLog=log(),k=lapKeeper({mode:'shadow',diffLog}),p={id:1,room:'race',name:'A'},values={start:0,track:0,round:0}
  let end=drive(k,p,values,500,3,500)
  // Three laps (newest first on the board's side): an honest one, a too fast one, a slow one; then one the server never saw.
  const laps=[4500,4000,4000]
  assert.equal(k.put(p,'race-ovaal',laps[2]+100,end),laps[2]+100)
  assert.equal(k.put(p,'race-ovaal',3000,end),3000)
  assert.equal(k.put(p,'race-ovaal',laps[0]+slack(laps[0])+50,end),laps[0]+slack(laps[0])+50)
  assert.equal(k.put(p,'race-ovaal',9999,end),9999)
  assert.deepEqual(k.counts.shadow,{puts:4,agree:1,diffs:{fast:1,slow:1,none:1}})
  assert.deepEqual(diffLog.lines.map(l=>[l[1],l[2].kind]),[['lap-diff','fast'],['lap-diff','slow'],['lap-diff','none']])
  assert.ok(k.summary());assert.equal(k.summary(),false)
  const off=lapKeeper({mode:'off'})
  end=drive(off,p,values,500,1)
  assert.equal(off.put(p,'race-ovaal',3000,end),3000);assert.equal(off.counts.laps,0)
})

// Over the socket: a test server (OFFLINE, :memory:; the leap guard is off there).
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
  const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
  const id=(await box.next(m=>m.id)).id
  const send=o=>s.send(JSON.stringify(o))
  let n=0
  const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
  send({who:null});await box.next(m=>m.who)
  const pos=g=>send({pos:{room:'race',...g,y:0,look:0,name:'P'+id,health:100,ride:'Sport',t:Date.now()}})
  pos(gate(0));await sync()
  send({change:{start:Date.now()-50,track:0,round:0},rev:0,seq:1});await box.next(m=>m.key==='race'&&m.seq===1)
  return {box,send,sync,pos,get err(){return err}}
}
async function lapOver(r){
  const t0=Date.now()
  for(let i=0;i<=gateCount;i++){
    if(i===gateCount)await new Promise(res=>setTimeout(res,Math.max(0,3600-(Date.now()-t0)))) // a lap the board takes (3 s at least)
    r.pos(gate(i));await r.sync()
  }
  return Date.now()-t0
}

test('over the socket: LAPS_SERVER=on puts the server\'s lap on the board, not the page\'s',{timeout:30000},async t=>{
  const r=await server(t,{LAPS_SERVER:'on'})
  const took=await lapOver(r)
  r.send({scores:{put:{game:'race-ovaal',value:3000,season:2}}})
  const got=(await r.box.next(m=>m.scores?.game==='race-ovaal'||m.scores?.error)).scores
  assert.ok(got.mine&&got.mine.value>=took&&got.mine.value<took+5000,JSON.stringify(got))
  assert.notEqual(got.mine.value,3000)
})

test('over the socket: shadow (the default) keeps the page\'s lap and logs a far one',{timeout:30000},async t=>{
  const r=await server(t)
  await lapOver(r)
  r.send({scores:{put:{game:'race-ovaal',value:3000,season:2}}})
  const got=(await r.box.next(m=>m.scores?.game==='race-ovaal')).scores
  assert.equal(got.mine.value,3000)
  await logged(()=>r.err,/"event":"lap-diff".*"kind":"fast".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
})
