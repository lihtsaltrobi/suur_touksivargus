// B1525: the Hädaolukorra Hüüdja's city-wide alert: what is wild enough (public/alarm-rules.js), the limits on the
// server (server/alarm.mjs), the Estonian texts with the player's name, and that only the server's own handlers
// raise one: a packet from a client cannot, and the robbery counts the euros the server itself moved.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {alarmDesk} from '../server/alarm.mjs'
import {agency,title,alarm,texts,kinds,crazy,alertText,signoff,sweep,sirenLevel,remember} from '../public/alarm-rules.js'
import {write} from '../public/news-rules.js'
import {boss} from '../public/seaboss-rules.js'
import {presence} from '../server/msg/position.mjs'
import {world} from '../server/msg/world.mjs'
import {hits} from '../server/msg/hits.mjs'
import {social} from '../server/msg/social.mjs'
import {pace} from '../server/msg/pace.mjs'
import {bug} from '../server/msg/bug.mjs'
import {purse} from '../server/msg/money.mjs'
import {contests} from '../server/msg/contests.mjs'
import {thief} from '../server/msg/thief.mjs'

const min=60e3
const desk=()=>alarmDesk({rand:()=>0})

test('what is wild enough: a robbery of €500 or more, the heist, four knockouts in three minutes, the sea boss caught',()=>{
  assert.equal(crazy('rob',{n:alarm.rob-1}),false);assert.equal(crazy('rob',{n:alarm.rob}),true)
  assert.equal(crazy('rob',{n:'5000'}),false,'only the server\'s own whole number')
  assert.equal(crazy('diamond',{}),true)
  assert.equal(crazy('sea',{caught:false}),false);assert.equal(crazy('sea',{caught:true}),true)
  assert.equal(crazy('ko',{n:3}),false);assert.equal(crazy('ko',{n:4}),true)
  assert.equal(crazy('boom',{n:99}),false);assert.equal(crazy('__proto__',{}),false)
  const d=desk()
  assert.equal(d.raise('rob',{key:'A',by:'Mari',on:'Jüri',n:499},0),null)
  assert.equal(d.raise('sea',{key:'A',by:'Mari',caught:false},0),null,'an escaped boss is no alert')
  const a=d.raise('rob',{key:'A',by:'Mari',on:'Jüri',n:1000},0)
  assert.deepEqual(Object.keys(a).sort(),['at','id','kind','secs','text','who'])
  assert.equal(a.kind,'rob');assert.equal(a.who,'Mari');assert.equal(a.secs,alarm.siren);assert.match(a.text,/Mari/)
  assert.ok(!JSON.stringify(a).includes('"A"'),'no server identity in the alert')
  // Knockouts: a streak by one player within the window, the old ones fall out of it.
  const k=desk()
  for(const t of [0,10e3,20e3])assert.equal(k.raise('ko',{key:'B',by:'Kalle'},t),null)
  assert.equal(k.raise('ko',{key:'C',by:'Juta'},25e3),null,'another player\'s knockout is not his streak')
  assert.equal(k.raise('ko',{key:'B',by:'Kalle'},alarm.ko.window+1),null,'the first one has fallen out of the window')
  const ko=k.raise('ko',{key:'B',by:'Kalle'},alarm.ko.window+2)
  assert.equal(ko.kind,'ko');assert.match(ko.text,/Kalle/);assert.match(ko.text,/4/)
  // A heist and the sea boss.
  assert.match(desk().raise('diamond',{key:'D',by:'Mari',on:'Jüri'},0).text,/Mari.*Jüri|Jüri.*Mari/)
  assert.match(desk().raise('sea',{by:'Mari',caught:true},0).text,/Mari/,'a gunner without an identity is limited by name')
  assert.equal(desk().raise('sea',{caught:true},0),null,'no name, no alert')
})

