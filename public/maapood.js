// B1565: the village shop queue (maapoe järjekord), a small joke at Rita pood in Varbola (rita-rules.js, B1402/B1485):
// four locals wait beside the porch while the first of them counts out the price in cents in the doorway, out loud,
// and loses count now and then. Only a picture and an E line at the end of the queue; nothing is bought here.
import {group,orb,dispose,figure} from './art.js'
import {door,world as ritaWorld,front} from './rita-rules.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import {onFrame,onPrompt,testApi,ask,p,w,outside,distance,floor,afar} from './game.js'
import {sayOver} from './chats-bubble.js'

// The queue: a line out from the door, a little beside the shop's own prompt spot; the first one counts.
export const queue=Array.from({length:4},(_,j)=>ritaWorld(door.u+.7+j*.85,door.v-.9))
export const queueEnd=ritaWorld(door.u+.7+4*.85,door.v-.9)
const looks=[[2,{model:1,hair:2,skin:2}],[1,{model:0,hair:1,skin:0}],[5,{model:1,hair:0,skin:2}],[3,{model:0,hair:3,skin:3}]]
// The count, a number a step; now and then she starts again.
export const counting=['Üks sent, kaks senti…','Kümme, üksteist, kaksteist…','Kakskümmend üks, kakskümmend kaks…','Kolmkümmend kolm… oot, kus ma olin?','Üks sent, kaks senti…uuesti.']
export const jokes=[
  'Järjekord seisab. Ees loeb proua sente, kassapidaja Rita on jõudnud kohvi keeta.',
  'Mees su ees sosistab: „Ta tuli siia eile. Arvan, et täna jõuab kassasse.“',
  'Keegi pakub kaardiga maksta. Järjekord vaatab teda nagu tulnukat.',
  'Proua leidis kotist veel ühe sendi. Kõik alustavad lugemist algusest.',
]
let root=null,people=[],said=0,line=0,bubble=null
function build(){
  root=group(outside,0,0,0);root.name='Maapoe järjekord'
  people=queue.map((q,j)=>{
    const o=figure(root,...looks[j]);o.position.set(q.x,floor(q.x,q.z),q.z);o.rotation.y=front.a+Math.PI // B1830: to the door; front.a is the way from the road seen along +z
    return folk(o,{name:'Järjekorras seisja',lines:jokes.slice(2)}) // B1920
  })
  orb(people[0].userData.joints.forearms[1],0xe0b84a,0,-.42,-.05,.05,.015,.05) // the coin
}
function talk(){
  bubble&&dispose(bubble)
  const o=people[0]
  bubble=sayOver(o,counting[line++%counting.length],0,2.35,0)
}
onFrame(488.2,()=>{
  if(p.room!=='city'||w.game||distance(queue[0])>140){if(root){dispose(root);root=null;bubble=null}return afar(distance(queue[0]),140)}
  if(!root)build()
  const s=performance.now()/1000,arm=people[0].userData.joints
  arm.forearms[1].rotation.x=.9+.25*Math.sin(s*3);arm.arms[1].rotation.x=-.4
  if(s-said>2.2&&!isDown(people[0])){said=s;talk()}
})
onPrompt(259.45,()=>{
  if(!root||people.some(isDown)||p.room!=='city'||w.game||distance(queueEnd)>1.4)return false
  return ask('E','Maapoe järjekord · '+queue.length+' ees',()=>toast(jokes[Math.floor(Math.random()*jokes.length)]))
})
testApi({maapood:{queue:()=>queue,end:()=>queueEnd,get built(){return !!root}}})
