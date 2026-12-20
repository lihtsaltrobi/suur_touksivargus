import {T} from './art.js'
import {terrain,deck,overWater} from './streets.js'
import {crosses,cover,cuts,rise,clearance,shoulder} from './water-rules.js'
import {carrier} from './grades.js'
import {now} from './season.js'
import {onJetty} from './fish-rules.js'

export function inBay(tile,x,z){
  return !!tile?.sea?.some(([a,b,c,d])=>x>=tile.x+a&&x<tile.x+b&&z>=c&&z<d)&&
    deck(tile,x,z)==null
}

// Paths and bridges over or along a pond stay walkable within their mapped width.
function onWay(tile,x,z){
  for(const {line,width} of tile.ways||[]){
    const reach=width/2+.6
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
      const f=len2<.01?0:Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/len2))
      if(Math.hypot(x-ax-dx*f,z-az-dz*f)<reach)return true
    }
  }
  return false
}
// B892: in winter Šnelli tiik is frozen. Its ice is ground to walk on, never water to swim in.
const snelli=[5,-80,310,240]
export const frozen=poly=>now.season==='winter'&&poly[0].every((v,i)=>i%2?v>snelli[1]&&v<snelli[3]:v>snelli[0]&&v<snelli[2])
const pond=(tile,x,z,ice)=>!!tile?.ponds?.some(poly=>(ice||!frozen(poly))&&poly.reduce((odd,r)=>odd!==crosses(r,x,z),false))&&!onWay(tile,x,z)&&!onJetty(x,z)
export const inPond=(tile,x,z)=>pond(tile,x,z,false)
export const inWater=(tile,x,z)=>inBay(tile,x,z)||inPond(tile,x,z)
// B1325: on the ice of a frozen pond.
export const icy=(tile,x,z)=>pond(tile,x,z,true)&&!pond(tile,x,z,false)
// Where nothing may grow or stand: water in any season, frozen or not.
export const waterbed=(tile,x,z)=>inBay(tile,x,z)||pond(tile,x,z,true)

