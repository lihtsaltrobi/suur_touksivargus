import {T} from './art.js'
import {terrain,deck} from './streets.js'

export function inBay(tile,x,z){
  return !!tile?.sea?.some(([a,b,c,d])=>x>=tile.x+a&&x<tile.x+b&&z>=c&&z<d)&&
    deck(tile,x,z)==null
}

export const tide={value:0}
const material=new T.ShaderMaterial({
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
  const mesh=new T.Mesh(geo,material)
  mesh.name='Tallinna laht';mesh.userData.tileGeometry=true;t.g.add(mesh)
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