// B1363: hostile values in every message field and sub-key must never stop the server.
// One packet used to kill it ({"pos":{...,"boat":{"toString":1}}}). Each fuzz packet carries a valid
// snapshot plus one field whose value (or one nested key of a plausible value) is replaced by a hostile
// value; after every batch the server must still answer a ping, a bystander must keep getting
// updates, and no handler may log a caught error (the dispatcher's safety net must stay unused).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {validState,validParry,validShots,droneOf,playerName,validBus,bounded} from '../server/state.mjs'
import {validLayout,catalog} from '../public/plugins/home/layout.js'
import {validate,types,places,plan} from '../public/events-rules.js'
import {syncedPet,moods} from '../public/pet-rules.js'
import {scoreRound} from '../public/math-rules.js'
import {empty,sit,start,shuffle,validTable} from '../public/plugins/kasiino/pokker/rules.js'
import {validWealth} from '../public/bank-rules.js'
import {appearance} from '../public/appearance.js'
import {hitchOf} from '../public/hitch-rules.js'
import {seatOf} from '../public/seats.js'
import {validHeli} from '../public/heli-rules.js'
import {validFood} from '../public/bite-rules.js'
import {validAct} from '../public/fists.js'
import {activity} from '../public/away-rules.js'
import {validBoat} from '../public/boat-rules.js'

const deep=n=>JSON.parse('{"a":'.repeat(n)+'1'+'}'.repeat(n)),nest=n=>JSON.parse('['.repeat(n)+']'.repeat(n))
const own=(k,v)=>Object.defineProperty({},k,{value:v,enumerable:true}) // JSON keeps an own __proto__ key
const hostile=[null,true,false,0,-1,1.5,1e308,-1e308,'NaN','Infinity','-Infinity','','x'.repeat(300),'x'.repeat(9000),
  '__proto__','constructor','toString','hasOwnProperty','valueOf','0,0,0','a:1',
  [],[null],[1,2,3,4,5,6],[[[]]],Array(40).fill({toString:1}),
  {},{toString:1},{valueOf:1},{toString:1,valueOf:1,toJSON:1},{length:1e9},deep(300),nest(1000),
  own('__proto__',{polluted:1}),{constructor:{prototype:{polluted:1}}},{hasOwnProperty:1}]
const pos=(name='Fuzz',room='city')=>({room,x:10,y:0,z:30,a:0,look:1,name,t:0})
// A plausible value per field, so the fuzz reaches past the first type check into the nested keys.
const fields={
  ping:1,toggleChill:true,
  pos:{...pos(),ride:'Car',carry:false,moving:true,profile:{skin:1,hair:2,top:3},health:90,color:255,lean:.1,swimming:false,
    bench:'b1',wear:1,tyres:1,dirt:.5,weapon:1,aim:true,climb:false,cab:true,patrol:false,vest:true,speed:5,seat:{driver:1,seat:1},
    hitch:{at:1,look:1},drone:{x:10,y:5,z:30,a:0},heli:{rotor:1,tilt:0},boat:'kala',bus:'1:5',safe:1,rep:3,pet:{kind:'dog',x:1,z:1},
    jump:0,landed:0,fallAngle:0,fall:0,dead:0,food:{kind:'pirukas',bites:2},act:{k:'wave',at:0}},
  foot:{...pos(),moving:false,profile:{skin:1,fit:[0,0,0,0,0,0],gym:5,kit:1},heli:{s:1,p:0,r:0},boat:'kala',bus:'1:5',
    pet:{k:'dog',b:2,n:'Muki',m:'seltsiv',x:11,y:0,z:30,a:0,e:'sit',s:1},food:{k:'pirukas',left:2},act:{k:'dodge',t:0,d:1},drone:{x:10,y:5,z:30,a:0},input:0},
  air:'take',
  who:'x'.repeat(32),
  pickup:{take:'c1',drop:{kind:'gun',x:10,y:0,z:30}},
  rikkad:{page:0,write:'Korjab pudeleid.',test:true},
  wealth:{cash:10,bank:20,at:'swed',cheat:false},
  fallen:true,candle:{spot:0,id:'c1'},
  math:{start:true,submit:{answers:[1,2,3]},shift:1},
  gather:{create:{type:'party',title:'Pidu',text:'tule',place:'p',where:'w',x:1,z:1,at:0,len:1,clock:1,cityAt:1},rsvp:1,cancel:1},
  seaboss:{hit:'gun',test:{hit:1}},
  election:{join:'p',vote:'Ann',act:true,test:{at:0}},
  build:{claim:'plot1',step:{plot:'plot1',stage:1}},
  like:1,pop:true,
  rob:{on:1,id:'r1',n:1},
  spray:{x:10,y:1.35,z:31,a:0,text:'hei',color:1},
  contact:{id:'1,2,3',x:10,y:0,z:30},
  strike:{id:1,k:'punch',x:10,y:0,z:30},
  change:{'ride:a':{id:'a',type:'Car',x:1,z:1,a:0},g:{seats:[1]},scores:[1,2],teams:{a:1},turn:1},
  phone:{hello:{token:'t'.repeat(32),name:'Fuzz'},del:1,read:'x'},
  dm:{to:'abcdefghijkl',text:'tere'},
  chat:'tere',
  apartment:{open:'k'.repeat(22),buy:true,save:{items:[{id:'sofa',x:1,z:1,a:0}]}},
  event:{trace:[1,2,3,4,5,6],traces:[[1,2,3,4,5,6]],grenade:[10,0,30,1,1,1],bomb:[1,1,1,1,1,1],boom:[1,1,1],w:1,
    hit:1,droneHit:{id:1},tyre:{to:1,wheel:0},parry:{to:1,k:'punch'}},
}
// Key paths of a plain value, to depth 3.
const paths=(v,depth=1)=>!v||typeof v!=='object'||depth>3?[]:Object.keys(v).flatMap(k=>[[k],...paths(v[k],depth+1).map(q=>[k,...q])])
// Every packet: the whole field hostile, then each nested key (to depth 3) of the plausible value.
function* packets(){
  const names=['Fuzz','__proto__','constructor','toString','hasOwnProperty']
  let i=0
  const wrap=(f,v)=>{const name=names[i++%names.length];if(f==='foot')f='pos';return f==='pos'?{pos:{...v,name:v?.name===undefined?name:v.name}}:{pos:pos(name),[f]:v,seq:1,rev:0}}
  for(const [f,plain] of Object.entries(fields)){
    for(const h of hostile)yield wrap(f,h)
    for(const path of paths(plain))for(const h of hostile){
      const copy=structuredClone(plain);let o=copy
      for(const k of path.slice(0,-1))o=o[k]
      o[path.at(-1)]=h;yield wrap(f,copy)
    }
    // Packet-level keys some handlers read beside their own field.
    if(f==='change')for(const h of hostile){yield {pos:pos(),change:{},seq:h,rev:0};yield {pos:pos(),change:{},seq:1,rev:h}}
  }
  // The snapshot's room picks which room state change validates.
  for(const room of ['arena','horse','kasiino'])for(const h of hostile)yield {pos:pos('Fuzz',room),change:{g:h,scores:h,teams:h,turn:h,attempt:h,challenge:h,end:1},seq:1,rev:0}
  for(const h of hostile)yield h // the whole packet
}

