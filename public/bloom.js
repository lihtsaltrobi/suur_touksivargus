// B1309: a moderate bloom (bloom-rules.js), a row in the settings (H): Väljas, Mõõdukas, Tugev. Kept in this
// browser; without a choice it is Mõõdukas, and off on the low graphics setting (quality.js level 2 and up).
// Off, the city is drawn straight to the screen as before (B1707: through plain.js's 4× framebuffer). On:
//  1. the city goes into a picture of the canvas's size, 4× multisampled, drawn exactly as it would
//     be to the screen: it counts as an XR target for three.js, which then applies the tone mapping and the sRGB
//     output there as well (RGBA8, so the bytes are the screen's). Every material keeps its program, so switching
//     builds no shaders anew.
//  2. its bright parts at half size (four taps each, threshold with a soft knee, as linear light),
//  3. down to 1/32 in halves and back up (dual Kawase taps), each level adding the coarser one,
//  4. one pass to the screen: the picture plus the glow in linear light, back to sRGB.
// B1213: with the ambient occlusion on (ao.js) the city goes into the same picture even with the bloom off, keeping
// its depth, and step 4 also multiplies it by the occlusion. Both off: straight to the screen, as before.
// B1315: with the temporal anti-aliasing on (taa.js) the city goes into the same picture as well, nudged by a fraction
// of a pixel each frame and keeping its depth; with TAA alone it is not multisampled. Step 4 then ends in a picture of
// its own (or step 1's picture is used as it is when bloom and occlusion are off), which taa.js resolves against the
// history onto the screen. All three off: straight to the screen, as before.
// B1256: with the light in the mist on (volfog.js, only in mist, rain or snow) the city goes into the same picture with its
// depth too, and step 4 adds that light.
// B1312: with the depth of field of the phone's camera or of a talk on (focus.js) the city goes into the same picture with its depth, and the
// finished one, after the TAA, into another, which focus.js blurs onto the screen. B1311: speed-blur.js the same at speed.
// The HUD is HTML over the canvas and untouched; the exposure (B1307) reads the canvas after step 4, the sharpening
// and the grade stay CSS on the canvas. Photos (snaps.js) are drawn with draw() too.
import {modes,labels,known,active,storeKey,settings,levels,gate} from './bloom-rules.js'
import {setting} from './settings-list.js' // B2040
import {deepOf,mayHalve} from './between.js' // B1982
import {early,off} from './precompile.js'
import {cut,inPieces,forget} from './slices.js'
import {patience} from './patient-rules.js'
import {T} from './art.js'
import {level,zoom} from './quality.js'
import {lightNow} from './view.js'
import {aoMode,occlude,passes as aoPasses,uniforms as aoUniforms,glsl as aoGlsl} from './ao.js'
import {taaOn,passes as taaPasses,aaSamples,begin,again,unjitter,resolve,composite,idle} from './taa.js'
import {joinGlsl as volGlsl} from './volfog-rules.js'
import {isWebGPU,drawsFloats} from './renderer-rules.js'
import {falls} from './weather-paint.js' // B2432
import {plain,letGo} from './plain.js' // B1707: the plain draw, still 4× multisampled (the canvas has none)
import {G,onSetup,testApi,renderer,scene,camera,canvas,w} from './game.js'

// B1256: the light in the mist (volfog.js, which fills these in): wanted() whether it is drawn this frame, scatter()
// draws it from the city's picture and depth after the occlusion, and the last pass adds it (volfog-rules.js joinGlsl).
export const fogLight={wanted:()=>false,scatter:()=>false,passes:()=>[],uniforms:{volMap:{value:null},volOn:{value:0},volSize:{value:new T.Vector2(1,1)}}}
// B1312: the phone camera's depth of field (focus.js, which fills these in): wanted() whether it is on, target() the picture
// the others end in then, apply() draws it blurred by the city's depth to where they would have ended.
export const lensBlur={wanted:()=>false,target:()=>null,apply:()=>{}}
// B1311: the same for the motion blur at speed (speed-blur.js). Never both: the one is for standing still.
export const speedBlur={wanted:()=>false,target:()=>null,apply:()=>{}}
// B2431: the very last one, of the picture on the screen alone (finish.js): its colours, sharpness and dark corners.
export const finish={wanted:()=>false,target:()=>null,apply:()=>{}}