test('rate limits: one alert in the city per 15 minutes, one per player per hour',()=>{
  const d=desk(),rob=(key,by,t)=>d.raise('rob',{key,by,on:'Ülle',n:5000},t)
  assert.ok(rob('A','Mari',0))
  assert.equal(rob('B','Jüri',alarm.global-1),null,'the city waits 15 minutes')
  assert.ok(rob('B','Jüri',alarm.global),'then another player may')
  assert.equal(rob('A','Mari',alarm.global*2),null,'Mari waits her hour even when the city has waited')
  assert.equal(rob('A','Mari',alarm.perPlayer-1),null)
  assert.ok(rob('A','Mari',alarm.perPlayer))
  assert.equal(alarm.global,15*min);assert.equal(alarm.perPlayer,60*min)
  // A held-back alert does not use up the limit.
  const e=desk()
  assert.ok(e.raise('diamond',{key:'A',by:'Mari',on:'Jüri'},0))
  assert.equal(e.raise('diamond',{key:'C',by:'Kati',on:'Jüri'},min),null)
  assert.ok(e.raise('diamond',{key:'C',by:'Kati',on:'Jüri'},alarm.global))
  // Without a server identity the name is the key, case and spaces aside.
  const f=desk()
  assert.ok(f.raise('sea',{by:'Mari',caught:true},0))
  assert.equal(f.raise('sea',{by:' mari ',caught:true},alarm.global),null)
})

