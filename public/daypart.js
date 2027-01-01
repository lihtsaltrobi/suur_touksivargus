// B1197 (rob M132): the city by the clock round the player (daypart-rules.js says what). Twice a second:
// - the street walkers near the player get their role for the part of the day: a bag, shopping bags, a pram, a
//   school backpack at a child's height, a headband, a dog on a leash, a bottle, a vest and a broom (props baked to
//   one mesh each, built once per walker and role, shown or hidden). A role changes only out of sight or after a while.
// - the doors (places.js entrances) show whether the place is open: a roller shutter with SULETUD over a shut door;
//   café and terrace chairs stand out by day and stacked by the wall at night; bars and clubs play music heard near
//   the door; taxis wait by the busy bars of the Old Town and Telliskivi at night and delivery vans unload at the
//   shops at dawn (the traffic goes round them, town.movers).
// Everything from the shared city clock and fixed hashes, so all players see the same.
import {headingOf} from './facing.js'
import {group,box,cyl,bake,vehicle,pedestrian,dispose,T,ink} from './art.js'
import {cab} from './taxi.js'
import {taxiPaint} from './bolt-rules.js'
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {leashed} from './animal-model.js'
import {stand} from './bystanders.js'
import {folk} from './folk.js'
import {weekday} from './piro-rules.js'
import * as sound from './sound.js'
import {isOpen,roleFor,contextAt,roles,chairs,music,taxis,delivery,daypart,hoursText,slotOf,nightGroup} from './daypart-rules.js'
import {distance,anyAt} from './shapes.js'
import {bendsOn} from './curve-rules.js'
import {G,onFrame,onSetup,testApi,p,w,net,town,outside,camera,seldom,inTime} from './game.js'

// The test hook pins the weekday; with ?test the opening hours hold only once pinned, so other checks can still walk
// into any shop at any hour.
const testing=typeof location!=='undefined'&&location.search==='?test'
const pin={day:null,enforce:!testing}
export const today=()=>pin.day??(net?.now?weekday(net.now(),net.epoch):3)
export const minutes=()=>G.minutes??720
// Whether a place lets people in now (interiors.js, prompts.js).
// B1740: a kind of place with a keeper of its own instead of opening hours: {open(place), text(place)} (crew-hideout.js).
export const keepers={}
export const openNow=place=>keepers[place.kind]?keepers[place.kind].open(place):!pin.enforce||isOpen(place,minutes(),today())
export const openText=place=>keepers[place.kind]?.text(place)??'suletud · avatud '+hoursText(place,today())

