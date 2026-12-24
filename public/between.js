// B1982: twice the pictures from the same work, for a computer whose processor cannot think and draw within one frame of
// the screen while its graphics card is idle (an Xbox: 11 ms and 14 ms). main.js then does the one in one frame and the
// other in the next, and the frame that only thinks shows a picture between: the last one carried to where the camera is
// half-way to its new place. It is the way from 30 to 60 pictures of Bowles et al., "Iterative Image Warping"
// (Eurographics 2012): for each pixel the point of the last picture that lands there is looked for by going round
// "where would the one I hold land? move back by the miss", which needs no geometry, one triangle and the depth.
// A near vehicle or player is carried by its own way, as in the TAA (taa-movers.js): the car one drives stays on the
// screen while the road runs under it. What nothing in the last picture shows (behind a post one passes) takes the
// background beside it.
// The picture is drawn into `kept` (bloom.js ends in whatever target is set) and copied to the screen, so whoever reads
// the screen right after finds it there. The HUD is HTML and goes by the frames that think.
import {T} from './art.js'
import {MOVERS} from './taa-movers-rules.js'
import {movers} from './taa-movers.js'
import {isWebGPU} from './renderer-rules.js'
import {wish,decide,leapt,rounds} from './between-rules.js'
import {G,w,p,renderer,camera,canvas,onSetup,testApi} from './game.js'

const most=MOVERS.most,many=()=>Array.from({length:most},()=>new T.Matrix4())
const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  uniforms:{src:{value:null},depthMap:{value:null},carry:{value:new T.Matrix4()},toLocal:{value:many()},toMid:{value:many()},
    hull:{value:Array.from({length:most},()=>new T.Vector4())},movers:{value:0},farthest:{value:0},size:{value:new T.Vector2()},still:{value:1}},
  fragmentShader:`uniform sampler2D src;uniform highp sampler2D depthMap;uniform mat4 carry,toLocal[${most}],toMid[${most}];uniform vec4 hull[${most}];
uniform int movers;uniform float farthest;uniform vec2 size;uniform float still;varying vec2 vUv;
float deep(vec2 s){return texelFetch(depthMap,clamp(ivec2(s*size),ivec2(0),ivec2(size)-1),0).x;}
// Where a point of the last picture is now.
vec2 land(vec2 s,float d){
  vec4 at=vec4(s*2.-1.,d*2.-1.,1.),q=carry*at;
  if(d<farthest)for(int i=0;i<movers;i++){
    vec4 l=toLocal[i]*at;l/=l.w;vec4 b=hull[i];
    if(l.y>=b.y&&l.y<=b.w&&abs(l.x)<=b.x&&abs(l.z)<=b.z){q=toMid[i]*l;break;}
  }
  return q.xy/q.w*.5+.5;
}
void main(){
  if(still>.5){gl_FragColor=vec4(texture2D(src,vUv).rgb,1.);return;}
  vec2 s=vUv;
  for(int i=0;i<${rounds};i++)s-=land(s,deep(s))-vUv;
  vec2 miss=(land(s,deep(s))-vUv)*size;
  if(dot(miss,miss)>.5){
    // An edge: the search jumps to and fro over it, or nothing of the last picture lands here. The nearest thing about,
    // if it is what lands here by its own way; else the farthest, which a nearer one has just uncovered.
    vec2 r=max(abs(s-vUv),2./size);float c=deep(vUv),lo=c,hi=c;vec2 a=vUv,b=vUv;
    for(int i=0;i<16;i++){
      float t=float(i)*.7854;vec2 q=vUv+vec2(cos(t),sin(t))*r*(i<8?1.:.5);float e=deep(q);
      if(e<lo){lo=e;a=q;}
      if(e>hi){hi=e;b=q;}
    }
    vec2 n=vUv-(land(a,lo)-a),f=vUv-(land(b,hi)-b);float at=deep(n);
    s=abs(at-lo)<=(1.-lo)*.12?n:deep(f)>=hi-(1.-hi)*.5?f:b;
  }
  gl_FragColor=vec4(texture2D(src,clamp(s,.5/size,1.-.5/size)).rgb,1.);
}`})
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,material);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)

