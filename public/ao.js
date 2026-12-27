// B1213 + B1214: ambient occlusion in screen space (ao-rules.js), a row in the Controls panel (H): Väljas, Mõõdukas,
// Tugev. Kept in this browser; without a choice it is Mõõdukas, and off on the low graphics setting (quality.js level 2
// and up), where the contact shadows' cheap pads (contact.js) stay as they are. Works with the bloom on or off: when
// either is on, bloom.js draws the city into its own picture; with both off the city goes straight to the screen.
// On, per frame:
//  1. bloom.js's picture of the city keeps its depth (a depth texture on the 4× multisampled target, resolved by
//     three.js with the colour), so there is no second pass over the scene.
//  2. at half size, for each pixel: its place and normal from the depth (the normal from the nearer neighbour on each
//     side, so edges keep theirs), then GTAO-style horizons (Jimenez et al. 2016, as in Intel's XeGTAO): 2 or 3
//     directions round the pixel, 4 or 5 depth taps along each side, how far up the surroundings rise within the
//     radius (1 or 1.4 m), with XeGTAO's soft falloff, and the cosine-weighted share of the sky left open. The
//     directions and tap spacing turn with a fixed 4×4 pattern per pixel, never with time, so nothing shimmers.
//     It fades out from 100 to 150 m. Only the sky's share of the light there is darkened (ao-rules.js share): the
//     normal against the hemisphere light and the sun, the sun's own shadow map deciding whether the sun reaches it.
//  3. a 4×4 blur at half size that takes only neighbours at about the same depth (bilateral), removing the pattern,
//  4. bloom.js's last pass picks it up for each full pixel from the four nearest half-size ones, weighted by how
//     near they are in depth, and multiplies the picture by it, less where a light the pass cannot see shows
//     (ao-rules.js shield: a channel near full, or at night much brighter than a wall lit by the night sky).
// Needs float colour targets (EXT_color_buffer_float, as on all WebGL2 desktops); without them it stays off.
import {modes,labels,known,active,storeKey,look,far,falloff,most,least,half,shield,glow,edge,bias,low,lum,DEPTH,sunny} from './ao-rules.js'
import {T} from './art.js'
import {drawsFloats} from './renderer-rules.js'
import {level} from './quality.js'
import {lightNow} from './view.js'
import {farthest} from './csm.js'
import {nearLights,roomBox} from './near-light.js'
import {onSetup,testApi,renderer,scene,camera,canvas,w} from './game.js'

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
const able=()=>drawsFloats(renderer)
export const aoMode=()=>able()?active(choice,level()):'off'
export function choose(m){
  choice=known(m)
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
  mark()
}

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
// Depth (0..1) to the distance along the view (positive metres), for a perspective camera.
const depthGlsl='uniform vec2 clip;\nfloat ahead(float d){return clip.x*clip.y/(clip.y-(clip.y-clip.x)*d);}\n'
// 2: the horizons. proj: P00, P11, P02, P12 of the projection; full: the depth's size; size: the half-size picture's.
const horizons=(slices,steps)=>`#define SLICES ${slices}
#define STEPS ${steps}
#define HALF_PI 1.5707963
uniform sampler2D depthMap;uniform vec4 proj;uniform vec2 full,size;
uniform float radius,fmul,fadd,intensity,power,fadeFrom,fadeTo,mostPx,leastPx,raw;
uniform mat4 camWorld,shadowMatrix;uniform sampler2DShadow sunShadow;uniform vec3 sunWay,light;uniform float shadowOn,shadowBias;
uniform mat4 farMatrix;uniform sampler2DShadow farShadow;uniform float farOn,farBias;
${depthGlsl}
${roomBox}
// Whether the sun reaches a point by its farthest map; outside it, yes.
float farLit(vec3 at){
  vec4 c=farMatrix*vec4(at,1.);c.xyz/=c.w;c.z+=farBias;
  return all(greaterThanEqual(c.xy,vec2(0.)))&&all(lessThanEqual(c.xy,vec2(1.)))&&c.z<=1.?textureLod(farShadow,c.xyz,0.):1.;
}
// B1769: how open the shade is at a point with the normal n (ao-rules.js DEPTH), farOn: how strongly.
float openShade(vec3 at,vec3 n,float turn,float dist){
  float k=farOn*(1.-smoothstep(${DEPTH.fade.map(v=>v.toFixed(1)).join(',')},dist));
  if(k<=0.)return 1.;
  vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);
  float sum=0.;
  for(int i=0;i<${DEPTH.taps};i++){
    float f=(float(i)+turn)/${DEPTH.taps.toFixed(1)},a=(float(i)+turn)*2.399963+turn*6.2831853,r=mix(${DEPTH.near.toFixed(1)},${DEPTH.wide.toFixed(1)},f);
    sum+=farLit(at+(n*.55+(t*cos(a)+b*sin(a))*.83)*r);
  }
  return mix(1.,mix(${DEPTH.deep.toFixed(3)},${DEPTH.open.toFixed(3)},sum/${DEPTH.taps.toFixed(1)}),k);
}
// The sky's share of the diffuse light here (ao-rules.js share): light = sky, ground, sun (luminance × intensity).
float sunLit=1.;
float skyShare(vec3 at,vec3 n){
  float lit=1.;bool held=false;
  if(shadowOn>.5){
    vec4 c=shadowMatrix*vec4(at+n*.08,1.);c.xyz/=c.w;c.z+=shadowBias;
    if(all(greaterThanEqual(c.xy,vec2(0.)))&&all(lessThanEqual(c.xy,vec2(1.)))&&c.z<=1.){lit=textureLod(sunShadow,c.xyz,0.);held=true;}
  }
  if(!held&&farOn>0.)lit=farLit(at+n*.3);
  sunLit=lit*smoothstep(0.,.15,dot(n,sunWay));
  float a=max(0.,mix(light.y,light.x,.5+.5*n.y)),d=light.z*max(dot(n,sunWay),0.)*lit;
  return a+d>0.?a/(a+d):1.;
}
ivec2 cell(vec2 h){return clamp(ivec2(floor(h))*2,ivec2(0),ivec2(full)-1);}
vec3 place(vec2 h){ivec2 q=cell(h);float z=ahead(texelFetch(depthMap,q,0).x);vec2 n=(vec2(q)+.5)/full*2.-1.;return vec3((n+proj.zw)*z/proj.xy,-z);}
float inside(vec2 h){return step(0.,h.x)*step(0.,h.y)*step(h.x,size.x)*step(h.y,size.y);}
const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bayer(ivec2 p){p&=3;return (float(B[p.y*4+p.x])+.5)/16.;}
void main(){
  vec2 h=floor(gl_FragCoord.xy)+.5;
  float d=texelFetch(depthMap,cell(h),0).x;
  if(d>=1.){gl_FragColor=vec4(1.,1e4,0.,1.);return;}
  vec3 P=place(h);float dist=-P.z;
  float fade=1.-smoothstep(fadeFrom,fadeTo,dist);
  float rpx=radius*proj.y*size.y*.5/dist;
  bool corners=fade>0.&&rpx>=leastPx;
  if(!corners&&(farOn<=0.||dist>=${DEPTH.fade[1].toFixed(1)})){gl_FragColor=vec4(1.,dist,0.,1.);return;}
  rpx=min(rpx,mostPx);
  vec3 l=place(h-vec2(1.,0.)),r=place(h+vec2(1.,0.)),b=place(h-vec2(0.,1.)),t=place(h+vec2(0.,1.));
  // The nearer neighbour on each axis (one off the picture never counts), so the normal does not leap across an edge.
  float far=1e9;
  vec3 dx=abs(P.z-l.z)+far*(1.-inside(h-vec2(1.,0.)))<abs(r.z-P.z)+far*(1.-inside(h+vec2(1.,0.)))?P-l:r-P;
  vec3 dy=abs(P.z-b.z)+far*(1.-inside(h-vec2(0.,1.)))<abs(t.z-P.z)+far*(1.-inside(h+vec2(0.,1.)))?P-b:t-P;
  vec3 N=normalize(cross(dx,dy)),V=normalize(-P);
  ivec2 px=ivec2(gl_FragCoord.xy);
  float turn=bayer(px),jitter=bayer(px.yx+ivec2(1,2));
  float minS=1.3/rpx,vis=0.;
  if(corners)for(int s=0;s<SLICES;s++){
    float phi=(float(s)+turn)*3.14159265/float(SLICES);
    vec2 omega=vec2(cos(phi),sin(phi));
    vec3 dir=vec3(omega,0.),ortho=dir-dot(dir,V)*V,axis=normalize(cross(ortho,V)),pn=N-axis*dot(N,axis);
    float pl=length(pn),cn=clamp(dot(pn,V)/max(pl,1e-4),0.,1.),n=sign(dot(ortho,pn))*acos(cn);
    float low0=cos(n+HALF_PI),low1=cos(n-HALF_PI),c0=low0,c1=low1;
    for(int k=0;k<STEPS;k++){
      float f=(float(k)+jitter)/float(STEPS);f=f*f+minS;
      vec2 o=f*rpx*omega;
      vec3 a=place(h+o)-P,e=place(h-o)-P;
      float la=length(a),le=length(e);
      // Off the picture there is nothing known: no occlusion (not the edge pixel repeated).
      // Nor does a step lower than a kerb's edge (painted lines, decals, kerb-height noise): only what rises clear
      // of the pixel's own plane.
      float ia=inside(h+o)*smoothstep(${low[0]},${low[1]},dot(a,N)),ie=inside(h-o)*smoothstep(${low[0]},${low[1]},dot(e,N));
      float ca=mix(low0,dot(a,V)/max(la,1e-4)-${bias},ia*clamp(la*fmul+fadd,0.,1.));
      float ce=mix(low1,dot(e,V)/max(le,1e-4)-${bias},ie*clamp(le*fmul+fadd,0.,1.));
      c0=max(c0,ca);c1=max(c1,ce);
    }
    pl=mix(pl,1.,.05);
    float h0=-acos(clamp(c1,-1.,1.)),h1=acos(clamp(c0,-1.,1.));
    h0=n+clamp(h0-n,-HALF_PI,HALF_PI);h1=n+clamp(h1-n,-HALF_PI,HALF_PI);
    float sn=sin(n);
    vis+=pl*((cn+2.*h0*sn-cos(2.*h0-n))+(cn+2.*h1*sn-cos(2.*h1-n)))*.25;
  }
  vis=clamp(vis/float(SLICES),0.,1.);
  float dark=corners?clamp(intensity*fade,0.,1.)*(1.-pow(vis,power)):0.;
  vec3 at=(camWorld*vec4(P,1.)).xyz,n=normalize(mat3(camWorld)*N);
  float box=roomAt(at),sky=mix(skyShare(at,n),1.,box); // B1222: a room's light is all its own
  // Only the shade: what the sun reaches keeps its light.
  float kept=(1.-dark)*mix(openShade(at,n,turn,dist),1.,max(sunLit,box));
  gl_FragColor=vec4(raw>1.5?sky:raw>.5?kept/${DEPTH.open.toFixed(3)}:mix(1.,kept,sky),dist,0.,1.);
}`
// 3: the blur, 4×4 (the pattern's size), only over neighbours on about the same surface: their depth is compared with
// the depth the pixel's own slope predicts there, so a road seen at a grazing angle far off is still blurred evenly.
const blurShader=`uniform sampler2D aoMap;uniform vec2 edge;
float at(ivec2 q,ivec2 m){return texelFetch(aoMap,clamp(q,ivec2(0),m),0).y;}
// The smaller of the two one-sided slopes, so the slope does not leap across an edge.
float slope(float c,float a,float b){return abs(c-a)<abs(b-c)?c-a:b-c;}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(aoMap,0)-1;
  vec2 c=texelFetch(aoMap,p,0).xy;float sum=0.,wsum=0.;
  vec2 g=vec2(slope(c.y,at(p-ivec2(1,0),m),at(p+ivec2(1,0),m)),slope(c.y,at(p-ivec2(0,1),m),at(p+ivec2(0,1),m)));
  for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){
    vec2 s=texelFetch(aoMap,clamp(p+ivec2(x,y),ivec2(0),m),0).xy;
    float z=c.y+dot(g,vec2(x,y));
    float k=max(0.,1.-abs(s.y-z)/(edge.x*c.y+edge.y));sum+=s.x*k;wsum+=k;
  }
  gl_FragColor=vec4(sum/max(wsum,1e-4),c.y,0.,1.);
}`
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const shared={depthMap:{value:null},clip:{value:new T.Vector2()}}
const programs={}
const program=mode=>programs[mode]||=(()=>{
  const l=look(mode)
  return pass(horizons(l.slices,l.steps),{...shared,proj:{value:new T.Vector4()},full:{value:new T.Vector2()},size:{value:new T.Vector2()},
    radius:{value:1},fmul:{value:0},fadd:{value:0},intensity:{value:1},power:{value:1},fadeFrom:{value:far.from},fadeTo:{value:far.to},
    mostPx:{value:most},leastPx:{value:least},raw:{value:0},camWorld:{value:camera.matrixWorld},shadowMatrix:{value:new T.Matrix4()},
    sunShadow:{value:null},sunWay:{value:new T.Vector3(0,1,0)},light:{value:new T.Vector3(1,1,0)},shadowOn:{value:0},shadowBias:{value:0},
    farMatrix:{value:new T.Matrix4()},farShadow:{value:null},farOn:{value:0},farBias:{value:0},nearLights})
})()
// A shadow sampler with no map bound fails the whole draw, and the last picture's shading would stay: this stands in.
const empty=new T.DepthTexture(1,1);empty.compareFunction=T.LessEqualCompare;empty.needsUpdate=true
const blur=pass(blurShader,{aoMap:{value:null},edge:{value:new T.Vector2(edge.share,edge.metres)}})