// ---- The walkers' props, in the walker's own frame (a figure faces -z, about 2 units tall before its scale).
const props={
  commuter(g){box(g,0x2b2b33,.36,.62,0,.1,.3,.42);box(g,ink,.36,.8,0,.03,.06,.16)},
  shopper(g){box(g,0xd9b27a,.37,.6,-.02,.16,.34,.3);box(g,0xf2f2ee,-.37,.6,.02,.14,.3,.26);box(g,0xc0392b,-.37,.66,.02,.15,.06,.27)},
  parent(g){
    box(g,0x2f4a6b,0,.72,-1,.5,.3,.78);box(g,0x24384f,0,.98,-.72,.5,.3,.26);box(g,ink,0,1.04,-.42,.52,.05,.05)
    for(const s of [-1,1]){const r=box(g,ink,s*.22,.88,-.5,.04,.04,.36);r.rotation.x=-.7}
    for(const s of [-1,1])for(const z of [-.72,-1.28]){const w=cyl(g,ink,s*.25,.14,z,.26,.06,.26);w.rotation.z=Math.PI/2}
  },
  kid(g){box(g,0x2a9df4,0,1.22,.25,.44,.5,.2);box(g,0xffd23f,0,1.12,.36,.3,.18,.04)},
  jogger(g){cyl(g,0xff3a6e,0,1.84,0,.45,.07,.45);box(g,0xff3a6e,.31,.95,0,.07,.05,.09)},
  reveller(g){cyl(g,0x2e7d32,.34,.84,-.12,.07,.28,.07);cyl(g,0xe8e8e0,.34,1.0,-.12,.03,.06,.03)},
  sweeper(g){
    box(g,0xff7a00,0,1.27,0,.6,.56,.38);box(g,0xe8f0ff,0,1.12,0,.61,.05,.39)
    const stick=cyl(g,0x8a6a3a,.36,.82,-.42,.04,1.5,.04);stick.rotation.x=.42
    box(g,0x3a3a3a,.36,.1,-.72,.5,.1,.14)
  }
}
// B1770: the dog walks on its own legs (animal-model.js leashed), in step with its walker, still in one draw.
// leads: the walkers whose dog is shown, gathered anew by walkers(), so none of a tile that is gone stays.
const leads=[]
function dogOf(rec,g){
  rec.dog=leashed(g,+String(rec.id).split(',').pop()||0,.5,-1.25,[.34,.86,-.05])
  if(rec.dog)leads.push(rec)
}
onFrame(346.4,()=>{
  for(let i=0;i<leads.length;i++){
    const {dog,shown,actor:{userData:u}}=leads[i]
    if(shown==='dogwalker'&&!u.unseen&&!u.far&&u.gait)dog.step(u.gait.phase,u.gait.speed,u.gait.time)
  }
})
const KID=.7
function showRole(rec,role){
  const a=rec.actor,u=a.userData
  u.base??=a.scale.clone()
  for(const k in rec.props)rec.props[k].visible=k===role
  if((props[role]||role==='dogwalker')&&!rec.props?.[role]){
    rec.props??={}
    const g=group(a);rec.props[role]=g
    if(role==='dogwalker')dogOf(rec,g);else{props[role](g);bake(g,'b1197-'+role)}
  }
  if(role==='kid')a.scale.set(u.base.x*KID,u.base.y*KID,u.base.z*KID);else a.scale.copy(u.base)
  rec.shown=role
}
function hideRole(rec){
  if(!rec.shown)return
  for(const k in rec.props)rec.props[k].visible=false
  if(rec.actor.userData.base)rec.actor.scale.copy(rec.actor.userData.base)
  rec.shown=null
}
// What is round a walker's stretch, once per walker (daypart-rules.js contextAt).
function contextOf(rec){
  const [x,z]=rec.at,places=[],stops=[],schools=[]
  let trees=0
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-x)>450||Math.abs(t.z-z)>450)continue
    for(const q of t.places||[])if(Math.abs(q.x-x)<130&&Math.abs(q.z-z)<130)places.push(q)
    for(const s of t.stops||[])if(Math.abs(s[0]-x)<70&&Math.abs(s[1]-z)<70)stops.push(s)
    for(const d of t.details||[]){
      if(d[0]==='school')schools.push(d)
      else if(d[0]==='tree'&&Math.abs(d[1]-x)<40&&Math.abs(d[2]-z)<40)trees++
    }
  }
  return contextAt(x,z,{places,stops,schools,trees})
}
export const near={roles:120,props:55,hide:62,sight:38,patience:15,doors:90,cars:110}
function walkers(now,m,day,slot){
  const counts={}
  for(const r of roles)counts[r]=0
  leads.length=0
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-p.x)>near.roles+160||Math.abs(t.z-p.z)>near.roles+160)continue
    for(const rec of t.walkers){
      if(!rec.at||rec.officer)continue
      if(rec.dog&&rec.shown==='dogwalker')leads.push(rec)
      const a=rec.actor.position,d=Math.hypot(a.x-p.x,a.z-p.z),out=rec.on!==false&&a.y>-50
      if(d>near.roles&&!rec.shown)continue
      if(rec.slot!==slot||rec.day!==day){rec.ctx??=contextOf(rec);rec.role=roleFor(rec.id,m,day,rec.ctx);rec.slot=slot;rec.day=day}
      if(out&&d<near.roles)counts[rec.role]++
      if(d>near.hide||rec.mount){hideRole(rec);continue}
      if(d>near.props||rec.shown===rec.role)continue
      // A new role in view waits until the walker is out of sight, or a while at the latest.
      if(rec.shown!==undefined&&rec.shown!==null&&d<near.sight&&!rec.actor.userData.unseen&&rec.actor.visible){
        rec.roleSince??=now
        if(now-rec.roleSince<near.patience*1000)continue
      }
      rec.roleSince=null
      showRole(rec,rec.role)
    }
  }
  return counts
}

