// B1563: farm machines (farm-machines-rules.js; bodies in farm-machines-art.js). The tractor Vagur V-85 stands at
// Lapitalu and in four real farmyards; it is driven and stolen like any vehicle (rides.js) and held to its slow top
// speed here, lower with something hitched. At Lapitalu the trailer and the cultivator stand east of the glasshouse:
// back the tractor's hitch up to one, E hitches it, G unhitches it (getting out leaves it where it is). It follows on
// its drawbar for everyone (p.tow; parked ones in net.state 'tow:<id>'), and the traffic keeps clear of it like of a
// lorry's trailer. The cultivator over your own field beds digs up each grass bed it passes, through the farm's own
// step on the server (farm.js send, one message for all the beds it reached). E by a round bale on the meadow loads it
// into the stores (varud) as hay; the animals' feeding (farm-animals.js) then uses it.
import {offer} from './pad-extras.js'
import './farm-machines-art.js'
import {implement,bale} from './farm-machines-art.js'
import {tractor,top,capSpeed,kmh,tools,kinds,trail,canHitch,before,boxOf,pieces,worked,park,yard,ids,meadow,bales,baleAt,
  baleNear,baleWorld,farmyards,lapitaluTractor,tractorId,towKey,home,local} from './farm-machines-rules.js'
import {world,middle,fieldX} from './farm-rules.js'
import {lapitalu as farm} from './farm.js'
import {beside} from './quad-rules.js'
import {clearings,floors,kept} from './clearings.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {within} from './roadway.js'
import {distance as lineDistance} from './shapes.js'
import {T,dispose} from './art.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,onKey,onSetup,testApi,ask,p,w,net,town,outside,camera,distance,floor,seldom} from './game.js'

// ---- The ground: the meadow and the machine yard are kept clear of trees and benches like the farm itself.
const meadowMid=world((meadow.x0+meadow.x1)/2,(meadow.z0+meadow.z1)/2),yardMid=world(22,6)
const clear=[[meadowMid.x,meadowMid.z,Math.hypot(meadow.x1-meadow.x0,meadow.z1-meadow.z0)/2+1.5],[yardMid.x,yardMid.z,10]]
clearings.push(...clear)
floors.push(t=>{for(const c of clear)if(Math.abs(t.x-c[0])<150+c[2]&&Math.abs(t.z-c[1])<150+c[2])t.keep.push(c)})

// ---- Where the tractors stand: Lapitalu's beside the yard, the others on clear ground in their farmyards.
const own=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
const free=t=>(x,z)=>!kept(t,x,z)&&!covered(x,z,2)&&!waterbed(t,x,z)&&!t.blocks.some(b=>within(b.line,x,z)||lineDistance(b.line,x,z,1)<1.5)&&
  !t.ways.some(r=>lineDistance(r.line,x,z,r.width/2+1.5)<r.width/2+1.5)
floors.push(t=>{
  if(!t.blocks)return
  const put=(q,at)=>{t.rides.push({x:at.x,z:at.z,a:q.a,type:tractor.type,color:q.color,id:q.id||tractorId(q)});t.keep.push([at.x,at.z,3])}
  const home=lapitaluTractor()
  if(own(t,home.x,home.z))put(home,home)
  for(const q of farmyards)if(own(t,q.x,q.z)){const at=beside(q,(x,z)=>free(t)(x,z)&&free(t)(x+Math.sin(q.a)*1.5,z+Math.cos(q.a)*1.5)&&free(t)(x-Math.sin(q.a)*1.5,z-Math.cos(q.a)*1.5));if(at)put(q,at)}
})

