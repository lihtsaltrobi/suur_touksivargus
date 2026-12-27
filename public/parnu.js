// B1594: Pärnu by the season (parnu-rules.js). The crowd itself and its Finnish tourists are the street's walkers
// (road-art.js) and talking pairs (chats.js); here, only near the player: in summer the sand along the beach promenade
// with sunbathers on towels, some under a parasol and some standing with an ice cream, and the ice cream stall; a Finn
// passing the player says hello in Finnish; what a Finn says in the E talk (talk.js) is heard as the tourists' Finnish
// mumble (babble.js), as there is no Finnish voice. In winter, by day, restaurant owners stand at the doors of a few
// restaurants sighing that there are no customers. The figures are the baked street walkers, the props shared shapes.
import {T,group,box,cyl,orb,spire,sign,dispose,pedestrian,hinge,batch,white} from './art.js'
import {stand} from './bystanders.js'
import {folk} from './folk.js'
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {inside} from './shapes.js'
import {gather} from './jostle-rules.js'
import {bubble} from './valka.js'
import {voice,say} from './babble.js'
import {phrase,random,loudness} from './tourists-rules.js'
import {hash} from './valka-rules.js'
import * as sound from './sound.js'
import {now as today} from './season.js'
import {inParnu,zones,crowd,finnShare,pairShare,promenade,toLine,shore,length,sand,sunbathers,towels,kiosk,kioskOpen,
  owners,moan,lines,chatLines,dress} from './parnu-rules.js'
import {G,onFrame,testApi,p,w,net,town,outside,floor,talk,afar} from './game.js'

const now=()=>net.now()/1000
const reach=100,most=36,perFrame=3,sandNear=320,sandGone=420,chunk=60

