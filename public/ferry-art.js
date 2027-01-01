// B1512: the double-ended island ferries of Praamipraam AS. B2320: high coloured hulls drawn in to the ramps, a white house over the car
// deck and the bridge on top in the middle, as the real ones have them, in liveries, patterns and names of our own.
// Model space: y=0 is the sea, the island end points to -z (u = -z), the right side is +x (v = x).
// B2421: tools/blender/ferries.py consumes the same plan as the walking code.
import {T,box} from './art.js'
import {joining} from './weld.js'
import {finish} from './build-steps.js'
import {company,layout} from './ferry-rules.js'
import {has,put} from './vessel-model.js'

const white=0xf2f3ef,steel=0x8d949c,asphalt=0x51565c,inner=0xb9c0c4,grey=0x9aa3a6
// hull; band: the pattern on the white side; funnel; roof: of the bridge. The first four are the big ferries', the others the small ones'.
export const liveries=[
  {hull:0x1c62ad,band:0xf2c230,funnel:0x16305c,roof:0x16305c},
  {hull:0xdb5a1c,band:0x1d3a6e,funnel:0x1d3a6e,roof:0x1d3a6e},
  {hull:0x2f8f4e,band:0xc2402f,funnel:0x1d4a35,roof:0x1d4a35},
  {hull:0xb3203a,band:0x24508f,funnel:0x3c1a24,roof:0x3c1a24},
  {hull:0x2a62a8,band:0x2a62a8,funnel:0xf2c230,roof:0x24457c},
  {hull:0x1f7f78,band:0xe07a25,funnel:0xe07a25,roof:0x18534f},
  {hull:0x8c1c2c,band:0xc9342f,funnel:0xf2c230,roof:0x2c2230}
]
// Hull lettering in the same vertex paint as the hull. Paths on a 3 by 5 grid.
const glyphs={
  A:'618 35',B:'602586 35',D:'601576',E:'2068 34',G:'206854',
  H:'06 28 35',I:'02 17 68',K:'06 238',L:'068',M:'60428',N:'6082',
  O:'02860',P:'60253',R:'60253 48',S:'203586',T:'02 17',U:'0682',V:'072'
}
function letters(g,o,name){
  const pos=[]
  for(const s of [-1,1]){
    const x=s*(o.beam/2+.055)
    function word(text,z,y,h,span){
      const step=Math.min(h*.89,span/text.length)
      for(let i=0;i<text.length;i++){
        const c=text[i],mid=z-s*(i-(text.length-1)/2)*step
        function stroke(a,b,u,v){
          const p=mid-s*(a-1)*step*.31,q=o.deck+y+(1-b)*h/2
          const dx=-s*(u-a)*step*.31,dy=-(v-b)*h/2,t=.073*h/Math.hypot(dx,dy)
          const corner=(k,j)=>[x,q+k*dy+t*(k*2-1)*dy+j*t*dx,p+k*dx+t*(k*2-1)*dx-j*t*dy]
          const A=corner(0,-1),B=corner(0,1),C=corner(1,1),D=corner(1,-1)
          pos.push(...(s>0?[A,B,C,A,C,D]:[A,C,B,A,D,C]).flat())
        }
        const path=glyphs[c==='Õ'||c==='Ö'?'O':c]||''
        for(const part of path.split(' '))for(let j=1;j<part.length;j++){
          const a=+part[j-1],b=+part[j]
          stroke(a%3,Math.floor(a/3),b%3,Math.floor(b/3))
        }
        if(c==='Ö'||c==='Õ')for(const a of [.35,1.42])stroke(a,-.52,a+.26,c==='Õ'?-.38:-.52)
      }
    }
    const big=o.length>60
    word(company.toUpperCase(),0,-.96,big?.92:.6,big?20:11)
    for(const f of [-1,1])word(name,f*(big?38:16),big?1.12:.7,big?1.14:.52,big?13:5.7)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:white})))
}

function* meshes(g){
  const list=[]
  g.updateMatrixWorld(true)
  g.traverse(o=>{if(o.isMesh)list.push({m:o,matrix:o.matrixWorld})})
  return yield* joining(list)
}
const cabin={sand:0xd9c298,cream:0xffedce,berry:0xad3940,teal:0x238888,plum:0x824162,ochre:0xf39b28,roof:0x193b60}
const made=new Map()
function* piece(key,model,colours,extra){
  if(made.has(key))return made.get(key)
  const g=new T.Group()
  const found=put(g,model,colours)
  extra?.(g,found)
  const geo=yield* meshes(g)
  made.set(key,geo)
  return geo
}
// The distant silhouette travels with ships.glb. Only a nearby ferry asks for ferries.glb.
export const hull=(size,look)=>finish(shaping(size,look))
export function* shaping(size,look){
  const model='praam'+size,ink=liveries[look]
  const skin=yield* piece(model+look+has(model),model,{...ink,asphalt,inner},(g,found)=>{
    if(!found)fallback(g,layout(size),ink)
  })
  return {skin}
}

export function* fitting(s){
  const {size,name,look}=s,o=layout(size),ink=liveries[look],key=size+has(size+'body')
  const skin=yield* piece(key+look+name,size+'body',{...cabin,...ink,asphalt,inner},(g,found)=>{
    if(!found)fallback(g,o,ink)
    letters(g,o,name)
  })
  const ramp=yield* piece(key+'ramp',size+'ramp',{},(g,found)=>{
    if(!found)box(g,steel,0,-.1,o.ramp/2,o.open,.2,o.ramp)
  })
  const visor=yield* piece(key+'visor'+look,size+'visor',ink,(g,found)=>{
    if(!found)box(g,ink.hull,0,-o.bow/2,.35,o.open+.72,o.bow,.4)
  })
  const inside=has(size+'inside')?yield* piece(key+'inside',size+'inside',cabin):null
  const lamps=has(size+'lamps')?yield* piece(key+'lamps',size+'lamps',{}):null
  return {skin,ramp,visor,inside,lamps}
}
// Even without a download the openings and stairs must still be usable.
function fallback(g,o,ink){
  const D=o.deck
  for(const f of o.floors)box(g,f.y?grey:asphalt,f.v,D+f.y-.15,-f.u,f.w,.3,f.l)
  for(const q of o.walls){
    const h=q.kind==='windows'?.95:q.h
    box(g,q.y?white:ink.hull,q.v,D+q.y+h/2,-q.u,q.w,h,q.l).rotation.y=-(q.angle||0)
  }
  for(const q of o.stairs){
    box(g,steel,q.v,D+q.y+q.h/2-.05,-q.u,q.w,.1,Math.hypot(q.l,q.h)).rotation.x=q.dir*Math.atan2(q.h,q.l)
  }
}

// A pair of independently moving ends costs one instanced draw per hinge type.
const hinge=new T.Object3D()
export function hinges(mesh,s,visor,downAt){
  const o=layout(s.size)
  for(let i=0;i<2;i++){
    const r=s.ramps[i]
    hinge.position.set(0,s.deck+(visor?o.bow:0),(i?-1:1)*o.hinge)
    hinge.rotation.set(visor?-Math.PI/2*s.hoods[i]:-Math.PI/2*(1-r)+downAt*r,i?Math.PI:0,0,'YXZ')
    // The telescopic ramp retracts inside the visor as it rises.
    hinge.scale.z=visor?1:(1-r)*o.bow/o.ramp+r/Math.cos(downAt)
    hinge.updateMatrix()
    mesh.setMatrixAt(i,hinge.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
  mesh.computeBoundingSphere()
}
