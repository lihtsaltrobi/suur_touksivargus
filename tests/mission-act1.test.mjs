// B2014: the kinds of work of missions 3, 4 and 5 of act I and the tram that runs for a mission alone.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {polite,V} from '../public/mission-polite.js'
import {roll,watch,R} from '../public/mission-snow.js'
import {aisle,phase,A} from '../public/tram-fight.js'
import {idOf,lineAt,isSpecial,specials,braking} from '../public/special-tram.js'
import {specialLine,nearLine} from '../server/geo.mjs'
import {parseId,trip,start,timetable,pose} from '../public/transit.js'
import {bodyOf} from '../public/transit-kinds-rules.js'
import {missions,RELEASED,closed,shown} from '../public/missions.js'
import {free} from '../public/mind-rules.js'
import {world,party} from './mission-world.mjs'

const me=(o={})=>({m:1,id:1,x:0,z:0,room:'city',up:true,near:true,ride:'',...o})
const env=o=>({ground:free,quip:()=>{},line:()=>1000,say:()=>{},...o})

test('the switch: a story mission is seen when it is among the released ones, and never a debug one',()=>{
  const story=Object.values(missions).filter(m=>!m.debug&&!m.side)
  assert.equal(story.length,5)
  story.forEach((m,i)=>assert.equal(closed(m),i>=RELEASED))
  assert.equal(shown(false).filter(m=>!m.side).length,RELEASED);assert.equal(shown(true).length,Object.keys(missions).length)
  story.forEach((m,i)=>assert.deepEqual(m.needs,i?[story[i-1].id]:undefined))
})

test('polite people stop for fallen boxes and beg pardon when they catch one',()=>{
  const d={kind:'polite',from:[{x:0,z:20},{x:2,z:20}],n:2,at:{x:0,z:0},to:{x:0,z:-200,r:4},most:2,tricks:[{x:0,z:0,how:'kast'},{x:0,z:-50,how:'lugu'}]}
  const s=polite.begin(d,{players:1,now:0}),q=me()
  assert.equal(polite.act(s,d,q,{do:'take'},100,env()),'ok');assert.equal(polite.act(s,d,me({m:2}),{do:'take'},100,env()),'taken')
  let now=0,lost=null
  for(let i=0;i<400&&!lost;i++){now+=250;lost=polite.tick(s,d,[q],now,.25,env({now,dt:.25})).lost}
  assert.ok(lost,'who stands still is caught often enough')
  const t=polite.begin(d,{players:1,now:0});polite.act(t,d,q,{do:'take'},100,env())
  assert.equal(polite.act(t,d,q,{do:'trick',i:0},6000,env()),'ok')
  for(now=6000;now<6000+4000;now+=250)polite.tick(t,d,[q],now,.25,env({now,dt:.25}))
  assert.equal(t.caught,0,'they are at the boxes')
  assert.ok(V.led<1)
})

test('a snowball grows on the snow only and is lifted when it is big enough',()=>{
  const d={kind:'roll',pile:{x:0,z:0},patch:{x:0,z:10,r:9},to:{x:3,z:0},sizes:[20,10,5]},s=roll.begin(d,{}),q=me()
  assert.equal(roll.act(s,d,q,{do:'take'},0,env()),'ok');assert.equal(roll.act(s,d,q,{do:'lift'},0,env()),'small')
  for(let i=0,now=0;i<60;i++){now+=250;q.x=(i%2)*2;q.z=8;roll.tick(s,d,[q],now,.25,env({now,dt:.25}))}
  assert.ok(s.balls[0].l>20);q.x=3;q.z=0
  assert.equal(roll.act(s,d,q,{do:'lift'},20e3,env()),'ok');assert.equal(s.up,1);assert.ok(R.load<1)
})

test('those who want a picture are sent away; nobody does, and it is lost',()=>{
  const d={kind:'watch',at:{x:0,z:0},from:[{x:30,z:0},{x:-30,z:0}],n:2,secs:60,most:2,way:[{x:20,z:0},{x:0,z:20}],who:['aivo','raivo']},s=watch.begin(d,{players:1,now:0})
  let r={},now=0;for(let i=0;i<260&&!r.lost&&!r.done;i++){now+=250;r=watch.tick(s,d,[me({x:60})],now,.25,env({now,dt:.25}))||{}}
  assert.ok(r.lost)
})

test('a tram of a mission: the same track, there only for its riders, always the long body',()=>{
  assert.ok(isSpecial(9000)&&!isSpecial(171))
  for(const i of Object.keys(specials).map(Number)){
    const r=specialLine(i),id=idOf(i,1.8e12),at=parseId(id)
    assert.equal(at.index,i);assert.equal(bodyOf(r,at.k),4)
    assert.ok(start(r,at.k)*1000>=1.8e12);assert.ok(trip(r,1));assert.ok(r.stops[0]>25,'room for the whole tram behind')
  }
  const r=specialLine(9000),q=pose(r,900,9.3);assert.ok(nearLine(9000,q.x,q.z,80)&&!nearLine(9000,q.x+4000,q.z,80))
  assert.equal(lineAt([],9000),undefined);assert.equal(r,specialLine(9000))
})

test('the driver rings before she brakes hard, and not before a stop with doors',()=>{
  const r=specialLine(9000),i=r.jolts.findIndex(Boolean),b=braking(r,i)
  assert.equal(phase(r,b.from-A.bell+.1).bell,true);assert.equal(phase(r,b.from-A.bell-.5).bell,false);assert.equal(phase(r,b.from+.1).jolts,1)
  const k=r.jolts.findIndex((j,n)=>n&&!j),t=timetable(r).arrive[k]
  assert.equal(phase(r,t+2).open,true);assert.equal(phase(r,t-1).open,false)
  // Every few seconds something happens: no two stops of either kind are more than a minute apart.
  for(let n=1;n<r.stops.length-1;n++)assert.ok(timetable(r).arrive[n]-timetable(r).arrive[n-1]<62,'stop '+n)
})

