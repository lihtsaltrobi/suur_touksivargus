// B1198 (rob #20009 M133): the street reacts to the weather. Before the traffic moves each frame this sets what
// road-art.js goes by (weather-npc-rules.js live: who is out, the walkers' clock), then dresses the walkers near the
// player: an umbrella opens over the head in rain (and now and then turns inside out in a storm), hands go into the
// pockets in the cold, people lean into the wind, and on a clear warm day some eat an ice cream. Some benches get a
// sitter on a sunny day, the bus shelters somebody waiting out the rain, and in winter a child pulls a sledge by a
// few open benches. All of it from the shared clock and the ids, so two players see the same street.
// Cheap: one umbrella geometry per colour and state, shared by all; props only within `near` metres; no per-frame
// allocation per walker.
import {T,group,pedestrian,dispose,box,cyl,spire,orb,bakedGeometry,painted} from './art.js'
import {sendUsed} from './effect-view.js'
import {wardrobe} from './crowd.js'
import {stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js' // B1699: the bench folk are hit like the passers-by
import {folk} from './folk.js' // B1920
import * as sound from './sound.js'
import {holdArm,holdFore} from './npc-motion.js'
import {stand} from './bystanders.js'
import {place,freeEnd,occupied,sitters,kept} from './bench-rules.js'
import {now} from './season.js'
import {citySeconds,pinned} from './clock.js'
import {forecast,weatherPeriod} from './weather.js'
import {live,moodAt,density,shift,react,flip,benchUse,offView,sledgeLoop,frac,canopy} from './weather-npc-rules.js'
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {onFrame,testApi,w,p,net,town,outside,camera,floor} from './game.js'
import {close as nearby} from './near-ones.js' // B1982

const near=70,benchNear=55,mostOnBenches=8,way=new T.Vector3()
let sampled=-Infinity,run=null
// ---- Shared props, baked once: the umbrella in six colours, open and inside out; an ice cream; a sledge.
const colors=[0x1d1f26,0x1d1f26,0x23355e,0xb3262e,0xe2b227,0x2f6b4a,0x7a3d8c]
const baked=new Map()
function bakeOnce(key,make){
  let geo=baked.get(key)
  if(!geo){const g=new T.Group();make(g);geo=bakedGeometry([g]);baked.set(key,geo)}
  return geo
}
// Its stick stands up from the hand; the canopy (an open cone, twice with the inside facing in) rides on top.
// Inside out the canopy is a narrower cone opening upwards from the tip of the stick.
export function umbrellaGeo(color,inverted){
  return bakeOnce('umbrella'+color+(inverted?'-out':''),g=>{
    cyl(g,0x2a2a2a,0,canopy.tip/2-.005,0,.024,canopy.tip,.024)
    cyl(g,0x5a3a24,0,.02,.04,.03,.06,.1)
    for(const k of [1,-1]){
      const c=inverted?spire(g,color,0,1.3,0,.84*k,.3,.84):spire(g,color,0,(canopy.rim+canopy.tip)/2,0,2*canopy.radius*k,canopy.tip-canopy.rim,2*canopy.radius)
      if(inverted)c.rotation.x=Math.PI
    }
  })
}
const iceGeo=()=>bakeOnce('ice',g=>{const c=spire(g,0xd9a35b,0,0,0,.075,.16,.075);c.rotation.x=Math.PI;orb(g,0xf6d2df,0,.09,0,.1,.09,.1)})
const sledgeGeo=()=>bakeOnce('sledge',g=>{
  box(g,0xb3262e,0,.16,0,.42,.05,.85)
  for(const x of [-.17,.17])box(g,0x2a2a2a,x,.05,.02,.04,.04,.95)
  for(const x of [-.17,.17])for(const z of [-.3,.3])box(g,0x2a2a2a,x,.1,z,.03,.1,.03)
})
const meshOf=(geo,parent)=>{const m=new T.Mesh(geo,painted);m.castShadow=true;parent.add(m);return m}

// B1475 draws the far walkers as plain standing figures (throng-art.js) without their own children, so the umbrella
// of one held up in rain is drawn here instead: one instanced mesh for all of them (unseen.js fills it each picture),
// the stick at the figure's right hand, raised so the canopy clears the head. White canopy, tinted per instance.
const farLift=new T.Matrix4().makeTranslation(.22,.92,-.08),farTint=new T.Color()
export function farUmbrellas(max=400){
  const mesh=new T.InstancedMesh(umbrellaGeo(0xffffff,false),painted,max)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,farTint.set(0xffffff))
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=true;mesh.name='far umbrellas'
  const m=new T.Matrix4()
  return {mesh,
    clear(){mesh.count=0;mesh.visible=false},
    // A far walker (its matrix just updated by the figures) with its umbrella open.
    add(rec){
      const s=rec.weather,i=mesh.count
      if(!s||s.open<=.5||i>=max)return false
      mesh.setMatrixAt(i,m.multiplyMatrices(rec.actor.matrix,farLift))
      mesh.setColorAt(i,farTint.setHex(s.color))
      mesh.count=i+1;mesh.visible=true
      sendUsed(i+1,mesh.instanceMatrix,mesh.instanceColor)
      return true
    }}
}

