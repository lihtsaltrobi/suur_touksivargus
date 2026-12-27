import {test} from 'node:test'
import assert from 'node:assert/strict'
import {herds} from '../public/vabaohu-place.js'
import {step,fresh,pace,wind,validHorse,key,wandering,homeAfter,alone,turnRate,astride,top,clear} from '../public/riding-rules.js'
import {validState} from '../server/state.mjs'
import {topSpeed} from '../server/leap.mjs'
import {vehicles} from '../public/motion.js'

const flat={height:()=>0,blocked:()=>false,deep:()=>false,hard:false},on={forward:1,side:0}
const run=(s,input,seconds,env=flat,dt=1/60)=>{const seen=[];for(let t=0;t<seconds;t+=dt){const e=step(s,input,dt,env);if(e)seen.push(e)}return seen}
test('B1800: the trot by itself, a walk and a gallop when asked, and back to a stand',()=>{
  const s=fresh();run(s,on,4);assert.ok(Math.abs(s.speed-pace.trot)<.01);run(s,{...on,run:true},6);assert.ok(Math.abs(s.speed-pace.gallop)<.01)
  run(s,{...on,walk:true},6);assert.ok(Math.abs(s.speed-pace.walk)<.01);run(s,{forward:0,side:0},3);assert.equal(s.speed,0);run(s,{forward:-1,side:0},2);assert.ok(s.speed<0)
})
test('B1800: the gallop tires it, and it gets its wind back',()=>{
  const s=fresh();run(s,{...on,run:true},wind.lasts+8);assert.ok(s.winded&&s.speed<6.5,'blown: '+s.speed)
  run(s,{...on,run:true},5);assert.ok(s.speed<6.5,'will not gallop yet');run(s,on,wind.back);assert.ok(!s.winded&&s.stamina>.8);run(s,{...on,run:true},4);assert.ok(s.speed>8)
})
test('B1800: over a fence with Space, and it stops at one without',()=>{
  const fence={...flat,blocked:(x,z,y)=>z<-30&&z>-30.2&&y<1.12}
  for(const fast of [false,true]){
    const s=fresh();let jumped=false,high=0
    for(let t=0;t<9;t+=1/60){const ask=!jumped&&s.z<-30+(fast?4.6:2.9)+1.35*0;const e=step(s,{forward:1,side:0,run:fast,jump:ask},1/60,fence);if(e==='jump')jumped=true;high=Math.max(high,s.y)}
    assert.ok(jumped&&s.z<-33,'over it at '+(fast?'the gallop':'the trot')+' '+s.z);assert.ok(high>.9&&high<1.5,'height '+high);assert.equal(s.y,0);assert.equal(s.air,-1)
  }
  const s=fresh(),seen=run(s,on,12,fence);assert.ok(seen.includes('refuse'));assert.ok(s.z>-29&&s.speed<1.5)
})
test('B1800: it refuses deep water and a cliff, slows uphill and on asphalt, turns wider the faster it goes',()=>{
  const water={...flat,deep:(x,z)=>z<-20},s=fresh();assert.ok(run(s,{...on,run:true},10,water).includes('refuse'));assert.ok(s.z>-20)
  const cliff={...flat,height:(x,z)=>z<-20?(-20-z)*1.6:0},c=fresh();run(c,on,12,cliff);assert.ok(c.z>-22)
  const v=env=>{const s=fresh();run(s,{...on,run:true},5,{...flat,...env});return s.speed};assert.ok(v({height:(x,z)=>-z*.3})<v({})*.6);assert.ok(v({hard:true})<v({})*.75)
  assert.ok(turnRate(pace.gallop)<turnRate(pace.walk));assert.ok(pace.gallop/turnRate(pace.gallop)>pace.trot/turnRate(pace.trot))
})
test('B1800: left alone it grazes, then walks home, the same for everybody',()=>{
  const s={x:100,z:0,a:1,at:1000},home={x:0,z:0},o={}
  assert.equal(wandering(s,home,1000+30e3,o).does,'graze');assert.equal(o.x,100);assert.equal(wandering(s,home,1000+(alone.graze+10)*1e3,o).does,'walk');assert.ok(Math.abs(o.x-82)<.01)
  assert.equal(wandering(s,home,1000+homeAfter(s,home)*1e3+1,o),null)
})
test('B1800: the server knows the horse: its state is checked and its speed bounded',()=>{
  const o={id:'12:-4/0',x:1,z:2,a:0,at:5,by:3,coat:1,h:[0,0]},ok=(v,k=key('12:-4/0'))=>validState('city',{[k]:v})
  assert.ok(validHorse(key(o.id),o)&&ok(o));const {by,...left}=o;assert.ok(ok(left))
  for(const bad of [{...o,id:'x'},{...o,coat:9},{...o,x:NaN},{...o,name:'<b>'},{...o,by:'me'},{...o,at:undefined},{...o,h:[1]},{...o,h:undefined}])assert.ok(!ok(bad),JSON.stringify(bad))
  assert.ok(!ok(o,'horse:1:1/0'));assert.ok(!validState('city',Object.fromEntries(Array.from({length:61},(_,i)=>['horse:'+i+':1/0',{...o,id:i+':1/0'}]))))
  assert.equal(topSpeed({ride:'Horse'}),Math.max(20,top));assert.ok(!Object.hasOwn(vehicles,'Horse'))
})
test('a horse of a herd with a word for a name can be ridden: the server took it for no horse at all',()=>{
  const saddled=herds.filter(h=>h.saddles);assert.ok(saddled.length)
  for(const h of saddled){const id=h.id+'/0';assert.ok(validState('city',{[key(id)]:{id,x:h.x,z:h.z,a:0,at:5,by:3,coat:1,h:[h.x,h.z]}}),id)}
})
test('B1800: the rider rises at the trot and leans at the gallop',()=>{
  const ups=[0,.25,.5,.75].map(p=>astride(.6,4,p).up);assert.ok(Math.max(...ups)-Math.min(...ups)>.05);assert.ok(astride(.6,11,0).body[0]<astride(.6,1,0).body[0]-.2)
})
test('B1800: a horse that is home again leaves the shared state, also when its rider went away',()=>{
  const s={id:'1:1/0',x:100,z:0,a:0,at:1000,coat:1,h:[0,0]},late=1000+homeAfter(s,{x:0,z:0})*1e3+1,v=()=>({a:1,'horse:1:1/0':s,'horse:1:1/1':{...s,by:7},'horse:1:1/2':null})
  assert.deepEqual(Object.keys(clear(v(),late,id=>id===7)),['a','horse:1:1/1']);assert.deepEqual(Object.keys(clear(v(),late,()=>false)),['a'])
  assert.deepEqual(Object.keys(clear(v(),2000,()=>false)),['a','horse:1:1/0','horse:1:1/1'])
})