// 4: for bloom.js's last pass: aoAt(uv, screen colour) is the factor the linear colour is multiplied by.
export const uniforms={...shared,aoMap:{value:null},aoOn:{value:0},aoView:{value:0},aoSize:{value:new T.Vector2(1,1)},
  aoEdge:{value:new T.Vector2(edge.share,edge.metres)},aoShield:{value:new T.Vector3()}}
export const glsl=`uniform sampler2D depthMap,aoMap;uniform float aoOn,aoView;uniform vec2 aoSize,aoEdge;uniform vec3 aoShield;
${depthGlsl}
float aoRaw(vec2 uv){
  float d=texture2D(depthMap,uv).x;
  if(d>=1.)return 1.;
  float z=ahead(d);
  vec2 hp=uv*aoSize-.5,f=fract(hp);ivec2 b=ivec2(floor(hp)),m=ivec2(aoSize)-1;
  float sum=0.,wsum=0.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){
    vec2 s=texelFetch(aoMap,clamp(b+ivec2(i,j),ivec2(0),m),0).xy;
    float k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*(1e-3+max(0.,1.-abs(s.y-z)/(aoEdge.x*z+aoEdge.y)));
    sum+=s.x*k;wsum+=k;
  }
  return sum/max(wsum,1e-6);
}
vec3 aoAt(vec2 uv,vec3 c){
  float y=dot(c,vec3(.2126,.7152,.0722)),hi=max(c.r,max(c.g,c.b));
  float keep=max(aoShield.z*smoothstep(aoShield.x,aoShield.y,y),smoothstep(${glow[0]},${glow[1]},hi));
  float k=1.-(1.-aoRaw(uv))*(1.-keep);
  // B1769: dark shade a little cooler, open shade a little warmer.
  return vec3(k,mix(k,1.,${(DEPTH.cool/3).toFixed(3)}),mix(k,1.,${DEPTH.cool.toFixed(3)}));
}
`

