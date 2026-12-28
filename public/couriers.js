// B1615: Bolt and Wolt food couriers on the streets, on bicycles and kick scooters with the brand's cube backpack
// (delivery-brands.js). Round the camera, more at lunch and dinner and where the eateries are (couriers-rules.js
// wanted), each rides from an eatery of the map to a house nearby along the streets, in the cycle lane or at the right
// edge of the right lane, waits there a moment and rides on to the next eatery. Its place is a function of the shared
// clock, so a frozen clock (dev/debug.js) holds them still. A small pool of figures is built once and reused; the
// traffic waits behind them (town.movers) and they wait behind the cars. foodapp.js borrows one for an order.
import {group,box,cyl,bake,vehicle,pedestrian,T} from './art.js'
import {wardrobe} from './crowd.js'
import {roll} from './cycle-pose.js'
import {hold} from './hand-place.js'
import {rider} from './scooter-pose.js'
import {riders} from './parts.js'
import {blender} from './sport-model.js'
import {brands,brandIds,hex} from './delivery-brands.js'
import {graphSteps,nearest,riding,where,lengthOf,wanted,around,blocked} from './couriers-rules.js'
import {folk} from './folk.js'
import {awayFrom} from './falls.js'
import * as sound from './sound.js'
import {G,onFrame,onSetup,testApi,p,w,net,town,outside,camera} from './game.js'

const SIZE=10 // figures in the pool: five of each brand
const FAR=330 // metres from the camera past which a courier is let go
const POSE=70 // metres within which the legs pedal
const LABEL=45 // and the brand's name on the bag is drawn
const slots=[]
const random=Math.random // this client's own draws: the couriers are scenery, not shared between players

// ---- The figures.
const labels=new Map(),plane=new T.PlaneGeometry()
function labelMaterial(b){
  if(labels.has(b.id))return labels.get(b.id)
  const c=document.createElement('canvas');c.width=276;c.height=102
  const x=c.getContext('2d');x.fillStyle=b.color;x.fillRect(0,0,276,102);x.fillStyle=b.dark
  x.font='900 54px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(b.food,138,54,256)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.MeshStandardMaterial({map,roughness:.9});labels.set(b.id,m);return m
}
// The cube backpack on the torso (+z is the back of a figure), its lid, the straps over the shoulders, baked to one
// mesh, and the brand's name on its back.
function bag(body,b){
  const g=group(body,0,0,0)
  const c=hex(b.color),d=hex(b.dark)
  box(g,c,0,1.3,.33,.5,.48,.38)
  box(g,d,0,1.545,.33,.51,.03,.39)
  for(const s of [-1,1]){
    box(g,d,s*.12,1.47,.05,.05,.03,.3)
    box(g,d,s*.12,1.3,-.12,.05,.34,.03)
  }
  bake(g,'courier-bag-'+b.id)
  const name=new T.Mesh(plane,labelMaterial(b));name.position.set(0,1.32,.522);name.scale.set(.46,.17,1)
  body.add(name)
  return name
}
// A plain electric kick scooter of the courier's own: deck, two small wheels, the stem and the bar. Faces -z.
// B1822: made in Blender (vehicles-art.js cycleParts); the hand-built one stands in.
function kick(g){
  if(blender.Cycle)return vehicle(g,'Kick',0x30343c)
  const o=group(g)
  const dark=0x24282f,grey=0x6c737d
  box(o,dark,0,.13,0,.17,.05,.9)
  for(const z of [-.42,.42]){const wh=cyl(o,0x15171b,0,.1,z,.2,.05,.2);wh.rotation.z=Math.PI/2}
  const stem=cyl(o,grey,0,.62,-.47,.045,1.05,.045);stem.rotation.x=-.12
  box(o,dark,0,1.13,-.53,.52,.04,.04)
  box(o,0xffd36b,0,1.05,-.56,.06,.04,.02)
  box(o,0xd23a32,0,.22,.46,.08,.03,.02)
  bake(o,'courier-kick')
  return o
}
function make(i){
  const brand=brandIds[i%brandIds.length],b=brands[brand],type=(i>>1)%2===1?'Kick':'Bike',seed=7919*(i+3)+Math.floor(random()*5000)
  const g=group(outside);g.visible=false;g.rotation.order='YXZ'
  const actor=pedestrian(g,seed%4,{...wardrobe(seed),bag:3},true,type==='Kick') // bag 3: no bag of their own, the cube is enough
  const j=actor.userData.joints;let ride=actor
  if(type==='Bike'){vehicle(actor,'Bike',[0x30343c,0x2b62c4,0xe9e4d8,0x1f7a5c][i%4]);roll(actor,actor,'Bike',0,0)}
  else{ride=kick(g);actor.position.y=.155}
  const name=bag(j.body,b),s={i,brand,type,g,actor,ride,name,job:null,order:false,held:0,y:null,last:null,speed:0,obstacle:{x:0,y:0,z:0,a:0,half:.95,flow:true},fell:0,side:1,owed:0}
  folk(g,{name:'Kuller · '+b.food,model:actor,hit:(kind,from)=>strike(s,from),lies:()=>lies(s),lines:['Kiire-kiire, toit jahtub!','Kas sina tellisid pitsa?']})
  return s
}

