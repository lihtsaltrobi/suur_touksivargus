// B871: break-ins only into the made-up NPC flats: their doors in real buildings, the lock pick, the loot under its
// cap and cool-down, and the alarm as a burglary the wanted level counts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {flats,byId,flatOf,lootOf,findOf,most,cooldown,failCooldown,game,lockOf,markerAt,fresh,press,reach} from '../public/burglary-rules.js'
import {listings,placementError,doorOf,bound} from '../public/plugins/maakler/rules.js'
import {caps} from '../public/earn-rules.js'
import {crimes,violent} from '../public/chase.js'
import {kinds} from '../public/wanted-rules.js'
import {lockStore} from '../server/homelock.mjs'
import {doorField} from '../server/msg/homelock.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {wantedKeeper} from '../server/wanted.mjs'

test('a handful of made-up flats, each with a small loot range under the burglary cap',()=>{
  assert.ok(flats.length>=5&&flats.length<=10)
  assert.equal(new Set(flats.map(f=>f.id)).size,flats.length)
  assert.equal(new Set(flats.map(f=>f.name)).size,flats.length)
  for(const f of flats){
    assert.match(f.name,/ korter$/,f.id)
    assert.ok(f.loot[0]>=5&&f.loot[1]<=40&&f.loot[0]<f.loot[1],f.id)
    assert.ok(f.finds.length>=2,f.id)
    assert.equal(flatOf(f.id),f)
    // Never at a player's home: well away from every Maakler home and the office's KORTER door.
    for(const l of listings)assert.ok(Math.hypot(l.x-f.x,l.z-f.z)>100,f.id+' near '+l.id)
  }
  assert.equal(flatOf('korter'),null);assert.equal(flatOf('valga'),null);assert.equal(flatOf('__proto__'),null);assert.equal(flatOf(5),null)
  assert.deepEqual(caps.burglary,{each:most,hour:120})
})
test('every NPC flat stands in a real building of the tile data, its door on a street where the rules say',async()=>{
  const {data}=await import('../server/geo.mjs')
  const {inside,distance}=await import('../public/shapes.js')
  const {frontageFor}=await import('../public/places.js')
  const geo={inside,distance,frontageFor}
  for(const f of flats){
    const i=Math.round(f.x/300),j=Math.round(f.z/300),blocks=[],ways=[]
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      if(Math.abs(f.x-(i+a)*300)>210||Math.abs(f.z-(j+b)*300)>210)continue
      const t=await data('tile',i+a,j+b)
      if(t){blocks.push(...(t.blocks||[]).map(bound));ways.push(...t.ways||[])}
    }
    assert.equal(placementError(f,blocks,ways,geo),'',f.id)
    const d=doorOf(f,blocks,geo)
    assert.ok(Math.hypot(d.x-f.door.x,d.z-f.door.z)<.05&&Math.abs(d.a-f.door.a)<.01,f.id+' door '+JSON.stringify(d))
  }
})
test('loot: the flat range, never over the cap; a find for the toast',()=>{
  for(const f of flats){
    assert.equal(lootOf(f,0),f.loot[0]);assert.equal(lootOf(f,.9999999),f.loot[1])
    for(const r of [NaN,-1,2,.5])assert.ok(lootOf(f,r)>=f.loot[0]&&lootOf(f,r)<=Math.min(most,f.loot[1]))
    assert.ok(f.finds.includes(findOf(f,.5)))
  }
  assert.equal(lootOf({loot:[30,90]},.999),most)
})
test('the lock pick: pins set in the green, two misses set off the alarm, a seeded lock',()=>{
  assert.deepEqual(lockOf(7),lockOf(7));assert.notDeepEqual(lockOf(7),lockOf(8))
  const pins=lockOf(42)
  assert.equal(pins.length,game.pins)
  for(const [i,q] of pins.entries()){
    assert.ok(q.c-q.h>=0&&q.c+q.h<=1,'the green is on the bar')
    if(i)assert.ok(q.h<pins[i-1].h,'narrower pin by pin')
  }
  assert.equal(markerAt({speed:1},0),0);assert.equal(markerAt({speed:1},.5),.5);assert.equal(markerAt({speed:1},1.5),.5);assert.equal(markerAt({speed:1},-3),0)
  // In the green each time: open after the last pin; the marker of the next pin starts again at its press.
  const at=q=>q.c/q.speed // the time its marker first reaches the zone's middle
  let s=fresh(42,10),t=10
  for(const q of s.pins){t+=at(q);s=press(s,t)}
  assert.equal(s.done,'open');assert.equal(s.i,game.pins);assert.equal(s.misses,0)
  assert.ok(t-10>=1&&t-10<=8,'a few seconds: '+(t-10))
  // Off the green: a miss; the second one is the alarm.
  s=fresh(42,0)
  const off=q=>((q.c+q.h+.05)<=1?(q.c+q.h+.05):(q.c-q.h-.05))/q.speed
  s=press(s,off(s.pins[0]));assert.equal(s.misses,1);assert.equal(s.done,null)
  s=press(s,s.t0+off(s.pins[0]));assert.equal(s.done,'fail')
  assert.equal(press(s,99),s,'a finished pick stays as it is')
})
test('burglary is a crime of its own the wanted level knows, not a violent one',()=>{
  assert.equal(crimes.burglary,'Sissemurdmine')
  assert.ok(kinds.includes('burglary'))
  assert.ok(!violent.has(crimes.burglary))
})

