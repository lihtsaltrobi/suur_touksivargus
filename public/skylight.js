// B1207, B1208: the sky's light on the city (skylight-rules.js has the rules). view.js calls skylit() every frame
// after the sky's colours are known. The HemisphereLight gets its sky and ground colours from the sky dome and the
// ground, and the fill's strength. On the better tiers a LightProbe of the same sky (nine spherical harmonics, with the
// sunset's side and the houses' band) is the fill instead, and a small environment map of the sky as it is seen
// (PMREMGenerator, cube faces of SIZE px) is scene.environment for the reflections. Both are made again only when the
// sky has changed enough, never more often than REGEN.every real seconds. Their strengths follow every frame through
// LightProbe.intensity and scene.environmentIntensity, which are uniforms. The low tier keeps only the hemisphere light.
// The rooms of the minigames, and a lit room in a house as far as its light reaches, keep the old fill.
import {three} from './webgl.js'
import {T} from './art.js'
import {skylight,strength,mirrorStrength,keyOf,needsRegen,tierOf,SWITCH,SIZE,envShader,patchChunks,fakeMirror,wetEnv,lum,patchMaps} from './skylight-rules.js'
import {skyShader} from './sky-rules.js'
import {WIDE,HIGH,FADE,PANE,panorama,moved,wallLight} from './mirror-rules.js'
import {cityMirror} from './city-mirror.js'
import {level} from './quality.js'
import {mirrored} from './car-shine.js'
import {wet} from './wet.js'
import {G,testApi,scene,renderer} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {variant,prepare} from './precompile.js'
import {others} from './precompile-rules.js'
import {roomShader} from './room-mirror-rules.js'
import {MAP,bakeShader,bakeVertex} from './sky-mirror-rules.js'
import {known} from './light-list.js'

// A standard material with the map takes its fill from it instead of the hemisphere, and reflects by its class.
T.forWebGL(({ShaderChunk:C})=>Object.assign(C,patchChunks(C)))
Object.assign(T.ShaderChunk,patchMaps(T.ShaderChunk))

const u={skyZenith:{value:new T.Color()},skyMid:{value:new T.Color()},skyHorizon:{value:new T.Color()},skyGlow:{value:new T.Color()},
  skySun:{value:new T.Vector4(0,1,0,0)},envGain:{value:1},envSat:{value:1},envRoom:{value:0},envBand:{value:new T.Vector2()},
  envGround:{value:new T.Color()},envRoomSky:{value:new T.Color()},envRoomGround:{value:new T.Color()}}
const envScene=new T.Scene()
envScene.add(new T.Mesh(new T.SphereGeometry(10,32,16),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,
  toneMapped:false,fog:false,vertexShader:'varying vec3 vWay;\nvoid main() {\n\tvWay = position;\n\tgl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}',
  fragmentShader:skyShader+'\n'+envShader})))
// B1248: the box of a room (room-mirror-rules.js roomLook), drawn the same way.
const v3=()=>({value:new T.Vector3()}),r={roomTurn:{value:new T.Vector2(1,0)},roomDoor:{value:new T.Vector2()},roomBox:{value:new T.Vector4(5,-5,5,3)},
  roomBand:{value:new T.Vector4(0,0,1,0)},roomWall:v3(),roomFloor:v3(),roomCeiling:v3(),roomLight:v3(),roomStreet:v3(),
  roomGoods:{value:[new T.Vector3(),new T.Vector3(),new T.Vector3()]},roomRow:{value:0},roomLamp:{value:0}}
const roomScene=new T.Scene()
roomScene.add(new T.Mesh(envScene.children[0].geometry,new T.ShaderMaterial({uniforms:r,side:T.BackSide,depthWrite:false,depthTest:false,
  toneMapped:false,fog:false,vertexShader:envScene.children[0].material.vertexShader,fragmentShader:roomShader})))
