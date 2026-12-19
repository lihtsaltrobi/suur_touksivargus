// B998: Lehola linnus · 1217, the coop time jump to defend Lembitu's gate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fort,plan,list,total,where,gateLeft,outcome,waveAt,fresh,restart,hit,line} from '../public/plugins/lembitu/rules.js'

test('B998 three waves of raiders cross the field to the gate, the same for every client',()=>{
  assert.equal(total,plan.waves.reduce((a,b)=>a+b));assert.deepEqual(list.map(r=>r.wave),plan.waves.flatMap((n,k)=>Array(n).fill(k)))
  for(const r of list){
    assert.equal(where(r,r.spawn-1),null)
    const a=where(r,r.spawn),b=where(r,r.arrive+5000)
    assert.ok(a.walking&&a.z<-40,'sets out from the woods');assert.ok(!b.walking&&Math.abs(b.x)<=2.2&&b.z>-3,'stands at the gate')
    assert.ok(r.arrive-r.spawn>25000,'a defender has time to shoot')
  }
  assert.equal(waveAt(0),0);assert.equal(waveAt(plan.lead),1);assert.equal(waveAt(plan.lead+2*plan.every),3)
})

test('B998 the gate falls when nobody defends it, and holds when every raider falls before it',()=>{
  const run=fresh(null,1000)
  assert.equal(gateLeft(run,list[0].arrive),fort.gateHp);assert.equal(outcome(run,plan.lead+plan.every*2),'lost')
  let saved=run
  for(const r of list)for(let i=0;i<plan.hp;i++)saved=hit(saved,r.id,1,r.spawn+1000)||saved
  assert.equal(Object.keys(saved.d).length,total);assert.equal(outcome(saved,list.at(-1).arrive+60000),'won');assert.equal(gateLeft(saved,1e7),fort.gateHp)
  assert.match(line(saved,saved.start+list.at(-1).arrive+60000),/Linnus päästetud · \+€30/)
})

test('B998 hits add up from all defenders; only a raider on the field can be hit, and only until it falls',()=>{
  const r=list[3],run=fresh(null,0)
  assert.equal(hit(run,r.id,1,r.spawn-1),null);assert.equal(hit(run,99,1,1e6),null);assert.equal(hit(run,r.id,0,r.spawn),null)
  const a=hit(run,r.id,1,r.spawn+10),b=hit(a,r.id,1.5,r.spawn+20);assert.equal(b.h[r.id],2.5);assert.equal(b.d[r.id],undefined)
  const c=hit(b,r.id,1,r.spawn+30);assert.equal(c.d[r.id],r.spawn+30);assert.equal(hit(c,r.id,1,r.spawn+40),null)
  assert.equal(run.h[r.id],undefined,'the old run is not changed')
})

test('B998 a new run starts when none is on, the last one ended or went stale, or one defender enters alone',()=>{
  const run=fresh({n:4},10000);assert.equal(run.n,5)
  assert.ok(restart(null,0,false));assert.ok(!restart(run,run.start+1000,false));assert.ok(restart(run,run.start+1000,true))
  assert.ok(restart(run,run.start+plan.lead+plan.every*2,false),'lost');assert.ok(restart(run,run.start+plan.stale+1,false))
})

test('B998 the room is a bundled game in Suure-Jaani and its foes can be shot',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const m=src('plugins/lembitu/index.js');assert.ok(m.includes("export function bots()"));assert.ok(m.includes("export function hitBot(target,power=1)"))
  const shots=src('weapons-play.js');assert.ok(shots.includes('if(w.game?.bots)targets.push(...w.game.bots())'));assert.ok(shots.includes('if(w.game)return w.game.hitBot?.(target,power)'))
  assert.ok(!/from '\.\.\/\.\.\/(hud|game|weapons-play)\.js'/.test(m),'no browser-only modules in a plugin')
})