let choice=null
try{choice=known(localStorage.getItem(storeKey))}catch{}
export const bloomMode=()=>active(choice,level())
export function choose(m){
  choice=known(m)
  try{choice?localStorage.setItem(storeKey,choice):localStorage.removeItem(storeKey)}catch{}
}

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const lin='vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}\n'
const enc='vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}\n'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const bright=pass(`uniform sampler2D src;uniform vec2 texel;uniform float threshold,knee,colour;varying vec2 vUv;
${lin}vec3 pick(vec2 uv){vec3 c=texture2D(src,uv).rgb;float y=dot(c,vec3(.2126,.7152,.0722));float hi=max(c.r,max(c.g,c.b));float v=max(y,colour*hi*smoothstep(${gate[0]},${gate[1]},hi));
float s=clamp(v-threshold+knee,0.,2.*knee);s=s*s/(4.*knee+1e-5);return lin(c)*(max(s,v-threshold)/max(v,1e-5));}
void main(){vec2 o=texel;gl_FragColor=vec4((pick(vUv-o)+pick(vUv+o)+pick(vUv+vec2(o.x,-o.y))+pick(vUv+vec2(-o.x,o.y)))*.25,1.);}`,
{src:{value:null},texel:{value:new T.Vector2()},threshold:{value:1},knee:{value:.1},colour:{value:0}})
const down=pass(`uniform sampler2D src;uniform vec2 texel;varying vec2 vUv;
void main(){vec2 o=texel;vec3 c=texture2D(src,vUv).rgb*4.+texture2D(src,vUv-o).rgb+texture2D(src,vUv+o).rgb+texture2D(src,vUv+vec2(o.x,-o.y)).rgb+texture2D(src,vUv+vec2(-o.x,o.y)).rgb;
gl_FragColor=vec4(c/8.,1.);}`,{src:{value:null},texel:{value:new T.Vector2()}})
const up=pass(`uniform sampler2D src,fine;uniform vec2 texel;uniform float spread;varying vec2 vUv;
vec3 t(vec2 d){return texture2D(src,vUv+d*texel).rgb;}
void main(){vec3 c=t(vec2(-1.,0.))+t(vec2(1.,0.))+t(vec2(0.,-1.))+t(vec2(0.,1.))+2.*(t(vec2(-.5,-.5))+t(vec2(.5,-.5))+t(vec2(-.5,.5))+t(vec2(.5,.5)));
gl_FragColor=vec4(texture2D(fine,vUv).rgb+spread*c/12.,1.);}`,{src:{value:null},fine:{value:null},texel:{value:new T.Vector2()},spread:{value:1}})
const join=pass(`uniform sampler2D src,glow;uniform float strength,marks;varying vec2 vUv;
${lin}${enc}${aoGlsl}${volGlsl}void main(){vec4 whole=texture2D(src,vUv);vec3 s=whole.rgb;
if(aoOn>.5&&aoView>.5){gl_FragColor=vec4(vec3(aoRaw(vUv)),1.);return;}
if(volOn>1.5){gl_FragColor=vec4(enc(clamp(.5+4.*volAt(vUv),0.,1.)),1.);return;}
vec3 c=lin(s)*(aoOn>.5?aoAt(vUv,s):vec3(1.))+strength*texture2D(glow,vUv).rgb+volAt(vUv);gl_FragColor=vec4(enc(min(c,vec3(1.))),marks>.5?whole.a:1.);}`,
{src:{value:null},glow:{value:null},strength:{value:0},marks:{value:0},...aoUniforms,...fogLight.uniforms})
// B1982: each level has its own of these: with one for all of them its numbers and its pictures were others at every step, eight small
// writes and eight sets of bindings in every picture. They share the program.
const steps=[],stepOf=(m,i)=>(steps[i]??={down:down.clone(),up:up.clone()})[m]
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,bright);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)

