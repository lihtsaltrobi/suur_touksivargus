// B1149: the shards of a pane that goes (glass-rules.js): a handful of small pale bits fly out of it, fall, skip on the
// ground and fade. One instanced mesh with a fixed pool, the oldest reused first; nothing is made per frame. B1717: the
// chips a hard crash knocks off a car (crash-bits-rules.js) fly in the same mesh.
import {T} from './art.js'
import {hulls} from './thing-rules.js'
import {wheelSpots} from './tyres.js'
import {paneSpot} from './glass-rules.js'
import {count,piece,fling,glass,life as lying} from './crash-bits-rules.js'
import {onSetup,onFrame,testApi,scene,floor,seldom} from './game.js'

const pool=150,each=12,life=1.6,live=[],o=new T.Object3D(),paint=new T.Color()
// The paved ground is drawn up to this much over floor(): what lies there lies on it, not in it.
const over=.1
let mesh=null,next=0,thrown=0
for(let i=0;i<pool;i++)live.push({age:life,life,size:1,color:glass,x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:0,ground:0})
onSetup(()=>{
  mesh=new T.InstancedMesh(new T.PlaneGeometry(.07,.05),new T.MeshStandardMaterial({roughness:.15,metalness:.2,side:T.DoubleSide,transparent:true,opacity:.85}),pool)
  mesh.name='Klaasikillud';mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,paint.setHex(glass));mesh.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(mesh)
})
// Shards of pane side (0..3) of a car {type, x, y, z, a}; y is the ground under it when not given.
export function shards(v,side){
  const [w,l]=hulls[v.type]?.size||[1.95,4.5],roof=wheelSpots[v.type]?.[4]||1.45,[lx,ly,lz,ox,oz]=paneSpot(w,l,roof,side)
  const c=Math.cos(v.a||0),s=Math.sin(v.a||0),base=Number.isFinite(v.y)?v.y:floor(v.x,v.z)
  const x=v.x+lx*c+lz*s,z=v.z-lx*s+lz*c,dx=ox*c+oz*s,dz=-ox*s+oz*c
  for(let i=0;i<each;i++){
    const q=live[next];next=(next+1)%pool
    const out=1.2+Math.random()*2.2,across=(Math.random()-.5)*2.4
    q.age=0;q.life=life;q.size=1;q.color=glass;q.x=x+(Math.random()-.5)*.6*(1-Math.abs(dx));q.z=z+(Math.random()-.5)*.6*(1-Math.abs(dz));q.y=base+ly+(Math.random()-.5)*.3
    q.vx=dx*out-dz*across;q.vz=dz*out+dx*across;q.vy=.6+Math.random()*1.6;q.spin=Math.random()*6;q.ground=floor(q.x,q.z)+over
  }
  thrown+=each;flying()
}
// The bits of a hit h (physics.js lastHit, with the height y) of a vehicle of this type and paint.
export function crashBits(h,type,colour){
  const n=count(h.normal,type)
  for(let i=0;i<n;i++){
    const q=live[next],k=piece(i,colour);next=(next+1)%pool
    Object.assign(q,fling(h,Math.random),{age:0,life:lying*(.7+Math.random()*.6),size:k.size*(.7+Math.random()*.7),color:k.color,spin:Math.random()*6})
    q.ground=floor(q.x,q.z,h.y)+over
  }
  thrown+=n;flying()
}
const flying=onFrame(508,dt=>{
  if(!mesh)return seldom
  let k=0
  for(const q of live){
    if(q.age>=q.life)continue
    q.age+=dt;q.vy-=9.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
    if(q.y<q.ground){if(q.life>life)q.ground=floor(q.x,q.z,q.y+.3)+over;q.y=q.ground;q.vy=q.vy<-.8?q.vy*-.25:0;q.vx*=.5;q.vz*=.5}
    // It tumbles while it flies and lies still once it is down, a little up on its edge, or nobody would see it from a car.
    const down=q.y<=q.ground&&!q.vy
    if(!down)q.spin+=dt*9
    const fade=q.life>life?Math.min(1,(q.life-q.age)/.8):1-q.age/q.life
    o.position.set(q.x,q.y,q.z);if(down&&q.life>life)o.rotation.set(-Math.PI/2+.5,0,q.spin);else o.rotation.set(q.spin,q.spin*.7,0)
    o.scale.setScalar(q.life>life?q.size*Math.max(0,fade):.4+.6*fade);o.updateMatrix()
    mesh.setColorAt(k,paint.setHex(q.color));mesh.setMatrixAt(k++,o.matrix)
  }
  mesh.count=k;mesh.visible=k>0
  if(!k)return seldom
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
})
testApi({shards:{get live(){return live.filter(q=>q.age<q.life).length},get thrown(){return thrown},shards,crashBits}})
