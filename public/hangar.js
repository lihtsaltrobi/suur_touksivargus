// B2278: the mechanic in the airport's maintenance hangar, and the light its lamps throw on who is in there. The hall itself is
// drawn with its tile (hangar-art.js), its planes are the airport's (airport.js, plane.js), all numbers are in hangar-rules.js.
import {group,figure,sign,litLevel} from './art.js'
import {folk,isDown} from './folk.js'
import {releaseMouse} from './input.js'
import {clockNow,takenNow} from './airport.js'
import {inHangar,nextService} from './airport-rules.js'
import {perMinute} from './flights-rules.js'
import {mechanic as at,person,talk,lamps,indoors} from './hangar-rules.js'
import {headingTo} from './facing.js'
import {hot} from './kapajev-rules.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,town,camera,outside,distance,afar} from './game.js'

let man=null,said=0
const shown=170
const away=()=>distance(at)
onFrame(206,dt=>{
  const d=away(),tile=w.game||p.room!=='city'||d>shown?null:town.current(at.x,at.z)
  if(!tile?.built){if(man){man.g.removeFromParent();man=null}return afar(d,shown)}
  if(!man){
    const g=group(outside,at.x,town.height(at.x,at.z)+.05,at.z,at.a),body=figure(g,person.look,person.profile)
    g.name=person.name;folk(g,{name:person.name,model:body,role:true});sign(g,person.name,0,2.05,0,1.5,.3,'#2a2118','#ffe9b8',true)
    man={g,body}
  }
  // He turns to whoever comes up to him, and back to his papers.
  const want=d<6&&!p.heli&&!isDown(man.g)?headingTo(at,p):at.a,turn=Math.atan2(Math.sin(want-man.g.rotation.y),Math.cos(want-man.g.rotation.y))
  if(!isDown(man.g))man.g.rotation.y+=turn*Math.min(1,dt*4)
})
function words(){
  const time=clockNow(),here=inHangar(time,takenNow()),next=nextService(time)
  return talk({here,wanted:hot(w.wanted),n:said++,next:next&&{...next,minutes:Math.max(1,Math.round((next.at-time)/60))}})
}
function speak(){releaseMouse();ui.choose(person.name,words(),[['Räägi veel',speak],['Selge',()=>{}]])}
onPrompt(176.5,()=>man&&!p.ride&&!p.heli&&!p.seat&&away()<at.reach&&!isDown(man.g)?ask('E','Räägi mehaanikuga',speak):false)

// The four lamps nearest to the camera light whoever and whatever is under them (night.js); what the hall is built of has the light of
// them all in it already.
const was=G.shipLamps,own=lamps.map(([x,y,z])=>({x,y,z,foot:-1e3,r:1,g:.93,b:.78,power:300,reach:45,d:0})),four=[];let asked=-9
G.shipLamps=()=>{
  const list=was?.()||[]
  if(litLevel.value<=0||p.room!=='city'||!indoors(camera.position.x,camera.position.z,25)||!man)return list
  if(Math.abs(G.elapsed-asked)>.25){
    asked=G.elapsed;const y=man.g.position.y
    for(const q of own)q.d=Math.hypot(q.x-camera.position.x,q.z-camera.position.z)
    own.sort((a,b)=>a.d-b.d);four.length=0
    for(const q of own.slice(0,4))four.push({...q,y:q.y+y})
  }
  return [...list,...four]
}
testApi({hangar:{get man(){return man},words,talk:speak}})