// The targets: the city at full size, then the glow's levels (A going down, B coming back up).
let city=null,other=null,downs=[],ups=[],size=new T.Vector2(),full=new T.Vector2()
const stats={frame:0,calls:0,triangles:0,points:0,lines:0}
const target=(w,h,type,samples=0,depthBuffer=false)=>new T.WebGLRenderTarget(w,h,{type,samples,depthBuffer,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
function release(){
  for(const t of [city,other])t?.depthTexture?.dispose()
  for(const t of [city,other,...downs,...ups])t?.dispose()
  city=other=null;downs=[];ups=[]
}
// glow: the bloom's levels too; depth: the city's depth as a texture, for the ambient occlusion and the TAA;
// samples: 4 (the canvas itself has none since B1707), 0 with TAA alone (B1315).
function fit(width,height,glow,depth,samples=4){
  const suits=t=>!t||t.width===width&&t.height===height&&!!t.depthTexture===depth&&t.samples===samples
  if(!suits(city)||!suits(other)||(city||other)&&!!downs.length!==glow)release()
  if(city)return
  city=target(width,height,T.UnsignedByteType,samples,true)
  // Resolved from the multisampled depth with the colour (three.js blits both, resolveDepthBuffer).
  if(depth)city.depthTexture=new T.DepthTexture(width,height)
  // Drawn as the screen is: three.js tone maps and encodes sRGB only for the screen and XR targets (r182
  // WebGLPrograms/WebGLRenderer). RGBA8 storage, so the shader's sRGB bytes are stored as they are, not encoded twice.
  // B1676: WebGPU: own/patches.js ends the materials the same way for it, and the picture itself is told nothing of sRGB.
  if(isWebGPU(renderer))city.asScreen=true
  else{city.isXRRenderTarget=true;city.texture.colorSpace=T.SRGBColorSpace;city.texture.internalFormat='RGBA8'}
  if(!glow||downs.length)return
  const type=drawsFloats(renderer)?T.HalfFloatType:T.UnsignedByteType
  for(const [w,h] of levels(width,height)){downs.push(target(w,h,type));ups.push(target(w,h,type))}
  ups.pop() // the coarsest level goes up as it is
}
// B2114: a small picture of the same kind as the city's, for the mirrors of a lorry (cab-mirror.js): what the city's things are drawn with goes
// for it too. was: the one from before, given back if it still suits. null before the city has been drawn.
export function beside(was,width,height){
  if(!city)return null
  if(was&&was.samples===city.samples&&!!was.depthTexture===!!city.depthTexture)return was
  was?.depthTexture?.dispose();was?.dispose()
  const t=target(width,height,T.UnsignedByteType,city.samples,true)
  if(city.depthTexture)t.depthTexture=new T.DepthTexture(width,height)
  t.asScreen=true;return t
}
function run(material,to){
  quad.material=material
  renderer.setRenderTarget(to)
  renderer.render(flat,lens)
}
const look={mode:'off',ao:'off',taa:false,fog:false,settings:null}
// B1982: the last pass into the picture between.js keeps: made by the first one that was drawn, 0.1 s in the middle of play.
// And those of every effect the tier has, nine at full graphics, which the first picture used to ask for all at once. The
// last pass also ends on the screen itself, whose colours make another program of it.
early(()=>{
  if(isWebGPU(renderer))return
  const smooth=taaPasses(),effects=[...aoPasses(),...fogLight.passes(),...bloomMode()==='off'?[]:[bright,down,up]]
  const all=[...effects,...effects.length||smooth.length||mayHalve()?[join]:[],...smooth],make=m=>{quad.material=m;renderer.compile(flat,lens)}
  if(!all.length)return
  off(()=>{for(const m of new Set(all))make(m)})
  const own=renderer.getRenderTarget();renderer.setRenderTarget(null)
  try{make(all.at(-1))}finally{renderer.setRenderTarget(own)}
})
// The city drawn to the screen, with the bloom when it is on (main.js via unseen.js show(), snaps.js).
// B1676: under WebGPU the same passes run, their GLSL translated by own/patches.js.
export function draw(){
  if(!isWebGPU(renderer))return drawAll()
  // A WebGPU frame that throws half-way (a pipeline it could not make) can leave the shadow pass's depth material as
  // the scene's overrideMaterial, and then every later frame is empty; the scene gets its own back.
  const own=scene.overrideMaterial
  try{drawAll()}finally{scene.overrideMaterial=own}
  if(!patience.on&&!met)meet(own)
}
// B1674: the last pass into the picture between.js keeps, which the first halved frame of play made at once: drawn behind
// the loading screen, into a picture of the same kind.
let met=false
function meet(cover){
  met=true
  const own=renderer.getRenderTarget(),kept=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  renderer.setRenderTarget(kept)
  try{drawAll()}finally{renderer.setRenderTarget(own);scene.overrideMaterial=cover;kept.dispose()}
}
function drawAll(){
  const mode=bloomMode(),ao=aoMode(),aa=taaOn(),fog=fogLight.wanted() // B1256: the light in the mist (volfog.js)
  const soft=lensBlur.wanted()?lensBlur:speedBlur.wanted()?speedBlur:null // B1312, B1311
  if(cut.rest&&look.taa!==aa)forget() // B1982: switched in the middle of a picture: it is begun again
  look.mode=mode;look.ao=ao;look.taa=aa;look.fog=fog
  const halved=!!G.halved // B1982: between.js wants the picture and its depth
  // In pieces (slices.js) the last picture's depth is still read while this one is drawn: two take turns.
  const going=cut.open&&cut.rest
  if(!cut.open&&cut.rest)forget() // another picture (a photo) over a begun one: that is begun again
  if(cut.open&&halved){if(!going)[city,other]=[other,city]}else if(other){other.depthTexture?.dispose();other.dispose();other=null}
  // B1674: WebGPU: never straight to the canvas: that is another kind of picture, with a pipeline of its own for everything.
  if(mode==='off'&&ao==='off'&&!aa&&!fog&&!halved&&!soft&&!isWebGPU(renderer)){if(city)release();occlude(null);fogLight.scatter(null);idle();plain(renderer,scene,camera);return}
  renderer.smoothCanvas?.(false) // B1676: WebGPU: the last pass only fills the canvas
  letGo(renderer) // B1707: plain.js's 4× framebuffer is not needed while the city goes into its own picture
  const s=mode==='off'?null:settings(mode,lightNow.day,lightNow.room||!!w?.game)
  if(s)look.settings=s
  // B2447: the canvas may be finer than what is drawn; the TAA puts it together (taa.js).
  renderer.getDrawingBufferSize(full);size.copy(full);if(aa&&zoom.by>1)size.multiplyScalar(1/zoom.by).round()
  fit(size.x,size.y,!!s,ao!=='off'||aa||fog||halved||!!soft,aa?aaSamples():4)
  if(halved)deepOf(city.depthTexture)
  const before=renderer.getRenderTarget(),clear=renderer.autoClear,ends=before===null&&finish.wanted(),end=ends?finish.target(full.x,full.y):before,to=soft?soft.target(full.x,full.y):end
  const last=()=>{if(soft)soft.apply(city.depthTexture,end,city.texture);if(ends)finish.apply(before)}
  if(!aa)idle()
  const jittered=aa&&(going?again():begin(size.x,size.y,full.x,full.y))
  try{
    renderer.setRenderTarget(city)
    // A scene with a colour behind it is cleared whatever autoClear says, but only of what these three allow.
    if(going)renderer.autoClear=renderer.autoClearColor=renderer.autoClearDepth=renderer.autoClearStencil=false
    if(cut.open)inPieces(()=>renderer.render(scene,camera));else renderer.render(scene,camera)
    // The counts for the city, not the passes (pace.js, main.js sample).
    if(going)for(const k of ['calls','triangles','points','lines'])stats[k]+=renderer.info.render[k]
    else Object.assign(stats,renderer.info.render)
    if(cut.rest)return
    renderer.autoClear=false
    occlude(city,size.x,size.y)
    const lit=fogLight.scatter(city,size.x,size.y)
    unjitter()
    // B1315: with bloom, occlusion and the light in the mist off the TAA takes the city's picture as it is.
    if(jittered&&!s&&ao==='off'&&!lit){resolve(city.texture,city.depthTexture,to);last();return}
    if(s){
      bright.uniforms.src.value=city.texture;bright.uniforms.texel.value.set(1/size.x,1/size.y)
      bright.uniforms.threshold.value=s.threshold;bright.uniforms.knee.value=s.knee;bright.uniforms.colour.value=s.colour
      run(bright,downs[0])
      for(let i=1;i<downs.length;i++){
        const m=stepOf('down',i),u=m.uniforms
        u.src.value=downs[i-1].texture;u.texel.value.set(1/downs[i-1].width,1/downs[i-1].height)
        run(m,downs[i])
      }
      for(let i=ups.length-1;i>=0;i--){
        const src=i===ups.length-1?downs[i+1]:ups[i+1]
        const m=stepOf('up',i),u=m.uniforms
        u.spread.value=s.spread;u.src.value=src.texture;u.fine.value=downs[i].texture;u.texel.value.set(1/src.width,1/src.height)
        run(m,ups[i])
      }
    }
    join.uniforms.src.value=city.texture;join.uniforms.glow.value=s?(ups[0]||downs[0]).texture:null
    join.uniforms.strength.value=s?s.strength/Math.max(1,downs.length):0
    join.uniforms.marks.value=jittered?falls.value:0 // B2432: where rain falls, for the TAA
    if(jittered){const whole=composite(size.x,size.y);run(join,whole);resolve(whole.texture,city.depthTexture,to)}
    else run(join,to)
    last()
  }finally{
    unjitter()
    renderer.autoClear=clear;renderer.autoClearColor=renderer.autoClearDepth=renderer.autoClearStencil=true
    renderer.setRenderTarget(before)
    Object.assign(renderer.info.render,stats)
  }
}
onSetup(()=>{
  // B1582: the targets belonged to the graphics the browser took away.
  canvas?.addEventListener('webglcontextrestored',()=>{city=other=null;downs=[];ups=[]})
})
setting({id:'bloom',tab:'graafika',order:60,name:'Valguse kuma',help:'Laternad, ekraanid ja päike kiirgavad ümber oma serva (bloom).',
  items:modes.map(m=>[m,labels[m]]),now:()=>bloomMode(),pick:choose,reset:()=>choose(null)})
testApi({bloom:{get mode(){return bloomMode()},get choice(){return choice},choose,look,
  get targets(){return city?[[city.width,city.height],...downs.map(t=>[t.width,t.height])]:[]}}})