// ---- The doors.
const dressed=new Map() // door -> {g, shutter, out, stacked, open, chairs}
let signMat=null
function shutSign(){
  if(signMat)return signMat
  const c=document.createElement('canvas');c.width=256;c.height=64
  const x=c.getContext('2d');x.fillStyle='#3b3f46';x.fillRect(0,0,256,64);x.fillStyle='#ffd8a8';x.font='900 40px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('SULETUD',128,34)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  signMat={geo:new T.PlaneGeometry(),mat:new T.MeshBasicMaterial({map})}
  return signMat
}
// Free pavement at a door-local point: not in a house, not on the carriageway.
const free=(t,door,u,v)=>{
  const c=Math.cos(door.a),s=Math.sin(door.a),x=door.x+u*c+v*s,z=door.z-u*s+v*c
  return !anyAt(t.solids,x,z,.35)&&!t.ways.some(q=>q.width>=3&&distance(q.line,x,z,q.width/2+.8)<q.width/2+.5)
}
// B1737: a door stays the same one when its tile is built again: whether its chairs have room is asked anew.
const sideOf=door=>door.x*7+door.z*3&1?1:-1,room=(door,t)=>{const u=sideOf(door)*3.1;return free(t,door,u,.2)&&free(t,door,u-.6,.2)&&free(t,door,u+.6,.2)}
const terrace=door=>door.places.find(q=>chairs(q,720,3)!==null)
function dress(door,t){
  const y=town.height(door.x,door.z),g=group(outside,door.x,y,door.z,door.a),rec={g,open:null,chairs:null,t,solids:t.solids}
  // The roller shutter over the door and its box, with the sign; drawn only while shut.
  const shutter=group(g)
  box(shutter,0x8d949c,0,1.3,-.7,1.72,2.5,.05)
  for(let i=0;i<9;i++)box(shutter,0x6f767e,0,.25+i*.27,-.67,1.72,.03,.02)
  box(shutter,0x5c636b,0,2.66,-.72,1.9,.26,.24)
  bake(shutter,'b1197-shutter')
  const {geo,mat}=shutSign(),label=new T.Mesh(geo,mat);label.position.set(0,1.6,-.64);label.scale.set(1.2,.3,1);shutter.add(label)
  shutter.visible=false;rec.shutter=shutter
  // Café chairs: a table with two chairs out on one side of the door, or the chairs stacked by the wall.
  const place=terrace(door),side=sideOf(door),u=side*3.1
  if(place&&room(door,t)){
    const out=group(g),stacked=group(g)
    box(out,0xe9e4da,u,.74,.2,.7,.05,.7);cyl(out,ink,u,.37,.2,.06,.74,.06)
    for(const s of [-1,1]){
      box(out,0x2f6f5e,u+s*.62,.45,.2,.42,.05,.42);box(out,0x2f6f5e,u+s*.82,.72,.2,.05,.5,.42)
      for(const dz of [-.17,.17])for(const dx of [-.17,.17])box(out,ink,u+s*.62+dx,.22,.2+dz,.03,.44,.03)
    }
    for(let i=0;i<4;i++)box(stacked,0x2f6f5e,u,.45+i*.09,-.75,.42,.05,.42)
    box(stacked,0x2f6f5e,u+side*.2,.8,-.75,.05,.55,.42)
    box(stacked,0xe9e4da,u-side*.55,.4,-.9,.7,.7,.05)
    bake(out,'b1197-chairs-out');bake(stacked,'b1197-chairs-stacked')
    out.visible=stacked.visible=false
    Object.assign(rec,{out,stacked,terrace:place})
  }
  dressed.set(door,rec)
  return rec
}
// B1160: the shutter of a shut door, which rattles with it (doors.js).
export const shutterOf=door=>dressed.get(door)?.shutter
function undress(door){const rec=dressed.get(door);if(rec){dispose(rec.g);dressed.delete(door)}}
function doors(m,day){
  const seen=new Set(),list=[]
  for(const t of town.tiles.values()){
    if(!t.doors||!t.built||Math.abs(t.x-p.x)>300||Math.abs(t.z-p.z)>300)continue
    for(const door of t.doors){
      if(door.info)continue
      const d=Math.hypot(door.x-p.x,door.z-p.z)
      if(d>near.doors)continue
      seen.add(door)
      let rec=dressed.get(door)
      if(rec&&rec.solids!==t.solids){rec.solids=t.solids;if(terrace(door)&&room(door,t)!==!!rec.out){undress(door);rec=null}}
      rec??=dress(door,t)
      const open=!pin.enforce||door.places.some(q=>isOpen(q,m,day))
      if(open!==rec.open){rec.open=open;rec.shutter.visible=!open}
      if(rec.out){const c=chairs(rec.terrace,m,day);if(c!==rec.chairs){rec.chairs=c;rec.out.visible=c==='out';rec.stacked.visible=c==='stacked'}}
      list.push({door,d,rec})
    }
  }
  for(const door of [...dressed.keys()])if(!seen.has(door))undress(door)
  return list
}