test('hostile values in any message field never stop the server',{timeout:30000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  let log='',dead=null
  server.stderr.on('data',d=>{log+=d})
  server.on('exit',code=>{dead=code})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const sockets=new Set()
  t.after(()=>{for(const s of sockets)s.terminate()})
  const wait=async(check,what)=>{for(let i=0;i<500;i++){if(dead!==null)assert.fail('server exited ('+dead+') '+what+'\n'+log.slice(-2000));const r=check();if(r)return r;await new Promise(r=>setTimeout(r,10))}assert.fail('timed out '+what+'\n'+log.slice(-2000))}
  const join=async()=>{
    const s=new WebSocket(url),got=[];sockets.add(s)
    s.on('message',d=>got.push(JSON.parse(d)))
    try{await once(s,'open')}catch(e){await new Promise(r=>setTimeout(r,100));assert.fail('cannot connect ('+e.message+', server '+(dead===null?'up':'exited '+dead)+')\n'+log.slice(-2000))}
    s.on('error',()=>{})
    await wait(()=>got.length,'joining')
    return {s,got,send:o=>s.send(JSON.stringify(o)),close:()=>{s.terminate();sockets.delete(s)}}
  }
  let n=0
  // A socket the server closed (three throws, or a packet over 16 kB) is checked through the bystander.
  const alive=async(c,what)=>{
    const k=++n;if(c.s.readyState===1)c.send({ping:k})
    await wait(()=>c.got.some(o=>o.pong===k)||c.s.readyState>1,what)
    if(c!==bystander&&!c.got.some(o=>o.pong===k))await alive(bystander,what)
  }
  const bystander=await join()
  bystander.send({pos:pos('Bystander')})
  const all=[...packets()]
  // Four workers; each connection sends a batch well under its 100 message credits, proves the server
  // still answers, then makes way for a fresh one.
  let next=0,sent=0
  const worker=async()=>{
    while(next<all.length){
      const c=await join(),batch=all.slice(next,next+=24)
      for(const m of batch)if(c.s.readyState===1){c.send(m);sent++}
      await alive(c,'after '+JSON.stringify(batch).slice(0,300))
      c.close()
    }
  }
  await Promise.all([worker(),worker(),worker(),worker()])
  assert.ok(sent>all.length*.95,'most packets went out: '+sent+'/'+all.length)
  // Timers (the 66 ms broadcast, robbery asks, the sea boss) handle the stored values too.
  await new Promise(r=>setTimeout(r,300))
  await alive(bystander,'at the end')
  const before=bystander.got.filter(o=>o.players).length
  await wait(()=>bystander.got.filter(o=>o.players).length>before+1,'bystander updates')
  assert.equal(dead,null)
  assert.doesNotMatch(log,/"event":"(handler-error|uncaughtException|unhandledRejection)"/,'a handler threw (caught by the dispatcher):\n'+log.slice(0,3000))
  console.log('# fuzz packets',all.length)
})