// ---- The sand: a strip along the promenade's sea side, in pieces built when the tile under them is.
const strips=new Map()
const sandMat=new T.MeshStandardMaterial({color:0xe4d19e,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
function strip(s0){
  const s1=Math.min(length,s0+chunk),pos=[],idx=[],across=6,alongN=Math.max(2,Math.ceil((s1-s0)/8)+1)
  for(let i=0;i<alongN;i++)for(let k=0;k<across;k++){
    const q=shore(s0+(s1-s0)*i/(alongN-1),sand[0]+(sand[1]-sand[0])*k/(across-1))
    pos.push(q.x,floor(q.x,q.z)+.05,q.z)
  }
  for(let i=1;i<alongN;i++)for(let k=1;k<across;k++){const a=(i-1)*across+k-1,b=a+1,c=a+across,d=c+1;idx.push(a,c,b,b,c,d)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,sandMat);mesh.receiveShadow=true;mesh.userData.tileGeometry=true
  outside.add(mesh)
  return mesh
}
function beachSand(){
  const show=p.room==='city'&&today.season!=='winter'&&toLine(promenade,p.x,p.z).d<sandGone
  for(let s=0;s<length;s+=chunk){
    const q=shore(s+chunk/2,(sand[0]+sand[1])/2),d=Math.hypot(q.x-p.x,q.z-p.z),have=strips.get(s)
    if(have&&(!show||d>sandGone)){dispose(have);strips.delete(s)}
    else if(!have&&show&&d<sandNear&&town.current(q.x,q.z)?.built)strips.set(s,strip(s))
  }
}

// ---- The sunbathers.
const lying=new Map()
// A cone of ice cream in the right hand.
function cone(o,seed){
  const h=group(o.userData.joints.forearms[1],0,-.44,-.05)
  spire(h,0xd9a35b,0,0,0,.09,.2,.09).rotation.x=Math.PI
  orb(h,[0xf6c6d8,0xfff3d6,0x8a5a3c][seed%3],0,.12,0,.13,.12,.13)
}
function sunbather(q){
  const g=group(outside,q.x,floor(q.x,q.z)+.1,q.z,q.a),props=group(g) // on the sand strip
  box(props,towels[q.towel],0,.015,0,.95,.03,1.9)
  if(q.shade){
    cyl(props,0xdcdcdc,.9,1.1,-.5,.05,2.2,.05)
    spire(props,[0xe8434a,0x2f8fd8,0xf2c230][q.seed%3],.9,2.25,-.5,2.3,.55,2.3)
  }
  batch(props)
  // A few dozen looks, so the baked figures are shared.
  const seed=q.seed%31,o=stand(pedestrian(g,seed%4,q.seed%3===0?dress(wardrobe(seed),'rand'+seed,'summer'):wardrobe(seed),true),true)
  const j=o.userData.joints
  poseNpc(j,0,0,0)
  if(q.kind==='back'||q.kind==='front'){
    // On the back with the hands behind the head, or on the front with the arms along the sides; head to the towel's end.
    o.position.set(0,.13,q.kind==='back'?-.85:.85);o.rotation.x=q.kind==='back'?Math.PI/2:-Math.PI/2
    if(q.kind==='back')for(let i=0;i<2;i++){j.arms[i].rotation.set(2.75,0,(i?1:-1)*.55);j.forearms[i].rotation.set(1.9,0,0)}
    if(q.kind==='back'&&q.seed%2)j.legs[0].rotation.x=.7,j.shins[0].rotation.x=-1.3
  }else if(q.kind==='sit'){
    // Sitting on the towel, legs out, leaning back on the hands.
    o.position.set(0,-.76,.3)
    j.body.rotation.x=.25;hinge(j.body) // B1830: + leans back
    for(let i=0;i<2;i++){j.legs[i].rotation.set(1.45,0,(i?1:-1)*.08);j.shins[i].rotation.x=-.1;j.arms[i].rotation.set(-.55,0,(i?1:-1)*.25)}
  }else{
    // Standing by the towel with an ice cream.
    o.position.set(.7,0,0)
    j.arms[1].rotation.set(.95,0,.1);j.forearms[1].rotation.set(1.25,0,0)
    cone(o,q.seed)
  }
  folk(o,{name:'Päevitaja',lines:['Vesi on soe, mine ujuma!','Ära päikest varja.','Kas sul päikesekreemi on?']}) // B1920
  return {g,o,q}
}
const walls=()=>{const out=[];for(const t of town.tiles.values())if(Math.abs(t.x-p.x)<450&&Math.abs(t.z-p.z)<450)out.push(...t.solids||[]);return out}
let lastList=0,wanted=[]
function beach(t){
  const on=p.room==='city'&&toLine(promenade,p.x,p.z).d<reach+sand[1]+40
  if(!on){for(const [k,c] of lying){dispose(c.g);lying.delete(k)}wanted=[];return}
  if(t-lastList>1){
    lastList=t
    const solid=walls()
    wanted=sunbathers(today.season,p.x,p.z,reach).filter(q=>town.current(q.x,q.z)?.built&&!solid.some(b=>inside(b,q.x,q.z,1.6)))
      .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,most)
    const keep=new Set(wanted.map(q=>q.key))
    for(const [k,c] of lying)if(!keep.has(k)){dispose(c.g);lying.delete(k)}
  }
  let n=0
  for(const q of wanted)if(!lying.has(q.key)&&n++<perFrame)lying.set(q.key,sunbather(q))
}

// ---- The ice cream stall.
let stall=null
function iceCream(){
  const d=Math.hypot(kiosk.x-p.x,kiosk.z-p.z),want=p.room==='city'&&kioskOpen(today.season)&&d<180&&town.current(kiosk.x,kiosk.z)?.built
  if(stall&&!want){dispose(stall.g);stall=null}
  if(stall||!want)return
  // The window faces the promenade (the stall's -z), away from the sea.
  const g=group(outside,kiosk.x,floor(kiosk.x,kiosk.z),kiosk.z,Math.atan2(-kiosk.dz,kiosk.dx)),hut=group(g)
  box(hut,0xf4f1ea,0,1.2,0,2.6,2.4,2);box(hut,0xf08ab0,0,2.5,0,2.9,.2,2.3);box(hut,0x3a2a2a,0,1.45,-1.01,1.8,.8,.04)
  box(hut,0xf08ab0,0,.95,-1.15,2.4,.08,.35)
  cyl(hut,0xd9a35b,1.05,3.05,0,.3,.7,.3);orb(hut,0xf6c6d8,1.05,3.5,0,.55,.5,.55)
  batch(hut)
  sign(g,kiosk.name.toUpperCase(),0,2.15,-1.02,2.4,.4,'#f08ab0','#ffffff').rotation.y=Math.PI
  sign(g,'JÄÄTIS',0,2.15,1.02,2,.4,'#f08ab0','#ffffff')
  const seller=stand(pedestrian(g,1,{...wardrobe(1594),gear:6},true))
  seller.position.set(0,0,-.3);seller.rotation.y=0
  stall={g}
}

// ---- Winter: the restaurant owners at their doors (the doors places.js puts on the map's places).
const standing=new Map()
function owner(door,id){
  const nx=Math.sin(door.a),nz=Math.cos(door.a),x=door.x+nx*1.1+nz*1.1,z=door.z+nz*1.1-nx*1.1
  const g=group(outside),o=stand(pedestrian(g,id%4,{...wardrobe(id%977),gear:0},true))
  // A white apron over the clothes.
  box(o.userData.joints.body,white,0,1.02,-.19,.44,.72,.03)
  o.position.set(x,floor(x,z),z);o.rotation.y=door.a+Math.PI
  folk(o,{name:'Restoranipidaja',lines:['Talvel pole siin hingelistki.','Tule suvel tagasi!']})
  return {g,o,id,x,z,a:door.a+Math.PI,said:'',bubble:null}
}
function talkOver(c,text){
  if(c.said===text)return
  c.said=text
  if(c.bubble){dispose(c.bubble);c.bubble=null}
  if(text)c.bubble=sign(c.o,text,0,2.45,0,Math.min(4.4,.13*text.length+.7),.34,'#ffffff','#172537',true)
}
let forced=0
function restaurants(t){
  const list=p.room==='city'&&inParnu(p.x,p.z)?owners(today.season,G.minutes??720):[]
  const want=new Map()
  if(list.length)for(const tile of town.tiles.values()){
    if(Math.abs(tile.x-p.x)>300||Math.abs(tile.z-p.z)>300)continue
    for(const door of tile.doors||[]){
      const place=door.places?.find(q=>list.includes(q.id))
      if(place&&Math.hypot(door.x-p.x,door.z-p.z)<(standing.has(place.id)?170:150))want.set(place.id,door)
    }
  }
  for(const [id,c] of standing)if(!want.has(id)){dispose(c.g);standing.delete(id)}
  for(const [id,door] of want){
    let c=standing.get(id)
    if(!c){c=owner(door,id);standing.set(id,c)}
    const line=t<forced?lines.et.moan[1]:moan(id,t),j=c.o.userData.joints
    // Arms folded, the head down while sighing, a slow sway.
    poseNpc(j,0,0,t)
    j.body.rotation.set(line?.2:.05,0,.04*Math.sin(t*.8+id));hinge(j.body)
    for(let i=0;i<2;i++){j.arms[i].rotation.set(.75,0,(i?-1:1)*.75);j.forearms[i].rotation.set(1.2,0,0)}
    talkOver(c,line)
  }
}

// ---- Finns passing the player say hello; now and then one says what is on his mind.
const hailed=new Set(),found=[]
let next=0,spoke=-1
function hellos(t){
  if(p.room!=='city'||w.game||!inParnu(p.x,p.z))return
  const clock=performance.now()/1000
  if(clock<next)return
  next=clock+.33
  const all=gather(town.tiles.values(),p.x,p.z,28,found).filter(o=>o.lang==='fi'&&!o.talking&&!o.mount)
  for(const o of all){
    const d=Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z)
    if(!hailed.has(o.id)&&d<2.6){hailed.add(o.id);if(hash(o.id)%2===0)bubble(o.actor,lines.fi.hello[(hash(o.id)>>>3)%lines.fi.hello.length],t)}
  }
  // Every six seconds one of the Finns about says a line.
  const n=Math.floor(t/6)
  if(all.length&&n!==spoke){
    spoke=n
    const o=all[hash('sano:'+n)%all.length],list=chatLines(today.season)
    if(hash('sano:'+n+o.id)%3===0)bubble(o.actor,list[(hash(o.id+n)>>>4)%list.length],t)
  }
}