export const tide={value:0}
const water=calm=>new T.ShaderMaterial({
  uniforms:{time:tide,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,
  vertexShader:`
    #include <fog_pars_vertex>
    uniform float time;
    varying vec3 world;
    void main(){
      world=position;
      ${calm?'':'world.y+=.055*sin(.61*position.x+time)+.043*sin(.83*position.z+1.6*time);'}
      vec4 mvPosition=modelViewMatrix*vec4(world,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    #include <fog_pars_fragment>
    varying vec3 world;
    uniform float time;
    void main(){
      vec3 eye=normalize(cameraPosition-world);
      float ripples=sin(world.z*3.1+time+sin(world.x*1.6-time))*.08;
      vec3 normal=normalize(vec3(-.06*cos(.61*world.x+time),1.,ripples-.08*cos(.83*world.z+1.6*time)));
      vec3 reflected=reflect(-eye,normal);
      float gloss=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
      float spark=pow(max(0.,dot(reflected,normalize(vec3(.6,.58,.35)))),80.);
      vec3 sky=mix(fogColor,vec3(.39,.73,.92),.28);
      vec3 color=mix(vec3(.016,.195,.267),sky,.16+gloss*.72)+spark*.75;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment> // B1303, B1304: the same curve and exposure as the shore around it
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
})
export const seaMaterial=water(false)
// B1500: a pond's surface does not heave, its ripples are in the shading only. Its pieces meet along grid lines where
// a wave bends between their corners, so waves opened thin cracks to the ground across the water.
export const pondMaterial=water(true)

// The spans used by the map and swimming are subdivided only for wave motion.
export function bay(t){
  if(!t.sea.length)return
  const points=[],indices=[]
  for(const [a,b,c,d] of t.sea){
    const nx=Math.ceil((b-a)/6),nz=Math.ceil((d-c)/6)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=t.x+a+(b-a)*i/nx,z=c+(d-c)*j/nz,n=points.length/3
      points.push(x,terrain(t,x,z)+.23,z)
      if(i&&j)indices.push(n,n-1,n-nz-1,n-nz-1,n-1,n-nz-2)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,seaMaterial)
  mesh.name='Tallinna laht';mesh.userData.tileGeometry=true;t.g.add(mesh)
}

let ice
const iceMaterial=()=>ice||=new T.MeshStandardMaterial({color:0xd3ebf5,roughness:.28,flatShading:true,side:T.DoubleSide})
// Ponds use the bay's surface. Inland water (B860) is flat [x,z,...] rings, the outline first and any islands after
// it, even-odd over all rings (water-rules.js), so islands and clipped seams stay dry.
export function ponds(t){
  const solid=t.ponds?.filter(frozen)||[],open=t.ponds?.filter(p=>!solid.includes(p))||[]
  surface(t,open,rise,pondMaterial,'Tiigid')
  // Ice lies just over the ground that people walk on.
  if(solid.length)surface(t,solid,.07,iceMaterial(),'Jää').receiveShadow=true
}
// B1500: the water of the tile's own square, out of the roads over it, on the ground mesh's own grid (water-rules.js
// cover): the old ear-cut triangles split at their middles left cracks and slivers, and the seams overlapped.
function surface(t,polys,height,material,name){
  if(!polys.length)return
  const box=[t.x-150,t.z-150,t.x+150,t.z+150],cell=t.grades?.length?300/96:300/48
  const skip=w=>!!(t.grades?.length&&carrier(t.grades,w))
  const cut=[...cuts([...t.ways||[],...t.reach||[]],box,skip),...bridgeCuts(t)]
  const nodes=new Map(),node=(i,j)=>{const k=i*1e6+j;let h=nodes.get(k);if(h===undefined)nodes.set(k,h=terrain(t,i*cell,j*cell)+height);return h}
  const points=[]
  for(const poly of polys)for(const [a,b,c,col,row,upper] of cover(poly,box,cut,cell))for(const [x,z] of [a,b,c]){
    // Linear in the ground mesh's triangle, so pieces meet without a step and a crack between them.
    const u=x/cell-col,v=z/cell-row
    points.push(x,upper?node(col+1,row+1)*(u+v-1)+node(col+1,row)*(1-v)+node(col,row+1)*(1-u):node(col,row)*(1-u-v)+node(col+1,row)*u+node(col,row+1)*v,z)
  }
  if(!points.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.name=name;mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
}
// B1500: where an OSM bridge over water stays under clearance over it (by its ends, where the hump of overWater
// eases into the road), the water is cut under it like under a road, a metre at a time.
export function bridgeCuts(t){
  const out=[]
  for(const w of t.ways||[]){
    // B1606: a bridge on a measured deck over water (bridge-decks.json) too, by its ends where it eases into the bank.
    if(!w.bridge||!overWater(t,w).over&&!(t.grades?.length&&carrier(t.grades,w)?.water))continue
    const r=w.width/2+shoulder(w)
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l)
      if(l<.1)continue
      const ux=(bx-ax)/l,uz=(bz-az)/l
      for(let k=0;k<=n;k++){
        const s=l*k/n,x=ax+ux*s,z=az+uz*s
        if(Math.abs(x-t.x)>151+r||Math.abs(z-t.z)>151+r)continue // B1606: only what reaches the tile's own water
        if(deck(t,x,z,w)>=terrain(t,x,z)+rise+clearance-.05)continue
        const s0=Math.max(0,s-.6),s1=Math.min(l,s+.6),nx=-uz*r,nz=ux*r
        out.push([[ax+ux*s0+nx,az+uz*s0+nz],[ax+ux*s1+nx,az+uz*s1+nz],[ax+ux*s1-nx,az+uz*s1-nz],[ax+ux*s0-nx,az+uz*s0-nz]])
      }
    }
  }
  return out
}

export function swim(body,time,moving){
  body.position.y=-.95+Math.sin(time*4)*.048
  const {arms,legs,shins}=body.userData.joints
  body.rotation.x=moving?-.41:0
  for(let i=0;i<2;i++){
    const wave=time*4+i*Math.PI
    arms[i].rotation.x=moving?1.4+Math.sin(wave)*1.5:.6
    arms[i].rotation.z=(i?1:-1)*(.84+.4*Math.cos(wave))
    legs[i].rotation.x=-.44+.32*Math.sin(wave)
    shins[i].rotation.x=-.37
  }
}