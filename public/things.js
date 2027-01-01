// B1384: lamp posts, street signs, stop posts, shelters, benches and bins. One that is hit hard enough breaks off
// and flies out of the way, and the car drives on a little slower; B1546: a lamp post stops a car at town speed and
// dents it (mass-rules.js). Everybody nearby sees the same flight. After a few minutes a new one stands in its
// place. Weights: mass-rules.js, flights: thing-rules.js. B1200: the loose ones too (cones, boxes, crates, café chairs),
// lifted and thrown (breakables.js); what is broken is kept in the room state for those who come later, and the
// splinters and bodies are capped (breakables-rules.js). B1997: they tumble, bounce off walls and push each other
// (topple-rules.js): the page of the one who hit it works the way out, every page plays the same.
import {T,box,dispose,group} from './art.js'
import {join,paint} from './weld.js'
import {things,hulls,mended,clear,restore,same,weight,lean,hurt,whole,crashBlow,chance} from './thing-rules.js'
import {impact,masses} from './mass-rules.js'
import {body as solidBody,strike,forms,outline,yawed,encode,decode,sample,pose,rise,atRest,endOf,validWay,size as poseSize,limits} from './topple-rules.js'
import {tumble,meetable,floats} from './topple.js'
import {seaAt} from './boat-motion-rules.js' // B2357
import {boats} from './boat-rules.js'
import {air} from './wind-rules.js'
import {ring} from './water-rings.js'
import {sources,thing as mirrored} from './street-mirror.js'
import {adopt} from './topple-steps.js'
import {bitsOf,debris,sets,bodies as most,due,MOST,keyOf,validBroke,validToss,resetAfter,validPushed} from './breakables-rules.js'
import {classOf,holdAt,flight,meets,keyOf as movedKey,entry as movedEntry,validMoved,change as movedChange} from './grab-rules.js'
import {kick,bump,loses,footing} from './push-rules.js'
import {toast} from './hud.js'
import {solid} from './shapes.js'
import {startle} from './startle.js'
import {enclosed,vehicles,slide} from './physics.js'
import * as sound from './sound.js'
import {G,w,p,net,town,outside,distance,floor,onFrame,onUi,onEvent,testApi} from './game.js'

const sight=260,gone=new T.Matrix4().makeScale(0,0,0)
// What is broken now, by place, so that a tile that is built anew leaves it out too.
export const bodies=[]
const broken=[],shards=[],seen=new WeakMap()
// B1200: breakables.js listens here for what the player breaks himself (the police). held: the body in his hands.
export const on={broke:null}
let held=null
// B1953: the last thing a vehicle of this player's drove into, for the co-driver: n counts the blows.
export const rammed={n:0,kind:''}

