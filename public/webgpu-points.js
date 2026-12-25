// B1674: points larger than a pixel under WebGPU, which has no gl_PointSize and draws every one of them 1 × 1: the motes in the
// sun and the lamplight (motes.js), the droplets of the rain (splash.js) and the light specks of the bar's mirror ball. The
// game goes on using T.Points and T.PointsMaterial; here each such cloud is drawn as one instanced draw of small squares
// that face the camera, read from the same arrays, as large as WebGL draws them. Loaded by webgpu-patch.js only.
import * as T from './vendor/three.module.min.js'

// By three.js's points shader a point is size metres large as if the picture were 2 m high at 1 m. GL draws none under a pixel.
// spread: x: half a side in metres, y: the least half side as a share of half the picture (for points without sizeAttenuation: all).
export const vertexShader=`attribute vec3 at;uniform vec2 spread;varying vec2 vUv;
  #ifdef TINTED
  attribute vec3 tint;varying vec3 vTint;
  #endif
  #include <fog_pars_vertex>
  void main(){
    vUv=position.xy*.5+.5;
    #ifdef TINTED
    vTint=tint;
    #endif
    vec4 mvPosition=modelViewMatrix*vec4(at,1.);
    gl_Position=projectionMatrix*mvPosition;
    gl_Position.xy+=position.xy*max(spread.x,spread.y*gl_Position.w)*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
    #include <fog_vertex>
  }`
export const fragmentShader=`uniform vec3 colour;uniform float opacity;varying vec2 vUv;
  #ifdef TINTED
  varying vec3 vTint;
  #endif
  #ifdef PICTURE
  uniform sampler2D picture;
  #endif
  #include <fog_pars_fragment>
  void main(){
    gl_FragColor=vec4(colour,opacity);
    #ifdef TINTED
    gl_FragColor.rgb*=vTint;
    #endif
    #ifdef PICTURE
    gl_FragColor*=texture2D(picture,vUv);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`
// The points' own array, a step for each square; its version is theirs, so it is sent when they have changed.
function each(a){
  const b=new T.InstancedBufferAttribute(a.array,a.itemSize,a.normalized).setUsage(a.usage)
  Object.defineProperty(b,'version',{get(){if(a.updateRanges.length)a.clearUpdateRanges();return a.version},set(){}})
  return b
}
const corners=()=>new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)
// height(): that of the picture being drawn, in pixels; ratio(): pixels to one of the page.
export function squares(height,ratio){
  const stands=new WeakMap(),shared={}
  function make(points,m){
    const g=points.geometry,q=new T.InstancedBufferGeometry(),{position,color}=g.attributes,tinted=m.vertexColors&&!!color
    q.setAttribute('position',corners());q.setIndex([0,1,2,0,2,3]);q.setAttribute('at',each(position));if(tinted)q.setAttribute('tint',each(color))
    const spread=new T.Vector2()
    // All of them values of each cloud's own (webgpu-patch.js wholeOf), so the clouds share a program.
    const uniforms=Object.assign(Object.create(shared),{
      spread:{get value(){return m.sizeAttenuation?spread.set(m.size/2,1/height()):spread.set(0,Math.max(1,m.size*ratio())/height())}},
      colour:{get value(){return m.color}},opacity:{get value(){return m.opacity}},...(m.map?{picture:{get value(){return m.map}}}:{})
    })
    const own=new T.ShaderMaterial({name:'points',vertexShader,fragmentShader,defines:{...(tinted?{TINTED:''}:{}),...(m.map?{PICTURE:''}:{})},side:T.DoubleSide,
      transparent:m.transparent,blending:m.blending,depthWrite:m.depthWrite,depthTest:m.depthTest,toneMapped:m.toneMapped,fog:m.fog})
    own.uniforms=uniforms // not by the constructor, which would copy them
    const mesh=new T.Mesh(q,own);mesh.name=points.name;mesh.frustumCulled=false;mesh.matrixWorld=points.matrixWorld
    const s={mesh,geometry:g,position,material:m}
    const end=()=>{g.removeEventListener('dispose',end);q.dispose();own.dispose();if(stands.get(points)===s)stands.delete(points)}
    g.addEventListener('dispose',end);s.end=end
    return s
  }
  return points=>{
    let s=stands.get(points);const {geometry:g,material:m}=points
    if(s&&(s.geometry!==g||s.position!==g.attributes.position||s.material!==m)){s.end();s=null}
    if(!s)stands.set(points,s=make(points,m))
    s.mesh.geometry.instanceCount=Math.min(g.drawRange.count,g.attributes.position.count)
    return s.mesh
  }
}
