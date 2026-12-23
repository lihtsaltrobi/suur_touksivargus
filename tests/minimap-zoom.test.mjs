import test from 'node:test'
import assert from 'node:assert/strict'
import {rules,reach,scaleFor,autoZoom,spare,nextScale,due,picture,roadBlocks,leastScale} from '../public/minimap-zoom-rules.js'

// Runs legs [m/s, seconds, m/s² , options] along x at the HUD's 11 draws a second and gives the reach at each.
function run(legs,{z=autoZoom(),x=0,t=0,v=0,dt=1/11}={}){
  const log=[]
  for(const [want,secs,acc=3,o={},jump=0] of legs){
    x+=jump
    for(let k=0;k<secs/dt;k++){v+=Math.max(-acc*dt,Math.min(acc*dt,want-v));x+=v*dt;t+=dt;log.push(z.at(x,0,t,o))}
  }
  return {log,z,x,t,v,last:log.at(-1)}
}
const steepest=log=>Math.max(...log.slice(1).map((r,i)=>Math.abs(Math.log(r/log[i]))*11))
const near=(a,b,by=.09)=>assert.ok(Math.abs(Math.log(a/b))<by,a+' is not about '+b)

test('B1882: the reach grows with the speed and, in the air, with the height',()=>{
  assert.equal(reach(0),rules.near);assert.equal(reach(rules.slow),rules.near)
  const list=[50,90,140,200].map(k=>Math.round(reach(k/3.6)));assert.deepEqual(list,[...list].sort((a,b)=>a-b))
  near(reach(50/3.6),131);near(reach(90/3.6),223)
  assert.ok(reach(44,150)>reach(44)+100);assert.equal(reach(20,8),reach(20),'a bridge is not flying');assert.equal(reach(900,9000),rules.most)
})
test('on foot nothing moves, not even at a boosted sprint; standing still is the old map',()=>{
  const {log}=run([[4.7,10,8,{foot:true}],[11.5,20,8,{foot:true}],[0,5,8,{foot:true}]])
  assert.ok(log.every(r=>Math.abs(r-rules.near)<1e-6))
})
test('accelerate, cruise, brake: it follows with a lag, without a jump or an overshoot, and comes back',()=>{
  const go=run([[25,40]]);near(go.last,reach(25));assert.ok(Math.max(...go.log)<reach(25)*1.1)
  assert.ok(go.log[5*11]<reach(15)*1.02,'it lags behind the speed')
  for(let i=1;i<go.log.length;i++)assert.ok(go.log[i]>=go.log[i-1]-1e-6,'only opens')
  const back=run([[0,40,6]],go);assert.equal(back.last,rules.near);for(let i=1;i<back.log.length;i++)assert.ok(back.log[i]<=back.log[i-1]+1e-6)
  assert.ok(steepest([...go.log,...back.log])<=rules.rate+1e-6)
})
test('a short stop at the lights and small changes of speed do not pump it',()=>{
  const go=run([[14,30]]),at=go.last
  const on=run([[0,7,6],[14,10],[12,6],[15,6],[13,6]],go)
  assert.ok(on.log.every(r=>Math.abs(Math.log(r/at))<.13),Math.min(...on.log)+' … '+Math.max(...on.log))
})
test('a teleport, a room and getting in or out do not swing it',()=>{
  const {log}=run([[4,5,8,{foot:true}],[4,5,8,{foot:true},180000],[4,1,8,{foot:true},-300],[4,5,8,{foot:true},40]])
  assert.ok(log.every(r=>Math.abs(r-rules.near)<1e-6))
  const car=run([[25,40]]),after=run([[25,10,3,{},50000]],car);assert.ok(after.log.every(r=>Math.abs(Math.log(r/car.last))<.09))
  // Out of a car that was fast: back in a few seconds, slowly enough.
  const out=run([[0,1,30],[4,14,8,{foot:true}]],car);assert.equal(out.last,rules.near);assert.ok(steepest(out.log)<=rules.rate+1e-6)
  // A tab that slept does not count the way it did not see.
  const z=autoZoom();for(let t=0;t<5;t+=.09)z.at(0,0,t);assert.equal(z.at(9000,0,60),rules.near);assert.equal(z.at(9000,0,60.3),rules.near)
})
test('slow frames give the same zoom and never overshoot',()=>{
  const a=run([[25,30]]),b=run([[25,30]],{dt:.3});near(a.last,b.last,rules.band+.001);assert.ok(Math.max(...b.log)<reach(25)*1.1)
})
test('the step chosen by hand stays in force, and the speed opens the map from it',()=>{
  assert.equal(scaleFor(2.55,rules.near),2.55);assert.equal(scaleFor(.4,rules.near),.4)
  for(const s of [5.1,3.6,2.55,1.4,.75])assert.ok(scaleFor(s,reach(25))<s)
  assert.ok(scaleFor(3.6,reach(25))>scaleFor(2.55,reach(25)))
  assert.equal(scaleFor(.2,rules.most),leastScale);assert.equal(scaleFor(.1,rules.most),.1)
})
test('a kept picture covers the map while the zoom drifts, and few are drawn',()=>{
  assert.ok(spare(2.55,2.55)>80);assert.equal(due(2.55,2.55,2.55,0,true),'')
  assert.equal(due(2.55,2.55,2.55,200,true),'now');assert.equal(due(.2,2.55,2.55,0,true),'now')
  // A whole pull away to 90 km/h: six draws pass between asking for a picture and having it.
  const z=autoZoom();let s0=2.55,cx=0,x=0,v=0,t=0,wait=0,ask=null,drawn=0
  for(let k=0;k<11*40;k++){
    t+=1/11;v=Math.min(25,v+3/11);x+=v/11
    const s=scaleFor(2.55,z.at(x,0,t)),goal=scaleFor(2.55,z.aim),off=Math.abs(x-cx)
    assert.ok(picture.half/s0>=off+picture.radius/s,'the edge shows at '+t.toFixed(1)+' s')
    if(ask){if(--wait===0){({s0,cx}=ask);ask=null;drawn++}}
    else if(due(s0,s,goal,off,z.steady)){ask={s0:z.steady?s:nextScale(s,goal),cx:x+(x-cx)*.6};wait=6}
  }
  assert.ok(drawn<=16,drawn+' pictures in 40 s');near(s0,scaleFor(2.55,z.aim),.02)
})
test('pieces of streets cover the ground once',()=>{
  assert.deepEqual(roadBlocks(0,0,900),[[0,0]]);assert.deepEqual(roadBlocks(1000,0,500),[[0,0],[7,0]])
  assert.equal(roadBlocks(1050,-1050,600).length,4)
})