test('the validators behind those fields never throw on hostile values',()=>{
  const now=Date.now(),here={room:'city',x:10,y:0,z:30,a:0}
  let g=empty();g=sit(g,0,1,100,now);g=sit(g,3,2,100,now);g=start(g,shuffle(),now)||g
  // Each runs behind the same guards as in its handler: validState always gets {...values,...m.change},
  // validShots a bounded object, droneOf and activity a snapshot whose x, y, z are already finite.
  const checks=[
    ['layout',{wall:'#ffffff',tint:'#ffffff',floor:'wood',items:[{t:Object.keys(catalog)[0],r:0,x:0,z:0}]},v=>validLayout(v)],
    ['event',{type:types[0].id,title:'Pidu',text:'tule',place:places[0].id,at:now+60000,len:plan.lens[0],clock:'city',cityAt:'12:00'},v=>validate(v,now,here)],
    ['event here',{type:types[0].id,title:'Pidu',place:'here',at:now+60000,len:plan.lens[0]},v=>validate(v,now,here)],
    ['pet',{k:'dog',b:2,n:'Muki',m:Object.keys(moods)[0],x:11,y:0,z:30,a:0,e:'sit',s:1},v=>syncedPet(v,here)],
    ['math',[[1,500],[2,1000]],v=>scoreRound(1,v,5000)],
    ['poker',g,v=>validTable(v)],
    ['city',{crate0:{x:1,y:1,z:1},'jar:ootesaal':{x:1,z:1,sum:5},heli:{x:1,y:1,z:1,a:0,owner:1},
      'ride:a':{id:'a',type:'Car',x:1,z:1,a:0,sank:0,turbo:true,wear:1,tyres:1,color:1,charge:.5,parked:1}},v=>validState('city',{...v})],
    ['arena',{scores:[1,2],teams:{a:0},end:1,round:1},v=>validState('arena',{...v})],
    ['horse',{turn:1,challenge:true,attempt:{x:1,z:1,X:1,Z:1,t:1,by:1},scores:{a:1}},v=>validState('horse',{...v})],
    ['parry',{to:1,k:'punch'},v=>validParry(v,{by:1,at:now},now)],
    ['shots',{trace:[1,2,3,4,5,6],traces:[[1,2,3,4,5,6]],grenade:[1,2,3,4,5,6],bomb:[1,2,3,4,5,6],boom:[1,2,3],w:0,tyre:{wheel:0,to:1}},v=>v&&bounded(v)&&typeof v==='object'&&validShots(v)],
    ['drone',{room:'city',ride:'',seat:null,drone:{x:10,y:5,z:30,a:0}},v=>v&&typeof v==='object'&&droneOf({...v,x:10,y:0,z:30})],
    ['wealth',{cash:1,bank:2,at:'swed',cheat:true},v=>validWealth(v)],
    ['profile',{skin:1,model:1,hair:1,gear:1,hairColor:1,fit:[0,0,0,0,0,0],bag:1,jewel:1,gym:5,kit:1,outfit:1},v=>appearance(v)],
    ['seat',{seat:{with:1,at:1},hitch:{at:1,look:1},ride:'Car'},v=>[seatOf(v),hitchOf(v)]],
    ['bits',{heli:{s:1,p:0,r:0},food:{k:'pirukas',left:2},act:{k:'dodge',t:now,d:1},boat:'kala',bus:'1:5',name:'Ann'},
      v=>v&&typeof v==='object'&&[validHeli(v.heli),validFood(v.food),validAct(v.act,now),validBoat(v.boat),validBus(v.bus),playerName(v.name)]],
    ['activity',{ride:'Car',speed:5,moving:false,input:now},v=>v&&typeof v==='object'&&activity(0,{...v,x:10,z:30},{x:0,z:0},now)],
  ]
  let n=0
  for(const [what,plain,run] of checks){
    for(const h of hostile){n++;assert.doesNotThrow(()=>run(h),what+' = '+JSON.stringify(h)?.slice(0,80))}
    for(const path of paths(plain))for(const h of hostile){
      const copy=structuredClone(plain);let o=copy
      for(const k of path.slice(0,-1))o=o[k]
      o[path.at(-1)]=h;n++
      assert.doesNotThrow(()=>run(copy),what+'.'+path.join('.')+' = '+JSON.stringify(h)?.slice(0,80))
    }
  }
  assert.ok(n>3000)
})
