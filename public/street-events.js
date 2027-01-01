// B1196 (M130): random street events in the shared world (street-events-rules.js): a street musician with a small
// crowd, an ice-cream van with a queue, movers and a sofa, a dog on the loose, a burst water pipe, a film crew. The
// schedule comes from the shared clock and the tile's streets, so everybody near one sees the same thing; what a
// player does there (a coin, an ice cream, a hand with the sofa, catching the dog, standing in as an extra, racing
// through) and the cast's answer stay in this browser. At most three are drawn, the nearest; one is only started
// while its people are still walking in from afar or out of the player's sight, and they walk and drive off at the end.
// The frame step allocates nothing: the schedule is looked at once a second, the figures are built when one begins.
import {headingOf} from './facing.js'
import {group,box,cyl,orb,sign,vehicle,pedestrian,figure,dispose} from './art.js'
import {animal} from './animals.js'
import {blender} from './sport-model.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {stepNpc} from './npc-motion.js'
import * as R from './street-events-rules.js'
import {housesOf} from './shady-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {give} from './snack.js'
import {sharer} from './picture-share.js'
import {G,onFrame,onSetup,onPrompt,testApi,ask,p,w,net,town,outside,stats,ui,floor,down} from './game.js'
import {earn} from './earn.js'
import {strew} from './verges.js'
import {slab} from './props-rules.js'
import {thing,stand as stand_,clear} from './thing-rules.js'
import {again,fell} from './things.js'
import {specOf} from './drive-rules.js'

let root=null,skew=0,pinned=null,lastLook=-1e9,last=''
const drawn=[],found=[],forced=[],done=new Set(),seen=new Set(),spotCache=new WeakMap()
const now=()=>pinned??net.now()+skew
const pose={x:0,z:0,a:0,moving:false,shown:false,size:0,lift:0},st={stage:'',f:0}
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!p.chill

// The street spots of cell i,j once its tile is built (the same data everywhere), kept per tile.
function spotsOf(i,j){
  const t=town?.tiles?.get(i+','+j)
  if(!t?.built)return null
  const had=spotCache.get(t)
  if(had)return had
  const s=R.spotsIn(i,j,t.ways,[...t.rails,...t.trams||[],...t.driven?.trams||[]],housesOf(t));spotCache.set(t,s);return s
}

