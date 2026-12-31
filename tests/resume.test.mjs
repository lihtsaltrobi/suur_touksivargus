import test from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,validate,encode,decode,restore,validBus} from '../public/resume.js'

const now=1760000000000
const p={x:-905.5,y:3.2,z:24,a:7,room:'city',fall:now-100,swimming:true,act:{k:'kick'}}
const stats={health:80,money:321,ammo:7,owned:[0,2],rounds:[0,0,9,0],grenades:3,drone:true,bombs:2,armour:35,debt:8}
const save=(o={},w={wanted:12,crime:'Tulistamine',fists:true})=>({...snapshot({p,stats,w,pitch:.3,selected:2},now-5000),...o})

test('a fresh snapshot round-trips with position, heading, pitch, stats and wanted level',()=>{
  const s=decode(encode(save()),now)
  // B1496: money is not in the snapshot; the server keeps it (purse.js).
  assert.equal('money' in JSON.parse(encode(save())),false)
  assert.deepEqual({...s,a:undefined},{x:-905.5,y:3.2,z:24,a:undefined,pitch:.3,health:80,ammo:7,wanted:12,crime:'Tulistamine',update:false,spawn:false,
    owned:[0,2],rounds:[0,0,9,0],grenades:3,drone:true,bombs:2,armour:35,armed:false,debt:8,snack:null,selected:2,bus:null,deck:null,dive:null,berth:null})
  // B1069: food that was paid for is still in the hand after a reload.
  const snack={k:'purks:purks',left:2,b:0},kept=o=>validate({...save(),snack:o},now).snack
  assert.deepEqual(kept(snack),snack);assert.equal(kept({k:'purks:purks',left:99}),null)
  assert.ok(Math.abs(s.a-(7-2*Math.PI))<1e-9)
})

test('a reload holsters the saved gun without losing its selection or ammo',()=>{
  const w={fists:false},bag={},weapon={set:i=>weapon.index=i}
  restore(validate(save(),now),{p:{},stats:bag,w,net:{},pitch:{set(){}},weapon,toast(){}})
  assert.equal(w.fists,true)
  assert.equal(weapon.index,2)
  assert.deepEqual(bag.rounds,stats.rounds)
  assert.equal(bag.ammo,stats.ammo)
})

test('inside a room the snapshot keeps the city return position and no wanted level',()=>{
  const s=snapshot({p,stats,w:{game:{},back:{x:1,y:.1,z:2,a:0},wanted:9,crime:'Arson'}},now)
  assert.deepEqual([s.x,s.y,s.z,s.a,s.wanted,s.crime],[1,.1,2,0,0,''])
})

test('a plain reload resumes for 30 minutes, the update reload for six hours',()=>{
  assert.ok(validate(save({t:now-29*60e3}),now))
  assert.equal(validate(save({t:now-31*60e3}),now),null)
  assert.ok(validate(save({t:now-5*3600e3,update:true}),now))
  assert.equal(validate(save({t:now-7*3600e3,update:true}),now),null)
  assert.equal(validate(save({t:now+3600e3}),now),null)
})

test('broken or out-of-range snapshots fall back to the normal join',()=>{
  for(const bad of [{x:NaN},{z:1e7},{y:-500},{a:Infinity},{health:120},{money:-1},{ammo:'9'},{t:'now'},{v:2}])
    assert.equal(validate(save(bad),now),null,JSON.stringify(bad))
  for(const text of [null,'','{','[]','"x"','null'])assert.equal(decode(text,now),null)
  // A save from before B1496 still has the tab's cash, which the purse carries over once.
  const s=validate(save({money:12.7,pitch:5,wanted:-3}),now)
  assert.deepEqual([s.money,s.pitch,s.wanted],[12,.126,0])
})

test('a save with no health follows the knockout respawn rules',()=>{
  const s=validate(save({health:0}),now)
  assert.deepEqual([s.spawn,s.health,s.wanted],[true,100,0])
})

test('falls, swimming, fists and animations are not saved, so the reload starts on foot and standing',()=>{
  const s=encode(save())
  for(const k of ['fall','swimming','act','fists','ride','room'])assert.ok(!(k in JSON.parse(s)),k)
})

