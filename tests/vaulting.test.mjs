// B1103 (M018): vaulting over low obstacles on foot (vault-rules.js, movement.js tryVault).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rule,through,ahead,motion,keep,decide,landingAt,keptRun,vaultAt,validVault,vaultTime,vaultPose} from '../public/vault-rules.js'
import {climbTime,mantlePose,vault as quickClimb} from '../public/climb-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
// A fence 0.2 m thick across the way, 2 m north of the origin; the player faces north (a=0 looks along -z).
const fence={x:0,z:-2,w:4,d:.2,h:1,a:0}
const run=(speed,{turn=0,side=0}={})=>{ // a track of the last quarter second going north at `speed`
  const out=[]
  for(let i=0;i<=6;i++){const t=i*.05;out.push({t,x:side*t,z:-speed*t,a:turn*i/6})}
  return out
}

test('B1103 a ray finds the near and far faces of a box, also turned, and misses beside it', () => {
  const r=through(fence,0,0,0,-1);assert.ok(Math.abs(r.tin-1.9)<1e-9&&Math.abs(r.tout-2.1)<1e-9)
  assert.equal(through(fence,5,0,0,-1),null);assert.equal(through(fence,0,-2,0,-1),null,'inside')
  const turned={x:0,z:-2,w:.2,d:4,h:1,a:Math.PI/2},t=through(turned,0,0,0,-1);assert.ok(Math.abs(t.tout-t.tin-.2)<1e-9)
})

test('B1103 the first thing ahead within reach, with its height over the feet and thickness', () => {
  const hit=ahead([fence],0,-.6,0,0);assert.equal(hit.b,fence);assert.ok(Math.abs(hit.height-1)<1e-9&&Math.abs(hit.thick-.2)<1e-9)
  assert.equal(ahead([fence],0,0,0,0),null,'too far');assert.equal(ahead([fence],0,-.6,0,Math.PI),null,'behind')
  assert.equal(ahead([{...fence,base:3}],0,-.6,0,0),null,'overhead');assert.equal(ahead([{...fence,h:.1}],0,-.6,0,0),null,'flat')
  const bin={x:0,z:-1.2,w:.6,d:.6,h:.9,a:0};assert.equal(ahead([fence,bin],0,-.4,0,0).b,bin,'the nearer one')
})

test('B1103 how the player was going: speed, turn of the heading and slip off it', () => {
  const m=motion(run(4.5),.3);assert.ok(Math.abs(m.speed-4.5)<1e-9&&m.turn===0&&m.slip<1e-6)
  assert.ok(motion(run(4.5,{turn:1.8}),.3).turn>1.4);assert.ok(motion(run(0,{side:3}),.3).slip>1.5,'a sidestep')
  assert.deepEqual(motion([],1),{speed:0,turn:0,slip:0});assert.equal(motion(run(4.5),1.5).speed,0,'stale')
  const slow=[{t:0,x:0,z:0,a:0},{t:.3,x:0,z:-1.5,a:0}];assert.ok(Math.abs(motion(slow,.35).speed-5)<1e-9,'two samples at 3 fps')
  const long=keep([...Array(20)].map((_,i)=>({t:i*.1,x:0,z:0,a:0})),1.9);assert.ok(long.length===6&&long[0].t>=1.4-1e-9)
  assert.ok(motion(run(4.5),.3,1.6).turn>1.5&&motion(run(4.5),.3,1.6).slip>1.5,'a flick of the mouse at the press')
  assert.deepEqual(keep([{t:0,x:0,z:0},{t:.1,x:0,z:-.5},{t:.2,x:30,z:0}],.2),[{t:.2,x:30,z:0}],'a warp starts again')
  assert.equal(keep([{t:.8,x:0,z:0},{t:1.4,x:0,z:0},{t:2,x:0,z:0}],2.1).length,3,'at least three at a slow rate');assert.equal(keep([{t:0,x:0,z:0},{t:1,x:0,z:0}],2).length,1)
})

test('B1103 walking or sprinting at a low thin obstacle vaults, at their own times', () => {
  const hit=ahead([fence],0,-.6,0,0),go=motion(run(4.5),.3)
  assert.deepEqual(decide(hit,go,{landing:0}),{kind:'walk',time:rule.walk})
  assert.deepEqual(decide(hit,motion(run(7),.3),{sprint:true,landing:0}),{kind:'run',time:rule.run})
  assert.ok(rule.run<rule.walk&&Math.abs(rule.walk-.45)<.05&&Math.abs(rule.run-.35)<.05)
})

