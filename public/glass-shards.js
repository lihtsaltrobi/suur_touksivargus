// B1149: the shards of a pane that goes (glass-rules.js): a handful of small pale bits fly out of it, fall, skip on the
// ground and fade. One instanced mesh with a fixed pool, the oldest reused first; nothing is made per frame.
import {T} from './art.js'
import {hulls} from './thing-rules.js'
import {wheelSpots} from './tyres.js'
import {paneSpot} from './glass-rules.js'
import {onSetup,onFrame,testApi,scene,floor} from './game.js'

const pool=72,each=12,life=1.6,live=[],o=new T.Object3D()
let mesh=null,next=0,thrown=0
for(let i=0;i<pool;i++)live.push({age:life,x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:0,ground:0})
onSetup(()=>{
  mesh=new T.InstancedMesh(new T.PlaneGeometry(.07,.05),new T.MeshStandardMaterial({color:0xcfe6ee,roughness:.15,metalness:.2,side:T.DoubleSide,transparent:true,opacity:.85}),pool)
  mesh.name='Klaasikillud';mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
})
// Shards of pane side (0..3) of a car {type, x, y, z, a}; y is the ground under it when not given.
export function shards(v,side){
  const [w,l]=hulls[v.type]?.size||[1.95,4.5],roof=wheelSpots[v.type]?.[4]||1.45,[lx,ly,lz,ox,oz]=paneSpot(w,l,roof,side)
  const c=Math.cos(v.a||0),s=Math.sin(v.a||0),base=Number.isFinite(v.y)?v.y:floor(v.x,v.z)
  const x=v.x+lx*c+lz*s,z=v.z-lx*s+lz*c,dx=ox*c+oz*s,dz=-ox*s+oz*c
  for(let i=0;i<each;i++){
    const q=live[next];next=(next+1)%pool
    const out=1.2+Math.random()*2.2,across=(Math.random()-.5)*2.4
    q.age=0;q.x=x+(Math.random()-.5)*.6*(1-Math.abs(dx));q.z=z+(Math.random()-.5)*.6*(1-Math.abs(dz));q.y=base+ly+(Math.random()-.5)*.3
    q.vx=dx*out-dz*across;q.vz=dz*out+dx*across;q.vy=.6+Math.random()*1.6;q.spin=Math.random()*6;q.ground=floor(q.x,q.z)+.02
  }
  thrown+=each
}
onFrame(508,dt=>{
  if(!mesh)return
  let k=0
  for(const q of live){
    if(q.age>=life)continue
    q.age+=dt;q.vy-=9.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.spin+=dt*9
    if(q.y<q.ground){q.y=q.ground;q.vy*=-.25;q.vx*=.5;q.vz*=.5}
    const fade=Math.max(0,1-q.age/life)
    o.position.set(q.x,q.y,q.z);o.rotation.set(q.spin,q.spin*.7,0);o.scale.setScalar(.4+.6*fade);o.updateMatrix()
    mesh.setMatrixAt(k++,o.matrix)
  }
  mesh.count=k;mesh.visible=k>0
  if(k)mesh.instanceMatrix.needsUpdate=true
})
testApi({shards:{get live(){return live.filter(q=>q.age<life).length},get thrown(){return thrown},shards}})
