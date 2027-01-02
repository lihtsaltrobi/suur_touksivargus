// B2432: the clouds in the sky as one thing in one draw: what stands still of them in its lists, all that moves and grows in the vertex shader
// (weather-paint.js). view.js feeds it each picture.
import {T} from './art.js'
import {clouds,ball,skyOf,drift,period} from './clouds-rules.js'
import {cloudMaterial,cloudUniforms as u} from './weather-paint.js'

export function cloudLayer(scene){
  const {points,faces}=ball(),all=clouds().flatMap(c=>c.puffs.map(b=>({c,b}))),n=points.length,N=all.length*n
  const pos=new Float32Array(N*3),puff=new Float32Array(N*4),middle=new Float32Array(N*4),heap=new Float32Array(N*2),index=new Uint16Array(all.length*faces.length*3)
  let o=0
  all.forEach(({c,b},k)=>{
    for(let i=0;i<n;i++){const v=k*n+i;pos.set(points[i],v*3);puff.set([b.x,b.y,b.z,b.r],v*4);middle.set([c.x,c.z,c.y,c.rank],v*4);heap.set([b.h,b.seed],v*2)}
    for(const f of faces)for(const i of f)index[o++]=k*n+i
  })
  const g=new T.BufferGeometry()
  for(const [name,list,size] of [['position',pos,3],['puff',puff,4],['middle',middle,4],['heap',heap,2]])g.setAttribute(name,new T.BufferAttribute(list,size))
  g.setIndex(new T.BufferAttribute(index,1))
  const mesh=new T.Mesh(g,cloudMaterial);mesh.name='clouds';mesh.frustumCulled=false;scene.add(mesh)
  const sky={},gone={x:0,z:0},turn=v=>((v%period)+period)%period
  // eye: where the player is; cloud: the forecast's.
  return {mesh,update(seconds,cloud,eye){
    skyOf(cloud,sky);drift(seconds,gone)
    mesh.position.set(eye.x,0,eye.z)
    u.cloudGrow.value.set(sky.cover,sky.full,sky.wide,sky.tall)
    u.cloudGone.value.set(turn(gone.x-eye.x),turn(gone.z-eye.z),seconds%3600)
  }}
}
