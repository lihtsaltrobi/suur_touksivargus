// B1160 (M092): the doors of the places in the city (places.js entrances), the doors of the rooms built inside their
// houses (interiors.js) and the cemeteries' gates really open: a leaf on its hinge swings open in about half a second
// on E or when one walks into it, stays open while somebody stands in the doorway and swings shut a few seconds after.
// E mid-swing turns it back. A shut place's door (B1197 opening hours) only rattles with its shutter and says when it
// opens. A light vehicle pushes a gate open, never a house door. Everyone sees the same: what is done to a door goes
// into the room state (only on a change), the swinging shut after is worked out alike on every computer.
// Only the doors within budget.live metres are moving leaves; the rest stay the city's still ones. Rules: door-rules.js.
import {group,box,dispose} from './art.js'
import {cover} from './door-parts.js'
import {rooms} from './interiors.js'
import {visit,doorway} from './places.js'
import {enter} from './rooms.js'
import {openNow,openText,shutterOf} from './daypart.js'
import {cemeteries,gates} from './cemetery-rules.js'
import {weight} from './mass-rules.js'
import {toast} from './hud.js'
import {chooser,mark} from './nearest.js'
import * as sound from './sound.js'
import {kinds,shut,progress,phase,angle,use,push,settle,inDoorway,pushing,pushes,rattle,settled,budget,MOST,stale,keyOf,validDoor,entry,newer} from './door-rules.js'
import {G,onFrame,onUi,onPrompt,ask,testApi,p,w,net,town,outside,ui,down} from './game.js'

const live=new Map() // key -> the opening: {key, kind, x, z, y, a, half, src, g, leaves, s, clear, rattled, then}
let calmFrom=-Infinity,made=0,freed=0,sent=0,rev=-1,tidied=0
const now=()=>net.now()/1000,clock=()=>performance.now()/1000 // the calm after a menu goes by the real clock
const gateList=cemeteries.flatMap(c=>gates(c).map(q=>({x:q.x,z:q.z,a:q.a+Math.PI/2})))

// The frame of an opening: u along it, v across it (v>0 the street side of a place's door).
const local=(o,x,z)=>{const dx=x-o.x,dz=z-o.z,c=Math.cos(o.a),s=Math.sin(o.a);return {u:dx*c-dz*s,v:dx*s+dz*c}}
const turn=(o,x,z)=>{const c=Math.cos(o.a),s=Math.sin(o.a);return {u:x*c-z*s,v:x*s+z*c}}
// The place's door: the still leaf's plane 0.86 m behind the door point, its own leaf drawn while it is ours.
const placeAt=d=>({x:d.x-.86*Math.sin(d.a),z:d.z-.86*Math.cos(d.a)})
const roomOf=d=>rooms().find(r=>r.door===d)
const lockedOf=o=>o.src?.places?!o.src.places.some(openNow)&&!(G.indoor&&G.indoor.door===o.src&&G.indoor.where==='room'):false

// The candidates near the player: every place's door with a door, the cemeteries' gates.
function candidates(){
  const out=[],r=budget.live
  for(const t of town.tiles.values()){
    if(!t.doors||Math.abs(t.x-p.x)>r+160||Math.abs(t.z-p.z)>r+160)continue
    for(const d of t.doors){
      if(d.info||!d.shut)continue
      const at=placeAt(d),far=Math.hypot(at.x-p.x,at.z-p.z)
      if(far<r||d.live)out.push({key:keyOf(at.x,at.z),kind:'door',x:at.x,z:at.z,y:d.y,a:d.a,half:.63,src:d,far})
    }
  }
  for(const q of gateList){
    const far=Math.hypot(q.x-p.x,q.z-p.z)
    if(far<r)out.push({key:keyOf(q.x,q.z),kind:'gate',x:q.x,z:q.z,y:town.height(q.x,q.z),a:q.a,half:2.5,src:null,far})
  }
  return out.sort((a,b)=>a.far-b.far).slice(0,budget.most)
}
// The moving leaf. A place's door: the leaf on its hinge at the right jamb, opening out to the street, with the dark
// of the house behind it (the still leaf of the tile is hidden meanwhile). A gate: two iron leaves on the pillars.
// A door with its room built behind it moves the room's own leaf (interiors.js), nothing new is drawn.
function build(o){
  if(o.kind==='gate'){
    const g=group(outside,o.x,o.y,o.z,o.a),iron=0x26302a
    o.leaves=[-1,1].map(s=>{
      const h=group(g,s*o.half,0,0),l=-s*(o.half-.05)
      box(h,iron,l/2,1.75,0,Math.abs(l),.06,.06);box(h,iron,l/2,.25,0,Math.abs(l),.06,.06)
      for(let i=1;i<10;i++)box(h,iron,l*i/10,1,0,.035,1.6,.035)
      box(h,iron,l,1,0,.07,1.65,.07)
      h.userData.dir=s<0?1:-1
      return h
    })
    o.g=g
  }else{
    const d=o.src,g=group(outside,d.x,d.y,d.z,d.a)
    box(g,0x0b0d10,0,1.2,-.875,1.2,2.2,.01)
    const h=group(g,.63,0,-.86)
    box(h,0x56cabb,-.63,1.25,0,1.26,2.23,.064);box(h,0x173b4d,-.63,1.73,.05,1.06,.98,.06);box(h,0xffd57a,-1.04,.92,.08,.12,.12,.12)
    h.userData.dir=1
    o.g=g;o.leaves=[h];o.mine=false
  }
  o.g.traverse(m=>{if(m.isMesh)m.castShadow=false})
  o.g.visible=false
  made++
}
function release(o){
  if(o.g)dispose(o.g)
  if(o.src)cover(o.src,'leaf',false)
  live.delete(o.key);freed++
}
// Which leaf is drawn: the room's when one stands behind the door, else ours, shown only while it is not shut.
function draw(o,t){
  const k=progress(o.s,t,o.kind),r=o.src?.live&&roomOf(o.src)
  const turnBy=angle(k,o.kind)+rattle(o.rattled??-9,t)
  let show=false
  if(r){
    r.open=k;r.hinge.rotation.y=-turnBy
    if(o.g)o.g.visible=false
  }else if(o.g){
    show=o.kind==='gate'||k>0||rattle(o.rattled??-9,t)!==0
    o.g.visible=show
    for(const h of o.leaves)h.rotation.y=h.userData.dir*turnBy
  }
  if(o.src&&show!==!!o.covered){o.covered=show;cover(o.src,'leaf',show,[1,2,3])}
  const sh=o.src&&rattle(o.rattled??-9,t)!==0&&shutterOf(o.src)
  if(sh)sh.position.z=rattle(o.rattled,t)*.6
}

