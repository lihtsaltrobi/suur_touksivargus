// B1599: the prompters on the Industry62 floor (simulation-rules.js): four made-up colleagues round a high
// table with a laptop, talking in turn about prompting the game and whether they are in one. Only built while
// the player is on the 3rd floor of Toompuiestee 35; E talks to them. Local to each browser, the talk by the
// shared clock.
import {faceToward} from './facing.js'
import {group,box,sign,figure,dispose} from './art.js'
import {spot,people,lineAt,every,replies} from './simulation-rules.js'
import {local} from './city.js'
import {level,upstairs} from './office-rules.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import {onFrame,onPrompt,testApi,ask,p,w,net,outside,afar} from './game.js'

const at=local(spot.u,spot.v)
let crew=null,said=-1,bubble=null,line=''
function build(){
  const g=group(outside,at.x,level,at.z);g.name='Promptijad'
  // A high table with a laptop on it, its screen showing the game's name.
  box(g,0x2b313b,0,.55,0,.08,1.1,.08);box(g,0xe8e3d6,0,1.12,0,1.1,.05,1.1)
  box(g,0x3a3f48,0,1.16,0,.42,.02,.3);const lid=box(g,0x3a3f48,0,1.31,-.15,.42,.3,.02);lid.rotation.x=-.25
  sign(g,'SUUR TÕUKSIVARGUS > prompt_',0,1.31,-.135,.38,.12,'#0d1b2a','#59f7ac')
  const who=people.map((o,i)=>{
    const a=i*Math.PI/2+Math.PI/4,q=group(g,Math.sin(a)*.95,0,Math.cos(a)*.95)
    faceToward(q,0,0) // the table
    const body=figure(q,o.look,{model:o.model,hair:o.hair,skin:o.skin,gear:0,fit:[i+2,i*3%12,1,i*5%12,1,2],bag:0,jewel:0})
    sign(q,o.name,0,1.95,0,.9,.24,'#152033','#ffffff',true)
    return folk(q,{name:o.name,model:body,lines:replies}) // B1920
  })
  return {g,who}
}
onFrame(328,()=>{
  const here=p.room==='city'&&!w.game&&upstairs(p.y)&&Math.hypot(p.x-at.x,p.z-at.z)<40
  if(!here){if(crew){dispose(crew.g);crew=null;bubble=null;said=-1}return afar(Math.hypot(p.x-at.x,p.z-at.z),40)}
  crew??=build()
  const t=net.now()/1000,k=Math.floor(t/every)
  if(k===said)return
  said=k
  const [who,text]=lineAt(t);line=text
  if(bubble)dispose(bubble)
  bubble=isDown(crew.who[who])?null:sign(crew.who[who],text,0,2.3,0,Math.min(4.4,.14*text.length+.6),.32,'#ffffff','#172537',true)
})
onPrompt(226.95,()=>{
  if(!crew||p.ride||crew.who.some(isDown)||Math.hypot(p.x-at.x,p.z-at.z)>2.6)return false
  return ask('E','Räägi promptijatega',()=>toast(replies[Math.floor(net.now()/1000)%replies.length]))
})
testApi({simulation:{get built(){return !!crew},get line(){return line},at}})
