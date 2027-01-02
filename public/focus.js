// B1312: depth of field in the phone's camera app ("Hägune taust", snaps.js): the player is sharp, or what was tapped in
// the view, and the rest is blurred by its distance (focus-rules.js). Drawn only while the camera app is open with it
// on, so play costs nothing for it. bloom.js hands over its finished picture (after the TAA) and the depth:
//  1. a 1×1 picture keeps the distance in focus and eases it to the new one: nothing is read back from the card,
//  2. the picture at half size as linear light, each pixel with its own blur; the sharp ones hardly count, so
//     their colour does not run into the blurred background beside them,
//  3. a disc of taps: what is blurred in front spreads over what is behind it, what is sharp spreads over nothing,
//  4. the sharp picture and the blurred one put together at full size.
// In a talk (talk-focus.js) it is drawn too, weaker, coming and going softly, and all from the player to the other one is
// sharp. The names and bubbles over people stay sharp: their texts leave a mark in the city's alpha (prims-art.js words).
// The HUD and the phone are HTML over the canvas and untouched.
import {T} from './art.js'
import {lensBlur} from './bloom.js'
import {drawsFloats,isWebGPU} from './renderer-rules.js'
import {active as scene} from './cutscene.js'
import {off} from './precompile.js'
import {lightNow} from './view.js'
import {R,TAPS,FAR,eased,lift,pointOf,glsl} from './focus-rules.js'
import {onSetup,testApi,phoneApp,renderer,camera,canvas,G,p} from './game.js'
import {over} from './screen.js'

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const lin='vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}\n'
const enc='vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}\n'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const city='ivec2 city(ivec2 q){return q*textureSize(depthMap,0)/textureSize(src,0);}\n' // B2447: the depth and the marks are the city's, which the finished picture may be finer than
const shared={depthMap:{value:null},clip:{value:new T.Vector2()},lens:{value:null},marks:{value:null},names:{value:0},amount:{value:1},rise:{value:0}}
const ring=pass(`uniform sampler2D depthMap,last;uniform vec2 point,fixedAt;uniform float ease;${glsl.ahead}
void main(){
  vec2 to=fixedAt;
  if(to.x<=0.){
    ivec2 m=textureSize(depthMap,0)-1,c=ivec2(point*vec2(m));
    // The nearest of five close ones, so a thin thing is easy to pick.
    for(int i=0;i<5;i++){ivec2 o=i==0?ivec2(0):i==1?ivec2(3,0):i==2?ivec2(-3,0):i==3?ivec2(0,3):ivec2(0,-3);
      to=max(to,vec2(nearness(texelFetch(depthMap,clamp(c+o,ivec2(0),m),0).r)));}
  }
  to=max(to,vec2(${1/FAR}));
  gl_FragColor=vec4(mix(texelFetch(last,ivec2(0),0).rg,to,ease),0.,1.);
}`,{...shared,last:{value:null},point:{value:new T.Vector2(.5,.5)},fixedAt:{value:new T.Vector2()},ease:{value:1}})
const half=pass(`uniform sampler2D src,depthMap,lens,marks;uniform float amount,rise,names;${city}${glsl.ahead}${glsl.blur}${lin}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)*2,m=textureSize(src,0)-1;vec2 f=texelFetch(lens,ivec2(0),0).rg;float total=0.,blur=0.;vec3 c=vec3(0.);vec4 four;
  for(int i=0;i<4;i++){ivec2 q=min(p+ivec2(i&1,i>>1),m);four[i]=names>texelFetch(marks,city(q),0).a+.25?0.:amount*blurOf(nearness(texelFetch(depthMap,city(q),0).r),f);}
  // On the edge of a thing in front only that thing: its blur and the background's would cancel out to a sharp pixel.
  bool front=min(min(four.x,four.y),min(four.z,four.w))<-.05;
  for(int i=0;i<4;i++){ivec2 q=min(p+ivec2(i&1,i>>1),m);
    float b=four[i],k=front&&b>-.05?0.:abs(b)+.01;
    // A lamp is at full however bright it is: opened up here and shut after the blur it makes a disc of light, not a grey smear.
    vec3 l=lin(texelFetch(src,q,0).rgb);c+=l/(1.-rise*min(1.,max(l.r,max(l.g,l.b))))*k;blur+=b*k;total+=k;}
  gl_FragColor=vec4(c/total,blur/total);
}`,{...shared,src:{value:null}})
const disc=pass(`uniform sampler2D src;uniform float radius,rise;varying vec2 vUv;
void main(){
  vec2 texel=1./vec2(textureSize(src,0));vec4 c=texture2D(src,vUv);
  vec3 all=c.rgb,front=vec3(0.);float n=1.,spread=0.,cover=0.;
  for(int i=0;i<${TAPS};i++){
    float r=sqrt((float(i)+.5)/${TAPS}.)*radius,a=float(i)*2.39996323;
    vec4 s=textureLod(src,vUv+vec2(cos(a),sin(a))*r*texel,0.);
    float size=abs(s.a)*radius;
    // What is behind this pixel does not spread over it further than the pixel's own blur reaches.
    if(s.a>c.a)size=min(size,abs(c.a)*radius*2.);
    float m=smoothstep(r-.75,r+.75,size);
    all+=mix(all/n,s.rgb,m);n+=1.;
    if(s.a<0.){float k=m*smoothstep(0.,1.5,size);front+=s.rgb*k;spread+=k;cover+=k*min(radius*radius/max(size*size,1.),float(${TAPS}));}
  }
  all/=n;
  float own=smoothstep(.4,1.4,abs(c.a)*radius);
  vec3 colour=spread>0.?mix(front/spread,all,own):all;
  colour/=1.+rise*max(colour.r,max(colour.g,colour.b));
  gl_FragColor=vec4(colour,clamp(cover/${TAPS}.,0.,1.));
}`,{src:{value:null},radius:{value:1},rise:shared.rise})
const join=pass(`uniform sampler2D src,depthMap,lens,soft,marks;uniform float radius,amount,names;varying vec2 vUv;${city}${glsl.ahead}${glsl.blur}${lin}${enc}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec2 o=.5/vec2(textureSize(soft,0));
  // The sharpest of the pixel and its four neighbours: the depth moves with the TAA's nudge while the picture stands, and by the
  // pixel's own the edge of a sharp thing flickered.
  vec2 f=texelFetch(lens,ivec2(0),0).rg;float b=1.;ivec2 m=textureSize(src,0)-1;
  for(int i=0;i<5;i++){ivec2 e=i==0?ivec2(0):i==1?ivec2(1,0):i==2?ivec2(-1,0):i==3?ivec2(0,1):ivec2(0,-1);
    b=min(b,abs(blurOf(nearness(texelFetch(depthMap,city(clamp(p+e,ivec2(0),m)),0).r),f)));}
  b*=amount*radius;
  vec4 s=(texture2D(soft,vUv+o)+texture2D(soft,vUv-o)+texture2D(soft,vUv+vec2(o.x,-o.y))+texture2D(soft,vUv+vec2(-o.x,o.y)))*.25;
  vec3 c=enc(mix(lin(texelFetch(src,p,0).rgb),s.rgb,max(smoothstep(.6,1.8,b),s.a)*smoothstep(.5,1.,texelFetch(marks,city(p),0).a+1.-names)));
  // A blurred sky has no grain left to hide the steps between its colours.
  gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);
}`,{...shared,src:{value:null},soft:{value:null},radius:{value:1}})
const passes=[ring,half,disc,join]
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,ring);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
function run(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(flat,eye)}

