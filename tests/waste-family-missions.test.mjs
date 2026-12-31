// B2110: the eight missions of the family's road played from the first call to the end, whoever the traitor is and whether they are found out, alone
// and with a friend; what one told comes back, and nobody stands in a wall. The ground is open here: over the real map it is dev/mission.mjs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {missionOf,shown,mayBegin} from '../public/missions.js'
import {linesOf} from '../public/scene-rules.js'
import * as S from '../public/waste-story-rules.js'
import * as F from '../public/waste-family-rules.js'
import * as C from '../public/waste-clean-rules.js'
import {calls} from '../public/waste-family-calls.js'
import {cast} from '../public/waste-story-people.js'
import {pick} from '../dev/mission-bot.mjs'
import {world,party} from './mission-world.mjs'

const all=F.order.map(missionOf)
test('the eight are one road: hidden until they are called for, paid by the minute, and each asks what it is there to ask',()=>{
  assert.equal(all.filter(Boolean).length,8)
  for(const m of all){
    assert.ok(m.owner&&m.side==='prygi'&&m.friend<=m.pay&&m.pay<=15*m.minutes&&m.minutes<=20,m.id);assert.ok(!shown(false).includes(m)&&!mayBegin(m,false));assert.ok(calls[m.id]?.text,m.id)
    for(const d of m.steps.flatMap(s=>s.do).filter(d=>d.kind==='choose'))assert.deepEqual(d.options.map(o=>o.id).sort(),Object.keys(F.decisions[d.id]).sort(),d.id)
    for(const l of m.steps.flatMap(s=>s.do.flatMap(linesOf))){assert.doesNotMatch(l.text,/ — |–|\?\?|!!/);assert.ok(l.text.length<=110)}
  }
  const asked=all.flatMap(m=>m.steps.flatMap(s=>s.do).filter(d=>d.kind==='choose').map(d=>d.id));assert.deepEqual([...asked].sort(),Object.keys(F.decisions).sort())
  const lines=all.flatMap(m=>m.steps.flatMap(s=>s.do.flatMap(linesOf)));for(const who of ['vanahaerra','kenno','leida','virve','saask','kolk','tootaja','asta','villem','toivo'])assert.ok(lines.some(l=>l.who===who)&&(who==='tootaja'||cast[who]),who)
  // The work of the steps is of many kinds: a new step in the family is another play, not a larger sum.
  const kinds=new Set(all.flatMap(m=>m.steps.flatMap(s=>s.do.map(d=>d.kind))));for(const k of ['sneak','carry','haul','answer','fight','chase','ambush','choose'])assert.ok(kinds.has(k),k)
})
test('nobody has to walk into something solid',()=>{
  for(const m of all)for(const [i,s] of m.steps.entries()){
    const spots=[s.cp,...(s.stand||[]).filter(q=>!q.sit).map(q=>q.at),...s.do.flatMap(d=>[...d.spots||[],...d.items||[],...d.hides||[],...d.kind==='ambush'?d.way:[]])].filter(Boolean)
    for(const q of spots)for(const [x,z,w,d,a=0] of m.solid||[]){const dx=q.x-x,dz=q.z-z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);assert.ok(Math.abs(u)>w/2+.1||Math.abs(v)>d/2+.1,m.id+' '+s.id+' '+i+' stands in something at '+u.toFixed(1)+','+v.toFixed(1))}
  }
})
const base={kapp:'kennole',raamat:'jata',peatus:'tee',toost:'nali',koht:'mooda',kasi:'labidas'}
const ways={
  tark:[{amet:'leida',vanne:'vaiki',kastid:'alles',teab1:'kenno',luik:'raagi',raha:'leida',teab2:'kolk',tasu:'raha',teab3:'tootaja',jagu:'pool',kasi2:'leida',kahtlus:'vaikselt',nimi:'kolk',saatus:'andeks',lopp:'ise'},'kolk',true],
  eksib:[{amet:'kenno',vanne:'kohv',kastid:'kolgile',teab1:'keegi',luik:'hirm',raha:'virve',teab2:'keegi',tasu:'leping',teab3:'keegi',jagu:'koik',kasi2:'kenno',kahtlus:'koik',nimi:'tootaja',saatus:'laev',lopp:'jagas'},'kenno',false],
  oma:[{amet:'kolk',vanne:'pakk',kastid:'tagasi',teab1:'tootaja',luik:'raagi',raha:'ise',teab2:'tootaja',tasu:'sai',teab3:'tootaja',jagu:'kolgi',kasi2:'kolk',kahtlus:'vaikselt',nimi:'tootaja',saatus:'saask',lopp:'valja'},'tootaja',true]
}
for(const [name,[want,traitor,right]] of Object.entries(ways))for(const n of name==='tark'?[1,2]:[1])test(`the family's road, ${name}, ${n===1?'alone':'with a friend'}`,()=>{
  const g=world({testState:false});for(const k in pick)delete pick[k];Object.assign(pick,want)
  let s={...S.fresh(0),done:[...S.order],end:'pere',chose:{...base,virve:name==='eksib'?'jaab':'vana'}},p=F.fresh(0);const leaks=[]
  g.w.wasteStory={may:(who,id)=>S.nextOf(s)===id,choseOf:()=>({...s.chose,...F.hints(p)}),workerOf:()=>({name:'Katre',look:1,profile:{model:1}}),state:()=>null,view:()=>null,
    answers:(who,part,v)=>{const r=F.answers(p,part,v);if(r?.leke)leaks.push(r.leke);return r},won(who,id,chose,now){const q=S.won(s,id,chose,now);if(q===s)return null;p=F.done(p,id,chose,true,now).p;if(id==='istung1')p={...p,traitor};s=q;return {}}}
  const players=party(g,n,null,all[0].start),[a,b]=players,cash=players.map(q=>q.cash()),seen=new Set()
  for(const m of all){
    for(const [i,q] of players.entries())Object.assign(q.p,{x:m.start.x+i,z:m.start.z,ride:'',dead:0})
    g.run(1000);a.ask({mission:{start:m.id}},400);assert.equal(a.errors.length,0,m.id+' '+a.errors)
    const t0=g.now;let at=''
    const over=g.run(25*60e3,()=>{at=a.view?.step+'/'+a.view?.part;if(a.view)seen.add(m.id+'/'+m.steps[a.view.step]?.id);return !!a.view?.result})
    assert.ok(over&&a.view.result==='won',m.id+' ends: '+a.view?.result+' at '+at+' '+JSON.stringify(a.view?.s||{}).slice(0,300)+' '+(a.view?.why||''))
    if(process.env.LOUD)console.log(name,n,m.id,((g.now-t0)/60e3).toFixed(1)+' min','try '+a.view.try)
    assert.ok(s.done.includes(m.id),m.id);g.run(16e3)
  }
  // B2111: and the last evening after it, which knows what was decided.
  assert.equal(S.nextOf(s),'viimane');{const m=missionOf('viimane'),hint=C.hints(s.chose,null).seis;pick.ots=hint==='valik'?'kuningas':hint;g.w.wasteStory.choseOf=()=>({...s.chose,...C.hints(s.chose,null)})
    for(const [i,q] of players.entries())Object.assign(q.p,{x:m.start.x+i,z:m.start.z,ride:'',dead:0})
    g.run(1000);a.ask({mission:{start:m.id}},400);assert.equal(a.errors.length,0,'viimane '+a.errors);assert.ok(g.run(15*60e3,()=>!!a.view?.result)&&a.view.result==='won','viimane');assert.equal(s.chose.ots,pick.ots);g.run(16e3)
    for(const [i,q] of players.entries())cash[i]+=i?m.friend:m.pay}
  assert.equal(S.nextOf(s),'');for(const k in want)assert.equal(s.chose[k],want[k],k)
  const e=F.familyEnd({...s,pere:p});assert.equal(e.lopp,want.lopp);assert.equal(e.right,right);assert.equal(e.traitor,traitor)
  // Whoever was told and talks brings the inspector; whoever tells nobody meets her only when it is warm.
  assert.equal(seen.has('kaitse/uurija'),leaks[1]==='jah');assert.equal(seen.has('lepe/uurija'),leaks[2]==='jah');if(leaks[0]==='jah')assert.ok(seen.has('pohi/kontroll'))
  assert.equal(leaks.filter(l=>l==='jah').length,{tark:1,eksib:0,oma:3}[name])
  assert.equal(a.cash()-cash[0],all.reduce((n,m)=>n+m.pay,0));if(b)assert.equal(b.cash()-cash[1],all.reduce((n,m)=>n+m.friend,0))
  g.done()
})
