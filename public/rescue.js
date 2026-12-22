// B1194 (M127): fire engines to the burning wrecks (rescue-rules.js; the fires are blaze.js's). Local to this
// player's session, like the police and the ambulance (wounds.js): each player sees its own engine put the fire out.
import {box,orb,group,vehicle,sign,dispose} from './art.js'
import {blender} from './sport-model.js'
import {rescueLetters} from './trucks-art.js'
import {bulbs} from './patrol.js'
import {puff} from './puffs.js'
import {burning,douse} from './blaze.js'
import {arrivalSpot,approach,lineOfSight} from './police.js'
import {toast} from './hud.js'
import {G,onFrame,testApi,p,w,town,outside,floor} from './game.js'
import {wants,next,start,speed,stopAt,jet,along,drift,flash,out,most} from './rescue-rules.js'

const engines=[],v={sent:0,doused:0,drops:0,engines}
function build(){
  const g=group(outside)
  vehicle(g,'FireEngine',0xc81d25) // trucks-art.js
  if(blender.Lorry){g.add(rescueLetters());return {g,lights:bulbs(g,.6,2.885,-3.15)}} // B1820: on the bar of the model
  box(g,0x1d2733,0,2.8,-3.15,1.5,.1,.32)
  const lights=[orb(g,0x3d8bff,-.5,2.92,-3.15,.32,.2,.3),orb(g,0x3d8bff,.5,2.92,-3.15,.32,.2,.3)]
  sign(g,'PÄÄSTE',0,3.7,.6,2.2,.48,'#ffffff','#c81d25',true)
  return {g,lights}
}
function send(f){
  const ways=town.current(f.x,f.z)?.ways||[],y=floor(f.x,f.z)+1.2
  const [x,z]=start(ways,f.x,f.z,(X,Z)=>lineOfSight({x:X,y,z:Z},{x:f.x,y,z:f.z},G.walls))||arrivalSpot(ways,{x:f.x,z:f.z,y,a:Math.atan2(f.x-p.x,f.z-p.z)},G.walls)
  const {g,lights}=build()
  g.position.set(x,floor(x,z),z)
  const e={g,lights,fire:f,from:{x,z},phase:'come',since:G.elapsed,due:0}
  f.engine=e;engines.push(e);v.sent++
  if(Math.hypot(f.x-p.x,f.z-p.z)<60)toast('Fire engine on its way')
}
onFrame(507,dt=>{
  const now=G.elapsed
  if(!w.game&&p.room==='city'&&engines.length<most)for(const f of burning())if(wants(f,p.x,p.z,now)){send(f);break}
  for(let i=engines.length;i--;){
    const e=engines[i],q=e.g.position,f=e.fire
    for(let k=0;k<2;k++)e.lights[k].visible=flash(now,k)
    const d=Math.hypot(q.x-f.x,q.z-f.z),phase=next(e,d,now)
    if(phase!==e.phase){e.phase=phase;e.since=now;if(phase==='wait'){douse(f,out);v.doused++}}
    if(phase==='gone'){dispose(e.g);engines.splice(i,1);continue}
    const to=phase==='leave'?e.from:f,a=Math.atan2(q.x-to.x,q.z-to.z),left=Math.hypot(q.x-to.x,q.z-to.z)
    if(phase==='come'||phase==='leave'){
      e.g.rotation.y=a
      approach(q,a,Math.min(Math.max(0,phase==='come'?left-stopAt:left),dt*speed),G.walls);q.y=floor(q.x,q.z)
    }else e.g.rotation.y=a
    if(phase==='spray'){
      // Water from the nozzle over the cab, in an arc on to the fire.
      const ux=-Math.sin(a),uz=-Math.cos(a),y=floor(f.x,f.z)
      e.due+=jet*dt
      for(;e.due>=1;e.due--,v.drops++){
        const s=Math.random()**.8,[x,yy,z]=along(s,q.x+ux*3.4,q.y+3,q.z+uz*3.4,f.x,y+.9,f.z)
        puff('spray',x,yy,z,ux*drift,uz*drift,.7+s*.6)
      }
    }
  }
})
testApi({rescue:v})
