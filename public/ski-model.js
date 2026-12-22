// B1888: the pieces of the ski slopes made in Blender (tools/blender/ski.py, models/ski.glb): lifts, skiers, huts and what
// dresses the pistes. The file is asked for when the first tile by a slope is built (city.js waits for it there), never at
// the start of a game. Every piece becomes one list of corners with their colours, so one plain material draws them all:
// collector() puts the standing ones of a tile into one mesh, ski-crowd.js draws the moving ones as instances.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// accent: the colour of the hill (ski-park.js); top, low: a skier's jacket and trousers.
export const colours={accent:0x2f6fd0,steel:0x98a3ae,dark:0x2b323d,snow:0xf5fbff,wood:0x9c5a34,bark:0x5f3d28,glow:0xffce68,glass:0x2a4a5e,yellow:0xffc233,red:0xd23a2c,blue:0x2368c4,
  orange:0xff7a1e,spruce:0x2f5f49,spruce2:0x3b7257,skin:0xf0b48a,top:0x1f9e8f,top2:0xf2f0e8,low:0x39424f,concrete:0xb4bac2,carrot:0xff7a1e,board:0x35c3e8,fire:0xffa424}
let pieces=null,state='',asked=null
// Asks for the file once; true when it is in or could not be had (then piece() is null and slopes.js draws its plain lifts).
export function ready(){if(!asked)load();return state!==''}
export const has=()=>state==='in'
export function load(){
  return asked??=(async()=>{
    try{
      const url=new URL('./models/ski.glb',import.meta.url);let data
      // The node tests read the file itself.
      if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
      else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
      const {scene}=await new GLTFLoader().parseAsync(data,'')
      scene.updateMatrixWorld(true)
      const found=new Map()
      scene.traverse(m=>{
        if(!m.isMesh)return
        const [name,colour]=m.name.split('_'),g=m.geometry.clone().applyMatrix4(m.matrixWorld).toNonIndexed()
        if(!(colour in colours))throw Error('no colour '+m.name)
        if(!found.has(name))found.set(name,[])
        found.get(name).push([colour,g.attributes.position.array])
      })
      pieces=found;state='in'
    }catch(e){console.warn('The ski models did not load, the plain lifts stand in:',e?.message||e);state='none'}
  })()
}
// [[colour name, corners], …] of a piece.
export const piece=name=>pieces?.get(name)||[]
export const names=()=>[...pieces?.keys()||[]]
const paint=new T.Color(),linear=new Map()
export function rgb(hex){
  if(!linear.has(hex)){paint.setHex(hex);linear.set(hex,[paint.r,paint.g,paint.b])}
  return linear.get(hex)
}
export const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88})
material.name='ski'
// Corners, their normals and colours, gathered and made into one shape. Coordinates are counted from (ox, 0, oz).
export function collector(ox=0,oz=0){
  const at=[],to=[],tint=[]
  const out={
    get count(){return at.length/9},
    // A piece with its origin at x, y, z, facing a (0 is -z), stretched by sx, sy, sz, its colours changed by `dress`.
    add(name,x,y,z,a=0,{sx=1,sy=1,sz=1,tilt=0,dress}={}){
      const c=Math.cos(a),s=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt)
      for(const [colour,list] of piece(name)){
        const [r,g,b]=rgb(dress?.[colour]??colours[colour])
        for(let i=0;i<list.length;i+=9){
          const p=[]
          for(let k=0;k<9;k+=3){
            // tilt: about the piece's own sideways axis, its nose (-z) up.
            const X=list[i+k]*sx,Y0=list[i+k+1]*sy,Z0=list[i+k+2]*sz,Y=Y0*ct-Z0*st,Z=Y0*st+Z0*ct
            p.push(x-ox+X*c+Z*s,y+Y,z-oz-X*s+Z*c)
          }
          out.tri(p,r,g,b)
        }
      }
      return out
    },
    tri(p,r,g,b){
      const ax=p[3]-p[0],ay=p[4]-p[1],az=p[5]-p[2],bx=p[6]-p[0],by=p[7]-p[1],bz=p[8]-p[2]
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz)||1
      for(let k=0;k<3;k++){at.push(p[3*k],p[3*k+1],p[3*k+2]);to.push(nx/l,ny/l,nz/l);tint.push(r,g,b)}
    },
    // A straight bar from p to q with `sides` faces, for the cables.
    bar(p,q,radius,hex,sides=4){
      const [r,g,b]=rgb(hex),dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=Math.hypot(dx,dy,dz)||1,h=Math.hypot(dx,dz)||1
      const u=[-dz/h,0,dx/h],v=[-dy*dx/(l*h),h/l,-dy*dz/(l*h)] // to the right of it and up across it
      const ring=(o,i)=>{const t=2*Math.PI*i/sides,c=Math.cos(t)*radius,s=Math.sin(t)*radius;return [o[0]-ox+u[0]*c+v[0]*s,o[1]+v[1]*s,o[2]-oz+u[2]*c+v[2]*s]}
      for(let i=0;i<sides;i++){const A=ring(p,i),B=ring(p,i+1),C=ring(q,i+1),D=ring(q,i);out.tri([...A,...C,...B],r,g,b);out.tri([...A,...D,...C],r,g,b)}
    },
    geometry(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute(to,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      return g
    },
  }
  return out
}
// One piece, or several laid together, as a shape of its own round the origin. figure: the jacket and the trousers are
// marked 2 and 3 in the red of their colour, for figures() below.
export function shape(list,dress,figure=false){
  const c=collector();for(const n of [].concat(list))c.add(n,0,0,0,0,{dress})
  const g=c.geometry()
  if(figure){
    const col=g.attributes.color;let i=0
    for(const n of [].concat(list))for(const [colour,l] of piece(n)){const m=colour==='top'?2:colour==='low'?3:0;for(let k=0;k<l.length/3;k++,i++)if(m)col.setXYZ(i,m,0,0)}
  }
  return g
}
const dressed=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88})
dressed.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 topColor;\nattribute vec3 lowColor;')
    .replace('#include <color_vertex>','vColor=color.r<1.5?color:color.r<2.5?topColor:lowColor;')
}
dressed.customProgramCacheKey=()=>'b1888'
export function instances(geo,max,figure=false){
  const mesh=new T.InstancedMesh(geo,figure?dressed:material,max)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.receiveShadow=true
  if(figure)for(const n of ['topColor','lowColor'])geo.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage))
  return mesh
}