// The ranges of shared meshes a thing takes with it: its own plate (a sign's face, an election poster) and in q.plates
// B1240's decals on it (scraps and stickers on a lamp post) and B1704's boards of a bus stop (prims-art.js mergeSigns).
const platesOf=q=>q.plate?[q.plate,...q.plates||[]]:q.plates||[]
// The drawn pieces of a thing with their places in the world, taken before it disappears.
function pieces(q){
  const list=[],m=new T.Matrix4()
  // B1997: a thing that was never drawn yet (a tile just built) has no place in the world worked out: its shape would be nonsense.
  for(const o of [...q.parts.map(x=>x.mesh),...q.meshes,...platesOf(q).map(x=>x.mesh)])o?.updateWorldMatrix(true,false)
  const looks=[] // B1808: a part with its own picture (whole: a crossing sign) flies as it is, not as plain paint
  q.parts.forEach(({mesh,i,colour,whole},k)=>{
    // Taken out of the tile already (lifted, B1200): where it stood.
    if(q.was)m.copy(q.was[k]);else mesh.getMatrixAt(i,m)
    if(whole)return looks.push({geometry:mesh.geometry,material:mesh.material,matrix:mesh.matrixWorld.clone().multiply(m)})
    // B1808: colour is a traffic light's lamp switched off: one that lies there is dark.
    const color=new T.Color();if(colour)color.copy(colour);else mesh.getColorAt(i,color)
    list.push({m:{geometry:mesh.geometry,material:{color}},matrix:mesh.matrixWorld.clone().multiply(m)})
  })
  const plates=q.meshes.filter(o=>o.parent&&!q.parts.some(x=>x.mesh===o)).map(o=>({geometry:o.geometry,material:o.material,matrix:o.matrixWorld.clone()}))
  plates.push(...looks)
  for(const plate of platesOf(q)){
    if(!plate.mesh)continue
    const {mesh,from,count}=plate,geometry=new T.BufferGeometry()
    for(const name of ['position','uv','normal','color','signInk','signBack','grime','variety']){
      const a=mesh.geometry.attributes[name],was=name==='position'&&plate.was
      if(!a)continue // B1617: the advert mesh is lit, so its plates take their normals along; B1240: decals their tints; B1704: atlas signs their two colours
      geometry.setAttribute(name,new T.BufferAttribute(was?was.slice():a.array.slice(from*a.itemSize,(from+count)*a.itemSize),a.itemSize,a.normalized))
    }
    // B1825: the lamp of a knocked over post is out (street-model.js: alpha 0 glows).
    if(plate.faces&&geometry.attributes.color?.itemSize===4){const c=geometry.attributes.color.array;for(let i=3;i<count*4;i+=4){if(c[i]===1)c.fill(170,i-3,i);c[i]=255}}
    // Quads, or the faces it names (B1808: a traffic light's post and head, jams-art.js planted()).
    geometry.setIndex(plate.faces?Array.from(mesh.geometry.index.array.subarray(plate.faces[0],plate.faces[0]+plate.faces[1]),n=>n-from)
      :Array.from({length:count/4},(_,k)=>[0,1,2,2,1,3].map(n=>n+k*4)).flat())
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
  for(const plate of platesOf(q)){
    if(!plate.mesh)continue
    const {mesh,from,count}=plate,a=mesh.geometry.attributes.position
    plate.was=a.array.slice(from*3,(from+count)*3)
    a.array.fill(0,from*3,(from+count)*3);sent(a,from,count)
  }
  clear(q)
}
function place(mesh,i,m){mesh.setMatrixAt(i,m);mesh.instanceMatrix.addUpdateRange(i*16,16);mesh.instanceMatrix.needsUpdate=true}
// B1825: only its own corners go to the graphics card again, not the whole tile's.
function sent(a,from,count){a.addUpdateRange(from*3,count*3);a.needsUpdate=true}
function mend(q){
  if(!q.was)return
  q.parts.forEach(({mesh,i},k)=>place(mesh,i,q.was[k]))
  for(const o of q.meshes)o.visible=true
  for(const plate of platesOf(q))if(plate.was){const a=plate.mesh.geometry.attributes.position;a.array.set(plate.was,plate.from*3);sent(a,plate.from,plate.count)}
  delete q.was;restore(q)
}
// One body out of some pieces, n of the thing's `count`: its own middle is the origin; a solid of topple-rules.js, turned as the thing
// stood. low: how high its middle stands over its foot.
const turnedAs=q=>q.solids[0]?.a||0
function body(list,plates,q,n,count){
  const g=group(outside,q.x,q.y,q.z,turnedAs(q)),spin=group(g);g.name='Lendav asi'
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),bounds=new T.Box3(),corners=[]
  const reach=(geometry,matrix)=>{const at=geometry.attributes.position,v=new T.Vector3();for(let i=0;i<at.count;i++){v.fromBufferAttribute(at,i);if(matrix)v.applyMatrix4(matrix);bounds.expandByPoint(v);corners.push(v.x,v.y,v.z)}}
  if(list.length){
    const geometry=join(list.map(({m,matrix})=>({m,matrix:inv.clone().multiply(matrix)})))
    const mesh=new T.Mesh(geometry,paint);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true;spin.add(mesh)
    reach(geometry)
  }
  for(const {geometry,material,matrix,own} of plates){
    const mesh=new T.Mesh(geometry,material);mesh.matrixAutoUpdate=false;mesh.matrix.copy(inv).multiply(matrix)
    mesh.userData.tileGeometry=!!own;spin.add(mesh)
    reach(geometry,mesh.matrix) // corner by corner: the box of a turned piece is larger than it
  }
  const middle=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()).multiplyScalar(.5)
  // The heavy foot of a cone and the full bottom of a bin: its weight lies lower than its middle.
  if(count===1&&forms[q.kind])middle.set(0,forms[q.kind].com,0)
  const turned=new T.Group();turned.add(...spin.children);turned.position.copy(middle).negate();spin.add(turned)
  const start=middle.clone().applyMatrix4(g.matrixWorld)
  g.position.copy(start)
  const form={com:middle.y,half:[size.x,size.y,size.z].map(v=>Math.max(.03,v)),points:outline(corners,[middle.x,middle.y,middle.z])}
  const b={g,spin,q,n,count,form,start,size,low:middle.y,way:null,at:pose(),since:G.elapsed,seen:0,yaw:0}
  bodies.push(b)
  return b
}
// B1825: the boards, bars and panes a model is made of (bodies that share no corner), with their length and middle.
const BOARDS=9
function split(o){
  const {position}=o.geometry.attributes,faces=o.geometry.index,of=Array.from({length:position.count},(_,i)=>i),parts=new Map()
  if(!faces)return []
  const root=i=>{while(of[i]!==i)i=of[i]=of[of[i]];return i}
  for(let i=0;i<faces.count;i+=3){const a=root(faces.getX(i));of[root(faces.getX(i+1))]=a;of[root(faces.getX(i+2))]=a}
  for(let i=0;i<faces.count;i++){const r=root(faces.getX(i));if(!parts.has(r))parts.set(r,[]);parts.get(r).push(faces.getX(i))}
  const b=new T.Box3(),v=new T.Vector3()
  return [...parts.values()].map(list=>{
    b.makeEmpty();for(const n of list)b.expandByPoint(v.fromBufferAttribute(position,n))
    return {of:o,list,corners:new Set(list).size,size:b.min.distanceTo(b.max),at:b.getCenter(new T.Vector3()).applyMatrix4(o.matrix)}
  })
}
// Those faces of a plate (list: the corners of each) as a shape of their own.
function cut(o,list){
  const own=[...new Set(list)],to=new Map(own.map((n,i)=>[n,i])),geometry=new T.BufferGeometry()
  for(const [name,a] of Object.entries(o.geometry.attributes)){
    const k=a.itemSize,data=new a.array.constructor(own.length*k)
    own.forEach((n,i)=>{for(let c=0;c<k;c++)data[i*k+c]=a.array[n*k+c]})
    geometry.setAttribute(name,new T.BufferAttribute(data,k,a.normalized))
  }
  geometry.setIndex(list.map(n=>to.get(n)))
  return {geometry,material:o.material,matrix:o.matrix,own:true}
}
function fly(q){
  const {list,plates:whole}=pieces(q),{apart}=things[q.kind],plates=apart?whole.flatMap(split):whole
  let made
  if(!apart)made=[body(list,plates,q,0,1)]
  else{
    // The long boards and panes go each their own way, the small iron stays with one of the two ends.
    const size=new T.Vector3(),at=new T.Vector3(),ends=[[],[]],long=[],end=(x,z)=>(x-q.x)*Math.cos(q.a||0)-(z-q.z)*Math.sin(q.a||0)>0?0:1
    for(const part of list){
      const e=part.matrix.elements;size.set(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))
      if(Math.max(size.x,size.y,size.z)>1)long.push(part)
      else{at.setFromMatrixPosition(part.matrix);ends[end(at.x,at.z)].push(part)}
    }
    // B1825: the same for the parts of a model: the longest boards and panes, and the rest with its end.
    const rest=[new Map(),new Map()],flat=[]
    for(const o of plates.sort((p,q)=>q.size-p.size)){
      if(o.size>1&&flat.length<BOARDS)flat.push(cut(o.of,o.list))
      else if(o.size>.15||o.corners>4){const l=rest[end(o.at.x,o.at.z)];l.set(o.of,[...l.get(o.of)||[],...o.list])} // not a dot off the glass
    }
    const ironOf=k=>[...rest[k]].map(([o,list])=>cut(o,list))
    const groups=[...long.map(part=>[[part],[]]),...flat.map(o=>[[],[o]]),...ends.map((l,k)=>[l,ironOf(k)]).filter(([l,o])=>l.length+o.length)]
    made=groups.map(([l,o],n)=>body(l,o,q,n,groups.length))
  }
  // The oldest wreckage makes room; never what is in the hands.
  while(bodies.length>most){const i=bodies.findIndex(b=>b!==held);dispose(bodies[i].g);bodies.splice(i,1)}
  return made
}
// B1997: the solid of a body as it is now, for a tumble. B1982: begin() plays its way while that is worked out, done() tells
// it to the others.
const solidOf=(b,moving={})=>{
  const s=solidBody({kind:b.q.kind,kg:things[b.q.kind].kg/b.count,form:b.form,at:b.g.position.toArray(),q:b.g.quaternion.toArray(),way:b.rest?null:b.way,since:G.elapsed-b.since,group:b.q,ref:b.q,...moving});s.own=b;s.home=b.home
  s.begin=(way,at)=>play(b,way,b.code,at)
  // Hit again meanwhile: that tumble tells where it ends.
  s.done=()=>{if(b.way===s.live){b.code=s.code;told.push(b)}else b.code??=s.code}
  return s
}
function play(b,way,code,at=G.elapsed){b.sea=undefined;b.wet=false;b.way=way;b.code=code;b.since=at;b.seen=Math.max(0,G.elapsed-at);b.rest=false}
// Bodies whose ways are not told yet (told), and standing things a tumble knocked over (fresh).
const told=[],fresh=[],unsaid=new Set() // unsaid: broken things the others have not heard of yet; what is pushed of them waits for that
// The blow that broke it sends its pieces off: a bumper meets it half a metre up, low things at half their height; whoever
// only leans on it or kicks it pushes high, so it falls over.
function launch(made,q,angle,speed,own=true,then){
  const moving=made.map(b=>{
    const luck=chance(q.x,q.z,b.n),tall=b.start.y-q.y+b.size.y,high=speed<5?Math.min(1.1,tall*.8):Math.min(.5,tall*.5),s=solidOf(b)
    // The pieces of a bench part a little on their way.
    const part=b.count>1?(chance(q.x,q.z,b.n+40)-.5)*.9:0
    return strike(s,angle+part,speed*(b.count>1?.7+.5*chance(q.x,q.z,b.n+20):1),b.count>1?s.p[1]-q.y+(luck-.5)*b.size.y:high,q.y,luck)
  })
  tumble(moving,q,moved=>{if(own)for(const s of moved)s.done();then?.()},{keys:keysFor(made.length),others:own})
}
// Ten pieces of a shelter go into one message (server/msg/hits.mjs takes 2 KB): the more pieces, the fewer poses of each.
const keysFor=n=>Math.max(4,Math.min(limits.keys,Math.floor(1500/n/poseSize)))
// What a tumble may meet of the street: what lies about or flies, and the loose things and bins that stand.
meetable((list,x,z,far)=>{
  for(const b of bodies)if(b.way&&!b.held&&Math.hypot(b.g.position.x-x,b.g.position.z-z)<far)list.push(solidOf(b))
  for(const t of town.tiles.values()){
    if(!t.things||Math.abs(t.x-x)>150+far||Math.abs(t.z-z)>150+far)continue
    for(const q of t.things){
      const form=forms[q.kind];if(!form||q.was||Math.hypot(q.x-x,q.z-z)>far)continue
      const m=masses[q.kind],s=solidBody({kind:q.kind,form,at:[q.x,q.y+form.com,q.z],q:yawed(turnedAs(q)),free:!m.fixed,holds:m.strength*whole(q),ref:q})
      s.begin=(way,at)=>{
        const f={k:q.kind,x:round(q.x),z:round(q.z),a:round(Math.atan2(-s.v[0],-s.v[2])||0),v:1.5}
        if(smash({...f,live:way,at})){s.fresh=f;s.own=q.made?.[0];unsaid.add(q)} // the lying one is this same body to a blow that comes later; else it broke in another way meanwhile
      }
      s.done=()=>{if(s.fresh){for(const b of q.made||[])b.code??=s.code;fresh.push([q,s])}};list.push(s)
    }
  }
})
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
  // B1808: a junction's lights belong to the tile of its middle, and some stand past that tile's edge.
  for(const t of town.tiles.values())if(Math.abs(t.x-x)<200&&Math.abs(t.z-z)<200){const q=t.things?.find(q=>same(q,kind,x,z));if(q)return q}
}
// The thing at this place breaks, for everyone. Wherever it is not drawn yet it is at least remembered.
// B1200: old, from the room state: it broke a while ago, so it is only gone (or lies there, if near); h: lifted.
// B1982: live, at: of a tumble still being worked out. Answers whether it broke now.
function smash({k,x,z,a,v,h,until,way,end,live,at},old=false,own=false){
  if(broken.some(b=>same(b,k,x,z)))return
  const q=find(k,x,z)
  broken.push({kind:k,x,z,until:until??net.now()/1000+mended})
  if(!q||q.was)return true
  const d=distance(q)
  if(h){hide(q);if(d<24)sound.thud(2-d*.1);return true}
  if(d<sight){
    const made=fly(q)
    // B1997: as the page that hit it says; without its word (an older page) by this page's own reckoning.
    const ways=way||end&&Array.from({length:end.length/poseSize},(_,i)=>end.slice(i*poseSize,(i+1)*poseSize))
    if(live&&made.length===1)play(made[0],live,undefined,at)
    else if(ways?.length===made.length)made.forEach((b,i)=>play(b,(old?atRest:decode)(ways[i],q),ways[i]))
    else if(!own){hide(q);for(const b of made)b.guess=true;launch(made,q,a,v,false)}
    // Seen long after: it lies where it came to rest.
    if(old)for(const b of made)b.since=-1e9
    else scatter(q,a,v)
    q.made=made
  }
  hide(q)
  if(old)return true
  const {made,glass}=things[k]
  if(made==='metal'||made==='tin')sound.clang(d*.8,q)
  if(glass)sound.shatter(d*.8,q)
  if(d<24)sound.thud(Math.min(9,3+v*.3)-d*.3)
  return true
}
// Called by drive() when the player's vehicle touches a thing; answers what the crash does (mass-rules.js impact).
// It stands and stops the vehicle, which takes the blow, or it breaks and flies off. The engine of a car that stands
// leaning on it pushes it over in about a second.
const own=()=>p
// by: the vehicle, the player's or one rolling on without a driver (B1809).
export function knock(q,speed,angle,dt,by){
  if(!by){rammed.n++;rammed.kind=q.kind}
  const p=by||own(),type=p.ride,car=enclosed(type),o=impact(weight(type),speed,q.kind,undefined,whole(q))
  // B1200: a loose thing that is knocked away goes like one that breaks.
  hurt(q,o.gives!=='stops'?Infinity:crashBlow(q.kind,o.spent)+(car?lean(vehicles[type].power)*dt:0))
  if(q.left>0)return o
  if(o.gives==='stops'){o.gives='breaks';o.after=0}
  // Hit off the middle of the bumper, it leaves to that side.
  const side=((q.x-p.x)*Math.cos(angle)-(q.z-p.z)*Math.sin(angle))/vehicles[type].r
  fell(q,angle-Math.max(-1,Math.min(1,side))*.5,speed)
  return o
}
// Breaks a thing for everyone and sends it off that way. Angles as for people: 0 looks along -z. B1919: quiet when the
// player had no part in it (a bus drove over it), so nobody is wanted for it.
const round=n=>Math.round(n*100)/100
export function fell(q,angle,speed,h=false,quiet=false){
  const e={k:q.kind,x:round(q.x),z:round(q.z),a:round(angle),v:h?0:round(Math.max(speed,1.5)),...h&&{h:true}}
  const been=broken.length
  if(!smash(e,false,!h))return // it fell a moment ago, knocked over by something else: whoever saw that tells where it ends
  // B1982: told when its way is known, some pictures later.
  if(!h&&broken.length>been&&q.was&&q.made&&unsaid.add(q)){net.emit({broke:e});launch(q.made,q,angle,e.v,true,()=>tell(e,q))}
  else tell(e,q)
  if(!quiet)on.broke?.(q,e)
}
G.fell=fell // B2388: for chauffeur.js, which the tests of the traffic take without this page's things
const waysOf=q=>{const l=q.made;return l?.length&&l.every(b=>b.code)?l.map(b=>b.code):null}
// B1997: one tumble to the others: the thing that was hit, the standing ones it knocked over and the lying ones it pushed.
export function tell(e,q){
  const events=[],own=new Set()
  if(e){const way=waysOf(q);events.push({broke:way?{...e,way}:e});own.add(q);unsaid.delete(q);share(e)}
  for(const [o,s] of fresh.splice(0)){
    events.push({broke:{...s.fresh,way:[s.code]}});unsaid.delete(o);if(o.made?.[0]?.code===s.code)own.add(o);share(s.fresh)
  }
  const lay=new Set(told.splice(0).filter(b=>unsaid.has(b.q)?void told.push(b):!own.has(b.q))),pushed=[...lay].map(b=>[b.q.kind,round(b.q.x),round(b.q.z),b.n,b.code,...b.home?[[b.home.x,b.home.y,b.home.z]]:[]])
  for(let i=0;i<pushed.length;i+=5)events.push({pushed:pushed.slice(i,i+5)})
  for(const o of events)net.emit(o)
  for(const b of lay)owed.set(keyOf(b.q.kind,b.q.x,b.q.z),{q:b.q,b,at:G.elapsed+.3,tries:4})
}
// A lying one was pushed: its new end into the entry of the room state, a moment later, as more pushes may follow.
const owed=new Map()
function settleUp(){
  let change=null
  for(const [key,o] of owed){
    if(G.elapsed<o.at)continue
    owed.delete(key)
    if(o.b?.home){ // thrown or carried here: an entry of its own
      const c=!w.game&&p.room==='city'&&!o.b.held&&o.b.way?.end<Infinity&&moved(o.b),k=c&&movedKey(o.b.q.kind,o.b.q.x,o.b.q.z)
      if(c&&net.state[k]?.end!==c[k].end){change={...change,...c};if(o.tries-->1){o.at=G.elapsed+.4+Math.random()*.4;owed.set(key,o)}}
      continue
    }
    const e=net.state[key],end=endsOf(o.q)
    if(!e&&!w.game&&o.tries-->1){o.at=G.elapsed+.4;owed.set(key,o);continue} // not in the room state yet
    if(w.game||p.room!=='city'||!e||!end||e.end===end)continue
    (change??={})[key]={...e,end}
    if(o.tries-->1){o.at=G.elapsed+.4+Math.random()*.4;owed.set(key,o)} // looked at again: a change may lose a race
  }
  if(change&&net.online)net.change(change,null,()=>{})
}
const endsOf=q=>{const l=waysOf(q);return l&&l.length<=12?l.map(endOf).join(''):null}
// B2327: another one took it up: it is gone from there; and of two who took it in one moment one has it.
function takenUp(e,by){
  if(held&&same(held.q,e.k,e.x,e.z)){
    if(!loses(net.id,by,G.elapsed-held.since))return
    dispose(held.g);bodies.splice(bodies.indexOf(held),1);held=null;toast('Teine jõudis ette');return
  }
  const b=bodies.find(b=>b.count===1&&same(b.q,e.k,e.x,e.z))
  if(b){b.held=true;b.g.visible=false}
}
// B2327: what lies about goes before a walker's feet and off a bumper, so nothing left on the street stands in anybody's way.
function push(b,angle,speed,high,luck=chance(b.g.position.x,b.g.position.z,b.n)){
  const s=solidOf(b,{way:null});strike(s,angle,speed,high,b.g.position.y-(b.count===1?b.low:0),luck)
  b.guess=false;tumble([s],null,moved=>{for(const o of moved)o.done();tell()})
}
export {push as nudge} // B2331 meet.js: off somebody it hit
// Crates, boxes and bins that lie level carry whoever jumps onto them, a pile too (rides.js vehicleSolids).
const firm=new Set(['crate','box','bin'])
G.thingSolids=out=>{
  for(const b of bodies){
    const at=b.g.position;if(!b.rest||b.held||!firm.has(b.q.kind)||Math.abs(at.x-p.x)>8||Math.abs(at.z-p.z)>8)continue
    const g=b.g.quaternion;lump.p=[at.x,at.y,at.z];lump.q=[g.x,g.y,g.z,g.w];lump.half=b.form.half
    const f=footing(lump);if(f)out.push({...solid(at.x,at.z,f.w,f.d,f.h,f.a),base:f.base,stand:true,ref:b,slot:0})
  }
}
// B2357: what has come to rest on the water rides its swell, for the eye and only near; where it lies for everybody stays as it is. Its place is asked
// for once (b.sea: null on the ground, undefined while the ground there has not come yet).
const lowOf=b=>rise(b.form.points,b.g.quaternion.toArray()),SWELL=70,tipped=new T.Quaternion(),tip=new T.Euler()
function ride(b){
  const g=b.g.position
  if(b.sea===undefined){if(!town.current(g.x,g.z)?.ways)return;b.sea=floats(g,lowOf(b));if(b.sea!==null)b.calm={y:g.y,q:b.g.quaternion.clone()};return}
  if(distance(g)>SWELL)return
  const t=net.now()/1000%86400,power=(G.wind||0)*(town.waterAt(g.x,g.z)==null?1:.3),h=seaAt(g.x,g.z,t,power,air),far=.5
  g.y=b.calm.y+h;tip.set((seaAt(g.x,g.z+far,t,power,air)-h)/far,0,(h-seaAt(g.x+far,g.z,t,power,air))/far)
  b.g.quaternion.copy(tipped.setFromEuler(tip)).multiply(b.calm.q)
}
// It goes in: a ring, and a splash by its weight.
function falls(b){
  const g=b.g.position,w=town.waterUnder(g.x,g.z)
  if(!w||g.y-b.size.y>w.level)return
  b.wet=true;const s=Math.min(1,things[b.q.kind].kg/b.count/60);ring(g.x,g.z,.45+.55*s);sound.splash(s,distance(g))
}
// The part of them that is under the water is seen through it, as the posts of a jetty are (water-look-rules.js).
const looks={bin:0x59645f,cone:0xe8652a,box:0xb98d5c,crate:0x9a7146,chair:0xd8d3c4}
sources.push(()=>{for(const b of bodies)if(b.g.visible&&(b.wet||b.sea!=null)&&distance(b.g.position)<40){const g=b.g.position,h=b.size;mirrored(g.x,g.y-h.y,g.z,h.y*2,yawOf(b.g),h.x,h.z,looks[b.q.kind]??0x6b7075)}})
const me={x:0,y:0,z:0,a:0,vx:0,vz:0,speed:0,kg:0},lump={p:null,q:[0,0,0,1],half:null};let lastX=0,lastZ=0
function shoves(dt){
  me.vx=(p.x-lastX)/dt;me.vz=(p.z-lastZ)/dt;lastX=p.x;lastZ=p.z;me.x=p.x;me.y=p.y;me.z=p.z
  if(p.room!=='city'||p.seat||G.passenger||G.heli||Math.hypot(me.vx,me.vz)>90)return
  const boat=G.boat&&!G.boat.dive&&boats[G.boat.type],type=p.ride||boat&&G.boat.type,size=boat?[boat.beam,boat.length]:type&&hulls[type]?.size;if(type&&!size||!type&&!G.grounded)return
  me.a=p.a;me.speed=(boat?G.boat.speed:p.speed)||0;me.kg=boat?boat.kg:type?weight(type):0
  const far=type?size[1]/2+1.5:1.6
  for(const b of bodies){
    const at=b.g.position;if(!b.rest||b.held||Math.abs(at.x-p.x)>far||Math.abs(at.z-p.z)>far)continue
    const g=b.g.quaternion,kg=things[b.q.kind].kg/b.count;lump.p=[at.x,at.y,at.z];lump.q=[g.x,g.y,g.z,g.w];lump.half=b.form.half
    const o=type?bump(lump,kg,me,size[0],size[1]):kick(lump,kg,me)
    if(!o)continue
    if(o.left)if(boat)G.boat.speed*=o.left;else p.speed*=o.left
    push(b,o.angle,o.speed,type?Math.min(.4,b.form.half[1]*1.4):.12)
  }
}
// B1200: into the room state, unless it is full (then only those here now saw it).
// A change that lost a race with another one (two things broken in one moment) is sent again.
function share(e,tries=4){
  const state=net.state,key=keyOf(e.k,e.x,e.z)
  if(w.game||p.room!=='city'||state[key])return
  let n=0;for(const k in state)if(k.startsWith('broke:'))n++
  if(n>=MOST)return
  const b=broken.find(b=>same(b,e.k,e.x,e.z))
  if(!b)return
  const q=find(e.k,e.x,e.z),end=q&&!e.h&&endsOf(q)
  net.change({[key]:{...e,until:Math.round(b.until),...end&&{end}}},null,()=>{if(tries>1&&net.online)setTimeout(()=>share(e,tries-1),300+Math.random()*400)})
}
// B1200: a loose thing into the player's hands, for everyone gone from its place.
// B1159: a wheelie bin too, dragged along the ground (grab-rules.js classOf); held.mode is 'carry' or 'drag'.
export function lift(q){
  const mode=classOf(q.kind)
  if(held||q.was||!mode)return false
  fell(q,p.a,0,true)
  const {list,plates}=pieces(q)
  take(body(list,plates,q,0,1),mode)
  return true
}
// B1159: what lies at rest after a throw or a drop can be grabbed again (grab.js): {kind,x,y,z,body}.
function take(b,mode){
  held=b;b.held=true;b.rest=false;b.way=null;b.code=undefined;b.mode=mode;b.since=G.elapsed
  b.turn=yawOf(b.g)-p.a;b.spin.rotation.set(0,0,0)
}
const nose=new T.Euler(),yawOf=g=>nose.setFromQuaternion(g.quaternion,'YXZ').y
export const lying=()=>bodies.filter(b=>b.rest&&b.count===1&&!b.held).map(b=>({kind:b.q.kind,x:b.g.position.x,y:b.g.position.y-b.low,z:b.g.position.z,body:b}))
export function regrab(o){
  const b=o?.body,mode=b&&classOf(b.q.kind)
  if(held||!mode||!bodies.includes(b)||!b.rest)return false
  take(b,mode)
  net.emit({broke:{k:b.q.kind,x:round(b.q.x),z:round(b.q.z),a:0,v:0,h:true}}) // for the others it is gone from there
  return true
}
export const holding=()=>held&&{kind:held.q.kind,x:held.q.x,z:held.q.z,mode:held.mode}
// Throws what is in the hands ahead at speed v (u up), for everyone. B1159: from where it is held, so a dragged bin
// let go (v 0) stays standing where it was. B2327: r is how it is turned; from there it flies, bounces and lies as any other thing that
// was struck.
export function hurl(v,a=p.a,u=1.2){
  if(!held)return false
  const b=held,at=b.g.position,q=b.q
  const e={k:q.kind,x:round(q.x),z:round(q.z),X:round(at.x),Y:round(at.y),Z:round(at.z),a:round(a),v:round(v),u:round(b.mode==='drag'?0:u),r:round(yawOf(b.g))}
  toss(e,true);net.emit({toss:e})
  return true
}
function toss(e,mine=false){
  let b=held&&same(held.q,e.k,e.x,e.z)?held:bodies.find(b=>b.count===1&&same(b.q,e.k,e.x,e.z))
  if(b===held)held=null
  if(!b){
    const q=find(e.k,e.x,e.z)
    if(!q||!q.was||distance(q)>sight)return
    const {list,plates}=pieces(q);b=body(list,plates,q,0,1)
  }
  b.held=false;b.g.visible=true;b.rest=false;b.away=e.a;b.v=e.v;b.mine=mine;b.met=false;b.guess=!mine
  b.home={x:e.X,y:e.Y,z:e.Z};b.way=null;b.code=undefined
  const f=flight(e.v,e.u??1.2,e.a),q=yawed(e.r??e.a)
  b.g.position.set(e.X,Math.max(e.Y,town.height(e.X,e.Z)+b.low),e.Z);b.g.quaternion.set(q[0],q[1],q[2],q[3]);b.spin.rotation.set(0,0,0)
  const s=solidOf(b,{v:f.v,w:f.w,moving:true})
  tumble([s],null,moved=>{if(!mine)return;for(const o of moved)o.done();tell()},{others:mine})
}
// B1159: where a moved thing came to rest, from the room state (others, and those who come later): a body lying there.
function rest(o){
  let b=bodies.find(b=>b.count===1&&same(b.q,o.k,o.x,o.z))
  if(b===held||b&&!b.rest)return
  if(b?.home&&Math.hypot(b.g.position.x-o.X,b.g.position.z-o.Z)<.05)return
  if(!b){
    const q=find(o.k,o.x,o.z)
    if(!q||!q.was||Math.hypot(o.X-p.x,o.Z-p.z)>sight)return
    const {list,plates}=pieces(q);b=body(list,plates,q,0,1)
  }
  b.held=false;b.guess=false;b.g.visible=true;b.home={x:o.X,y:o.Y??town.height(o.X,o.Z)+b.low,z:o.Z}
  const code=o.end||encode([[0,b.home.x,b.home.y,b.home.z,...yawed(o.a),0,0]],b.home)
  play(b,atRest(code,b.home),code);b.since=-1e9
}
// Into the room state: where it lies now, after a throw or pushed on since then.
function moved(b){
  const q=b.q,[,X,Y,Z,...turn]=b.way.rows.at(-1),until=broken.find(o=>same(o,q.kind,q.x,q.z))?.until??net.now()/1000+mended
  const e=movedEntry(q.kind,q.x,q.z,X,Z,yawOf(b.g)%(2*Math.PI),until,Y);e.end=encode([[0,X,Y,Z,...turn.slice(0,4),0,0]],{x:e.X,y:e.Y,z:e.Z})
  return validMoved(movedKey(e.k,e.x,e.z),e)?movedChange(net.state,e):null
}
function struck(b,at,v){
  if(b.met)return
  const people=[]
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-at.x)>152||Math.abs(t.z-at.z)>152)continue
    for(const o of t.walkers||[]){const v=o.actor?.position;if(o.actor?.visible&&v&&Math.abs(v.x-at.x)<2&&Math.abs(v.z-at.z)<2)people.push({o,x:v.x,z:v.z})}
  }
  const person=meets(at,people)
  if(person&&!G.reactions.has(person.o.id)){
    b.met=true
    const {o}=person,v0=o.actor.position,origin={x:v0.x,z:v0.z,y:floor(v0.x,v0.z)},end=slide({...origin},b.away,.5,G.walls)
    G.reactions.set(o.id,{at:net.now(),x:v0.x,z:v0.z,angle:b.away,hard:false,duration:.6,distance:.5,origin,end,pose:null})
    startle(at.x,at.z,'fight',true);sound.thud(3)
    push(b,b.away+Math.PI,1.2,.1) // it drops there
  }
}
// B2327: the way of one this page has let fall by its own reckoning since it was told of the blow.
function adopts({k,x,z,way}){
  const made=find(k,x,z)?.made
  if(!Array.isArray(way)||way.length!==made?.length||!way.every(s=>validWay(s))||!made.every(b=>b.guess&&b.way))return
  made.forEach((b,i)=>{b.guess=false;b.way=adopt(b.way,decode(way[i],b.q),G.elapsed-b.since);b.code=way[i];b.rest=false})
}
onEvent(122,(e,by)=>{
  const b=e.broke
  if(!w.game&&b?.h===true)takenUp(b,by)
  if(!w.game&&b&&typeof b==='object'&&Object.hasOwn(things,b.k)&&[b.x,b.z,b.a,b.v].every(Number.isFinite))smash({k:b.k,x:b.x,z:b.z,a:b.a,v:b.h?0:Math.max(1,Math.min(60,b.v)),h:b.h===true,way:Array.isArray(b.way)&&b.way.length<=12&&b.way.every(s=>validWay(s))?b.way:undefined})||adopts(b)
  if(!w.game&&validPushed(e.pushed))for(const [k,x,z,n,way,at] of e.pushed){
    const home=at&&{x:at[0],y:at[1],z:at[2]},o=bodies.find(b=>b.n===n&&b.way&&!b.held&&same(b.q,k,x,z));if(!o)continue;const h=home??o.q
    if(o.guess){o.guess=false;o.home=home;o.way=adopt(o.way,decode(way,h),G.elapsed-o.since);o.code=way;o.rest=false}
    else{o.home=home;play(o,decode(way,h),way)}
  }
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
    else if(now<o.until){
      smash(o,true)
      // B1997: pushed on since, and this page did not see it: there now.
      if(o.end&&!owed.has(key))for(const b of bodies)if(b.rest&&b.way&&b.code&&same(b.q,o.k,o.x,o.z)){const code=o.end.slice(b.n*poseSize,(b.n+1)*poseSize);if(code!==endOf(b.code)){play(b,atRest(code,b.q),code);b.since=-1e9}}
    }
  }
  // B1159: those that were moved lie where they came to rest.
  for(const key in room.values){
    if(!key.startsWith('moved:'))continue
    const o=room.values[key]
    if(validMoved(key,o)&&now<o.until)rest(o)
  }
})
const aloft={x:0,z:0,up:0}
// B2327: what fell or was put down where one has only now come, as the room state has it: its tile was not there yet when that was read.
let looked=0
function comeUpon(){
  looked=G.elapsed+1
  if(p.room!=='city')return
  for(const b of broken){
    if(bodies.length>=most)return
    if(distance(b)>sight||bodies.some(o=>same(o.q,b.kind,b.x,b.z)))continue
    const to=net.state[movedKey(b.kind,b.x,b.z)],o=net.state[keyOf(b.kind,b.x,b.z)]
    if(to){if(validMoved(movedKey(b.kind,b.x,b.z),to))rest(to);continue}
    const q=o?.end&&!o.h&&validBroke(keyOf(b.kind,b.x,b.z),o)&&find(b.kind,b.x,b.z)
    if(!q?.was)continue
    const made=fly(q),ways=Array.from({length:o.end.length/poseSize},(_,i)=>o.end.slice(i*poseSize,(i+1)*poseSize))
    if(ways.length!==made.length){for(const b of made){dispose(b.g);bodies.splice(bodies.indexOf(b),1)}continue}
    made.forEach((b,i)=>{play(b,atRest(ways[i],q),ways[i]);b.since=-1e9});q.made=made
  }
}
// B2388: things were put onto this tile after it was built (street-events.js): what is broken of them stays broken.
export const again=t=>seen.delete(t)
onFrame(206,dt=>{
  if(w.game)return
  if(owed.size)settleUp()
  if(dt>0&&bodies.length)shoves(dt)
  // A tile that was built anew: what is broken there stays broken.
  if(broken.length)for(const t of town.tiles.values())if(t.things&&seen.get(t)!==t.built){
    seen.set(t,t.built)
    for(const b of broken){const q=t.things.find(q=>same(q,b.kind,b.x,b.z));if(q)hide(q)}
  }
  if(G.elapsed>=looked)comeUpon()
  // Nobody should see the new one appear out of nothing.
  const now=net.now()/1000
  for(let i=broken.length;i--;){
    const b=broken[i]
    if(!due(b.until,now,distance(b)))continue
    broken.splice(i,1);const q=find(b.kind,b.x,b.z);if(q)mend(q)
    for(let k=bodies.length;k--;)if(same(bodies[k].q,b.kind,b.x,b.z)){if(bodies[k]===held)held=null;dispose(bodies[k].g);bodies.splice(k,1)}
    const key=keyOf(b.kind,b.x,b.z);if(net.state[key])net.change({[key]:null},null,()=>{})
    const moved=movedKey(b.kind,b.x,b.z);if(net.state[moved])net.change({[moved]:null},null,()=>{}) // B1159
  }
  // In the hands: before the chest, turned with the player. Into a car or onto a seat, it is let fall.
  if(held){
    if(p.ride||p.seat||p.room!=='city')hurl(held.mode==='drag'?0:1)
    else{
      // B1159: carried before the chest, or dragged a metre ahead on the ground, tipped back on its wheels.
      const h=holdAt(held.q.kind,p,p.a)
      held.g.position.set(h.x,h.y===null?town.height(h.x,h.z)+held.low:h.y+held.low-held.size.y,h.z);held.g.rotation.set(0,p.a+held.turn,0);held.spin.rotation.set(-h.tilt,0,0)
    }
  }
  for(let i=bodies.length;i--;){
    const b=bodies[i],t=G.elapsed-b.since
    if(b.held)continue
    if(b.rest){if(distance(b.g.position)>sight*1.3){dispose(b.g);bodies.splice(i,1)}else if(b.sea!==null&&b.way)ride(b);continue}
    if(!b.way){if(t>2)b.rest=true;continue}
    // B1997: the tumble as it was worked out at the hit; it is heard where it lands hard.
    const {p:q,q:o,hit,done}=sample(b.way,t,b.at,b.seen);b.seen=t
    b.g.position.set(q[0],q[1],q[2]);b.g.quaternion.set(o[0],o[1],o[2],o[3])
    if(!b.wet&&t<b.way.end+.5)falls(b)
    if(hit>1.6){const d=distance(b.g.position);if(d<30)sound.thud(Math.min(5,hit*.55)*Math.min(1.4,.7+things[b.q.kind].kg/60)-d*.12)}
    if(b.mine&&b.v>.5&&!b.met&&!done&&t<1.5&&hit<.5){aloft.x=q[0];aloft.z=q[2];aloft.up=q[1]-town.height(q[0],q[2]);struck(b,aloft,b.v)}
    if(done){b.rest=true;b.mine=false}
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
