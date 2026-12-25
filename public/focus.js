// B1312: depth of field in the phone's camera app ("Hägune taust", snaps.js): the player is sharp, or what was tapped in
// the view, and the rest is blurred by its distance (focus-rules.js). Drawn only while the camera app is open with it
// on, so play costs nothing for it. bloom.js hands over its finished picture (after the TAA) and the depth:
//  1. a 1×1 picture keeps the distance in focus and eases it to the new one: nothing is read back from the card,
//  2. the picture at half size as linear light, each pixel with its own blur; the sharp ones hardly count, so
//     their colour does not run into the blurred background beside them,
//  3. a disc of taps: what is blurred in front spreads over what is behind it, what is sharp spreads over nothing,
//  4. the sharp picture and the blurred one put together at full size.
// The HUD and the phone are HTML over the canvas and untouched.
import {T} from './art.js'
import {lensBlur} from './bloom.js'
import {isWebGPU} from './renderer-rules.js'
import {active as scene} from './cutscene.js'
import {R,TAPS,FAR,eased,pointOf,glsl} from './focus-rules.js'
import {onSetup,testApi,phoneApp,renderer,camera,canvas,G,p} from './game.js'

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const lin='vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}\n'
const enc='vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}\n'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const shared={depthMap:{value:null},clip:{value:new T.Vector2()},lens:{value:null}}
const ring=pass(`uniform sampler2D depthMap,last;uniform vec2 point;uniform float fixedAt,ease;${glsl.ahead}
void main(){
  float to=fixedAt;
  if(to<=0.){
    ivec2 m=textureSize(depthMap,0)-1,c=ivec2(point*vec2(m));
    // The nearest of five close ones, so a thin thing is easy to pick.
    for(int i=0;i<5;i++){ivec2 o=i==0?ivec2(0):i==1?ivec2(3,0):i==2?ivec2(-3,0):i==3?ivec2(0,3):ivec2(0,-3);
      to=max(to,nearness(texelFetch(depthMap,clamp(c+o,ivec2(0),m),0).r));}
  }
  to=max(to,${1/FAR});
  gl_FragColor=vec4(mix(texelFetch(last,ivec2(0),0).r,to,ease),0.,0.,1.);
}`,{...shared,last:{value:null},point:{value:new T.Vector2(.5,.5)},fixedAt:{value:0},ease:{value:1}})
const half=pass(`uniform sampler2D src,depthMap,lens;${glsl.ahead}${glsl.blur}${lin}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)*2,m=textureSize(src,0)-1;float f=texelFetch(lens,ivec2(0),0).r,total=0.,blur=0.;vec3 c=vec3(0.);vec4 four;
  for(int i=0;i<4;i++)four[i]=blurOf(nearness(texelFetch(depthMap,min(p+ivec2(i&1,i>>1),m),0).r),f);
  // On the edge of a thing in front only that thing: its blur and the background's would cancel out to a sharp pixel.
  bool front=min(min(four.x,four.y),min(four.z,four.w))<-.05;
  for(int i=0;i<4;i++){ivec2 q=min(p+ivec2(i&1,i>>1),m);
    float b=four[i],k=front&&b>-.05?0.:abs(b)+.01;
    c+=lin(texelFetch(src,q,0).rgb)*k;blur+=b*k;total+=k;}
  gl_FragColor=vec4(c/total,blur/total);
}`,{...shared,src:{value:null}})
const disc=pass(`uniform sampler2D src;uniform float radius;varying vec2 vUv;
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
  gl_FragColor=vec4(colour,clamp(cover/${TAPS}.,0.,1.));
}`,{src:{value:null},radius:{value:1}})
const join=pass(`uniform sampler2D src,depthMap,lens,soft;uniform float radius;varying vec2 vUv;${glsl.ahead}${glsl.blur}${lin}${enc}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec2 o=.5/vec2(textureSize(soft,0));
  float b=abs(blurOf(nearness(texelFetch(depthMap,p,0).r),texelFetch(lens,ivec2(0),0).r))*radius;
  vec4 s=(texture2D(soft,vUv+o)+texture2D(soft,vUv-o)+texture2D(soft,vUv+vec2(o.x,-o.y))+texture2D(soft,vUv+vec2(-o.x,o.y)))*.25;
  vec3 c=enc(mix(lin(texelFetch(src,p,0).rgb),s.rgb,max(smoothstep(.6,1.8,b),s.a)));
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
let pic=null,small=null,soft=null,rings=[],fresh=true,at=0
function release(){for(const t of [pic,small,soft,...rings])t?.dispose();pic=small=soft=null;rings=[];fresh=true}
const state={on:false,point:null}
export const able=()=>!!renderer?.extensions?.has('EXT_color_buffer_float')&&!isWebGPU(renderer)
const filming=()=>phoneApp.open&&phoneApp.app==='camera'
// Not over a scene of the story, which has a camera and people of its own.
export const blurring=()=>state.on&&filming()&&!scene()
export function choose(on){
  state.on=!!on&&able();state.point=null
  // Its four programs at once, by the press of the button rather than one after another in the pictures.
  if(state.on){const own=renderer.getRenderTarget();for(const m of passes){quad.material=m;renderer.setRenderTarget(null);renderer.compile(flat,eye)}renderer.setRenderTarget(own)}
  return state.on
}
lensBlur.wanted=()=>{const on=blurring();if(!on&&pic)release();return on}
lensBlur.target=(width,height)=>{
  if(pic?.width!==width||pic?.height!==height){
    release();const w=Math.ceil(width/2),h=Math.ceil(height/2)
    pic=target(width,height,T.UnsignedByteType,T.NearestFilter);small=target(w,h,T.HalfFloatType);soft=target(w,h,T.HalfFloatType)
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
lensBlur.apply=(depth,to)=>{
  const now=performance.now(),far=state.point?0:own(),radius=R*pic.height/2
  shared.depthMap.value=depth;shared.clip.value.set(camera.near,camera.far)
  ring.uniforms.last.value=rings[0].texture;ring.uniforms.ease.value=fresh?1:eased((now-at)/1000)
  ring.uniforms.fixedAt.value=far?1/far:0;ring.uniforms.point.value.set(...state.point||[.5,.5])
  // The 1×1 pictures take turns, and lens is read by the later passes only.
  shared.lens.value=null;run(ring,rings[1]);rings.reverse();shared.lens.value=rings[0].texture;fresh=false;at=now
  half.uniforms.src.value=join.uniforms.src.value=pic.texture;run(half,small)
  disc.uniforms.src.value=small.texture;disc.uniforms.radius.value=join.uniforms.radius.value=radius;run(disc,soft)
  join.uniforms.soft.value=soft.texture;run(join,to)
}
// A tap on the view while it is on picks what is sharp, with a ring where it was (phone-play.js would close the phone).
function pick(x,y){
  state.point=pointOf(x,y,canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight)
  const mark=document.createElement('i');mark.className='focus-ring'
  mark.style.left=x+'px';mark.style.top=y+'px';document.body.append(mark)
  mark.onanimationend=()=>mark.remove();setTimeout(()=>mark.remove(),1500)
}
onSetup(()=>{
  phoneApp.onTap=e=>{if(!blurring())return false;pick(e.clientX,e.clientY);return true}
  canvas?.addEventListener('webglcontextrestored',()=>{pic=small=soft=null;rings=[];fresh=true})
})
testApi({lensBlur:{state,choose,pick,able}})
