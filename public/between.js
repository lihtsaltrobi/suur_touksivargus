// B1982: twice the pictures from the same work, for a computer whose processor cannot think and draw within one frame of
// the screen while its graphics card is idle (an Xbox: 11 ms and 14 ms). main.js then does it in pieces over two frames
// or more (slices.js), and each frame shows the last whole picture carried to where the camera is at that moment, between
// the last two places thought out or a little past them. It is the way from 30 to 60 pictures of Bowles et al., "Iterative Image Warping"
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
import {built} from './precompile-rules.js'
import {wish,decide,leapt,rounds} from './between-rules.js'
import {along,behind} from './slices-rules.js'
import {cut} from './slices.js'
import {G,w,p,renderer,camera,canvas,onSetup,testApi} from './game.js'

const most=MOVERS.most,many=()=>Array.from({length:most},()=>new T.Matrix4())
const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  uniforms:{src:{value:null},depthMap:{value:null},carry:{value:new T.Matrix4()},toLocal:{value:many()},toMid:{value:many()},
    hull:{value:Array.from({length:most},()=>new T.Vector4())},about:{value:Array.from({length:most},()=>new T.Vector4())},was:{value:Array.from({length:most},()=>new T.Vector4())},by:{value:Array.from({length:most},()=>new T.Vector2())},movers:{value:0},farthest:{value:0},size:{value:new T.Vector2()},still:{value:1}},
  fragmentShader:`uniform sampler2D src;uniform highp sampler2D depthMap;uniform mat4 carry,toLocal[${most}],toMid[${most}];uniform vec4 hull[${most}],about[${most}],was[${most}];
uniform vec2 by[${most}];uniform int movers;uniform float farthest;uniform vec2 size;uniform float still;varying vec2 vUv;
float deep(vec2 s){return texelFetch(depthMap,clamp(ivec2(s*size),ivec2(0),ivec2(size)-1),0).x;}
// Which mover a point of the last picture belongs to, -1: the world that stands.
int whose(vec2 s,float d,float low){
  if(d<farthest)for(int i=0;i<movers;i++){
    if(any(lessThan(s,was[i].xy))||any(greaterThan(s,was[i].zw)))continue;
    vec4 l=toLocal[i]*vec4(s*2.-1.,d*2.-1.,1.);l/=l.w;vec4 b=hull[i];
    if(l.y>=b.y*low&&l.y<=b.w&&abs(l.x)<=b.x&&abs(l.z)<=b.z)return i;
  }
  return -1;
}
// Whether a point is a mover's or beside one, where the smoothed edge has some of its colour.
bool touched(vec2 s,float d){
  if(whose(s,d,.25)>=0)return true;
  for(int i=0;i<4;i++){vec2 q=s+(i<2?vec2(float(i)*3.-1.5,0.):vec2(0.,float(i)*3.-7.5))/size;if(whose(q,deep(q),.25)>=0)return true;}
  return false;
}
// Where a point of the last picture is now, if it goes with mover i (-1: with the world).
vec2 land(int i,vec2 s,float d){
  vec4 at=vec4(s*2.-1.,d*2.-1.,1.),q;
  if(i<0)q=carry*at;else{vec4 l=toLocal[i]*at;q=toMid[i]*l;}
  return q.xy/q.w*.5+.5;
}
// No texture2D in here: one that asks for the slope of its place has the driver work all this out for every pixel.
// The ground a mover has just uncovered, which nothing in the last picture shows: from where it would be there, out to
// what stands on every side of the mover, the nearer the more, so no outline of the mover is left on it.
vec3 uncovered(float far){
  vec3 sum=vec3(0.);float d=far;
  for(int round=0;round<2;round++){
    vec2 o=vUv-(land(-1,vUv,d)-vUv);o=vUv-(land(-1,o,d)-o);
    sum=vec3(0.);float all=0.,dd=0.;int ways=round==0?4:8;
    for(int i=0;i<ways;i++){
      float t=(float(i)+.5)*6.2832/float(ways),step=4.,go=2.;vec2 way=vec2(cos(t),sin(t));bool found=false;vec2 q=o;float e=1.;
      for(int k=0;k<9;k++){
        q=o+way*go/size;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))break;
        e=deep(q);if(whose(q,e,.25)<0){found=true;break;}
        go+=step;step*=1.6;
      }
      if(!found)continue;
      // Back to the edge itself, to the pixel, or the steps show as rings; and past what the edge has smoothed.
      float a=go-step/1.6,b=go;
      for(int k=0;k<4;k++){float m=(a+b)*.5;vec2 z=o+way*m/size;if(whose(z,deep(z),.25)>=0)a=m;else b=m;}
      q=o+way*(b+3.)/size;e=deep(q);if(touched(q,e))continue;
      float weight=1./(b*b+9.);sum+=textureLod(src,q,0.).rgb*weight;dd+=e*weight;all+=weight;
    }
    if(all<=0.)return textureLod(src,vUv,0.).rgb;
    sum/=all;d=dd/all;
  }
  return sum;
}
void main(){
  if(still>.5){gl_FragColor=vec4(texture2D(src,vUv).rgb,1.);return;}
  vec2 s=vUv,best=vUv;float near=2.,hole=-1.;
  // Each mover about here by its own way: what of it lands on this pixel is before the world, the nearest of two.
  for(int i=0;i<movers;i++){
    if(any(lessThan(vUv,about[i].xy))||any(greaterThan(vUv,about[i].zw)))continue;
    s=vUv-by[i];
    for(int k=0;k<${rounds};k++)s-=land(i,s,deep(s))-vUv;
    float d=deep(s);vec2 miss=(land(i,s,d)-vUv)*size;
    if(d<near&&dot(miss,miss)<1.&&whose(s,d,1.)==i){near=d;best=s;}
  }
  if(near<2.)s=best;
  else{
    s=vUv;
    for(int k=0;k<${rounds};k++)s-=land(-1,s,deep(s))-vUv;
    float d=deep(s);vec2 miss=(land(-1,s,d)-vUv)*size;
    bool close=false;vec2 wide=vec2(0.);
    for(int i=0;i<movers;i++)if(all(greaterThan(vUv,about[i].xy))&&all(lessThan(vUv,about[i].zw))){close=true;wide=max(wide,abs(by[i])*1.2+4./size);}
    if(close&&dot(miss,miss)<=.5&&touched(s,d))hole=d;
    else if(dot(miss,miss)>.5){
      // An edge: the search jumps to and fro over it, or nothing of the last picture lands here. The nearest thing about,
      // if it is what lands here by its own way; else the farthest, which a nearer one, or a mover, has just uncovered.
      vec2 r=max(max(abs(s-vUv),2./size),wide);
      float lo=2.,hi=-1.;vec2 a=vUv,b=vUv;
      for(int i=0;i<24;i++){
        float t=float(i)*.7854;vec2 q=vUv+vec2(cos(t),sin(t))*r*(i<8?1.:i<16?.5:2.);float e=deep(q);
        if(i>=16&&hi>=0.)break;
        if(close&&touched(q,e))continue;
        if(e<lo){lo=e;a=q;}
        if(e>hi){hi=e;b=q;}
      }
      if(hi>=0.){
        vec2 n=vUv-(land(-1,a,lo)-a),f=vUv-(land(-1,b,hi)-b);float at=deep(n),af=deep(f);
        if(abs(at-lo)<=(1.-lo)*.12&&!(close&&touched(n,at)))s=n;
        else if(af>=hi-(1.-hi)*.5&&!(close&&touched(f,af)))s=f;
        else if(close)hole=hi;
        else s=b;
      }
    }
  }
  gl_FragColor=vec4(hole>=0.?uncovered(hole):textureLod(src,clamp(s,.5/size,1.-.5/size),0.).rgb,1.);
}`})
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,material);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)