const probe=known(new T.LightProbe());probe.name='Taevavalgus'
// B1814: the houses round the player in the glass (mirror-rules.js): two small panoramas, the last and the new one, faded
// over FADE seconds (now: whether cityNow has the new one, else cityWas). The next one is drawn a little a frame into the texture that has faded out (cityMirror, city-mirror.js).
const m=cityMirror
const depth=new Float32Array(WIDE*HIGH),city={job:null,at:null,next:null,spare:null,now:true,fade:1,on:true,share:.6,ms:0,maxMs:0,drawn:0}
function houses(at,dt){
  const eye=at.eye,list=G.solids
  // In a room or a minigame the map shows the room's own light over everything.
  if(!city.on||at.game||!eye||!list?.length){m.cityOn.value=0;city.job=city.at=null;city.fade=1;return}
  if(city.fade<1){city.fade=Math.min(1,city.fade+dt/FADE);m.cityMix.value=city.now?city.fade:1-city.fade;return}
  if(!city.job){
    const flat=Math.hypot(at.way.x,at.way.z)||1,now={x:eye.x,y:eye.y+1.6,z:eye.z,sx:at.way.x/flat,sz:at.way.z/flat,n:list.length}
    if(!moved(city.at,now)&&city.at.n===now.n)return
    // B1982: the two pictures stay where they are and the fade goes to and fro. They changed places, and under WebGPU another picture in
    // a shared one's place has all of the city drawn three.js's way and recorded anew: 7 to 16 ms, every few seconds of a drive.
    city.spare=city.now?m.cityWas.value:m.cityNow.value
    city.next=now;city.job=panorama(list,now,city.spare.image.data,{sun:at.way,share:city.share},depth)
  }
  const t0=performance.now();let done=false
  while(!(done=city.job.next().done)&&performance.now()-t0<.4);
  city.ms=+(performance.now()-t0).toFixed(2);city.maxMs=Math.max(city.maxMs,city.ms)
  if(!done)return
  city.drawn++;city.job=null;city.now=!city.now;city.spare.needsUpdate=true
  if(!city.at){const other=city.now?m.cityWas.value:m.cityNow.value;other.image.data.set(city.spare.image.data);other.needsUpdate=true}
  city.at=city.next;city.fade=0;m.cityOn.value=1
}
let pmrem=null,target=null,sky=null,last=null,drawnAt=-Infinity,tier=null,wanted=null,held=0,frameAt=0,forced=null
export const stats={regens:0,ms:0,maxMs:0,tier:'',bytes:0}
// PMREMGenerator makes a new render target on each call. It is made to reuse one, so scene.environment stays the same
// texture and no material sees a change of its map.
function generator(){
  if(pmrem)return pmrem
  pmrem=new three.PMREMGenerator(renderer)
  const allocate=pmrem._allocateTargets
  pmrem._allocateTargets=function(){return target||=allocate.call(this)}
  pmrem.compileCubemapShader()
  return pmrem
}
// B1248: scene.environment holds two such maps side by side, the sky's on the left and a room's on the right (read by
// near-light-rules.js textureCubeUV). Each is drawn into the generator's target and copied over, on the graphics card.
let both=null
// B1674: WebGPU: each half of the map in one pass, straight from the formulas (sky-mirror-rules.js). skyFill: the light probe's
// numbers times its strength. The materials read all of it by itself (own/patches.js): there is neither a probe nor an
// environment in the scene, so nothing there is built anew when the tier changes.
let gpu=null
function onCard(){
  const pass=(uniforms,text,looks)=>new T.ShaderMaterial({uniforms,vertexShader:bakeVertex,fragmentShader:bakeShader(text,looks),depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:T.NoBlending})
  both=new T.RenderTarget(MAP.wide*2,MAP.high,{magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false,type:T.HalfFloatType,format:T.RGBAFormat,colorSpace:T.LinearSRGBColorSpace,depthBuffer:false})
  both.texture.name='Peegeldused'
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false
  const flat=new T.Scene();flat.add(quad)
  gpu={quad,flat,lens:new T.OrthographicCamera(-1,1,1,-1,0,1),sky:pass(u,skyShader+'\n'+envShader,64),room:pass(r,roomShader,128),strength:{value:1},fill:{value:Array.from({length:9},()=>new T.Vector3())}}
  T.UniformsLib.skylight={envMap:{value:both.texture},envMapIntensity:gpu.strength,skyFill:gpu.fill,...cityMirror}
  scene.userData.skylight=true
}
function bake(right){
  const to=renderer.getRenderTarget(),clear=renderer.autoClear
  gpu.quad.material=right?gpu.room:gpu.sky
  both.viewport.set(right?MAP.wide:0,0,MAP.wide,MAP.high);renderer.autoClear=false
  try{renderer.setRenderTarget(both);renderer.render(gpu.flat,gpu.lens)}finally{renderer.setRenderTarget(to);renderer.autoClear=clear}
}
function drawInto(from,right){
  if(gpu)return bake(right)
  const g=generator()
  g.fromScene(from,0,.1,100,{size:SIZE})
  if(!both){
    g.fromScene(roomScene,0,.1,100,{size:SIZE});g.fromScene(from,0,.1,100,{size:SIZE}) // the room's program is built at the start
    const t=target.texture
    both=new T.WebGLRenderTarget(target.width*2,target.height,{magFilter:t.magFilter,minFilter:t.minFilter,generateMipmaps:false,type:t.type,format:t.format,colorSpace:t.colorSpace,depthBuffer:false})
    both.texture.mapping=t.mapping;both.texture.name='Peegeldused'
  }
  renderer.initRenderTarget(both)
  // B1982: not three.js's copyTextureToTexture(): it asks the card for five settings first, and the answer waits for everything
  // queued before it (40 ms in a ride here).
  const gl=renderer.getContext(),state=renderer.state,of=o=>renderer.properties.get(o)
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,of(target).__webglFramebuffer)
  state.bindTexture(gl.TEXTURE_2D,of(both.texture).__webglTexture)
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,right?target.width:0,0,0,0,target.width,target.height)
  state.unbindTexture();state.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
}
// The picture of a room: roomLook's numbers.
export function roomPicture(q){
  r.roomTurn.value.fromArray(q.turn);r.roomDoor.value.fromArray(q.door);r.roomBox.value.fromArray(q.box);r.roomBand.value.fromArray(q.band)
  r.roomWall.value.fromArray(q.wall);r.roomFloor.value.fromArray(q.floor);r.roomCeiling.value.fromArray(q.ceiling);r.roomLight.value.fromArray(q.light)
  r.roomStreet.value.fromArray(q.street);q.goods.forEach((c,i)=>r.roomGoods.value[i].fromArray(c));r.roomRow.value=q.row;r.roomLamp.value=q.lamp
  drawInto(roomScene,true)
}
const setColor=(c,rgb)=>c.setRGB(rgb[0],rgb[1],rgb[2],T.LinearSRGBColorSpace)
function draw(env){
  setColor(u.skyZenith.value,env.zenith);setColor(u.skyMid.value,env.mid);setColor(u.skyHorizon.value,env.horizon);setColor(u.skyGlow.value,env.glow)
  u.skySun.value.fromArray(env.sun);u.envGain.value=env.gain;u.envSat.value=env.sat;u.envRoom.value=env.room;u.envBand.value.fromArray(env.band)
  setColor(u.envGround.value,env.ground);setColor(u.envRoomSky.value,env.roomSky);setColor(u.envRoomGround.value,env.roomGround)
  const t0=performance.now()
  drawInto(envScene,false)
  const ms=performance.now()-t0
  stats.regens++;stats.ms=+ms.toFixed(2);stats.maxMs=Math.max(stats.maxMs,stats.ms)
  stats.bytes=gpu?both.width*both.height*8:target?target.width*target.height*8*4:0 // half-float RGBA: the generator's two targets and the pair (B1248)
}
// The tier in use: a new one only after it held SWITCH real seconds, as it recompiles the standard materials.
// B1686: and once the programs for it are built, in the background: the switch waits for them instead of stopping the frame.
// B1982: they are made from here on, no longer at the loading screen for a switch that seldom comes (precompile.js prepare).
let ready=null
function pick(dt,quality=level()){
  const want=gpu?'ibl':forced??tierOf(quality)
  if(tier===null){tier=want;return}
  if(want===tier){wanted=null;ready=null;return}
  if(want!==wanted){wanted=want;held=0;ready=null}
  held+=dt
  if(held<SWITCH)return
  ready??=forced?()=>true:prepare('skylight')
  if(ready()){tier=want;wanted=null;last=null;ready=null}
}
// B1686: the scene lit as tier t would light it, for a compile only: the probe in or out, the sky's map as the
// environment or none (made now if this tier never had it: only its size matters to the programs). Returns the undo.
function lightAs(t){
  const ibl=t==='ibl',had=probe.parent===scene,env=scene.environment
  if(ibl&&!both)drawInto(envScene,false)
  if(ibl!==had){if(ibl)scene.add(probe);else probe.removeFromParent()}
  scene.environment=ibl?both.texture:null
  return ()=>{
    if(had!==(probe.parent===scene)){if(had)scene.add(probe);else probe.removeFromParent()}
    scene.environment=env
  }
}
// The other tier's programs, made when a switch is due.
variant('skylight',()=>tier===null||isWebGPU(renderer)?null:lightAs(others(tier)[0]),{asked:true})
// at: {day, dusk (light-rules.js afterglow), cloud, flash, snow, game, lit, way (clock.js sunWay), disc (sunDisc), sun (hex, the sun's colour), quality (the tier, where G.quality is not
// set yet: the welcome screen, B1989)}, hemi the city's
// HemisphereLight.
export function skylit(hemi,at){
  // A lost and restored context lost the map's pixels too.
  if(!sky)renderer.domElement.addEventListener('webglcontextrestored',()=>{last=null})
  if(isWebGPU(renderer)&&!gpu){onCard();hemi.userData.skylight=true}
  sky=hemi
  const now=performance.now()
  const passed=frameAt?Math.min(1,(now-frameAt)/1000):0
  pick(passed,at.quality??G.quality);frameAt=now;stats.tier=tier
  const ibl=tier==='ibl'
  const k=strength(at)
  hemi.intensity=k;probe.intensity=k;scene.environmentIntensity=mirrorStrength(at)
  wet.mirror.value=fakeMirror(ibl);mirrored.k=wet.mirror.value*(ibl?PANE.sky:1);wet.env.value=wetEnv(at.day)
  // The pause between maps is in real seconds: it bounds the cost, and a frozen or slowed clock still catches up.
  const key=keyOf(at)
  // Under WebGPU every tier has the map, the houses in it only the better ones (they cost the processor).
  if(gpu?tierOf(at.quality??G.quality)==='ibl':ibl)houses(at,Math.min(.1,passed));else m.cityOn.value=0
  if(needsRegen(last,key,(now-drawnAt)/1000)){
    const s=skylight(at)
    // B1814: a wall in the mirror under the same fill and sun as the wall itself; its lit windows by night.
    const wall=wallLight(s.wall,k,new T.Color(at.sun).toArray(),at.power??0)
    setColor(m.cityLight.value,wall.colour);city.share=wall.share
    m.cityLamp.value.setRGB(1,.7,.36,T.LinearSRGBColorSpace).multiplyScalar(.6*(1-at.day)**2)
    setColor(hemi.color,s.hemi.sky);setColor(hemi.groundColor,s.hemi.ground)
    s.sh.forEach((c,i)=>probe.sh.coefficients[i].fromArray(c))
    if(ibl)draw(s.env)
    last=key;drawnAt=now
  }
  if(gpu){gpu.strength.value=scene.environmentIntensity;probe.sh.coefficients.forEach((c,i)=>gpu.fill.value[i].copy(c).multiplyScalar(k));return}
  // Adding or taking away the probe and the map recompiles the lit materials, so only on a change of tier.
  if(ibl!==(probe.parent===scene)){if(ibl)scene.add(probe);else probe.removeFromParent()}
  const env=ibl&&both?both.texture:null
  if(scene.environment!==env)scene.environment=env
}
testApi({skylight:{stats,city,get tier(){return tier},set tier(v){forced=v;tier=v??tier;wanted=null;last=null},
  get key(){return last},get hemi(){return sky&&{sky:sky.color.getHexString(),ground:sky.groundColor.getHexString(),intensity:sky.intensity,lum:lum(sky.color.toArray())}},
  get environment(){return !!scene.environment},get probe(){return probe.parent===scene?{intensity:probe.intensity,sh:probe.sh.coefficients.map(c=>c.toArray().map(v=>+v.toFixed(4)))}:null},regen(){last=null},
  // The time one regeneration takes on the graphics card: drawn once more and waited for with a pixel read.
  timed(){
    if(!target||isWebGPU(renderer))return null
    const gl=renderer.getContext(),px=new Uint8Array(4)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
    const t0=performance.now();generator().fromScene(envScene,0,.1,100,{size:SIZE});gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
    return +(performance.now()-t0).toFixed(2)
  }}})