// ---- The implements (tools). hitched: the one this player's tractor pulls {kind, s}; moved: where this player left one, until
// the shared state says so too; trails: the implements behind other players' tractors.
let hitched=null,most=0,tilled=[],loaded=0
const moved={},drawn=new Map(),trails=new Map(),sent=new Map()
const present=id=>net.players.some(q=>q.id===id)
// Where a parked implement stands, or null while someone's tractor pulls it.
function parked(kind){
  const m=moved[kind]
  if(m&&G.elapsed<m.until)return m.s
  const v=net.state[towKey(ids[kind])]
  if(v?.by!==undefined&&v.by!==net.id&&present(v.by))return null
  if(hitched?.kind===kind)return null
  return v?{x:v.x,z:v.z,a:v.a}:home(kind)
}
function hitch(kind){
  const s=parked(kind)
  if(!s||hitched)return
  hitched={kind,s:trail({...s},kind,p)}
  p.tow=kind
  net.change({[towKey(ids[kind])]:{id:ids[kind],kind,x:s.x,z:s.z,a:s.a,by:net.id}},null,()=>{})
  sound.clang(1);toast(tools[kind].name+' on haagitud · G haagib lahti'+(kind==='Kultivaator'?' · sõida üle oma peenarde':''))
}
function unhitch(say=true){
  if(!hitched)return
  const {kind,s}=hitched
  hitched=null;delete p.tow
  moved[kind]={s:{x:s.x,z:s.z,a:s.a},until:G.elapsed+4}
  net.change({[towKey(ids[kind])]:{id:ids[kind],kind,x:s.x,z:s.z,a:s.a}},null,()=>{})
  if(say)toast(tools[kind].name+' jäi siia')
}
// The cultivator works the beds of the driver's own set that it reaches; they go to the server in one step.
function cultivate(){
  if(hitched?.kind!=='Kultivaator'||farm.mine<0||!farm.view||Math.abs(p.speed||0)<.3||distance(middle)>40)return
  const s=local(hitched.s),beds=farm.view.sets[farm.mine]?.beds||[]
  for(const [i,k] of worked({x:s.x,z:s.z,a:hitched.s.a}))if(i===farm.mine&&beds[k]===null&&!(G.elapsed<sent.get(k)))sent.set(k,-1)
  const want=[...sent].filter(([,t])=>t===-1).map(([k])=>k)
  if(!want.length||!farm.ready())return
  for(const k of want)sent.set(k,G.elapsed+4)
  tilled.push(...want.map(k=>[farm.mine,k]))
  farm.send({cultivate:want})
}
function load(j){
  farm.send({bale:j})
}
farm.hear.push(m=>{
  if(Number.isInteger(m.hay)&&m.hay>0){loaded+=m.hay;sound.ping();toast('+'+m.hay+' heinapall varudesse · loomad söövad seda')}
})

// After the drive (movement.js, 220): the speed held to the tractor's top, the implement pulled along, the beds worked.
onFrame(221,()=>{
  if(p.ride!==tractor.type||w.game){if(hitched)unhitch(false);return seldom}
  if(!hitched&&p.tow)delete p.tow // a resumed session does not pull what it left behind
  if(pilot)fly()
  p.speed=capSpeed(p.speed,p.tow)
  most=Math.max(most,Math.abs(p.speed||0))
  if(hitched){hitched.s=trail(hitched.s,hitched.kind,p);cultivate()}
})

