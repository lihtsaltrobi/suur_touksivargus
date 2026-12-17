import test from 'node:test'
import assert from 'node:assert/strict'
import {kinds,wheels,foot,sliding,step,look,share,far} from '../public/puffs-rules.js'

const names=o=>wheels(o).map(([k])=>k)
test('what the wheels throw up follows the surface, the weather and the speed',()=>{
  assert.deepEqual(names({speed:20}),[],'a dry street stays clean')
  assert.deepEqual(names({speed:15,skid:.9}),['smoke']);assert.deepEqual(names({speed:15,rain:.8}),['spray'])
  assert.deepEqual(names({speed:15,skid:.9,rain:.9}),['spray'],'a wet tyre does not smoke')
  assert.deepEqual(names({speed:15,snow:true}),['slush']);assert.deepEqual(names({speed:15,snow:true,road:false}),['snow'])
  assert.deepEqual(names({speed:12,road:false}),['dust']);assert.deepEqual(names({speed:12,road:false,rain:.6}),[],'wet earth')
  for(const o of [{skid:1},{speed:1,skid:1},{speed:0,road:false}])assert.deepEqual(names(o),[],'standing still')
  const n=v=>wheels({speed:v,rain:.8})[0][1];assert.ok(n(25)>n(8))
})
test('only running feet on soft ground raise a puff',()=>{
  assert.equal(foot({sprint:true,road:false,snow:true}),'snow');assert.equal(foot({sprint:true,road:false}),'dust')
  assert.equal(foot({sprint:true,road:true}),null);assert.equal(foot({sprint:false,road:false}),null);assert.equal(foot({sprint:true,road:false,rain:.5}),null)
})
test('another player\'s slide shows in how the car moves',()=>{
  assert.equal(sliding(.4,20,2),0);assert.equal(sliding(0,20,7),0,'ordinary braking')
  assert.ok(sliding(5,14,0)>.8&&sliding(0,15,13)>.6);assert.equal(sliding(2,1,9),0)
})
test('a puff opens, fades to nothing and ends; it never falls through the ground',()=>{
  for(const kind of Object.keys(kinds)){
    const q={kind,x:0,y:.12,z:0,vx:1,vy:kinds[kind].up,vz:0,age:0,life:kinds[kind].life,scale:1,floor:.05};let was=0,top=0,n=0
    while(step(q,1/60)&&n++<1000){const [s,a]=look(q);assert.ok(s>=was&&q.y>=.05&&a<=kinds[kind].alpha,kind);was=s;top=Math.max(top,a)}
    assert.ok(n<200&&top>kinds[kind].alpha*.6&&look(q)[1]===0,kind)
  }
  assert.ok(share(5,false)===1&&share(far*1.3,false)===0&&share(5,true)<.5)
})
