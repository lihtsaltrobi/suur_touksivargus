// B2394: the board at Heltermaa with the baron's name, and under it what this player chose at the end of „Valetuli“ (missions/saar.js). Kept on their own device: everybody
// reads their own, and who has not got that far sees none.
import {group,box,cyl,sign,bake,dispose} from './art.js'
import {missionOf} from './missions.js'
import {now} from './mission.js'
import {p,w,outside,distance,floor,onFrame,testApi,seldom} from './game.js'

const KEY='touks-paruni-silt',NEAR=140,at={x:-96652.5,z:63572,a:-2.6}
const words=()=>missionOf('saar').steps.flatMap(s=>s.do).find(d=>d.id==='silt').options
let mine='',g=null,n=0
try{mine=localStorage.getItem(KEY)||''}catch{}
function make(text){
  g=group(outside,at.x,floor(at.x,at.z),at.z,at.a);const o=group(g)
  for(const x of [-1.4,1.4])cyl(o,0x5e4632,x,.95,-.1,.11,1.9,.11) // behind the board
  box(o,0x9a7350,0,1.65,0,3.5,1.02,.08);bake(o,'paruni silt')
  sign(g,'PARUN UNGRU',0,1.92,.045,3.3,.34,'#f4f1e8','#2b2620');sign(g,text,0,1.45,.045,3.3,.4,'#f4f1e8','#2b2620')
}
const clear=()=>{if(g){dispose(g);g=null}}
onFrame(493.885,()=>{
  const v=now.view,pick=v?.id==='saar'&&v.result==='won'&&v.chose?.silt
  if(pick&&pick!==mine){mine=pick;clear();try{localStorage.setItem(KEY,mine)}catch{}}
  const text=mine&&p.room==='city'&&!w.game&&distance(at)<NEAR?words().find(o=>o.id===mine)?.text:''
  if(!text)clear();else{if(!g)make(text);if(n++%40===0)g.position.y=floor(at.x,at.z)}
  return seldom
})
testApi({silt:{get mine(){return mine},at}})