// What is done to a door, for everyone: into the room state, with the oldest door out when it is full.
function share(o,tries=3){
  if(!net.online||w.game||p.room!=='city')return
  const e=entry(o.x,o.z,o.kind,o.s),key=keyOf(e.x,e.z),change={[key]:e},state=net.state
  const doors=Object.keys(state).filter(k=>k.startsWith('door:')&&k!==key)
  if(doors.length>=MOST)change[doors.sort((a,b)=>state[a].t-state[b].t)[0]]=null
  sent++
  net.change(change,null,()=>{if(tries>1&&net.online)setTimeout(()=>share(o,tries-1),200+Math.random()*300)})
}
// E at it, or walking into it. how: 'use' or 'push'. Answers what it did.
function act(o,how,then=null){
  const t=now(),locked=lockedOf(o),r=(how==='use'?use:push)(o.s,t,o.kind,locked)
  if(r.did==='rattle'){
    if(t-(o.rattled??-9)>.6){o.rattled=t;sound.thud(1.2)}
    if(o.src?.places&&(how==='use'||t-(o.said??-9)>4)){o.said=t;toast(o.src.places[0].name+': '+openText(o.src.places[0]))}
    return 'rattle'
  }
  if(r.s===o.s)return r.did
  o.s=r.s;o.then=r.s.o?then:null
  if(r.did==='open')sound.tick()
  share(o)
  return r.did
}

// A few times a second: the doors near by become moving leaves, those left behind the city's still ones again, and
// what others did to them comes from the room state.
onUi(103,()=>{
  if(w.game||p.room!=='city'){for(const o of [...live.values()])release(o);return}
  const list=candidates(),keep=new Set()
  for(const c of list){
    keep.add(c.key)
    let o=live.get(c.key)
    if(o&&o.src!==c.src){release(o);o=null}
    if(!o){
      o={...c,s:shut(now()),clear:-Infinity}
      const was=net.state[c.key]
      if(validDoor(c.key,was))o.s={o:was.o,t:was.t,f:was.f}
      live.set(c.key,o)
      if(c.kind==='gate'||!c.src.live)build(o)
    }else if(!o.g&&!c.src?.live)build(o)
    o.y=c.y;o.far=c.far
  }
  for(const o of [...live.values()])if(!keep.has(o.key))release(o)
  const room=net.rooms.city
  if(room&&room.rev!==rev){
    rev=room.rev
    const t=now()
    for(const key in room.values){
      if(!key.startsWith('door:'))continue
      const v=room.values[key],o=live.get(key)
      if(!validDoor(key,v))continue
      if(o&&newer(o.s,v)){o.s={o:v.o,t:v.t,f:v.f};o.then=null}
      // Long left alone: out of the room state, one at a time.
      if(t-v.t>stale&&t>tidied){tidied=t+2;net.change({[key]:null},null,()=>{})}
    }
  }
})

