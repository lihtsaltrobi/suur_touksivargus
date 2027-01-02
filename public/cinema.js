// B1135: the cinematic camera (cinema-rules.js), the third view of the , key (first-person.js). After every module
// has placed the camera it takes over: by the road, high above, low at the bumper or alongside a vehicle; round the
// player on foot; cut to a new shot every few seconds or when a house comes between. Black bars frame the picture.
// Aiming, rooms, seats, boats, aircraft and the drone keep their own cameras.
import {shots,lens,pick,place,over,length} from './cinema-rules.js'
import {cinematic} from './first-person.js'
import {nearby} from './shoulder.js'
import {inside} from './city.js'
import {aiming} from './weapons-play.js'
import {active as film} from './cutscene.js'
import {G,onFrame,p,w,camera,copter,floor,roof,testApi,seldom} from './game.js'

let shot=null,age=0,last='',looked=0,bars=null
export const filming=()=>!!shot
const allowed=()=>cinematic()&&!w.game&&!G.indoor&&!G.passenger&&!p.seat&&!copter.flying&&!G.boat&&!G.flight&&!G.cabin&&!G.bino&&!aiming()&&!film()
const target=()=>({x:p.x,y:(p.y||0)+(p.ride?1:1.1),z:p.z,a:p.a,speed:p.speed||0})
function where(s,t,a){
  if(s.orbit){const turn=s.from+s.turn*a;return {x:t.x+Math.sin(turn)*s.radius,y:t.y+s.y-1.1,z:t.z+Math.cos(turn)*s.radius}}
  return s.fixed?{x:s.x,y:s.y,z:s.z}:{x:t.x+s.dx,y:t.y+s.dy,z:t.z+s.dz}
}
// Nothing tall between the camera and the target, and the camera not inside anything.
function clear(c,t){
  const len=Math.hypot(t.x-c.x,t.z-c.z),walls=nearby(G.walls||[],(c.x+t.x)/2,(c.z+t.z)/2,len/2+2)
  for(let u=0;u<=len-1.2;u+=.8){
    const k=len?u/len:0,x=c.x+(t.x-c.x)*k,z=c.z+(t.z-c.z)*k,y=c.y+(t.y-c.y)*k
    if(walls.some(b=>inside(b,x,z,.1)&&roof(b,x,z)>y&&!(b.base>y)))return false
  }
  return true
}
function cut(t){
  const list=p.ride?shots.ride:shots.foot
  for(let i=0;i<6;i++){
    const type=pick(list,last,Math.random()),s={type,...place(type,t,Math.random()<.5?1:-1,Math.random()),life:length(Math.random())}
    const c=where(s,t,0)
    if(s.fixed)s.y=c.y=Math.max(c.y,floor(c.x,c.z,t.y+1)+.4)
    if(clear(c,t)){shot=s;age=0;last=type;return true}
  }
  return false
}
let shown=null
function frame(on){
  if(on===shown)return // B2423: asked in every picture; the app's own page model works each write out anew
  shown=on
  if(!bars){bars=document.createElement('div');bars.id='cinebars';(document.getElementById('game')||document.body.firstChild).after(bars)} // over the picture, under the HUD
  bars.classList.toggle('on',on);document.body.classList.toggle('cinema',on)
}
onFrame(590,dt=>{
  if(!allowed()){if(shot){shot=null;frame(false)}return seldom}
  const t=target()
  age+=dt;looked+=dt
  const c0=shot&&where(shot,t,age)
  const kinds=p.ride?shots.ride:shots.foot // getting in or out of a vehicle cuts too
  const gone=!shot||!kinds.includes(shot.type)||over(shot,age,Math.hypot(t.x-c0.x,t.z-c0.z))||looked>.25&&(looked=0,!clear(c0,t))
  if(gone&&!cut(t)){if(shot){shot=null;frame(false)}return}
  frame(true)
  const c=where(shot,t,age)
  if(!shot.fixed)c.y=Math.max(c.y,floor(c.x,c.z,t.y+1)+.3)
  camera.position.set(c.x,c.y,c.z);camera.lookAt(t.x,t.y,t.z)
  const fov=lens[shot.type];if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  const me=G.actors?.get('me');if(me&&!p.ride)me.visible=true
})
testApi({cinema:()=>({on:!!shot,type:shot?.type||'',age:+age.toFixed(2),fixed:!!shot?.fixed})})