test('B1103 a stop, a sharp turn, a sidestep, no room behind, too low, thick or tall gives a plain jump', () => {
  const hit=ahead([fence],0,-.6,0,0),go=motion(run(4.5),.3)
  assert.equal(decide(hit,motion(run(.3),.3),{landing:0}).no,'stopped')
  assert.equal(decide(hit,motion(run(4.5,{turn:1.6}),.3),{landing:0}).no,'turned')
  assert.equal(decide(hit,motion(run(0,{side:4}),.3),{landing:0}).no,'sideways')
  assert.equal(decide(hit,{speed:4,turn:0,slip:1.4},{landing:0}).no,'sideways')
  assert.equal(decide(hit,go,{landing:null}).no,'blocked');assert.equal(decide(hit,go,{landing:-1.5}).no,'blocked')
  assert.equal(decide({...hit,height:.3},go,{landing:0}).no,'low');assert.equal(decide({...hit,thick:2},go,{landing:0}).no,'thick')
  assert.equal(decide({...hit,height:1.5},go,{landing:0}).no,'tall','walking');assert.equal(decide(null,go).no,'none')
  assert.deepEqual(decide({...hit,height:1.5},go,{sprint:true,landing:0}),{kind:'climb',time:rule.climb},'sprinting climbs over')
  assert.equal(decide({...hit,height:2},go,{sprint:true,landing:0}).no,'tall')
})

test('B1103 the arc clears the top, lands on the far side, and a sprint keeps its run', () => {
  const from={x:0,y:0,z:-.6},hit=ahead([fence],0,-.6,0,0),l=landingAt(hit,0,-.6,0),to={...l,y:0}
  assert.ok(l.z<-2.1-.3,'past the far face')
  for(const kind of ['walk','run']){
    assert.deepEqual(vaultAt(from,1,to,0,kind),from);const end=vaultAt(from,1,to,1,kind);assert.ok(Math.abs(end.z-to.z)<1e-9&&Math.abs(end.y)<1e-9)
    for(let f=0;f<=1;f+=.02){const q=vaultAt(from,1,to,f,kind);if(q.z<-1.9&&q.z>-2.1)assert.ok(q.y>1,kind+' over the top at '+f)}
  }
  assert.ok(Math.abs(vaultAt(from,1,to,.25,'run').z-(from.z+(to.z-from.z)*.25))<1e-9,'a sprint goes on evenly')
  assert.ok(keptRun(7,'run')>keptRun(7,'walk')&&keptRun(-1,'run')===0)
})

test('B1103 the snapshot field and the figure: hand-plant kinds, their times, the old climb still its own', () => {
  assert.equal(validVault('walk'),'walk');assert.equal(validVault('run'),'run');assert.equal(validVault(true),true)
  for(const v of ['x',1,{},null,false])assert.equal(validVault(v),undefined)
  assert.equal(vaultTime({vault:'run'}),rule.run);assert.equal(climbTime({vault:'walk'}),rule.walk);assert.equal(climbTime({vault:true}),quickClimb)
  const j=()=>({rotation:{x:0,y:0,z:0}}),joints={body:j(),legs:[j(),j()],shins:[j(),j()],arms:[j(),j()],forearms:[j(),j()]}
  assert.equal(vaultPose(joints,1.1),false);assert.ok(vaultPose(joints,.5)&&joints.legs[0].rotation.x>.5)
  const actor={userData:{joints:{body:j(),legs:[j(),j()],shins:[j(),j()],arms:[j(),j()],forearms:[j(),j()]}}}
  mantlePose(actor,{mantle:1000,vault:'run'},1000+rule.run*1000/2);assert.ok(actor.userData.joints.legs[1].rotation.x>.5,'others see the tuck')
})

test('B1103 movement.js vaults on the Space press, not in cover, carrying, riding or swimming; the server passes it on', () => {
  const m=read('public/movement.js')
  for(const s of ['if(tryVault())return','p.carry||p.hide||p.ride||p.seat||G.passenger||p.swimming||w.game||ui.modal','p.vault=d.kind','c.arc?vaultAt('])assert.ok(m.includes(s),s)
  assert.ok(read('server/msg/position.mjs').includes('vault:!ride?validVault(m.pos.vault):undefined'))
})
