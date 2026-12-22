// B1385: the traffic covers nine tiles, but most of its walkers, cars and animals are behind the camera or deep
// in the fog. They keep their routes, yet their limbs are neither posed nor drawn until they can be seen.
// An actor stays in if it, or its shadow, could show up in the picture.
import {blockers} from './occlusion.js'
import {T} from './art.js'
import {fadeSample} from './grove.js'
import {tileJoin} from './tile-join.js'
import {hold} from './freeze.js'
import {cullEffects} from './effect-view.js'
import {standIns} from './throng-art.js'
import {share as walkerShare} from './throng-rules.js'
import {crowd} from './throng.js'
import {farUmbrellas} from './weather-npc.js' // B1198
import {standIns as carStandIns} from './far-cars.js'
import {stands,share as carShare} from './far-cars-rules.js'
import {fadeActor,restore} from './fade-art.js'
import {camera,renderer,scene,town,w,onSetup,G} from './game.js'
import {kitView} from './facade-kits.js'
import {range,simpler} from './lod-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {variant,quiet} from './precompile.js'
import {meet} from './precompile-rules.js'
import {people} from './person-art.js'
import {wholeOf} from './animals.js'
import {withFirst,rehearsed,soon,drawn} from './first-draw.js'
import {AHEAD} from './first-draw-rules.js'