// ---- Round the camera: the streets, the eateries and the houses, gathered again when the tiles change.
const area={key:'',g:null,steps:null,eateries:[],homes:[],x:0,z:0,at:-1e9} // at: the page's clock, seconds
function refresh(x,z,real){
  const tiles=[...town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-x)<480&&Math.abs(t.z-z)<480)
  const key=tiles.map(t=>t.x+','+t.z+':'+t.built+':'+t.ways.length).join('|')
  // B1731: the new network is made over several frames (knit) and the old one serves until then. A change meanwhile
  // waits for it and is seen by the next refresh, so one always gets done.
  if(key!==area.key&&!area.steps){area.key=key;if(tiles.length)area.steps=graphSteps(tiles.flatMap(t=>t.ways));else area.g=null}
  area.eateries=[];area.homes=[]
  for(const t of tiles){
    for(const q of t.places||[])if(q.kind==='toitlustus'&&Number.isFinite(q.x)&&Math.hypot(q.x-x,q.z-z)<420)area.eateries.push(q)
    for(const a of t.addresses||[])if(Math.hypot(a[0]-x,a[1]-z)<460&&(area.homes.length<900||random()<.2))area.homes.push(a)
  }
  area.x=x;area.z=z;area.at=real
}
// A millisecond of work on the new network.
function knit(){
  for(const until=performance.now()+1;area.steps&&performance.now()<until;){
    const {done,value}=area.steps.next()
    if(done){area.g=value;area.steps=null}
  }
}
const near=(list,x,z,r)=>list.filter(q=>Math.hypot((q.x??q[0])-x,(q.z??q[1])-z)<r)
const pick=list=>list[Math.floor(random()*list.length)]
// B1982: one search at a time, a millisecond of it a picture: whose next round it is (null: a new courier's) and how far it is.
let search=null
// The round for s once it is found, null where there is none, undefined while it is looked for.
function seek(s,from,cx,cz){
  if(search&&search.s!==s)return undefined
  search??={s,steps:plan(from,cx,cz)}
  for(const until=performance.now()+1;;){
    const {done,value}=search.steps.next()
    if(done){search=null;return value}
    if(performance.now()>=until)return undefined
  }
}
// A round from where the courier is (or from an eatery) to an eatery, then to a house: steps for where().
function* plan(from,cx,cz){
  const g=area.g
  if(!g||!area.eateries.length||area.homes.length<2)return null
  for(let tries=0;tries<4;tries++){
    const shop=from?pick(near(area.eateries,cx,cz,around+80))??pick(area.eateries):pick(area.eateries)
    if(!shop)return null
    // One courier at a time at the same eatery's door.
    if(slots.some(q=>q.job?.shop===shop))continue
    const stop=nearest(g,shop.x,shop.z,40)
    if(!stop)continue
    // New on the map at the eatery's door: not right before the camera.
    if(!from&&Math.hypot(stop.x-cx,stop.z-cz)<45)continue
    const homes=area.homes.filter(a=>{const d=Math.hypot(a[0]-shop.x,a[1]-shop.z);return d>90&&d<420})
    const home=pick(homes)
    if(!home)continue
    yield
    const there=yield* riding(g,[stop.x,stop.z],home,900)
    if(!there||there.length<40)continue
    const steps=[]
    if(from){
      const to=yield* riding(g,from,[stop.x,stop.z],700)
      if(!to)continue
      if(to.length>2)steps.push({ride:to,speed:0})
    }
    steps.push({stop:4+random()*6},{ride:there,speed:0},{stop:6+random()*8})
    steps.shop=shop
    return steps
  }
  return null
}
// spread: 'near' puts it on its way a little before where its ride passes closest to cx, cz (a point before the camera:
// the first ones round a player who has just arrived, and in a picture), 'random' anywhere along the round, else at its start.
function start(s,steps,now,spread,cx,cz){
  const v=s.type==='Kick'?5.6:4.6+random()*1.4
  for(const q of steps)if(q.ride)q.speed=v
  let ahead=0
  if(spread==='random')ahead=random()*lengthOf(steps)*.85
  else if(spread==='near'){
    let best=Infinity,before=0
    for(const q of steps){
      if(q.stop){before+=q.stop;continue}
      for(let d=0;d<q.ride.length;d+=2){const o=q.ride.at(d,at),e=Math.hypot(o.x-cx,o.z-cz);if(e<best){best=e;ahead=before+Math.max(0,d-3-random()*12)/v}}
      before+=q.ride.length/v
    }
  }
  s.job={steps,t0:now-ahead,shop:steps.shop}
  s.held=0;s.y=null;s.last=null
}
function free(s){s.job=null;s.g.visible=false;s.speed=0}