test('the arsenal keeps the pistol and drops unknown guns, stray rounds and a selection not owned',()=>{
  const s=validate(save({owned:[3,9,'1',-1,3],rounds:[50,5,6,'7'],grenades:99,selected:2}),now)
  assert.deepEqual([s.owned,s.rounds,s.grenades,s.selected],[[0,3],[0,0,0,0],0,0])
  const old=validate(save({owned:undefined,rounds:undefined,grenades:undefined,selected:undefined,drone:undefined,bombs:undefined}),now)
  assert.deepEqual([old.owned,old.rounds,old.grenades,old.drone,old.bombs,old.selected],[[0],[0,0,0,0],0,false,0,0])
  const odd=validate(save({drone:'yes',bombs:99}),now)
  assert.deepEqual([odd.drone,odd.bombs],[false,0])
})

test('a wanted level up to six stars and its crime survive; an unknown crime is dropped',()=>{
  assert.deepEqual([validate(save({wanted:60}),now).wanted,validate(save({wanted:61}),now).wanted],[60,0])
  assert.equal(validate(save({crime:'Hacking'}),now).crime,'')
  assert.equal(validate(save({wanted:0}),now).crime,'')
})

// B1085: a passenger comes back to the same departure, chosen stop and boarding stop.
test('a bus or coach passenger keeps the departure, the chosen stop and the boarding stop',()=>{
  const bus={id:'412:493731',dest:8,boarded:1,off:false,ticket:true}
  assert.deepEqual(decode(encode(snapshot({p,stats,w:{},bus},now)),now).bus,bus)
  assert.equal(decode(encode(snapshot({p,stats,w:{}},now)),now).bus,null)
  assert.equal(snapshot({p,stats,w:{game:{},back:p},bus},now).bus,null,'not from inside a room')
  assert.deepEqual(validBus({id:'1:2',dest:'x',boarded:0,off:1}),{id:'1:2',dest:null,boarded:0,off:false,ticket:false})
  assert.equal(validBus({id:'1:2',boarded:0,lead:600}).lead,600);assert.ok(!('lead' in validBus({id:'1:2',boarded:0,lead:'9'}))) // B2161
  for(const b of [{id:'x:2',boarded:0},{id:'1:2'},{id:'1:2',boarded:-1},{id:1,boarded:0},'1:2'])assert.equal(validBus(b),null)
})
test('a placed player is held until the terrain under them is known (B1725)',async()=>{
  const {held,terrainKnown,HOLD}=await import('../public/resume.js')
  assert.equal(terrainKnown(undefined),false)
  assert.equal(terrainKnown({arrived:new Set(['tile']),pending:{}}),false) // built flat, terrain still on its way
  assert.equal(terrainKnown({arrived:new Set(['terrain']),pending:{terrain:[1]}}),false) // in, not built in yet
  assert.equal(terrainKnown({arrived:new Set(['terrain']),pending:{}}),true) // empty or failed: flat is the truth
  assert.equal(terrainKnown(Object.create({grid:[0]})),true)
  // A wake-up or a start: the y is a placeholder, held while the ground is unknown however close it looks.
  assert.equal(held({age:100,known:false,gap:0,houses:false,ground:true}),true)
  assert.equal(held({age:100,known:true,gap:12,houses:false,ground:true}),false)
  // A resume on a roof waits for the houses, up to 2 s.
  assert.equal(held({age:100,known:true,gap:12,houses:false,ground:false}),true)
  assert.equal(held({age:2100,known:true,gap:12,houses:false,ground:false}),false)
  assert.equal(held({age:100,known:true,gap:.2,houses:false,ground:false}),false)
  assert.equal(held({age:HOLD,known:false,gap:0,houses:false,ground:true}),false)
})

// B1886: a reload took the vest off and put the gun away.
test('the vest and the gun in the hand come back after a reload, not after a knockout',()=>{
  const s=validate(save({},{wanted:0,crime:'',fists:false}),now);assert.deepEqual([s.armour,s.armed],[35,true])
  for(const armour of [undefined,-1,101,2.5,'50'])assert.equal(validate(save({armour}),now).armour,0)
  const down=validate(save({health:0},{wanted:0,crime:'',fists:false}),now);assert.deepEqual([down.spawn,down.armour,down.armed],[true,0,false])
  assert.equal(snapshot({p,stats,w:{game:{},back:p,fists:false}},now).armed,false)
})