const read=()=>{try{return localStorage.getItem('halves')}catch{return null}}
const state={on:false},stats={want:'off',on:false,shown:0,held:0,reason:'',think:0,draw:0}
let kept=null,depth=null,valid=false,before=0,room=''
const size=new T.Vector2(),last={vp:new T.Matrix4(),inverse:new T.Matrix4(),at:new T.Vector3(),turn:new T.Quaternion(),fov:0}
const seen=[]
onSetup(()=>{
  stats.want=isWebGPU(renderer)?'off':wish(read(),location.search,navigator.userAgent)
  canvas?.addEventListener('webglcontextrestored',()=>{kept=null;valid=false})
})
// Whether the frames are halved: asked once a whole frame, with the work (ms) of the last.
export function halving(work,now){
  stats.on=G.halved=G.elapsed>8&&decide(state,work,now,stats.want)
  if(!stats.on&&kept)release()
  return stats.on
}
function release(){kept?.dispose();kept=null;depth=null;valid=false}
// Set by bloom.js: the depth of the picture it just drew.
export function deepOf(texture){depth=texture}
function run(still){
  const u=material.uniforms,info=renderer.info.render,{calls,triangles,points,lines}=info,shadows=renderer.shadowMap.autoUpdate
  u.src.value=kept.texture;u.depthMap.value=depth;u.size.value.set(kept.width,kept.height);u.still.value=still?1:0
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(null)
  try{renderer.render(flat,lens)}finally{
    renderer.shadowMap.autoUpdate=shadows
    Object.assign(info,{calls,triangles,points,lines})
  }
}
// The frame that draws: the city by draw() into the kept picture and from there to the screen.
export function picture(draw){
  renderer.getDrawingBufferSize(size)
  if(kept?.width!==size.x||kept?.height!==size.y){
    release()
    kept=new T.WebGLRenderTarget(size.x,size.y,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  }
  depth=null;valid=false
  renderer.setRenderTarget(kept)
  try{draw()}finally{renderer.setRenderTarget(null)}
  run(true)
  if(!depth)return
  last.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);last.inverse.copy(last.vp).invert()
  last.at.setFromMatrixPosition(camera.matrixWorld);last.turn.setFromRotationMatrix(camera.matrixWorld);last.fov=camera.fov
  room=w.game?'game':p.room
  let n=0
  if(p.room==='city'&&!w.game)for(const q of movers()){
    const s=seen[n]??={o:null,m:new T.Matrix4(),box:new T.Vector4(),d:0}
    s.o=q.o;s.m.copy(q.o.matrixWorld);s.box.set(q.box.x,q.box.floor,q.box.z,q.box.high);s.d=q.d;n++
  }
  for(let i=n;i<seen.length;i++)seen[i].o=null
  valid=true
}
const mid=new T.PerspectiveCamera(),turn=new T.Quaternion(),now=new T.Matrix4(),place=new T.Vector3(),place2=new T.Vector3(),turn2=new T.Quaternion(),one=new T.Vector3(),view=new T.Matrix4(),v=new T.Vector3()
// The frame that thinks, after it has: the last picture as it looks half-way to the camera's new place. False: there is
// nothing to go by, so the last picture stays (main.js).
export function between(){
  if(!valid||!kept||room!==(w.game?'game':p.room)){stats.held++;return false}
  camera.updateMatrixWorld()
  const {position:at,quaternion:q}=camera
  if(leapt(at.distanceTo(last.at),q.angleTo(last.turn),Math.abs(camera.fov-last.fov))){stats.held++;stats.reason='leap';return false}
  mid.position.copy(last.at).lerp(at,.5);mid.quaternion.copy(last.turn).slerp(q,.5)
  mid.near=camera.near;mid.far=camera.far;mid.aspect=camera.aspect;mid.fov=(camera.fov+last.fov)/2
  mid.updateProjectionMatrix();mid.updateMatrixWorld()
  view.multiplyMatrices(mid.projectionMatrix,mid.matrixWorldInverse)
  const u=material.uniforms
  u.carry.value.multiplyMatrices(view,last.inverse)
  let n=0,reach=0
  for(const s of seen){
    const o=s.o
    if(!o?.parent||!o.visible)continue
    // Where it is now: it, and a rider it hangs on, are otherwise not placed until they are drawn.
    o.updateWorldMatrix(true,false);now.copy(o.matrixWorld)
    s.m.decompose(place,turn,one);now.decompose(place2,turn2,one)
    if(place.distanceTo(place2)>MOVERS.leap)continue
    now.compose(place.lerp(place2,.5),turn.slerp(turn2,.5),one)
    u.toLocal.value[n].copy(s.m).invert().multiply(last.inverse)
    u.toMid.value[n].multiplyMatrices(view,now)
    u.hull.value[n].copy(s.box)
    reach=Math.max(reach,s.d||s.m.elements&&v.setFromMatrixPosition(s.m).distanceTo(last.at));n++
  }
  u.movers.value=n;u.farthest.value=0
  if(n){v.set(0,0,-1).applyQuaternion(last.turn).multiplyScalar(reach+8).add(last.at).applyMatrix4(last.vp);u.farthest.value=v.z*.5+.5}
  run(false);stats.shown++
  return true
}
testApi({halves:{stats,state,material,run,get kept(){return kept},get valid(){return valid},set want(v){stats.want=v;state.on=v==='on'}}})
