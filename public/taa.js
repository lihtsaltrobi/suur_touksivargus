// B1315: temporal anti-aliasing (taa-rules.js), a row in the Controls panel (H): Silumine — MSAA, TAA, TAA + MSAA.
// Kept in this browser; without a choice it is TAA, and MSAA on the low graphics setting (quality.js level 2 and up).
// bloom.js owns the frame; with TAA on it always draws the city into its own picture, with a depth texture, and:
//  1. begin(): before the city is drawn, the camera's projection is nudged by this frame's sub-pixel offset (Halton
//     2,3) and the screen-door fades' pattern turned (fade-art.js dither); unjitter() puts the projection back once
//     the city and its occlusion (ao.js, which reads the same depth) are drawn, so nothing else sees the nudge.
//  2. resolve(): for each pixel its point (from the depth, the nearest of five taps so an edge keeps its own) is
//     carried to where the camera saw it last frame (one matrix: last view-projection × this one's inverse, made in
//     double precision on the processor; B1792: a near vehicle's or player's with it, taa-movers.js), the history read there (Catmull-Rom, so it stays sharp), clipped into the
//     colours of the pixel's 3×3 neighbours now (YCoCg mean ± gamma σ), so a moving car leaves no ghost, and blended
//     with this frame (luminance-weighted, more of this frame the further the history moved). Into a half-float
//     picture, the next frame's history.
//  3. a light sharpening of it, kept within each pixel's neighbours (no halos), onto the screen (or the target bloom.js was asked to end in).
// The history is thrown away on a new size, graphics setting, mode, room, a gap in the frames or a camera that leapt
// (taa-rules.js reset). The HUD is HTML over the canvas and untouched.
import {modes,labels,known,active,storeKey,temporal,samplesFor,jitter,ndc,ditherFrame,blend,clamp,sharpen,reset} from './taa-rules.js'
import {T} from './art.js'
import {MOVERS} from './taa-movers-rules.js'
import {uniforms as movers,track} from './taa-movers.js'
import {level} from './quality.js'
import {dither} from './fade-art.js'
import {onSetup,testApi,renderer,camera,canvas,w,p} from './game.js'

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
export const aaMode=()=>active(choice,level())
export const taaOn=()=>temporal(aaMode())
// The samples of bloom.js's picture of the city: none with TAA alone.
export const aaSamples=()=>samplesFor(aaMode())
export function choose(m){
  choice=known(m)
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
  mark()
}

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const resolver=pass(`uniform sampler2D cur,hist,depthMap;uniform mat4 reproj,toLocal[${MOVERS.most}],toPrev[${MOVERS.most}];uniform vec4 hull[${MOVERS.most}];uniform int movers;uniform float farthest;uniform vec2 size,signs;uniform float fresh,base,perPixel,most,gamma;
vec3 ycc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 rgb(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
// Catmull-Rom from five bilinear taps (the corners' weights are small and left out), so the history is not blurred
// a little more by every frame's resampling.
vec3 catmull(vec2 uv){
  vec2 sp=uv*size,tc=floor(sp-.5)+.5,f=sp-tc;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w12=w1+w2,t0=(tc-1.)/size,t3=(tc+2.)/size,t12=(tc+w2/w12)/size;
  float a=w12.x*w0.y,b=w0.x*w12.y,c=w12.x*w12.y,d=w3.x*w12.y,e=w12.x*w3.y;
  vec3 s=texture2D(hist,vec2(t12.x,t0.y)).rgb*a+texture2D(hist,vec2(t0.x,t12.y)).rgb*b+texture2D(hist,t12).rgb*c
    +texture2D(hist,vec2(t3.x,t12.y)).rgb*d+texture2D(hist,vec2(t12.x,t3.y)).rgb*e;
  return max(s/(a+b+c+d+e),vec3(0.));
}
// Playdead's clip: from the mean towards the history until it touches the box.
vec3 clipBox(vec3 h,vec3 mean,vec3 extent){
  vec3 d=h-mean,r=abs(d)/max(extent,vec3(1e-5));float m=max(r.x,max(r.y,r.z));
  return m>1.?mean+d/m:h;
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),hi=ivec2(size)-1;
  vec3 c=texelFetch(cur,p,0).rgb;
  if(fresh>.5){gl_FragColor=vec4(c,1.);return;}
  vec3 m1=vec3(0.),m2=vec3(0.);float near=1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 q=clamp(p+ivec2(x,y),ivec2(0),hi);
    vec3 s=ycc(texelFetch(cur,q,0).rgb);m1+=s;m2+=s*s;
    if(x*y==0)near=min(near,texelFetch(depthMap,q,0).x);
  }
  vec2 uv=(vec2(p)+.5)/size;
  vec4 at=vec4(uv*2.-1.,near*2.-1.,1.),q=reproj*at;
  // B1792: a point of a near vehicle or player, or of the signs over it, comes from where that was (taa-movers.js).
  if(near<farthest)for(int i=0;i<movers;i++){
    vec4 l=toLocal[i]*at;l/=l.w;vec4 b=hull[i];vec2 off=abs(l.xz);
    if(l.y>=b.y&&(l.y<=b.w?off.x<=b.x&&off.y<=b.z:l.y<=signs.y&&max(off.x,off.y)<=signs.x)){q=toPrev[i]*l;break;}
  }
  vec2 prev=q.xy/q.w*.5+.5;
  if(q.w<=0.||any(lessThan(prev,vec2(0.)))||any(greaterThan(prev,vec2(1.)))){gl_FragColor=vec4(c,1.);return;}
  vec3 mean=m1/9.,sd=sqrt(max(m2/9.-mean*mean,vec3(0.)));
  vec3 h=clipBox(ycc(catmull(prev)),mean,gamma*sd),now=ycc(c);
  float a=clamp(base+perPixel*length((prev-uv)*size),base,most);
  float wc=a/(1.+now.x),wh=(1.-a)/(1.+h.x);
  gl_FragColor=vec4(max(rgb((now*wc+h*wh)/(wc+wh)),vec3(0.)),1.);
}`,{cur:{value:null},hist:{value:null},depthMap:{value:null},reproj:{value:new T.Matrix4()},size:{value:new T.Vector2()},
  fresh:{value:1},base:{value:blend.base},perPixel:{value:blend.perPixel},most:{value:blend.most},gamma:{value:clamp.gamma},...movers})
