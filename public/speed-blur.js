// B1311: the road's edge and the houses streak softly past at speed, on a scooter, in a car, behind a bus's or a train's
// window; the own vehicle and its rider, names and the HUD stay sharp (speed-blur-rules.js says when and how much). A row in
// the Controls panel (H): Liikumisudusus. Kept in this browser; without a choice it is on by the high graphics setting only.
// One full-screen pass after the TAA (bloom.js hands over the finished picture and the city's depth as it does to focus.js):
// from a pixel's distance and the vehicle's way in SHUTTER seconds follows how far that point streaks. Under a pixel it is
// left as it is; else a few taps along the streak, without those that lie on what is sharp, so no halo of the own vehicle
// runs into the road. B1310: the nearest vehicles streak by their own way less one's own: the car ahead that keeps one's speed
// stays sharp, an oncoming one streaks twice as far as a parked one, and none of them runs into the road either. On foot, at rest, slow, aiming, in a menu, a scene of the story or with the phone's camera open nothing is
// drawn and the picture ends where it did before.
import {T} from './art.js'
import {modes,labels,known,active,storeKey,SHUTTER,TAPS,MOST,HOLD,strength,fits,step,follow,roomOf,glsl} from './speed-blur-rules.js'
import {speedBlur} from './bloom.js'
import {isWebGPU} from './renderer-rules.js'
import {boxOf} from './taa-movers-rules.js'
import {movers} from './taa-movers.js'
import {able} from './focus.js'
import {level} from './quality.js'
import {early,off} from './precompile.js'
import {aiming} from './weapons-play.js'
import {active as scene} from './cutscene.js'
import {enclosed} from './physics.js'
import {G,onFrame,onSetup,testApi,phoneApp,renderer,camera,canvas,copter,ui,down,w,p} from './game.js'

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
const query=q=>globalThis.matchMedia?.(q).matches||false,coarse=query('(pointer:coarse)'),calm=query('(prefers-reduced-motion:reduce)')
export const mode=()=>able()?active(choice,level(),coarse,calm):'off'
export function choose(m){
  choice=known(m);if(mode()==='on')prepare();else release()
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
  mark()
}

const many=make=>Array.from({length:MOST},make)
const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  uniforms:{src:{value:null},depthMap:{value:null},marks:{value:null},size:{value:new T.Vector2()},clip:{value:new T.Vector2()},world:{value:new T.Vector3()},
    boxes:{value:0},toLocal:{value:many(()=>new T.Matrix4())},hull:{value:many(()=>new T.Vector4())},about:{value:many(()=>new T.Vector4())},go:{value:many(()=>new T.Vector3())},farthest:{value:0}},
  fragmentShader:`uniform sampler2D src,marks;uniform highp sampler2D depthMap;uniform vec2 size,clip;uniform vec3 world;
uniform int boxes;uniform mat4 toLocal[${MOST}];uniform vec4 hull[${MOST}],about[${MOST}];uniform vec3 go[${MOST}];uniform float farthest;
${glsl}
// Which box a point lies in, -1: it stands in the world.
int whose(vec2 at,float d){
  if(d<farthest)for(int i=0;i<boxes;i++){
    if(any(lessThan(at,about[i].xy))||any(greaterThan(at,about[i].zw)))continue;
    vec4 l=toLocal[i]*vec4(at,d*2.-1.,1.);l/=l.w;vec4 b=hull[i];
    if(l.y>=b.y&&l.y<=b.w&&abs(l.x)<=b.x&&abs(l.z)<=b.z)return i;
  }
  return -1;
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),hi=ivec2(size)-1;vec4 c=vec4(texelFetch(src,p,0).rgb,1.);gl_FragColor=c;
  // The nearest of the pixel and its four neighbours: the smoothed edge of a post has the post's colour over the sky's
  // depth, and left as it was it stood as a thin sharp line round the streak.
  float d=texelFetch(depthMap,p,0).x;
  for(int i=0;i<4;i++)d=min(d,texelFetch(depthMap,clamp(p+(i<2?ivec2(i*2-1,0):ivec2(0,i*2-5)),ivec2(0),hi),0).x);
  vec2 at=gl_FragCoord.xy/size*2.-1.;
  int own=whose(at,d);vec2 v=streak(at,along(d),own<0?world:go[own]);
  // Names and bubbles leave a mark in the alpha of the city's picture (prims-art.js words).
  if(dot(v,v)<1.||texelFetch(marks,p,0).a<.75)return;
  // Whether a box lies on the way at all: most of the picture asks no further.
  bool near=false;vec2 wide=abs(v)/size;
  for(int i=0;i<boxes;i++)near=near||all(greaterThan(at+wide,about[i].xy))&&all(lessThan(at-wide,about[i].zw));
  float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // As light, near enough (a lamp streaks bright, not grey).
  vec3 sum=c.rgb*c.rgb;float n=1.;
  for(int i=0;i<${TAPS};i++){
    vec2 q=gl_FragCoord.xy+v*((float(i)+turn)/${TAPS}.-.5);ivec2 t=clamp(ivec2(q),ivec2(0),hi);
    int other=near?whose(q/size*2.-1.,texelFetch(depthMap,t,0).x):-1;
    if(other>=0&&other!=own||texelFetch(marks,t,0).a<.75)continue;
    vec3 s=textureLod(src,q/size,0.).rgb;sum+=s*s;n+=1.;
  }
  gl_FragColor=vec4(sqrt(sum/n),1.);
}`})
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,material);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad);flat.onePass=true // webgpu-lean.js
const eye=new T.OrthographicCamera(-1,1,1,-1,0,1)