// Every frame: who stands in the doorways, who walks or rides into them, the swing closing them, the leaves.
let lastX=0,lastZ=0,lastT=0
onFrame(296,dt=>{
  if(ui.modal)calmFrom=clock()
  if(w.game||!live.size){lastX=p.x;lastZ=p.z;return}
  const t=now(),others=net.players.filter(q=>q.id!==net.id&&q.room==='city')
  const step=G.elapsed-lastT>.5?null:{x:(p.x-lastX)/Math.max(dt,1e-3),z:(p.z-lastZ)/Math.max(dt,1e-3)}
  lastX=p.x;lastZ=p.z;lastT=G.elapsed
  const calm=settled(calmFrom,clock())&&!down()
  const foot=!p.ride&&!p.seat&&!p.carry&&!p.swimming,kg=p.ride?weight(p.ride):0
  for(const o of live.values()){
    const me=local(o,p.x,p.z),near=Math.abs(p.y-o.y)<2
    // Somebody in the doorway keeps it open.
    if(near&&inDoorway(me.u,me.v,o.half)||others.some(q=>{const l=local(o,q.x,q.z);return inDoorway(l.u,l.v,o.half)}))o.clear=t
    // Into it on foot (a place's door with only the house wall behind it opens with E only), or in a light vehicle.
    if(calm&&near&&step&&Math.abs(me.v)<3&&(foot?o.kind==='gate'||o.src?.live:p.ride&&pushes(o.kind,kg))){
      const v=turn(o,step.x,step.z)
      if(pushing(me.u,me.v,v.u,v.v,o.half,foot))act(o,'push')
    }
    const s=settle(o.s,t,o.kind,o.clear)
    if(s!==o.s){o.s=s;o.then=null}
    // Opened with E to go in: in when it stands open, if still at it.
    if(o.then&&phase(o.s,t,o.kind)==='open'){const go=o.then;o.then=null;go()}
    draw(o,t)
  }
})

// The nearest door or gate within reach of its doorway: E opens it, E again (or mid-swing) shuts it. A place's door
// with no room behind it opens and then goes in (places.js visit); a door shared by several places keeps its old
// prompt (prompts.js), a counter inside a room wins (interiors.js 46).
// B1156: of several within reach the one the player faces, never one behind a wall, the last one held (nearest.js);
// each is measured at the point of its doorway nearest to the player.
const picks=chooser('doors')
let pickAt=null
const show=(key,label,fn)=>ask(key,label,fn)&&mark(pickAt)
function nearest(){
  const list=[]
  for(const o of live.values()){
    if(Math.abs(p.y-o.y)>2)continue
    const l=local(o,p.x,p.z),d=Math.hypot(Math.max(0,Math.abs(l.u)-o.half),l.v)
    if(d>=1.9)continue
    const u=Math.max(-o.half,Math.min(o.half,l.u)),c=Math.cos(o.a),s=Math.sin(o.a)
    // On the player's side of the leaf, near the wall's face: a place's leaf stands 0.86 m in the house.
    const v=Math.sign(l.v||1)*Math.min(Math.abs(l.v),.9)
    list.push({key:o.key,x:o.x+u*c+v*s,z:o.z-u*s+v*c,y:o.y,o})
  }
  const c=picks.pick(list)
  pickAt=c
  return c?.o||null
}
onPrompt(168,()=>{
  if(w.game||p.room!=='city'||p.ride||p.seat||p.carry||down())return false
  const o=nearest()
  if(!o)return false
  const t=now(),ph=phase(o.s,t,o.kind,lockedOf(o)),name=kinds[o.kind].name,cap=name[0].toUpperCase()+name.slice(1)
  const go=f=>()=>{if(settled(calmFrom,clock()))f()}
  if(o.src&&!o.src.live){
    const kind=doorway(o.src),place=o.src.places[0],door=o.src
    if(kind!=='enter')return false
    if(ph==='locked')return show('E',place.name+' · suletud',go(()=>act(o,'use')))
    if(ph==='opening')return show('E','Sulge uks',go(()=>act(o,'use')))
    const inside=()=>{if(!w.game&&Math.hypot(door.x-p.x,door.z-p.z)<2.6)enter(visit(place))}
    if(ph==='open')return show('E',place.name,go(inside))
    return show('E',place.name,go(()=>act(o,'use',inside)))
  }
  if(ph==='locked')return show('E',cap+' on lukus',go(()=>act(o,'use')))
  return show('E',(ph==='open'||ph==='opening'?'Sulge ':'Ava ')+name,go(()=>act(o,'use')))
})

testApi({doors:{
  get live(){return live.size},get made(){return made},get freed(){return freed},get sent(){return sent},
  // The moving doors near by: {key, kind, x, z, a, half, phase, k (how far open), drawn, room (a room behind it), far}.
  get list(){const t=now();return [...live.values()].map(o=>({key:o.key,kind:o.kind,x:o.x,z:o.z,a:o.a,half:o.half,
    phase:phase(o.s,t,o.kind,lockedOf(o)),k:+progress(o.s,t,o.kind).toFixed(2),drawn:!!o.g?.visible,leaf:!!o.g,room:!!o.src?.live,
    name:o.src?.places?.[0]?.name||null,far:+Math.hypot(o.x-p.x,o.z-p.z).toFixed(1)}))},
  // A point in front of a door, out metres on its street side, and the way to face it.
  front(key,out=1.2){const o=live.get(key);if(!o)return null;const c=Math.cos(o.a),s=Math.sin(o.a);return {x:o.x+s*out,z:o.z+c*out,a:o.a}},
  get nearest(){return nearest()?.key||null},
  state(key){return net.state[key]||null},
  get calm(){return settled(calmFrom,clock())},
  kinds,
}})