// ---- The look of each role.
const vest=0xff7a1a,hat=0xffd21a
const sayings={laps:['Vaata, kui äge!','Mina tahan ka!'],kolija:['Ettevaatust, raske asi!'],tööline:['Ära veel kraani keera!'],näitleja:['Kas mu soeng on korras?'],režissöör:['Vaikust võtteplatsil!']}
function person(g,seed,role){
  const look=wardrobe(seed)
  if(role.role==='tööline')Object.assign(look,{gear:0,bag:0})
  const o=stand(pedestrian(g,seed%4,look,true),true)
  if(role.role==='tööline'){box(o,vest,0,1.22,0,.52,.5,.32);box(o,hat,0,1.83,0,.3,.12,.32)}
  if(role.role==='muusik'){const a=group(o,0,1.1,-.28);box(a,0xb3222c,0,0,0,.5,.34,.2);box(a,0xf3eee2,.27,0,0,.05,.3,.19)} // the accordion
  if(role.role==='režissöör'){box(o,0x1e1e22,0,1.82,-.04,.3,.08,.34);box(o,0x1e1e22,0,1.79,-.2,.3,.02,.14)} // a cap
  if(role.role==='kolija')box(o,0x2a5fa8,0,1.22,0,.5,.5,.31)
  if(role.small)o.scale.multiplyScalar(.68)
  folk(o,{name:role.role[0].toUpperCase()+role.role.slice(1),minor:!!role.small,lines:sayings[role.role]}) // B1920
  return o
}
function prop(g,role,ev){
  const o=group(g)
  if(role.role==='kast'){box(o,0x4a2c1c,0,.06,0,.95,.1,.38);box(o,0x9c1d2a,0,.11,0,.85,.02,.3);for(const x of [-.2,.1,.25])orb(o,0xf2c94c,x,.13,0,.05,.02,.05)}
  else if(role.role==='diivan'){box(o,0x3d6b4f,0,0,0,2,.42,.85);box(o,0x3d6b4f,0,.35,.33,2,.4,.2);for(const x of [-.95,.95])box(o,0x335a43,x,.2,0,.16,.5,.85)}
  else if(role.role==='kastid'){for(const [x,y,z] of [[0,.22,0],[.55,.22,.1],[.25,.62,.05]])box(o,0xc49a62,x,y,z,.5,.42,.45)}
  else if(role.role==='lomp'){const s=cyl(o,0x4d6c8a,0,.02,0,3.6,.03,6.2);s.receiveShadow=true}
  else if(role.role==='purse'){for(let k=0;k<5;k++)orb(o,0xcfe6f5,Math.sin(k*1.3)*.15,.3+k*.28,Math.cos(k*1.3)*.15,.18,.3,.18)}
  else if(role.role==='koonused'){
    // As they are carried in and away; while the work goes on they are things of the street (below).
    for(const [kind,u,v] of R.fence){const g=group(o,-(v+1.5)*ev.side,0,-u);strew(g,kind,0,0,0,0)}
  }else if(role.role==='kaamera'){
    for(let k=0;k<3;k++){const l=cyl(o,0x222226,Math.sin(k*2.1)*.25,.7,Math.cos(k*2.1)*.25,.03,1.45,.03);l.rotation.z=Math.sin(k*2.1)*.17;l.rotation.x=-Math.cos(k*2.1)*.17}
    box(o,0x1b1b1f,0,1.5,0,.32,.3,.55);cyl(o,0x111111,0,1.52,-.36,.13,.2,.13).rotation.x=Math.PI/2
  }else if(role.role==='silt'){
    cyl(o,0x333333,0,.75,0,.05,1.5,.05)
    for(const turn of [0,Math.PI])sign(o,'VAIKUST! VÕTE KÄIB',0,1.6,turn?-.03:.03,1.9,.42,'#b3121b','#ffffff').rotation.y=turn
  }
  return o
}
// B1982: one member of the cast a frame. The whole of it at once held a slow computer's frame up by 20 ms and more.
function* building(ev){
  const g=group(root);g.name='Tänavasündmus · '+R.kinds[ev.kind].name
  const make=(role,n)=>{
    const seed=ev.seed+n*7
    let o
    if(role.kind==='van'){
      o=group(g);vehicle(o,'Van',ev.kind==='jaatis'?0xf6b6d0:0xe9e9ee)
      const label=ev.kind==='jaatis'?'JÄÄTIS':'KOLIMINE · 24/7'
      // B1820: clear of the front door and the tail; the ice cream is sold through a hatch in the side towards the
      // queue, the sign behind it.
      const hatch=ev.kind==='jaatis'?-ev.side:0,wall=blender.Van?.965:1.02
      if(hatch){
        box(o,0x2a2230,hatch*(wall-.03),1.56,.45,.1,.8,1.02);box(o,0xffffff,hatch*(wall+.13),.92,.45,.38,.5,1.08)
        box(o,0xd6336c,hatch*(wall+.17),2.02,.45,.5,.04,1.1).rotation.z=hatch*.35
      }
      for(const s of [-1,1])sign(o,label,s*wall,1.65,s===hatch?1.58:1.02,s===hatch?1.06:2.2,.42,ev.kind==='jaatis'?'#ffffff':'#1c3d6e',ev.kind==='jaatis'?'#d6336c':'#ffffff').rotation.y=s*Math.PI/2
    }else if(role.kind==='dog')o=animal(g,'dog',seed)
    else if(role.kind==='prop')o=prop(g,role,ev)
    else if(role.kind==='inside'){o=figure(g,seed%4,wardrobe(seed));for(const leg of o.userData.joints?.legs||[])leg.scale.setScalar(.001);folk(o,{name:'Jäätisemüüja',off:[0,0],talk:false})} // B1820: hidden by the van's side
    else o=person(g,seed,role)
    o.visible=false
    return o
  }
  const objs=[],cast=R.casts[ev.kind]
  for(let n=0;n<cast.length;n++){objs.push(make(cast[n],n));yield}
  // Lines said over and over, built once and shown in turn; a reaction's bubble is made when it is said.
  const main=objs[0]
  const lines={
    muusik:['♪ ♫ ♪',objs[0]],jaatis:['Jäätis! Värske jäätis!',objs[1]],koer:['Muri! Muri, tule siia!',objs[1]],
    film:['Kaamera! Võtame!',objs[2]],kolimine:['Üks, kaks, tõsta!',objs[1]],toru:['Kus see kraan on?',objs[2]],
  }[ev.kind]
  const cue=sign(lines[1],lines[0],0,2.35,0,Math.min(3.6,.15*lines[0].length+.6),.32,'#ffffff','#172537',true);cue.visible=false
  return {ev,g,objs,main,cue,feet:objs.map(()=>({x:NaN,z:NaN,y:0,built:-1})),odd:false,hard:[],bubble:null,quiet:0,upset:0,near:0,caught:-1,shouted:0}
}
let making=null // {ev,work}: the one being built
function further(){
  const {work}=making;let q=null
  try{q=work.next()}finally{if(!q||q.done)making=null} // one that failed is not gone on with
  if(q.done)drawn.push(q.value)
}
const finish=()=>{while(making)further()}
function drop(k){const v=drawn[k];dispose(v.g);drawn.splice(k,1)}
function say(v,o,text){
  if(v.bubble)dispose(v.bubble)
  v.bubble=sign(o,text,0,2.6,0,Math.min(4.2,.15*text.length+.7),.34,'#ffffff','#172537',true)
  v.quiet=performance.now()+3500;last=text
}