// ---- Taxis by the bars at night and delivery vans at dawn, by the kerb nearest the door.
const parked=new Map() // door -> {g, kind, slot, obstacle}
export const obstacles=[]
function kerb(t,door){
  let best=25,at=null
  for(const q of t.ways){
    if(q.width<5)continue
    const line=q.line
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
      const from=bendsOn(line,i-1)?0:3,to=bendsOn(line,i)?0:3 // B2425
      if(len<.1||len<from+to)continue
      const f=Math.max(from/len,Math.min(1-to/len,((door.x-x)*dx+(door.z-z)*dz)/(len*len))),X=x+dx*f,Z=z+dz*f,d=Math.hypot(door.x-X,door.z-Z)
      if(d>=best||d<1)continue
      best=d;const nx=(door.x-X)/d,nz=(door.z-Z)/d,off=q.width/2-1.05
      // Facing along the lane on the door's side (right-hand traffic: the kerb on its right).
      let fx=dx/len,fz=dz/len
      if(-fz*nx+fx*nz<0){fx=-fx;fz=-fz}
      at={x:X+nx*off,z:Z+nz*off,a:Math.atan2(-fx,-fz),fx,fz}
    }
  }
  return at
}
function park(door,t,kind,count){
  const at=kerb(t,door)
  if(!at)return null
  const g=group(outside),cars=[]
  for(let i=0;i<count;i++){
    const x=at.x-at.fx*i*5.6,z=at.z-at.fz*i*5.6,y=town.height(x,z)
    // B1616: each waiting taxi its own look, the same for everybody at this door.
    const o=kind==='taxi'?cab(g,0,0,undefined,taxiPaint(['rank',Math.round(door.x),Math.round(door.z),i].join(','))):vehicle(g,'Van',0xf4f4f0)
    o.position.set(x,y,z);o.rotation.y=at.a
    cars.push({x,z,y,a:at.a,ride:true,hard:true,half:kind==='taxi'?2.3:2.6})
  }
  if(kind==='van'){
    // Two crates behind the van and a man carrying a third to the door.
    const bx=at.x+at.fx*3.4,bz=at.z+at.fz*3.4,y=town.height(bx,bz)
    for(let i=0;i<2;i++)box(g,0x9b7b4f,bx+i*.55*at.fz,y+.25,bz-i*.55*at.fx,.5,.5,.5)
    const man=stand(pedestrian(g,1,wardrobe(Math.abs(Math.round(door.x*13+door.z))%9973),true)),mx=(bx+door.x)/2,mz=(bz+door.z)/2
    man.position.set(mx,town.height(mx,mz),mz);man.rotation.y=headingOf(door.x-bx,door.z-bz)
    poseNpc(man.userData.joints,0,0,0);box(man,0x9b7b4f,0,1.05,-.38,.48,.4,.4)
    folk(man,{name:'Kaubamees',lines:['Kaup tuleb tagaukse kaudu.','See kast on raske, tee ruumi!']}) // B1920
  }
  return {g,kind,cars}
}
function vehicles(list,m,day){
  let taxisOut=0,vansOut=0
  const want=new Map()
  for(const {door,d,rec} of list){
    if(d>near.cars)continue
    const n=taxis(door,m,day)
    if(n&&taxisOut<3){want.set(door,{kind:'taxi',n:Math.min(n,3-taxisOut),t:rec.t});taxisOut+=Math.min(n,3-taxisOut);continue}
    if(vansOut<2&&delivery(door,m,day)){want.set(door,{kind:'van',n:1,t:rec.t});vansOut++}
  }
  // Come and go only out of sight (far off or behind the camera), so nobody sees one pop up.
  camera.getWorldDirection(look)
  const hidden=door=>{const dx=door.x-p.x,dz=door.z-p.z;return Math.hypot(dx,dz)>70||dx*look.x+dz*look.z<0}
  for(const [door,q] of parked)if(!want.has(door)&&(hidden(door)||Math.hypot(door.x-p.x,door.z-p.z)>near.cars)){dispose(q.g);parked.delete(door)}
  for(const [door,q] of want)if(!parked.has(door)&&hidden(door)){const made=park(door,q.t,q.kind,q.n);if(made)parked.set(door,made)}
  obstacles.length=0
  for(const q of parked.values())obstacles.push(...q.cars)
}
const look=new T.Vector3()

