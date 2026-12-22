import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,pedestrian} from '../public/art.js'
import {shades} from '../public/appearance.js'

// B1495: the heels and the sandals, measured in the shin's own space (the toes point to -z, the ground is at -.49).
const brown=shades[10][1],sole=new T.Color(brown).multiplyScalar(.72).getHex(),skin=0xffad73
function pieces(model,shoes){
  const actor=person(new T.Group(),0,{model,skin:0,fit:[1,4,0,1,shoes,10]}),shin=actor.userData.joints.shins[1]
  return shin.children.filter(m=>m.isMesh).map(m=>{
    m.updateMatrix()
    const {position}=m.geometry.attributes,points=[]
    for(let i=0;i<position.count;i++)points.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m.matrix))
    const box=new T.Box3().setFromPoints(points)
    return {color:m.material.color.getHex(),points,box}
  })
}
const of=(list,hex)=>list.filter(p=>p.color===new T.Color(hex).getHex())
// The lowest point of a shape within a slice of the foot's length.
const lowest=(p,z0,z1)=>Math.min(...p.points.filter(v=>v.z>=z0&&v.z<=z1).map(v=>v.y))
const highest=(p,z0,z1)=>Math.max(...p.points.filter(v=>v.z>=z0&&v.z<=z1).map(v=>v.y))

for(const model of [0,1])test('B1495: the heel block stands behind the ankle under the raised heel, and the sole slopes down to the toes ('+(model?'woman':'man')+')',()=>{
  const list=pieces(model,3),dark=of(list,sole)
  const block=dark.find(p=>p.box.max.z-p.box.min.z<.08&&p.box.max.y-p.box.min.y>.06)
  const plate=dark.find(p=>p!==block&&p.box.max.z-p.box.min.z>.3)
  assert.ok(block&&plate)
  // On the ground, behind the ankle (z 0) and inside the sole's heel end, not at the toes.
  assert.ok(Math.abs(block.box.min.y+.49)<.005)
  assert.ok(block.box.min.z>.05&&block.box.max.z<=plate.box.max.z+.005,JSON.stringify(block.box))
  // It reaches up into the sole, which is raised at the heel and flat on the ground under the toes.
  const heel=lowest(plate,.06,.13),ball=lowest(plate,-.2,-.06)
  assert.ok(heel-ball>.07,`heel ${heel} ball ${ball}`)
  assert.ok(Math.abs(ball+.49)<.005)
  assert.ok(block.box.max.y>heel)
  // The sole slopes all the way: each ring towards the toes is no higher than the one behind it.
  const rings=[...new Set(plate.points.map(v=>Math.round(v.z*1e4)/1e4))].sort((a,b)=>b-a)
  rings.reduce((last,z)=>{const y=lowest(plate,z-1e-3,z+1e-3);assert.ok(y<=last+1e-6,`sole rises at z ${z}`);return y},Infinity)
})

for(const model of [0,1])test('B1495: a sandal is a slim bare foot on a foot-shaped sole, with straps over the toes, the instep and the heel ('+(model?'woman':'man')+')',()=>{
  const list=pieces(model,4),strapsAndSole=of(list,brown),feet=of(list,skin)
  const plate=strapsAndSole.find(p=>p.box.max.y<-.46&&p.box.max.z-p.box.min.z>.3)
  const foot=feet.find(p=>p.box.max.z-p.box.min.z>.3)
  assert.ok(plate&&foot)
  // The foot is narrower than a shoe (21 cm), and the sole follows it: narrow at the heel, wide at the ball.
  assert.ok(foot.box.max.x-foot.box.min.x<.15)
  const width=(z0,z1)=>{const xs=plate.points.filter(v=>v.z>=z0&&v.z<=z1).map(v=>v.x);return Math.max(...xs)-Math.min(...xs)}
  assert.ok(width(.08,.13)<width(-.2,-.1)-.03)
  assert.ok(width(-.2,-.1)<.16&&width(-.2,-.1)>foot.box.max.x-foot.box.min.x)
  // Straps cross the top of the foot: one over the toes, one over the instep, and a band round the heel.
  const straps=strapsAndSole.filter(p=>p!==plate)
  const over=(z0,z1)=>straps.find(p=>p.box.min.z>=z0&&p.box.max.z<=z1&&p.box.max.y>highest(foot,p.box.min.z,p.box.max.z))
  assert.ok(over(-.2,-.1),'toe strap')
  assert.ok(over(-.08,0),'instep strap')
  const band=straps.find(p=>p.box.max.z>foot.box.max.z&&p.box.min.z<0)
  assert.ok(band,'heel strap')
  for(const p of straps)assert.ok(p.box.max.x-p.box.min.x<.16&&p.box.max.y-p.box.min.y<.15)
})

test('B1495: walkers and players draw the new heels and sandals',()=>{
  for(const shoes of [3,4])for(const model of [0,1]){
    const a=pedestrian(new T.Group(),0,{model,fit:[1,4,0,1,shoes,10]},true)
    assert.ok(a.children.find(o=>o.isSkinnedMesh).geometry.attributes.position.count>0)
    const b=person(new T.Group(),0,{model,fit:[1,4,0,1,shoes,10]});b.userData.outline()
    const {geometry,skeleton}=b.children.find(o=>o.name==='outline')
    assert.ok(b.userData.joints.shins.every(s=>geometry.userData.limbs.some(l=>skeleton.bones[l.bone]===s)))
  }
})
