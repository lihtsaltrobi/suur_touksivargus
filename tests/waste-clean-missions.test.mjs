// B2111: the honest road's missions played from the city's table to the last evening, to each of the three ends, alone and with a friend; and the
// last evening of the family's road. Nobody stands in a wall or in a parked lorry. The ground is open here: over the real map it is dev/mission.mjs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {missionOf,shown,mayBegin} from '../public/missions.js'
import {faults} from '../public/mission-rules.js'
import {linesOf} from '../public/scene-rules.js'
import * as S from '../public/waste-story-rules.js'
import * as F from '../public/waste-family-rules.js'
import * as C from '../public/waste-clean-rules.js'
import {calls,again} from '../public/waste-clean-calls.js'
import {cast} from '../public/waste-story-people.js'
import {toYard} from '../public/waste-firm-places.js'
import {litter,sweep,guard,gust,W,G} from '../public/mission-clean.js'
import {pick} from '../dev/mission-bot.mjs'
import {world,party} from './mission-world.mjs'

const ids=[...C.order,C.LAST],all=ids.map(missionOf),parts=m=>m.steps.flatMap(s=>s.do)
test('the eight are one road: hidden until they are called for, paid by the minute, and each asks what it is there to ask',()=>{
  assert.equal(all.filter(Boolean).length,8)
  for(const m of all){
    assert.deepEqual(faults(m),[],m.id)
    assert.ok(m.owner&&m.side==='prygi'&&m.friend<=m.pay&&m.pay<=15*m.minutes&&m.minutes<=20,m.id);assert.ok(!shown(false).includes(m)&&!mayBegin(m,false));assert.ok(calls[m.id]?.text,m.id)
    for(const d of parts(m).filter(d=>d.kind==='choose'))assert.deepEqual(d.options.map(o=>o.id).sort(),Object.keys(C.decisions[d.id]).sort(),d.id)
    for(const l of [...parts(m).flatMap(linesOf),...m.steps.flatMap(s=>s.scene?.lines||[])]){assert.doesNotMatch(l.text,/ — |–|\?\?|!!/);assert.ok(l.text.length<=110,l.text)}
  }
  assert.deepEqual(Object.keys(again).sort(),Object.keys(C.jobs).sort())
  const asked=all.flatMap(m=>parts(m).filter(d=>d.kind==='choose').map(d=>d.id));assert.deepEqual([...asked].sort(),Object.keys(C.decisions).sort())
  // Each mission has a work of its own that none of the others has.
  const kinds=all.map(m=>new Set(parts(m).map(d=>d.kind)));for(const [id,k] of [['hange','haul'],['oovalve','guard'],['ajaleht','sneak'],['streik','blink'],['torm','gust'],['laulupidu','sweep']])assert.deepEqual(all.filter((m,i)=>kinds[i].has(k)).map(m=>m.id),[id],k)
  const lines=all.flatMap(m=>parts(m).flatMap(linesOf));for(const who of ['arvo','kaja','virve','saask','kolk','asta','villem','mari','tootaja'])assert.ok(lines.some(l=>l.who===who)&&(who==='tootaja'||cast[who]),who)
})
test('nobody has to walk into something solid, in the yard neither',()=>{
  // The yard's own (waste-firm-art.js): shed, bays, skips, bench, posts, the board; and the lorries' places, where things to pick up must not lie.
  const yard=[[-7,-13,11,4.6],[8,-13.4,12.4,4.6],[13,-3.4,2.4,6.1],[13,4.4,2.4,6.1],[-13.4,-8,.95,.95],[-12.5,-7.1,.95,.95],[.2,-10.2,1.3,.75],[9.4,14.6,1.9,.12],[-14.1,7.6,.85,6.1],...[0,1,2,3,4].map(k=>[-9+k*4.6,1,2.6,8.4])]
  for(const m of all)for(const s of m.steps){
    const spots=[...(s.stand||[]).filter(q=>!q.sit).map(q=>q.at),...(s.show||[]).map(q=>q.at),...s.do.flatMap(d=>[...d.spots||[],...d.items||[],...d.targets||[],...['sneak','escape','carry'].includes(d.kind)?[d.to]:[]])].filter(Boolean)
    for(const q of [s.cp,...spots]){
      for(const [x,z,w,d,a=0] of m.solid||[]){const dx=q.x-x,dz=q.z-z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);assert.ok(Math.abs(u)>w/2+.1||Math.abs(v)>d/2+.1,m.id+' '+s.id+' stands in something at '+u.toFixed(1)+','+v.toFixed(1))}
      const [u,v]=toYard(q.x,q.z);if(Math.abs(u)>15||Math.abs(v)>16.6)continue
      for(const [a,b,w,d] of yard)assert.ok(q===s.cp||Math.abs(u-a)>w/2+.1||Math.abs(v-b)>d/2+.1,m.id+' '+s.id+' in the yard at '+u.toFixed(1)+','+v.toFixed(1))
    }
  }
})
test('guard, gust and sweep: nobody shoos from afar, a blast takes what is not held, litter is the same everywhere',()=>{
  const g=missionOf('oovalve').steps[0].do.find(d=>d.kind==='guard'),env={ground:null,now:0},one=(x,z)=>({m:1,x,z,up:true,near:true,room:'city'})
  let s=guard.begin(g,{players:1,now:0}),t=0;const far=one(g.targets[0].x+300,g.targets[0].z);let r={};while(!r.lost&&!r.done&&(t+=250)<200e3)r=guard.tick(s,g,[far],t,.25,env);assert.ok(r.lost,'nobody there: it is lost')
  s=guard.begin(g,{players:1,now:0});t=0;while(!s.foes.some(f=>f.mode==='in')&&(t+=250)<60e3)guard.tick(s,g,[far],t,.25,env)
  const i=s.foes.findIndex(f=>f.mode==='in');assert.equal(guard.act(s,g,far,{do:'shoo',i},t,env),'far');assert.equal(guard.act(s,g,one(s.foes[i].x+G.reach,s.foes[i].z),{do:'shoo',i},t,env),'ok');assert.equal(guard.act(s,g,one(s.foes[i].x,s.foes[i].z),{do:'shoo',i},t,env),'none')
  const w=missionOf('torm').steps[1].do[0],q=one(w.items[0].x,w.items[0].z);s=gust.begin(w,{players:1,now:0});assert.equal(gust.act(s,w,q,{do:'take',i:0},0),'ok');assert.equal(gust.act(s,w,q,{do:'hold'},0),'none','not before it is heard')
  gust.tick(s,w,[q],s.at+10,.25,env);assert.equal(s.items[0].by,0);assert.equal(s.torn,1)
  s=gust.begin(w,{players:1,now:0});gust.act(s,w,q,{do:'take',i:0},0);assert.equal(gust.act(s,w,q,{do:'hold'},s.at-W.warn+10),'ok');gust.tick(s,w,[q],s.at+10,.25,env);assert.equal(s.items[0].by,1)
  for(const d of parts(missionOf('laulupidu')).filter(d=>d.kind==='sweep')){const l=litter(d);assert.equal(l,litter(d));assert.ok(l.every(o=>Math.hypot(o.x-d.field.x,o.z-d.field.z)<30));const b=sweep.begin(d,{players:2,now:0});assert.equal(sweep.view(b,d).n,d.n[0]+d.n[1])}
})
// The streets from the yard to Punane go far round: whoever sits in the lorry there is still seen to sit in it (B2111).
test('the glass on the roof: a driver on the long way round still counts as driving, one far off elsewhere does not',()=>{
  const g=world({testState:false});for(const k in pick)delete pick[k];Object.assign(pick,{hind:'aus',lubadus:'tosi'})
  g.w.wasteStory={may:()=>true,choseOf:()=>({...base}),workerOf:()=>null,state:()=>null,view:()=>null,answers:()=>null,won:()=>({})}
  const m=missionOf('hange'),[a]=party(g,1,null,m.start);a.ask({mission:{start:m.id}},400);assert.equal(a.errors.length,0,String(a.errors))
  const on=()=>m.steps[a.view.step].do[a.view.part].kind==='haul'&&a.view.s;for(let i=0;i<400&&!on();i++)g.run(500);assert.ok(on(),'the haul has begun')
  a.bot=false;const drive=(x,z)=>{Object.assign(a.p,{ride:'BinLorry',speed:14});for(let i=0;i<120&&Math.hypot(a.p.x-x,a.p.z-z)>1;i++){const l=Math.hypot(x-a.p.x,z-a.p.z),k=Math.min(1,14/l);a.p.x+=(x-a.p.x)*k;a.p.z+=(z-a.p.z)*k;a.p.active=g.now;g.run(1000)}}
  drive(5855,849);assert.equal(a.view.s.in,1);drive(5532,440);assert.equal(a.view.s.in,1,'790 m off the straight way');drive(4900,100);assert.equal(a.view.s.in,0)
})
const base={kapp:'saasele',raamat:'saasele',peatus:'ise',toost:'vait',koht:'leiavad',virve:'jaab',kasi:'tass'}
const ways={
  aukodanik:{hind:'aus',lubadus:'tosi',villem:'tee',lugu:'tosi',aeg:'hoiata',streik:'ise',abi:'kool',pidu:'tops',ots:'aukodanik'},
  kuningas:{hind:'kallis',lubadus:'vana',villem:'palka',lugu:'luik',aeg:'koik',streik:'maksa',abi:'luik',pidu:'rahvas',ots:'kuningas'},
  labidas:{hind:'alla',lubadus:'koik',villem:'politsei',lugu:'vale',aeg:'kenno',streik:'murdjad',abi:'oma',pidu:'saast',ots:'labidas'}
}
for(const [end,want] of Object.entries(ways))for(const n of end==='aukodanik'?[1,2]:[1])test(`the honest road to „${end}“, ${n===1?'alone':'with a friend'}`,()=>{
  const g=world({testState:false});for(const k in pick)delete pick[k];Object.assign(pick,want)
  let s={...S.fresh(0),done:[...S.order],end:'aus',chose:{...base}},aus=C.fresh(0);if(end==='labidas')aus={...aus,fallen:true} // Virve said stop and was not heard (waste-clean.test.mjs)
  const seen=new Set()
  g.w.wasteStory={may:(who,id)=>[...C.order,C.LAST].find(q=>!s.done.includes(q))===id,choseOf:()=>({...s.chose,...C.hints(s.chose,aus)}),workerOf:()=>({name:'Katre',look:1,profile:{model:1}}),state:()=>null,view:()=>null,
    answers:(who,part,v,chose)=>C.answers(chose,part,v,{fame:60,late:0}),won(who,id,chose){s={...s,done:[...s.done,id],chose:{...s.chose,...chose}};return {}}}
  const players=party(g,n,null,all[0].start),[a,friend]=players,cash=players.map(q=>q.cash())
  for(const m of all){
    for(const [i,q] of players.entries())Object.assign(q.p,{x:m.start.x+i,z:m.start.z,ride:'',dead:0})
    g.run(1000);a.ask({mission:{start:m.id}},400);assert.equal(a.errors.length,0,m.id+' '+a.errors)
    const t0=g.now;let at=''
    const over=g.run(25*60e3,()=>{at=a.view?.step+'/'+a.view?.part;if(a.view)seen.add(m.id+'/'+m.steps[a.view.step]?.id);return !!a.view?.result})
    assert.ok(over&&a.view.result==='won',m.id+' ends: '+a.view?.result+' at '+at+' '+JSON.stringify(a.view?.s||{}).slice(0,300)+' '+(a.view?.why||''))
    if(process.env.LOUD)console.log(end,n,m.id,((g.now-t0)/60e3).toFixed(1)+' min','try '+a.view.try)
    g.run(16e3)
  }
  for(const k in want)assert.equal(s.chose[k],want[k],k)
  assert.equal(s.chose.linn,C.answers(want,'lubadus',want.lubadus,{fame:60,late:0}).linn);assert.ok(seen.has('viimane/'+{aukodanik:'pronks',kuningas:'kroon',labidas:'labidas'}[end]));assert.ok(seen.has('torm/'+want.abi))
  assert.equal(a.cash()-cash[0],all.reduce((n,m)=>n+m.pay,0));if(friend)assert.equal(friend.cash()-cash[1],all.reduce((n,m)=>n+m.friend,0))
  g.done()
})
