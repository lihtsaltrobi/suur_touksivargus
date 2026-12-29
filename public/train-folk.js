// B1637: people getting off and on the trains at Balti jaam. Who walks where is in train-folk-rules.js; here they are
// drawn, near the station only. A walker's look follows from its seed, so every player sees the same person.
import {apart} from './turn-rules.js'
import {T,group,walkerSteps,dispose} from './art.js'
import {begin} from './build-steps.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {stepNpc,poseDue} from './npc-motion.js'
import {passengers} from './train-folk-rules.js'
import {frames,world} from './balta.js'
import {onFrame,testApi,p,w,net,town,outside,distance,floor,afar} from './game.js'
import {walkOn} from './platform-rules.js'

const [cx,cz]=world(frames.jaam,0,-45),centre={x:cx,z:cz}
let crowd=null,list=[],making=null // B1982: {id,steps}: the one being made, a millisecond a frame, out of the scene
function draw(t){
  list=passengers(t)
  const seen=new Set();let made=false
  if(making&&!list.some(q=>q.id===making.id))making=null
  for(const q of list){
    seen.add(q.id)
    let o=crowd.people.get(q.id)
    if(!o){
      if(made)continue // B1731: one new figure a frame
      if(making&&making.id!==q.id)continue
      made=true
      if(!making){const look=q.seed%40,profile=wardrobe(look);making={id:q.id,steps:walkerSteps(new T.Group(),look%4,q.way==='off'?{...profile,bag:1+look%3}:profile,true)}}
      begin();const {done,value}=making.steps.next();if(!done)continue
      making=null;crowd.g.add(value);o={actor:stand(value),posed:null}
      folk(o.actor,{name:'Reisija',lines:['Mul on rongiga kiire!','Kas see rong peatub Tapal?']}) // B1920
      crowd.people.set(q.id,o)
    }
    o.actor.position.set(q.x,walkOn(town.current(q.x,q.z)?.decks,q.x,q.z)?.y??floor(q.x,q.z,o.actor.position.y||undefined),q.z);o.actor.rotation.y=q.a
    if(poseDue(t,o.posed,q.seed,q.x,q.z,p.x,p.z)){o.posed=t;stepNpc(o.actor,t,q.seed%100*.07)}
  }
  for(const [id,o] of crowd.people)if(!seen.has(id)&&!isDown(o.actor)){o.actor.removeFromParent();crowd.people.delete(id)}
}
onFrame(342.5,()=>{
  const near=p.room==='city'&&!w.game&&distance(centre)<200
  if(near&&!crowd)crowd={g:group(outside),people:new Map()}
  if(crowd&&!near&&distance(centre)>230||crowd&&(p.room!=='city'||w.game)){dispose(crowd.g);crowd=making=null;list=[]}
  if(!crowd)return afar(distance(centre),230)
  draw(net.now()/1000+(town.transit?.lead||0)) // B2161
},{turn:()=>apart(list,p.x,p.z)} /* B1982 */)
testApi({trainFolk:{get list(){return list},get drawn(){return crowd?crowd.people.size:0},centre}})
