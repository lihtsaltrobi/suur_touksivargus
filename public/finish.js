// B2431: the last pass of our own renderer: sharpness, saturation, contrast, the tint of the hour and the dark corners (finish-rules.js). The numbers
// are those of sharpen.js, grading.js, slowmo.js and vignette.js. A photo (snaps.js) is the picture on the screen, so it has them too.
import {T} from './art.js'
import {finish} from './bloom.js'
import {v as graded} from './grading.js'
import {v as edge} from './vignette.js'
import {amount} from './sharpen-rules.js'
import {v as flared} from './flare.js'
import {pieces} from './flare-rules.js'
import {begin,slowed,turned,reach} from './finish-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {G,renderer,onSetup,testApi} from './game.js'

const num=x=>(+x).toFixed(4),sparks=pieces.map(q=>`c=spark(c,vec3(${q.color.split(',').map(n=>num(n/255)).join()}),${num(q.t)},${num(q.size)},${num(q.alpha)});`).join('')
const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  uniforms:{src:{value:null},texel:{value:new T.Vector2()},look:{value:new T.Vector4(0,1,1,0)},slow:{value:new T.Vector2(1,1)},tint:{value:new T.Vector4()},flare:{value:new T.Vector4(0,0,0,1)},turn:{value:0}},
  // look: sharpness, saturation, contrast, darkness of the corners
  fragmentShader:`uniform sampler2D src;uniform vec2 texel,slow;uniform vec4 look,tint,flare;uniform float turn;varying vec2 vUv;
vec3 sat(vec3 c,float s){float y=dot(c,vec3(.213,.715,.072));return clamp(vec3(y)+(c-vec3(y))*s,vec3(0.),vec3(1.));}
vec3 con(vec3 c,float k){return clamp((c-.5)*k+.5,vec3(0.),vec3(1.));}
// flare: the sun on the view (-1 to 1), how strong, the picture's width to its height
vec3 spark(vec3 c,vec3 col,float t,float size,float a){
  float q=length(((vUv*2.-1.)-flare.xy*(1.-t))*.5*vec2(flare.w,1.))/(size*REACH);
  float k=q<.35?1.-.65*q/.35:max(0.,.7-q);
  return 1.-(1.-c)*(1.-col*k*a*flare.z);
}
void main(){
  vec2 at=vec2(mix(vUv.x,1.-vUv.x,turn),vUv.y);
  vec3 c=texture2D(src,at).rgb;
  vec3 about=texture2D(src,at+vec2(texel.x,0.)).rgb+texture2D(src,at-vec2(texel.x,0.)).rgb+texture2D(src,at+vec2(0.,texel.y)).rgb+texture2D(src,at-vec2(0.,texel.y)).rgb;
  c=clamp(c+look.x*(4.*c-about),vec3(0.),vec3(1.));
  c=con(sat(con(sat(c,look.y),look.z),slow.x),slow.y);
  vec3 low=c-(1.-2.*tint.rgb)*c*(1.-c),high=c+(2.*tint.rgb-1.)*(mix(((16.*c-12.)*c+4.)*c,sqrt(c),step(vec3(.25),c))-c);
  c=mix(c,mix(low,high,step(vec3(.5),tint.rgb)),tint.a);
  if(flare.z>.01){${sparks}}
  vec2 d=(vUv-.5)/vec2(.8,.78);
  c*=1.-clamp((length(d)-.55)/.45,0.,1.)*look.w;
  gl_FragColor=vec4(c,1.);
}`.replace('REACH',num(reach))})
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,material);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
let pic=null
onSetup(()=>{
  if(!isWebGPU(renderer))return
  begin()
  finish.wanted=()=>true
  finish.target=(width,height)=>{
    if(pic?.width!==width||pic?.height!==height){
      pic?.dispose();pic=new T.WebGLRenderTarget(width,height,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
    }
    return pic
  }
  finish.apply=to=>{
    const u=material.uniforms,g=graded.now,t=g?.tint,[s,k]=slowed(G.slowLook)
    u.src.value=pic.texture;u.texel.value.set(1/pic.width,1/pic.height)
    u.look.value.set(amount(devicePixelRatio,renderer.getPixelRatio()),g?.saturate??1,g?.contrast??1,Number.isFinite(edge.now)?edge.now:0)
    u.slow.value.set(s,k)
    if(t)u.tint.value.set(t.rgb[0]/255,t.rgb[1]/255,t.rgb[2]/255,t.alpha);else u.tint.value.set(.5,.5,.5,0)
    u.flare.value.set(flared.sun?.x||0,flared.sun?.y||0,flared.shown||0,pic.width/pic.height);u.turn.value=turned.on?1:0
    renderer.setRenderTarget(to);renderer.render(flat,lens)
  }
})
testApi({finish:{uniforms:material.uniforms,get on(){return finish.wanted()}}})
