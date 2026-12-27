// B1784: the two students in love on Tartu's Kaarsild as they are seen: they come, stand by the railing with their arms round
// each other, talk, kiss now and then, look up at whoever walks over the arch and share an umbrella in the rain. All of it
// follows the shared clock (kaarsild-pair-rules.js); that one of them was hit goes through shared-people.js, as with the
// others on the street. E gets a shy word out of them (folk.js).
import {T,group,figure,cyl,box,orb,sign,dispose,hinge} from './art.js'
import {folk,isDown,entryOf} from './folk.js'
import {hitBy,lay} from './shared-people.js'
import {stand} from './bystanders.js'
import {headingOf} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {lay as reachFor} from './hand-place-rules.js'
import {hand} from './guns.js'
import {neck,side,up,down} from './head-turn-rules.js'
import {geometry,material} from './umbrella-art.js'
import {live} from './weather-npc-rules.js'
import {datum} from './streets.js'
import {G,onFrame,testApi,p,w,net,outside,floor,afar,everybody} from './game.js'
import {world,heading,onArch,centre} from './kaarsild-rules.js'
import {place,people,keys,at,act,remark,worry,wet,here} from './kaarsild-pair-rules.js'

const near=130,far=160,step=.08 // step: the walkway's surface over the deck's measured line
let pair=null,things=null,umbrella=null,held=null // held: a moment the checks hold it at, s
const v=new T.Vector3(),pivot=new T.Vector3(),swing=new T.Quaternion(),lean=new T.Euler(0,0,0,'XYZ')
function make(){
  pair=people.map((q,n)=>{
    const g=stand(group(outside),true),body=figure(g,n,q.profile);g.name=q.name
    // Struck down they land on the walkway, not in the railing.
    folk(g,{name:q.name,model:body,lines:q.shy,off:[n?1.15:-1.15,-.45],hit:hitBy(keys[n],g)})
    return {n,g,body,j:body.userData.joints,look:{yaw:0,pitch:0,roll:0,lean:.02,turn:0},sign:null,text:''}
  })
  // Beside them by the railing: a student cap in made-up colours and a thermos.
  const q=world(place.s-.85,place.v+.2);things=group(outside,q.x,0,q.z,heading);things.name='Müts ja termos';things.scale.setScalar(.85)
  cyl(things,0xe58fb0,0,.035,0,.25,.07,.25);cyl(things,0x2f9c95,0,.085,0,.31,.045,.31);cyl(things,0xf4f1e6,0,.055,0,.262,.016,.262)
  box(things,0x22242c,0,.012,-.14,.17,.014,.09);orb(things,0xf4f1e6,0,.11,0,.03,.02,.03)
  cyl(things,0x3b6ea5,.02,.13,.32,.085,.26,.085);cyl(things,0xc9ced6,.02,.285,.32,.075,.06,.075)
  umbrella=new T.Mesh(geometry(2),material(2));umbrella.castShadow=true;umbrella.visible=false;outside.add(umbrella)
}
function clear(){for(const o of pair)dispose(o.g);dispose(things);umbrella.removeFromParent();pair=things=umbrella=null} // its shape and paint are everybody's
function words(o,text){
  if(entryOf.get(o.g)?.bubble)text='' // they are answering somebody
  if(text===o.text)return
  o.text=text;if(o.sign)dispose(o.sign)
  o.sign=text?sign(o.g,text,0,umbrella.visible?2.85:2.35,0,Math.min(4.6,.12*text.length+.6),.32,'#ffffff','#172537',true):null
}
// Whoever is up on the arch near them, the same one for every page: {x,y,z} or null.
function climber(){
  let best=null,d=15
  for(const q of everybody()){
    if(q.room!=='city'||q.ride||!(onArch(q.x,q.z,(q.y??-99)+datum)?.up>1.6))continue
    const e=Math.hypot(q.x-pair[0].g.position.x,q.z-pair[0].g.position.z);if(e<d){d=e;best=q}
  }
  return best
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// The head's yaw and pitch towards a point of the world, as far as a neck turns.
function towards(o,x,y,z){
  o.g.worldToLocal(v.set(x,y,z))
  return [clamp(headingOf(v.x,v.z),-side,side),clamp(Math.atan((v.y-1.5)/Math.max(.4,Math.hypot(v.x,v.z))),-down,up)]
}
// The palm of arm i at a point of `body` (its own, or the other's). out: how far the elbow is lifted out to the side, radians.
function hold(o,i,body,x,y,z,out=0){
  const arm=o.j.arms[i]
  body.localToWorld(v.set(x,y,z));o.j.body.worldToLocal(v).sub(arm.position);reachFor(arm,o.j.forearms[i],v)
  if(out)arm.quaternion.premultiply(swing.setFromAxisAngle(v.normalize(),i?-out:out))
}
function pose(o,other,now,dt,up1,rain){
  const {g,j,look,n}=o,man=!n
  let yaw=0,pitch=man?-.12:.1,roll=0,bend=.02,turn=0
  const answers=entryOf.get(g)?.bubble,fallen=isDown(other.g),still=!o.q.walking
  if(answers)[yaw,pitch]=towards(o,p.x,p.y+1.5,p.z)
  else if(fallen)[yaw,pitch]=towards(o,other.g.position.x,other.g.position.y+.3,other.g.position.z)
  else if(up1&&still){[yaw,pitch]=towards(o,up1.x,up1.y+1.2,up1.z);turn=(man?1:-1)*.2}
  else if(still){
    const {kiss,hug,river}=now
    yaw=(man?-1:1)*.9*river;turn=(man?-1:1)*.08*river
    pitch=pitch*(1-river)+(man?-.1:.12)*kiss;roll=(man?.2:.2)*kiss;bend=.02+.035*hug+.085*kiss
  }
  const k=held==null?1-Math.exp(-dt*6):1;for(const [name,to] of [['yaw',yaw],['pitch',pitch],['roll',roll],['lean',bend],['turn',turn]])look[name]+=(to-look[name])*k
  j.body.rotation.x-=look.lean;j.body.rotation.y+=look.turn;hinge(j.body)
  if(j.head){lean.set(look.pitch,look.yaw,look.roll,'YXZ');j.head.rotation.copy(lean);j.head.position.set(0,neck,0).sub(pivot.set(0,neck,0).applyEuler(lean))}
  o.body.userData.eyes.blink(G.elapsed,still&&now.kiss>.6&&!up1&&!answers&&!fallen)
}
function arms(o,other,rain){
  const still=!o.q.walking,b=other.j.body
  if(still&&!isDown(other.g)){
    if(o.n){hold(o,0,b,.21,1.52,.06,1.15);hold(o,1,b,-.21,1.52,.06,1.15)} // on his shoulders
    else{hold(o,0,b,.27,1.12,.08);if(!rain)hold(o,1,b,-.27,1.12,.08)} // round her waist
  }
  if(rain&&!o.n)hold(o,1,o.j.body,.33,1.27,-.3)
}
onFrame(325.6,dt=>{
  const d=Math.hypot(p.x-centre.x,p.z-centre.z),m=G.minutes??720
  if(!pair){if(d>near||p.room!=='city'||w.game||!here(m))return afar(d,near);make()}
  else if(d>far||p.room!=='city'||w.game||!here(m))return clear()
  const t=held??net.now()/1000,now=act(t),up1=climber(),rain=wet(live.mood)
  for(const o of pair){
    const q=o.q=at(o.n,m),x=world(q.s,q.v)
    lay(keys[o.n],o.g)
    if(isDown(o.g))continue
    o.g.position.set(x.x,floor(x.x,x.z)+step,x.z)
    // heading lays a box along the bridge by its +z; a figure looks along its -z.
    o.g.rotation.y=heading+Math.PI+q.turn
    o.gait??={position:o.g.position,userData:o.body.userData};stepNpc(o.gait,G.elapsed,o.n)
  }
  things.visible=!pair[0].q.walking;things.position.y=floor(things.position.x,things.position.z)+step // the deck's tile may come after them
  for(const o of pair)if(!isDown(o.g))pose(o,pair[1-o.n],now,dt,up1,rain)
  for(const o of pair)o.g.updateMatrixWorld(true)
  for(const o of pair)if(!isDown(o.g))arms(o,pair[1-o.n],rain)
  const says=up1?remark(t):now.said
  for(const o of pair){
    const other=pair[1-o.n],lies=isDown(o.g)
    words(o,lies||o.q.walking?'':isDown(other.g)?worry:says&&says.who===o.n?says.text:'')
  }
  // The umbrella stands up from his hand and leans over both.
  const [him]=pair;umbrella.visible=rain&&!isDown(him.g)
  if(umbrella.visible){
    him.j.forearms[1].updateWorldMatrix(true,false);him.j.forearms[1].localToWorld(umbrella.position.set(...hand))
    umbrella.rotation.set(-.04,him.g.rotation.y,.24,'YXZ')
  }
})
testApi({kaarsildPair:{hold(t){held=t},get here(){return !!pair},
  get list(){return pair?.map(o=>({name:o.g.name,x:o.g.position.x,y:o.g.position.y,z:o.g.position.z,a:o.g.rotation.y,walking:o.q.walking,down:isDown(o.g),text:o.text,look:{...o.look}}))||[]},
  get climber(){return !!pair&&!!climber()},get umbrella(){return !!umbrella?.visible},
  get objects(){return pair}}})
