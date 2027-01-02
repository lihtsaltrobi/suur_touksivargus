// B1385: the traffic covers nine tiles, but most of its walkers, cars and animals are behind the camera or deep
// in the fog. They keep their routes, yet their limbs are neither posed nor drawn until they can be seen.
// An actor stays in if it, or its shadow, could show up in the picture.
import {shade} from './shade-seen.js'
import {before as walls} from './occlusion.js'
import {T} from './art.js'
import {tileJoin} from './tile-join.js'
import {hold,spots,spotOf} from './freeze.js'
import {cullEffects} from './effect-view.js'
import {standIns} from './throng-art.js'
import {share as walkerShare} from './throng-rules.js'
import {crowd} from './throng.js'
import {farUmbrellas} from './weather-npc.js' // B1198
import {standIns as carStandIns} from './far-cars.js'
import {stands,share as carShare} from './far-cars-rules.js'
import {fadeActor,restore,faded,EACH} from './fade-art.js'
import {camera,renderer,scene,town,w,onSetup,G} from './game.js'
import {drawnRows} from './quality.js' // B2447
import {kitView} from './facade-kits.js'
import {range,simpler,layerOf,layerRange,soonDrawn} from './lod-rules.js'
import {farCarsCast,nearBox,keptFor,lead} from './shadow-rules.js'
import {Row} from './rows.js'
import {begin as beginTiny,end as endTiny} from './tiny.js'
import {away,none} from './put-away.js'
import * as core from './tuum-scene.js'
import {whole as wholeScene} from './draw-list.js'
import {lightsIn} from './light-list.js'
import {cut} from './slices.js'
import {isWebGPU} from './renderer-rules.js'
import {variant,quiet,drawable,readied,kinds,casts} from './precompile.js'
import {standsIn} from './precompile-rules.js' // B1982
import {late,finish} from './build-steps.js'
import {ahead} from './paper.js'
import {under} from './stand-in.js'
import {swaps} from './grove.js'
import {people} from './person-art.js'
import {folkList,IN} from './folk-list.js'
import {wholeOf} from './animals.js'
import {hiddenMark} from './hatch-art.js'
import {BELOW} from './traffic-turns.js'
import {again} from './draw-list-rules.js'
import {keep,step,choose,forget,nearest,off as beside,Wide,BEYOND,BEAT} from './keep-rules.js'

