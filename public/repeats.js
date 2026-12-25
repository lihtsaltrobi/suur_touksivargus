// B1982: three.js r182 sends a program the same values over and over. For one picture of the centre (some 200 draws)
// 2400 calls went to the graphics card, which cost an Xbox 11 of the 19 ms it drew for. Three kinds are left out here:
// - The list of the shadow maps was given twice for each material, first to the texture slots 0-3 and then to 4-7, so it
//   never matched what the program had: four textures and a list sent each time. The second is dropped.
// - Lists (the shadow matrices, the near lights) are never compared with what the program holds. Now they are.
// - What drifts with the hour is sent when it has moved by something one could see (slack).
// - The haze, the mist and the clouds' shade are the same thirteen values in every material: they are looked through once
//   a picture, and a program that has them as they are passes over all of them at once (common).
// Hooked in as each program first tells its uniforms, as patient.js does; nothing of three.js itself is changed.
import {T} from './art.js'
import {slack,numbers,near,flat,shared} from './repeats-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {pin,slotOf,giver} from './fixed-slots.js'
import {onSetup,renderer,testApi} from './game.js'

const stats={on:true,programs:0,sent:0,kept:0}
const now=new Float32Array(1024),MAPS='directionalShadowMap'
function maps(u){
  const send=u.setValue
  let first=true,real=null
  const slots={allocateTextureUnit(){if(first){first=false;return 0}return real.allocateTextureUnit()},
    setTexture2D(t,k){real.setTexture2D(t,k)},isReversedDepthBuffer(){return real.isReversedDepthBuffer()}}
  const own=slotOf(MAPS),give=own&&giver(own)
  u.setValue=function(gl,v,textures){
    if(!stats.on||!v.length)return send.call(u,gl,v,textures)
    // Slot 0 is given out at the start of each draw: a later one means they are in place for this one.
    if(textures.allocateTextureUnit()>0){stats.kept++;return}
    if(give&&slotOf(MAPS))return send.call(u,gl,v,give.from(textures))
    first=true;real=textures
    send.call(u,gl,v,slots)
  }
}
// The same few lists go to every program (lights, shadow matrices), so a list is looked through once a picture: turn goes
// up when it has changed since, and a program only asks whether it has that turn.
const lists=new WeakMap()
function turnOf(v,size){
  let q=lists.get(v)
  if(!q)lists.set(v,q={frame:-1,size:0,held:null,turn:0})
  const frame=renderer.info.render.frame
  if(q.frame===frame&&q.size===size)return q.turn
  const n=flat(v,size,now)
  if(n<0){q.frame=-1;return 0}
  if(q.held?.length!==n||q.size!==size||!near(q.held,now,n)){q.held=now.slice(0,n);q.turn++}
  q.frame=frame;q.size=size
  return q.turn
}
function list(u){
  const send=u.setValue
  let had=null,at=0
  u.setValue=function(gl,v,textures){
    const turn=stats.on&&v&&typeof v==='object'?turnOf(v,u.size):0
    if(turn&&had===v&&at===turn){stats.kept++;return}
    had=turn?v:null;at=turn
    stats.sent++;send.call(u,gl,v,textures)
  }
}
function drift(u,[rel,abs]){
  const send=u.setValue,held=new Float32Array(4)
  let known=0
  u.setValue=function(gl,v,textures){
    const n=stats.on?numbers(v,now):-1
    if(n<0){known=0;return send.call(u,gl,v,textures)}
    if(known===n&&near(held,now,n,rel,abs)){stats.kept++;return}
    known=n;for(let i=0;i<n;i++)held[i]=now[i]
    stats.sent++;send.call(u,gl,v,textures)
  }
}
// The values three.js hands to every material by reference (aerial.js, mist.js, volfog.js, cloudshade.js): name -> the
// object, what was held when it last moved, and its turn, the count of moves of them all by then.
let common=null,commonAt=-1,commonTurn=0
function turnOfCommon(){
  const frame=renderer.info.render.frame
  if(commonAt===frame)return commonTurn
  commonAt=frame
  const was=commonTurn
  for(const q of common.values()){
    const n=numbers(q.value,now),[rel,abs]=slack[q.id]||[0,0]
    if(!near(q.held,now,n,rel,abs)){commonTurn=q.turn=was+1;for(let i=0;i<n;i++)q.held[i]=now[i]}
  }
  return commonTurn
}
// Not for the game's own shaders, which may take only some of them.
function group(seq){
  common??=shared([T.UniformsLib.fog,T.UniformsLib.lights])
  const mine=seq.filter(u=>common.has(u.id)),of=mine.map(u=>common.get(u.id))
  if(mine.length<2)return
  let had=-1
  // Stands in the program's list for all of them, under the first one's name.
  const one={id:mine[0].id,addr:null,type:0,setValue(gl,v,textures){
    const turn=turnOfCommon()
    if(stats.on&&had===turn){stats.kept+=mine.length;return}
    for(let i=0;i<mine.length;i++){
      if(stats.on&&had>=of[i].turn)stats.kept++
      else{stats.sent++;mine[i].setValue(gl,of[i].value,textures)}
    }
    had=turn
  }}
  seq.splice(0,seq.length,one,...seq.filter(u=>!common.has(u.id)))
}
// A light that gives none (the sun's far shadow maps hang on such, the lamp on the handlebar by day): where it is and
// where it points moves with every picture, and nobody reads it.
function dark(q){
  const send=q.setValue,colour=q.seq.find(u=>u.id==='color')
  let had=false
  if(!colour)return
  q.setValue=function(gl,v,textures){
    const c=v.color,none=stats.on&&c&&c.r===0&&c.g===0&&c.b===0
    if(none){if(had)stats.kept++;else colour.setValue(gl,c,textures);had=true;return}
    had=false;send.call(q,gl,v,textures)
  }
}
const samplers=new Set([0x8b5e,0x8b5f,0x8b60,0x8b62,0x8dc1,0x8dc4,0x8dc5])
function visit(seq){
  for(const u of seq){
    if(u.addr===null)continue // the group
    if(u.id==='directionalLights'||u.id==='spotLights')for(const q of u.seq)if(q.seq)dark(q)
    if(u.seq){visit(u.seq);continue}
    if(u.id===MAPS){maps(u);continue}
    if(samplers.has(u.type)){pin(u);continue}
    if(u.size!==undefined)list(u)
    else if(Object.hasOwn(slack,u.id))drift(u,slack[u.id])
  }
}
const done=new WeakSet()
function spare(program){
  if(done.has(program))return
  done.add(program)
  const get=program.getUniforms
  let seen=false
  program.getUniforms=function(){
    const uniforms=get.call(this)
    if(!seen){seen=true;stats.programs++;if(program.type!=='ShaderMaterial')group(uniforms.seq);visit(uniforms.seq)}
    return uniforms
  }
}
let hooked=null
function hook(){
  if(renderer.info.programs===hooked||!renderer.info.programs)return
  hooked=renderer.info.programs
  hooked.forEach(spare)
  const push=hooked.push
  hooked.push=function(...q){q.forEach(spare);return push.apply(this,q)}
}
onSetup(()=>{
  if(isWebGPU(renderer))return
  hook()
  // A new list comes with a restored context (patient.js).
  renderer.domElement.addEventListener('webglcontextrestored',()=>setTimeout(hook))
})
testApi({repeats:stats})
