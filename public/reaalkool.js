// B1553: Tallinna Reaalkool on Estonia pst. Three made-up alumni stand on the pavement in front of it in the
// school cap (karl.s #20996: black, two gold bands, a gold star on top, a black patent peak) and take turns to
// mention that they finished the Reaalkool, by the way. E talks to them. Local to each browser.
import {crownOf,headOf} from './hat-fit.js'
import {faceToward} from './facing.js'
import {T,group,box,cyl,sign,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {nearest,along} from './canvass-rules.js'
import {toast} from './hud.js'
import {onFrame,onPrompt,testApi,ask,p,w,net,town,outside,floor,afar} from './game.js'

export const school={x:868.9,z:499.5} // Estonia pst 6 (projection.js)
export const lines=['Ma lõpetasin muide reaalkooli, btw.','Reaal, lend 2009. Lihtsalt mainin.','Kas ma juba ütlesin, et ma olen reaali vilistlane?',
  'Reaalikad ei kiitle. Me lihtsalt mainime. Btw.','See maja? Siin ma lõpetasin. Btw.','Reaalkool. Mitte et see oluline oleks. Aga reaalkool.',
  'Mul on reaali müts kodus ka, btw.','Matemaatikaklass, muide. Reaalis.']
export const replies=['„Ah et lõpetasid reaali?“ · „Jaa, kuidas sa teadsid?!“','„Mina lõpetasin Gustav Adolfi.“ · Kolm pead pöörduvad aeglaselt sinu poole.',
  '„Btw, mina ka.“ · Kõik kolm kallistavad sind ja laulavad koolilaulu.']
let crew=null,turn=-1,bubble=null,line=''
// The school cap: a black crown wider at the top, two gold bands, a gold star on top and a shiny peak over the eyes (people look
// along -z). It goes over a beret (gear 5), which has no peak and presses the hair as under any hat.
function cap(actor){
  const at=crownOf(actor),c=group(headOf(actor),at.x,at.y-.2,at.z)
  cyl(c,0x14161a,0,.05,0,.49,.13,.48);cyl(c,0x14161a,0,.16,0,.6,.1,.59)
  for(const y of [.02,.07])cyl(c,0xd8b13a,0,y,0,.497,.022,.487)
  for(const a of [0,Math.PI/4])box(c,0xd8b13a,0,.213,0,.16,.008,.16).rotation.y=a
  box(c,0x050505,0,-.02,-.27,.36,.022,.17).rotation.x=-.25
  return c
}
// The pavement of the nearest street to the school, three of them a metre apart facing one another.
function build(){
  const tile=town.current(school.x,school.z)
  if(!tile?.built)return null // a preview tile has its streets before its ground
  let best=null
  for(const way of tile.ways){
    if(way.width<4||way.line.length<2)continue
    const n=nearest(way.line,school.x,school.z)
    if(n.d<60&&(!best||n.d<best.n.d))best={way,n}
  }
  if(!best)return null
  const o=along(best.way.line,best.n.s),side=Math.sign((school.x-o.x)*Math.cos(o.a)-(school.z-o.z)*Math.sin(o.a))||1,k=best.way.width/2+2.2
  const cx=o.x+Math.cos(o.a)*k*side,cz=o.z-Math.sin(o.a)*k*side,g=group(outside,cx,floor(cx,cz),cz)
  g.name='Reaali vilistlased'
  const people=[0,1,2].map(i=>{
    const a=i*Math.PI*2/3,x=Math.sin(a)*.9,z=Math.cos(a)*.9,q=group(g,x,0,z)
    const body=figure(q,(i*3+1)%4,{model:i%2,hair:i*3%8,hairColor:i*4%10,skin:i%4,gear:5,fit:[5,2,1,2,1,2],bag:0,jewel:0})
    cap(body);faceToward(q,0,0)
    return folk(q,{name:'Reaali vilistlane',model:body,lines:lines.slice(0,3)}) // B1920
  })
  sign(g,'Reaali vilistlased',0,2.85,0,2.2,.28,'#14161a','#d8b13a',true)
  return {g,people,x:cx,z:cz}
}
onFrame(326,()=>{
  if(p.room!=='city'||w.game||Math.hypot(p.x-school.x,p.z-school.z)>160){if(crew){dispose(crew.g);crew=null;bubble=null}return afar(Math.hypot(p.x-school.x,p.z-school.z),160)}
  crew??=build()
  if(!crew)return
  crew.g.position.y=floor(crew.x,crew.z) // B1914: the ground may come in later than they do
  const t=Math.floor(net.now()/4000)
  if(t!==turn){
    turn=t;line=lines[t%lines.length]
    if(bubble)dispose(bubble)
    const who=crew.people[t%3]
    bubble=isDown(who)?null:sign(who,line,0,2.35,0,Math.min(4.6,.15*line.length+.6),.34,'#ffffff','#172537',true)
  }
})
onPrompt(226.9,()=>{
  if(!crew||p.ride||crew.people.some(isDown)||Math.hypot(p.x-crew.x,p.z-crew.z)>3)return false
  return ask('E','Räägi reaali vilistlastega',()=>{const r=replies[Math.floor(net.now()/1000)%replies.length];toast(r)})
})
testApi({reaalkool:{get crew(){return crew&&{x:crew.x,z:crew.z,people:crew.people.length}},get line(){return line},school}})
