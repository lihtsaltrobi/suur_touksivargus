import {T} from './art.js'
import {terrain,deck} from './streets.js'
import {now} from './season.js'
import {onJetty} from './fish-rules.js'

export function inBay(tile,x,z){
  return !!tile?.sea?.some(([a,b,c,d])=>x>=tile.x+a&&x<tile.x+b&&z>=c&&z<d)&&
    deck(tile,x,z)==null
}

// Inland water (B860): each pond is flat [x,z,...] rings, the outline first and any
// islands after it. Even-odd over all rings, so islands and clipped seams stay dry.
function crosses(r,x,z){
  let odd=false
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    const a=r[i],b=r[i+1],u=r[j],v=r[j+1]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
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
export const seaMaterial=new T.ShaderMaterial({
  uniforms:{time:tide,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,
  vertexShader:`
    #include <fog_pars_vertex>
    uniform float time;
    varying vec3 world;
    void main(){
      world=position;
      world.y+=.055*sin(.61*position.x+time)+.043*sin(.83*position.z+1.6*time);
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
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
})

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
// Ponds use the bay's surface, split until no edge is longer than 8 m so it follows the ground.
export function ponds(t){
  const solid=t.ponds?.filter(frozen)||[],open=t.ponds?.filter(p=>!solid.includes(p))||[]
  surface(t,open,.23,seaMaterial,'Tiigid')
  // Ice lies just over the ground that people walk on.
  if(solid.length)surface(t,solid,.07,iceMaterial(),'Jää').receiveShadow=true
}
function surface(t,polys,height,material,name){
  if(!polys.length)return
  const points=[]
  const lift=(a,b,c)=>{
    const long=[[a,b],[b,c],[c,a]].reduce((m,[p,q])=>Math.max(m,Math.hypot(p[0]-q[0],p[1]-q[1])),0)
    if(long>8){
      const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a)
      for(const tri of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])lift(...tri)
    }else for(const [x,z] of [a,b,c])points.push(x,terrain(t,x,z)+height,z)
  }
  for(const poly of polys){
    const [outline,...islands]=poly.map(r=>{
      const v=[];for(let i=0;i<r.length;i+=2)v.push(new T.Vector2(r[i],r[i+1]))
      return v
    })
    const all=[outline,...islands].flat()
    for(const tri of T.ShapeUtils.triangulateShape(outline,islands))lift(...tri.map(i=>[all[i].x,all[i].y]))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.name=name;mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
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