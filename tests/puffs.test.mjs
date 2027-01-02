import test from 'node:test'
import assert from 'node:assert/strict'
import {kinds,wheels,foot,sliding,step,look,share,far} from '../public/puffs-rules.js'

const names=o=>wheels(o).map(([k])=>k)
test('what the wheels throw up follows the surface, the weather and the speed',()=>{
  assert.deepEqual(names({speed:20}),[],'a dry street stays clean')
  assert.deepEqual(names({speed:15,skid:.9}),['smoke']);assert.deepEqual(names({speed:15,rain:.8}),['spray'])
  assert.deepEqual(names({speed:15,skid:.9,rain:.9}),['spray'],'a wet tyre does not smoke')
  assert.deepEqual(names({speed:15,snow:true}),['slush','powder']);assert.deepEqual(names({speed:15,snow:true,road:false}),['snow'])
  // B2432: at a town's pace, 30 km/h, the wake already lifts the fine snow: several puffs a second.
  assert.ok(wheels({speed:8,snow:true}).find(q=>q[0]==='powder')[1]>5)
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
test('B1982: puffs of all kinds and pictures of any length keep the way they went when each worked out its own drag',()=>{
  const names=Object.keys(kinds),make=()=>names.map((kind,i)=>({kind,x:i,y:1+i*.1,z:-i,vx:2-i*.3,vy:kinds[kind].up,vz:i*.4,age:0,life:9,scale:1,floor:.05,wx:i%2?.7:0,wz:i%3?-.4:0})),a=make(),b=make()
  const old=(q,dt)=>{const k=kinds[q.kind],drag=Math.exp(-k.drag*dt);q.age+=dt;q.vx=q.wx+(q.vx-q.wx)*drag;q.vz=q.wz+(q.vz-q.wz)*drag;q.vy=q.vy*(k.fall>1?1:drag)-k.fall*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<q.floor){q.y=q.floor;q.vy=0}}
  for(const dt of [1/60,1/60,.033,.001,.075,1/60]){for(const q of a)step(q,dt);for(const q of b)old(q,dt)}
  assert.deepEqual(a,b)
})
test('B1982: a puff is written as three.js composes it',async()=>{
  const {billboards}=await import('../public/billboard-rules.js'),{Matrix4,Quaternion,Euler,Vector3}=await import('../public/kit/three.js')
  const f=billboards(),got=new Float32Array(32),want=new Float32Array(32)
  for(const e of [[0,0,0],[-.3,2.1,0],[.9,-1.4,.2]]){const q=new Quaternion().setFromEuler(new Euler(...e,'YXZ'));f.turn(q);f.put(got,1,3.7,-1.2,812.4,.83);new Matrix4().compose(new Vector3(3.7,-1.2,812.4),q,new Vector3(.83,.83,.83)).toArray(want,16);assert.deepEqual(got,want)}
})
