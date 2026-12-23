// B1222 + B1203: hands the rooms near the player to the shader (near-light-rules.js has the rules and the shader's
// part): those built inside their houses whose door is open or who hold the player, and a place's separate room.
import {T} from './art.js'
import {ROOMS,PER_ROOM,lightRoom,pack,openness,roomGlsl,boxGlsl,patchChunks} from './near-light-rules.js'
import {rooms} from './interiors.js'
import {openNow} from './daypart.js'
import {isWebGPU} from './renderer-rules.js'
import {G,onFrame,testApi,w,renderer} from './game.js'

// [0]: -, the number of rooms, -, -; then the rooms. One array for every material: three.js keeps a typed array as it
// is when it copies the uniforms of a material, so one write here reaches them all.
const FIRST=1,list=new Float32Array((FIRST+ROOMS*PER_ROOM)*4),head=`uniform vec4 nearLights[${list.length/4}];\n`
export const nearLights={value:list},roomBox=head+boxGlsl(FIRST) // for ao.js
const C=T.ShaderChunk
Object.assign(C,patchChunks(C,head+roomGlsl(FIRST)))
for(const s of Object.values(T.ShaderLib))if(s.uniforms?.directionalLights)s.uniforms.nearLights=nearLights
T.UniformsLib.lights.nearLights=nearLights

// A room's numbers are worked out once: interiors.js makes a new record for a new room.
const known=new WeakMap()
let apart=null,apartOf=null
function own(rec){
  let q=known.get(rec)
  if(!q)known.set(rec,q=lightRoom({f:rec.f,y0:rec.y0,h:rec.h,place:rec.place,size:rec.size}))
  return q
}
let count=0
const put=q=>{if(count<ROOMS)pack(list,FIRST+PER_ROOM*count++,q)}
// After the doors have swung (doors.js) and before the frame is drawn.
onFrame(503,()=>{
  count=0
  const shell=w.game&&(w.game.shell||w.shell)
  if(shell){
    if(apartOf!==shell){apartOf=shell;apart=lightRoom({...shell,closed:true})}
    put(apart)
  }else if(!w.game)for(const rec of rooms()){
    const q=own(rec)
    q.open=openness(rec.open,openNow(rec.place))
    if(rec.g.visible||q.open>0)put(q)
  }
  list[1]=isWebGPU(renderer)?0:count
})
testApi({nearLight:{list,get rooms(){return list[1]},of:()=>G.indoor?.f?own(G.indoor):apart}})
