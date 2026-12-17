import test from 'node:test'
import assert from 'node:assert/strict'
import {season} from '../public/season.js'
import {cast,pull,bite,table,biting,stand,float,known,onJetty} from '../public/fish-rules.js'
import {inPond,frozen,waterbed} from '../public/sea.js'
import {now} from '../public/season.js'
import {launch,slide,teePower,tee,distance,count,start,thrower,settle,turns,ends,admit,computer,thrown,pay,teamToThrow,hog,side,swing,house} from '../public/plugins/jaakeegel/rules.js'

test('the season follows the date in Tallinn',()=>{
  assert.equal(season(new Date('2026-12-17T12:00Z')),'winter');assert.equal(season(new Date('2027-03-01T00:00Z')),'spring');assert.equal(season(new Date('2027-07-01')),'summer')
  // Ten in the evening UTC is already the first of December in Tallinn.
  assert.equal(season(new Date('2026-11-30T21:00Z')),'autumn');assert.equal(season(new Date('2026-11-30T22:30Z')),'winter')
})
test('the pond is water to swim in, except on the jetty, and solid ice in winter',()=>{
  const ring=[60,66,108,62,108,85,60,89],t={x:0,z:0,ways:[],sea:[],ponds:[[ring]]},bay=[[500,500,540,500,540,540]]
  assert.ok(onJetty(stand.x,stand.z)&&!onJetty(float.x,float.z))
  assert.equal(inPond(t,stand.x,stand.z),false);assert.equal(inPond(t,float.x,float.z),true);assert.equal(inPond(t,80,75),true)
  now.season='winter'
  try{assert.equal(inPond(t,80,75),false);assert.equal(frozen(bay),false);assert.equal(waterbed(t,80,75),true,'no trees on the ice')}finally{now.season='summer'}
})
test('a fish is caught only while it bites',()=>{
  const s=cast(100,()=>.5);assert.ok(s.bite>=100+bite.soonest&&s.bite<=100+bite.latest)
  assert.ok(pull(s,s.bite-.1,'summer').early);assert.ok(pull(s,s.bite+bite.window+.1,'summer').late);assert.ok(biting(s,s.bite+.5));assert.ok(!biting(s,s.bite-.5))
  for(let i=0;i<400;i++){const c=pull(s,s.bite+.4,'summer');assert.ok(known(c.name)&&c.pay>=1&&c.pay<=8&&c.kg<=8,JSON.stringify(c))}
})
test('shopping carts come up mostly in spring',()=>{
  const share=s=>{const t=table(s);return t.find(f=>f.name==='ostukäru').odds/t.reduce((n,f)=>n+f.odds,0)}
  assert.ok(share('spring')>.15&&share('summer')<.04);assert.ok(Math.hypot(stand.x-float.x,stand.z-float.z)<5)
})
const t=(aim,power,spin=0,team=0)=>({...launch(aim,power,spin),team})
test('a straight stone with the marked power stops on the tee',()=>{
  const r=slide([],t(0,teePower));assert.equal(r.stones.length,1);assert.ok(distance(r.stones[0])<.25,r.stones[0]);assert.ok(r.seconds>7&&r.seconds<13)
})
test('spin bends a stone to its side, and weak, wide or strong ones leave the sheet',()=>{
  const left=slide([],t(0,teePower,-1)).stones[0],right=slide([],t(0,teePower,1)).stones[0]
  assert.ok(Math.abs(left[0])>.25&&Math.abs(left[0])<1.6&&Math.abs(left[0]+right[0])<.01,left+' '+right)
  assert.equal(slide([],t(0,0)).stones.length,0);assert.equal(slide([],t(.12,teePower)).stones.length,0);assert.equal(slide([],t(0,1)).stones.length,0)
})
test('a hit moves the other stone and every client gets the same result',()=>{
  const at=[[0,tee,1]],a=slide(at,t(0,teePower+.3)),b=slide(structuredClone(at),t(0,teePower+.3))
  assert.deepEqual(a.stones,b.stones);assert.deepEqual(a.frames.length,b.frames.length);assert.ok(a.hits.length)
  const rival=a.stones.find(s=>s[2]===1);assert.ok(!rival||rival[1]<tee-.5)
  for(const f of a.frames)for(const p of f)if(p)assert.ok(Math.abs(p[0])<=side+.1)
})
test('stones never rest inside each other',()=>{
  let stones=[];for(let i=0;i<6;i++)stones=slide(stones,t((i-3)*.004,teePower+(i%3)*.04,i%2?1:-1,i%2)).stones
  for(const a of stones)for(const b of stones)if(a!==b)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>.39)
  for(const s of stones)assert.ok(s[1]<=hog)
})
test('an end counts stones nearer than the best rival one',()=>{
  assert.deepEqual(count([]),{team:-1,points:0});assert.deepEqual(count([[0,tee+house+1,0]]),{team:-1,points:0})
  assert.deepEqual(count([[0,tee,0],[.5,tee,0],[1,tee,1],[1.5,tee,0]]),{team:0,points:2});assert.deepEqual(count([[0,tee,1],[.6,tee,1]]),{team:1,points:2})
})
test('turns alternate, the computer fills an empty side and a newcomer takes it over',()=>{
  let g=start([7],0);assert.equal(thrower(g,[7]),7);g={...g,turn:1};assert.equal(thrower(g,[7]),0)
  const joined=admit(g,[7,9]);assert.equal(thrower(joined,[7,9]),9);assert.equal(admit(joined,[7,9]),null)
  const two=start([1,2,3,4],0);assert.deepEqual([0,1,2,3].map(turn=>thrower({...two,turn},[1,2,3,4])),[1,2,3,4]);assert.equal(thrower({...two,turn:2},[1,2,4]),1)
})
test('a whole game against the computer ends with a result and only the winner is paid',()=>{
  let finished=0,reached=0,n=0
  for(let k=0;k<20;k++){
    let g=start([1,2],0)
    for(let i=0;i<turns*ends;i++){const r=computer(g);g=thrown(g,r,i);const s=slide(g.stones,g.throw);reached+=s.stones.length>g.stones.length;n++;g=settle(g,s.stones,i+1)}
    assert.ok(g.over);assert.equal(g.end,ends-1);finished++
    const [a,b]=[pay(g,1),pay(g,2)];assert.ok(g.score[0]===g.score[1]?!a&&!b:(a===15)!==(b===15))
  }
  assert.equal(finished,20);assert.ok(reached/n>.5,reached/n)
})
test('the power bar swings between empty and full',()=>{assert.equal(swing(0),0);assert.equal(swing(1.3),1);assert.ok(swing(2.5)<.1);assert.equal(teamToThrow({first:1,turn:0}),1)})