const output=pass(`uniform sampler2D src;uniform float amount;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(src,0)-1;
  vec3 c=texelFetch(src,p,0).rgb,e=texelFetch(src,clamp(p+ivec2(1,0),ivec2(0),m),0).rgb,w=texelFetch(src,clamp(p-ivec2(1,0),ivec2(0),m),0).rgb;
  vec3 n=texelFetch(src,clamp(p+ivec2(0,1),ivec2(0),m),0).rgb,s=texelFetch(src,clamp(p-ivec2(0,1),ivec2(0),m),0).rgb;
  // Kept within the five pixels' own range, so a dark wire against the sky gets no light halo.
  vec3 lo=min(c,min(min(e,w),min(n,s))),hi=max(c,max(max(e,w),max(n,s)));
  gl_FragColor=vec4(clamp(c*(1.+4.*amount)-amount*(e+w+n+s),lo,hi),1.);
}`,{src:{value:null},amount:{value:sharpen}})
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,output);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
function run(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(flat,lens)}

// The history (two, read last frame's and write this one's) and, when bloom.js has passes of its own, the picture
// they end in.
let history=[],current=null
const float=()=>!!renderer?.extensions.has('EXT_color_buffer_float')
const picture=(w,h,type,filter)=>new T.WebGLRenderTarget(w,h,{type,depthBuffer:false,minFilter:filter,magFilter:filter,generateMipmaps:false})
function release(){for(const t of [...history,current])t?.dispose();history=[];current=null}
function fit(width,height){
  if(history[0]?.width===width&&history[0]?.height===height)return
  release()
  const type=float()?T.HalfFloatType:T.UnsignedByteType
  history=[picture(width,height,type,T.LinearFilter),picture(width,height,type,T.LinearFilter)]
}
// The picture bloom.js's last pass ends in instead of the screen, for the resolve to read.
export function composite(width,height){
  if(current?.width!==width||current?.height!==height){current?.dispose();current=picture(width,height,T.UnsignedByteType,T.NearestFilter)}
  return current
}

