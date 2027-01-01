// B1222 + B1203: hands the rooms near the player to the shader (near-light-rules.js has the rules and the shader's
// part): those built inside their houses whose door is open or who hold the player, and a place's separate room.
// B1210, B1221, B1226: and the street lamps, lit signs and adverts nearest the camera, which night.js offers each frame.
import {T} from './art.js'
import {ROOMS,PER_ROOM,LAMPS,CARS,CAR,lightRoom,pack,packCover,openness,roomGlsl,boxGlsl,patchChunks,patchMirror,nearGlsl,nearest,lampsFor,shareAt,packLamp,PER_LAMP} from './near-light-rules.js'
import {rooms} from './interiors.js'
import {openNow} from './daypart.js'
import {G,onFrame,testApi,w,renderer} from './game.js'

// [0]: the number of lamps, that of rooms, how much a hall's picture shows (B1248), -; then the rooms, then the lamps. One array for every material: three.js keeps a typed array as it
// is when it copies the uniforms of a material, so one write here reaches them all.
const FIRST=1,LIT=FIRST+ROOMS*PER_ROOM,list=new Float32Array((LIT+(LAMPS+CARS)*PER_LAMP)*4),head=`uniform vec4 nearLights[${list.length/4}];\n`
export const nearLights={value:list},roomBox=head+boxGlsl(FIRST) // for ao.js
T.everywhere(({ShaderLib,UniformsLib})=>{for(const q of [UniformsLib.lights,...Object.values(ShaderLib).map(s=>s.uniforms).filter(u=>u.directionalLights)])q.nearLights=nearLights})
T.forWebGL(({ShaderChunk:C})=>Object.assign(C,patchChunks(C,head+roomGlsl(FIRST),LIT)))
// B2002: for our own renderer the rooms and lamps are a piece by itself, which own/text.js sets after its lights, and with it what a surface mirrors.
Object.assign(T.ShaderChunk,patchMirror(T.ShaderChunk),{near_lights:nearGlsl(head+roomGlsl(FIRST),LIT,'SECTION_SPLIT')})

// A room's numbers are worked out once: interiors.js makes a new record for a new room.
const known=new WeakMap()
let apart=null,apartOf=null
// B1248 (room-mirror.js): a built room's numbers, those of the separate room one is in, the covered places nearby.
export const covers=[],recordOf=rec=>own(rec),apartNow=()=>w.game&&apartOf&&apartOf===(w.game.shell||w.shell)?apart:null
// top: how high the ceiling hangs that carries a grid of lamps (near-light-rules.js GRID), 0 without one.
export const setHall=(share,top=0)=>{list[2]=share;list[3]=top}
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
  if(!w.game)for(const q of covers)if(count<ROOMS&&q.mirror>0)packCover(list,FIRST+PER_ROOM*count++,q)
  list[1]=count
})
// night.js: start() with the frame's first lamp (whether there are any this frame: the tier, no minigame), then
// near.offer(distance) for each light, then lampsDone().
const near=nearest(),coming=Array.from({length:CARS},()=>({d:0,x:0,y:0,z:0,r:0,g:0,b:0,reach:0,foot:0,hood:false,dx:0,dy:0,dz:0,half:0,cut:0}))
let cars=0,taken=0,most=0
// B2410: the headlights' own places: offerCar(share) gives the next one's record to fill, share: how near it is (near-light-rules.js carShare).
export function offerCar(share){
  if(!most||cars>=CARS)return null
  taken+=CAR.take*Math.min(1,share*4);return coming[cars++]
}
export const offer=near.offer
export function lampsStart(on){
  most=on?lampsFor(G.quality):0;cars=taken=0
  near.start(most);return most>0
}
export function lampsDone(){
  const cut=near.cutWith(taken);let n=0
  for(let i=0;i<near.count&&near.list[i].d<cut;i++)packLamp(list,LIT+PER_LAMP*n++,near.list[i],shareAt(near.list[i].d,cut))
  for(let i=0;i<cars;i++)packLamp(list,LIT+PER_LAMP*n++,coming[i],1)
  list[0]=n
}
testApi({nearLight:{list,get lamps(){return list[0]},near,get cars(){return coming.slice(0,cars)},get rooms(){return list[1]},of:()=>G.indoor?.f?own(G.indoor):apart}})