// ---- The Finnish mumble under the words of the E talk: there is no Finnish voice, so it sounds like the tourists.
let noise=null,heard=''
function mumble(text,at){
  const live=sound.outside()
  if(!live)return
  const {ctx,master}=live
  if(noise?.ctx!==ctx){const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise={ctx,b}}
  const level=loudness(at?Math.hypot(at.x-p.x,at.z-p.z):1)*.8
  if(!(level>0))return
  const gain=ctx.createGain();gain.gain.value=level;gain.connect(master)
  const seed=hash(text),rnd=random(seed),v=voice(ctx,gain,noise.b),f0=(seed%2?192:108)+rnd()*28
  let end=ctx.currentTime+.05
  for(let k=Math.max(1,Math.round(text.length/24));k>0;k--){const said=phrase('fi',rnd,f0);for(const s of said.syllables)say(v,s,end+s.at);end+=said.length+.2}
  setTimeout(()=>{v.stop();gain.disconnect()},(end-ctx.currentTime+.5)*1000)
}
function listen(){
  const el=globalThis.document?.getElementById('talkBubble')
  if(!el||el.hidden||el.lang!=='fi'){heard=el&&!el.hidden?heard:'';return}
  const text=el.textContent
  if(text===heard)return
  heard=text
  let at=null
  const id=talk?.chat?.id
  if(id)for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id)at=o.actor.position
  mumble(text,at)
}