const target=(w,h,type,filter=T.LinearFilter)=>new T.WebGLRenderTarget(w,h,{type,depthBuffer:false,minFilter:filter,magFilter:filter,generateMipmaps:false})
let pic=null,small=null,wide=null,rings=[],fresh=true,at=0
function release(){for(const t of [pic,small,wide,...rings])t?.dispose();pic=small=wide=null;rings=[];fresh=true}
const state={on:false,point:null}
export const able=()=>drawsFloats(renderer)
const filming=()=>phoneApp.open&&phoneApp.app==='camera'
// Not over a scene of the story, which has a camera and people of its own.
export const blurring=()=>state.on&&filming()&&!scene()
// B1312: in a talk (talk-focus.js): how strongly, and from where to where all is sharp (m).
export const soft={amount:0,near:1,far:1}
// Its four programs at once: those of the passes in between for a picture, the last one for the screen as well.
export function prepare(){
  const make=m=>{quad.material=m;renderer.compile(flat,eye)},own=renderer.getRenderTarget()
  if(!isWebGPU(renderer))off(()=>{for(const m of passes)make(m)})
  renderer.setRenderTarget(null)
  try{
    make(join)
    // Each is drawn once too, into a few pixels: the driver finishes a program with its first drawing (some 50 ms in all).
    const tiny=[T.FloatType,T.HalfFloatType,T.HalfFloatType,T.UnsignedByteType].map(type=>target(4,4,type))
    passes.forEach((m,i)=>{if(isWebGPU(renderer)){renderer.setRenderTarget(tiny[i]);make(m)}else run(m,tiny[i])})
    for(const t of tiny)t.dispose()
  }finally{renderer.setRenderTarget(own)}
}
export function choose(on){
  state.on=!!on&&able();state.point=null
  if(state.on)prepare() // by the press of the button rather than one after another in the pictures
  return state.on
}
lensBlur.wanted=()=>{const on=blurring()||soft.amount>0;if(!on&&pic)release();return on}
lensBlur.target=(width,height)=>{
  if(pic?.width!==width||pic?.height!==height){
    release();const w=Math.ceil(width/2),h=Math.ceil(height/2)
    pic=target(width,height,T.UnsignedByteType,T.NearestFilter);small=target(w,h,T.HalfFloatType);wide=target(w,h,T.HalfFloatType)
    rings=[0,1].map(()=>target(1,1,T.FloatType,T.NearestFilter))
  }
  return pic
}
// The player's own distance along the view, to the chest; 0 when they are not in the picture.
const me=new T.Vector3()
function own(){
  if(G.actors?.get('me')?.visible===false)return 0
  me.set(p.x,p.y+1.2,p.z).applyMatrix4(camera.matrixWorldInverse)
  return me.z<-.3?-me.z:0
}
lensBlur.apply=(depth,to,city)=>{
  const now=performance.now(),photo=blurring(),far=!photo?soft.far:state.point?0:own(),radius=R*pic.height/2
  shared.depthMap.value=depth;shared.clip.value.set(camera.near,camera.far)
  ring.uniforms.last.value=rings[0].texture;ring.uniforms.ease.value=fresh?1:eased((now-at)/1000)
  shared.amount.value=photo?1:soft.amount;shared.marks.value=city;shared.names.value=photo?0:1;shared.rise.value=lift(lightNow.room?0:lightNow.day)
  ring.uniforms.fixedAt.value.set(far?1/far:0,far?1/(photo?far:soft.near):0);ring.uniforms.point.value.set(...state.point||[.5,.5])
  // The 1×1 pictures take turns, and lens is read by the later passes only.
  shared.lens.value=null;run(ring,rings[1]);rings.reverse();shared.lens.value=rings[0].texture;fresh=false;at=now
  half.uniforms.src.value=join.uniforms.src.value=pic.texture;run(half,small)
  disc.uniforms.src.value=small.texture;disc.uniforms.radius.value=join.uniforms.radius.value=radius;run(disc,wide)
  join.uniforms.soft.value=wide.texture;run(join,to)
}
// A tap on the view while it is on picks what is sharp, with a ring where it was (phone-play.js would close the phone).
function pick(x,y){
  state.point=pointOf(x,y,canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight)
  const mark=document.createElement('i');mark.className='focus-ring'
  mark.style.left=x+'px';mark.style.top=y+'px';over(mark)
  mark.onanimationend=()=>mark.remove();setTimeout(()=>mark.remove(),1500)
}
onSetup(()=>{
  phoneApp.onTap=e=>{if(!blurring())return false;pick(e.clientX,e.clientY);return true}
  canvas?.addEventListener('webglcontextrestored',()=>{pic=small=wide=null;rings=[];fresh=true})
})
testApi({lensBlur:{state,choose,pick,able,get targets(){return [pic,small,wide].filter(Boolean).map(t=>[t.width,t.height,t.texture.type])}}})
