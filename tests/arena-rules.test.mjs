// B968: Depot 62 alone: the computer shoots only at what it sees, warns first, moves between cover and learns.
import test from 'node:test'
import assert from 'node:assert/strict'
import {sees,walk,gun,trigger,chance} from '../public/bot-rules.js'
import {cover,spots,lane,foe,step,skill,better,easier,top} from '../public/plugins/arena/rules.js'
import {games,fair,shown} from '../public/scores-rules.js'

const at=(x,z,moving=false)=>({x,z,moving})
test('B968: a wall between stops the shot both ways; a box below the gun does not',()=>{
  const wall=[{x:0,z:0,w:4,d:1,h:2}]
  assert.ok(!sees(at(0,5),at(0,-5),wall)&&!sees(at(0,-5),at(0,5),wall))
  assert.ok(sees(at(3,5),at(3,-5),wall)&&sees(at(-5,5),at(5,5),wall))
  assert.ok(sees(at(0,5),at(0,-5),[{...wall[0],h:1}]))
  for(const a of [at(0,10),at(6,3),at(-9,9)])for(const s of spots)assert.equal(sees(a,s.peek,cover),sees(s.peek,a,cover))
})
test('B968: the gun goes up before every shot, and hiding in that time saves you',()=>{
  const g=gun(),k={raise:.9,rest:1}
  assert.equal(trigger(g,.1,false,k),'')
  assert.equal(trigger(g,.1,true,k),'raise');assert.equal(trigger(g,.5,true,k),'')
  assert.equal(trigger(g,.5,false,k),'lower')
  assert.equal(trigger(g,.1,true,k),'raise');assert.equal(trigger(g,.91,true,k),'fire')
  assert.equal(trigger(g,.5,true,k),'');assert.equal(trigger(g,.6,true,k),'');assert.equal(trigger(g,.1,true,k),'raise')
  assert.ok(chance(.8,true)<chance(.8,false))
})
test('B968: its places hide it from the start, and no way between them runs through a block',()=>{
  for(const s of spots){
    assert.ok(!sees(s.hide,at(0,10),cover),'hidden');if(s!==spots[3])assert.ok(sees(s.peek,at(0,10),cover),'steps out into view')
    for(const [a,b] of [[s.hide,s.peek],[s.peek,{x:s.peek.x,z:lane}]])assert.ok(sees(a,b,cover))
  }
  assert.ok(sees({x:-13,z:lane},{x:10,z:lane},cover))
})
test('B968: a player behind cover is never hit; one standing in the open is, again and again; ends mirror',()=>{
  const run=(player,level,seconds,team=0)=>{
    let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647
    const f=foe(team),n={raise:0,fire:0,hit:0,lower:0,spots:new Set()}
    for(let t=0;t<seconds;t+=1/60){const did=step(f,1/60,player,level,random);if(did)n[did]++;n.spots.add(f.spot)}
    return n
  }
  const hidden=run(at(-4,8.2),5,120) // behind the crate, seen from nowhere it stands
  assert.equal(hidden.hit+hidden.fire,0)
  const open=run(at(0,10),0,120)
  assert.ok(open.hit>=8&&open.raise>=open.hit+open.fire,'warned before each');assert.ok(open.spots.size>=3,'moves about')
  assert.deepEqual(run({x:0,z:-10},0,30,1).hit,run(at(0,10),0,30).hit)
  assert.ok(run(at(0,10),5,120).hit>open.hit*1.5,'better at the top')
  assert.ok(run(at(0,10,true),0,240).hit<run(at(0,10),0,240).hit,'running helps')
})
test('B968: better for each win up to the top, easier after a loss; the row of wins has a board',()=>{
  assert.equal(better(0),1);assert.equal(better(top),top);assert.equal(easier(1),0);assert.equal(easier(4),2)
  for(let i=1;i<=top;i++)assert.ok(skill(i).raise<skill(i-1).raise&&skill(i).chance>skill(i-1).chance&&skill(i).raise>.4)
  assert.equal(games.arena.plugin,'arena');assert.ok(fair('arena',3)&&!fair('arena',0));assert.equal(shown('arena',3),'3')
})
test('walking eats the path and arrives',()=>{
  const b={x:0,z:0},path=[{x:1,z:0},{x:1,z:1}]
  assert.ok(!walk(b,path,1,1.5));assert.deepEqual([b.x,b.z],[1,.5]);assert.ok(walk(b,path,1,1))
})
