// B2014: a step of a mission that is played aboard a tram of its own (special-tram.js; `tram` of a step is its line, the server
// says which vehicle). Here: everybody in the mission is put into its aisle and out of it again, and the passengers of the
// step (`riders`: [{who, x, z, a, sit}], in the tram's own metres) and 0471 are carried along in it. Walking about in there is
// buswalk.js, its inside bus-cabin.js, the fight tram-fight.js with mission-tram-art.js.
import {G,p,w,net,town,outside,floor,onFrame,onUi,seldom,testApi} from './game.js'
import {now,def,inside,me} from './mission.js'
import {up,standing,fling} from './buswalk.js'
import {names} from './busride.js'
import {cabin,toWorld,doorway} from './buswalk-rules.js'
import {seated} from './sit-ease-rules.js'
import {characters} from './scene-rules.js'
import {stepNpc} from './npc-motion.js'
import {towards,step as turnHead,setHead} from './head-turn-rules.js'
import {group,figure,dispose} from './art.js'
import {scooter} from './mission-tricks-art.js'
import {place} from './mission-tram-art.js'
import {bodies} from './mission-talk.js'
import {idOf,isSpecial} from './special-tram.js'
import {start} from './transit.js'

export const BACK=19.6 // where 0471 stands
const onTram=()=>inside()&&!w.game&&p.room==='city'&&!now.view.result?now.view.tram||'':''
const stepNow=()=>def()?.steps[now.view.step]
let fade=null,busy=0,off=0
function dark(on){fade??=document.getElementById('busfade');fade?.classList.toggle('on',on)}
function leave(){
  const v=G.passenger,c=cabin(v.body),s=standing(),d=s&&doorway(c,s.z),at=d?toWorld(c,v.boxes,d.x+1.2,d.z):{x:v.x+Math.cos(v.a)*2.6,z:v.z-Math.sin(v.a)*2.6}
  v.rider=false;G.passenger=null;G.ticket=null
  Object.assign(p,{x:at.x,z:at.z,y:floor(at.x,at.z)+.1});G.vy=0
}
// Stops where it only brakes for a cat have the name of the next one.
function called(v){
  const l=names(v),r=v.r
  if(!r.called){r.called=true;for(let i=r.stops.length-2;i>=0;i--)if(r.jolts[i])l[i]=l[i+1]}
}
onFrame(108.5,()=>{ // the vehicles are on the clock (100), the passenger is carried after this (movement)
  const id=onTram(),v=G.passenger
  if(!id){
    // Still in it when the step is over: the server says where they stand next, in a moment.
    if(v?.r.special&&!w.game){if(!off)off=performance.now();dark(true);if(!inside()||performance.now()-off>1500)leave();return}
    if(off||busy){off=busy=0;dark(false)}
    return seldom
  }
  off=0
  if(v?.id===id&&standing()){if(busy&&performance.now()-busy>450){busy=0;dark(false)}return}
  if(!town.transit.network.routes.length||p.ride||p.seat||G.heli||G.boat||p.swimming)return
  if(!busy){busy=performance.now();dark(true);return}
  if(performance.now()-busy<350)return
  const to=town.transit.ride(id);if(!to)return
  if(v){v.rider=false;G.passenger=null;return} // out of the one before; into this one in the next picture
  G.passenger=to;to.rider=true;to.boarded=to.checked=to.next;to.off=false;to.dest=null;G.ticket=null;G.vehicleLook=0
  p.carry=false;p.moving=false
  up({x:(me()%2?-1:1)*.12,z:16.6-(me()-1)*.85});called(to);busy=performance.now()
  net.update()
})

// ---- Who rides along.
let list=[],key='',scoot=null
function clear(){for(const c of list)dispose(c.g);list=[];if(scoot)dispose(scoot.g);scoot=null;key=''}
bodies.push(who=>{for(const c of list)if(c.who===who&&c.g.visible)return c.g;return null})
onFrame(485.5,dt=>{
  const id=onTram(),v=id&&G.passenger?.id===id?G.passenger:null
  if(!v){if(list.length||scoot)clear();return seldom}
  const s=stepNow(),k=now.view.run+'/'+now.view.step,c=cabin(v.body),time=performance.now()/1000
  if(key!==k){clear();key=k}
  const want=s.riders||[]
  if(!scoot){scoot=scooter('0471',outside,false);return}
  if(list.length<want.length){ // one new figure a picture
    const o=want[list.length],q=characters(def())[o.who],g=group(outside),body=figure(g,q.look.index,q.look.profile)
    list.push({...o,g,body,head:{yaw:0,pitch:0},pose:{position:g.position,userData:body.userData}})
  }
  place(scoot.g,v,c,0,BACK,Math.PI/2);scoot.draw(time,time%8<.5?1:0)
  for(let i=0;i<list.length;i++){
    const o=list[i],j=o.body.userData.joints
    place(o.g,v,c,o.x,o.z,o.a||0,o.sit?.3:0)
    if(!o.sit)stepNpc(o.pose,time,i)
    else{for(let n=0;n<2;n++){j.legs[n].rotation.x=seated.leg;j.shins[n].rotation.x=seated.shin;j.arms[n].rotation.x=seated.arm}o.body.position.y=seated.hips}
    if(!o.away&&j.head){const g=o.g,x=p.x-g.position.x,z=p.z-g.position.z,sn=Math.sin(g.rotation.y),cs=Math.cos(g.rotation.y),to=towards(x*cs-z*sn,p.y-g.position.y,-x*sn-z*cs,o.on);o.on=!!to;turnHead(o.head,to,dt);setHead(j.head,o.head.yaw,o.head.pitch)}
  }
})

// ---- One that stands somewhere during a step (`parked`: its line), and no tram of the timetable drives through either,
// nor does the one that waited stand inside the one that leaves.
let hidden=[]
onFrame(101,()=>{
  for(const v of hidden)v.g.visible=true
  if(hidden.length)hidden.length=0
  if(!inside()||w.game||p.room!=='city')return seldom
  const line=stepNow()?.parked,mine=line&&town.transit.network.routes.length?town.transit.ride(idOf(line,Math.floor(net.now()/36e5)*36e5)):G.passenger?.r.special?G.passenger:null
  if(!mine)return seldom
  const l=town.transit.live
  for(let i=0;i<l.length;i++){const v=l[i];if(v!==mine&&v.kind===4&&Math.hypot(v.x-mine.x,v.z-mine.z)<70&&(v.r.special||Math.cos(v.a-mine.a)>.5)){v.g.visible=false;hidden.push(v)}}
})
testApi({missionTram:{get id(){return onTram()},riders:()=>list.map(c=>c.who),BACK,isSpecial,start,fling}})
