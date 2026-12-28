// B1982: signals.js lights() run over a whole junction, day and night, with cars and walkers. The rules have tests of their
// own (signals.test.mjs), but nothing ran the loop itself with an arm in it, and a missing import went by unseen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lights,signal} from '../public/signals.js'
import {stateOf} from '../public/signals-rules.js'
import {GO} from '../public/jams-rules.js'

const step=.5
export const scene=()=>{
  const arm=(phase,hx,hz)=>({phase,pole:{a:0},points:[{x:-hx*13+hz*2,z:-hz*13-hx*2,stop:0}],line:{x:-hx*13,z:-hz*13,hx,hz,lo:-1,hi:4},shown:null,
    lamps:{at:0,mesh:{setColorAt(){},instanceColor:{}}}})
  const s={x:0,z:0,box:12,axis:{dx:1,dz:0},offset:7,lead:'main',cross:'street',arms:[arm(0,1,0),arm(0,-1,0),arm(1,0,1),arm(1,0,-1)],
    roads:[{dx:1,dz:0,len:20,width:8},{dx:-1,dz:0,len:20,width:8},{dx:0,dz:1,len:20,width:8},{dx:0,dz:-1,len:20,width:8}],
    walks:[0,1].map(phase=>({phase,shown:null,lamps:{at:0,mesh:{setColorAt(){},instanceColor:{}}}}))}
  // Cars that come, turn left or right in the box and go; walkers that step to and fro over the kerb.
  const car=(k,yaw,turn)=>({id:'0,0,'+k,speed:6,k,yaw,turn,actor:{parent:{},position:{x:0,y:0,z:0},rotation:{y:yaw}}})
  const cars=[0,1,2,3,4,5,6,7].map(k=>car(k*37,k*Math.PI/2,[0,1.4,-1.4][k%3]))
  const walkers=[0,1,2,3,4,5].map(k=>{
    const at=t=>{const s=Math.sin(t/9+k)*9;return k%2?{x:s,z:6+k}:{x:6+k,z:s}}
    return {route:at,actor:{position:{x:0,y:0,z:0}},put(t){const q=at(t);this.actor.position.x=q.x;this.actor.position.z=q.z}}
  })
  const t={x:0,z:0,cars,walkers,signals:[s]}
  return {s,cars,walkers,tiles:new Map([['0,0',t]]),move(time){
    for(const c of cars){const d=((time*c.speed+c.k)%70)-35,y=c.yaw+(d>0?c.turn*Math.min(1,d/8):0),q=c.actor.position;q.x=-Math.sin(y)*d+Math.cos(c.yaw)*2;q.z=-Math.cos(y)*d-Math.sin(c.yaw)*2;c.actor.rotation.y=y}
    for(const w of walkers)w.put(time)
  }}
}
test('every lamp of a junction shows what the rules say, and its line stands at amber and red',()=>{
  const {s,tiles,move}=scene(),seen=new Set(),sums={kerb:0,crossing:0,left:0,right:0}
  for(let time=1000;time<1200;time+=step){
    const obstacles=[];move(time);lights(tiles,time,obstacles,[],()=>720,false)
    for(const arm of s.arms){
      const state=stateOf(s.plan.u,arm.phase,s.plan);seen.add(state)
      assert.equal(arm.shown,state)
      assert.equal(obstacles.includes(arm.points[0]),state!=='green')
      if(state!=='green')assert.ok(arm.points[0].stop>=GO[state])
    }
    for(const h of s.walks)assert.ok(h.shown==='walk'||h.shown==='stop')
    for(const k in sums)sums[k]+=signal[k]
  }
  assert.deepEqual([...seen].sort(),['amber','green','red'])
  for(const k in sums)assert.ok(sums[k]>0,k)
})
test('at night the lights flash and the walk heads are dark',()=>{
  const {s,tiles,move}=scene();move(5000)
  lights(tiles,5000,[],[],()=>150,false)
  assert.equal(signal.flash,1);assert.ok(s.arms.every(a=>a.shown==='flash'||a.shown==='dark'));assert.ok(s.walks.every(h=>h.shown==='off'))
})
