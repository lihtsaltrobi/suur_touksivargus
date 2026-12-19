// B1384: lamp posts, street signs, stop posts, shelters, benches and bins. One that is hit hard enough breaks off
// and flies out of the way, and the car drives on a little slower; B1546: a lamp post stops a car at town speed and
// dents it (mass-rules.js). Everybody nearby sees the same flight. After a few minutes a new one stands in its
// place. Weights: mass-rules.js, flights: thing-rules.js. B1200: the loose ones too (cones, boxes, crates, café chairs),
// lifted and thrown (breakables.js); what is broken is kept in the room state for those who come later, and the
// splinters and bodies are capped (breakables-rules.js).
import {T,box,dispose,group} from './art.js'
import {join,paint} from './weld.js'
import {things,mended,clear,restore,same,weight,lean,hurt,whole,crashBlow,chance,flight,pose} from './thing-rules.js'
import {impact} from './mass-rules.js'
import {bitsOf,debris,sets,bodies as most,due,MOST,keyOf,validBroke,validToss,liftable,hands,resetAfter} from './breakables-rules.js'
import {enclosed,vehicles,slide} from './physics.js'
import * as sound from './sound.js'
import {G,w,p,net,town,outside,distance,onFrame,onUi,onEvent,testApi} from './game.js'

const sight=260,gone=new T.Matrix4().makeScale(0,0,0)
// What is broken now, by place, so that a tile that is built anew leaves it out too.
const broken=[],bodies=[],shards=[],seen=new WeakMap()
// B1200: breakables.js listens here for what the player breaks himself (the police). held: the body in his hands.
export const on={broke:null}
let held=null