// ---- The walkers of the tiles.
function start(o){
  const actor=o.actor,base=actor.userData.stride
  const s={version:-1,want:{},open:0,umbrella:null,ice:null,color:colors[Math.floor(frac(o.id,'color')*colors.length)],
    base,style:{stride:base?.stride??1,arms:base?.arms??1,bounce:base?.bounce??0,pockets:0,umbrella:false,lean:0}}
  actor.userData.stride=s.style
  return s
}
function restyle(o,s){
  react(o.id,live.mood,s.want,!!o.mount,!!o.officer)
  const {style,base,want}=s
  style.stride=(base?.stride??1)*want.stride;style.arms=(base?.arms??1)*want.arms
  style.pockets=want.pockets;style.lean=want.lean
  s.version=live.version
}
// The umbrella sits in the right hand; it undoes the arm's lift so the stick stands upright.
function umbrellaOf(o,s){
  if(s.umbrella)return s.umbrella
  const hand=group(o.actor.userData.joints.forearms[1],0,-.27,-.02)
  hand.rotation.set(-(holdArm+holdFore),0,-.05)
  const mesh=meshOf(umbrellaGeo(s.color,false),hand)
  s.umbrella={hand,mesh,out:false}
  return s.umbrella
}
function iceOf(o,s){
  if(s.ice)return s.ice
  const hand=group(o.actor.userData.joints.forearms[0],0,-.3,-.06)
  meshOf(iceGeo(),hand);s.ice=hand
  return hand
}
function dress(o,dt,px,pz){
  const s=o.weather??=start(o)
  if(s.version!==live.version)restyle(o,s)
  const {want,style}=s,a=o.actor.position
  const close=Math.abs(a.x-px)<near&&Math.abs(a.z-pz)<near
  // The umbrella opens over about half a second and closes again; out of reach it simply is (no prop built).
  const to=want.umbrella?1:0
  if(s.open!==to)s.open=close?Math.max(0,Math.min(1,s.open+(to?2:-2)*dt)):to
  style.umbrella=s.open>canopy.up&&!!s.umbrella
  if(s.umbrella||(close&&s.open>0)){
    const u=umbrellaOf(o,s)
    u.hand.visible=s.open>0
    if(u.hand.visible&&!o.actor.userData.unseen){
      // A gust turns it inside out and back (the geometry swaps at the middle of the flip).
      const f=live.mood.wind>.45?flip(o.id,live.seconds,live.mood.wind):0,out=f>.5
      if(out!==u.out){u.out=out;u.mesh.geometry=umbrellaGeo(s.color,out)}
      const spread=canopy.spread(s.open)*(1-.6*Math.abs(Math.sin(Math.PI*f)))
      u.mesh.scale.set(spread,1,spread)
      u.mesh.rotation.z=.35*f*Math.sin(live.seconds*14)
    }
  }
  if(want.ice&&close)iceOf(o,s).visible=true
  else if(s.ice)s.ice.visible=false
}

