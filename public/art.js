import * as T from './vendor/three.module.min.js'
export {T}
export const ink=0x202838, yellow=0xffbc18, mint=0x0ae08b, white=0xfff9e9
const boxGeo=new T.BoxGeometry(),ballGeo=new T.DodecahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.5,1,8)
const mats=new Map()
function part(g,geo,c,x,y,z,w,h,d){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.92}))
  const o=new T.Mesh(geo,mats.get(c))
  o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=o.receiveShadow=true
  g.add(o);return o
}
export const box=(g,c,...args)=>part(g,boxGeo,c,...args)
export const orb=(g,c,...args)=>part(g,ballGeo,c,...args)
export const cyl=(g,c,...args)=>part(g,tube,c,...args)
export const spire=(g,c,...args)=>part(g,cone,c,...args)
export function group(g,x=0,y=0,z=0,a=0){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=a;g.add(o);return o
}
export function batch(g){
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),bins=new Map()
  g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||![boxGeo,ballGeo,tube,cone].includes(o.geometry))return
    if(!bins.has(o.geometry))bins.set(o.geometry,[])
    bins.get(o.geometry).push(o)
  })
  for(const [geo,list] of bins){
    if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
    const mesh=new T.InstancedMesh(geo,mats.get(0xffffff),list.length)
    mesh.castShadow=mesh.receiveShadow=true
    list.forEach((o,i)=>{
      mesh.setMatrixAt(i,o.matrixWorld.premultiply(inv));mesh.setColorAt(i,o.material.color)
      o.removeFromParent()
    })
    g.add(mesh)
  }
}
export function dispose(g){
  g.removeFromParent()
  g.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(o.userData.own){o.material.map?.dispose();o.material.dispose();if(!o.isSprite)o.geometry.dispose()}
  })
}
export function sign(g,label,x,y,z,w,h,bg='#172537',fg='#ffffff',sprite=false){
  const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,c.width,c.height,sprite?c.height/2:6);ctx.fill()
  ctx.fillStyle=fg;ctx.font='1000 '+c.height*.65+'px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(label,c.width/2,c.height*.52,c.width*.88)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=sprite?new T.Sprite(new T.SpriteMaterial({map})):new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true}))
  mesh.userData.own=true;mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh
}
export function tree(g,x,y,z,s=1){
  const root=group(g,x,y,z);root.scale.setScalar(s)
  cyl(root,0x704739,0,1.6,0,.39,3.2,.39)
  orb(root,0x398553,0,3.5,0,3.9,3.9,3.7)
  orb(root,0x78b948,-.6,4.7,.1,3.9,3.7,3.5)
  orb(root,0x9acf50,.95,4.1,.4,2.4,2.8,2.6)
}
export const colors=[yellow,0xff5469,0x13d09e,0x4988ff]
const outline=new T.MeshBasicMaterial({color:0x1e2332,side:T.BackSide,transparent:true,opacity:.66})
function edge(o){
  const skin=new T.Mesh(o.geometry,outline)
  skin.scale.set(1+.021/o.scale.x,1+.021/o.scale.y,1+.021/o.scale.z)
  o.add(skin)
}
export function person(g,look=0){
  const o=group(g),coat=colors[look],skin=[0xffad73,0x9c5e40,0xffc28d,0xc58254][look]
  const legs=[],arms=[]
  for(const d of [-1,1]){
    const leg=group(o,d*.15,.74,0);legs.push(leg)
    box(leg,0x273b58,0,-.3,0,.245,.59,.27)
    box(leg,ink,0,-.61,-.045,.27,.15,.4)
    box(leg,white,0,-.69,-.045,.275,.065,.41)
    const arm=group(o,d*.365,1.24,0);arms.push(arm)
    box(arm,coat,0,-.19,0,.2,.47,.29)
    box(arm,skin,0,-.48,0,.165,.19,.2)
    box(arm,ink,0,-.39,0,.19,.065,.24)
    box(o,skin,d*.29,1.55,0,.09,.16,.13)
  }
  box(o,coat,0,1,0,.62,.65,.42)
  orb(o,coat,0,1.27,.1,.79,.38,.59)
  box(o,skin,0,1.57,0,.54,.49,.5)
  box(o,0x492c28,0,1.62,.19,.58,.34,.19)
  for(const d of [-1,1])box(o,ink,d*.14,1.58,-.256,.055,.085,.02)
  cyl(o,ink,0,1.85,0,.705,.22,.71)
  orb(o,0x253752,0,1.94,0,.715,.33,.72)
  box(o,ink,0,1.78,-.34,.59,.055,.36)
  box(o,coat,0,1.83,.354,.25,.07,.02)
  for(const d of [-1,1])box(o,ink,.21*d,1.09,0,.075,.49,.475)
  box(o,ink,0,1,.29,.51,.59,.24)
  box(o,0x3c5269,0,.91,.43,.42,.25,.08)
  box(o,white,0,1.17,.42,.2,.08,.025)
  // Back faces add a narrow silhouette to moving characters.
  o.userData.outline=()=>{
    const parts=[]
    o.traverse(m=>{if(m.isMesh&&m.scale.y>.12)parts.push(m)})
    parts.forEach(edge)
  }
  o.userData.animate=(t,moving,ride,carry)=>{
    legs.forEach((l,i)=>{
      const swing=moving&&!ride?Math.sin(t*12+i*Math.PI)*.68:0
      l.rotation.x=swing;arms[i].rotation.x=ride||carry?1.32:-swing
    })
  }
  return o
}
export function vehicle(g,type,color=0x4583c5){
  const o=group(g)
  if(type==='Bolt'){
    box(o,ink,0,.15,0,.23,.09,1.27);box(o,mint,0,.205,0,.24,.055,.96)
    cyl(o,mint,0,.8,-.52,.087,1.25,.087).rotation.x=.12
    box(o,ink,0,1.4,-.45,.7,.08,.09)
    box(o,mint,0,1.4,-.45,.36,.1,.1)
    for(const z of [-.61,.61]){
      cyl(o,ink,0,.15,z,.31,.11,.31).rotation.z=1.57
      cyl(o,mint,0,.15,z,.17,.12,.17).rotation.z=1.57
    }
    sign(o,'Bolt',0,1.15,-.44,.36,.17,'#00b576')
    box(o,0xff3434,0,.3,.57,.14,.08,.12)
  }else{
    box(o,color,0,.63,0,1.93,.74,4)
    box(o,0x26425a,0,1.25,.16,1.74,.65,2.42)
    box(o,color,0,1.59,.16,1.8,.12,2.51)
    for(const d of [-1,1]){
      box(o,color,d*.87,1.27,.16,.07,.64,.12)
      box(o,ink,0,.39,d*2,1.88,.18,.1)
      for(const q of [-1,1]){
        cyl(o,ink,d*.93,.37,q*1.23,.75,.22,.75).rotation.z=1.57
        cyl(o,0xced5d8,d*.93,.37,q*1.23,.42,.24,.42).rotation.z=1.57
        box(o,q===1?0xf13339:white,d*.65,.78,q*2,.47,.22,.06)
      }
    }
  }
  batch(o);return o
}
export function crate(g){
  const o=group(g)
  box(o,0xc97f3f,0,.55,0,1.08,1.08,1.08)
  for(const v of [-1,1]){
    for(const u of [-1,1]){
      box(o,0xffc779,v*.5,.55,u*.5,.1,1.1,.1)
      box(o,0x834c32,0,.55+u*.44,v*.54,1.1,.09,.04)
    }
    box(o,0xffc779,0,.55,v*.54,.12,1.2,.04).rotation.z=.785
  }
  batch(o);return o
}