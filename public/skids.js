import {T} from './art.js'
import {lift,decal} from './road-layers.js'
// Tyre marks behind a sliding car: one instanced mesh of dark strips, the
// oldest reused first, so a long drift session never costs more than one draw.
export function skidMarks(parent,count=320){
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.22,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x151515,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal}),count)
  mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=1
  parent.add(mesh)
  const o=new T.Object3D(),last=[null,null]
  let next=0
  function strip(from,x,y,z){
    const dx=x-from.x,dz=z-from.z,length=Math.hypot(dx,dz)
    o.position.set((x+from.x)/2,y+lift.symbol+.01,(z+from.z)/2) // B1610: over the road and its paint (road-layers.js)
    o.rotation.set(0,Math.atan2(dx,dz),0);o.scale.set(1,1,length+.05)
    o.updateMatrix();mesh.setMatrixAt(next,o.matrix)
    next=(next+1)%count;mesh.count=Math.max(mesh.count,next||count)
    mesh.instanceMatrix.needsUpdate=true
  }
  // Called each frame with the player; lays a strip under each rear wheel
  // every 40 cm while the tyres slide hard.
  return {
    update(p,enclosed){
      if(!enclosed||(p.skid||0)<.35||Math.hypot(p.speed||0,p.side||0)<3){last[0]=last[1]=null;return}
      const back=-1.05,s=Math.sin(p.a),c=Math.cos(p.a)
      ;[-.72,.72].forEach((side,i)=>{
        const x=p.x+s*-back+c*side,z=p.z+c*-back-s*side
        const from=last[i]
        if(!from){last[i]={x,z};return}
        if(Math.hypot(x-from.x,z-from.z)<.4)return
        strip(from,x,p.y,z);last[i]={x,z}
      })
    },
    get count(){return mesh.count},
    mesh
  }
}