const view=new T.Frustum(),light=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere(),way=new T.Vector3()
// Room around an actor: how far its parts reach from the middle, and how high that is above its feet.
const person=[2.4,1],car=[5,1.2],animal=[1.6,.4]
const hidden=new Row(),kids=new Row(),simple=new Row(),misty=new Row(),quarters=new Row(),joined=new Row(),fading=[],undo=[]
const lorry=[6,1.7],trailer=[16,2]
let pictures=0,clock=0 // B1773: the pictures drawn so far, and the real time of this one (s)
let counted=0,occluded=0,sun=null,figures=null,umbrellas=null,cars=null
const deepest=new Float64Array(1) // how deep into the picture the fog lets one see (not handed over: a number is an object each time)
function look(actor,room){
  const r=room[0],h=room[1],{x,y,z}=actor.position;ball.center.set(x,y+h,z);ball.radius=r
  // B1674: off the map (road-art.js: far away below the ground) there is nothing to ask.
  const deep=y<BELOW||(x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z-r>deepest[0]
  let out=deep
  if(!out&&!light.intersectsSphere(ball)){
    if(!view.intersectsSphere(ball))out=true
    else if(walls.hides(camera.position,ball)){out=true;occluded++}
  }
  actor.userData.unseen=out;counted++
  if(out&&actor.children!==none){hidden.push(actor);kids.push(actor.children)}
}
// B1710: the other figures (sellers, officers, couriers, passengers, people at stalls and in the scenes: person-art.js
// figure() and pedestrian()) used to have every joint's matrix made each frame wherever they were. One out of the
// picture, as above, or not shown at all is drawn, and walked, without its limbs. Where it stands is its world matrix
// of the last picture (it is always walked itself), so its room is a metre wider for what it moved since. Nothing is
// marked on it: the modules that pose a figure go on as before. A street walker has been looked at above.
const room=person[0]+1,placed=new WeakSet()
let left=0
// B1982: the street's own walkers, two thirds of all the figures, are looked at above and stay so: they are left off the list.
const folk=folkList(people,{top:()=>scene,left:o=>o.userData.unseen!==undefined,again})
function lookPeople(far){
  for(let i=0,n=folk.begin();i<n;i++){
    const q=folk.look(i,pictures);if(!q)continue
    const {o,is}=q
    if(o.children===none||o.userData.unseen!==undefined)continue
    if(!placed.has(o)){placed.add(o);continue}
    if(is===IN){
      const e=o.matrixWorld.elements,s=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
      const h=person[1],x=e[12]+e[4]*h,y=e[13]+e[5]*h,z=e[14]+e[6]*h
      ball.center.set(x,y,z);ball.radius=room*s
      if((x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z-ball.radius<=far&&
        (light.intersectsSphere(ball)||view.intersectsSphere(ball)&&!walls.hides(camera.position,ball)))continue
    }
    hidden.push(o);kids.push(o.children);left++
  }
}
// B1647: the share f of an actor's pixels that its stand-in has (o among `stand`; 0 none, 1 all: its own model is left
// out of the picture and, for a walker, its limbs are not posed). In between both are drawn, each in its part of the
// screen-door (fade-art.js).
function swapIn(a,f,o,stand){
  const u=a.userData
  u.far=false;u.fade=0
  if(!(f>0)||!stand.add(o,f<1?-f:0))return false
  u.fade=f
  if(f<1){fading.push(a,f);return false}
  u.far=true;hidden.push(a);kids.push(a.children)
  return true
}
// B1773: how far the swap of an actor's two models is (lod-rules.js standInShare); seen: the picture it was last looked at in.
function swapOf(u){
  const s=u.swap??={on:false,at:0,seen:-1}
  s.fresh=s.seen!==pictures-1;s.seen=pictures
  return s
}
// B1982: under WebGPU the cars, walkers and animals that come nearer than where they get their own shape are made ready on the card a part
// a picture (own/ahead.js): their own shape, its fade and its shadow. A few of them are looked at in each picture.
const LOOKS=8,EARLIER=45,WAITING=60 // how many; m before that place; parts waiting, at most
const met=new WeakMap() // a part: the paint it was last made ready with
function* actors(){
  for(;;){
    let any=false
    for(const t of town.tiles.values()){
      for(const r of t.walkers){any=true;yield [r.actor,1]}
      for(const c of t.cars){any=true;yield [c.actor,2]}
      for(const a of t.animals){any=true;yield [a.actor,3]}
    }
    if(!any)yield null
  }
}
let turnOf=null,turnAt=-1
// B2322: and once for each make of body what it wears broken and as a wreck (vehicles-art.js brokenSamples()): a car that blew up was see-through
// until those programs were made.
const bodies=new Set(),making=[]
let broken=null
function ruins(o){
  if(o.isSkinnedMesh)return // (who sits in it)
  const key=Object.keys(o.geometry.attributes).join();if(bodies.has(key))return
  broken??=scene.getObjectByName('Katkise auto proov')?.children.filter(q=>q.material);if(!broken||!broken.some(q=>q.material===o.material||q.userData.whole===o.material))return
  bodies.add(key)
  // (Bent, it has numbers for its corners' normals too: dents.js.)
  const bent=new T.BufferGeometry();for(const n of [...Object.keys(o.geometry.attributes),'normal']){const a=o.geometry.attributes[n],wide=a?.itemSize??3;bent.setAttribute(n,new T.BufferAttribute(new (a?.array.constructor??Float32Array)(wide*3),wide,a?.normalized))}
  const ready=kinds([[o,o.material,bent],...broken.flatMap(({material:m})=>m===o.material?[]:[[o,m],[o,m,bent],[o,faded(m,EACH),bent]])]);if(ready)making.push(ready)
}
function comers(petRange){
  // The walk stands still while enough waits. Half way through the squares it would hold every one that has gone since: 100 MB a street.
  if(turnAt!==town.changes){turnAt=town.changes;turnOf=null}
  const early=renderer.bundles?.ahead;if(!early)return
  for(let i=making.length;i--;)if(making[i]())making.splice(i,1) // (forgotten if it is not asked after)
  turnOf??=actors()
  for(let i=0;i<LOOKS&&early.comers.length+early.shades.length<WAITING;i++){
    const q=turnOf.next().value;if(!q)return
    const [actor,kind]=q
    if(!actor.visible||actor.position.y<BELOW||off(actor.position)>EARLIER+(kind===3?petRange:range(kind===1?'walker':'car',G.quality,tall,camera.fov)))continue
    actor.traverseVisible(o=>{
      const {material:m}=o;if(!o.isMesh||o.isInstancedMesh||!m||Array.isArray(m)||m.visible===false||!o.geometry?.attributes.position||met.get(o)===m)return
      const again=met.has(o);met.set(o,m);if(kind===2)ruins(o)
      if(kind!==3)early.comers.push({o,into:4,material:faded(m,EACH),again})
      early.comers.push({o,into:1,again});if(o.castShadow)early.shades.push({o,into:2})
    })
  }
}
const off=q=>{const x=q.x-camera.position.x,y=q.y-camera.position.y,z=q.z-camera.position.z;return Math.sqrt(x*x+y*y+z*z)}
// B1475: a street walker seen far off is drawn as a plain figure among all the others (throng-art.js) and its own
// limbs are neither posed nor drawn. Not one on wheels, in uniform or in a conversation (talk.js).
function distant(rec){
  const a=rec.actor,u=a.userData
  if(u.unseen||!a.visible||rec.mount||rec.officer||rec.talking){u.far=false;return}
  const s=swapOf(u)
  if(swapIn(a,walkerShare(s,off(a.position),clock,s.fresh,G.quality,tall,camera.fov),a,figures))umbrellas.add(rec)
}
// B1543: a traffic car seen far off is one stand-in among all the others (far-cars.js); its own model is not drawn.
function distantCar(car){
  const a=car.actor,u=a.userData
  if(u.unseen||!a.visible||!stands(car)){u.far=false;return}
  const s=swapOf(u)
  swapIn(a,carShare(s,off(a.position),clock,s.fresh,G.quality,tall,camera.fov),car,cars)
}
// B1704: an animal seen from afar is drawn in one piece (animals.js wholeOf) instead of its six to ten. One that rests
// sits or lies in a pose of its own and keeps its pieces.
function distantPet(a,at){
  const u=a.userData
  if(u.unseen||!a.visible||u.resting||Math.abs(a.rotation.x)>.02){u.far=false;return}
  const whole=wholeOf(a)
  u.far=!!whole&&simpler(off(a.position),u.far,at,.08)
  if(u.far){simple.push(a);simple.push(a.children);simple.push(whole)}
}
// The standing things of a tile come in squares (art.js batch(), grove.js). What lies wholly in the thick of the fog
// has the colour of the fog anyway. Houses and roads stay: they can stand out against the sky.
// B960: the walls' 3D parts (facade-kits.js) only within their range of the camera.
let kitRange=Infinity,tall=0,woodsNear=105,sunlit=null // sunlit: B1986, the near shadow map's box, for the trees that cast into it
// B1708: the standing cars and the far trees of all the tiles, a draw a shape.
const join=tileJoin()
export const dropJoined=shape=>join.drop(shape) // B2127
// B1837: a tile neither in the picture nor in the near shadow map is not looked through at all (three.js
// asked about each of its hundred meshes; B1982: on every tier), and from tier 2 its small things that are one mesh for the tile only come within their
// range (lod-rules.js LAYERS). What a tile holds is kept a while: its instances, those layers with their balls, those the
// joined meshes take (tile-join.js), and the box round it all; open: something in it has no bounds, so it always stays.
// waits: the shapes whose own box is still to be measured. Their balls serve until then; the sheet used to be made anew for
// each picture as long as one was missing, all of a new tile's meshes looked at each time for the sake of one.
const sheets=new WeakMap(),room5=5,SHEET=60,put=new Row()
let gone=0
function sheetOf(g){
  const kids=g.children,end=kids[kids.length-1]
  let s=sheets.get(g)
  // The box fits closer than the ball; one is measured a picture, and after the last the sheet is made once more.
  if(s?.waits.length&&measured!==pictures){
    measured=pictures
    let boxed
    do boxed=s.waits.pop();while(boxed.boundingBox&&s.waits.length)
    if(!boxed.boundingBox)boxed.computeBoundingBox()
    if(!s.waits.length)s.left=0
  }
  if(s&&s.n===kids.length&&s.end===end&&s.left-->0)return s
  if(!s)sheets.set(g,s={n:0,end:null,left:0,open:false,all:[],joins:[],layers:[],waits:[],seats:null,kits:null,box:new T.Box3()})
  const was=s.layers
  s.n=kids.length;s.end=end;s.left=SHEET+(kids.length&15);s.open=false;s.seats=s.kits=null;s.all=[];s.joins=[];s.layers=[];s.waits.length=0;s.box.makeEmpty()
  const measure=o=>{
    if(o.isLight||o.isSprite&&(!o.frustumCulled||!o.material.sizeAttenuation)||(o.isMesh||o.isLine||o.isPoints)&&!o.frustumCulled)s.open=true
    // A place's name over its door: it turns to the camera round its middle, no wider than its scale. It kept its whole tile.
    else if(o.isSprite){
      ball.center.setFromMatrixPosition(o.matrixWorld);ball.radius=o.matrixWorld.getMaxScaleOnAxis()
      s.box.union(ball.getBoundingBox(box).expandByScalar(room5))
    }
    else if(o.isMesh||o.isLine||o.isPoints){
      const own=o.boundingSphere!==undefined,holder=own?o:o.geometry,boxed=o.isInstancedMesh?o:o.geometry
      if(!holder.boundingSphere)holder.computeBoundingSphere()
      ball.copy(holder.boundingSphere).applyMatrix4(o.matrixWorld)
      if(ball.radius>=0){
        if(!boxed.boundingBox)s.waits.push(boxed)
        s.box.union((boxed.boundingBox?box.copy(boxed.boundingBox).applyMatrix4(o.matrixWorld):ball.getBoundingBox(box)).expandByScalar(room5))
        const list=o.parent===g?layerOf(o.name):null
        if(list)s.layers.push({o,list,center:ball.center.clone(),radius:ball.radius,out:!!was.find(q=>q.o===o)?.out})
      }
    }
    for(const c of o.children)measure(c)
  }
  for(const o of kids){measure(o);if(o.isInstancedMesh){s.all.push(o);if(o.userData.join)s.joins.push(o)}}
  return s
}
const box=new T.Box3()
let measured=-1
// B1982: the houses' 3D parts, two thirds of a square's instances: never moved, and most of them too far off to be drawn. Where they
// stand is copied when the sheet is made, and those too far are only written down by their number (dim) for whoever lists what is drawn
// (freeze.js spots: draw-list.js, nearcast.js): turning each off and on again fetched them all three times a picture.
const kitsOf=s=>{
  const list=[],rest=[]
  for(const o of s.all){const u=o.userData;(u.facadeKit&&!u.join&&!u.treeRange?list:rest).push(o)}
  const at=new Float64Array(list.length*4),seats=new Int32Array(list.length)
  list.forEach((o,i)=>{if(!o.boundingSphere)o.computeBoundingSphere();const {center:c,radius}=o.boundingSphere;at[i*4]=c.x;at[i*4+1]=c.y;at[i*4+2]=c.z;at[i*4+3]=radius;seats[i]=spotOf(o)})
  return {at,seats,rest}
}
let dim=new Int32Array(1024),dims=0
function dimmed({at,seats},far,spare){
  const {x:cx,y:cy,z:cz}=camera.position,range=kitRange+spare,on=spare?keep.way:null,room=on?.long||0
  if(dims+seats.length>dim.length){const more=new Int32Array((dims+seats.length)*2);more.set(dim);dim=more}
  for(let i=0,k=0;i<seats.length;i++,k+=4){
    const x=at[k]-cx,y=at[k+1]-cy,z=at[k+2]-cz,r=at[k+3]
    const d=Math.sqrt(x*x+y*y+z*z),deep=x*way.x+y*way.y+z*way.z
    if((on?beside(on,x,y,z):d)-r>range||(spare?nearest(deep,d)-room:deep)-r>far)dim[dims++]=seats[i]
  }
}
// B1982: the woods that are looked at in the pictures between two choices too: those that are just changing their shape, and all of them
// when the sun's near map is about to take them (its beat: shadow-rules.js renew).
const woodlands=new Row(),wideView=new Wide()
// (Those the sun's near map takes: where it is about to be drawn, ahead of the player at speed.)
const mapAt=new T.Vector3(),midway=new T.Vector3()
const rangeOf=o=>o.userData.treeRange(mapAt,sunlit,camera.fov<55,woodsNear,clock)
function rangeOn(){
  const all=keep.frame%BEAT===0
  for(let i=0;i<woodlands.n;i++){const o=woodlands.at[i];if(o.visible&&(all||o.geometry.attributes.treeFade))rangeOf(o)}
}
// from: the picture's planes, with room for the pictures after this one where they go by the same choice (keep-rules.js).
function fogged(t,far,from,spare){
  const on=spare?keep.way:null,room=on?.long||0 // B1982: and all along the way ahead
  if(!t.g?.visible)return
  let list=t.g.children
  const s=sheetOf(t.g)
  if(!s.open&&!from.intersectsBox(s.box)&&!light.intersectsBox(s.box)){put.push(t.g);gone++;list=s.joins}
  else{
    if(spots.on){const q=s.kits??=kitsOf(s);dimmed(q,far,spare);list=q.rest}
    else list=s.all
    if(G.quality>=2)for(const q of s.layers){
      const d=off(q.center)-q.radius,to=layerRange(q.list,G.quality)
      q.out=d>to+(q.out?-3:3)
      if(q.out&&q.o.visible){q.o.visible=false;misty.push(q.o)}
    }
  }
  for(const o of list){
    if(!o.isInstancedMesh||!o.visible)continue
    if(!o.boundingSphere)o.computeBoundingSphere()
    const {center,radius}=o.boundingSphere,{x,y,z}=center
    if(o.userData.facadeKit&&(on?beside(on,x-camera.position.x,y-camera.position.y,z-camera.position.z):off(center))-radius>kitRange+spare){o.visible=false;misty.push(o);continue}
    const deep=(x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z
    if((spare?nearest(deep,off(center))-room:deep)-radius>far){o.visible=false;misty.push(o)}
    else if(o.userData.treeRange){rangeOf(o);if(spare)woodlands.push(o)}
    const {join:shape,treeRange,distant}=o.userData
    if(shape&&(!treeRange||distant))join.offer(treeRange?'trees':'cars',shape,o)
  }
}
// The first time a new kind of surface is drawn, the graphics driver has to translate its program, and the whole
// game used to wait for that up to a third of a second. Now it does so in the background: whatever joins the scene
// is left out of the picture until it is ready, usually a few frames.
export const warm=(...groups)=>finish(warming(...groups))
const some=40 // the things compiled in one go: each go also walks the scene for its lights, 0.4 ms
// B1982: and of those with a material no program was asked for yet, at most so many: making one takes milliseconds, and
// forty at once held an Xbox's frame up for a tenth of a second.
const fewNew=3
const unmade=m=>Array.isArray(m)?m.some(unmade):!renderer.properties.get(m).currentProgram
function goFrom(list,from,met){
  let n=0,i=from
  for(;i<list.length&&i<from+some;i++){
    const m=list[i].material
    if(met.has(m)||!unmade(m))continue
    if(n===fewNew)break
    met.add(m);n++
  }
  return i
}
// B1982: renderer.compile(part,camera,scene) looks for the lights through the whole scene, some 2000 things, for each few
// of a tile's. Here they are asked for once a frame, of the list of them (light-list.js).
let litAt=-1
const lit=[]
function compileIn(part,lights){
  const now=renderer.info.render.frame
  if(litAt!==now){lightsIn(scene,lit);litAt=now}
  scene.traverseVisible=fn=>lit.forEach(fn)
  try{return renderer.compile({traverse:fn=>part.forEach(fn),traverseVisible:lights},camera,scene)}finally{delete scene.traverseVisible}
}
// B1837: the same with pauses, for the tiles' builder: a new tile's things took up to 8 ms in one step.
export function* warming(...groups){
  // B1249: a road and the ground have a stand-in till theirs is ready (patient.js), so the houses do not wait for them.
  const materials=new Set()
  for(const g of groups){
    const list=[];g.traverse(o=>{if(o.material)list.push(o)})
    // B1982: how far each still thing reaches, asked for all at once by the first picture it could be in (a tile's roads have
    // 80 000 corners). Not of the instanced: their count may still change.
    for(const o of list)if(o.geometry&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.isSprite&&!o.geometry.boundingSphere&&o.geometry.attributes.position){
      if(late())yield
      o.geometry.computeBoundingSphere()
    }
    // B1982: and its box (sheetOf), else measured in the picture, one a picture: up to 5 ms for a tile's roads.
    for(const o of list)if((o.isMesh||o.isLine||o.isPoints)&&!o.isSkinnedMesh&&!o.geometry.boundingBox&&o.geometry.attributes.position){
      if(late())yield
      o.geometry.computeBoundingBox()
    }
    // B1674: under WebGPU the programs are made beside the picture that first asks for them (gpu-patient.js).
    if(isWebGPU(renderer))continue // B1982: all of them below
    // B1982: three.js adds the lights of what it is given to the scene's. Those of a thing already in the scene (the scene
    // itself, warmed in the first drawn frame) counted twice: 80 programs for six suns that nothing was ever drawn with, kept
    // for good, and the right ones still to be made in the frame.
    const lights=standsIn(g,scene)?()=>{}:fn=>g.traverseVisible(fn)
    const met=new Set()
    for(let i=0,to;i<list.length;i=to){
      if(late())yield
      to=goFrom(list,i,met)
      const part=list.slice(i,to)
      for(const m of compileIn(part,lights))materials.add(m)
    }
    if(late())yield
    for(const m of casts(g))materials.add(m)
  }
  yield* ahead(materials,function*(){if(late())yield}) // B1982: and their pictures
  if(isWebGPU(renderer)){const ready=yield* readying(groups);if(ready)return ready}
  return waitFor(materials)
}
// B1982: under WebGPU a tile's things have their buffers, bind groups and programs made in the pictures before it is shown, the nearest
// and those ahead first (own/ahead.js). Not those that the mist hides for now, or that are drawn in another way: they come when they are near.
const reach=new T.Sphere()
function* readying(groups){
  const early=renderer.bundles?.ahead,{x,z}=camera.position,list=[],deep=scene.fog?.far??Infinity
  if(!early||!sun||w.game||!groups.every(g=>g.parent&&!g.visible))return null
  for(const g of groups)for(const o of early.things(g)){
    if(late())yield
    const {treeRange,facadeKit}=o.userData
    if(treeRange)rangeOf(o)
    // B2325: also what tile-join.js will draw together with its like next door: until it has made that, each is drawn by itself, and the picture in which
    // a square came in had some fifty of them all new.
    if(o.isInstancedMesh&&!o.boundingSphere)o.computeBoundingSphere()
    const {center:q,radius}=reach.copy(o.boundingSphere??o.geometry.boundingSphere).applyMatrix4(o.matrixWorld),d=off(q)-radius
    if(!soonDrawn(!!o.isInstancedMesh,!!facadeKit,d,deep,kitRange,20+(keep.way?.long||0)))continue
    list.push([Math.max(0,d)+((q.x-x)*way.x+(q.z-z)*way.z+radius<0?100:0),o])
  }
  list.sort((a,b)=>a[0]-b[0])
  // Somebody close to a tile that is not there at all waits for the ground, not for the houses' smoothness.
  let bare=false
  for(const t of town.tiles.values())if(!t.built&&!t.failed&&Math.hypot(Math.max(0,Math.abs(t.x-x)-150),Math.max(0,Math.abs(t.z-z)-150))<80)bare=true
  return early.add(list.map(q=>q[1]),bare?early.HURRY:undefined,()=>groups.every(g=>g.parent&&!g.visible),false,bare)
}
function waitFor(all){
  const materials=[...all].filter(m=>!under(m)),until=performance.now()+2000
  return ()=>{
    while(materials.length){
      const program=renderer.properties.get(materials.at(-1)).currentProgram
      // A discarded tile may have released the underlying WebGL program.
      // Three clears .program on destroy, but isReady still closes over it.
      if(program?.program&&performance.now()<until&&!program.isReady())return false
      materials.pop()
    }
    return true
  }
}
// B1687: back from a separate room (rooms.js exit) the city is drawn again at once. Whatever of it now wants a program
// it has never had (a surface last drawn under another light tier, a room in a house behind the door one comes out of,
// the trees' cross-fade made in this frame) used to stop the frame while the driver translated it, a third of a second
// each. So on the first frame out what is shown of the scene is compiled in one go (renderer.compile() walks the
// object it is given with traverse() and takes the lights from the scene; this one walks only the visible parts, so
// the levels of detail and parts not in use get no programs), and each part whose program is not ready yet is left
// out of the picture until it is, as with anything new above.
const shown={traverse:fn=>scene.traverseVisible(fn),traverseVisible(){}}
function rewarm(){
  if(isWebGPU(renderer))return
  renderer.compile(shown,camera,scene)
  const late=performance.now()+2000
  scene.traverseVisible(o=>{
    if(!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite)return
    const programs=[]
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      const q=m&&!under(m)&&renderer.properties.get(m).currentProgram
      if(q?.program&&!q.isReady())programs.push(q)
    }
    if(programs.length)waiting.push({o,ready:()=>performance.now()>=late||programs.every(q=>!q.program||q.isReady())})
  })
}
// B1837: the woods' swap is one material for all of them, made at the loading screen where there are trees, else when
// the first wood swaps.
let woods=null
variant('woods',()=>{
  if(!town?.tiles)return null
  for(const t of town.tiles.values())for(const o of t.g?.children||[])if(o.userData.treeRange){
    const own=o.material
    o.material=swaps.paint();return ()=>{o.material=own}
  }
  return null
},{alone:true})
swaps.ready=(mesh,paint,geometry)=>{
  if(woods!==true&&isWebGPU(renderer)){woods??=readied([[mesh,paint,geometry]])??true;if(woods!==true&&woods())woods=true;return woods===true} // B1982
  if(woods!==true){woods??=drawable([[mesh,paint]])||true;if(woods!==true&&woods())woods=true}
  return woods===true
}
const fresh=[],waiting=[]
let outside=null,started=false,back=false,mark=null
onSetup(()=>{
  const add=e=>fresh.push(e.child)
  // B1708: shown only while the picture is drawn: neither waited for (prepare()) nor seen through (see-through.js).
  join.group.userData.building=true;hold(join.group);town.root.add(join.group);scene.add(mark=hiddenMark()) // B1616
  scene.addEventListener('childadded',add);outside=town.root;outside.addEventListener('childadded',add)
  w.events.addEventListener('exit',()=>{back=true})
})
function prepare(){
  // Also what exists from the start but is seen much later, such as the flag on Pikk Hermann.
  if(!started){started=true;warm(scene)}
  if(back&&!w.game){back=false;rewarm()}
  if(fresh.length)warmNew(fresh.splice(0).filter(o=>o.parent&&!o.userData.building))
  for(let i=waiting.length;i--;)if(!waiting[i].o.parent||waiting[i].ready())waiting.splice(i,1)
  unready.length=0
  for(const q of waiting)if(q.o.visible)unready.push(q)
  return unready
}
// B1837: what joined the scene in a frame is compiled in one go, however many things: each go walks the whole scene for
// its lights. Each thing still waits for its own programs only.
function warmNew(list){
  if(!list.length||isWebGPU(renderer))return
  // B1982: with the lights looked for once a frame: each go walked the whole scene for them.
  const all=[];for(const o of list)o.traverse(q=>{if(q.material)all.push(q)})
  if(all.length)compileIn(all,()=>{})
  for(const o of list){
    const materials=new Set(casts(o))
    o.traverse(q=>{if(q.material)for(const m of Array.isArray(q.material)?q.material:[q.material])materials.add(m)})
    const ready=waitFor(materials)
    if(!ready())waiting.push({o,ready})
  }
}
const unready=[] // B1686: the same list each frame
// B1686: the cross-fade copies (fade-art.js faded) whose program the driver has not built yet. The first fade of each
// kind of material compiled its program in the frame (half a second seen); now the new copies of a frame are compiled
// together in the background, and an actor with a copy not ready is drawn whole until it is, a few frames.
const built=new WeakSet(),building=new WeakMap(),starts=[],newCopies=[]
const batch={traverse:fn=>{for(const o of newCopies)fn(o)},traverseVisible(){}}
function fadeReady(){
  if(isWebGPU(renderer))return
  for(let i=0;i<undo.length;i+=2){
    const copy=undo[i].material
    if(copy!==undo[i+1]&&!built.has(copy)&&!building.has(copy)){building.set(copy,null);newCopies.push(undo[i])}
  }
  if(newCopies.length){
    renderer.compile(batch,camera,scene)
    const from=performance.now()+quiet,late=from+2000
    for(const o of newCopies){const q=renderer.properties.get(o.material).currentProgram;building.set(o.material,()=>{const now=performance.now();return now>=from&&(!q?.program||now>=late||q.isReady())})}
    newCopies.length=0
  }
  for(let a=0;a<fading.length>>1;a++){
    const from=starts[a],to=a+1<fading.length>>1?starts[a+1]:undo.length
    let ok=true
    for(let i=from;i<to;i+=2){
      const copy=undo[i].material
      if(copy===undo[i+1]||built.has(copy))continue
      if(building.get(copy)()){built.add(copy);building.delete(copy)}else ok=false
    }
    if(!ok)for(let i=from;i<to;i+=2)undo[i].material=undo[i+1]
  }
}
// The cross-fade copies of the actors about now, made at the loading screen (precompile.js): every copy of a material
// shares one program whatever its share, so one copy of each is enough (alone: in the light in use only).
variant('fades',()=>{
  if(!town?.tiles)return null
  const u=[],each=isWebGPU(renderer)
  for(const t of town.tiles.values()){for(const r of t.walkers)fadeActor(r.actor,.5,u,each);for(const c of t.cars)fadeActor(c.actor,.5,u,each)}
  mark.visible=true;fadeActor(mark,.5,u,each);mark.visible=false
  if(!u.length)return null
  return ()=>restore(u)
},{alone:true})
// Draws the picture without the hidden actors' limbs, which are back in place right after it.
// B1982: what is left out of it may be made out beforehand, by plan() in the frame before (between.js): that only looks,
// but for the meshes in the mist and the joined ones, which it turns off and on. A plan for another camera's picture or
// from before a room is entered is taken back.
let planned=null
const sight={game:null,at:new T.Vector3(),turn:new T.Quaternion(),fov:0}
function unveil(){
  for(let i=0;i<misty.n;i++)misty.at[i].visible=true
  for(let i=0;i<quarters.n;i++)quarters.at[i].visible=true
  for(let i=0;i<joined.n;i++)joined.at[i].visible=false
}
export function plan(){
  if(planned){unveil();forget()}
  planned=null
  make()
  sight.game=w.game;sight.at.copy(camera.position);sight.turn.copy(camera.quaternion);sight.fov=camera.fov;planned=sight
}
const holds=q=>q&&q.game===w.game&&q.fov===camera.fov&&q.at.equals(camera.position)&&q.turn.equals(camera.quaternion)
// B1982: in the scene from the start, so the loading screen makes their programs with the rest (precompile.js current()).
// They came with the first picture, whose drawing then stood still until the driver had built them, 2 s on a computer.
function farOnes(){
  if(figures)return
  figures=standIns();umbrellas=farUmbrellas();cars=carStandIns()
  scene.add(figures.mesh,umbrellas.mesh,cars.mesh)
}
onSetup(farOnes)
function out(list){const {at}=list,all=list.n;list.begin();for(let i=0;i<all;i++){const o=at[i];if(o.visible){o.visible=false;list.push(o)}}}
// B2074: a room with no city round it. A luxury home (luxury.js) stands in the true one: there the city was drawn whole, with every person, car
// and window sill, wherever one looked.
const indoors=()=>!!w.game&&!(w.game.live?.()&&w.game.house?.()) // (live first, as in luxury.js: another room has a house of its own that is no function)
const rows=[hidden,kids,simple,misty,quarters,joined,put,woodlands]
function make(){
  hidden.begin();kids.begin();simple.begin();fading.length=counted=occluded=left=0
  farOnes()
  const {position:at,quaternion:turn}=camera
  // B1982: whether what stands still is chosen anew for this picture, with room to spare, or is as it was.
  const how=choose(!indoors()&&G.quality<2&&isWebGPU(renderer)&&spots.on,{x:at.x,y:at.y,z:at.z,qx:turn.x,qy:turn.y,qz:turn.z,qw:turn.w,fov:camera.fov,aspect:camera.aspect})
  if(how===2){
    // Out of the picture as they were. (One hidden by somebody else meanwhile is not ours to show again.)
    out(misty);out(quarters);for(let i=0;i<joined.n;i++)joined.at[i].visible=true
  }else{misty.begin();quarters.begin();joined.begin();put.begin();woodlands.begin();gone=dims=0}
  figures.clear();umbrellas.clear();cars.clear();walls.clear()
  if(!indoors()){
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    cullEffects(view)
    sun??=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
    // The light's box as it was drawn last, so a little larger than needed.
    light.setFromProjectionMatrix(m.multiplyMatrices(sun.shadow.camera.projectionMatrix,sun.shadow.camera.matrixWorldInverse))
    for(const side of light.planes)side.constant+=3+(how===1&&keep.way?.long||0)
    way.subVectors(sun.position,sun.target.position)
    const from=way.length()
    sunlit=nearBox(sun.target.position,way.divideScalar(from),from,sun.shadow.camera.far,isWebGPU(renderer),sunlit)
    const on=lead(keptFor(G.quality),step);mapAt.copy(sun.target.position);midway.copy(mapAt)
    if(on){mapAt.x+=on.x;mapAt.z+=on.z;midway.x+=on.x/2;midway.z+=on.z/2}
    figures.casts(sunlit,midway);cars.casts(farCarsCast(G.quality),sunlit,midway)
    camera.getWorldDirection(way)
    kitRange=kitView(camera.position,G.quality)
    // B1640: the far stand-ins come where they are small in this picture (lod-rules.js).
    // The trees' in 5 m steps, so a view widening with speed does not re-sort every wood each frame.
    tall=drawnRows();woodsNear=Math.round(range('tree',G.quality,tall,camera.fov)/5)*5
    crowd.far=0;pictures++;clock=performance.now()/1000
    walls.prepare(town.tiles,camera,way)
    const far=deepest[0]=scene.fog.far,petRange=range('animal',G.quality,tall,camera.fov)
    const spare=how===1?BEYOND:0,planes=spare?wideView.take(view,camera.position,keep.way):view
    if(how===2)rangeOn()
    const {x:sx,z:sz}=sun.target.position;let low=Infinity // B1982: the lowest thing a shadow there can fall on (shade-seen.js)
    for(const t of town.tiles.values()){
      if(how!==2)fogged(t,far,planes,spare)
      if(t.g&&Math.abs(t.x-sx)<350&&Math.abs(t.z-sz)<350){const s=sheets.get(t.g);low=s?Math.min(low,s.box.min.y):-Infinity}
      for(const rec of t.walkers){look(rec.actor,person);distant(rec)}
      for(const c of t.cars){const {actor,type}=c;look(actor,type==='Rig'||type==='Timber'?trailer:type==='Truck'?lorry:car);distantCar(c)}
      for(const {actor} of t.animals){look(actor,animal);distantPet(actor,petRange)}
    }
    shade.low=low-3
    comers(petRange)
    if(how!==2)join.draw(planes,quarters,joined)
    lookPeople(far)
  }
  for(const r of rows)r.end()
}
export function show(render){
  core.settle() // B2296: while all of them have their parts
  if(!holds(planned)){if(planned){unveil();forget()}make()}
  planned=null
  const unready=prepare()
  spots.turn++
  for(let i=0;i<hidden.n;i++){const actor=hidden.at[i];actor.children=none;if(actor.spot!==undefined&&!actor.userData.far)spots.gone[actor.spot]=spots.turn}
  for(let i=0;i<simple.n;i+=3){const o=simple.at[i];o.children=simple.at[i+2];o.matrixWorldNeedsUpdate=true;if(o.row>=0)core.standIn(o,o.children[0])}
  for(let i=0;i<fading.length;i+=2){starts[i>>1]=undo.length;fadeActor(fading[i],fading[i+1],undo,isWebGPU(renderer))}
  if(fading.length)fadeReady()
  for(const {o} of unready)o.visible=false
  for(let k=0;k<put.n;k++){
    const g=put.at[k];away.set(g,g.children);g.children=none
    // B1982: the list of the picture need not ask any of them (draw-list.js): in numbers, without fetching one.
    const s=sheets.get(g),seats=s.seats??=Int32Array.from(s.all,spotOf);for(let i=0;i<seats.length;i++)spots.gone[seats[i]]=spots.turn
  }
  for(let i=0;i<dims;i++)spots.gone[dim[i]]=-spots.turn // (in no map of the sun's either)
  for(let i=0;i<misty.n;i++){const o=misty.at[i];if(o.isInstancedMesh)spots.gone[spotOf(o)]=spots.turn}
  for(let i=0;i<quarters.n;i++){const s=spotOf(quarters.at[i]);spots.gone[s]=spots.lent[s]=spots.turn}
  if(!indoors())beginTiny(G.quality,camera,tall)
  try{render()}finally{
    keep.mode=0;endTiny();wholeScene() // B1982: also when the picture failed half-way
    spots.turn++ // they get their parts back: the walk is to look at them again
    for(const [g,list] of away)g.children=list
    away.clear()
    restore(undo)
    // Marked: what they get back has not followed them meanwhile (freeze.js step()).
    // B1674: not one off the map: it comes back somewhere else, which makes its matrices and its parts' anew by itself.
    for(let i=0;i<hidden.n;i++){const o=hidden.at[i];o.children=kids.at[i];if(!(o.position.y<BELOW))o.matrixWorldNeedsUpdate=true}
    for(let i=0;i<simple.n;i+=3){const o=simple.at[i];o.children=simple.at[i+1];o.matrixWorldNeedsUpdate=true}
    for(const {o} of unready)o.visible=true
    crowd.far=figures.mesh.count
    if(cut.open&&cut.rest)planned=sight;else unveil() // B1982: the rest of the picture goes by the same plan
  }
}
export const counts=()=>({all:counted,occluded,hidden:hidden.n,fogged:misty.n+dims,waiting:waiting.length,people:left,tiles:gone,joined:join.stats})
