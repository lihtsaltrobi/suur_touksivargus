// B905: now and then a hitchhiker thumbs a ride on Tartu maantee. Stop beside
// them in any vehicle with a free seat, E takes them aboard, and at their real
// destination they get out and tip. E on a stop halfway, a wreck or leaving the
// vehicle puts them out with nothing. p.hitch seats them for every client.
import {board} from './boards.js'
import {fit,about} from './goal-rules.js'
import {group,figure,cyl,orb,dispose} from './art.js'
import {stand as bystander} from './bystanders.js' // B1528
import {capacity,sit} from './seats.js'
import {settle} from './cycle-pose.js'
import {pose} from './cycle-rules.js'
import {tartu,canPick,arrived,tip,goalFor,roadside,freeSeat,left,hitchOf} from './hitch-rules.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import {inside} from './city.js'
import {G,onFrame,onPrompt,ask,testApi,deed,p,w,net,town,scene,stats,outside,distance,everybody,seldom} from './game.js'
import {earn} from './earn.js'

// B2276: a story person in a seat, by look: (o) => the figure on o (island-work.js gives Kihnu Manni).
export const special={}
const every=18,wait=150
let phase='',spot=null,goal=null,look=0,type='',metres=0,next=every,standing=null,flag=null,leaving=[]
const seated=new Map()
const ways=()=>[...town.tiles.values()].flatMap(t=>t.ways)
const vehicle=()=>!w.game&&!p.seat&&capacity(p.ride)>0
const free=()=>freeSeat(w.others,net.id,p.ride,!!p.nav)

function clear(){
  if(standing)dispose(standing)
  standing=null;spot=null;phase=''
  if(w.destination===goal)w.destination=null
  goal=null;if(flag)flag.visible=false
  delete p.hitch;next=G.elapsed+every
}
// The hitchhiker on the verge: arm out to the road, thumb up, a card with where to.
function stand(at,to,r=Math.random){
  clear()
  spot={x:at.x,z:at.z,y:town.height(at.x,at.z),a:at.a};goal=to;look=Math.floor(r()*4)%4;phase='wait'
  standing=group(outside,spot.x,spot.y,spot.z,spot.a)
  const body=standing.body=bystander(figure(standing,look))
  const {arms,forearms}=body.userData.joints
  arms[1].rotation.set(-.25,0,1.15);forearms[1].rotation.set(0,0,.4)
  orb(forearms[1],0xffc28d,.02,-.36,0,.06,.13,.06)
  // B2444: the town on a piece of cardboard held before the chest.
  arms[0].rotation.set(.55,0,-.1);forearms[0].rotation.set(1.05,0,.25)
  board(standing,to.name,-.04,1.1,-.46,Math.min(.95,.34+to.name.length*.07),.3,'#cfa870','#2a2014',{post:'',deep:.02,wood:0xb98f58})
  folk(standing,{name:'Hääletaja',model:body,role:true,lines:['Kas sõidad '+to.name+' poole?','Autoga oleks kiirem, tead.']}) // B1920
  return spot
}
// Out on the kerb side, walking off.
function alight(){
  const a=p.a,o=figure(outside,look)
  o.position.set(p.x+Math.cos(a)*1.7,p.y,p.z-Math.sin(a)*1.7);o.rotation.y=a-Math.PI/2
  folk(o,{name:'Hääletaja',lines:['Aitäh sõidu eest!']})
  leaving.push({o,t:0,dx:Math.cos(a),dz:-Math.sin(a)})
}
function pick(){
  const at=free()
  if(!at)return toast('Pole vaba kohta')
  if(standing)dispose(standing)
  standing=null;phase='ride';type=p.ride
  metres=Math.round(Math.hypot(goal.x-p.x,goal.z-p.z))
  p.hitch={at,look}
  if(!w.destination)w.destination=goal
  toast('Hääletaja peal · '+goal.name+' · '+metres+' m');net.update()
}
function drop(note){
  if(phase!=='ride')return
  alight();clear();toast(note);net.update()
}
function pay(){
  const t=tip(metres)
  earn(stats,t,'hitch');alight();clear();deed('hitch')
  toast('Aitäh, et peale võtsid! +€'+t);net.update()
}

