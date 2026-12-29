// B2213: the bar in the street: the owner's name over the front, the music through the wall when the evening is loud, and people before the door: the
// one who keeps it, when the owner wants somebody there, and a queue when no more are let in. The front itself is plugins/nurk/room.js.
import {box,group,batch,dispose,pedestrian} from './art.js'
import {baar,isOpen,inside,limitOf,eveOf,plays,artists,dayNumber} from './bar-rules.js'
import {songAt,songs} from './bar-music.js'
import {stageBus} from './stage-audio.js'
import {hourOf,onDuty,who} from './business-staff.js'
import {dayOf} from './firm-rules.js'
import {vest} from './business-people.js'
import {firm as page} from './bar.js'
import {firmStreet} from './firm-street.js'
import {fascia} from './plugins/nurk/room.js'
import {wardrobe} from './crowd.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {swing} from './venue-people.js'
import {mapMarks} from './hud.js'
import {G,testApi,net,p,town,scene} from './game.js'

const A=baar.a,C=Math.cos(A),S=Math.sin(A),at=(u,v)=>({x:baar.x+u*C+v*S,z:baar.z-u*S+v*C}),bus=stageBus('nurk-tänav',.22),track={}
mapMarks.push({x:baar.x,z:baar.z,color:0x4fae7a,icon:'B',label:baar.name+' · oma äri'})
const street=firmStreet({at:baar,F:page,fascia,back:'#14332a',trim:'#c99a4b',ink:'#f6e7c6',blank:'BAAR VAIKNE NURK',order:304.56,look,tick,drop(set){clear(set);bus.quiet()}}),{metres,firm}=street
function clear(set){for(const q of set.people||[])dispose(q.o);set.people=[];if(set.rope){dispose(set.rope);set.rope=null}}
// Who stands there: the keeper of the door is the last of the staff on duty, as in the rules; the queue follows from how full the hour is.
function look(set,b){
  set.people||=[];const now=net.now(),open=!!b&&isOpen(b,now),day=dayOf(now),n=dayNumber(day),crew=open&&b.door==='viis'?b.people.filter(q=>onDuty(b,q,now,day)):[],full=open&&inside(b,n,hourOf(now))>=limitOf(b)*.97
  set.on=open?b:null;const key=open?[crew.length>1?crew.at(-1).n:'',full?Math.floor(now/6e5):'',b.colour].join('|'):'';if(key===(set.peopleKey||''))return
  set.peopleKey=key;clear(set);if(!open)return
  const stand=(u,v,a,look,profile,name,keeper)=>{const q=at(u,v),o=pedestrian(scene,look,profile,true);o.position.set(q.x,town.height(q.x,q.z),q.z);o.rotation.y=A+a;folk(o,{name});if(keeper)vest(o,b.colour);set.people.push({o,keeper,a:A+a,n:set.people.length})}
  if(crew.length>1){const q=who(b,crew.at(-1));stand(.95,.6,Math.PI,1,q.profile,q.name+' · uksel',true)}
  if(full)for(let i=0;i<3;i++)stand(1.9+i*.85,.5+(i%2)*.12,Math.PI/2,i%4,wardrobe((n%97)*7+i*29),'Järjekorras')
  if(crew.length>1||full){const g=set.rope=group(set.g);for(const u of [1.45,4.3]){const q=at(u,1.1),y=town.height(q.x,q.z)-set.y;box(g,0xc99a4b,u,y+.45,1.1,.06,.9,.06)}const q=at(2.9,1.1);box(g,0x6a2742,2.9,town.height(q.x,q.z)-set.y+.8,1.1,2.85,.05,.04);batch(g)}
}
function tick(set,d,dt){
  const b=set?.on
  if(!b||d>32||p.room!=='city')bus.quiet()
  else{
    const act=plays(b,net.now()),k=act&&artists[act].song||eveOf(b,dayNumber(dayOf(net.now()))).night,t=net.now()/1000
    if(songs[k]){songAt(k,t,track);if(!act||!artists[act].song){track.from=Math.floor(t/3600)*3600;track.clap=false}bus.play(track.clap?null:track,[.12,.4,1][b.loud]*(b.kit.includes('isol')?.35:1)*Math.max(0,1-d/30),t)}
  }
  if(!set||d>60)return
  for(const q of set.people){
    const {o}=q;if(isDown(o)||!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed);const j=o.userData.joints;swing(o,d<6?headingTo(o.position,p):q.a,.1)
    if(q.keeper)for(let i=0;i<2;i++){j.arms[i].rotation.set(.75,0,i?-.62:.62);j.forearms[i].rotation.set(1.5,0,0)} // arms crossed
    else if(Math.sin(G.elapsed*.7+q.n*2)>.4){j.arms[1].rotation.set(.9,0,.1);j.forearms[1].rotation.set(1.3,0,0)} // looks at the phone
  }
}
testApi({nurkTanav:{get set(){const {set}=street;return set&&{key:set.key,people:set.people?.length||0,who:set.peopleKey}},get gain(){return bus.gain},at,firm,metres}})