// The handler with real stores and a fake world.
function world(){
  const locks=lockStore(),money=moneyStore(':memory:',{},false),sent=[]
  const wanted=wantedKeeper({send:()=>{}})
  const s={},p={id:1,uid:'uid-a',name:'Mari',room:'city',x:0,z:0},peers=new Map([[s,p]])
  const w={locks,money,peers,wanted,send:(to,m)=>sent.push(m),homes:{owned:()=>[]},flats:{get:()=>null}}
  money.open('uid-a','tab-aaaaaaaa',0)
  const c={}
  let now=1e6
  const say=(o,dt=200)=>{now+=dt;doorField.door({door:o},{s,p,now,c,w});return sent.pop()?.door}
  return {locks,money,wanted,p,c,say,at:f=>Object.assign(p,{x:f.door.x+1,z:f.door.z}),get now(){return now},close:()=>{locks.close();money.close()}}
}
test('a pick starts only at an NPC flat door, on foot, in reach and out of the cool-down',()=>{
  const t=world(),f=flats[0]
  assert.match(t.say({pick:{id:'korter'}}).error,/muukida/,'a home is never picked')
  assert.match(t.say({pick:{id:'valga'}}).error,/muukida/)
  assert.match(t.say({pick:{id:f.id}}).error,/ukse juurde/,'far from the door')
  t.at(f)
  t.p.ride='Car';assert.match(t.say({pick:{id:f.id}}).error,/jalgsi/);t.p.ride=''
  t.p.chill=true;assert.match(t.say({pick:{id:f.id}}).error,/Rahurežiimis/);t.p.chill=false
  const r=t.say({pick:{id:f.id}})
  assert.equal(r.pick.id,f.id);assert.ok(Number.isSafeInteger(r.pick.seed));assert.equal(r.pick.pins,game.pins)
  assert.match(t.say({picked:{id:flats[1].id,ok:true}}).error,/ei muugi/,'only the lock being picked')
  t.close()
})
test('a pick that opens pays the loot once (money.earn burglary) and rests the door 30 min',()=>{
  const t=world(),f=flats[1]
  t.at(f)
  t.say({pick:{id:f.id}})
  const r=t.say({picked:{id:f.id,ok:true}},game.minMs+500)
  assert.equal(r.loot.id,f.id);assert.ok(r.loot.n>=f.loot[0]&&r.loot.n<=f.loot[1]);assert.ok(f.finds.includes(r.loot.find))
  assert.equal(t.money.state('uid-a',t.now).cash,start+r.loot.n)
  assert.ok(t.locks.until('uid-a',f.id)===t.now+cooldown)
  assert.match(t.say({picked:{id:f.id,ok:true}},game.minMs).error,/ei muugi/,'paid once')
  assert.match(t.say({pick:{id:f.id}}).error,/hiljuti · proovi 30 min/)
  assert.equal(t.wanted.level(t.p,t.now).lv,0,'unseen: no stars from the server')
  t.close()
})
test('the burglary cap: at most €120 an hour whatever the doors say',()=>{
  const t=world(),from=t.now
  let paid=0
  for(const f of flats){t.at(f);t.say({pick:{id:f.id}});const r=t.say({picked:{id:f.id,ok:true}},game.minMs+100);paid+=r.loot.n}
  assert.ok(paid<=caps.burglary.hour*(1+(t.now-from)/3600000),'paid '+paid)
  assert.equal(t.money.state('uid-a',t.now).cash,start+paid)
  // The cap itself: three full hauls in an hour, then nothing; never more than most at once.
  const m=moneyStore(':memory:',{},false)
  m.open('b','tab-bbbbbbbb',0)
  assert.ok(m.earn('b',most,1,'burglary')&&m.earn('b',most,2,'burglary')&&m.earn('b',most,3,'burglary'))
  assert.equal(m.earn('b',most,4,'burglary'),null)
  assert.equal(m.earn('c',most+1,5,'burglary'),null)
  m.close()
  t.close()
})
test('a failed or too quick pick sets off the alarm: a seen burglary on the server and a 10 min rest',()=>{
  const t=world(),f=flats[2]
  t.at(f)
  t.say({pick:{id:f.id}})
  assert.deepEqual(t.say({picked:{id:f.id,ok:false}},game.minMs+100),{alarm:{id:f.id}})
  const lv=t.wanted.level(t.p,t.now)
  assert.ok(lv.lv>0);assert.equal(lv.crime,crimes.burglary);assert.equal(lv.armed,false)
  assert.equal(t.money.state('uid-a',t.now).cash,start)
  assert.ok(t.locks.until('uid-a',f.id)>=t.now+failCooldown-1000&&t.locks.until('uid-a',f.id)<t.now+cooldown)
  const g=flats[3];t.at(g);t.say({pick:{id:g.id}})
  assert.deepEqual(t.say({picked:{id:g.id,ok:true}},300),{alarm:{id:g.id}},'quicker than a hand can do it')
  // Walked away before the end: nothing.
  const h=flats[4];t.at(h);t.say({pick:{id:h.id}});t.p.x+=reach+10
  assert.match(t.say({picked:{id:h.id,ok:true}},game.minMs+100).error,/muukimata/)
  t.close()
})