onFrame(346,()=>{
  const t=now()
  beachSand()
  beach(t)
  iceCream()
  restaurants(t)
  hellos(t)
  listen()
  if(!standing.size&&!inParnu(p.x,p.z))return afar(toLine(promenade,p.x,p.z).d,Math.max(sandGone,reach+sand[1]+40,180))
})

// For the checks: what is built here, and a few things on demand.
const nearestFinn=(r=150)=>gather(town.tiles.values(),p.x,p.z,r,[]).filter(o=>o.lang==='fi'&&!o.mount&&!o.talking)
  .sort((a,b)=>Math.hypot(a.actor.position.x-p.x,a.actor.position.z-p.z)-Math.hypot(b.actor.position.x-p.x,b.actor.position.z-p.z))[0]
testApi({parnu:{
  get season(){return today.season},
  get summary(){return {zones:zones(p.x,p.z),crowd:crowd(p.x,p.z,today.season),finns:finnShare(p.x,p.z,today.season),pairs:pairShare(p.x,p.z,today.season),
    sunbathers:lying.size,sand:strips.size,kiosk:!!stall,owners:standing.size}},
  get owners(){return [...standing.values()].map(c=>({id:c.id,x:c.x,z:c.z,a:c.a,said:c.said}))},
  sigh(){forced=now()+4;return standing.size},
  // The nearest Finn says a line now, with the player a few metres in front of him looking at him.
  finn(){
    const o=nearestFinn()
    if(!o)return null
    const q=o.actor.position,r=o.actor.rotation.y,x=q.x-Math.sin(r)*4.5,z=q.z-Math.cos(r)*4.5
    w.warp(x,z,r+Math.PI)
    const line=chatLines(today.season)[0]
    bubble(o.actor,line,now())
    return {id:o.id,x:q.x,z:q.z,line}
  },
  // The player steps into the nearest Finn's way, facing him, so E talks to him.
  beside(){
    const o=nearestFinn()
    if(!o)return null
    const q=o.actor.position,r=o.actor.rotation.y,x=q.x-Math.sin(r)*1.3,z=q.z-Math.cos(r)*1.3
    w.warp(x,z,r+Math.PI)
    return {id:o.id,x,z}
  },
  mumble:(text='Moi!')=>mumble(text,null)
}})
