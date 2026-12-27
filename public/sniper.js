// B1511: the sniper rifle on top of Pikk Hermann (sniper-rules.js). E round the foot of the tower takes the stairs up,
// the hatch takes them down. Up top the rifle lies on its rack: taken (not in peaceful mode), the arsenal's Snaiper is
// in hand with its own rounds (weapons-play.js armed()), and balloons drift over the park below. They are locals
// (local-npcs.js), so the shot that hits a walker hits them too; a pop scores and asks the server for the pay. Off the
// platform, or peaceful, the rifle goes back on the rack. Everything is local to this browser; the balloons are
// built and moved only while the rifle is in hand.
import {group,box,cyl,orb} from './art.js'
import {locals} from './local-npcs.js'
import {tower} from './flag-rules.js'
import {lift,door,hatch,rack,face,reach,onTop,keepOn,zooms,zoomStep,zoomCycle,sway,breath,breathe,balloons,balloon,path,targetAt,
  respawn,points,lines} from './sniper-rules.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onFrame,onKey,onPrompt,onSetup,testApi,ask,p,w,net,town,outside,distance,floor,down,ui,afar} from './game.js'

let stand=null,gun=null,up=false,clock=0,score=0,pops=0,paid=0,hold=false,still=false
let swayed={yaw:0,pitch:0},last=null
const targets=[]
const tile=()=>town.current(tower.x,tower.z)
const topY=()=>tile()?.built?town.height(tower.x,tower.z)+tower.h+lift:null

