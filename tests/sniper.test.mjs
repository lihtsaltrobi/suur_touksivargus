// B1511: the sniper rifle on top of Pikk Hermann: the pure rules (public/sniper-rules.js) and the server's pay for a
// popped balloon (server/msg/sniper.mjs, money.earn, capped per game day).
import test from 'node:test'
import assert from 'node:assert/strict'
import {tower} from '../public/flag-rules.js'
import {weapons} from '../public/weapons.js'
import {dayMs} from '../public/clock.js'
import {lift,walk,field,door,hatch,rack,face,reach,onTop,inTower,keepOn,zooms,zoomStep,zoomCycle,sway,swayAmp,breath,breathe,
  balloons,path,targetAt,respawn,points,perPoint,dayCap,gameDay,payFor,popGap,ahead,lines} from '../public/sniper-rules.js'
import {sniper as handler} from '../server/msg/sniper.mjs'
import {moneyStore,start} from '../server/money.mjs'

const flat=(q,u=tower)=>Math.hypot(q.x-u.x,q.z-u.z)

test('the door is outside the tower foot within reach, the rack and the hatch are on the platform',()=>{
  assert.ok(flat(door)>tower.r+1.5&&flat(door)<reach.door-2,'the door is round the foot, not in the stone')
  for(const q of [rack,hatch])assert.ok(flat(q)<walk,'on the walkable platform')
  assert.ok(Math.hypot(rack.x-hatch.x,rack.z-hatch.z)>reach.rack+reach.hatch-.5,'the two prompts do not overlap')
  // Arriving up top one faces the field (a figure faces -sin a, -cos a).
  const f=ahead(field.mid)
  assert.ok(Math.abs(-Math.sin(face)-f.x)<1e-9&&Math.abs(-Math.cos(face)-f.z)<1e-9)
  // The field is south and west, away from the castle (north-east of the tower).
  for(const b of [field.from,field.mid,field.to]){const v=ahead(b);assert.ok(v.x<.1&&v.z>-.25,'bearing '+b)}
})

test('up top one stays on the platform; the server knows the top by the footprint',()=>{
  const top=80
  assert.ok(onTop(tower.x+1,tower.z,top,top));assert.ok(!onTop(tower.x+1,tower.z,top-10,top),'not inside the tower below')
  assert.ok(!onTop(door.x,door.z,top,top))
  const k=keepOn(tower.x+20,tower.z);assert.ok(Math.abs(flat(k)-walk)<1e-9)
  assert.deepEqual(keepOn(tower.x+1,tower.z-1),{x:tower.x+1,z:tower.z-1})
  assert.ok(inTower(tower.x+2,tower.z+3)&&!inTower(door.x,door.z)&&!inTower(NaN,tower.z))
  assert.equal(lift,.2)
})

test('three zoom levels, each closer; the sway is small and the breath steadies it for a while',()=>{
  assert.equal(zooms.length,3)
  assert.equal(zooms[0].fov,weapons[3].fov,'the first level is the Snaiper\'s own scope')
  for(let i=1;i<zooms.length;i++)assert.ok(zooms[i].fov<zooms[i-1].fov)
  assert.equal(zoomStep(0,-1),0);assert.equal(zoomStep(0,1),1);assert.equal(zoomStep(2,1),2);assert.equal(zoomStep(2,-9),1);assert.equal(zoomStep(1,0),1)
  assert.deepEqual([0,1,2].map(zoomCycle),[1,2,0])
  for(let level=0;level<3;level++){
    let most=0,moved=0,steadyMost=0
    for(let t=0;t<60;t+=.05){
      const s=sway(t,level),q=sway(t,level,true)
      most=Math.max(most,Math.abs(s.yaw),Math.abs(s.pitch));steadyMost=Math.max(steadyMost,Math.abs(q.yaw),Math.abs(q.pitch))
      moved+=Math.abs(s.yaw-sway(t-.05,level).yaw)
    }
    assert.ok(most<=swayAmp[level]*1.45+1e-12&&most>swayAmp[level]*.5,'level '+level)
    assert.ok(steadyMost<most*.3,'holding the breath')
    // Under a tenth of the view's half width, so the target stays in the scope.
    assert.ok(most<Math.tan(zooms[level].fov*Math.PI/360)*.1+1e-9)
    assert.ok(moved>0)
  }
  // Held, the breath lasts `hold` seconds, then it has to come back.
  let left=breath.hold,steadyFor=0
  for(let t=0;t<10;t+=.1){const b=breathe(left,.1,true);left=b.left;if(b.steady)steadyFor+=.1}
  assert.ok(Math.abs(steadyFor-breath.hold)<.25)
  assert.equal(breathe(0,.1,true).steady,false,'out of breath')
  for(let t=0;t<breath.recover+.01;t+=.1)left=breathe(left,.1,false).left
  assert.ok(Math.abs(left-breath.hold)<1e-9,'back after recover seconds')
})

