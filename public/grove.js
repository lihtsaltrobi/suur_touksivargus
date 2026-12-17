// One instanced draw per species in each quarter of the tile.
import {T} from './art.js'
import {gust} from './wind-rules.js'

function treeGeometry(kind,distant=false){
  const points=[],colors=[]
  function add(shape,x,y,z,tint,twist=0,tilt=0){
    const geo=shape.index?shape.toNonIndexed():shape
    geo.rotateZ(tilt).rotateY(twist).translate(x,y,z)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const height=pos.getY(i)
      points.push(pos.getX(i),height,pos.getZ(i))
      const color=new T.Color(tint)
      // Shade the inside of the crown and taper to lime at the sunlit tips.
      if(kind==='spruce')color.multiplyScalar(.62+.52*T.MathUtils.smoothstep(height,y-1,y+1))
      else if(y>3)color.lerp(new T.Color(0x126548),1-T.MathUtils.smoothstep(height,2.7,4.7))
        .lerp(new T.Color(0xc9dc21),T.MathUtils.smoothstep(height,4.45,6.1))
      else color.multiplyScalar(.52+.48*T.MathUtils.smoothstep(height,0,1.9))
      color.toArray(colors,colors.length)
    }
  }
  const birch=kind==='birch'
  // B1401: a low bush of two crowns for scrub and verges, drawn like a tree in the same instanced way.
  if(distant){
    // B1345: keep the species' silhouette, wind and colour gradient. Fine
    // branches and bark marks are smaller than a pixel this far away.
    if(kind==='bush'){
      add(new T.IcosahedronGeometry(1).scale(2.05,.95,1.8),.2,.83,0,0x679c40)
    }else{
      add(new T.CylinderGeometry(.13,.21,3.3,4,1,true),0,1.5,0,birch?0xfff5e4:0x904933)
      if(kind==='spruce'){
        add(new T.ConeGeometry(1.7,3.5,6,1,true),0,2.65,0,0x207447)
        add(new T.ConeGeometry(1.22,3.15,6,1,true),0,4.42,0,0x318749,.62)
      }else{
        add(new T.IcosahedronGeometry(1).scale(2.45,1.92,1.94),0,4.1,.2,0x60ae34)
      }
    }
  }else if(kind==='bush'){
    add(new T.IcosahedronGeometry(1.3,0).scale(1.4,.75,1.4),0,.75,0,0x4f8a3a)
    add(new T.IcosahedronGeometry(.9,0).scale(1.2,.85,1.3),.7,.95,-.3,0x86b347,.7)
  }else{
    add(new T.CylinderGeometry(.13,.21,3,6,1,true),0,1.35,0,birch?0xfff5e4:0x904933)
    if(kind==='spruce'){
      for(let i=0;i<4;i++){
        const radius=1.69-.29*i
        add(new T.ConeGeometry(radius,2.4,8),0,2.1+i*.9,0,[0x105342,0x207447,0x418749,0x78a647][i],i*.31)
      }
    }else{
      if(birch)for(let i=0;i<6;i++){
        const angle=i*2.4,r=.2-i*.012
        add(new T.BoxGeometry(.17,.067,.04),Math.sin(angle)*r,.37+i*.4,Math.cos(angle)*r,0x46363b,angle,.12)
      }
      for(const d of [-1,1]){
        add(new T.CylinderGeometry(.07,.135,1.63,5,1,true),d*.46,2.49,0,birch?0xeedcd3:0x753a2c,0,-d*.76)
        add(new T.IcosahedronGeometry(1.48).scale(1,.87,1),d*.87,3.83+d*.18,0,0x51a637,d*.8)
      }
      add(new T.IcosahedronGeometry(1.57).scale(1.03,.96,1.12),0,4.72,-.09,0x6ab22d,.32)
      add(new T.IcosahedronGeometry(1.19),.08,4.02,1.01,0x389540,-.37)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

// B1259: the wind, set every frame by wind.js. The shadows move with the crowns.
export const wind={time:{value:0},power:{value:0}}
function swaying(material){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uWindTime:wind.time,uWind:wind.power})
    s.vertexShader='uniform float uWindTime;uniform float uWind;\n'+gust+'\n'+s.vertexShader.replace('#include <project_vertex>',`
      #ifdef USE_INSTANCING
        // The wind blows one way for the whole city, so turn it into the tree's own axes.
        vec3 ax=instanceMatrix[0].xyz,az=instanceMatrix[2].xyz;
        vec2 push=gust(instanceMatrix[3].xz,transformed.y*instanceMatrix[1].y,transformed,uWindTime,uWind);
        transformed.x+=dot(ax.xz,push)/dot(ax,ax);transformed.z+=dot(az.xz,push)/dot(az,az);
      #endif
      #include <project_vertex>`)
  }
  material.customProgramCacheKey=()=>'b1259'
  return material
}
// B1216: a 150 m group can touch the sun's 68 m shadow map with
// only one tree in reach. Keep the nearby trees first in the same
// buffers. Only the shadow pass draws this shorter list.
function swap(attribute,i,j){
  const {array,itemSize:n}=attribute
  for(let k=0;k<n;k++){
    const a=i*n+k,b=j*n+k,v=array[a]
    array[a]=array[b];array[b]=v
  }
}
function treeRange(mesh){
  const total=mesh.count,full=mesh.geometry
  let simple,lastZoom
  // art.dispose releases the current shape. Release the other one too.
  mesh.addEventListener('dispose',()=>{
    if(simple)(mesh.geometry===full?simple:full).dispose()
  })
  let near=total,lastX=Infinity,lastZ=Infinity,lastRadius
  mesh.onBeforeShadow=()=>{mesh.count=near}
  mesh.onAfterShadow=()=>{mesh.count=total}
  mesh.userData.treeRange=({x,z},low,zoom=false)=>{
    const radius=mesh.name==='bush'?(low?10:22):(low?30:48)
    if(zoom===lastZoom&&radius===lastRadius&&(x-lastX)**2+(z-lastZ)**2<4)return
    lastX=x;lastZ=z;lastRadius=radius;lastZoom=zoom
    const a=mesh.instanceMatrix.array
    near=0
    let changed=false,closest=Infinity
    for(let i=0;i<total;i++){
      const dx=a[i*16+12]-x,dz=a[i*16+14]-z
      const d2=dx*dx+dz*dz
      closest=Math.min(closest,d2)
      if(d2>radius*radius)continue
      if(i!==near){
        swap(mesh.instanceMatrix,i,near);swap(mesh.instanceColor,i,near)
        changed=true
      }
      near++
    }
    // Two thresholds keep a group from changing back and forth at the edge.
    const limit=mesh.geometry===full?115:95
    if(zoom||closest<=limit*limit)mesh.geometry=full
    else{
      if(!simple){
        const key=mesh.name+'-far'
        if(!shapes.has(key))shapes.set(key,treeGeometry(mesh.name,true))
        simple=shapes.get(key).clone()
      }
      mesh.geometry=simple
    }
    mesh.castShadow=near>0
    if(changed)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}

const shapes=new Map()
let paint,shade
export function grove(root,trees,ground,collide){
  if(!trees.length)return
  paint??=swaying(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}))
  shade??=swaying(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  const groups=new Map(),pose=new T.Object3D()
  // A tree is [x,z], or [x,z,kind,size] where the land cover chose it (landcover-rules.js).
  for(const [x,z,chosen,size=1] of trees){
    const seed=Math.abs(Math.round(x)*31+Math.round(z)*17)%11
    const kind=chosen||(seed===1||seed===2?'spruce':seed===3||seed===6?'birch':'broadleaf')
    // B1385: a wood of its own for every square, so those out of sight are not drawn. B1401: the quarters of a
    // 300 m tile (edges at ±150), not 100 m squares that cut it in 16: a forest tile in 4 kinds made 64 draws.
    const key=kind+','+Math.floor((x+150)/150)+','+Math.floor((z+150)/150)
    if(!groups.has(key))groups.set(key,{kind,places:[]})
    groups.get(key).places.push([x,z,size])
  }
  for(const {kind,places} of groups.values()){
    if(!shapes.has(kind))shapes.set(kind,treeGeometry(kind))
    const mesh=new T.InstancedMesh(shapes.get(kind).clone(),paint,places.length) // B1385: see batch()
    mesh.userData.tileGeometry=true
    mesh.name=kind
    places.forEach(([x,z,size],i)=>{
      const y=ground(x,z),h=(3+Math.abs(x*1.7+z)%2+2)*size-2
      const width=((kind==='birch'?.78:1)+.13*Math.sin(x-z))*Math.sqrt(size)
      pose.position.set(x,y,z);pose.rotation.y=x+z;pose.scale.set(width,(h+2)/6,width)
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
      mesh.setColorAt(i,new T.Color(kind==='birch'?0xfff597:Math.sin(x+z)>0?0xffffff:0xd9f5ff))
      if(kind!=='bush')collide(x,z,y+h+2)
    })
    mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=shade
    treeRange(mesh)
    root.add(mesh)
  }
}