// ---- Once a second: which events are near, which to start drawing and which to let go.
function look(t){
  R.eventsNear(p.x,p.z,t,spotsOf,{epoch:net.epoch??undefined,busy:net.events?.list,out:found})
  for(const ev of forced)if(t<ev.end+R.tail*1000&&!found.some(e=>e.id===ev.id))found.push(ev)
  for(let k=drawn.length-1;k>=0;k--){
    const v=drawn[k]
    if(R.mustGo(R.stageAt(v.ev,t,st).stage,Math.hypot(v.ev.x-p.x,v.ev.z-p.z)))drop(k)
  }
  for(const ev of R.nearest(found,p.x,p.z)){
    if(making)break // the next one at the next look
    if(drawn.length>=R.most||drawn.some(v=>v.ev.id===ev.id))continue
    const s=R.stageAt(ev,t,st)
    if(!R.mayShow(s.stage,s.f,Math.hypot(ev.x-p.x,ev.z-p.z)))continue
    making={ev,work:building(ev)}
    if(!seen.has(ev.id)&&s.stage==='arrive'&&Math.hypot(ev.x-p.x,ev.z-p.z)<150){seen.add(ev.id);toast('📍 '+R.kinds[ev.kind].line)}
  }
}

// B1982: the ground under one that stays where it is, asked for once and again as tiles come and go.
function ground(f,x,z){
  if(f.x!==x||f.z!==z||f.built!==town.changes){f.x=x;f.z=z;f.built=town.changes;f.y=floor(x,z)}
  return f.y
}
// ---- Every frame: the poses, the lines, the local reactions.
function step(v,t,secs,dt){
  const ev=v.ev,cast=R.casts[ev.kind],stage=R.stageAt(ev,t,st).stage,on=stage==='on'
  const metres=Math.hypot(ev.x-p.x,ev.z-p.z),r=R.kinds[ev.kind].radius
  // B1982: a long way off all of it goes on in every second picture; who looks through a glass or a sight sees each.
  const closer=!!G.bino||G.zoom>0;v.odd=!v.odd
  if(metres>AWAY&&!closer&&v.odd)return
  const shotAgo=G.lastShot>=0?G.elapsed-G.lastShot:-1
  if(on&&R.disturbs(metres,Math.abs(p.speed||0),shotAgo,r)&&performance.now()>v.upset){
    v.upset=performance.now()+5000;say(v,v.main,R.shouts[ev.kind])
    if(ev.kind==='koer')sound.bark(false,metres)
  }
  const upset=performance.now()<v.upset
  // The film crew: walking through a running take stops it.
  if(on&&ev.kind==='film'&&R.rolling((t-ev.middle)/1000)&&performance.now()>v.shouted){
    const a=v.objs[3].position,b=v.objs[4].position
    if(Math.hypot((a.x+b.x)/2-p.x,(a.z+b.z)/2-p.z)<3.5){v.shouted=performance.now()+8000;say(v,v.objs[2],R.shouts.film)}
  }
  // Watching quietly for a while.
  if(on&&metres<R.watchAt&&Math.abs(p.speed||0)<1){v.near+=dt;if(v.near>R.watchFor&&!done.has(ev.id+':watch')){done.add(ev.id+':watch');toast(R.watched[ev.kind])}}
  else v.near=0
  if(v.bubble&&performance.now()>v.quiet){dispose(v.bubble);v.bubble=null}
  const s=(t-ev.middle)/1000,limbs=metres<APART||metres>AWAY||closer||v.odd // B1982: far off their limbs move in every second picture
  v.cue.visible=on&&!v.bubble&&!upset&&(ev.kind==='film'?R.rolling(s)&&s%20<2.5:ev.kind==='muusik'||s%7<2.6)
  for(let n=0;n<cast.length;n++){
    const role=cast[n],o=v.objs[n]
    R.poseAt(ev,role,v.caught>=0&&on&&ev.kind==='koer'?v.caught:t,pose)
    o.visible=pose.shown&&!(role.cones&&placed.has(ev.id))
    if(!pose.shown)continue
    if(role.with==='kolija'&&(isDown(v.objs[1])||isDown(v.objs[2]))){o.position.y=floor(o.position.x,o.position.z)+.21;continue} // B1920: put down
    let x=pose.x,z=pose.z
    if(v.caught>=0&&on&&role.kind==='dog'){const q=v.objs[1].position;x=q.x+.9;z=q.z+.4}
    const y=ground(v.feet[n],x,z)+(role.with==='kolija'?.95:role.kind==='inside'?.3:0)
    o.position.set(x,y,z)
    o.rotation.y=upset&&!role.kind&&!pose.moving?headingOf(p.x-x,p.z-z):pose.a+Math.PI
    if(role.kind==='prop'){
      if(role.puddle)o.scale.set(pose.size||.001,1,pose.size||.001)
      else if(role.spray)o.scale.set(1,.6+.4*Math.abs(Math.sin(secs*9)),1)
      else o.scale.setScalar(Math.max(.001,pose.size))
    }else if(role.kind==='dog'){o.userData.ground=y;if(pose.moving)o.userData.animate(secs*16+n)}
    else if(!role.kind&&limbs){
      stepNpc(o,secs,n*.7+ev.seed%5)
      if(pose.lift)for(const arm of o.userData.joints.arms)arm.rotation.x=1.32
      if(role.role==='muusik'&&on&&!upset)o.userData.joints.arms[0].rotation.x=1.1+.25*Math.sin(secs*3)
    }
  }
  if(on&&ev.kind==='koer'&&metres<40&&Math.floor(secs/4)!==Math.floor((secs-dt)/4)&&v.caught<0)sound.bark(false,metres)
}
// ---- B2388: what of it is hard. The barriers and cones round the hole are things of the street like its bins (things.js): a blow knocks them over, for
// everybody the same. The vans, the sofa, the boxes, the camera and the board stand in the walls of the frame while one is near. And the traffic knows what is in
// its lane, wherever it drives here, drawn or not: it goes round it, or waits.
const placed=new Map(),roadworks=[],spot={x:0,z:0},SOLID={kast:null,lomp:null,purse:null,koonused:null,auto:[1,2.45,2.1],diivan:[1,.45,.85],kastid:[.6,.35,.8],kaamera:[.32,.32,1.6],silt:[.1,.1,1.7]}
function put(ev){
  const list=[]
  for(const [kind,u,v] of R.fence){
    R.toWorld(ev,u,v,spot);const x=Math.round(spot.x*100)/100,z=Math.round(spot.z*100)/100,t=town.current(x,z)
    if(!t?.built||!t.things||!t.g){take(list);return null}
    const y=floor(x,z),g=group(t.g,x,y,z,ev.a),q=thing(kind,x,y,z);stand_(t,q,[g],strew(g,kind,x,y,z,ev.a));list.push({t,g,q,built:t.built});if(t.props)t.props.version=(t.props.version||0)+1
    again(t)
  }
  return list
}
function take(list){
  for(const {t,g,q} of list){const i=t.things?.indexOf(q);if(i>=0)t.things.splice(i,1);if(!q.was)clear(q);if(t.props)t.props.version=(t.props.version||0)+1;dispose(g)}
}
function settle(t){
  roadworks.length=0
  for(const ev of found){
    const s=R.stageAt(ev,t,st),on=s.stage==='on'||s.stage==='arrive'&&s.f>.93||s.stage==='leave'&&s.f<.04,near=Math.hypot(ev.x-p.x,ev.z-p.z)
    if(ev.kind==='toru'){
      const had=placed.get(ev.id),lost=had?.some(o=>!town.tiles.has(keyOf(o.t))||town.tiles.get(keyOf(o.t))!==o.t||o.t.built!==o.built)
      if(had&&(!on||lost)){take(had);placed.delete(ev.id)}
      if(on&&!placed.has(ev.id)&&near<300){const l=put(ev);if(l)placed.set(ev.id,l)}
    }
    for(const role of R.casts[ev.kind]){
      const inWay=role.kind==='van'||role.cones||role.carry
      if(!inWay)continue
      R.poseAt(ev,role,t,pose);if(!pose.shown||role.cones&&!on)continue
      const y=floor(pose.x,pose.z)
      if(role.cones){const b=R.inTheRoad.toru;R.toWorld(ev,b.u,b.v,spot);roadworks.push({x:spot.x,y,z:spot.z,a:ev.a,ride:true,hard:true,type:'Van',half:b.half,speed:0})}
      else if(role.kind==='van')roadworks.push({x:pose.x,y,z:pose.z,a:pose.a+Math.PI,ride:true,hard:true,type:'Van',flow:pose.moving||undefined,v:pose.moving?6:0,speed:pose.moving?6:0})
      else if(!ev.w||Math.abs(-Math.sin(ev.a)*(pose.z-ev.z)+Math.cos(ev.a)*(pose.x-ev.x))<ev.w/2)roadworks.push({x:pose.x,y,z:pose.z})
    }
  }
  for(const [id,l] of placed)if(!found.some(e=>e.id===id)){take(l);placed.delete(id)}
}
let settled=0
const keyOf=t=>Math.round(t.x/300)+','+Math.round(t.z/300)
onSetup(()=>town.movers.push(()=>roadworks))
// A car of the traffic, or one that drives by somebody's word, that touches a barrier or a cone after all knocks it over.
function brush(){
  for(const l of placed.values())for(const {q} of l){
    if(q.was)continue
    for(const c of town.about.cars){
      const o=c.actor?.position;if(!o||o.x-q.x>5||o.x-q.x<-5||o.z-q.z>5||o.z-q.z<-5||!(Math.abs(c.speed)>.4))continue
      const a=c.actor.rotation.y,k=specOf(c.type),s=Math.sin(a),n=Math.cos(a),x=q.x-o.x,z=q.z-o.z
      if(Math.abs(x*s+z*n)<k.long+.1&&Math.abs(x*n-z*s)<k.wide+(q.kind==='barrier'?.35:.1)){fell(q,a,Math.abs(c.speed),false,true);break}
    }
  }
}
// Before the player moves (movement.js 220), after the walls of this frame are there (rides.js 200).
onFrame(201.5,()=>{
  if(!drawn.length||p.room!=='city'||w.game)return
  for(const v of drawn){
    if(Math.hypot(v.ev.x-p.x,v.ev.z-p.z)>70)continue
    const cast=R.casts[v.ev.kind]
    for(let n=0;n<cast.length;n++){
      const o=v.objs[n],s=SOLID[cast[n].role];if(!s||!o.visible)continue
      const b=v.hard[n]??=slab(0,0,s[0]*2,s[1]*2,0,0),a=o.rotation.y,q=o.position
      b.x=q.x;b.z=q.z;b.h=q.y+s[2];b.a=a;b.c=Math.cos(a);b.s=Math.sin(a);G.walls.push(b)
    }
  }
})
const APART=45,AWAY=120
let tick=0
const turn=sharer(1) // B1982
onFrame(327,()=>{
  const ms=performance.now(),dt=tick?Math.min(.25,(ms-tick)/1000):0;tick=ms
  if(!root){if(!outside)return;root=group(outside);root.name='Tänavasündmused'}
  const city=p.room==='city'&&!w.game
  root.visible=city
  if(!city)return
  const t=now()
  if(ms-lastLook>1000){lastLook=ms;look(t)}
  if(ms-settled>180&&(found.length||placed.size||roadworks.length)){settled=ms;settle(t)}
  if(placed.size)brush()
  if(making&&turn.may()){further();turn.done(performance.now()-ms)}
  for(let k=0;k<drawn.length;k++)step(drawn[k],t,ms/1000,dt)
})

