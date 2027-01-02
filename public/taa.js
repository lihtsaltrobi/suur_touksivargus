// B1315: temporal anti-aliasing (taa-rules.js), a row in the settings (H): Silumine — MSAA, TAA, TAA + MSAA.
// Kept in this browser; without a choice it is TAA, and MSAA on the low graphics setting (quality.js level 2 and up).
// bloom.js owns the frame; with TAA on it always draws the city into its own picture, with a depth texture, and:
//  1. begin(): before the city is drawn, the camera's projection is nudged by this frame's sub-pixel offset (Halton
//     2,3) and the screen-door fades' pattern turned (fade-art.js dither); unjitter() puts the projection back once
//     the city and its occlusion (ao.js, which reads the same depth) are drawn, so nothing else sees the nudge.
//  2. resolve(): for each pixel its point (from the depth, the nearest of the 3×3 so an edge keeps its own) is
//     carried to where the camera saw it last frame (one matrix: last view-projection × this one's inverse, made in
//     double precision on the processor; B1792: a near vehicle's or player's with it, taa-movers.js), the history read there (Catmull-Rom, so it stays sharp), clipped into the
//     colours of the pixel's 3×3 neighbours now (YCoCg mean ± gamma σ), so a moving car leaves no ghost, and blended
//     with this frame (luminance-weighted, more of this frame the further the history moved). Into a half-float
//     picture, the next frame's history.
//     B1318: in its alpha each pixel keeps what each of the jitter's offsets showed it and how calm it is (taa-rules.js
//     steady): while nothing changes, this frame's share falls from a tenth to under a hundredth and nothing shimmers.
//  3. a light sharpening of it, kept within each pixel's neighbours (no halos), onto the screen (or the target bloom.js was asked to end in).
// The history is thrown away on a new size, graphics setting, mode, room, a gap in the frames or a camera that leapt
// (taa-rules.js reset). The HUD is HTML over the canvas and untouched.
import {modes,labels,known,active,storeKey,temporal,samplesFor,jitter,ndc,ditherFrame,blend,steady,SAMPLES,clamp,sharpen,reset,finer,upscale,mip,larger} from './taa-rules.js'
import {setting} from './settings-list.js' // B2040
import {T} from './art.js'
import {drawsFloats,isWebGPU} from './renderer-rules.js'
import {MOVERS,LIGHT} from './taa-movers-rules.js'
import {uniforms as movers,track} from './taa-movers.js'
import {level,zoom,screenful} from './quality.js'
import {dither} from './fade-art.js'
import {falls,jump} from './weather-paint.js' // B2432
import {onSetup,testApi,renderer,camera,canvas,w,p} from './game.js'

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
// B1674: under WebGPU another number of samples is another pipeline for everything in the picture: 0.3 to 8 s of standstill in
// the middle of play, just when it was slow enough for a lower tier. There it is one on every tier; only the row changes it. B2447: the
// temporal one: it had stayed as the page began, so a phone that started on a low tier kept the plain one, stepped and stretched, for good.
export const aaMode=()=>choice||!isWebGPU(renderer)?active(choice,level()):'taa'
export const taaOn=()=>temporal(aaMode())
// The samples of bloom.js's picture of the city: none with TAA alone.
export const aaSamples=()=>samplesFor(aaMode())
export function choose(m){
  choice=known(m)
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
  window.onresize?.() // B2447: another picture's size with it
}
// B2447: how many pixels the canvas has for each of the page's when the city is drawn with `ratio` of them: main.js sizes it so.
export const shown=ratio=>ratio*(zoom.by=finer(ratio,screenful(),taaOn()))

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const resolver=pass(`uniform sampler2D cur,hist,depthMap;uniform mat4 reproj,toLocal[${MOVERS.most}],toPrev[${MOVERS.most}];uniform vec4 hull[${MOVERS.most}];uniform int movers;uniform float farthest,falls,jump;uniform vec2 size,small,nudge,signs;uniform float fresh,perPixel,most,still,moving,gamma,keep;uniform vec4 shares;uniform uint turn,third,lit;uniform int frame;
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
// B1318: a pixel's memory in the history's alpha (taa-rules.js recall, calmer, pack).
float pack(uint seen,uint calm){return unpackHalf2x16(calm*${steady.seen}u+seen+0x400u).x;}
void main(){
  // B2447: i: the picture's pixel nearest to this one of the history, which may be finer (taa-rules.js finer, nearest, tells).
  ivec2 p=ivec2(gl_FragCoord.xy),hi=ivec2(size)-1,low=ivec2(small)-1;float k=size.x/small.x;
  vec2 spot=(vec2(p)+.5)/size*small;bool fine=k>1.;ivec2 i=fine?clamp(ivec2(floor(spot+nudge)),ivec2(0),low):p;
  vec4 whole=texelFetch(cur,i,0);vec3 c=whole.rgb;
  // Without a history the picture is spread evenly.
  vec3 even=fine?textureLod(cur,(spot+nudge)/small,0.).rgb:c;
  if(fresh>.5){gl_FragColor=vec4(even,pack(0u,0u));return;}
  vec3 m1=vec3(0.),m2=vec3(0.);float near=1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 q=clamp(i+ivec2(x,y),ivec2(0),low);
    vec3 s=ycc(texelFetch(cur,q,0).rgb);m1+=s;m2+=s*s;
    // B1319: of all nine, as the colours: with the corners left out, the sky a wire had just left kept a dot of it.
    near=min(near,texelFetch(depthMap,q,0).x);
  }
  vec2 uv=(vec2(p)+.5)/size;float calmest=still;bool beam=false;
  vec4 at=vec4(uv*2.-1.,near*2.-1.,1.),q=reproj*at;
  // B1792: a point of a near vehicle or player, or of the signs over it, comes from where that was (taa-movers.js).
  if(near<farthest)for(int i=0;i<movers;i++){
    vec4 l=toLocal[i]*at;l/=l.w;vec4 b=hull[i];vec2 off=abs(l.xz);
    if((lit>>uint(i)&1u)==1u&&off.x<=${LIGHT.half.toFixed(1)}&&l.y>=${LIGHT.low.toFixed(1)}&&l.y<=${LIGHT.high.toFixed(1)}&&l.z>=${(-LIGHT.front).toFixed(1)}&&l.z<=${LIGHT.back.toFixed(1)})beam=true; // B2410: taa-movers-rules.js inLight
    if(l.y>=b.y&&(l.y<=b.w?off.x<=b.x&&off.y<=b.z:l.y<=signs.y&&max(off.x,off.y)<=signs.x)){q=toPrev[i]*l;calmest=${blend.shaking};break;}
  }
  vec2 prev=q.xy/q.w*.5+.5;
  if(q.w<=0.||any(lessThan(prev,vec2(0.)))||any(greaterThan(prev,vec2(1.)))){gl_FragColor=vec4(even,pack(0u,0u));return;}
  vec3 mean=m1/9.,sd=sqrt(max(m2/9.-mean*mean,vec3(0.))),old=ycc(catmull(prev)),now=ycc(c);
  // Pulled into the neighbours' box, which holds the pixel's own colour too (taa-rules.js clip).
  vec3 h=clamp(old,min(mean-gamma*sd,now),max(mean+gamma*sd,now));
  float moved=length((prev-uv)*size),a=shares.x;uint seen=0u,calm=0u;
  if(keep>.5){
    uint m=max(packHalf2x16(vec2(texelFetch(hist,clamp(ivec2(prev*size),ivec2(0),hi),0).a,0.)),0x400u)-0x400u;
    // Only of what stays where it is: a memory carried along with a wire told the sky it uncovers that dark was right.
    if(moved<calmest){seen=m%${steady.seen}u;calm=m/${steady.seen}u;}
    float d=now.x-old.x;uint was=(seen/third)%3u,side=d>${steady.least}?1u:d<-${steady.least}?2u:0u;
    seen=seen+side*third-was*third;
    bool one=side>0u&&seen==side*${(steady.seen-1)/2}u,known=side>0u&&side==was&&!one,surprise=one||abs(d)>${steady.surprise}&&side!=was;
    bool cut=!known&&distance(h,old)>${steady.surprise};
    if(known&&calm>=${steady.trust}u&&!beam)h=old;
    if(cut||surprise&&abs(d)>${steady.large})calm=0u;else if(surprise)calm=max(calm,1u)-1u;else if((uint(int(64.*fract(52.982*fract(dot(vec2(p),vec2(.06711056,.00583715)))))+frame)&(${SAMPLES}u<<calm)-1u)==0u)calm=min(calm+1u,${steady.calm}u);
    a=max(surprise?shares.x:shares[calm],moving*min(1.,moved/still));
  }
  a=min(a+perPixel*moved,most);
  if(fine){vec2 o=(vec2(i)+.5-nudge-spot)*k;a*=min(1.6,${upscale.mean.toFixed(1)}*exp(-${upscale.near.toFixed(2)}*dot(o,o)));}
  // B2432: rain and snow are where they are for one picture (weather-paint.js falls): what they cover is this picture's. Not the names' middles.
  if(falls>.5&&whole.a<.97){float m=1.-whole.a;a=max(a,min(.85,2.5*m)*(1.-smoothstep(.8,1.,m)));seen=0u;calm=0u;}
  // B2432: in a flash of lightning the whole picture is another from one frame to the next (thunder.js): the last one's share left dark dots along every edge.
  if(jump>0.){a=max(a,.92*jump);seen=0u;calm=0u;}
  float wc=a/(1.+now.x),wh=(1.-a)/(1.+h.x);
  vec3 o=max(rgb((now*wc+h*wh)/(wc+wh)),vec3(0.));
  // The half floats' steps (1/2048 of the value) are wider than what a small share adds: rounded up or down by chance.
  if(keep>.5)o+=(fract(52.982*fract(dot(floor(gl_FragCoord.xy)+5.588*float(turn),vec2(.06711056,.00583715))))-.5)*exp2(floor(log2(max(o,vec3(1e-4))))-10.);
  gl_FragColor=vec4(max(o,vec3(0.)),pack(seen,calm));
}`,{cur:{value:null},hist:{value:null},depthMap:{value:null},reproj:{value:new T.Matrix4()},size:{value:new T.Vector2()},small:{value:new T.Vector2()},nudge:{value:new T.Vector2()},
  fresh:{value:1},shares:{value:new T.Vector4(...blend.shares)},perPixel:{value:blend.perPixel},most:{value:blend.most},still:{value:blend.still},moving:{value:blend.moving},keep:{value:0},turn:{value:0},third:{value:1},frame:{value:0},jump,falls,gamma:{value:clamp.gamma},...movers})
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