// ---- Benches: sitters on a sunny day, somebody waiting in a shelter in rain, a child with a sledge in winter.
const benchFolk=new Map(),loop={}
function benchesAround(){
  const out=[]
  for(const t of town.tiles?.values?.()||[]){
    if(Math.abs(t.x-p.x)>200||Math.abs(t.z-p.z)>200)continue
    for(const b of t.benches||[])if(Math.abs(b.x-p.x)<benchNear&&Math.abs(b.z-p.z)<benchNear&&Number.isFinite(b.y))out.push(b)
  }
  return out
}
const benchKey=b=>Math.round(b.x*2)+','+Math.round(b.z*2)
// B1806: the players who sit, and the places of the sitters here, so that nobody sits down in somebody's lap.
const players=()=>[p,...w.others].filter(o=>o.bench)
sitters.add(()=>[...benchFolk.values()].filter(q=>q.sits&&!q.local.down).map(q=>q.sits))
function settle(q,side){
  const at=place(q.b,q.b,side)
  q.sits=at;q.actor.position.set(at.x,q.b.y-.73,at.z);q.actor.rotation.y=at.a
}
function seatFolk(b,kind,key){
  const side=kind==='sledge'?1:freeEnd(b,frac(key,'end')<.5?-1:1,players())
  if(!side)return
  const seed=Math.floor(frac(key,'who')*9973),g=group(outside),actor=pedestrian(g,seed%4,wardrobe(seed),true)
  const q={g,actor,kind,b,seed,key}
  if(kind==='sledge'){
    actor.scale.setScalar(.6)
    const sled=group(actor,0,0,1.35);meshOf(sledgeGeo(),sled)
    stand(actor)
    const c=place(b,b,1),off=2.6
    q.at={x:c.x-Math.sin(b.a)*off,z:c.z-Math.cos(b.a)*off}
  }else{
    // Seated as the players sit (sync.js): the whole figure .73 m down, thighs forward, shins down.
    const j=actor.userData.joints
    settle(q,side)
    for(const i of [0,1]){j.legs[i].rotation.set(1.53,0,(i?1:-1)*.06);j.shins[i].rotation.set(-1.52,0,0);j.arms[i].rotation.set(.45,0,0);j.forearms[i].rotation.set(.5,0,0)}
    if(kind==='sit'&&frac(key,'ice')<.35){const hand=group(j.forearms[0],0,-.3,-.06);meshOf(iceGeo(),hand)}
  }
  // B1699: somebody waiting in a shelter or sitting on a bench is struck, shot and run over like a passer-by.
  // B1920: not the child on the sledge, whom nothing hits.
  q.local={actor,name:'Pingil istuja',hit:(how,from)=>struck(q,how,from)}
  if(kind==='sledge')folk(actor,{name:'Kelguga laps',minor:true,lines:['Vaata, kui kiiresti ma lähen!','Kas sa tahad ka kelgutada?']});else locals.add(q.local)
  benchFolk.set(key,q)
}
// Knocked off the bench (or the sledge): down on the ground (falls.js, B1810) until the spot is out of sight. Whoever sits
// slides off forward, for the bench is behind them; one on their feet goes the way of the blow.
function struck(q,how,from){
  if(q.local.down)return
  q.local.down=true
  const {actor}=q,a=actor.rotation.y,x=actor.position.x-Math.sin(a)*.75,z=actor.position.z-Math.cos(a)*.75
  goDown(actor,actor,q.sits?{how,way:a,to:{x,y:floor(x,z)+.08,z}}:{how,way:awayFrom(from,actor.position)})
  sound.thud(3)
}
function unseat(key,q){locals.delete(q.local);dispose(q.g);benchFolk.delete(key)}
function benches(){
  const view=live.view,wanted=new Set()
  for(const b of benchesAround()){
    const kind=benchUse(b,live.mood),key=benchKey(b)
    if(!kind||kept.has(b))continue
    wanted.add(key)
    const had=benchFolk.get(key)
    if(had&&had.kind===kind)continue
    if(!offView(view,b.x,b.z))continue
    if(had){unseat(key,had)}
    if(benchFolk.size<mostOnBenches)seatFolk(b,kind,key)
  }
  // Another player may sit down where only this browser has a sitter: that one moves over, or goes from a full bench.
  const seated=players()
  if(seated.length)for(const [key,q] of benchFolk)if(q.sits&&!q.local.down&&occupied(q.sits,seated)){
    const side=freeEnd(q.b,1,seated)
    if(side)settle(q,side);else unseat(key,q)
  }
  // The sitters get up and go once nobody looks (or straight away once the player is well off).
  for(const [key,q] of benchFolk){
    const far=Math.hypot(q.b.x-p.x,q.b.z-p.z)>benchNear+25
    if(far||(!wanted.has(key)||q.local.down)&&offView(view,q.b.x,q.b.z))unseat(key,q)
  }
}
function sledges(t){
  for(const q of benchFolk.values()){
    if(q.kind!=='sledge'||q.local.down)continue
    const o=sledgeLoop(q.at.x,q.at.z,q.seed,t,loop)
    q.actor.position.set(o.x,floor(o.x,o.z),o.z);q.actor.rotation.y=o.a
    stepNpc(q.actor,t)
  }
}

