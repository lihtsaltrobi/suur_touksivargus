// B2357: a boat against a boat (public/boat-bump-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {boats,craft,stepBoat} from '../public/boat-rules.js'
import {touch,body,velocity,meet,thrown,drifts,sway,swing,apart,judgeBoats,went,sails,bump} from '../public/boat-bump-rules.js'

const sea=()=>true,at=(type,x,z,a=0)=>({type,x,z,a})
test('every boat has a weight, and hulls touch where they meet',()=>{
  for(const [k,b] of Object.entries(boats))assert.ok(b.kg>300&&b.kg<200000,k+' '+b.kg)
  assert.equal(touch(at('kala',0,0),at('jaht',5,0)),null)
  const c=touch(at('kala',2.3,0),at('jaht',0,0));assert.ok(Math.abs(c.nx-1)<1e-6&&Math.abs(c.depth-.2)<1e-6&&Math.abs(c.cx-1.2)<1e-6,JSON.stringify(c))
  const through=touch(at('kala',0,1,Math.PI/2),at('jaht',0,0));assert.ok(through.depth>2&&Math.hypot(through.nx,through.nz)>.99)
})
// A boat sails into one that lies moored, as boat-bump.js lets it.
function strike(type,moored,speed,water=sea,seconds=25){
  const b={...craft(type,{x:0,z:12,a:0}),speed},berth=at(moored,0,0,Math.PI/2),s=sway();let far=0,hard=0,after=null
  for(let i=0;i<seconds*60;i++){
    stepBoat(b,{throttle:after?0:speed/boats[type].speed},1/60,water);drifts(b,1/60,water)
    const o=at(moored,berth.x+s.x,berth.z+s.z,berth.a+s.a),c=touch(b,o)
    if(c){const B=body(o,s.vx,s.vz,s.w);if(s.held){B.kg*=1e4;B.inertia*=1e4}const hit=meet(body(b,...velocity(b)),B,c);if(hit.closing>.05){thrown(b,hit.a.vx,hit.a.vz,hit.a.w);Object.assign(s,{vx:hit.b.vx,vz:hit.b.vz,w:hit.b.w});hard=Math.max(hard,hit.a.blow);after??=velocity(b)}apart(b,boats[type].kg,c,{kg:boats[moored].kg,s,at:berth},water)}
    const on=swing(s,berth,1/60,water);far=Math.max(far,Math.hypot(s.x,s.z));if(after&&!on&&i>600)break
  }
  const c=touch(b,at(moored,berth.x+s.x,berth.z+s.z,berth.a+s.a))
  return {b,s,far,hard,after,in:c?.depth||0}
}
test('a moored boat gives by weight, no farther than its ropes, and comes back to its berth',()=>{
  const light=strike('rib','kala',8),heavy=strike('kala','rib',8),two=strike('kaater','kala',5)
  assert.ok(light.after[1]>-1,'the rubber boat is stopped: '+light.after);assert.ok(heavy.after[1]<-5,'the fishing boat goes on: '+heavy.after)
  assert.ok(light.hard>heavy.hard*3);assert.ok(heavy.far>light.far&&heavy.far<bump.rope.long+1.2,heavy.far+' '+light.far)
  for(const r of [light,two])assert.ok(Math.hypot(r.s.x,r.s.z)<1.6&&r.in<.12,JSON.stringify([r.s,r.in]))
  // Nobody at it: back where it lay.
  const s={...sway(),vx:3,w:.5};let n=0;while(swing(s,at('kala',0,0),1/60,sea)&&n<3600)n++
  assert.ok(n<1500&&Math.hypot(s.x,s.z)<.02,n+' '+s.x)
})
test('against the quay behind it, it is a wall, and never goes onto the land',()=>{
  const water=(x,z)=>z>-1.6,r=strike('kala','jaht',6,water,12);assert.ok(r.s.z>-.5,String(r.s.z));assert.ok(r.b.z>1,String(r.b.z))
})
test('the server works out the blow from how both really went',()=>{
  const now=10000,a={boat:'kala',x:0,z:5,a:0,y:0},q={boat:'rib',x:0,z:0,a:Math.PI/2,y:0},va=went({x:0,z:11,t:9000},a,now)
  assert.deepEqual(va,[0,-6]);assert.deepEqual(went({x:0,z:900,t:9000},a,now)[1]>-20,true);assert.deepEqual(went(null,a,now),[0,0])
  const hit=judgeBoats(a,q,va,[0,0],{x:0,z:0,a:Math.PI/2});assert.ok(hit.dz<-4&&hit.boat,JSON.stringify(hit))
  const back=judgeBoats({...q,x:0,z:5,a:0},{...a,x:0,z:0,a:Math.PI/2},[0,-6],[0,0],{x:0,z:0,a:Math.PI/2});assert.ok(Math.abs(back.dz)<1,'a light one hardly moves it: '+back.dz)
  assert.equal(judgeBoats(a,q,va,[0,0],{x:40,z:0,a:0}).why,'elsewhere');assert.equal(judgeBoats(a,q,[0,0],[0,0],{x:0,z:0,a:Math.PI/2}).why,'slow')
  assert.equal(judgeBoats({...a,z:30},q,va,[0,0],{x:0,z:0,a:0}).why,'touch');assert.equal(judgeBoats(a,q,va,[0,0],null).why,'shape')
  assert.equal(sails(a,{...q,sub:{d:5}}),false);assert.equal(sails({...a,chill:true},q),false)
})