const read=()=>{try{return localStorage.getItem('halves')}catch{return null}}
const state={on:false},stats={want:'off',on:false,shown:0,held:0,reason:'',think:0,draw:0}
let kept=null,depth=null,coming=null,valid=false,room=''
const size=new T.Vector2(),last={vp:new T.Matrix4(),inverse:new T.Matrix4(),at:new T.Vector3(),turn:new T.Quaternion(),fov:0}
const seen=[]
// Whether the pictures may be halved here at all.
export const mayHalve=()=>stats.want!=='off'
onSetup(()=>{
  stats.want=isWebGPU(renderer)?'off':wish(read(),location.search,navigator.userAgent)
  canvas?.addEventListener('webglcontextrestored',()=>{kept=program=null;valid=false})
  if(stats.want!=='off')made()
})
// Whether the frames are halved: asked once a whole frame, with the work (ms) of the last.
export function halving(work,now){
  const on=G.elapsed>8&&decide(state,work,now,stats.want)
  stats.on=G.halved=on&&made(now)
  if(!stats.on&&kept)release()
  return stats.on
}
// This picture's program is a long one: made by the first frame that needed it, the graphics driver stood still for 0.8 s on
// an AMD 780M, longer on an Xbox. It is made in the background, behind the loading screen where it is known to be needed
// (loading.js waits for every program there is), and the frames are halved from when it is there. early: 0.3 s without a
// question about it, for the answer waits for what is queued before it (precompile.js quiet).
let program=null,early=0
function made(now=performance.now()){
  if(!program){
    renderer.compile(flat,lens);program=renderer.properties.get(material).currentProgram;early=now+300
  }
  return now>=early&&built(program)
}
function release(){kept?.dispose();kept=null;depth=null;valid=false}
// Set by bloom.js: the depth of the picture it is drawing.
export function deepOf(texture){coming=texture}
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
// Draws the city by draw() into the kept picture; false: only a piece of it (slices.js), the rest comes by the next call.
export function picture(draw){
  renderer.getDrawingBufferSize(size)
  if(kept?.width!==size.x||kept?.height!==size.y){
    release()
    kept=new T.WebGLRenderTarget(size.x,size.y,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  }
  coming=null
  renderer.setRenderTarget(kept);cut.open=true
  try{draw()}finally{renderer.setRenderTarget(null);cut.open=false}
  if(cut.rest)return false
  depth=coming;valid=!!depth
  last.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);last.inverse.copy(last.vp).invert()
  last.at.setFromMatrixPosition(camera.matrixWorld);last.turn.setFromRotationMatrix(camera.matrixWorld);last.fov=camera.fov
  room=roomNow()
  let n=0
  if(room==='city')for(const q of movers()){
    const s=seen[n]??={o:null,m:new T.Matrix4(),box:new T.Vector4(),d:0}
    s.o=q.o;s.m.copy(q.o.matrixWorld);s.box.set(q.box.x,q.box.floor,q.box.z,q.box.high);s.d=q.d;n++
  }
  for(let i=n;i<seen.length;i++)seen[i].o=null
  first=true;drawnFor=newer.t
  return true
}
const roomNow=()=>w.game?'game':p.room
// Where the camera and the near movers were when a picture was thought out: the last two such places.
const place=()=>({t:NaN,at:new T.Vector3(),turn:new T.Quaternion(),fov:0,room:'',movers:new Map()})
let older=place(),newer=place(),first=false,drawnFor=0,lag
// The thinking for the moment t is done.
export function thought(t){
  [older,newer]=[newer,older]
  camera.updateMatrixWorld()
  newer.t=t;newer.at.copy(camera.position);newer.turn.copy(camera.quaternion);newer.fov=camera.fov;newer.room=roomNow()
  newer.movers.clear()
  if(newer.room==='city')for(const q of movers()){
    // It, and a rider it hangs on, are otherwise not placed until they are drawn.
    q.o.updateWorldMatrix(true,false);newer.movers.set(q.o,q.o.matrixWorld.clone())
  }
}
// The part of the picture (0 to 1) a mover's box takes now, and how far its middle went there; false: beside the eye.
const whole=new T.Matrix4(),corner=new T.Vector4()
function frame(about,by,was,box,toNow,toThen){
  was.set(2,2,-1,-1)
  for(let i=0;i<8;i++){
    corner.set(i&1?box.x:-box.x,i&2?box.w:0,i&4?box.z:-box.z,1).applyMatrix4(toThen)
    if(corner.w<=.05){was.set(-9,-9,9,9);break}
    const x=corner.x/corner.w*.5+.5,y=corner.y/corner.w*.5+.5
    was.set(Math.min(was.x,x),Math.min(was.y,y),Math.max(was.z,x),Math.max(was.w,y))
  }
  about.set(2,2,-1,-1)
  for(let i=0;i<8;i++){
    corner.set(i&1?box.x:-box.x,i&2?box.w:0,i&4?box.z:-box.z,1).applyMatrix4(toNow)
    if(corner.w<=.05){about.set(0,0,1,1);break}
    const x=corner.x/corner.w*.5+.5,y=corner.y/corner.w*.5+.5
    about.set(Math.min(about.x,x),Math.min(about.y,y),Math.max(about.z,x),Math.max(about.w,y))
  }
  corner.set(0,box.w/2,0,1).applyMatrix4(toNow)
  if(corner.w<=0)return false
  by.set(corner.x/corner.w,corner.y/corner.w)
  corner.set(0,box.w/2,0,1).applyMatrix4(toThen)
  if(corner.w<=0)return false
  by.x=(by.x-corner.x/corner.w)/2;by.y=(by.y-corner.y/corner.w)/2
  // What it uncovers is where it was, so that belongs to the part looked at with care too.
  const x=Math.abs(by.x)*2+.004,y=Math.abs(by.y)*2+.004
  about.x-=x;about.z+=x;about.y-=y;about.w+=y
  return true
}
const mid=new T.PerspectiveCamera(),now=new T.Matrix4(),view=new T.Matrix4(),v=new T.Vector3()
const A={at:new T.Vector3(),turn:new T.Quaternion(),size:new T.Vector3()},B={at:new T.Vector3(),turn:new T.Quaternion(),size:new T.Vector3()}
// A turn between two, or carried on past the second; they are at most a frame's worth apart.
function turned(to,a,b,u){
  const k=a.dot(b)<0?-u:u
  return to.set(a.x*(1-u)+b.x*k,a.y*(1-u)+b.y*k,a.z*(1-u)+b.z*k,a.w*(1-u)+b.w*k).normalize()
}
// A frame of the screen at time t: the last whole picture as it looks from where the camera is at the moment shown.
export function present(t){
  if(!kept)return false
  if(!valid||room!==roomNow()){stats.held++;run(true);return false}
  if(first){first=false;lag=behind(lag,t-drawnFor)}
  // Not two places of one way (a leap, a room entered): the picture as it is.
  const way=older.room===newer.room&&newer.room===room&&!leapt(newer.at.distanceTo(older.at),newer.turn.angleTo(older.turn),Math.abs(newer.fov-older.fov))
  const u=way?along(t-lag,older.t,newer.t):1
  if(!way&&drawnFor!==newer.t){stats.held++;stats.reason='leap';run(true);return false}
  mid.position.copy(older.at).lerp(newer.at,u);turned(mid.quaternion,older.turn,newer.turn,u)
  mid.near=camera.near;mid.far=camera.far;mid.aspect=camera.aspect;mid.fov=older.fov+(newer.fov-older.fov)*u
  if(leapt(mid.position.distanceTo(last.at),mid.quaternion.angleTo(last.turn),Math.abs(mid.fov-last.fov))){stats.held++;stats.reason='far';run(true);return false}
  mid.updateProjectionMatrix();mid.updateMatrixWorld()
  view.multiplyMatrices(mid.projectionMatrix,mid.matrixWorldInverse)
  const m=material.uniforms
  m.carry.value.multiplyMatrices(view,last.inverse)
  // Seen from the same place, with nothing near moving: the picture as it is, to the pixel.
  let still=mid.position.distanceTo(last.at)<1e-4&&mid.quaternion.angleTo(last.turn)<1e-4&&Math.abs(mid.fov-last.fov)<1e-4
  let n=0,reach=0
  for(const s of seen){
    const o=s.o,a=older.movers.get(o),b=newer.movers.get(o)
    if(!o?.parent||!o.visible||!a||!b||!way)continue
    a.decompose(A.at,A.turn,A.size);b.decompose(B.at,B.turn,B.size)
    if(A.at.distanceTo(B.at)>MOVERS.leap)continue
    now.compose(A.at.lerp(B.at,u),turned(A.turn,A.turn,B.turn,u),B.size)
    if(still){const x=now.elements,y=s.m.elements;for(let i=0;i<16&&still;i++)still=Math.abs(x[i]-y[i])<1e-3}
    m.toLocal.value[n].copy(s.m).invert().multiply(last.inverse)
    m.toMid.value[n].multiplyMatrices(view,now)
    // The road just under the soles stays the road's: nearer to it than in the TAA, or the soles stay behind.
    m.hull.value[n].copy(s.box);m.hull.value[n].y=s.box.y*.4
    whole.multiplyMatrices(last.vp,s.m)
    if(!frame(m.about.value[n],m.by.value[n],m.was.value[n],s.box,m.toMid.value[n],whole))continue
    reach=Math.max(reach,s.d||v.setFromMatrixPosition(s.m).distanceTo(last.at));n++
  }
  m.movers.value=n;m.farthest.value=0
  if(n){v.set(0,0,-1).applyQuaternion(last.turn).multiplyScalar(reach+8).add(last.at).applyMatrix4(last.vp);m.farthest.value=v.z*.5+.5}
  run(still);stats.shown++
  return true
}
testApi({halves:{stats,state,material,run,get kept(){return kept},get valid(){return valid},get lag(){return lag},shown:mid,get places(){return [older,newer]},set want(v){stats.want=v;state.on=v==='on'}}})