// The drawn pieces of a thing with their places in the world, taken before it disappears.
function pieces(q){
  const list=[],m=new T.Matrix4()
  q.parts.forEach(({mesh,i},k)=>{
    // Taken out of the tile already (lifted, B1200): where it stood.
    if(q.was)m.copy(q.was[k]);else mesh.getMatrixAt(i,m)
    const color=new T.Color();mesh.getColorAt(i,color)
    list.push({m:{geometry:mesh.geometry,material:{color}},matrix:mesh.matrixWorld.clone().multiply(m)})
  })
  const plates=q.meshes.filter(o=>o.parent&&!q.parts.some(x=>x.mesh===o)).map(o=>({geometry:o.geometry,material:o.material,matrix:o.matrixWorld.clone()}))
  if(q.plate?.mesh){
    const {mesh,from,count}=q.plate,geometry=new T.BufferGeometry()
    for(const name of ['position','uv','normal']){
      const a=mesh.geometry.attributes[name],was=name==='position'&&q.plate.was
      if(!a)continue // B1617: the advert mesh is lit, so its plates take their normals along
      geometry.setAttribute(name,new T.BufferAttribute(was?was.slice():a.array.slice(from*a.itemSize,(from+count)*a.itemSize),a.itemSize))
    }
    geometry.setIndex(Array.from({length:count/4},(_,k)=>[0,1,2,2,1,3].map(n=>n+k*4)).flat())
    plates.push({geometry,material:mesh.material,matrix:mesh.matrixWorld.clone(),own:true})
  }
  return {list,plates}
}
// Takes the thing out of the drawn tile and out of everyone's way.
function hide(q){
  if(q.was)return
  q.was=q.parts.map(({mesh,i})=>{
    const m=new T.Matrix4();mesh.getMatrixAt(i,m);place(mesh,i,gone);return m
  })
  for(const o of q.meshes)o.visible=false
  if(q.plate?.mesh){
    const {mesh,from,count}=q.plate,a=mesh.geometry.attributes.position
    q.plate.was=a.array.slice(from*3,(from+count)*3)
    a.array.fill(0,from*3,(from+count)*3);a.needsUpdate=true
  }
  clear(q)
}
function place(mesh,i,m){mesh.setMatrixAt(i,m);mesh.instanceMatrix.addUpdateRange(i*16,16);mesh.instanceMatrix.needsUpdate=true}
function mend(q){
  if(!q.was)return
  q.parts.forEach(({mesh,i},k)=>place(mesh,i,q.was[k]))
  for(const o of q.meshes)o.visible=true
  if(q.plate?.was){const a=q.plate.mesh.geometry.attributes.position;a.array.set(q.plate.was,q.plate.from*3);a.needsUpdate=true}
  delete q.was;restore(q)
}
// One flying body out of some pieces: its own middle is the origin and the way it flies is -z.
function body(list,plates,q,angle,speed,n,count){
  const g=group(outside,q.x,q.y,q.z,angle),spin=group(g);g.name='Lendav asi'
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),bounds=new T.Box3()
  if(list.length){
    const geometry=join(list.map(({m,matrix})=>({m,matrix:inv.clone().multiply(matrix)})))
    const mesh=new T.Mesh(geometry,paint);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true;spin.add(mesh)
    geometry.computeBoundingBox();bounds.union(geometry.boundingBox)
  }
  for(const {geometry,material,matrix,own} of plates){
    const mesh=new T.Mesh(geometry,material);mesh.matrixAutoUpdate=false;mesh.matrix.copy(inv).multiply(matrix)
    mesh.userData.tileGeometry=!!own;spin.add(mesh)
    geometry.computeBoundingBox();bounds.union(geometry.boundingBox.clone().applyMatrix4(mesh.matrix))
  }
  const middle=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()).multiplyScalar(.5)
  const turned=new T.Group();turned.add(...spin.children);turned.position.copy(middle).negate();spin.add(turned)
  const start=middle.clone().applyMatrix4(g.matrixWorld)
  const tall=size.y>size.z*1.2,lie=Math.max(.04,tall?size.z:size.y)
  const f=flight({kg:things[q.kind].kg/count,speed,high:middle.y,lie,tall,luck:chance(q.x,q.z,n)})
  // A wall stops it. The pieces of a bench part a little on their way.
  const away=angle+(chance(q.x,q.z,n+40)-.5)*(count>1?.9:.35)
  const reach=pose(f,f.time).go,end=slide({x:start.x,y:start.y,z:start.z},away,reach,G.walls)
  const b={g,spin,f,q,start,away,angle,size,lie,far:Math.hypot(end.x-start.x,end.z-start.z),since:G.elapsed,yaw:(chance(q.x,q.z,n+80)-.5)*(tall?.8:5)}
  bodies.push(b)
  return b
}
function fly(q,angle,speed){
  const {list,plates}=pieces(q),{apart}=things[q.kind]
  if(!apart)body(list,plates,q,angle,speed,0,1)
  else{
    // The long boards and panes go each their own way, the small iron stays with one of the two ends.
    const size=new T.Vector3(),at=new T.Vector3(),ends=[[],[]],long=[]
    for(const part of list){
      const e=part.matrix.elements;size.set(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))
      if(Math.max(size.x,size.y,size.z)>1)long.push(part)
      else{at.setFromMatrixPosition(part.matrix);ends[(at.x-q.x)*Math.cos(q.a||0)-(at.z-q.z)*Math.sin(q.a||0)>0?0:1].push(part)}
    }
    const groups=[...long.map(part=>[part]),...ends.filter(l=>l.length)]
    groups.forEach((l,n)=>body(l,[],q,angle,speed,n,groups.length))
  }
  // The oldest wreckage makes room; never what is in the hands.
  while(bodies.length>most){const i=bodies.findIndex(b=>b!==held);dispose(bodies[i].g);bodies.splice(i,1)}
}
// Splinters of glass from a lamp or a pane, paper and cups out of a bin.
// B1200: wooden splinters of a crate; how many of them all: breakables-rules.js debris().
const bits={glass:[0xd8f3f6,0xb5dde5,0xffe9a8],litter:[0xf4efe2,0xd9603b,0x4c8bb8,0xc9a15d],splinters:[0x8e6034,0x6a4424,0xc89a62]}
function scatter(q,angle,speed){
  const kind=bitsOf(q.kind),n=debris(q.kind,speed)
  if(!kind||!n)return
  while(shards.length>=sets)dispose(shards.shift().g)
  const g=group(outside,q.x,q.y,q.z),high=q.kind==='lamp'?5:things[q.kind].loose?.3:q.kind==='bin'?.9:1.4,list=[];g.name='Killud'
  for(let i=0;i<n;i++){
    const s=kind==='glass'?.07+.1*Math.random():kind==='splinters'?.05+.05*Math.random():.13+.1*Math.random()
    const o=kind==='splinters'?box(g,bits[kind][i%3],0,high,0,s*4,s*.4,s):box(g,bits[kind][i%bits[kind].length],0,high,0,s,kind==='glass'?.015:s*.6,s*.8);o.castShadow=false
    const a=angle+(Math.random()-.5)*2.4,v=(.3+Math.random()*.7)*(speed*.7+2)
    list.push({o,x:-Math.sin(a)*v,z:-Math.cos(a)*v,y:1+Math.random()*(2+speed*.2),spin:(Math.random()-.5)*16})
  }
  shards.push({g,list,since:G.elapsed,high})
}
const find=(kind,x,z)=>{
  for(const t of town.tiles.values())if(Math.abs(t.x-x)<152&&Math.abs(t.z-z)<152){const q=t.things?.find(q=>same(q,kind,x,z));if(q)return q}
}
// The thing at this place breaks, for everyone. Wherever it is not drawn yet it is at least remembered.
// B1200: old, from the room state: it broke a while ago, so it is only gone (or lies there, if near); h: lifted.
function smash({k,x,z,a,v,h,until},old=false){
  if(broken.some(b=>b.kind===k&&Math.hypot(b.x-x,b.z-z)<1.5))return
  const q=find(k,x,z)
  broken.push({kind:k,x,z,until:until??net.now()/1000+mended})
  if(!q||q.was)return
  const d=distance(q)
  if(h){hide(q);return d<24&&sound.thud(2-d*.1)}
  if(d<sight){
    fly(q,a,old?0:v)
    // Seen long after: it lies where it came to rest.
    if(old){for(const b of bodies)if(b.q===q)b.since=-1e9}
    else scatter(q,a,v)
  }
  hide(q)
  if(old)return
  const {made,glass}=things[k]
  if(made==='metal'||made==='tin')sound.clang(d*.8,q)
  if(glass)sound.shatter(d*.8,q)
  if(d<24)sound.thud(Math.min(9,3+v*.3)-d*.3)
}
// Called by drive() when the player's vehicle touches a thing; answers what the crash does (mass-rules.js impact).
// It stands and stops the vehicle, which takes the blow, or it breaks and flies off. The engine of a car that stands
// leaning on it pushes it over in about a second.
export function knock(q,speed,angle,dt){
  const type=p.ride,car=enclosed(type),o=impact(weight(type),speed,q.kind,undefined,whole(q))
  // B1200: a loose thing that is knocked away goes like one that breaks.
  hurt(q,o.gives!=='stops'?Infinity:crashBlow(q.kind,o.spent)+(car?lean(vehicles[type].power)*dt:0))
  if(q.left>0)return o
  if(o.gives==='stops'){o.gives='breaks';o.after=0}
  // Hit off the middle of the bumper, it leaves to that side.
  const side=((q.x-p.x)*Math.cos(angle)-(q.z-p.z)*Math.sin(angle))/vehicles[type].r
  fell(q,angle-Math.max(-1,Math.min(1,side))*.5,speed)
  return o
}
// Breaks a thing for everyone and sends it off that way. Angles as for people: 0 looks along -z.
export function fell(q,angle,speed,h=false){
  const round=n=>Math.round(n*100)/100
  const e={k:q.kind,x:round(q.x),z:round(q.z),a:round(angle),v:h?0:round(Math.max(speed,1.5)),...h&&{h:true}}
  smash(e);net.emit({broke:e});share(e)
  on.broke?.(q,e)
}
// B1200: into the room state, unless it is full (then only those here now saw it).
// A change that lost a race with another one (two things broken in one moment) is sent again.
function share(e,tries=4){
  const state=net.state,key=keyOf(e.k,e.x,e.z)
  if(w.game||p.room!=='city'||state[key])return
  let n=0;for(const k in state)if(k.startsWith('broke:'))n++
  if(n>=MOST)return
  const b=broken.find(b=>b.kind===e.k&&Math.hypot(b.x-e.x,b.z-e.z)<1.5)
  if(!b)return
  net.change({[key]:{...e,until:Math.round(b.until)}},null,()=>{if(tries>1&&net.online)setTimeout(()=>share(e,tries-1),300+Math.random()*400)})
}
// B1200: a loose thing into the player's hands, for everyone gone from its place.
export function lift(q){
  if(held||q.was||!liftable(q.kind))return false
  fell(q,p.a,0,true)
  const {list,plates}=pieces(q)
  held=body(list,plates,q,p.a,0,0,1);held.held=true
  return true
}
export const holding=()=>held&&{kind:held.q.kind,x:held.q.x,z:held.q.z}
// Throws what is in the hands ahead at speed v, for everyone.
export function hurl(v,a=p.a){
  if(!held)return false
  const at=hands(p,a),round=n=>Math.round(n*100)/100,q=held.q
  const e={k:q.kind,x:round(q.x),z:round(q.z),X:round(at.x),Y:round(at.y),Z:round(at.z),a:round(a),v:round(v)}
  toss(e);net.emit({toss:e})
  return true
}
function toss(e){
  let b=held&&same(held.q,e.k,e.x,e.z)?held:bodies.find(b=>same(b.q,e.k,e.x,e.z))
  if(b===held)held=null
  if(!b){
    const q=find(e.k,e.x,e.z)
    if(!q||!q.was||distance(q)>sight)return
    const {list,plates}=pieces(q);b=body(list,plates,q,e.a,0,0,1)
  }
  b.held=false;b.rest=false;b.since=G.elapsed;b.away=b.angle=e.a;b.yaw=(chance(e.X,e.Z,9)-.5)*4
  b.start.set(e.X,e.Y,e.Z)
  b.f=flight({kg:things[e.k].kg,speed:e.v,high:Math.max(b.lie,e.Y-town.height(e.X,e.Z)),lie:b.lie,tall:false,luck:.5})
  const end=slide({x:e.X,y:e.Y,z:e.Z},e.a,pose(b.f,b.f.time,at).go,G.walls)
  b.far=Math.hypot(end.x-e.X,end.z-e.Z)
}
onEvent(122,e=>{
  const b=e.broke
  if(!w.game&&b&&typeof b==='object'&&Object.hasOwn(things,b.k)&&[b.x,b.z,b.a,b.v].every(Number.isFinite))smash({k:b.k,x:b.x,z:b.z,a:b.a,v:b.h?0:Math.max(1,Math.min(60,b.v)),h:b.h===true})
  if(!w.game&&validToss(e.toss))toss(e.toss)
})
// B1200: what others broke before we came, from the room state; and what nobody has put back for long, out of it.
let rev=-1,tidied=0
onUi(141,()=>{
  const room=net.rooms.city
  if(w.game||p.room!=='city'||!room||room.rev===rev)return
  rev=room.rev
  const now=net.now()/1000
  for(const key in room.values){
    if(!key.startsWith('broke:'))continue
    const o=room.values[key]
    if(!validBroke(key,o))continue
    if(now>o.until+resetAfter+30){if(now>tidied){tidied=now+3;rev=-1;net.change({[key]:null},null,()=>{})}continue}
    // A fresh one comes as an event too, with its flight: wait for that a moment.
    if(now<o.until&&now<o.until-mended+2)rev=-1
    else if(now<o.until)smash(o,true)
  }
})
const turn=new T.Euler(),at={go:0,up:0,turn:0}
onFrame(206,dt=>{
  if(w.game)return
  // A tile that was built anew: what is broken there stays broken.
  if(broken.length)for(const t of town.tiles.values())if(t.things&&seen.get(t)!==t.built){
    seen.set(t,t.built)
    for(const b of broken){const q=t.things.find(q=>same(q,b.kind,b.x,b.z));if(q)hide(q)}
  }
  // Nobody should see the new one appear out of nothing.
  const now=net.now()/1000
  for(let i=broken.length;i--;){
    const b=broken[i]
    if(!due(b.until,now,distance(b)))continue
    broken.splice(i,1);const q=find(b.kind,b.x,b.z);if(q)mend(q)
    for(let k=bodies.length;k--;)if(same(bodies[k].q,b.kind,b.x,b.z)){if(bodies[k]===held)held=null;dispose(bodies[k].g);bodies.splice(k,1)}
    const key=keyOf(b.kind,b.x,b.z);if(net.state[key])net.change({[key]:null},null,()=>{})
  }
  // In the hands: before the chest, turned with the player. Into a car or onto a seat, it is let fall.
  if(held){
    if(p.ride||p.seat||p.room!=='city')hurl(1)
    else{
      const h=hands(p,p.a);held.g.position.set(h.x,h.y,h.z);held.g.rotation.y=p.a;held.spin.rotation.set(0,0,0)
    }
  }
  for(let i=bodies.length;i--;){
    const b=bodies[i],t=G.elapsed-b.since
    if(b.held)continue
    if(b.rest){if(distance(b.g.position)>sight*1.3){dispose(b.g);bodies.splice(i,1)}continue}
    const {go,up,turn:pitch}=pose(b.f,t,at),far=Math.min(go,b.far)
    const x=b.start.x-Math.sin(b.away)*far,z=b.start.z-Math.cos(b.away)*far
    // Neither end digs into the ground while it turns over.
    const low=b.size.y*Math.abs(Math.cos(pitch))+b.size.z*Math.abs(Math.sin(pitch))
    b.g.position.set(x,town.height(x,z)+Math.max(up,low),z)
    b.g.rotation.y=b.angle+b.yaw*Math.min(1,t/b.f.time)
    b.spin.setRotationFromEuler(turn.set(pitch,0,0))
    if(t>=b.f.time)b.rest=true
  }
  for(let i=shards.length;i--;){
    const s=shards[i],t=G.elapsed-s.since
    if(t>5){dispose(s.g);shards.splice(i,1);continue}
    for(const b of s.list){
      const land=(b.y+Math.sqrt(b.y*b.y+19.6*s.high))/9.81,air=Math.min(t,land)
      b.o.position.set(b.x*air,Math.max(.03,s.high+b.y*air-4.9*air*air),b.z*air)
      b.o.rotation.set(air*b.spin,air*b.spin*.7,0)
      if(t>4)b.o.scale.multiplyScalar(Math.max(0,1-dt*5))
    }
  }
})
// B1200: mendAll puts everything back at once, as the timer would (for the checks).
function mendAll(){for(const b of broken)b.until=net.now()/1000-resetAfter-1}
testApi({things:{broken,bodies,shards,all:()=>[...town.tiles.values()].flatMap(t=>t.things||[]),smash,knock,fell,lift,hurl,holding,mendAll,
  debris:()=>shards.reduce((n,s)=>n+s.list.length,0)}})