const TURNS=8;let turn=0
onFrame(97,dt=>{
  if(run){pinned.seconds=run.at;run.at+=dt*run.rate}
  const seconds=citySeconds(net.now(),net.epoch)
  live.seconds=seconds
  live.shift=shift(seconds,now.season)
  camera.getWorldDirection(way)
  const flat=Math.hypot(way.x,way.z)||1
  live.view.x=camera.position.x;live.view.z=camera.position.z;live.view.fx=way.x/flat;live.view.fz=way.z/flat
  // The weather and how many are out change slowly: twice a second is plenty.
  if(Math.abs(seconds-sampled)>=.5){
    sampled=seconds
    moodAt(seconds,now.season,live.mood)
    live.density=density(seconds,now.season)
    live.version++
  }
  if(p.room!=='city'||!town?.tiles)return
  const px=p.x,pz=p.z,step=Math.min(dt,.1)
  // B1982: those near by each time, the others by turns: from afar an umbrella simply is there, and what the weather asks of
  // them changes twice a second.
  const dressed=(o,step)=>{
    if(o.on===false||!o.actor.visible){if(o.weather?.umbrella)o.weather.umbrella.hand.visible=false;return}
    dress(o,step,px,pz)
  }
  for(const o of nearby().walkers)dressed(o,step)
  const all=town.about.walkers
  for(let i=turn=(turn+1)%TURNS;i<all.length;i+=TURNS)dressed(all[i],0) // 0: for one near by its time has passed above
  if(live.version!==benches.version){benches.version=live.version;benches()}
  sledges(net.now()/1000)
},{turn:true,between(){if(p.room==='city'&&town?.tiles)sledges(net.now()/1000)}})

// ---- For the checks: the street round the player, and the weather clock pinned to a kind of weather.
// seek(name): the first second of the plain cycle with that weather at its height; run(from, rate): the pinned
// clock runs on from there; free(): back to the real clock.
function seek(kind){
  const test={clear:f=>f.rain===0&&f.cloud<.05,rain:f=>f.rain>.5&&!/Äike/.test(f.name),storm:f=>/Äike/.test(f.name)&&f.rain>.9}[kind]
  for(let s=0;s<weatherPeriod;s++)if(test(forecast(s,now.season)))return s
  return null
}
function street(r=60){
  const out=[]
  for(const t of town.tiles.values())for(const o of t.walkers)
    if(o.on!==false&&o.actor.visible&&Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z)<=r)out.push(o)
  return {
    out:out.length,
    umbrellas:out.filter(o=>o.weather?.open>.5).length,
    pockets:out.filter(o=>o.weather?.want.pockets).length,
    ice:out.filter(o=>o.weather?.want.ice).length,
    riders:out.filter(o=>o.mount).length,
    flipped:out.filter(o=>o.weather?.umbrella?.out).length,
    ids:out.filter(o=>o.weather?.want.umbrella).map(o=>o.id).sort()
  }
}
testApi({weatherNpc:{live,seek,at:s=>forecast(s,now.season),
  pin(s){run=null;pinned.seconds=s},
  run(from,rate=1){run={at:from,rate}},
  free(){run=null;pinned.seconds=null},
  season(s){now.season=s;sampled=-Infinity},
  street,
  tiles:()=>[...town.tiles.values()].reduce((n,t)=>n+t.walkers.length,0),
  get away(){return [...town.tiles.values()].reduce((n,t)=>n+t.walkers.filter(o=>o.on===false).length,0)},
  get benches(){return [...benchFolk.values()].map(q=>({kind:q.kind,x:q.b.x,z:q.b.z,sits:q.sits&&{x:q.sits.x,y:q.sits.y,z:q.sits.z}}))}}})
