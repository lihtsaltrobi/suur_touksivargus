// B1099 (M014): a foot that bears the figure stays where it came down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lock,held,reachTo,dropOf,toWorld,toLocal,hold} from '../public/foot-lock-rules.js'
import {footAt} from '../public/foot-plant-rules.js'
import {stride} from '../public/sound.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e
// person-art.js's walk cycle for one leg at stride s.
const cycle=(s,reach=1)=>({leg:.52*reach*Math.sin(s)+.1,knee:-.67*Math.min(1.3,reach)*Math.max(0,Math.cos(s)),spread:.067})

test('B1099 a leg is held through its stance only, eased in and out', () => {
  assert.equal(held(0),0,'mid swing');assert.equal(held(Math.PI/2),0,'the heel just down');assert.equal(held(Math.PI),1,'mid stance')
  assert.equal(held(3*Math.PI/2),0,'the toe lifts');assert.ok(held(Math.PI/2+.2)>0&&held(Math.PI/2+.2)<1);assert.equal(held(Math.PI+2*Math.PI*3),1,'any turn of the clock')
})

test('B1099 the hip and the knee reach the sole to the spot asked for', () => {
  for(const [f,d] of [[0,.85],[.25,.8],[-.3,.78],[.1,.6]]){
    const r=reachTo(f,d),s=footAt(1,r.leg,r.knee)
    assert.ok(r.knee<=0,'the knee bends backwards');assert.ok(near(-s.z,f,1e-6));assert.ok(near(dropOf(r.leg,r.knee),d,1e-6))
  }
  const far=reachTo(2,2);assert.ok(near(far.knee,0,.1),'out of reach: straight towards it')
})

test('B1099 the world and the figure\'s own frame turn into each other', () => {
  const g=toWorld({x:.1,z:-.3},5,7,1.1),b=toLocal(g,5,7,1.1);assert.ok(near(b.x,.1)&&near(b.z,-.3))
})

test('B1099 a figure walking a little faster than its cycle keeps the stance foot on the spot it came down on', () => {
  const st={},a=.4,dir={x:-Math.sin(a),z:-Math.cos(a)},dt=1/60,speed=1.6,turn=Math.PI*speed*dt/stride(speed)*.85
  let s=Math.PI/2+.5,x=0,z=0,spot=null,most=0
  for(let n=0;n<40&&n*turn<Math.PI-.5;n++){
    const pose=cycle(s),r=hold(st,1,pose,s,x,z,a,true,dt)
    const g=toWorld(footAt(1,r.leg,r.knee,r.spread),x,z,a)
    if(held(s)>.99){spot??=g;most=Math.max(most,Math.hypot(g.x-spot.x,g.z-spot.z))}
    x+=dir.x*speed*dt;z+=dir.z*speed*dt;s+=turn
  }
  assert.ok(spot,'reached full hold');assert.ok(most<.01,'held still on the ground: '+most)
  // The same walk unheld slides.
  let s2=Math.PI/2+.5,x2=0,z2=0,first=null,slid=0
  for(let n=0;n<40&&n*turn<Math.PI-.5;n++){
    const pose=cycle(s2),g=toWorld(footAt(1,pose.leg,pose.knee,pose.spread),x2,z2,a)
    if(held(s2)>.99){first??=g;slid=Math.max(slid,Math.hypot(g.x-first.x,g.z-first.z))}
    x2+=dir.x*speed*dt;z2+=dir.z*speed*dt;s2+=turn
  }
  assert.ok(slid>.02,'unheld it slides: '+slid)
})

test('B1099 the swing is drawn as the cycle has it, and a spot out of reach is let go at once', () => {
  const st={},pose=cycle(.3);assert.deepEqual(hold(st,1,pose,.3,0,0,0,true,1/60),pose);assert.ok(!st.at)
  const s=Math.PI;hold(st,1,cycle(s),s,0,0,0,true,1/60);assert.ok(st.at,'held')
  const r=hold(st,1,cycle(s),s,lock.slip+.2,0,0,true,1/60);assert.equal(st.at,null,'a sharp move lets go');assert.deepEqual(r,cycle(s))
})

test('B1099 stopping lets the held foot go within a tenth of a second', () => {
  const st={},s=Math.PI;hold(st,-1,cycle(s),s,0,0,0,true,1/60);assert.equal(st.w,1)
  hold(st,-1,cycle(s),s,0,0,0,false,.05);assert.ok(near(st.w,.5));hold(st,-1,cycle(s),s,0,0,0,false,.06);assert.equal(st.w,0);assert.equal(st.at,null)
})

test('B1099 foot-lock.js holds the feet after the pose and the lean, before each foot is set on its ground', () => {
  const s=read('foot-lock.js');assert.ok(s.includes('onFrame(473,'));assert.ok(s.includes('clock*rate+i*Math.PI'))
  const f=read('features.js');assert.ok(f.indexOf("import './foot-lock.js' // B1099")>=0&&f.indexOf("import './foot-lock.js'")<f.indexOf("import './foot-plant.js'"))
})
