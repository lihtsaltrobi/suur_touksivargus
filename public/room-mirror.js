// B1248: the room's own picture in smooth things (room-mirror-rules.js has the rules): picks the room that gets it, has
// skylight.js draw it beside the sky's, and hands near-light.js how much of it shows. Nothing here allocates per frame.
import {HALLS,LOOK,cover,roomLook,slot,step} from './room-mirror-rules.js'
import {roomPicture,stats as sky} from './skylight.js'
import {recordOf,apartNow,covers,setHall} from './near-light.js'
import {rooms} from './interiors.js'
import {daylightAt} from './clock.js'
import {box,frame,world,middle} from './kapajev-rules.js'
import {G,onFrame,testApi,w,p,floor,renderer} from './game.js'

// Kapajev's garage stands on the ground of its tile: its height is asked for when one comes near.
const garage=(()=>{
  const at=world(box.u1,box.v)
  return cover({...at,a:frame.a+Math.PI/2,wide:box.w+box.wall*2,deep:box.u1-box.u0+box.wall,h:box.h+.4,
    colours:{wall:0x3b3a37,floor:0x77746d,ceiling:0x262524,goods:[0x5d646b,0x7b4a2c,0x8a6a44],band:[.4,1.9,.9,.5]}})
})()
const state=slot(),stats={drawn:0,ms:0,maxMs:0}
let last,forced=null,first=true,by=null,looked=-1
const options={dt:0,day:1,cut:false,draw(q){
  const t0=performance.now()
  roomPicture(roomLook(q,options.day))
  stats.drawn++;stats.ms=+(performance.now()-t0).toFixed(2);stats.maxMs=Math.max(stats.maxMs,stats.ms)
}}
// The room whose picture is wanted: the one the player is in, else the nearest with its door open.
function wanted(){
  if(w.game)return apartNow()||HALLS[w.game.id]||null
  const inside=G.indoor
  if(inside&&!inside.f)return HALLS[inside.id]||null
  if(inside)return recordOf(inside)
  // The open doors nearby are looked over a few times a second (rooms() makes a list).
  if(G.elapsed-looked>.2||G.elapsed<looked){
    looked=G.elapsed;by=null
    let best=LOOK.near
    for(const r of rooms()){const d=Math.hypot(r.at.x-p.x,r.at.z-p.z);if(r.open>.02&&d<best){best=d;by=r}}
  }
  if(by)return recordOf(by)
  return covers.includes(garage)?garage:null
}
// After near-light.js has its rooms (503).
onFrame(504,dt=>{
  // A lost and restored graphics context lost the picture too.
  if(first){first=false;renderer.domElement.addEventListener('webglcontextrestored',()=>{state.on=null;state.share=0})}
  const on=sky.tier==='ibl'&&forced!==false,q=on?wanted():null,at=garage.f
  // The garage is offered while the player is about.
  const about=!w.game&&Math.hypot(at.x-p.x,at.z-p.z)<60
  if(about!==covers.includes(garage)){if(about)covers.push(garage);else covers.length=0}
  if(about)garage.y0=floor(middle.x,middle.z)
  options.dt=dt;options.day=daylightAt(G.minutes);options.cut=last!==w.game;last=w.game
  const old=state.on
  if(on)step(state,q,options);else state.share=0
  if(old&&old!==state.on&&!old.deep)old.mirror=0
  if(state.on&&!state.on.deep)state.on.mirror=state.share
  const hall=state.on?.deep?state.on:null
  setHall(hall?state.share:0,hall?.storey?Math.max(0,Math.round(p.y/hall.storey))*hall.storey+hall.h:0)
})
testApi({roomMirror:{state,stats,garage,get on(){return forced!==false},set on(v){forced=v}}})