// ---- Music at the door of an open bar or club: a muffled four-on-the-floor kick and a bass line.
let bus=null,beat=0
const bpm=124,step=60/bpm
function play(level,door){
  const live=sound.outside()
  if(!live||level<=0){if(bus){bus.gain.gain.setTargetAtTime(0,bus.ctx.currentTime,.3)}return}
  if(bus?.ctx!==live.ctx){
    const {ctx,master}=live,gain=ctx.createGain(),lp=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
    lp.type='lowpass';lp.frequency.value=700;gain.gain.value=0;gain.connect(lp);lp.connect(pan);pan.connect(master)
    bus={ctx,gain,lp,pan};beat=ctx.currentTime+.1
  }
  const {ctx,gain,lp,pan}=bus,t=ctx.currentTime,d=Math.hypot(door.x-p.x,door.z-p.z)
  gain.gain.setTargetAtTime(level*.35/(1+d/5),t,.4)
  lp.frequency.setTargetAtTime(d<3?1800:700,t,.3)
  camera.getWorldDirection(look)
  const sx=door.x-p.x,sz=door.z-p.z,side=(look.x*sz-look.z*sx)/Math.max(1,d)
  pan.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,-side)),t,.2)
  if(beat<t)beat=t+.05
  while(beat<t+1){
    const k=ctx.createOscillator(),kg=ctx.createGain()
    k.frequency.setValueAtTime(120,beat);k.frequency.exponentialRampToValueAtTime(45,beat+.12)
    kg.gain.setValueAtTime(.9,beat);kg.gain.exponentialRampToValueAtTime(.001,beat+.25)
    k.connect(kg);kg.connect(gain);k.start(beat);k.stop(beat+.27);k.onended=()=>{k.disconnect();kg.disconnect()}
    const b=ctx.createOscillator(),bg=ctx.createGain(),n=[55,55,65.4,49][Math.floor(beat/step/4)%4]
    b.type='triangle';b.frequency.value=n
    bg.gain.setValueAtTime(0,beat+step/2);bg.gain.linearRampToValueAtTime(.5,beat+step/2+.02);bg.gain.exponentialRampToValueAtTime(.001,beat+step*.95)
    b.connect(bg);bg.connect(gain);b.start(beat+step/2);b.stop(beat+step);b.onended=()=>{b.disconnect();bg.disconnect()}
    beat+=step
  }
}

const state={part:null,counts:{},heard:0,door:null}
let next=0,list=[]
onSetup(()=>{town.movers.push(()=>obstacles)})
onFrame(346,()=>{
  const city=p.room==='city'&&!w.game
  if(!city){for(const door of [...dressed.keys()])undress(door);for(const q of parked.values())dispose(q.g);parked.clear();obstacles.length=0;play(0);return seldom}
  const now=performance.now()
  if(now<next)return inTime((next-now)/1000)
  next=now+500
  const m=minutes(),day=today(),slot=slotOf(m)
  state.part=daypart(m,day,state.part||{})
  state.counts=walkers(now,m,day,slot)
  list=doors(m,day)
  vehicles(list,m,day)
  // The loudest open bar or club within 35 m.
  let best=0,at=null
  for(const {door,d} of list){
    if(d>35)continue
    const l=Math.max(...door.places.map(q=>music(q,m,day)))*(1-d/35)
    if(l>best){best=l;at=door}
  }
  state.heard=best;state.door=at
  play(best,at||p)
})
testApi({daypart:{
  // Pin the weekday (1 Monday … 7 Sunday, null to follow the clock) and switch the opening hours on.
  pin(day,enforce=true){pin.day=day;pin.enforce=enforce;next=0;for(const t of town.tiles.values())for(const rec of t.walkers)rec.slot=null},
  get now(){return {minutes:minutes(),day:today(),...daypart(minutes(),today())}},
  get counts(){return {...state.counts}},
  walkers(r=near.roles){
    const out=[]
    for(const t of town.tiles.values())for(const rec of t.walkers){
      if(!rec.role)continue
      const a=rec.actor.position,d=Math.hypot(a.x-p.x,a.z-p.z)
      if(d<r)out.push({id:rec.id,role:rec.role,shown:rec.shown??null,out:rec.on!==false,d:Math.round(d),ctx:rec.ctx})
    }
    return out
  },
  doors(r=near.doors){
    const out=[]
    for(const [door,rec] of dressed){
      const d=Math.hypot(door.x-p.x,door.z-p.z)
      if(d<r)out.push({name:door.places.map(q=>q.name).join(' / '),kind:door.places[0].kind,type:door.places[0].type||door.places[0].shop,
        open:rec.open,hours:hoursText(door.places[0],today()),chairs:rec.chairs,music:Math.max(...door.places.map(q=>music(q,minutes(),today()))),
        group:nightGroup(door,minutes(),today()),d:Math.round(d)})
    }
    return out.sort((a,b)=>a.d-b.d)
  },
  get vehicles(){return [...parked.entries()].map(([door,q])=>({kind:q.kind,n:q.cars.length,at:door.places[0].name}))},
  get music(){return {level:+state.heard.toFixed(2),at:state.door?.places?.[0]?.name??null}}
}})