// ---- E: the act of the nearest running event, once each.
const actors={muusik:6,jaatis:0,kolimine:1,koer:0,film:3}
function doAct(v){
  const ev=v.ev,a=R.acts[ev.kind],r=R.outcome(ev.kind,a?.key,{money:stats.money,done:done.has(ev.id)})
  if(!r)return false
  if(r.money<0&&stats.money< -r.money||r.text.startsWith('Sul pole')){toast(r.text);return true}
  done.add(ev.id);earn(stats,r.money,'event');if(r.food)give(r.food)
  sound.ping();toast(r.text+(r.money>0?' · +€'+r.money:r.money<0?' · −€'+(-r.money):''))
  say(v,ev.kind==='film'?v.objs[2]:ev.kind==='koer'?v.objs[1]:v.main,a.say)
  if(ev.kind==='koer')v.caught=now()
  return true
}
onPrompt(226.85,()=>{
  if(!free())return false
  const t=now()
  for(let k=0;k<drawn.length;k++){
    const v=drawn[k],ev=v.ev,a=R.acts[ev.kind]
    if(!a||done.has(ev.id)||R.stageAt(ev,t,st).stage!=='on')continue
    const o=v.objs[actors[ev.kind]]
    if(!o?.visible||isDown(o))continue
    const reach=R.reach+(ev.kind==='jaatis'?1.6:ev.kind==='kolimine'?1.2:0)
    if(Math.hypot(o.position.x-p.x,o.position.z-p.z)>reach)continue
    return ask('E',a.label,()=>doAct(v))
  }
  return false
})