// ---- Every frame.
const at={},cars=[],people=[],movers=[],look=new T.Vector3()
const AWAY=110
let turn=0
let gathered=-1,open=0 // open: how many eateries there are round the camera
function gatherCars(x,z){
  // B1982: five times a second, of the cars on the map (traffic-turns.js); a car's place is its own and goes on with it.
  if(!(G.elapsed>=gathered&&G.elapsed-gathered<.2)){
    gathered=G.elapsed;cars.length=0
    for(const {actor} of town.about.cars){const q=actor.position;if(actor.visible&&Math.abs(q.x-x)<270&&Math.abs(q.z-z)<270)cars.push(q)}
    open=near(area.eateries,x,z,around).length
  }
  people.length=0
  if(p.room==='city')people.push(p)
  for(const q of w.others)people.push(q)
}
// B1920: struck, a courier keels over with the vehicle, as the Maestro does (maestro.js), to the side away from the
// blow; the round's clock stands meanwhile, and after a while they ride on.
const LIES=14
function strike(s,from){
  if(s.fell)return
  const way=awayFrom(from,s.g.position)
  s.side=way!=null&&Math.sin(way-s.g.rotation.y)<0?-1:1;s.fell=net.now();sound.thud(3)
}
export const lies=s=>!!s?.fell
function tilt(s){
  const age=(net.now()-s.fell)/1000,k=Math.min(1,Math.max(0,age/.6)),up=Math.min(1,Math.max(0,(age-LIES+.8)/.8))
  s.g.rotation.z=age>LIES?0:s.side*1.4*k*k*(1-up)
  if(age>LIES)s.fell=0
}
// Puts a courier at a place and poses it; foodapp.js calls it for the one it borrowed.
export function show(s,x,z,heading,speed,time,cx=camera.position.x,cz=camera.position.z){
  s.y=town.height(x,z,s.y??undefined)
  s.g.position.set(x,s.y+.04,z);s.g.rotation.y=heading+Math.PI;s.g.visible=true
  s.speed=speed
  const d=Math.hypot(x-cx,z-cz)
  s.name.visible=d<LABEL
  if(s.type==='Bike'&&d<POSE)roll(s.actor,s.actor,'Bike',speed,time)
  // B1765: the one on a kick scooter stands on it as a player does (scooter-pose.js).
  if(s.type==='Kick')s.g.rotation.z=rider(s.actor,s.g,s.ride,'Kick',0,G.elapsed-(s.drawn??G.elapsed),{off:.04})
  s.drawn=G.elapsed
  const o=s.obstacle;o.x=x;o.y=s.y;o.z=z;o.a=heading+Math.PI
  movers.push(o)
}
// Whether a courier at x, z heading so should wait for a car or (unless it rides to them) a player ahead.
export const waits=(x,z,heading,players=true)=>blocked(x,z,heading,cars)||players&&blocked(x,z,heading,people)
// planned, area.at and idle are on the page's own clock (a frozen shared clock still plans and gathers).
let lastNow=null,planned=0,idle=0,near0=0
function frame(){
  movers.length=0
  if(w.game||p.room!=='city'){for(const s of slots)if(!s.order)s.g.visible=false;return}
  const now=net.now()/1000,dt=lastNow===null?0:Math.max(0,Math.min(1,now-lastNow)),real=performance.now()/1000;lastNow=now
  const cx=camera.position.x,cz=camera.position.z
  const jump=Math.hypot(cx-area.x,cz-area.z)
  if(real-area.at>2||jump>60||!area.g&&!area.steps)refresh(cx,cz,real)
  if(area.steps)knit()
  // The camera jumped (a teleport, the free camera): those left behind go, the first new ones come near.
  if(jump>200){near0=3;for(const s of slots)if(s.job&&!s.order&&Math.hypot(s.g.position.x-cx,s.g.position.z-cz)>FAR)free(s)}
  gatherCars(cx,cz)
  const want=wanted((G.clock??G.minutes)??720,open,G.quality)
  let busy=0;for(const s of slots)if(s.job&&!s.order)busy++
  // Nobody about for a while (just arrived, or a jump of the camera): the first few already near, on their way.
  if(busy)idle=real;else if(real-idle>4)near0=3
  // One new round at most every few frames, so the routes are spread over time.
  if(search&&(search.s?!search.s.job||search.s.order:busy>=want))search=null // let go meanwhile
  if(busy<want&&area.g&&(real-planned>.25||search&&!search.s)){
    planned=real
    const s=slots.find(q=>!q.job&&!q.order)
    const steps=s&&seek(null,null,cx,cz)
    if(steps){
      camera.getWorldDirection(look);const l=Math.hypot(look.x,look.z)||1
      start(s,steps,now,near0>0?'near':busy<want-1?'random':false,cx+look.x/l*18,cz+look.z/l*18)
      near0=Math.max(0,near0-1);busy++
    }
  }
  turn++
  for(const s of slots){
    if(!s.job||s.order)continue
    if(s.fell){s.held+=dt;s.owed=0;continue} // B1920
    // B1982: one over AWAY metres off rides on in every second picture: 8 cm a step, not a pixel there.
    s.owed+=dt
    if((turn+s.i&1)&&s.last&&!G.bino&&!(Math.abs(s.last.x-cx)<AWAY&&Math.abs(s.last.z-cz)<AWAY)){movers.push(s.obstacle);continue}
    const step=s.owed;s.owed=0
    if(s.last){
      // Waiting behind a car: the round's clock stops for it.
      s.waits=s.last.moving&&waits(s.last.x,s.last.z,s.last.heading)
      if(s.waits)s.held+=Math.min(step,now-(s.went||0)) // not what between() has ridden already
    }else s.waits=false
    const q=where(s.job.steps,now-s.job.t0-s.held,at)
    if(q.done){
      const from=s.last&&[s.last.x,s.last.z]
      // It waits at the door while the way on is looked for.
      const steps=(busy<=want||s.job.on)&&from?seek(s,from,cx,cz):null
      if(steps===undefined)movers.push(s.obstacle)
      else if(steps)start(s,steps,now,false);else{free(s);busy--}
      continue
    }
    if(Math.hypot(q.x-cx,q.z-cz)>FAR){free(s);busy--;continue}
    const speed=q.moving?s.job.steps[q.step].speed:0
    show(s,q.x,q.z,q.heading,speed,now,cx,cz)
    s.last={x:q.x,z:q.z,heading:q.heading,moving:q.moving}
  }
}