// The rack: two trestles and the rifle across them, its barrel to the field.
function build(){
  stand=group(outside);stand.name='Snaipripüssi alus'
  const wood=0x7a5232,steel=0x3d4350,olive=0x47543f
  for(const u of [-.45,.45]){box(stand,wood,u,.45,0,.08,.9,.5);box(stand,wood,u,.88,0,.12,.06,.62)}
  gun=group(stand,0,.98,0)
  box(gun,olive,-.35,0,0,.5,.12,.09);box(gun,olive,.05,0,0,.35,.1,.08);box(gun,steel,.6,.01,0,.8,.04,.04)
  cyl(gun,steel,0,.1,0,.07,.36,.07).rotation.z=Math.PI/2
  stand.rotation.y=face+Math.PI/2 // the barrel (+x) points out to the field
}
function makeBalloon(slot){
  const g=group(outside);g.name=lines.pop;g.visible=false
  const s=path(slot,0),skin=orb(g,s.color,0,balloon.string+balloon.r,0,balloon.r*2,balloon.r*2.3,balloon.r*2)
  skin.castShadow=false;skin.material=skin.material.clone() // its own colour, changed at each new path
  cyl(g,0xeeeeee,0,balloon.string/2,0,.02,balloon.string,.02).castShadow=false
  const b={slot,spec:s,g,skin,gone:0}
  b.local={actor:g,name:lines.pop,talk:false,hit:kind=>pop(b,kind)}
  locals.add(b.local)
  targets.push(b)
}
function pop(b,kind){
  if(!b.g.visible||b.local.down)return
  b.local.down=true;b.gone=clock+respawn;b.g.visible=false
  const d=Math.hypot(b.g.position.x-tower.x,b.g.position.z-tower.z)
  sound.pop(distance(b.g.position),b.g.position)
  pops++
  // Only the rifle's shot from up here scores. strike() names the local in its toast, so the score goes in the name.
  if(kind!=='shot'||!G.rifle||!up){b.local.name=lines.pop;return}
  const n=points(d);score+=n
  b.local.name=lines.pop+' · +'+n+' p · kokku '+score
  if(net.online)net.send({sniper:{pop:n}})
}
function place(top){
  for(const b of targets){
    if(b.local.down&&clock>=b.gone){
      b.spec=path(b.slot,b.spec.round+1);b.local.down=false;b.local.name=lines.pop
      b.skin.material.color.set(b.spec.color)
    }
    const q=targetAt(b.spec,clock,top)
    b.g.position.set(q.x,q.y,q.z)
    b.g.visible=!b.local.down
  }
}
function climbUp(){
  const top=topY()
  if(top==null)return
  Object.assign(p,{x:hatch.x,z:hatch.z,y:top,a:face})
  G.vy=0;G.grounded=true;G.air=0;up=true
  sound.blip();toast(lines.up)
}
function climbDown(){
  if(G.rifle)drop(lines.dropped)
  up=false
  Object.assign(p,{x:door.x,z:door.z,y:floor(door.x,door.z)+.09,a:face+Math.PI})
  G.vy=0;G.grounded=true;G.air=0
}
function take(){
  if(p.chill)return toast(lines.chill)
  G.rifle={level:0,fov:zooms[0].fov,left:breath.hold,steady:false}
  w.fists=false;score=0
  toast(lines.taken)
}
function drop(text){
  G.rifle=null;G.aimHeld=false;swayed={yaw:0,pitch:0}
  for(const b of targets)b.g.visible=false
  if(text)toast(text)
}
function zoom(step,cycle=false){
  if(!G.rifle||G.zoom<.5)return false
  const level=cycle?zoomCycle(G.rifle.level):zoomStep(G.rifle.level,step)
  if(level!==G.rifle.level){G.rifle.level=level;G.rifle.fov=zooms[level].fov;toast('Sihik · '+zooms[level].label)}
  return true
}
onSetup(()=>{G.scopeWheel=zoom})
onKey(54.5,e=>{if(e.code==='KeyZ'&&G.rifle&&G.zoom>.5&&!e.repeat){zoom(0,true);return true}})
onFrame(225,dt=>{
  const far=p.room!=='city'||w.game||distance(tower)>320
  if(far){
    if(G.rifle)drop(up?lines.dropped:'')
    up=false
    if(stand)stand.visible=false
    return afar(distance(tower),320)
  }
  const top=topY()
  if(top==null)return
  if(!stand)build()
  stand.visible=true;stand.position.set(rack.x,top,rack.z);gun.visible=!G.rifle
  if(up){
    if(!onTop(p.x,p.z,p.y,top))up=false
    else{const k=keepOn(p.x,p.z);p.x=k.x;p.z=k.z}
  }
  if(G.rifle&&(!up||p.chill||p.ride||p.seat||p.carry||down()))drop(lines.dropped)
  if(!G.rifle)return
  if(!targets.length)for(let i=0;i<balloons;i++)makeBalloon(i)
  if(!hold)clock+=dt
  place(top)
  // Through the scope it sways; Shift holds the breath. Only the change since the last frame turns the view,
  // so the player's own aim stays theirs.
  const scoped=G.zoom>.5&&G.aimHeld,shift=G.keys.has('ShiftLeft')||G.keys.has('ShiftRight')
  const b=breathe(G.rifle.left,dt,scoped&&shift)
  G.rifle.left=b.left;G.rifle.steady=b.steady
  const s=scoped&&!still?sway(G.elapsed,G.rifle.level,b.steady):{yaw:0,pitch:0}
  p.a-=s.yaw-swayed.yaw;G.pitch+=s.pitch-swayed.pitch;swayed=s
})
onPrompt(173.75,()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.carry||down()||ui.modal)return false
  const top=topY()
  if(top==null||distance(tower)>reach.door)return false
  if(!up)return p.y<top-5?ask('E',lines.door,climbUp):false
  if(distance(rack)<reach.rack)return G.rifle?ask('E',lines.put,()=>drop(lines.put)):ask('E',lines.take,take)
  if(distance(hatch)<reach.hatch)return ask('E',lines.hatch,climbDown)
  return false
})
onSetup(()=>{net.onSniper=m=>{
  if(!m||typeof m!=='object')return
  if(Number.isInteger(m.paid))paid+=m.paid
  if(m.paid>0)toast('+€'+m.paid+' · '+lines.pop+' · kokku '+score+' p')
  else if(m.left===0)toast(lines.cap)
  last=m
}})
// For the browser check: up and down, the rifle, balloons held still, and an aim at one of them.
const camera=()=>window.test?.camera
testApi({sniper:{door,hatch,rack,tower,climbUp,climbDown,take,drop,zoom,
  scope(on=true){G.aimHeld=on},freeze(on=true){hold=on;still=on},
  // Turn the view at balloon i's middle (its hit column is a body from the foot up).
  aimAt(i=0){
    const b=targets[i],c=camera()
    if(!b)return null
    const q=b.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
    p.a=Math.atan2(-dx,-dz)
    G.pitch=Math.atan(((c?.position.y??p.y+1.6)-(q.y+1))/d)
    return {d,points:points(Math.hypot(q.x-tower.x,q.z-tower.z))}
  },
  get state(){return {up,held:!!G.rifle,level:G.rifle?.level??null,fov:G.rifle?.fov??null,zoom:G.zoom,top:topY(),score,pops,paid,last,
    balloons:targets.map(b=>({visible:b.g.visible,x:b.g.position.x,y:b.g.position.y,z:b.g.position.z}))}}}})