const state={frame:0,reason:'',resets:0,valid:false,mode:'msaa',last:null,jitter:[0,0]}
const curVP=new T.Matrix4(),prevVP=new T.Matrix4(),lastVP=new T.Matrix4(),inverse=new T.Matrix4(),saved=new T.Matrix4(),savedInverse=new T.Matrix4(),dir=new T.Vector3()
let jittered=false
// Before the city is drawn into a width×height picture: false (and the fades' pattern standing still) when TAA is
// off, else the projection nudged and the history judged.
export function begin(width,height){
  const mode=aaMode()
  state.mode=mode
  if(!temporal(mode)){
    dither.value=0;state.valid=false;state.last=null
    if(history.length)release()
    return false
  }
  fit(width,height)
  state.frame++
  camera.updateMatrixWorld()
  curVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  camera.getWorldDirection(dir)
  const now={width,height,level:level(),mode,room:w?.game?'game':p?.room??'',x:camera.position.x,y:camera.position.y,z:camera.position.z,
    dx:dir.x,dy:dir.y,dz:dir.z,t:performance.now()/1000}
  const why=state.valid?reset(state.last,now):'first'
  state.last=now
  if(why){state.reason=why;state.resets++}
  resolver.uniforms.fresh.value=why?1:0
  // Last frame's view-projection × the inverse of this one's: a point of this picture to where it was in the last.
  inverse.copy(curVP).invert();lastVP.copy(prevVP)
  resolver.uniforms.reproj.value.multiplyMatrices(prevVP,inverse)
  prevVP.copy(curVP)
  const [jx,jy]=state.jitter=jitter(state.frame),[nx,ny]=ndc([jx,jy],width,height),e=camera.projectionMatrix.elements
  saved.copy(camera.projectionMatrix);savedInverse.copy(camera.projectionMatrixInverse)
  // The third column times the view depth (-w): moves every point by (nx, ny) on the screen.
  e[8]-=nx;e[9]-=ny
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  jittered=true
  dither.value=ditherFrame(state.frame,true)
  return true
}
// The projection as it was before begin().
export function unjitter(){
  if(!jittered)return
  camera.projectionMatrix.copy(saved);camera.projectionMatrixInverse.copy(savedInverse)
  jittered=false
}
// This frame's picture (colour, its depth) resolved against the history into the next history, then sharpened into
// `to` (null: the screen).
export function resolve(colour,depth,to){
  const [a,b]=history,u=resolver.uniforms
  track(curVP,inverse,lastVP,u.fresh.value>.5)
  u.cur.value=colour;u.depthMap.value=depth;u.hist.value=a.texture;u.size.value.set(a.width,a.height)
  run(resolver,b)
  output.uniforms.src.value=b.texture
  run(output,to)
  history=[b,a]
  state.valid=true
}
// Off for a frame drawn some other way (the plain draw): the next TAA frame starts afresh.
export function idle(){state.valid=false;dither.value=0;if(history.length)release()}

const row=()=>'<p class=aa>Silumine: '+modes.map(m=>'<button data-aa='+m+'>'+labels[m]+'</button>').join(' ')+'</p>'
function mark(){const m=aaMode();for(const b of document.querySelectorAll('[data-aa]'))b.setAttribute('aria-pressed',String(b.dataset.aa===m))}
onSetup(()=>{
  // B1582: the pictures belonged to the graphics the browser took away.
  canvas?.addEventListener('webglcontextrestored',()=>{history=[];current=null;state.valid=false})
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-aa]')
    if(b){choose(b.dataset.aa);w?.toast?.('Silumine: '+labels[aaMode()])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.aa'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({taa:{get mode(){return aaMode()},get choice(){return choice},choose,state,uniforms:resolver.uniforms,output:output.uniforms,
  get targets(){return [...history,current].filter(Boolean).map(t=>[t.width,t.height,t.texture.type])}}})
