// B1384: lamp posts, street signs, stop posts, shelters, benches and bins. One that is hit hard enough breaks off
// and flies out of the way, and the car drives on a little slower; B1546: a lamp post stops a car at town speed and
// dents it (mass-rules.js). Everybody nearby sees the same flight. After a few minutes a new one stands in its
// place. Weights: mass-rules.js, flights: thing-rules.js.
import {T,box,dispose,group} from './art.js'
import {join,paint} from './weld.js'
import {things,mended,clear,restore,same,weight,lean,hurt,whole,crashBlow,chance,flight,pose} from './thing-rules.js'
import {impact} from './mass-rules.js'
import {enclosed,vehicles,slide} from './physics.js'
import * as sound from './sound.js'
import {G,w,p,net,town,outside,distance,onFrame,onEvent,testApi} from './game.js'

const sight=260,most=70,gone=new T.Matrix4().makeScale(0,0,0)
// What is broken now, by place, so that a tile that is built anew leaves it out too.
const broken=[],bodies=[],shards=[],seen=new WeakMap()

// The drawn pieces of a thing with their places in the world, taken before it disappears.
function pieces(q){
  const list=[],m=new T.Matrix4()
  for(const {mesh,i} of q.parts){
    mesh.getMatrixAt(i,m);const color=new T.Color();mesh.getColorAt(i,color)
    list.push({m:{geometry:mesh.geometry,material:{color}},matrix:mesh.matrixWorld.clone().multiply(m)})
  }
  const plates=q.meshes.filter(o=>o.parent&&!q.parts.some(x=>x.mesh===o)).map(o=>({geometry:o.geometry,material:o.material,matrix:o.matrixWorld.clone()}))
  if(q.plate?.mesh){
    const {mesh,from,count}=q.plate,geometry=new T.BufferGeometry()
    for(const name of ['position','uv']){
      const a=mesh.geometry.attributes[name]
      geometry.setAttribute(name,new T.BufferAttribute(a.array.slice(from*a.itemSize,(from+count)*a.itemSize),a.itemSize))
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
  bodies.push({g,spin,f,q,start,away,angle,size,far:Math.hypot(end.x-start.x,end.z-start.z),since:G.elapsed,yaw:(chance(q.x,q.z,n+80)-.5)*(tall?.8:5)})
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
  // The oldest wreckage makes room.
  while(bodies.length>most)dispose(bodies.shift().g)
}
// Splinters of glass from a lamp or a pane, paper and cups out of a bin.
const bits={glass:[0xd8f3f6,0xb5dde5,0xffe9a8],litter:[0xf4efe2,0xd9603b,0x4c8bb8,0xc9a15d]}
function scatter(q,angle,speed){
  const kind=things[q.kind].litter?'litter':things[q.kind].glass?'glass':null
  if(!kind)return
  const g=group(outside,q.x,q.y,q.z),high=q.kind==='lamp'?5:q.kind==='bin'?.9:1.4,list=[];g.name='Killud'
  for(let i=0;i<14;i++){
    const s=kind==='glass'?.07+.1*Math.random():.13+.1*Math.random()
    const o=box(g,bits[kind][i%bits[kind].length],0,high,0,s,kind==='glass'?.015:s*.6,s*.8);o.castShadow=false
    const a=angle+(Math.random()-.5)*2.4,v=(.3+Math.random()*.7)*(speed*.7+2)
    list.push({o,x:-Math.sin(a)*v,z:-Math.cos(a)*v,y:1+Math.random()*(2+speed*.2),spin:(Math.random()-.5)*16})
  }
  shards.push({g,list,since:G.elapsed,high})
}
const find=(kind,x,z)=>{
  for(const t of town.tiles.values())if(Math.abs(t.x-x)<152&&Math.abs(t.z-z)<152){const q=t.things?.find(q=>same(q,kind,x,z));if(q)return q}
}
// The thing at this place breaks, for everyone. Wherever it is not drawn yet it is at least remembered.
function smash({k,x,z,a,v}){
  if(broken.some(b=>b.kind===k&&Math.hypot(b.x-x,b.z-z)<1.5))return
  const until=net.now()/1000+mended,q=find(k,x,z)
  broken.push({kind:k,x,z,until})
  if(!q||q.was)return
  const d=distance(q)
  if(d<sight){fly(q,a,v);scatter(q,a,v)}
  hide(q)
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
  hurt(q,o.gives==='breaks'?Infinity:crashBlow(q.kind,o.spent)+(car?lean(vehicles[type].power)*dt:0))
  if(q.left>0)return o
  if(o.gives==='stops'){o.gives='breaks';o.after=0}
  // Hit off the middle of the bumper, it leaves to that side.
  const side=((q.x-p.x)*Math.cos(angle)-(q.z-p.z)*Math.sin(angle))/vehicles[type].r
  fell(q,angle-Math.max(-1,Math.min(1,side))*.5,speed)
  return o
}
// Breaks a thing for everyone and sends it off that way. Angles as for people: 0 looks along -z.
export function fell(q,angle,speed){
  const round=n=>Math.round(n*100)/100
  const e={k:q.kind,x:round(q.x),z:round(q.z),a:round(angle),v:round(Math.max(speed,1.5))}
  smash(e);net.emit({broke:e})
}
onEvent(122,e=>{
  const b=e.broke
  if(!w.game&&b&&typeof b==='object'&&Object.hasOwn(things,b.k)&&[b.x,b.z,b.a,b.v].every(Number.isFinite))smash({...b,v:Math.max(1,Math.min(60,b.v))})
})
const turn=new T.Euler()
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
    if(now<b.until||distance(b)<70&&now<b.until+mended)continue
    broken.splice(i,1);const q=find(b.kind,b.x,b.z);if(q)mend(q)
    for(let k=bodies.length;k--;)if(same(bodies[k].q,b.kind,b.x,b.z)){dispose(bodies[k].g);bodies.splice(k,1)}
  }
  for(let i=bodies.length;i--;){
    const b=bodies[i],t=G.elapsed-b.since
    if(b.rest){if(distance(b.g.position)>sight*1.3){dispose(b.g);bodies.splice(i,1)}continue}
    const {go,up,turn:pitch}=pose(b.f,t),far=Math.min(go,b.far)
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
testApi({things:{broken,bodies,all:()=>[...town.tiles.values()].flatMap(t=>t.things||[]),smash,knock}})
