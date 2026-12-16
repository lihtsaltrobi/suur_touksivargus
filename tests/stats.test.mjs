import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,record,rank,revive,saved,validRep,fame} from '../public/stats-rules.js'
import {crimes} from '../public/chase.js'

test('deeds count per session and in all, and move the reputation with a reason',()=>{
  const b=fresh()
  assert.equal(record(b,'hitch',{},0).d,4)
  record(b,'fare',{},1);record(b,'crash',{},2);record(b,'npc',{},3)
  assert.deepEqual([b.session.jobs,b.all.jobs,b.session.crashes,b.session.npc],[2,2,1,1])
  assert.equal(b.score,6)
  assert.deepEqual(b.log.map(e=>[e.d,e.why]),[[-1,'avarii'],[3,'taksosõit'],[4,'võtsid hääletaja peale']])
  assert.equal(record(b,'crime',{crime:crimes.arson},4).d,-5)
  assert.equal(record(b,'nonsense',{},5).d,0)
})
test('the same reason in a row joins one line, and the log keeps the newest five',()=>{
  const b=fresh()
  for(let i=0;i<4;i++)record(b,'crime',{crime:crimes.assault},i*1000)
  assert.deepEqual(b.log,[{d:-4,why:'ründasid',at:3000,n:4}])
  for(const k of ['hitch','fare','job','desk','errand','careful'])record(b,k,{},1e6)
  assert.equal(b.log.length,fame.log)
})
test('a third knockout of the same player within minutes is a repeat',()=>{
  const victim=fresh(),attacker=fresh()
  const t=[0,60e3,120e3]
  assert.deepEqual(t.map(at=>record(victim,'down',{name:'A'},at).repeat),[false,false,true])
  assert.deepEqual(victim.lost.A,[3,3])
  const r=t.map(at=>record(attacker,'floored',{name:'B'},at))
  assert.deepEqual(r.map(x=>x.d),[-5,-5,-15])
  assert.equal(attacker.log[0].why,'korduv rünnak: B')
  assert.equal(attacker.score,-25)
  // Spread over more than the window it is not a repeat.
  const slow=fresh()
  assert.equal([0,fame.window,2*fame.window].map(at=>record(slow,'down',{name:'A'},at).repeat).some(Boolean),false)
})
test('labels follow the score and a saved book starts a new session',()=>{
  assert.deepEqual([100,50,20,0,-14,-15,-49,-50,-100].map(s=>rank(s)[1]),['Kangelane','Kangelane','Hea naaber','Kodanik','Kodanik','Huligaan','Huligaan','Kurjategija','Kurjategija'])
  const b=fresh();record(b,'down',{name:'A'},0);record(b,'job',{},0)
  const back=revive(JSON.parse(JSON.stringify(saved(b))))
  assert.deepEqual([back.score,back.all.jobs,back.session.jobs,back.lost.A],[2,1,undefined,[0,1]])
  assert.equal(revive({score:1e9}).score,fame.high)
  assert.deepEqual(revive('x'),fresh())
})
test('the server passes on only a whole score in range',()=>{
  assert.deepEqual([0,-100,100,5].map(validRep),[0,-100,100,5])
  for(const bad of [101,-101,1.5,'5',NaN,undefined,{}])assert.equal(validRep(bad),undefined)
})