let pic=null,used=0
function release(){pic?.dispose();pic=null}
// Its program behind the loading screen, for the screen and for a picture (between.js), not in the first fast second.
function prepare(){
  if(isWebGPU(renderer))return // B1676: there a program is made by its first drawing
  const own=renderer.getRenderTarget()
  off(()=>renderer.compile(flat,eye))
  renderer.setRenderTarget(null)
  try{renderer.compile(flat,eye)}finally{renderer.setRenderTarget(own)}
}
early(()=>{if(mode()==='on')prepare()})

const state={t:0,amount:0,speed:0,v:{x:0,y:0,z:0},at:{x:NaN,y:0,z:0},boxes:0}
// After every camera, as talk-focus.js.
onFrame(598.2,dt=>{
  const whole=follow(state.v,state.at,p.x,p.y,p.z,dt)
  state.speed=Math.hypot(state.v.x,state.v.y,state.v.z)
  const on=mode()==='on'&&fits({carried:p.ride||p.seat||G.passenger,city:p.room==='city',game:w.game,scene:scene(),modal:ui.modal,
    phone:phoneApp.open&&phoneApp.app==='camera',flying:copter.flying||G.heli||G.boat,aiming:aiming()||G.bino,down:!!down()||!!G.rescue,
    far:Math.hypot(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z)})
  state.t=whole?step(state.t,on,dt):0
  state.amount=state.t*strength(state.speed)
  if(state.amount>0)used=G.elapsed;else if(pic&&G.elapsed-used>HOLD)release()
})

