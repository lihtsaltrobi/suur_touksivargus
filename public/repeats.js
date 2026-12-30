// B1982: three.js r182 sends a program the same values over and over. For one picture of the centre (some 200 draws)
// 2400 calls went to the graphics card, which cost an Xbox 11 of the 19 ms it drew for. Three kinds are left out here:
// - The list of the shadow maps was given twice for each material, first to the texture slots 0-3 and then to 4-7, so it
//   never matched what the program had: four textures and a list sent each time. The second is dropped.
// - Lists (the shadow matrices, the near lights) are never compared with what the program holds. Now they are.
// - What drifts with the hour is sent when it has moved by something one could see (slack).
// - The haze, the mist and the clouds' shade are the same thirteen values in every material: they are looked through once
//   a picture, and a program that has them as they are passes over all of them at once (common).
// - The lamps and suns, a dozen values each and the same for every program, the same way (structs).
// - A material's own values: three.js asked each of some fifty through a call of its own whether it had changed. Now they
//   are looked through in one go, and only one that has goes three.js's way (pack).
// Hooked in as each program first tells its uniforms, as patient.js does; nothing of three.js itself is changed.
import {T} from './art.js'
import {shaders} from './webgl.js'
import {slack,numbers,near,flat,shared,lamps,ways,same,settle} from './repeats-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {pin,slotOf,giver} from './fixed-slots.js'
import {onSetup,renderer,scene,testApi} from './game.js'

const stats={on:true,packs:true,programs:0,sent:0,kept:0,packed:0}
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
// three.js's list of the suns, of their shadows or of the lamps: one value of its own for each thing about each of them.
const books=new WeakMap()
let whole=false // all of it goes, whatever little it moved: what a program has is then never farther off than slack says
function struct(u){
  const send=u.setValue
  let had=null,at=0,book=null
  u.setValue=function(gl,v,textures){
    let turn=0
    if(stats.on&&stats.packs&&Array.isArray(v)){
      if(had!==v||!book){book=books.get(v);if(!book)books.set(v,book=lamps())}
      turn=book.turn(v,renderer.info.render.frame)
    }
    if(turn&&had===v&&at===turn){stats.kept++;return}
    had=v;at=turn;whole=turn>0
    try{send.call(u,gl,v,textures)}finally{whole=false}
  }
}
function drift(u,[rel,abs]){
  const send=u.setValue,held=new Float32Array(4)
  let known=0
  u.setValue=function(gl,v,textures){
    const n=stats.on?numbers(v,now):-1
    if(n<0){known=0;return send.call(u,gl,v,textures)}
    if(!whole&&known===n&&near(held,now,n,rel,abs)){stats.kept++;return}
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
  common??=shared([shaders.UniformsLib.fog,shaders.UniformsLib.lights])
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
// A thing's place in the world and before the eye, some five hundred a picture: compared, laid out and noted in one go, in the
// very numbers the card gets, where three.js goes through all sixteen three times.
function matrix(u){
  const send=u.setValue,n=u.type===0x8b5c?16:9,held=new Float32Array(n).fill(NaN),word=n===16?'uniformMatrix4fv':'uniformMatrix3fv'
  u.setValue=function(gl,v,textures){
    const e=stats.on&&stats.packs&&v?.elements
    if(!e){held[0]=NaN;u.cache.length=0;return send.call(u,gl,v,textures)}
    if(settle(held,e,n))gl[word](u.addr,false,held)
  }
}
const samplers=new Set([0x8b5e,0x8b5f,0x8b60,0x8b62,0x8dc1,0x8dc4,0x8dc5])
function visit(seq){
  for(const u of seq){
    if(u.addr===null)continue // the group
    if(u.id==='directionalLights'||u.id==='spotLights')for(const q of u.seq)if(q.seq)dark(q)
    if(u.seq){visit(u.seq);if(/Lights$|LightShadows$/.test(u.id))struct(u);continue} // within a list u.id is a number
    if(u.id===MAPS){maps(u);continue}
    if(samplers.has(u.type)){pin(u);continue}
    if(u.size!==undefined)list(u)
    else if((u.type===0x8b5c||u.type===0x8b5b)&&u.cache)matrix(u)
    else if(Object.hasOwn(slack,u.id))drift(u,slack[u.id])
  }
}
// The list of a material's own values (three.js uniformsList), as three.js has just made it, in one piece. What each value was
// sent as last is in its uniform's own cache, which three.js keeps too, whatever material it came from.
const flagged=/Lights$|LightShadows$|^ambientLightColor$|^lightProbe$/ // three.js says itself whether these are to be sent
export const given={textures:null} // what three.js gives a uniform its pictures by (next-paint.js)
export function pack(list,uniforms){
  list.packed=true;list.ids=list.map(u=>u.id)
  const first=list.find(u=>!flagged.test(u.id))
  if(!first||list.length<4)return
  const steps=list.map(u=>({u,cache:u.cache,holder:uniforms[u.id],way:u.cache&&!flagged.test(u.id)?ways(u.type,uniforms[u.id].value):0}))
  stats.packed++;list.length=0
  list.push({id:first.id,setValue(gl,v,textures){
    given.textures=textures
    for(let i=0;i<steps.length;i++){
      const {u,cache,holder,way}=steps[i],value=holder.value
      if(way&&stats.packs?!same(way,cache,value):holder.needsUpdate!==false)u.setValue(gl,value,textures)
    }
  }})
}
// Sines and cosines worked out again for each material: how a picture lies on it (the same as the last time), and how the sky
// it mirrors is turned (not at all).
const {updateMatrix}=T.Texture.prototype,{makeRotationFromEuler}=T.Matrix4.prototype
T.Texture.prototype.updateMatrix=function(){
  const {offset:o,repeat:p,center:c,rotation}=this,e=this.matrix.elements,k=this.laid
  if(k&&k[0]===o.x&&k[1]===o.y&&k[2]===p.x&&k[3]===p.y&&k[4]===c.x&&k[5]===c.y&&k[6]===rotation&&k[7]===e[0]&&k[8]===e[4]&&k[9]===e[6]&&k[10]===e[7])return
  updateMatrix.call(this)
  this.laid=[o.x,o.y,p.x,p.y,c.x,c.y,rotation,e[0],e[4],e[6],e[7]]
}
T.Matrix4.prototype.makeRotationFromEuler=function(q){return q.x===0&&q.y===0&&q.z===0?this.identity():makeRotationFromEuler.call(this,q)}
// The haze's colour is turned into the screen's for each material too.
function haze(c){
  const {getRGB}=c,had=new T.Color()
  let r=NaN,g=0,b=0,space
  c.getRGB=function(to,s){
    if(this.r!==r||this.g!==g||this.b!==b||s!==space){getRGB.call(this,had,s);({r,g,b}=this);space=s}
    to.r=had.r;to.g=had.g;to.b=had.b
    return to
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
  hook();if(scene.fog)haze(scene.fog.color)
  // A new list comes with a restored context (patient.js).
  renderer.domElement.addEventListener('webglcontextrestored',()=>{given.textures=null;setTimeout(hook)})
})
testApi({repeats:stats})