test('the balloons drift over the field within the rifle\'s range, clear of the tower\'s own stone',()=>{
  const top=90,range=weapons[3].range
  for(let slot=0;slot<balloons;slot++)for(let round=0;round<40;round++){
    const s=path(slot,round)
    assert.deepEqual(s,path(slot,round),'the same path for the same slot and round')
    assert.ok(s.bearing>=field.from&&s.bearing<=field.to)
    let a=null
    for(let t=0;t<120;t+=.5){
      const q=targetAt(s,t,top),d=flat(q),v=ahead(Math.atan2(q.x-tower.x,-(q.z-tower.z)))
      assert.ok(d>50&&d<185,'slot '+slot+' round '+round+' t '+t+' d '+d)
      assert.ok(v.x<.2&&v.z>-.35,'over the field')
      assert.ok(Math.abs(q.y-top)<7.5)
      assert.ok(Math.hypot(d+walk,q.y+1-top-1.25)<range,'in reach from anywhere on the platform')
      // A shot from the far side of the platform at the balloon's middle passes over the tower's edge.
      const slope=(q.y+1-(top+1.25))/(d+walk)
      assert.ok(1.25+slope*(walk+tower.r)>0,'over the edge')
      if(a){const speed=Math.hypot(q.x-a.x,q.z-a.z)/.5;assert.ok(speed<9,'a drift, not a dash: '+speed)}
      a=q
    }
  }
  const rounds=new Set(Array.from({length:10},(_,r)=>path(0,r).dist.toFixed(3)));assert.ok(rounds.size>=9,'a new path after each pop')
  assert.ok(respawn>0&&respawn<10)
})

test('points by distance, pay per point under a daily cap, game days by the city clock',()=>{
  assert.deepEqual([points(60),points(100),points(170)],[1,2,3])
  assert.equal(payFor(3,0),3*perPoint);assert.equal(payFor(1,dayCap-1),1);assert.equal(payFor(2,dayCap),0)
  for(const bad of [0,4,1.5,'3',null,-1])assert.equal(payFor(bad,0),0)
  const d=gameDay(Date.UTC(2026,5,1));assert.equal(gameDay(Date.UTC(2026,5,1)+dayMs),d+1)
  assert.ok(popGap<weapons[3].delay*1000,'an honest rifle is never refused for speed')
  for(const t of Object.values(lines))assert.ok(t.length<=90,t)
})

// The handler with a fake world.
function world(env={}){
  const sent=[],peers=new Map(),money=moneyStore(':memory:',env)
  const w={peers,money,send:(s,o)=>sent.push([s.n,o])}
  const join=(n,p)=>{const s={n,money:{tab:'tab-abcdefgh'+n}};peers.set(s,p);money.open(p.uid,s.money.tab,0);return {s,p,c:{}}}
  return {w,sent,join}
}
const run=(k,w,m,now)=>handler.sniper(m,{...k,now,w})
const up=(o={})=>({id:1,uid:'uid-a',name:'Mari',room:'city',x:tower.x+1,z:tower.z-1,...o})

test('the server pays a pop only up the tower, at the rifle\'s pace, up to the cap of the game day',()=>{
  const {w,sent,join}=world()
  const a=join(1,up()),t0=Date.UTC(2026,5,1,12)
  run(a,w,{sniper:{pop:3}},t0)
  assert.equal(w.money.state('uid-a',t0).cash,start+3*perPoint)
  assert.deepEqual(sent.find(([,o])=>o.sniper)[1].sniper,{paid:3*perPoint,left:dayCap-3*perPoint})
  assert.ok(sent.some(([n,o])=>n===1&&o.money?.cash===start+3*perPoint),'the purse hears of it')
  const n=sent.length;run(a,w,{sniper:{pop:3}},t0+500);assert.equal(sent.length,n,'faster than the rifle: ignored')
  run(a,w,{sniper:{pop:99}},t0+2000);assert.deepEqual(sent.at(-1)[1].sniper.paid,0,'the client cannot ask for more')
  // Below, beside the tower, or peaceful: nothing.
  const b=join(2,up({id:2,uid:'uid-b',x:door.x,z:door.z}))
  run(b,w,{sniper:{pop:1}},t0);assert.equal(w.money.state('uid-b',t0).cash,start)
  const c=join(3,up({id:3,uid:'uid-c',chill:true}))
  run(c,w,{sniper:{pop:1}},t0);assert.equal(w.money.state('uid-c',t0).cash,start)
  const d=join(4,up({id:4,uid:'uid-d',room:'shop-x'}))
  run(d,w,{sniper:{pop:1}},t0);assert.equal(w.money.state('uid-d',t0).cash,start)
  // Up to the cap, then the rest of the game day pays nothing; the next game day pays again.
  let t=t0+4000
  for(let i=0;i<40;i++,t+=popGap)run(a,w,{sniper:{pop:3}},t)
  assert.equal(w.money.state('uid-a',t).cash,start+dayCap)
  assert.deepEqual(sent.at(-1)[1].sniper,{paid:0,left:0})
  const next=(gameDay(t)+1)*dayMs+Date.UTC(2026,0,1)+1000
  run(a,w,{sniper:{pop:2}},next)
  assert.equal(w.money.state('uid-a',next).cash,start+dayCap+2*perPoint)
  // Malformed packets are ignored.
  for(const bad of [null,5,'x'])run(a,w,{sniper:bad},next+5000)
})

test('the pay goes through the purse earning caps',()=>{
  const {w,sent,join}=world({MONEY_EARN_BURST:'4',MONEY_EARN_PER_HOUR:'0'})
  const a=join(1,up()),t0=Date.UTC(2026,5,1,12)
  run(a,w,{sniper:{pop:2}},t0);assert.equal(w.money.state('uid-a',t0).cash,start+4)
  run(a,w,{sniper:{pop:2}},t0+popGap);assert.equal(w.money.state('uid-a',t0).cash,start+4)
  assert.equal(sent.at(-1)[1].sniper.paid,0)
})
