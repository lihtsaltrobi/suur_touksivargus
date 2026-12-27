// B960: the 3D details of the house walls (facade-kits-rules.js has the rules): two shapes, a window surround with its
// sill and a box with chamfered edges, drawn as instances, one mesh of each shape for every 100 m square of a tile.
// The shapes stretch like a nine-slice: each vertex has a corner of the unit shape and an offset in metres, so a
// frame keeps its width and a chamfer its size on a window of any size. Near the camera the parts stand out of the
// wall; towards the range they flatten into it and beyond it they are not drawn (unseen.js leaves out whole squares).
// The material keeps the shared shader patches: snow on what faces up (winter.js), the grime band at the foot
// (grime.js), doorways cut for rooms (lit-windows.js cuts) and the lit-box kinds after dark (lit-rules.js).
import {late,finish} from './build-steps.js'
import {T,litLevel} from './art.js'
import {snowy} from './winter.js'
import {grimy} from './grime.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {worn} from './wear.js'
import {cuts,CUTS} from './lit-windows.js'
import {gain,roomLight} from './lit-rules.js'
import {reliefOn} from './relief.js'
import {cellOf,MOST,NEAR,detailRange,KITS} from './facade-kits-rules.js'
import {Pile} from './piles.js'

// The camera and the distances the parts flatten between; unseen.js sets them every frame.
export const kitEye={value:new T.Vector3(0,-1e5,0)},kitLod={value:new T.Vector2(detailRange(0)*NEAR,detailRange(0))}
export function kitView(position,tier){
  const range=detailRange(tier)
  kitEye.value.copy(position);kitLod.value.set(range*NEAR,range)
  reliefOn.value=tier<3?1:0 // B1229: the walls' relief on the tiers 0 to 2
  return range
}
// Reference sizes of the window surround: frame face F, depth D, front chamfer C, sill ends SE, height SH, depth SD.
const F=.1,D=.1,C=.02,SE=.06,SH=.07,SD=.08,CH=.015
// Builds a shape from quads (or triangles) of vertices [ux,uy,uz, ox,oy,oz]; hint points out of each so it faces
// outwards in the reference shape (unit × ref + offset). Indexed, each face with its own corners and normal.
function shape(quads,ref){
  const pos=[],ofs=[],real=[],index=[]
  const at=v=>[v[0]*ref[0]+v[3],v[1]*ref[1]+v[4],v[2]*ref[2]+v[5]]
  for(const [q,hint] of quads){
    const p=q.map(v=>new T.Vector3(...at(v))),n=new T.Vector3().subVectors(p[1],p[0]).cross(new T.Vector3().subVectors(p[2],p[0]))
    const list=n.dot(new T.Vector3(...hint))<0?[...q].reverse():q,base=pos.length/3
    for(const v of list){pos.push(v[0],v[1],v[2]);ofs.push(v[3],v[4],v[5]);real.push(...at(v))}
    index.push(base,base+1,base+2);if(list.length===4)index.push(base,base+2,base+3)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('kitOfs',new T.Float32BufferAttribute(ofs,3))
  // Normals of the reference shape (for the snow and grime tests of which way a face looks).
  const r=new T.BufferGeometry();r.setIndex(index);r.setAttribute('position',new T.Float32BufferAttribute(real,3));r.computeVertexNormals()
  g.setAttribute('normal',r.getAttribute('normal'))
  g.boundingBox=new T.Box3(new T.Vector3(-.6,-.7,0),new T.Vector3(.6,.6,1.2))
  return g
}
// The window surround: unit x, y from -.5 to .5 is its outside, the frame F wide inside it, standing D out of the
// wall with a chamfered front edge, and a sill under it, wider and deeper. Open at the back, against the wall.
function surround(){
  const v=(x,y,ox,oy,z)=>[x,y,0,ox,oy,z],q=[]
  const L=-.5,R=.5,B=-.5,Tp=.5
  // Outer sides: left, right, top.
  q.push([[v(L,B,0,0,0),v(L,Tp,0,0,0),v(L,Tp,0,0,D-C),v(L,B,0,0,D-C)],[-1,0,0]])
  q.push([[v(R,B,0,0,0),v(R,Tp,0,0,0),v(R,Tp,0,0,D-C),v(R,B,0,0,D-C)],[1,0,0]])
  q.push([[v(L,Tp,0,0,0),v(R,Tp,0,0,0),v(R,Tp,0,0,D-C),v(L,Tp,0,0,D-C)],[0,1,0]])
  // The chamfer of the front edge, mitred at the top corners.
  q.push([[v(L,B,0,0,D-C),v(L,Tp,0,0,D-C),v(L,Tp,C,-C,D),v(L,B,C,0,D)],[-1,0,1]])
  q.push([[v(R,B,0,0,D-C),v(R,Tp,0,0,D-C),v(R,Tp,-C,-C,D),v(R,B,-C,0,D)],[1,0,1]])
  q.push([[v(L,Tp,0,0,D-C),v(R,Tp,0,0,D-C),v(R,Tp,-C,-C,D),v(L,Tp,C,-C,D)],[0,1,1]])
  // The front face round the opening.
  q.push([[v(L,Tp,C,-C,D),v(R,Tp,-C,-C,D),v(R,Tp,-F,-F,D),v(L,Tp,F,-F,D)],[0,0,1]])
  q.push([[v(L,B,C,0,D),v(R,B,-C,0,D),v(R,B,-F,F,D),v(L,B,F,F,D)],[0,0,1]])
  q.push([[v(L,B,C,0,D),v(L,Tp,C,-C,D),v(L,Tp,F,-F,D),v(L,B,F,F,D)],[0,0,1]])
  q.push([[v(R,B,-C,0,D),v(R,Tp,-C,-C,D),v(R,Tp,-F,-F,D),v(R,B,-F,F,D)],[0,0,1]])
  // The reveals, back to the painted window on the wall.
  q.push([[v(L,Tp,F,-F,D),v(R,Tp,-F,-F,D),v(R,Tp,-F,-F,0),v(L,Tp,F,-F,0)],[0,-1,0]])
  q.push([[v(L,B,F,F,D),v(R,B,-F,F,D),v(R,B,-F,F,0),v(L,B,F,F,0)],[0,1,0]])
  q.push([[v(L,B,F,F,D),v(L,Tp,F,-F,D),v(L,Tp,F,-F,0),v(L,B,F,F,0)],[1,0,0]])
  q.push([[v(R,B,-F,F,D),v(R,Tp,-F,-F,D),v(R,Tp,-F,-F,0),v(R,B,-F,F,0)],[-1,0,0]])
  // The sill, its top falling a little to the front.
  const Z=D+SD,drop=-SH*.2
  q.push([[v(L,B,-SE,0,0),v(R,B,SE,0,0),v(R,B,SE,drop,Z),v(L,B,-SE,drop,Z)],[0,1,0]])
  q.push([[v(L,B,-SE,drop,Z),v(R,B,SE,drop,Z),v(R,B,SE,-SH,Z),v(L,B,-SE,-SH,Z)],[0,0,1]])
  q.push([[v(L,B,-SE,-SH,0),v(R,B,SE,-SH,0),v(R,B,SE,-SH,Z),v(L,B,-SE,-SH,Z)],[0,-1,0]])
  q.push([[v(L,B,-SE,0,0),v(L,B,-SE,drop,Z),v(L,B,-SE,-SH,Z),v(L,B,-SE,-SH,0)],[-1,0,0]])
  q.push([[v(R,B,SE,0,0),v(R,B,SE,drop,Z),v(R,B,SE,-SH,Z),v(R,B,SE,-SH,0)],[1,0,0]])
  return shape(q,[1.2,1.4,1])
}
// A box from x, y -.5 to .5 and z 0 to 1, the four edges of its front (+z) face chamfered by CH at 45°, mitred at the
// corners: the edges seen from the street catch the light, for 20 triangles.
function chamfered(){
  const v=(x,y,z,ox=0,oy=0,oz=0)=>[x,y,z,ox,oy,oz],L=-.5,R=.5,B=-.5,Tp=.5,q=[]
  const f=(x,y)=>v(x,y,1,x<0?CH:-CH,y<0?CH:-CH,0),e=(x,y)=>v(x,y,1,0,0,-CH)
  q.push([[f(L,B),f(R,B),f(R,Tp),f(L,Tp)],[0,0,1]])
  q.push([[v(L,B,0),v(R,B,0),v(R,Tp,0),v(L,Tp,0)],[0,0,-1]])
  q.push([[e(R,B),e(R,Tp),f(R,Tp),f(R,B)],[1,0,1]],[[e(L,B),e(L,Tp),f(L,Tp),f(L,B)],[-1,0,1]])
  q.push([[e(L,Tp),e(R,Tp),f(R,Tp),f(L,Tp)],[0,1,1]],[[e(L,B),e(R,B),f(R,B),f(L,B)],[0,-1,1]])
  q.push([[v(R,B,0),v(R,Tp,0),e(R,Tp),e(R,B)],[1,0,0]],[[v(L,B,0),v(L,Tp,0),e(L,Tp),e(L,B)],[-1,0,0]])
  q.push([[v(L,Tp,0),v(R,Tp,0),e(R,Tp),e(L,Tp)],[0,1,0]],[[v(L,B,0),v(R,B,0),e(R,B),e(L,B)],[0,-1,0]])
  // B1235: a box, for its worn edges (wear-rules.js); the surround has none.
  const g=shape(q,[1,1,1])
  g.setAttribute('wearShape',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1))
  return g
}
const BEGIN=`vec3 transformed=vec3(position);
#ifdef USE_INSTANCING
vec3 kitS=max(vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),vec3(1e-4));
transformed+=clamp(kitOfs*kitScale/kitS,vec3(-.42),vec3(.42,.42,8.));
float kitD=distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,uKitEye)*kitFar;
float kitT=clamp((kitD-uKitLod.x)/max(uKitLod.y-uKitLod.x,1.),0.,1.),kitF=1.-kitT*kitT*(3.-2.*kitT);
transformed.z*=kitF;
if(kitF<.2)transformed=vec3(0.);
#endif`
// B1279: kitFar, a part's own distance factor: a thin one (a pipe) flattens and goes nearer (utility-rules.js farOf),
// 0 keeps a free-standing one (a street cabinet) whole as long as its square is drawn.
const HEAD='attribute vec3 kitOfs;attribute vec3 kitScale;attribute float kitFar;uniform vec3 uKitEye;uniform vec2 uKitLod;\n'
function stretch(s){
  s.uniforms.uKitEye=kitEye;s.uniforms.uKitLod=kitLod
  s.vertexShader=HEAD+s.vertexShader.replace('#include <begin_vertex>',BEGIN)
}
const f=v=>(+v).toFixed(3)
let shapes,material,depth
function build(){
  if(shapes)return
  shapes=[surround(),chamfered()]
  const m=snowy(new T.MeshStandardMaterial({flatShading:true,roughness:.86}),'roof')
  const before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    stretch(s)
    Object.assign(s.uniforms,{litLevel,uCutN:cuts.n,uCutA:cuts.a,uCutB:cuts.b})
    s.vertexShader='varying vec3 vKitAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvKitAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader=`uniform float litLevel;uniform int uCutN;uniform vec4 uCutA[${CUTS}];uniform vec4 uCutB[${CUTS}];varying vec3 vKitAt;\n`+s.fragmentShader
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      for(int i=0;i<${CUTS};i++){
        if(i>=uCutN)break;
        vec4 a=uCutA[i],b=uCutB[i];vec2 d=vKitAt.xz-a.xy;
        if(abs(dot(d,a.zw))<b.x&&abs(dot(d,vec2(-a.w,a.z)))<b.w+.35&&vKitAt.y>b.y-.2&&vKitAt.y<b.z)discard;
      }`)
      // A lit part keeps its kind in the red of its colour: red + 2 × (kind + 1) (lit-rules.js kinds).
      .replace('#include <color_fragment>',`#include <color_fragment>
      float kitKind=floor(vColor.r*.5);vec3 kitOwn=vec3(vColor.r-2.*kitKind,vColor.gb);
      if(kitKind>.5)diffuseColor.r*=kitOwn.r/vColor.r;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(kitKind>.5){
        float kitGain=kitKind<1.5?${f(gain[0])}:kitKind<2.5?${f(gain[1])}:${f(gain[2])};
        totalEmissiveRadiance+=litLevel*kitGain*(kitKind>1.5&&kitKind<2.5?vec3(${roomLight.map(f).join(',')}):kitOwn);
      }`)
  }
  m.customProgramCacheKey=()=>'b960'+key
  m.defines={...m.defines,NO_WALL_LIGHT:''} // B1204: a part of the wall, like it (wall-light.js)
  material=worn(varied(wetted(grimy(m),'building'),'building'),'kit') // B1244: wet at the foot after rain; B1238: each house's parts their own; B1235: worn edges
  depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  depth.onBeforeCompile=stretch
  depth.customProgramCacheKey=()=>'b960depth'
}
const SURROUND=0,BOX=1,STRIDE=27
// Whether a point stands in the way of a spot kept free, [x,z,r] each.
function clears(keep,X,Z){
  for(let i=0;i<keep.length;i++){const k=keep[i];const dx=X-k[0],dz=Z-k[1],r=(k[2]===undefined?0:k[2])+1.2;if(dx*dx+dz*dz<r*r)return true}
  return false
}
// The parts of a list from..to that stay: their places into rows from n on.
function standing(list,from,to,keep,rows,n){
  for(let i=from;i<to;i+=STRIDE)if(!list[i+24]||!clears(keep,list[i+12],list[i+14]))rows[n++]=i
  return n
}
function copied(list,rows,from,to,matrix,colour,scale,dirt,seeds,far){
  for(let j=from;j<to;j++){
    const i=rows[j]
    for(let k=0;k<16;k++)matrix[j*16+k]=list[i+k]
    for(let k=0;k<3;k++){colour[j*3+k]=list[i+16+k];scale[j*3+k]=list[i+19+k]}
    dirt[j*2]=list[i+22];dirt[j*2+1]=list[i+23];seeds[j]=list[i+25];far[j]=list[i+26]
  }
}
const colours=new Map(),tone=new T.Color()
function linear(c){
  if(Array.isArray(c))return c
  if(!colours.has(c))colours.set(c,tone.set(c).toArray())
  return colours.get(c)
}
// The parts of one tile.
export function kits(){
  const cells=new Map()
  let count=0,foot=0,grime=0,seed=0,squares=null
  const counts=[0,0]
  function put(kind,o,X,Y,Z,sx,sy,sz,colour,k,{lit=-1,low=false,first=false,far=1}={}){
    if(count>=MOST&&!first)return false
    if(gone&&hits(o,X,Y,Z,sx,sy,sz))return true
    const key=cellOf(o[0],o[2])
    let two=cells.get(key)
    if(!two)cells.set(key,two=[new Pile(),new Pile()])
    // B1982: straight into the kept lists (piles.js), STRIDE numbers a part: the matrix, the colour, the scale, the grime, the rest.
    const list=two[kind],i=list.length,rgb=linear(colour)
    if(i+STRIDE>list.a.length)list.grow(i+STRIDE)
    const a=list.a
    a[i]=X[0]*sx;a[i+1]=X[1]*sx;a[i+2]=X[2]*sx;a[i+3]=0;a[i+4]=Y[0]*sy;a[i+5]=Y[1]*sy;a[i+6]=Y[2]*sy;a[i+7]=0
    a[i+8]=Z[0]*sz;a[i+9]=Z[1]*sz;a[i+10]=Z[2]*sz;a[i+11]=0;a[i+12]=o[0];a[i+13]=o[1];a[i+14]=o[2];a[i+15]=1
    a[i+16]=lit>=0?rgb[0]+2*(lit+1):rgb[0];a[i+17]=rgb[1];a[i+18]=rgb[2];a[i+19]=k[0];a[i+20]=k[1];a[i+21]=k[2]
    a[i+22]=foot;a[i+23]=grime;a[i+24]=low?1:0;a[i+25]=seed;a[i+26]=far
    list.length=i+STRIDE
    count++;counts[kind]++
    return true
  }
  // B1751: where nothing may hang on the house drawn now (a street's opening, a garage door): {top, at(x,z)}. A part that
  // reaches below top there is left out whole.
  let gone=null
  function hits(o,X,Y,Z,sx,sy,sz){
    if(o[1]-(Math.abs(X[1])*sx+Math.abs(Y[1])*sy)/2+Math.min(0,Z[1]*sz)>=gone.top)return false
    const n=Math.max(1,Math.ceil(sx))
    for(let i=0;i<=n;i++){const f=(i/n-.5)*sx;if(gone.at(o[0]+X[0]*f+Z[0]*sz/2,o[2]+X[2]*f+Z[2]*sz/2))return true}
    return false
  }
  // The tile's low parts by squares of 8 m, for onWall(); B1837: as steps of the build (build-steps.js).
  function* sorting(ground){
    const grounds=new Map(),sorted={n:count,map:new Map()}
    for(const lists of cells.values())for(let kind=0;kind<lists.length;kind++){
      const l=lists[kind].a,size=lists[kind].length
      for(let i=0;i<size;i+=STRIDE){
        if(late())yield
        // High over the street: the ground, taken once for each square.
        const at=Math.floor(l[i+12]/8)*65536+Math.floor(l[i+14]/8)
        if(!grounds.has(at))grounds.set(at,ground(l[i+12],l[i+14]))
        if(l[i+13]-Math.abs(l[i+5])/2>grounds.get(at)+8)continue
        const wide=Math.hypot(l[i],l[i+2])/2,k=Math.max(1,Math.ceil(wide/4))
        // A long part (an awning, a pipe) lies in several squares.
        for(let q=-k,was;q<=k;q++){
          const key=Math.floor((l[i+12]+l[i]*q/k/2)/8)*65536+Math.floor((l[i+14]+l[i+2]*q/k/2)/8)
          if(key===was)continue
          was=key
          if(!sorted.map.has(key))sorted.map.set(key,[])
          sorted.map.get(key).push(l,i,kind)
        }
      }
    }
    squares=sorted
  }
  const up=[0,1,0]
  return {
    clear(q){gone=q},
    sorting,
    get count(){return count},
    // B1763: the parts on the stretch of wall from a along [tx, tz], len metres, facing [nx, nz], between the heights low
    // and high (house-signs.js keeps the street names off them), as [u0, u1, y0, y1]. The first call sorts the tile's
    // low parts (ground(x, z): the ground's height) into squares of 8 m, so it is asked once the houses are drawn.
    onWall({a,tx,tz,nx,nz,len},low,high,ground){
      if(squares?.n!==count)finish(sorting(ground))
      const seen=new Set(),out=[]
      for(let u=0;u<=len+4;u+=4)for(const o of [-4,0,4]){
        const x=a[0]+tx*Math.min(u,len)+nx*o,z=a[1]+tz*Math.min(u,len)+nz*o
        for(const i of [0,-4,4])seen.add(Math.floor((x+i)/8)*65536+Math.floor(z/8)).add(Math.floor(x/8)*65536+Math.floor((z+i)/8))
      }
      for(const key of seen){
        const list=squares.map.get(key)
        for(let q=0;list&&q<list.length;q+=3){
          const l=list[q],i=list[q+1],sill=list[q+2]===SURROUND?.07:0
          const x=l[i+12]+l[i+8]/2-a[0],y=l[i+13]+l[i+9]/2,z=l[i+14]+l[i+10]/2-a[1]
          const half=(p,r)=>(Math.abs(l[i]*p+l[i+2]*r)+Math.abs(l[i+4]*p+l[i+6]*r)+Math.abs(l[i+8]*p+l[i+10]*r))/2
          const hy=(Math.abs(l[i+1])+Math.abs(l[i+5])+Math.abs(l[i+9]))/2
          if(y+hy<low||y-hy-sill>high)continue
          const off=x*nx+z*nz,ho=half(nx,nz)
          if(off+ho<-.3||off-ho>1.6)continue
          const s=x*tx+z*tz,hs=half(tx,tz)+sill
          if(s+hs>0&&s-hs<len)out.push([s-hs,s+hs,y-hy-sill,y+hy])
        }
      }
      return out
    },
    counts,
    // B1279: the utilities on the walls [{x, z, w, y0, y1}], so the tags (decals.js) keep clear of them.
    wall:[],
    // B1283: the houses' entrances [{x, z}], so the yards' and the street's stories (street-stories.js) keep clear of them,
    // and the tags of a place (ads-rules.js tagsOf, city.js sets it) for the stories' district.
    entrances:[],
    tags:null,
    // The tile's places (city.js): their doors are the game's own (places.js entrances), ours keep clear of them.
    places:[],
    // The house the next parts belong to: the world height of its ground and its walls' grime (grime-rules.js);
    // B1238: and its seed (material-variety-rules.js), so its frames and doors share its tone, not their own.
    house(y,g,s=seed){foot=y;grime=g;seed=s},
    // A window surround on the wall at x, z (its middle) facing n=[nx,nz]: outside w × h metres round an opening,
    // centred at height y, in kit (facade-kits-rules.js KITS) and colour.
    frame(x,y,z,n,w,h,kit,colour,opts){
      const K=KITS[kit]||kit,t=[n[1],0,-n[0]],s=[K.f/F,K.f/F,K.d/D]
      return put(SURROUND,[x,y,z],t,up,[n[0],0,n[1]],w,h,1,colour,s,opts)
    },
    // A box against the wall at x, z (the middle of its back face, `out` metres off the wall) facing n: w along the
    // wall, h high (centred at y), d deep.
    slab(x,y,z,n,w,h,d,colour,opts={}){
      // A few millimetres off the wall, so its back is never in the wall's plane.
      const t=[n[1],0,-n[0]],out=opts.out||.006
      return put(BOX,[x+n[0]*out,y,z+n[1]*out],t,up,[n[0],0,n[1]],w,h,d,colour,opts.chamfer?[opts.chamfer,opts.chamfer,opts.chamfer]:[1,1,1],opts)
    },
    // A box from its middle and its own axes X (w), Y (h) and Z (d); X × Y must be Z.
    solid(c,X,Y,Z,w,h,d,colour,opts={}){
      const o=[c[0]-Z[0]*d/2,c[1]-Z[1]*d/2,c[2]-Z[2]*d/2],ch=opts.chamfer||1
      return put(BOX,o,X,Y,Z,w,h,d,colour,[ch,ch,ch],opts)
    },
    // One mesh of each shape for every square; a low part (a door, a ground floor frame) gives way to what keeps a
    // spot free at street level (t.keep: shop fronts, markers, cleared lots). As meshes() a step of the tile's build
    // for each (B1730: all at once they held a frame for up to 20 ms).
    finish(root,keep){for(const _ of this.meshes(root,keep)){}},
    *meshes(root,keep=[]){
      if(!count)return
      build()
      for(const [key,lists] of cells)for(let kind=0;kind<lists.length;kind++){
        const list=lists[kind].a,size=lists[kind].length,rows=new Uint32Array(size/STRIDE)
        // B1982: the numbers are copied by functions of their own: a generator keeps each number it touches as an object.
        let n=0
        for(let i=0;i<size;i+=STRIDE*32){if(late())yield;n=standing(list,i,Math.min(size,i+STRIDE*32),keep,rows,n)}
        if(!n)continue
        const base=shapes[kind],geo=new T.BufferGeometry()
        for(const name of ['position','normal','kitOfs','wearShape'])if(base.getAttribute(name))geo.setAttribute(name,base.getAttribute(name).clone())
        geo.setIndex(base.getIndex().clone());geo.boundingBox=base.boundingBox.clone()
        const matrix=new Float32Array(n*16),colour=new Float32Array(n*3),scale=new Float32Array(n*3),dirt=new Float32Array(n*2),seeds=new Float32Array(n),far=new Float32Array(n)
        for(let j=0;j<n;j+=32){if(late())yield;copied(list,rows,j,Math.min(n,j+32),matrix,colour,scale,dirt,seeds,far)}
        geo.setAttribute('kitScale',new T.InstancedBufferAttribute(scale,3))
        geo.setAttribute('grime',new T.InstancedBufferAttribute(dirt,2));geo.setAttribute('variety',new T.InstancedBufferAttribute(seeds,1))
        geo.setAttribute('kitFar',new T.InstancedBufferAttribute(far,1))
        const mesh=new T.InstancedMesh(geo,material,n)
        mesh.instanceMatrix.array.set(matrix);mesh.instanceColor=new T.InstancedBufferAttribute(colour,3)
        mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth
        mesh.userData.tileGeometry=true;mesh.userData.facadeKit=key;mesh.name='facade kits '+key
        mesh.computeBoundingSphere()
        root.add(mesh)
        yield
      }
      for(const lists of cells.values())for(const l of lists)l.clear()
      cells.clear();squares=null // B1837: in the meshes now; a door or a balcony that is kept would keep the lists of the whole tile
    }
  }
}