const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,blur);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad);flat.onePass=true // webgpu-lean.js
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
let raw=null,soft=null
const target=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
function release(){raw?.dispose();soft?.dispose();raw=soft=null}
function run(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(flat,lens)}
const state={mode:'off',view:false,depth:true}
// The city's sky (hemisphere) light and the sun (view.js lights()), found once among the scene's own children.
let sky=null,sun=null
function lights(){
  if(sky?.parent!==scene||sun?.parent!==scene){
    sky=scene.children.find(o=>o.isHemisphereLight)||null
    sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)||null
  }
}
// B1982: the passes this mode draws, for bloom.js to have their programs made behind the loading screen.
export const passes=()=>{const mode=aoMode();return look(mode)?[program(mode),blur]:[]}
// The occlusion of the city just drawn into `city` (with its depth texture) at this size, for the last pass. bloom.js
// calls it after drawing the city and before its own passes; false when it is off (the last pass then skips it).
export function occlude(city,width,height){
  const mode=aoMode(),l=look(mode)
  state.mode=mode
  if(!l||!city?.depthTexture){uniforms.aoOn.value=uniforms.aoView.value=0;if(raw)release();return false}
  const [hw,hh]=half(width,height)
  if(!raw||raw.width!==hw||raw.height!==hh){release();raw=target(hw,hh);soft=target(hw,hh)}
  const m=program(mode),u=m.uniforms,e=camera.projectionMatrix.elements,f=falloff(l.radius)
  shared.depthMap.value=city.depthTexture;shared.clip.value.set(camera.near,camera.far)
  u.proj.value.set(e[0],e[5],e[8],e[9]);u.full.value.set(width,height);u.size.value.set(hw,hh)
  u.radius.value=l.radius;u.fmul.value=f.mul;u.fadd.value=f.add;u.intensity.value=l.intensity;u.power.value=l.power
  u.raw.value=+state.view
  lights()
  const k=sky?sky.intensity:1,sunOn=!!sun&&sun.visible&&sun.intensity>0
  u.light.value.set(sky?lum(sky.color.toArray())*k:1,sky?lum(sky.groundColor.toArray())*k:1,sunOn?lum(sun.color.toArray())*sun.intensity:0)
  if(sunOn)u.sunWay.value.subVectors(sun.position,sun.target.position).normalize()
  // The shadow map as the city was just drawn with it; a depth texture compared on sampling (PCF), else none.
  const map=sunOn&&sun.castShadow&&renderer.shadowMap.enabled?sun.shadow.map?.depthTexture:null,shadowed=!!map&&map.compareFunction!=null
  u.shadowOn.value=shadowed?1:0
  u.sunShadow.value=shadowed?map:empty
  if(shadowed){u.shadowMatrix.value.copy(sun.shadow.matrix);u.shadowBias.value=sun.shadow.bias}
  // B1769: the farthest map, for how open the shade is.
  const wide=sunOn&&state.depth&&renderer.shadowMap.enabled?farthest():null,wideMap=wide?.shadow.map.depthTexture,open=wideMap?.compareFunction!=null&&!lightNow.room&&!w?.game
  u.farOn.value=open?sunny(u.light.value.z*u.sunWay.value.y,u.light.value.x):0
  u.farShadow.value=open?wideMap:empty
  if(open){u.farMatrix.value.copy(wide.shadow.matrix);u.farBias.value=wide.shadow.bias}
  const s=shield(lightNow.day,lightNow.room||!!w?.game)
  uniforms.aoShield.value.set(s.from,s.to,s.most);uniforms.aoSize.value.set(hw,hh)
  run(m,raw)
  blur.uniforms.aoMap.value=raw.texture
  run(blur,soft)
  uniforms.aoMap.value=soft.texture;uniforms.aoOn.value=1;uniforms.aoView.value=state.view?1:0
  return true
}
const row=()=>'<p class=ao>Varjutus nurkades: '+modes.map(m=>'<button data-ao='+m+'>'+labels[m]+'</button>').join(' ')+'</p>'
function mark(){const m=aoMode();for(const b of document.querySelectorAll('[data-ao]'))b.setAttribute('aria-pressed',String(b.dataset.ao===m))}
onSetup(()=>{
  canvas?.addEventListener('webglcontextrestored',()=>{raw=soft=null})
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-ao]')
    if(b){choose(b.dataset.ao);w?.toast?.('Varjutus nurkades: '+labels[aoMode()])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.ao'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
// view: the occlusion alone, grey, for checking it (the debug view).
testApi({ao:{get uniforms(){return program(aoMode()==='off'?'moderate':aoMode()).uniforms},get mode(){return aoMode()},get choice(){return choice},choose,state,
  get view(){return state.view},set view(v){state.view=v},
  get targets(){return raw?[[raw.width,raw.height]]:[]}}})
