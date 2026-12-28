// B1557: shoppers in a Christmas panic round the shops and the Christmas market in December (xmas-panic-rules.js).
// Each runs a loop at its own radius with a bag or two, muttering about presents in turn. Local to each browser.
import {T,box,sign,figureSteps,dispose} from './art.js'
import {begin} from './build-steps.js'
import {apart} from './turn-rules.js'
import {season,near,perPlace,most,lineOf,loop,downFor} from './xmas-panic-rules.js'
import {locals} from './local-npcs.js'
import {shops} from './shop-rules.js'
import {fronts} from './shop-art.js'
import {square} from './market-rules.js'
import {stepNpc} from './npc-motion.js'
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {G,onFrame,testApi,p,w,net,outside,floor,seldom,inTime} from './game.js'

// The door spots of the shops built so far (shop-art.js) and the Christmas market.
const placeList=()=>[...shops.filter(s=>fronts[s.id]).map(s=>({id:s.id,...fronts[s.id]})),{id:'turg',x:square.x,z:square.z}]
let places=[]
let crowd=[],turn=-1
let keys=[],look=0 // whom there should be, looked for five times a second (B1982)
let making=null // B1982: {key,g,steps}: the one being made, a step a picture
function* build(g,place,k,seed){
  g.name='Jõulupaanik'
  const body=yield* figureSteps(g,seed%4,{model:seed%2,hair:seed%8,hairColor:seed%10,skin:seed%4,gear:seed%3?2:0,fit:[seed%8,(seed>>2)%12,seed%2,(seed>>3)%12,0,2],bag:0,jewel:0})
  yield
  // Shopping bags in both hands.
  const bags=[-.3,.3].map(x=>box(g,[0xc8102e,0x1f6f3a,0xf2c14e][(seed+(x>0))%3],x,.75,.05,.22,.28,.1))
  const c={g,at:g.position,body,bags,place,k,seed,bubble:null}
  // B1577: shots, blows and cars hit them like the passers-by (local-npcs.js): down they go and the bags fly.
  c.local={actor:g,name:'Jõulupaanik',hit:(kind,from)=>fall(c,kind,from)}
  locals.add(c.local);outside.add(g)
  return c
}
const downAt=new Map() // key -> when that runner fell
function fall(c,kind,from){
  if(c.local.down)return
  c.local.down=true;downAt.set(c.key,net.now())
  // B1810: the bags land on the ground beside while the shopper goes down.
  goDown(c.g,c.body,{how:kind,way:awayFrom(from,c.g.position),also:k=>c.bags.forEach((b,i)=>{
    b.position.set((i?1:-1)*(.3+.6*k),.75-.64*k*k+.8*k*(1-k),.05-(.5+i*.5)*k);b.rotation.set(1.57*k,i*k,1.2*k)})})
  if(c.bubble){dispose(c.bubble);c.bubble=null}
}
const drop=c=>{locals.delete(c.local);dispose(c.g)}
const leave=()=>{if(making)dispose(making.g);making=null}
onFrame(327,()=>{
  if(!season()||p.room!=='city'||w.game){crowd.forEach(drop);crowd=[];leave();return seldom}
  const now=net.now()
  for(const [k,at] of downAt)if(now-at>downFor)downAt.delete(k)
  if(!(G.elapsed<look&&look-G.elapsed<1)){
    look=G.elapsed+.2;places=placeList()
    const want=places.map(q=>({q,d:Math.hypot(q.x-p.x,q.z-p.z)})).filter(o=>o.d<near).sort((a,b)=>a.d-b.d)
    keys=want.flatMap(o=>[...Array(perPlace)].map((_,k)=>o.q.id+':'+k)).slice(0,most)
    // B1731: those who still belong here stay, one new one is made a frame.
    crowd=crowd.filter(c=>keys.includes(c.key)||drop(c))
    if(making&&!keys.includes(making.key))leave()
  }
  if(!keys.length)return inTime(look-G.elapsed)
  if(!making){
    const key=keys.find(k=>!crowd.some(c=>c.key===k))
    if(key){const [id,k]=key.split(':'),i=places.findIndex(q=>q.id===id),g=new T.Group();making={key,g,steps:build(g,places[i],+k,i*13+k*5+1)}}
  }
  begin()
  const {done,value:c}=making?.steps.next()||{}
  if(done){const key=c.key=making.key;making=null;if(downAt.has(key))c.local.down=true,c.g.visible=false;crowd.push(c)}
  const t=net.now()/1000,say=Math.floor(t/3.5)
  for(const c of crowd){
    if(c.local.down){if(now-downAt.get(c.key)>downFor){c.local.down=false;c.g.rotation.set(0,0,0);c.bags.forEach((b,i)=>{b.position.set(i?.3:-.3,.75,.05);b.rotation.set(0,0,0)})}else continue}
    const q=loop(c.place,c.k,t)
    c.g.position.set(q.x,floor(q.x,q.z),q.z);c.g.rotation.y=q.a;c.g.visible=true
    stepNpc({position:c.g.position,userData:c.body.userData},t)
  }
  if(say!==turn&&crowd.length){
    turn=say
    for(const c of crowd)if(c.bubble){dispose(c.bubble);c.bubble=null}
    const c=crowd[say%crowd.length],line=lineOf(c.seed,say)
    if(c.local.down)return
    c.bubble=sign(c.g,line,0,2.3,0,Math.min(4.4,.15*line.length+.6),.32,'#ffffff','#172537',true)
  }
},{turn:()=>apart(crowd,p.x,p.z)}) // B1982: near the player they walk in every picture
testApi({xmasPanic:{get crowd(){return crowd.map(c=>({x:c.g.position.x,z:c.g.position.z,a:c.g.rotation.y,down:!!c.local.down}))},season}})