const view=new T.Frustum(),light=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere(),way=new T.Vector3(),none=[]
// Room around an actor: how far its parts reach from the middle, and how high that is above its feet.
const person=[2.4,1],car=[5,1.2],animal=[1.6,.4]
const hidden=[],kids=[],simple=[],misty=[],quarters=[],joined=[],fading=[],undo=[]
const walls=blockers(),lorry=[6,1.7],trailer=[16,2]
let counted=0,occluded=0,sun=null,figures=null,umbrellas=null,cars=null
function look(actor,room,far){
  const r=room[0],h=room[1],{x,y,z}=actor.position;ball.center.set(x,y+h,z);ball.radius=r
  const deep=(x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z-r>far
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
function lookPeople(far){
  for(const ref of people){
    const o=ref.deref()
    if(!o){people.delete(ref);continue}
    if(o.userData.unseen!==undefined||o.children===none)continue
    let top=o,shown=o.visible
    while(top.parent){top=top.parent;if(!top.visible)shown=false}
    // Not in the scene (yet): nothing to do. The first picture in it places the figure.
    if(top!==scene)continue
    if(!placed.has(o)){placed.add(o);continue}
    if(shown){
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
const off=q=>{const x=q.x-camera.position.x,y=q.y-camera.position.y,z=q.z-camera.position.z;return Math.sqrt(x*x+y*y+z*z)}
// B1475: a street walker seen far off is drawn as a plain figure among all the others (throng-art.js) and its own
// limbs are neither posed nor drawn. Not one on wheels, in uniform or in a conversation (talk.js).
// B1732: its own model is sent to the graphics card ahead, a few a frame (first-draw.js), and the plain figure stands in
// until it is there; behind the loading screen (town.rushing) it is simply drawn.
function distant(rec){
  const a=rec.actor,u=a.userData,alone=rec.mount||rec.officer||rec.talking
  let cold=false
  if(a.visible){
    const d=off(a.position),skin=d<AHEAD?rec.skin??=a.children.find(o=>o.userData.walker):null
    if(skin&&!rehearsed(skin)){
      if(!u.unseen&&(alone||town.rushing))drawn(skin)
      else{soon(skin,!u.unseen);cold=true}
    }
  }
  if(u.unseen||!a.visible||alone){u.far=false;return}
  if(swapIn(a,cold?1:walkerShare(off(a.position),G.quality,tall,camera.fov),a,figures))umbrellas.add(rec)
}
// B1543: a traffic car seen far off is one stand-in among all the others (far-cars.js); its own model is not drawn.
function distantCar(car){
  const a=car.actor,u=a.userData
  if(u.unseen||!a.visible||!stands(car)){u.far=false;return}
  swapIn(a,carShare(off(a.position),G.quality,tall,camera.fov),car,cars)
}
// B1704: an animal seen from afar is drawn in one piece (animals.js wholeOf) instead of its six to ten. One that rests
// sits or lies in a pose of its own and keeps its pieces.
function distantPet(a,at){
  const u=a.userData
  if(u.unseen||!a.visible||Math.abs(a.rotation.x)>.02){u.far=false;return}
  const whole=wholeOf(a)
  u.far=!!whole&&simpler(off(a.position),u.far,at,.08)
  if(u.far)simple.push(a,a.children,whole)
}
// The standing things of a tile come in squares (art.js batch(), grove.js). What lies wholly in the thick of the fog
// has the colour of the fog anyway. Houses and roads stay: they can stand out against the sky.
// B960: the walls' 3D parts (facade-kits.js) only within their range of the camera.
let kitRange=Infinity,tall=0,woodsNear=95
// B1708: the standing cars and the far trees of all the tiles, a draw a shape.
const join=tileJoin()
function fogged(t,far,low){
  if(!t.g?.visible)return
  for(const o of t.g.children){
    if(!o.isInstancedMesh||!o.visible)continue
    if(!o.boundingSphere)o.computeBoundingSphere()
    const {center,radius}=o.boundingSphere,{x,y,z}=center
    if(o.userData.facadeKit&&off(center)-radius>kitRange){o.visible=false;misty.push(o);continue}
    if((x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z-radius>far){o.visible=false;misty.push(o)}
    else o.userData.treeRange?.(sun.target.position,low,camera.fov<55,woodsNear)
    const {join:shape,treeRange,distant}=o.userData
    if(shape&&(!treeRange||distant))join.offer(treeRange?'trees':'cars',shape,o)
  }
}
// The first time a new kind of surface is drawn, the graphics driver has to translate its program, and the whole
// game used to wait for that up to a third of a second. Now it does so in the background: whatever joins the scene
// is left out of the picture until it is ready, usually a few frames.
// B1732: how long at most: it was 2 s, and a driver busy longer than that then stopped the whole game for the rest.
const patience=12000
export function warm(...groups){
  // B1673: under WebGPU nothing waits yet. r182's compileAsync() races the frame's own render of the same object (a
  // pipeline still being made is drawn as undefined, the frame throws), so row 4 of docs/webgpu-migration.md decides.
  if(isWebGPU(renderer))return ()=>true
  const made=()=>renderer.info?.programs?.length||0,before=made(),materials=groups.flatMap(g=>[...renderer.compile(g,camera,scene)]),late=performance.now()+patience
  // B1732: a program just made is not asked for at once (precompile.js quiet): the first ask waited until the graphics
  // process had translated it, up to seconds.
  const from=made()>before?performance.now()+quiet:0,one=[]
  return ()=>{
    const now=performance.now()
    if(now<from)return false
    while(materials.length){
      const program=renderer.properties.get(materials.at(-1)).currentProgram
      // A discarded tile may have released the underlying WebGL program.
      // Three clears .program on destroy, but isReady still closes over it.
      if(program?.program&&performance.now()<late){
        if(performance.now()-now>4||!program.isReady())return false
        one[0]=program;meet(one) // what its first draw would ask the driver for
      }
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
      const q=m&&renderer.properties.get(m).currentProgram
      if(q?.program&&!q.isReady())programs.push(q)
    }
    if(programs.length)waiting.push({o,ready:()=>performance.now()>=late||programs.every(q=>!q.program||q.isReady())})
  })
}
const fresh=[],waiting=[]
let outside=null,started=false,back=false
onSetup(()=>{
  const add=e=>fresh.push(e.child)
  // B1708: shown only while the picture is drawn: neither waited for (prepare()) nor seen through (see-through.js).
  join.group.userData.building=true;hold(join.group);town.root.add(join.group)
  scene.addEventListener('childadded',add);outside=town.root;outside.addEventListener('childadded',add)
  w.events.addEventListener('exit',()=>{back=true})
  // B1732: the stand-ins from the start, so the programs of the states made at the loading screen (precompile.js) are
  // theirs too, and each drawn once before it is needed.
  figures=standIns();umbrellas=farUmbrellas();cars=carStandIns()
  scene.add(fadeSample())
  for(const {mesh} of [figures,umbrellas,cars]){scene.add(mesh);mesh.traverse(o=>{if(o.isMesh)soon(o)})}
})
function prepare(){
  // Also what exists from the start but is seen much later, such as the flag on Pikk Hermann.
  if(!started){started=true;warm(scene)}
  if(back&&!w.game){back=false;rewarm()}
  for(const o of fresh.splice(0))if(o.parent&&!o.userData.building){const ready=warm(o);if(!ready())waiting.push({o,ready})}
  for(let i=waiting.length;i--;)if(!waiting[i].o.parent||waiting[i].ready())waiting.splice(i,1)
  unready.length=0
  for(const q of waiting)if(q.o.visible)unready.push(q)
  return unready
}
const unready=[] // B1686: the same list each frame
// B1686: the cross-fade copies (fade-art.js faded) whose program the driver has not built yet. The first fade of each
// kind of material compiled its program in the frame (half a second seen); now the new copies of a frame are compiled
// together in the background, and an actor with a copy not ready is drawn whole until it is, a few frames.
// B1732: by the kind of mesh too: a walker (skinned) and a car may wear the same copy, with a program each.
let built,building,lit=0
const kindOf=o=>o.isSkinnedMesh?1:o.isInstancedMesh?2:0
const starts=[],newCopies=[]
// Each one's program is read as soon as it is made: the next kind of mesh in the same copy replaces it there.
const newPrograms=[],batch={traverse:fn=>{for(const o of newCopies){fn(o);newPrograms.push(renderer.properties.get(o.material).currentProgram)}},traverseVisible(){}}
function fadeReady(){
  if(isWebGPU(renderer))return
  // B1732: other lights (skylight.js its tier, lamps.js without its beam) want other programs: nothing is ready again.
  const now=(scene.children.some(o=>o.isSpotLight)?1:2)+(scene.environment?4:0)
  if(now!==lit){lit=now;built=[0,1,2].map(()=>new WeakSet());building=built.map(()=>new WeakMap())}
  for(let i=0;i<undo.length;i+=2){
    const copy=undo[i].material,k=kindOf(undo[i])
    if(copy!==undo[i+1]&&!built[k].has(copy)&&!building[k].has(copy)){building[k].set(copy,null);newCopies.push(undo[i])}
  }
  if(newCopies.length){
    renderer.compile(batch,camera,scene)
    const from=performance.now()+quiet,late=from+2000
    for(const o of newCopies){const q=newPrograms.shift();building[kindOf(o)].set(o.material,()=>{const now=performance.now();return now>=from&&(!q?.program||now>=late||q.isReady())})}
    newCopies.length=0
  }
  for(let a=0;a<fading.length>>1;a++){
    const from=starts[a],to=a+1<fading.length>>1?starts[a+1]:undo.length
    let ok=true
    for(let i=from;i<to;i+=2){
      const copy=undo[i].material,k=kindOf(undo[i])
      if(copy===undo[i+1]||built[k].has(copy))continue
      if(building[k].get(copy)()){built[k].add(copy);building[k].delete(copy)}else ok=false
    }
    if(!ok)for(let i=from;i<to;i+=2)undo[i].material=undo[i+1]
  }
}
// The cross-fade copies of the actors about now, made at the loading screen (precompile.js): every copy of a material
// shares one program whatever its share, so one copy of each is enough (alone: in the light in use only).
variant('fades',()=>{
  if(!town?.tiles)return null
  const u=[]
  for(const t of town.tiles.values()){for(const r of t.walkers)fadeActor(r.actor,.5,u);for(const c of t.cars)fadeActor(c.actor,.5,u)}
  if(!u.length)return null
  return ()=>restore(u)
},{alone:true})
// Draws the picture without the hidden actors' limbs, which are back in place right after it.
export function show(render,low=false){
  hidden.length=kids.length=simple.length=misty.length=quarters.length=joined.length=fading.length=counted=occluded=left=0
  figures.clear();umbrellas.clear();cars.clear()
  if(!w.game){
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    cullEffects(view)
    sun??=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
    // The light's box as it was drawn last, so a little larger than needed.
    light.setFromProjectionMatrix(m.multiplyMatrices(sun.shadow.camera.projectionMatrix,sun.shadow.camera.matrixWorldInverse))
    for(const side of light.planes)side.constant+=3
    camera.getWorldDirection(way)
    kitRange=kitView(camera.position,G.quality)
    // B1640: the far stand-ins come where they are small in this picture (lod-rules.js).
    // The trees' in 5 m steps, so a view widening with speed does not re-sort every wood each frame.
    tall=renderer.domElement.height;woodsNear=Math.round(range('tree',G.quality,tall,camera.fov)/5)*5
    crowd.far=0
    walls.prepare(town.tiles,camera,way)
    const far=scene.fog.far,petRange=range('animal',G.quality,tall,camera.fov)
    for(const t of town.tiles.values()){
      fogged(t,far,low)
      for(const rec of t.walkers){look(rec.actor,person,far);distant(rec)}
      for(const c of t.cars){const {actor,type}=c;look(actor,type==='Rig'||type==='Timber'?trailer:type==='Truck'?lorry:car,far);distantCar(c)}
      for(const {actor} of t.animals){look(actor,animal,far);distantPet(actor,petRange)}
    }
    join.draw(view,quarters,joined)
    lookPeople(far)
  }
  const unready=prepare()
  for(const actor of hidden)actor.children=none
  for(let i=0;i<simple.length;i+=3)simple[i].children=simple[i+2]
  for(let i=0;i<fading.length;i+=2){starts[i>>1]=undo.length;fadeActor(fading[i],fading[i+1],undo)}
  if(fading.length)fadeReady()
  for(const {o} of unready)o.visible=false
  try{withFirst(render,view)}finally{
    restore(undo)
    for(let i=0;i<hidden.length;i++)hidden[i].children=kids[i]
    for(let i=0;i<simple.length;i+=3)simple[i].children=simple[i+1]
    for(const {o} of unready)o.visible=true
    crowd.far=figures.mesh.count
    for(const o of misty)o.visible=true
    for(const o of quarters)o.visible=true
    for(const o of joined)o.visible=false
  }
}
export const counts=()=>({all:counted,occluded,hidden:hidden.length,fogged:misty.length,waiting:waiting.length,people:left,joined:join.stats})