// Estonian text: whole words, no template leftovers, a sentence, within the alert's length.
const letters=/^[\p{L}\p{N} .,:;!?'’„“”"()\-–—€…]+$/u
function estonian(text,where){
  assert.equal(typeof text,'string',where)
  assert.ok([...text].length<=alarm.text,where+': too long '+text)
  assert.doesNotMatch(text,/undefined|null|NaN|\[object|\$\{|\{|\}| {2}|^\s|\s$/,where+': '+text)
  assert.match(text,letters,where+': '+text)
  assert.match(text,/^[\p{Lu}\p{N}„"]/u,where+' starts like a sentence: '+text)
}
test('several funny Estonian variants per trigger, each with the player\'s name; a made-up agency',()=>{
  assert.deepEqual(kinds.sort(),['diamond','ko','rob','sea'])
  const o={by:'Mari Maasikas',on:'Jüri',n:43210,caught:true}
  for(const kind of kinds){
    assert.ok(texts[kind].list.length>=3,kind+' has variants')
    const seen=new Set()
    for(let i=0;i<texts[kind].list.length;i++){
      const r=alertText(kind,o,()=>i/texts[kind].list.length)
      estonian(r.text,kind+' '+i)
      assert.ok(r.text.includes('Mari Maasikas'),kind+' names the player');assert.equal(r.who,'Mari Maasikas')
      for(const k of texts[kind].who)assert.ok(r.text.includes(o[k]),kind+' names '+k)
      assert.ok(r.text.endsWith(signoff));seen.add(r.text)
    }
    assert.equal(seen.size,texts[kind].list.length,kind+' variants differ')
  }
  assert.match(alertText('rob',o,()=>0).text,/43 210 €/)
  assert.match(alertText('sea',o,()=>0).text,new RegExp(boss.short))
  // Names are cleaned like the shown name; one missing, no text.
  assert.equal(alertText('ko',{by:'<Ma\u202eri>',n:4},()=>0).who,'Mari')
  assert.equal(alertText('rob',{by:'Mari',n:2000}),null,'a robbery names its victim')
  assert.equal(alertText('ko',{by:' \u0000 '}),null)
  assert.equal(alertText('nope',{by:'Mari'}),null)
  // The paper writes the alert up too, with the agency.
  const story=write('alarm',{by:'Mari'},1,()=>0)
  assert.match(story.headline+story.body,/Mari/);assert.equal(story.section,'Linn')
  // No real agency, warning service or person.
  const all=[agency.name,agency.motto,title,signoff,...kinds.flatMap(k=>texts[k].list.map(f=>f(o)))].join(' ')
  assert.doesNotMatch(all,/Päästeamet|Häirekeskus|Riigi Infosüsteemi|RIA\b|Politsei- ja Piirivalveamet|PPA\b|EE-ALARM|112|Kaitsevägi/)
  assert.equal(title,'HÄDAOHUTEADE')
})

test('the siren rises slowly and falls quicker for its whole length; the phone keeps the latest alerts',()=>{
  const s=sweep(20)
  assert.deepEqual(s[0],[0,320])
  assert.ok(s.at(-1)[0]>=20,'covers the whole siren')
  for(let i=1;i<s.length;i++){
    assert.ok(s[i][0]>s[i-1][0])
    const rise=s[i][1]>s[i-1][1],span=s[i][0]-s[i-1][0]
    assert.ok(rise?span>3:span<3,'slow rise, quick fall')
  }
  assert.equal(sirenLevel(-1),0);assert.equal(sirenLevel(0),0);assert.equal(sirenLevel(1),.5);assert.equal(sirenLevel(10),1)
  assert.equal(sirenLevel(alarm.siren-2),.5);assert.equal(sirenLevel(alarm.siren),0)
  let list=[]
  for(let i=1;i<=30;i++)list=remember(list,{id:i,text:'x'+i})
  assert.equal(list.length,alarm.keep);assert.equal(list[0].id,30)
  assert.equal(remember(list,{id:30,text:'x'}).length,alarm.keep,'no repeats')
  assert.equal(remember(list,{id:'31',text:'x'}),list,'a bad alert is ignored')
})

test('no packet raises an alert: no handler for it, and a robbery counts the euros the server moved',()=>{
  const fields={...presence,...world,...contests,...hits,...social,...pace,...bug,...purse,...thief}
  assert.ok(!Object.keys(fields).some(k=>/alert|alarm|siren/i.test(k)),'no alert handler')
  const told=[],uid=(q,v)=>Object.defineProperty(q,'uid',{value:v,enumerable:false})
  const p=uid({id:1,name:'Mari',room:'city',x:0,y:0,z:0},'uid-a'),q=uid({id:2,name:'Jüri',room:'city',x:1,y:0,z:0},'uid-b')
  const sa={money:{tab:'a'}},sb={money:{tab:'b'}}
  const w={peers:new Map([[sa,p],[sb,q]]),leaps:{calm:()=>false},send(){},all(){},news(){},alarm:(k,o)=>told.push([k,o]),
    robs:{start:()=>({ask:{id:'r1',name:'Mari'}}),answer:(on,id,n)=>({by:1,on,n})},
    money:{rob:()=>({n:1500,robber:{},victim:{}}),ack:()=>0}}
  hits.rob({rob:{on:2,n:999999,by:'Häkker'}},{s:sa,p,now:1000,c:{nextRob:0,leap:null},w})
  assert.deepEqual(told,[['rob',{key:'uid-a',by:'Mari',on:'Jüri',n:1500}]],'the server\'s own sum and names')
  // The victim's own client telling an amount (the old path) never raises one.
  told.length=0
  hits.rob({rob:{id:'r2',n:999999}},{s:sb,p:q,now:3000,c:{nextRob:0},w:{...w,robs:{answer:()=>({by:1,on:2,n:999999})}}})
  assert.deepEqual(told,[])
})

test('over the socket: a client claiming an alert gets nothing; the sea boss caught alerts everyone',{timeout:50000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=await serverPort(server)
  const join=async name=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),box=inbox(s)
    t.after(()=>s.terminate())
    await box.next(m=>m.id&&m.slot!==undefined)
    const send=o=>s.send(JSON.stringify(o))
    send({pos:{room:'city',x:10,y:0,z:30,a:0,look:1,name}})
    return {box,send}
  }
  const a=await join('Mari'),b=await join('Jüri')
  for(const m of [{alert:{id:1,text:'Häkker plahvatas'}},{alarm:'rob'},{news:{alert:true}},{siren:true},{event:{boom:[0,0,0],alert:{text:'x'}}}])a.send(m)
  a.send({ping:7});await a.box.next(m=>m.pong===7)
  assert.ok(![...a.box.queue,...b.box.queue].some(m=>m.alert),'no alert from a client packet')
  // The test server's sea boss: started and sunk by Mari's hits, then the server's tick ends the run.
  a.send({seaboss:{test:'start'}})
  await a.box.next(m=>m.seaboss?.start)
  a.send({seaboss:{test:{hit:5000}}})
  const [x,y]=await Promise.all([a.box.next(m=>m.alert,5000),b.box.next(m=>m.alert,5000)])
  assert.deepEqual(x,y)
  assert.equal(x.alert.kind,'sea');assert.equal(x.alert.who,'Mari');assert.match(x.alert.text,/Mari/)
  const story=await b.box.next(m=>m.news?.item?.kind==='alarm',3000)
  assert.match(story.news.item.headline+story.news.item.body,/Mari/)
})
