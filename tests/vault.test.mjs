// B1105 (M021): at a sprint the pull over a wall or onto a car is a quick vault and the run goes on from it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mantle,vault,carry,runOn,climbTime,mantlePose} from '../public/climb-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

test('B1105 a vault is quicker than a climb, and the snapshot says which for the others', () => {
  assert.ok(vault<mantle.time*.7&&vault>=.35);assert.equal(climbTime({mantle:1}),mantle.time);assert.equal(climbTime({mantle:1,vault:true}),vault);assert.equal(climbTime(undefined),mantle.time)
})

test('B1105 the run goes on at most of its speed after a vault, only forward and only from a vault', () => {
  assert.ok(Math.abs(runOn(7.4,true)-7.4*carry)<1e-9);assert.equal(runOn(-2,true),0);assert.equal(runOn(7.4,false),0);assert.ok(carry>.7&&carry<1)
})

test('B1105 the figure of a vault is done in the vault time, a climb still takes its own', () => {
  const j=()=>({rotation:{x:0,y:0,z:0}}),actor={userData:{joints:{body:j(),legs:[j(),j()],shins:[j(),j()],arms:[j(),j()],forearms:[j(),j()]}}}
  mantlePose(actor,{mantle:1000,vault:true},1000+vault*1000+5);assert.equal(actor.userData.joints.arms[0].rotation.x,0,'vault over')
  mantlePose(actor,{mantle:1000},1000+vault*1000+5);assert.notEqual(actor.userData.joints.arms[0].rotation.x,0,'climb still going')
})

test('B1105 movement.js vaults at a sprint and lands running; the server passes the climb on to the others', () => {
  const m=read('public/movement.js')
  for(const s of ['const quick=!!G.sprint&&!p.carry','time:quick?vault:mantle.time,run:runOn(kept(G.footVel,G.elapsed)[0],quick)}',
    'f=Math.min(1,(wall()-c.at)/c.time)','if(c.run)G.footVel={v:[c.run,0],at:G.elapsed}','p.vault=quick||undefined'])assert.ok(m.includes(s),s)
  const s=read('server/msg/position.mjs');assert.ok(s.includes('mantle:!ride&&Number.isFinite(m.pos.mantle)&&Math.abs(now-m.pos.mantle)<3000?m.pos.mantle:undefined'));assert.ok(s.includes('vault:!ride?validVault(m.pos.vault):undefined'))
})