// Pick up beside them, or let them out on a stop before the destination.
onPrompt(74,()=>phase==='ride'&&p.ride===type&&Math.abs(p.speed||0)<1.6&&ask('E','Lase hääletaja maha · '+goal.name,()=>drop('Hääletaja läks maha · tasu pole')))
onPrompt(75,function offerRide(){
  if(phase!=='wait'||isDown(standing)||!vehicle()||!canPick(p.speed,distance(spot)))return false
  return free()?ask('E','Võta hääletaja peale · '+goal.name,pick):ask('E','Hääletaja · pole vaba kohta',()=>toast('Pole vaba kohta'))
})
onFrame(245,dt=>{
  for(const l of leaving){
    if(isDown(l.o))continue
    l.t+=dt
    // Not through a wall (B1010).
    const x=l.o.position.x+l.dx*1.3*dt,z=l.o.position.z+l.dz*1.3*dt
    if(!G.walls.some(b=>inside(b,x,z)&&b.h>l.o.position.y+.9)){l.o.position.x=x;l.o.position.z=z}
    l.o.userData.animate?.(l.t,true,false,false)
    if(l.t>4)dispose(l.o)
  }
  leaving=leaving.filter(l=>l.t<=4)
  if(phase==='ride'){
    const why=left(p,type)
    if(why)return drop(why==='wreck'?'Romu · hääletaja läks maha':'Hääletaja läks maha · tasu pole')
    const d=distance(goal)
    flag??=marker()
    flag.visible=d<300
    if(flag.visible)flag.position.set(goal.x,town.height(goal.x,goal.z),goal.z)
    if(arrived(p.speed,d))pay()
    return
  }
  if(phase==='wait'){
    standing.body.userData.animate?.(G.elapsed,false,false,false)
    const {arms,forearms}=standing.body.userData.joints
    arms[1].rotation.set(-.25,0,1.15);forearms[1].rotation.set(0,0,.4)
    if(distance(spot)>260||G.elapsed-spot.t>wait)clear()
    return
  }
  // Now and then, while driving near Tartu maantee.
  if(G.elapsed<next||!vehicle()||w.game)return
  next=G.elapsed+every
  if(Math.random()<.5)return
  const at=roadside(ways(),p.x,p.z),to=at&&goalFor(at.x,at.z)
  if(to){stand(at,to);spot.t=G.elapsed}
})
function marker(){
  const g=group(outside)
  cyl(g,0xffcf21,0,.19,0,4,.09,4)
  return g
}
onFrame(302,()=>{
  if(w.game||phase!=='ride')return seldom
  const d=distance(goal)
  G.goal('hitch',fit('Vii hääletaja: ',goal.name,' · '+(d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km')))
})
// Every hitchhiker sits in their driver's interpolated vehicle, on every client.
const seen=new Set()
onFrame(475,()=>{
  seen.clear()
  for(const q of w.game?[]:everybody()){
    const h=q===p?p.hitch&&hitchOf(p):hitchOf(q),car=h&&G.actors.get(q===p?'me':q.id)
    if(!car)continue
    const id=q===p?'me':q.id,key=q.ride+h.look
    let o=seated.get(id)
    if(o?.key!==key){if(o)dispose(o);o=group(scene);o.key=key;o.body=special[h.look]?.(o)||figure(o,h.look%4,undefined,q.ride==='Bolt');seated.set(id,o)}
    sit(o,car,q.ride,h.at,G.elapsed);seen.add(id)
    if(q.ride==='Sidecar'&&h.at===1)settle(o.body.userData.joints,pose('Boat')) // B2276: low in the boat
  }
  for(const [id,o] of seated)if(!seen.has(id)){dispose(o);seated.delete(id)}
})
about('hitch',{to:()=>phase==='ride'?goal:null})
testApi({hitch:{
  get phase(){return phase},get goal(){return goal},get spot(){return spot},get metres(){return metres},
  // Put a hitchhiker on the nearest Tartu maantee verge, wanting to go somewhere 0.5–3 km off.
  spawn(){const at=roadside(ways(),p.x,p.z,()=>0,0,400),to=at&&goalFor(at.x,at.z,()=>0);if(!to)return null;stand(at,to);spot.t=G.elapsed;return spot},
  seated:()=>[...seated.keys()],prompt:()=>G.action?.label,tartu:()=>ways().filter(x=>tartu(x.name)).length
}})
