// B2378: what moves in Kärdla: the sellers of the market by day, and the hands of the clock on the old fire station's tower, which show the city's time.
import {group,box} from './art.js'
import {floors} from './clearings.js'
import {now} from './season.js'
import {meshOf} from './vabaohu-art.js'
import {mapMarks} from './hud.js'
import {isDown} from './folk.js'
import {cityMinutes} from './clock.js'
import {shopOf} from './shop-rules.js'
import {kiosk} from './shops.js'
import {looks,person,drop,live} from './vargamae-people.js'
import './vabaohu-people.js' // its country clothes
import {putUp} from './island-market.js'
import * as F from './old-farm-kit.js'
import * as M from './kardla-market-rules.js'
import {houses,at,clock,owns} from './kardla-place.js'
import {G,w,p,net,onFrame,onPrompt,testApi,distance,seldom} from './game.js'

const key=q=>'kardla'+q.id
for(const q of M.stalls)looks[key(q)]={...looks[q.look],name:q.who}
mapMarks.push({x:M.square.x,z:M.square.z,color:0x2f6b4f,icon:'🧺',label:'Kärdla turg'})
floors.push(function*(t){
  const S=M.square;if(!owns(t,S.x,S.z))return
  for(const u of [-5,0,5]){const q=M.at(u,.4);t.keep.push([q.x,q.z,3])}
  const s=new F.Sheet(),snow=now.season==='winter'
  for(const q of M.stalls){putUp(t,s,q,key(q),snow);yield}
  yield* meshOf(s,t.g,'Kärdla turg')
})
// The hands stand in the tile's group of the fire station and are turned once a minute.
let hands=null
function turn(){const m=Math.floor(cityMinutes(net.now()));if(m===hands.at)return;hands.at=m;hands.minute.rotation.z=-m*Math.PI/30;hands.hour.rotation.z=-m*Math.PI/360}
const home=houses.pritsumaja,tower=at(home,clock.u,clock.v)
floors.push(function(t){
  if(!owns(t,home.x,home.z))return
  const floor=Math.max(...home.parts.flatMap(([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d],[(a+b)/2,c],[(a+b)/2,d]]).map(([u,v])=>{const q=at(home,u,v);return t.height(q.x,q.z)}))
  const g=group(t.g,tower.x,floor+clock.y,tower.z,home.a+Math.PI/2),hand=(l,wide,z)=>{const h=group(g,0,0,z);box(h,0x1e2225,0,l/2-.06,0,wide,l,.02);return h}
  hands={hour:hand(.44,.07,.125),minute:hand(.64,.045,.145),at:-1};turn()
})
const here=new Map(),plan={see:null,pose:'hips',talk:false}
let check=-9
const trading=()=>M.open(cityMinutes(net.now()))
onPrompt(165.21,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city'||!M.near(p.x,p.z,30))return false
  const q=M.nearest(p);if(!q||!trading()||isDown(here.get(q.id)?.g))return false
  return kiosk(shopOf(key(q)))
})
onFrame(493.81,dt=>{
  // By the clock and not by adding up dt: at rest this is called once in many pictures.
  if(G.elapsed-check>.5){check=G.elapsed;const on=p.room==='city'&&trading(),d=distance(M.square)
    if(hands&&d<400)turn()
    for(const q of M.stalls){const o=here.get(q.id);if(!o&&on&&d<90)here.set(q.id,person(key(q),q.seller,{lines:[q.line]}));else if(o&&(!on||d>130)){drop(o);here.delete(q.id)}}}
  if(!here.size)return seldom
  for(const [id,o] of here){if(isDown(o.g))continue;const d=distance(o.g.position);plan.see=d<9?p:null;plan.talk=d<3.5;plan.pose=id==='lest'?'fold':'hips';live(o,dt,plan)}
})
testApi({kardla:{houses,market:M,here,trading,get hands(){return hands}}})
