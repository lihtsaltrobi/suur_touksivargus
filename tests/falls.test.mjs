// B1810: people who are shot, struck or run over go down in well under a second, the way the blow sends them, and end
// up lying on the ground, over a kerb too. One rule for everybody (public/falls.js, physics.js tumble).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {T,person} from '../public/art.js'
import {vest} from '../public/patrol.js'
import {tumble,stance} from '../public/physics.js'
import {poseNpc} from '../public/npc-motion.js'

const at=(m,y)=>{m.updateMatrixWorld(true);return m.userData.joints.body.localToWorld(new T.Vector3(0,y,0))}
const flat=()=>0
// Seconds until the head and the hips are near the ground.
function down(m,pose){
  for(let i=0;i<=66;i++){pose(m,i/60);if(at(m,1.7).y<.45&&at(m,.91).y<.4)return i/60}
  return Infinity
}
test('a fall takes about half a second, in the direction of the shot, and starts upright',()=>{
  for(const shot of [true,false])for(const turn of [0,Math.PI/2,Math.PI,-Math.PI/2])for(let n=0;n<12;n++){
    const m=person(new T.Group()),pose=tumble(1.7e12+n*1777,true,{shot,turn,ground:flat})
    pose(m,0);assert.ok(at(m,1.7).y>1.45)
    const t=down(m,pose);assert.ok(t>=.33&&t<=1,[shot,turn,n,t].join())
    pose(m,1.1)
    const head=at(m,1.7);assert.ok(head.x*Math.sin(turn)-head.z*Math.cos(turn)>.35,'towards '+turn+': '+head.toArray())
    assert.ok(head.y>.1&&head.y<.45);assert.ok(at(m,.91).y>.1)
  }
})
test('a shot body sinks where it stands, a blow throws it further',()=>{
  const reach=shot=>{let d=0;for(let n=0;n<20;n++){const m=person(new T.Group());tumble(1.7e12+n*991,true,{shot,ground:flat})(m,1.1);const h=at(m,.91);d+=Math.hypot(h.x,h.z)/20}return d}
  assert.ok(reach(true)<.2&&reach(false)>reach(true)+.1,reach(true)+' '+reach(false))
})
test('the fall goes on from the pose of the step, and lies over a kerb',()=>{
  const m=person(new T.Group());poseNpc(m.userData.joints,1.2,1.4,0)
  const leg=m.userData.joints.legs[0].quaternion.clone(),kerb=(x,z)=>z<-.3?.14:0
  const pose=tumble(5,true,{shot:true,was:stance(m),ground:kerb})
  pose(m,0);assert.ok(m.userData.joints.legs[0].quaternion.angleTo(leg)<1e-6)
  pose(m,1.1);assert.ok(at(m,1.7).y>.3&&at(m,1.7).y<.5,'the head is up on the pavement: '+at(m,1.7).y)
  const n=person(new T.Group());tumble(5,true,{shot:true,ground:(x,z)=>z<-.3?-.14:0})(n,1.1)
  assert.ok(at(n,1.7).y<.2,'and down on the road: '+at(n,1.7).y)
})
test('nobody is put flat by hand: a file that knows local-npcs.js or draws a figure turns none by 90°',()=>{
  const dir=new URL('../public/',import.meta.url),bad=[]
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js'))){
    const s=readFileSync(new URL(f,dir),'utf8')
    if(!/\b(figure|pedestrian|person)\(/.test(s))continue
    s.split('\n').forEach((l,i)=>{if(/\b(actor|g|o|man|body)\.(rotateX\(-?Math\.PI\/2\)|rotation\.x=-?Math\.PI\/2)/.test(l.replace(/\/\/.*/,''))&&!/new T\.|Geometry/.test(l))bad.push(f+':'+(i+1)+' '+l.trim().slice(0,90))})
  }
  assert.deepEqual(bad,[])
})

// B1885: it hung on the figure's feet, so in a sprint and its turns the body leaned out of it.
test('a player\'s vest leans and turns with the body it is on',()=>{
  const o=person(new T.Group(),1),body=o.userData.joints.body,before=new Set();o.traverse(m=>before.add(m));vest(o)
  const worn=[];o.traverse(m=>{if(m.isMesh&&!before.has(m))worn.push(m)})
  assert.equal(worn.length,1) // one draw
  const middle=()=>{o.updateMatrixWorld(true);worn[0].geometry.computeBoundingSphere();return body.worldToLocal(worn[0].localToWorld(worn[0].geometry.boundingSphere.center.clone())).toArray().map(v=>+v.toFixed(4)+0)}
  const at=middle();body.rotation.set(-.4,.3,.25);assert.deepEqual(middle(),at)
})