// ---- Drawing: the parked implements, those behind tractors (this player's and the others') and the bales.
const look=(id,kind,s)=>{
  let o=drawn.get(id)
  if(!o||o.kind!==kind){if(o)dispose(o.g);o={kind,g:implement(outside,kind)};o.g.rotation.order='YXZ';drawn.set(id,o)}
  const b=boxOf(kind,s),y=floor(b.x,b.z)
  o.g.position.set(s.x,y+.04,s.z);o.g.rotation.set(0,s.a,0)
  o.seen=G.elapsed
}
const lay=new T.Matrix4(),size=new T.Vector3()
let heap=null,baleRoot=null,settled=0,asked=0
const movers=[]
onFrame(475,()=>{
  movers.length=0
  if(w.game||p.room!=='city'){for(const [id,o] of drawn){dispose(o.g);drawn.delete(id)}return}
  const near=q=>Math.hypot(camera.position.x-q.x,camera.position.z-q.z)<320
  for(const kind of kinds){const s=parked(kind);if(s&&near(s))look('park:'+kind,kind,s)}
  if(hitched){look('me',hitched.kind,hitched.s);movers.push(...pieces(hitched.kind,hitched.s,p.y))}
  for(const q of w.others){
    if(q.ride!==tractor.type||!q.tow||!tools[q.tow]){trails.delete(q.id);continue}
    const o=G.actors.get(q.id);if(!o)continue
    const t={x:o.position.x,z:o.position.z,a:o.rotation.y},s=trail(trails.get(q.id),q.tow,t)
    trails.set(q.id,s)
    if(near(s)){look('p'+q.id,q.tow,s);movers.push(...pieces(q.tow,s,o.position.y))}
  }
  for(const [id,o] of drawn)if(o.seen!==G.elapsed){dispose(o.g);drawn.delete(id)}
  // The bales on the meadow, under the farm (shown with it), each on the ground under it.
  const root=farm.root
  if(!root?.visible)return drawn.size||hitched?undefined:seldom
  if(G.elapsed>asked){asked=G.elapsed+30;farm.look()} // the bales are back on a new game day
  if(!baleRoot){ // All of them in one draw (B2318).
    baleRoot=new T.Group();baleRoot.name='Heinapallid';root.add(baleRoot);const one=bale(baleRoot),m=one.children[0]
    heap=new T.InstancedMesh(m.geometry,m.material,bales);heap.castShadow=heap.receiveShadow=true;heap.frustumCulled=false;one.visible=false;baleRoot.add(heap)}
  if(performance.now()-settled>1000){
    settled=performance.now()
    const taken=farm.view?.bales||[]
    for(let j=0;j<bales;j++){const b=baleAt(j),q=baleWorld(j);lay.makeRotationY(b.a).scale(size.setScalar(taken.includes(j)?0:1)).setPosition(b.x,floor(q.x,q.z)-root.position.y,b.z);heap.setMatrixAt(j,lay)}
    heap.instanceMatrix.needsUpdate=true
  }
})
onSetup(()=>{town.movers.push(()=>movers)}) // the traffic waits behind an implement like behind a trailer

// ---- E and G in the tractor (before the E to get out, rides.js 80).
onPrompt(76.3,()=>{
  if(p.ride!==tractor.type||w.game||p.seat)return false
  if(!hitched)for(const kind of kinds){
    const s=parked(kind)
    if(s&&canHitch(p,s))return ask('E','Haagi külge · '+tools[kind].name,()=>hitch(kind))
  }
  if(!farm.view||distance(meadowMid)>40||Math.abs(p.speed||0)>2)return false
  const trailer=hitched?.kind==='Haagis'?local(boxOf('Haagis',hitched.s)):null
  const j=baleNear(local(p),trailer,farm.view.bales||[])
  if(j>=0)return ask('E','Laadi heinapall '+(trailer?'haagisele':'traktorile'),()=>load(j))
  return false
})
offer('KeyG',()=>p.ride===tractor.type&&hitched&&!w.game&&'Haagi lahti')
onKey(65,e=>{
  if(e.code!=='KeyG'||e.repeat||p.ride!==tractor.type||!hitched||w.game)return
  unhitch();return true
})

// ---- Test hooks: where things are, hitching without backing up by hand, a drive along a set's beds, what it did.
let pilot=null
function fly(){
  const f=Math.min(1,(G.elapsed-pilot.t0)*pilot.v/pilot.l)
  const q=world(pilot.x,pilot.z0+(pilot.z1-pilot.z0)*f)
  p.x=q.x;p.z=q.z;p.a=0;p.speed=f<1?pilot.v:0
  if(f>=1)pilot=null
}
testApi({machines:{
  tractor:()=>lapitaluTractor(),park:()=>world(park.x,park.z),yards:()=>farmyards,
  implement:kind=>parked(kind),before:kind=>{const s=parked(kind);return s&&before(s)},
  hitch,unhitch,get hitched(){return hitched?.kind||''},get trailer(){return hitched&&{...hitched.s}},
  // Drive north along set i's three field beds at v m/s, from below them to past them (the cultivator behind).
  pass(i,v=4){const x=fieldX(i);pilot={x,z0:5.5,z1:-10,l:15.5,v,t0:G.elapsed};const q=world(x,5.5);p.x=q.x;p.z=q.z;p.a=0},
  get driving(){return !!pilot},
  get tilled(){return tilled.slice()},get top(){return most},get kmh(){return kmh(most)},resetTop(){most=0},topFor:kind=>top(kind||''),
  bale:j=>baleWorld(j),bales:()=>farm.view?.bales||[],get loaded(){return loaded},prompt:()=>G.action?.label,
  get moving(){return movers.length}}})