// B1982: its passes, the last of them the one that ends on the screen (bloom.js makes them ahead).
export const passes=()=>taaOn()?[resolver,output]:[]
// The history (two, read last frame's and write this one's) and, when bloom.js has passes of its own, the picture
// they end in.
let history=[],current=null
const float=()=>drawsFloats(renderer)
const picture=(w,h,type,filter)=>new T.WebGLRenderTarget(w,h,{type,depthBuffer:false,minFilter:filter,magFilter:filter,generateMipmaps:false})
function release(){for(const t of [...history,current])t?.dispose();history=[];current=null}
function fit(width,height){
  if(history[0]?.width===width&&history[0]?.height===height)return
  release()
  const type=float()?T.HalfFloatType:T.UnsignedByteType
  resolver.uniforms.keep.value=float()?1:0 // the pixels' memory needs the half float's 16 bits
  history=[picture(width,height,type,T.LinearFilter),picture(width,height,type,T.LinearFilter)]
}
// The picture bloom.js's last pass ends in instead of the screen, for the resolve to read.
export function composite(width,height){
  if(current?.width!==width||current?.height!==height){current?.dispose();current=picture(width,height,T.UnsignedByteType,T.LinearFilter)}
  return current
}

const state={frame:0,reason:'',resets:0,valid:false,mode:'msaa',last:null,jitter:[0,0]}
const curVP=new T.Matrix4(),prevVP=new T.Matrix4(),lastVP=new T.Matrix4(),inverse=new T.Matrix4(),saved=new T.Matrix4(),savedInverse=new T.Matrix4(),nudged=new T.Matrix4(),dir=new T.Vector3()
let jittered=false
// Before the city is drawn into a width×height picture (B2447: wide×tall: the history's and the screen's own): false (and the fades' pattern standing still) when TAA is
// off, else the projection nudged and the history judged.
export function begin(width,height,wide=width,tall=height){
  const mode=aaMode()
  state.mode=mode
  if(!temporal(mode)){
    dither.value=mip.by=0;state.valid=false;state.last=null
    if(history.length)release()
    return false
  }
  mip.by=larger(wide/width)
  fit(wide,tall);resolver.uniforms.small.value.set(width,height)
  state.frame++
  camera.updateMatrixWorld()
  curVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(renderer.glDepth)curVP.premultiply(renderer.glDepth) // B1676: WebGPU: the resolve counts in GLSL's depth
  camera.getWorldDirection(dir)
  const now={width:wide,height:tall,level:level(),mode,room:w?.game?'game':p?.room??'',x:camera.position.x,y:camera.position.y,z:camera.position.z,
    dx:dir.x,dy:dir.y,dz:dir.z,t:performance.now()/1000}
  const why=state.valid?reset(state.last,now):'first'
  state.last=now
  if(why){state.reason=why;state.resets++}
  resolver.uniforms.fresh.value=why?1:0
  // Last frame's view-projection × the inverse of this one's: a point of this picture to where it was in the last.
  inverse.copy(curVP).invert();lastVP.copy(prevVP)
  resolver.uniforms.reproj.value.multiplyMatrices(prevVP,inverse)
  prevVP.copy(curVP)
  resolver.uniforms.turn.value=state.frame%SAMPLES;resolver.uniforms.frame.value=state.frame%4096;resolver.uniforms.third.value=3**(state.frame%SAMPLES)
  const [jx,jy]=state.jitter=jitter(state.frame),[nx,ny]=ndc([jx,jy],width,height),e=camera.projectionMatrix.elements
  resolver.uniforms.nudge.value.set(jx,jy)
  saved.copy(camera.projectionMatrix);savedInverse.copy(camera.projectionMatrixInverse)
  // The third column times the view depth (-w): moves every point by (nx, ny) on the screen.
  e[8]-=nx;e[9]-=ny
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();nudged.copy(camera.projectionMatrix)
  jittered=true
  dither.value=ditherFrame(state.frame,true)
  return true
}
// B1982: the rest of a picture drawn in pieces (slices.js): the projection nudged as begin() did for its first one.
export function again(){
  if(!history.length)return false
  saved.copy(camera.projectionMatrix);savedInverse.copy(camera.projectionMatrixInverse)
  camera.projectionMatrix.copy(nudged);camera.projectionMatrixInverse.copy(nudged).invert()
  return jittered=true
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
export function idle(){state.valid=false;dither.value=mip.by=0;if(history.length)release()}

onSetup(()=>{
  // B1582: the pictures belonged to the graphics the browser took away.
  canvas?.addEventListener('webglcontextrestored',()=>{history=[];current=null;state.valid=false})
})
setting({id:'aa',tab:'graafika',order:30,name:'Silumine',help:'Teeb servad siledaks. TAA on liikumises kõige rahulikum, MSAA kõige teravam.',
  items:modes.map(m=>[m,labels[m]]),now:()=>aaMode(),pick:choose,reset:()=>choose(null)})
testApi({taa:{get mode(){return aaMode()},get choice(){return choice},choose,state,uniforms:resolver.uniforms,output:output.uniforms,
  get pictures(){return {history,current}},get targets(){return [...history,current].filter(Boolean).map(t=>[t.width,t.height,t.texture.type])}}})