test('the fight in the aisle: shoved, thrown, helped off; and lost when nobody is there',()=>{
  const r=specialLine(9000),d=missions.viimanereisija.steps.find(s=>s.id==='sabas').do[0],T=1e6
  const fight=who=>{const s=aisle.begin(d,{players:1,now:T,tram:{r,t:0}});let o={},now=T;for(let i=0;i<4*200&&!o.done&&!o.lost;i++){now+=250;const tram={r,t:(now-T)/1000};who?.(s,now,tram);o=aisle.tick(s,d,[q],now,.25,env({now,dt:.25,tram}))}return {s,o,t:(now-T)/1000}}
  const q=me({stand:{x:0,z:16}})
  q.stand=undefined;const alone=fight();assert.ok(alone.o.lost,'they pull 0471 away');assert.ok(alone.t>20)
  q.stand={x:0,z:16}
  let flew=0
  const won=fight((s,now)=>{
    const f=[...s.foes].filter(f=>!f.out).sort((a,b)=>b.z-a.z)[0];if(!f)return
    q.stand.z=Math.max(-1.5,Math.min(18,f.z+1.1));if(s.fly&&s.push[1]?.t===s.fly)flew++
    aisle.act(s,d,q,{do:s.open?'off':'push',i:s.foes.indexOf(f)},now,env());if(s.open)aisle.act(s,d,q,{do:'push',i:s.foes.indexOf(f)},now,env())
  })
  assert.ok(won.o.done);assert.ok(flew>0,'who does not hold on flies forward')
  // Holding on, one stays.
  const s=aisle.begin(d,{players:1,now:T,tram:{r,t:0}}),b=braking(r,1).from
  aisle.act(s,d,q,{do:'hold'},T+b*1000-1000,env());aisle.tick(s,d,[q],T+b*1000+100,.25,env({now:T+b*1000+100,dt:.25,tram:{r,t:b+.1}}))
  assert.ok(s.fly&&!s.push[1]);assert.ok(s.foes.every(f=>f.st==='down'))
})

// ---- The whole act by the server's own engine.
const act=Object.values(missions).filter(m=>m.act===1&&!m.debug)
test('a fail in every step of every mission: that step begins again from its first part, the ones before stay done',()=>{
  for(const def of act){
    const g=world(),all=party(g,2,def.id),a=all[0]
    try{
      for(const q of all)q.bot=false
      for(let i=0;i<def.steps.length;i++){
        a.ask({mission:{test:{step:i}}},400);g.run(500)
        for(let k=0;k<400&&a.view.film;k++)g.run(250)
        const v=a.view;assert.equal(v.step,i,def.id+' '+i);assert.ok(v.s,def.id+' '+i+' has begun')
        const parts=def.steps[i].do.length;if(parts>1&&!def.steps[i].do[parts-1].when){a.ask({mission:{test:{part:parts-1}}},400);g.run(500);assert.equal(a.view.part,parts-1)}
        // Both lie there, until nobody is left to help either of them.
        for(let k=0;k<6&&a.view.try===v.try;k++){for(const q of all){q.p.x=(def.steps[i].cp||def.start).x;q.p.z=(def.steps[i].cp||def.start).z;q.die()}g.run(4500)}
        assert.equal(a.view.try,v.try+1,def.id+' step '+i+' is tried again');assert.equal(a.view.step,i);assert.equal(a.view.result,'')
        assert.equal(def.steps[i].do.slice(0,a.view.part).every(d=>d.when),true,def.id+' step '+i+' from its first part')
        assert.ok(all.every(q=>!q.p.dead),'all on their feet')
        g.run(500)
      }
    }finally{g.done()}
  }
})
test('in the chase of mission 3 one may join though the polite brothers stand at the checkpoint',()=>{
  const g=world(),[a,b]=party(g,2,'poollinna')
  try{for(const q of [a,b])q.bot=false;b.ask({mission:{out:true}},400);b.p.x+=2000;a.ask({mission:{test:{step:0}}},400);g.run(8000)
    b.ask({mission:{join:true}},400);g.run(300);assert.equal(a.view.who.find(q=>q.m===b.party.m).in,true)}finally{g.done()}
})
test('one who was taken across the town has the step again at its checkpoint when it is lost',()=>{
  const g=world(),[a]=party(g,1,'poollinna'),def=missions.poollinna
  try{a.bot=false;a.ask({mission:{test:{step:1}}},400);g.run(500);a.p.x=def.steps[1].cp.x+900;a.p.z=def.steps[1].cp.z
    const was=a.view.try;for(let k=0;k<700&&a.view.try===was;k++)g.run(250)
    assert.equal(a.view.try,was+1);g.run(500);assert.ok(Math.hypot(a.p.x-def.steps[1].cp.x,a.p.z-def.steps[1].cp.z)<5)}finally{g.done()}
})
test('one comes in the middle and one goes: the rest play on, and who left has their own world back',()=>{
  for(const def of act){
    const g=world(),all=party(g,3,def.id),[a,b,c]=all
    try{
      for(const q of all)q.bot=false
      a.ask({mission:{test:{step:1}}},400);g.run(400)
      b.ask({mission:{out:true}},400);g.run(400)
      assert.equal(a.view.result,'');assert.equal(a.view.who.find(q=>q.m===b.party.m).in,false)
      b.ask({mission:{join:true}},400);g.run(400);assert.equal(a.view.who.find(q=>q.m===b.party.m).in,true,def.id)
      c.quit();g.run(1000);assert.equal(a.view.result,'')
    }finally{g.done()}
  }
})