const vp=new T.Matrix4(),inverse=new T.Matrix4(),at=new T.Matrix4(),v=new T.Vector4(),ahead=new T.Vector3()
// A box: a matrix from the picture into the thing's own frame, the part of the picture it takes, and the way go it streaks
// (none: what the player is in, which stays sharp).
const corner=new T.Vector4(),whole=new T.Matrix4()
function add(world,box,go){
  const u=material.uniforms,n=u.boxes.value;if(n>=MOST)return
  u.toLocal.value[n].copy(world).invert().multiply(inverse);u.hull.value[n].set(box.x,box.floor,box.z,box.high)
  if(go)u.go.value[n].copy(go);else u.go.value[n].set(0,0,0)
  const f=u.about.value[n].set(2,2,-2,-2);whole.multiplyMatrices(vp,world)
  for(let i=0;i<8;i++){
    corner.set(i&1?box.x:-box.x,i&2?box.high:box.floor,i&4?box.z:-box.z,1).applyMatrix4(whole)
    if(corner.w<=.05){f.set(-2,-2,2,2);break}
    const x=corner.x/corner.w,y=corner.y/corner.w;f.set(Math.min(f.x,x),Math.min(f.y,y),Math.max(f.z,x),Math.max(f.w,y))
  }
  if(f.x>1||f.y>1||f.z<-1||f.w<-1)return
  const e=world.elements,reach=Math.hypot(e[12]-camera.position.x,e[13]-camera.position.y,e[14]-camera.position.z)+Math.hypot(box.x,box.z,box.high)
  state.reach=Math.max(state.reach,reach);u.boxes.value=n+1
}
// What the player is in: the vehicle with who rides it, the sections of a bus or a train, the trailer.
const mine=new Set(),placed=(x,y,z,a)=>at.makeRotationY(a).setPosition(x,y,z)
function own(){
  mine.clear()
  const v=G.passenger
  if(v){
    for(const o of v.parts)mine.add(o)
    const near=v.parts.map(o=>({o,d:Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z)})).sort((a,b)=>a.d-b.d)
    for(const {o} of near.slice(0,4))add(o.matrixWorld,{x:1.72,floor:.06,z:v.k.length/2+.45,high:4.4})
    return
  }
  const id=p.seat?p.seat.with:'me',o=G.actors.get(id),type=p.seat?w.others.find(q=>q.id===id)?.ride||'Car':p.ride
  if(o)mine.add(o).add(o.bike||o)
  if(o)add((o.bike||o).matrixWorld,roomOf(boxOf(type),!enclosed(type)))
  for(const q of G.trailers||[])if(q.mine)add(placed(q.box.x,q.pieces[0]?.y??p.y,q.box.z,q.box.a),{x:q.box.w/2+.2,floor:.06,z:q.box.d/2+.3,high:4.3})
}
// B1310: the others near by (taa-movers.js: the nearest ones, with their boxes), each followed from picture to picture.
const ways=new WeakMap(),go=new T.Vector3()
let turn=0
function others(s){
  const now=G.elapsed
  turn++
  for(const q of movers()){
    if(mine.has(q.o))continue
    const e=q.o.matrixWorld.elements,w=ways.get(q.o)
    if(!w||w.turn<turn-1&&now-w.t>.2){ways.set(q.o,{at:{x:e[12],y:e[13],z:e[14]},v:{x:0,y:0,z:0},t:now,turn,known:false});continue}
    if(now>w.t){w.known=follow(w.v,w.at,e[12],e[13],e[14],now-w.t,w.known);w.t=now}
    w.turn=turn
    if(!w.known)continue
    v.set((state.v.x-w.v.x)*s,(state.v.y-w.v.y)*s,(state.v.z-w.v.z)*s,0).applyMatrix4(vp)
    add(q.o.matrixWorld,q.box,go.set(v.x,v.y,v.w))
  }
}
speedBlur.wanted=()=>state.amount>0
speedBlur.target=(width,height)=>{
  if(pic?.width!==width||pic?.height!==height){
    release()
    pic=new T.WebGLRenderTarget(width,height,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  }
  return pic
}
speedBlur.apply=(depth,to,city)=>{
  const u=material.uniforms,s=SHUTTER*state.amount
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(renderer.glDepth)vp.premultiply(renderer.glDepth) // B1676: WebGPU: the pass counts in GLSL's depth
  inverse.copy(vp).invert()
  u.src.value=pic.texture;u.depthMap.value=depth;u.marks.value=city;u.size.value.set(pic.width,pic.height);u.clip.value.set(camera.near,camera.far)
  v.set(state.v.x*s,state.v.y*s,state.v.z*s,0).applyMatrix4(vp);u.world.value.set(v.x,v.y,v.w)
  u.boxes.value=0;state.reach=0;own();others(s);state.boxes=u.boxes.value
  // The depth of the picture past which no box reaches.
  camera.getWorldDirection(ahead).multiplyScalar(state.reach+1).add(camera.position).applyMatrix4(vp);u.farthest.value=ahead.z*.5+.5
  renderer.setRenderTarget(to);renderer.render(flat,eye)
}

const row=()=>'<p class=speedblur>Liikumisudusus: '+modes.map(m=>'<button data-speedblur='+m+'>'+labels[m]+'</button>').join(' ')+'</p>'
function mark(){const m=mode();for(const b of document.querySelectorAll('[data-speedblur]'))b.setAttribute('aria-pressed',String(b.dataset.speedblur===m))}
onSetup(()=>{
  canvas?.addEventListener('webglcontextrestored',()=>{pic=null})
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-speedblur]')
    if(b){choose(b.dataset.speedblur);w?.toast?.('Liikumisudusus: '+labels[mode()])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&able()&&!box.querySelector('.speedblur'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({speedBlur:{state,choose,uniforms:material.uniforms,get mode(){return mode()},get choice(){return choice},get target(){return pic&&[pic.width,pic.height]}}})