// ---- Lending one to foodapp.js: a free figure of the brand, else the one of that brand furthest off.
export function borrow(brand){
  const cx=camera.position.x,cz=camera.position.z
  const own=slots.filter(s=>s.brand===brand&&!s.order)
  const s=own.find(q=>!q.job)||own.sort((a,b)=>Math.hypot(b.g.position.x-cx,b.g.position.z-cz)-Math.hypot(a.g.position.x-cx,a.g.position.z-cz))[0]
  if(!s)return null
  s.job=null;s.order=true;s.g.visible=false;s.y=null;s.last=null
  return s
}
// Given back where it stands: it rides on to its next round from there.
export function giveBack(s,x,z){
  if(!s)return
  s.order=false
  if(!Number.isFinite(x))return free(s)
  s.job={steps:[{stop:0}],t0:net.now()/1000,shop:null,on:true};s.held=0;s.y=null // a round that is over: the next is looked for (frame)
  s.last={x,z,heading:s.g.rotation.y,moving:false}
}
export const streets=()=>area.g

onSetup(()=>{
  for(let i=0;i<SIZE;i++)slots.push(make(i))
  riders.push(()=>slots.filter(s=>s.g.visible).map(s=>({id:'courier'+s.i,type:s.type,o:s.ride,pos:s.g.position,a:s.g.rotation.y,base:s.type==='Kick'?.94:1.06}))) // B1822
  town.movers.push(()=>movers) // B1615: the cars wait behind a courier or go round it
})
// B1982: in a picture between two of the frames above they only ride on, and those who wait stand (game.js onFrame).
function between(){
  movers.length=0
  if(w.game||p.room!=='city')return
  const now=net.now()/1000
  for(const s of slots){
    if(!s.job||s.order||s.fell||!s.last)continue
    if(s.waits){movers.push(s.obstacle);continue}
    const q=where(s.job.steps,now-s.job.t0-s.held,at)
    if(q.done){movers.push(s.obstacle);continue}
    show(s,q.x,q.z,q.heading,q.moving?s.job.steps[q.step].speed:0,now)
    Object.assign(s.last,{x:q.x,z:q.z,heading:q.heading,moving:q.moving});s.went=now
  }
}
// After the riders of cycle.js (471).
onFrame(472,frame,{turn:true,between})
// B1822: the hands on the grips; B1765: once the bars have turned (parts.js, 473), or they were a frame behind.
onFrame(475,()=>{
  for(const s of slots)if(s.fell)tilt(s)
  for(const s of slots)if(s.g.visible&&(s.type==='Bike'||blender.Cycle)&&s.g.position.distanceTo(camera.position)<40)hold(s.g,s.ride,s.actor.userData.joints,s.type)
})
testApi({couriers:{
  get riders(){return slots.filter(s=>s.g.visible).map(s=>({brand:s.brand,type:s.type,order:s.order,x:+s.g.position.x.toFixed(1),y:+s.g.position.y.toFixed(2),z:+s.g.position.z.toFixed(1),heading:+(s.g.rotation.y-Math.PI).toFixed(3),speed:+s.speed.toFixed(1),held:s.job?+s.held.toFixed(1):0,step:s.last?where(s.job?.steps||[],net.now()/1000-(s.job?.t0||0)-s.held).step:-1}))},
  get area(){return {eateries:area.eateries.length,homes:area.homes.length,edges:area.g?.edges.length||0,want:wanted((G.clock??G.minutes)??720,near(area.eateries,camera.position.x,camera.position.z,around).length,G.quality)}}
}})
