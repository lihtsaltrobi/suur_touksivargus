import test from 'node:test'
import assert from 'node:assert/strict'
import {soft,fresh,feel,swing,shape,lift,limit,widen,widest} from '../public/lean-rules.js'
import {wheelSpots} from '../public/tyres.js'

// Drives a car with speed v(t) and turning rate w(t) and returns the state after each frame.
function drive(v,w,seconds,type='Car',fps=60){
  let x=0,z=0,a=0;const s=fresh(x,z,a),out=[]
  for(let t=0;t<seconds;t+=1/fps){a+=w(t)/fps;x-=Math.sin(a)*v(t)/fps;z-=Math.cos(a)*v(t)/fps;swing(feel(s,x,z,a,1/fps),type,1/fps);out.push({...s})}
  return out
}
test('the body leans out of a bend and comes back level',()=>{
  const left=drive(()=>14,t=>t<2?.5:0,5);assert.ok(left[110].roll>.05,'a left turn leans right')
  assert.ok(drive(()=>14,()=>-.5,2).at(-1).roll<-.05);assert.ok(Math.abs(left.at(-1).roll)<.002)
  assert.ok(Math.min(...left.map(s=>s.roll))>-.006,'B2133: it hardly rocks past level')
  for(const s of drive(()=>30,()=>2,3,'Van'))assert.ok(Math.abs(s.roll)<limit.roll*1.5)
})
test('braking dips the nose, speeding up squats the tail, steady driving does neither',()=>{
  assert.ok(drive(t=>4*t,()=>0,2).at(-1).pitch>.012);assert.ok(drive(t=>20-9*t,()=>0,1.5).at(-1).pitch<-.025)
  assert.ok(Math.abs(drive(()=>20,()=>0,3).at(-1).pitch)<.001)
  const [,,,, ,dip]=shape({roll:0,pitch:-.04});assert.ok(dip*-2<0,'the nose at -z goes down')
})
test('a softer car leans more, and every car has its softness',()=>{
  const roll=type=>drive(()=>10,()=>.5,2,type).at(-1).roll
  assert.ok(roll('Van')>roll('Car')&&roll('Car')>roll('Sport'))
  for(const type of Object.keys(wheelSpots))if(type!=='Bus')assert.ok(soft[type],type)
})
test('B2133 the body turns whole: no side is slanted or stretched against another',()=>{
  for(const [roll,pitch] of [[.08,0],[0,-.035],[-.06,.02]]){
    const [a,b,c,d,e,f,g,h,i]=shape({roll,pitch}),dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2],col=[[a,d,g],[b,e,h],[c,f,i]]
    for(let m=0;m<3;m++)for(let n=0;n<3;n++)assert.ok(Math.abs(dot(col[m],col[n])-(m===n?1:0))<1e-9)
  }
  assert.ok(shape({roll:.05,pitch:0})[1]>0,'the roof goes to the right');assert.ok(shape({roll:0,pitch:.03})[5]<0,'the tail (+z) goes down')
})
test('the wheels stay on the road',async()=>{
  const {travels}=await import('../public/wheel-travel-rules.js') // B2133: the springs of the wheels take up what the body tilts
  for(const roll of [-limit.roll,limit.roll])for(const pitch of [-limit.pitch,limit.pitch]){
    const m=shape({roll,pitch});const at=[-.95,.95].flatMap(x=>[-1.45,1.45].map(z=>m[3]*x+m[5]*z)),up=travels([0,0,0,0],at,[0,0,0,0])
    at.forEach((y,i)=>assert.ok(Math.abs(y+up[i])<.03,String(y+up[i])))
  }
  assert.equal(lift({roll:0}),0);assert.ok(lift({roll:-limit.roll})>.02&&lift({roll:limit.roll})<.03,'the low arch clears the tyre')
})
test('a jump to another place is no jolt',()=>{
  const s=fresh(0,0,0);for(let i=0;i<60;i++)swing(feel(s,0,-i*.2,0,1/60),'Car',1/60)
  for(let i=0;i<30;i++)swing(feel(s,500,300-i*.2,2,1/60),'Car',1/60);assert.ok(Math.abs(s.roll)<.01&&Math.abs(s.pitch)<.01)
})
test('the view widens with speed up to a limit',()=>{
  assert.equal(widen(0),0);assert.equal(widen(7),0);assert.ok(widen(15)>1&&widen(15)<widen(25));assert.equal(widen(60),widest);assert.equal(widen(-20),widen(20))
})
test('B1982: a body that stands or rolls straight on is not written again, one that leans or gives on its springs is',async()=>{
  const {settled,wrote,heave}=await import('../public/lean-rules.js'),s=fresh(0,0,0)
  assert.equal(settled(s),false);wrote(s);assert.equal(settled(s),true)
  let writes=0,z=0,a=0
  for(let i=0;i<600;i++){
    const bend=i>=200&&i<300;if(bend)a+=.01
    z-=.2;swing(feel(s,0,z,a,1/60),'Car',1/60);heave(s,i>=400?.15:0,1/60)
    // What is on the screen is never off by more than the hundredth of a degree.
    if(!settled(s)){wrote(s);writes++}
    assert.ok(Math.abs(s.roll-s.wr)<3e-4&&Math.abs(s.pitch-s.wp)<3e-4&&Math.abs(s.h-s.wh)<3e-4)
  }
  assert.ok(writes>60&&writes<360,String(writes))
})
