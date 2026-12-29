// B2071: seeing a home before one buys it: the rules (every home has a tour that ends), and over the socket: an agreement,
// the door, a friend along, nothing to change or stay in, buying on the spot, and nothing left hanging.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {readPlayerRow} from '../public/player-rows.js'
import {listings,byId,starter,plan} from '../public/plugins/maakler/rules.js'
import {catalog,bounds} from '../public/plugins/home/layout.js'
import * as R from '../public/showing-rules.js'
import {homes} from '../public/luxury-rules.js'
import {showingField,endShowing} from '../server/msg/showing.mjs'
import {here,moved,leave} from '../server/msg/homelock.mjs'

test('an agreement: at once or later, then half an hour of waiting',()=>{
  assert.equal(R.book('pikk',5,0),null)
  for(const w of R.waits){const b=R.book('pikk',w.id,1000);assert.equal(R.stateOf(b,1000),w.after?'early':'now');assert.equal(R.stateOf(b,b.from),'now');assert.equal(R.stateOf(b,b.until+1),'late')}
  assert.equal(R.stateOf(null,0),'')
})
test('the tour of every home says something in every room, tells a flaw and ends',()=>{
  const all=new Set(R.lines());for(const s of all)assert.ok(!/\d|[{}€]/.test(s)&&s.length<110,s)
  for(const l of listings){
    const g=R.guide(l),heard=[],list=R.zones(l);let now=0
    const say=(x,z,f)=>{for(let i=0;i<200;i++){now+=250;const s=g.tick(x,z,now,f);if(s)heard.push(s)}}
    say(0,l.d/2-1.5);for(const q of list){
      let at=null;for(let i=1;i<8&&!at;i++)for(let j=1;j<8&&!at;j++){const x=q.x+(i/8-.5)*q.w,z=q.z+(j/8-.5)*q.d;if(R.zoneAt(l.house?list.filter(o=>o.f===q.f):list,x,z)===q)at=[x,z,q.f]}
      assert.ok(at,l.id+' '+q.kind);say(...at)
    }
    assert.ok(g.done&&!g.left.length,l.id);assert.ok(heard.length>=new Set(list.map(z=>z.kind)).size+3&&heard.length<=9,l.id+' '+heard.length)
    assert.equal(new Set(heard).size,heard.length);for(const s of heard)assert.ok(all.has(s),s)
  }
})
test('the broker goes ahead of the visitor, in every home, through no wall and no furniture, and stands before them',()=>{
  for(const l of listings){
    const boxes=starter(l).items.filter(q=>!catalog[q.t].flat&&!q.f).map(q=>({x:q.x,z:q.z,...bounds(q)})),walls=plan(l).walls,door=l.house?{x:0,z:3.5}:{x:0,z:l.d/2-1.5},f=R.leader(l,boxes,.7,door.z-1.2),list=l.house?R.zones(l,0):R.zones(l)
    const hit=b=>Math.abs(f.at.x-b.x)<b.w/2+.1&&Math.abs(f.at.z-b.z)<b.d/2+.1
    for(const q of [door,...list,...[...list].reverse()]){
      for(let i=0;i<(l.house?1400:700);i++){f.step(q.x,q.z,0,1/60);if(i>60)assert.ok(![...boxes,...walls].some(hit)&&Math.abs(f.at.x)<l.w/2&&Math.abs(f.at.z)<l.d/2,l.id+' '+f.at.x+','+f.at.z)}
      const d=Math.hypot(f.at.x-q.x,f.at.z-q.z);assert.ok(d>.6&&d<5&&!f.at.moving,l.id+' '+q.kind+' '+d)
    }
  }
})
test('in a home of several floors the broker takes the stairs after the visitor, to each floor and down again',()=>{
  for(const l of listings.filter(l=>l.house)){
    const h=homes[l.house],items=starter(l).items.filter(q=>!catalog[q.t].flat).map(q=>({x:q.x,z:q.z,f:q.f||0,...bounds(q)})),b=R.follow(l,items,h.spawn.x,h.spawn.z),n=h.floors.length
    for(const f of [...Array(n).keys(),...[...Array(n-1).keys()].reverse()]){
      const q=R.zones(l,f)[0]||h.floors[f].zones[0];let y=b.at.y
      for(let i=0;i<60*70&&(b.floor!==f||b.at.moving||i<60);i++){b.step(q.x,q.z,0,1/60,f);assert.ok(Math.abs(b.at.y-y)<.1,l.id+' no leap');y=b.at.y}
      assert.equal(b.floor,f,l.id+' '+f);assert.ok(Math.abs(b.at.y-h.floors[f].y)<.01);const hit=[...h.floors[f].walls,...items.filter(o=>o.f===f)].find(o=>Math.abs(b.at.x-o.x)<o.w/2+.05&&Math.abs(b.at.z-o.z)<o.d/2+.05);assert.ok(!hit,l.id+' '+f+' '+JSON.stringify(hit))
    }
  }
})
const world=()=>{
  const out=[],peers=new Map(),w={peers,send:(s,m)=>out.push([s,m]),homes:{owned:()=>[]},locks:{locked:()=>true,locks:()=>({})}}
  const add=(uid,o={})=>{const s={},p={uid,room:'city',x:0,z:0,...o};peers.set(s,p);return {s,p,say:(m,now)=>{out.length=0;showingField.showing({showing:m},{s,p,now,c:{credits:99},w});return out.filter(q=>q[0]===s).map(q=>q[1].showing)}}}
  return {w,add,out}
}
test('late, early, far away, riding: the broker lets nobody in; leaving ends it',()=>{
  const {w,add}=world(),a=add('u1'),l=byId.rapla,at={x:l.x,z:l.z}
  assert.ok(a.say({enter:true},0)[0].error);assert.ok(a.say({book:'nope',wait:0},0)[0].error);assert.ok(a.say({book:'rapla',wait:7},0)[0].error)
  a.say({book:'rapla',wait:10},0);Object.assign(a.p,at)
  assert.match(a.say({enter:true},1000)[0].error,/ei ole veel/)
  a.p.x+=500;assert.match(a.say({enter:true},11*R.minute)[0].error,/ukse juurde/);Object.assign(a.p,at,{ride:{}})
  assert.match(a.say({enter:true},11*R.minute)[0].error,/jalgsi/);a.p.ride=null
  assert.match(a.say({enter:true},41*R.minute)[0].error,/läks juba ära/);assert.equal(a.say({view:true},41*R.minute)[0].booked,null)
  a.say({book:'rapla',wait:0},0);assert.equal(a.say({enter:true},10).at(-1).in.id,'rapla')
  assert.ok(here(a.p).show&&a.p.open);moved(w,a.p,'maakler',100);assert.ok(here(a.p))
  moved(w,a.p,'city',6000);assert.equal(here(a.p),null);assert.equal(a.p.home,undefined);assert.equal(endShowing(w,a.p,'time'),false)
  assert.equal(a.say({view:true},7000)[0].booked,null)
  // The time is up: everybody is out.
  a.say({book:'rapla',wait:0},0);a.say({enter:true},10);assert.equal(endShowing(w,a.p,'time'),true);assert.equal(here(a.p),null);assert.equal(a.p.open,undefined)
})
test('a viewing over the socket, with a friend, and the purchase on the spot',{timeout:40000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(async()=>{if(server.exitCode===null&&server.signalCode===null){const gone=once(server,'exit');server.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(server);let n=0
  const open=async(name,tab)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate());const id=(await box.next(m=>m.id)).id
    s.send(JSON.stringify({who:null,playerRows:1}));await box.next(m=>m.who);s.send(JSON.stringify({money:{hello:{tab}}}));await box.next(m=>m.money?.hello)
    const send=o=>s.send(JSON.stringify(o)),sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    return {id,box,send,sync,pos:async o=>{send({pos:{room:'city',y:0,a:0,look:0,name,...o}});await sync()},
      ask:async(o,k,pred)=>{await new Promise(r=>setTimeout(r,160));box.queue.length=0;send(o);return (await box.next(m=>m[k]&&pred(m[k])))[k]},
      row:async q=>{box.queue.length=0;return (await box.next(m=>m.players)).players.map(readPlayerRow).find(o=>o.id===q)}}
  }
  const l=listings.filter(q=>q.price<=250).sort((x,y)=>x.price-y.price)[0],a=await open('Anu','tab-aaaaaaaa'),b=await open('Berit','tab-bbbbbbbb')
  await a.pos({x:l.x+3,z:l.z});await b.pos({x:l.x+4,z:l.z})
  assert.equal((await a.ask({showing:{book:l.id,wait:0}},'showing',m=>m.booked)).booked.id,l.id)
  const go=(await a.ask({showing:{enter:true}},'showing',m=>m.in||m.error)).in;assert.equal(go.id,l.id);await a.pos({x:0,z:1,room:'maakler'})
  assert.equal((await b.row(a.id)).open,true)
  const v=(await b.ask({door:{visit:a.id}},'door',m=>m.visit||m.error)).visit
  assert.equal(v.show,go.ends);assert.equal(v.layout,null);assert.equal(v.tag,go.tag);await b.pos({x:0,z:1,room:'maakler'})
  assert.equal((await b.row(a.id)).home,(await a.row(b.id)).home)
  // Nothing to change, to unlock or to own by being there.
  assert.ok((await a.ask({estate:{save:{id:l.id,layout:starter(l)}}},'estate',m=>m.op==='save')).error)
  assert.ok((await a.ask({door:{lock:{id:l.id,locked:false}}},'door',m=>m.error)).error)
  assert.ok((await a.ask({door:{enter:l.id}},'door',m=>m.error)).error)
  // Bought from inside: the look round ends for both, and the home is the buyer's.
  assert.equal((await a.ask({estate:{buy:l.id}},'estate',m=>m.bought||m.error)).bought,l.id)
  assert.equal((await a.box.next(m=>m.showing?.end)).showing.end,'bought')
  assert.equal((await b.box.next(m=>m.door?.out)).door.out,'left')
  assert.equal((await a.ask({door:{enter:l.id}},'door',m=>m.home||m.error)).home,l.id)
  assert.ok((await a.ask({showing:{book:l.id,wait:0}},'showing',m=>m.error)).error)
})