// ---- For the browser check (?test): start one near the player now, move the clock, read the state.
function nearSpot(kind,x,z){
  let best=null
  for(let i=R.cellOf(x)-1;i<=R.cellOf(x)+1;i++)for(let j=R.cellOf(z)-1;j<=R.cellOf(z)+1;j++)for(const q of spotsOf(i,j)||[]){
    if(R.suits(kind,q)&&(!best||Math.hypot(q.x-x,q.z-z)<Math.hypot(best.x-x,best.z-z)))best=q
  }
  return best&&Math.hypot(best.x-x,best.z-z)<120?best:{x:Math.round(x),z:Math.round(z)+8,a:0,w:0,type:'square'}
}
const view=v=>{
  const t=now(),s=R.stageAt(v.ev,t,{stage:'',f:0})
  return {id:v.ev.id,kind:v.ev.kind,stage:s.stage,f:+s.f.toFixed(3),x:v.ev.x,z:v.ev.z,a:v.ev.a,side:v.ev.side,
    metres:+Math.hypot(v.ev.x-p.x,v.ev.z-p.z).toFixed(1),
    roles:R.casts[v.ev.kind].map((role,n)=>({role:role.role,shown:v.objs[n].visible,x:+v.objs[n].position.x.toFixed(2),z:+v.objs[n].position.z.toFixed(2)}))}
}
testApi({streetEvents:{
  get drawn(){return drawn.map(view)},
  get found(){return found.map(e=>({id:e.id,kind:e.kind,x:e.x,z:e.z,start:e.start,end:e.end}))},
  kinds:R.kindIds,
  // kind near x,z (the player's spot) starting at `at` (now): the same arguments give every page the same event.
  force(kind,{at,x=p.x,z=p.z}={}){
    if(!R.kinds[kind])return null
    const start=Math.round(at??now()),q=nearSpot(kind,x,z),ev=R.make(kind,q,start,'test:'+kind+':'+start+':'+Math.round(q.x)+','+Math.round(q.z),.3)
    if(!forced.some(e=>e.id===ev.id))forced.push(ev)
    lastLook=-1e9
    return {id:ev.id,kind,x:ev.x,z:ev.z,a:ev.a,side:ev.side,start:ev.start,middle:ev.middle,leave:ev.leave,end:ev.end}
  },
  // Moves this page's event clock by ms (from now), so the middle and the end come without waiting.
  skew(ms){skew=ms;lastLook=-1e9;return now()},
  // Holds this page's event clock at t (null: back to the shared clock), so two pages show the very same moment.
  pin(t){pinned=t==null?null:+t;lastLook=-1e9;return now()},
  clear(){forced.length=0;finish();while(drawn.length)drop(0);skew=0;pinned=null;done.clear()},
  act(id){const v=drawn.find(v=>v.ev.id===id);return v?doAct(v):false},
  said:()=>last,
  get objects(){return root?root.children.length:0},
}})
