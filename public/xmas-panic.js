// B1557: shoppers in a Christmas panic round the shops and the Christmas market in December (xmas-panic-rules.js).
// Each runs a loop at its own radius with a bag or two, muttering about presents in turn. Local to each browser.
import {group,box,sign,figure,dispose} from './art.js'
import {season,near,perPlace,most,lineOf,loop} from './xmas-panic-rules.js'
import {shops} from './shop-rules.js'
import {fronts} from './shop-art.js'
import {square} from './market-rules.js'
import {stepNpc} from './npc-motion.js'
import {onFrame,testApi,p,w,net,outside,floor} from './game.js'

// The door spots of the shops built so far (shop-art.js) and the Christmas market.
const placeList=()=>[...shops.filter(s=>fronts[s.id]).map(s=>({id:s.id,...fronts[s.id]})),{id:'turg',x:square.x,z:square.z}]
let places=[]
let crowd=[],turn=-1
function build(place,k,seed){
  const g=group(outside);g.name='Jõulupaanik'
  const body=figure(g,seed%4,{model:seed%2,hair:seed%8,hairColor:seed%10,skin:seed%4,gear:seed%3?2:0,fit:[seed%8,(seed>>2)%12,seed%2,(seed>>3)%12,0,2],bag:0,jewel:0})
  // Shopping bags in both hands.
  for(const x of [-.3,.3])box(g,[0xc8102e,0x1f6f3a,0xf2c14e][(seed+(x>0))%3],x,.75,.05,.22,.28,.1)
  return {g,body,place,k,seed,bubble:null}
}
const drop=()=>{for(const c of crowd)dispose(c.g);crowd=[]}
onFrame(327,()=>{
  if(!season()||p.room!=='city'||w.game){if(crowd.length)drop();return}
  places=placeList()
  const want=places.map((q,i)=>({q,i,d:Math.hypot(q.x-p.x,q.z-p.z)})).filter(o=>o.d<near).sort((a,b)=>a.d-b.d)
  const keys=want.flatMap(o=>[...Array(perPlace)].map((_,k)=>o.q.id+':'+k)).slice(0,most)
  if(crowd.map(c=>c.key).join()!==keys.join()){
    drop()
    crowd=keys.map(key=>{const [id,k]=key.split(':'),i=places.findIndex(q=>q.id===id),c=build(places[i],+k,i*13+k*5+1);c.key=key;return c})
  }
  const t=net.now()/1000,say=Math.floor(t/3.5)
  for(const c of crowd){
    const q=loop(c.place,c.k,t)
    c.g.position.set(q.x,floor(q.x,q.z),q.z);c.g.rotation.y=q.a;c.g.visible=true
    stepNpc({position:c.g.position,userData:c.body.userData},t)
  }
  if(say!==turn&&crowd.length){
    turn=say
    for(const c of crowd)if(c.bubble){dispose(c.bubble);c.bubble=null}
    const c=crowd[say%crowd.length],line=lineOf(c.seed,say)
    c.bubble=sign(c.g,line,0,2.3,0,Math.min(4.4,.15*line.length+.6),.32,'#ffffff','#172537',true)
  }
})
testApi({xmasPanic:{get crowd(){return crowd.map(c=>({x:c.g.position.x,z:c.g.position.z}))},season}})
