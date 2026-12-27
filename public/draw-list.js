// B1982: what three.js looks through for a picture. It walks the whole scene each time (some 1900 things in the centre, of
// which 240 are in the picture), asking its frustum about every mesh, and walks past the seven hundred empty groups the
// tiles' merged meshes left. Here the scene is laid out in a flat list instead: each still thing that draws by itself
// (freeze.js: its matrix and its parents' are kept) and each group that moves, as one. For a picture the list is gone
// through once, each a ball against the camera's planes in plain numbers, and three.js is handed the ones left, in the
// same order, as the scene's children: it asks its own questions about those as ever, so the picture is the same.
// The list is handed over between the scene's onBeforeRender (its matrices are made by then) and the shadow maps
// (csm.js), which walk the real scene, so nothing but three.js's own search sees it.
// It is laid out anew when something changed its parent (freeze.js layout). What is put into a kept thing is only added to it, and the
// look at the whole scene for what else has changed is taken a part at a time, round every so many pictures: while tiles were built
// it was laid out for every fourth picture of a drive, in one go.
import {T} from './art.js'
import './measure.js' // before the measuring is watched below
import {G,camera as eye,canvas,onSetup,renderer,scene,testApi} from './game.js'
import {layout,walks,spots,spotOf,SEEN,KIDS,AWAY} from './freeze.js'
import {away,none} from './put-away.js'
import {isWebGPU} from './renderer-rules.js'
import {cut} from './slices.js'
import {again,room,asleep} from './draw-list-rules.js'
import {sized} from './tiny.js'
import {keep,ROOM,widen,parts,partOf,PARTS} from './keep-rules.js'
import {settled,note,sortOut,enter,forget} from './gathered.js'

const draws=o=>o.isMesh||o.isLine||o.isPoints
// what: 0 a still thing that draws, 1 always handed over, 2 a group (or thing) that moves, 3 still instances, whose ball changes
// with them. 4: a group that moves and draws nothing itself.
let all=[],what=[],parents=[],marks=[],inside=new Set() // inside: what is in the list
const sure=[], // sure: whether pick() has found this very thing in the picture (1), or a moving one with all its parts (2)
  reach=new WeakMap(),out=[]
// B1982: the balls of the still things in the world, four numbers each: some 1500, and only the few in the picture are looked
// at themselves. Measured anew when a kept thing may have another place in the world (freeze.js turned), a part of them in each
// picture in any case, and those of a shape whose own ball was.
let balls=new Float64Array(0),balled=-1,look=0
const measured=new Set()
const {computeBoundingSphere}=T.BufferGeometry.prototype
T.BufferGeometry.prototype.computeBoundingSphere=function(){measured.add(this);return computeBoundingSphere.call(this)}
const begun=new WeakSet()
const planes=new Float64Array(24),view=new T.Matrix4(),frustum=new T.Frustum()
export const stats={on:true,whole:true,spread:true,all:0,given:0,laid:0,balls:0,added:0,direct:0,rest:0,walked:0,handed:0}
let laid=-1,own=null,turn=0

function ballOf(o){
  if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere?.();return o.boundingSphere}
  const g=o.geometry
  if(g&&!g.boundingSphere)g.computeBoundingSphere()
  return g?g.boundingSphere:null
}
// One thing of the scene into a list; whether what hangs on it is to be looked at one by one.
function sort(c,to){
  const put=k=>{to.all.push(c);to.what.push(k);to.parents.push(c.parent);to.inside.add(c);return false}
  if(c.isLight)return put(1)
  if(c.matrixAutoUpdate)return put(c.geometry||c.isLOD?2:4)
  const kids=away.get(c)||c.children
  // With things hung on it three.js goes on to those by itself; a group's own order holds for all in it.
  if((draws(c)||c.isSprite)&&(kids.length||!c.frustumCulled||c.isSprite)||c.isLOD||c.isGroup&&c.renderOrder)return put(1)
  if(draws(c))return put(c.isInstancedMesh||c.isBatchedMesh?3:0)
  return kids.length>0
}
const list=()=>({all:[],what:[],parents:[],inside:new Set(),stack:[],looked:0})
function use(to){({all,what,parents,inside}=to);stir.length=sorted=0;known=[];layings++;for(const l of members)l.length=0;marks=[];seat=[];holder=[];holders=[];holderSpots=[];holderOf=new Map();balled=-1;stats.all=all.length;if(balls.length<all.length*4)balls=new Float64Array(all.length*5)}
let coming=null,size=3000 // the list that is being made for later, and how many things the last one looked at
function go(to,n){
  const {stack}=to
  while(n--&&stack.length){
    const c=stack.pop();to.looked++
    if(!c.parent||to.inside.has(c)||!sort(c,to))continue
    const kids=away.get(c)||c.children;for(let i=kids.length;i--;)stack.push(kids[i])
  }
  return !stack.length
}
function begin(){const to=list();for(let i=scene.children.length;i--;)to.stack.push(scene.children[i]);return to}
function lay(){
  const to=begin();go(to,Infinity);use(to);size=to.looked
  laid=layout.version;layout.added.length=0;coming=null;stats.laid++
}
// What was put into kept things since the last picture goes to the end of the list (three.js sorts by order, depth and number, not by
// who came first). false: it changes more than that: it hangs on something that is handed over whole, was here before or is a light.
function add(){
  const {added}=layout,to={all,what,parents,inside,stack:[],looked:0}
  for(const o of added){
    let q=o.parent
    if(!q)continue
    for(;q&&q!==scene;q=q.parent)if(q.matrixAutoUpdate||q.isSprite||q.isLOD||draws(q)||q.isGroup&&q.renderOrder)return false
    if(!q)continue
    let ok=true
    const seek=c=>{if(c.isLight||inside.has(c)){ok=false;return}if(c.matrixAutoUpdate)return;const kids=away.get(c)||c.children;for(let i=0;i<kids.length&&ok;i++)seek(kids[i])}
    // (One that moves is handed over whole, its lights with it.)
    seek(o);if(o.matrixAutoUpdate)o.traverse(c=>{if(c.isLight)ok=false})
    if(!ok)return false
    const n=all.length
    to.stack.push(o);go(to,Infinity)
    if(balls.length<all.length*4){const more=new Float64Array(all.length*5);more.set(balls);balls=more}
    for(let i=n;i<all.length;i++)if(what[i]===0){ballOf(all[i]);ballAt(i)}
    // Also into the one being made: it may have been past this place already.
    if(coming){coming.stack.push(o);go(coming,0)}
  }
  stats.added+=added.length;added.length=0;stats.all=all.length
  return true
}
// The farthest a part of a moving thing has been from its origin in metres; Infinity when that cannot be told.
function farthest(o,known){
  const e=o.matrixWorld.elements,x=e[12],y=e[13],z=e[14]
  let far=known
  const walk=q=>{
    if(q.isSprite||q.isLight||q.isInstancedMesh||q.isBatchedMesh||draws(q)&&!q.frustumCulled){far=Infinity;return}
    if(draws(q)){
      const s=ballOf(q)
      if(!s||!(s.radius>=0)){if(!s||s.radius!==-1)far=Infinity}
      else{
        const m=q.matrixWorld.elements,c=s.center
        const dx=m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12]-x,dy=m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13]-y,dz=m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14]-z
        const d=Math.sqrt(dx*dx+dy*dy+dz*dz)+s.radius*q.matrixWorld.getMaxScaleOnAxis()
        if(d>far)far=d
      }
    }
    for(let i=0;i<q.children.length&&far!==Infinity;i++)walk(q.children[i])
  }
  walk(o)
  return far
}
function ballAt(i){
  const o=all[i],s=ballOf(o),k=i*4
  if(!s){balls[k]=balls[k+1]=balls[k+2]=0;balls[k+3]=Infinity;return}
  const m=o.matrixWorld.elements,q=s.center
  balls[k]=m[0]*q.x+m[4]*q.y+m[8]*q.z+m[12];balls[k+1]=m[1]*q.x+m[5]*q.y+m[9]*q.z+m[13];balls[k+2]=m[2]*q.x+m[6]*q.y+m[10]*q.z+m[14]
  balls[k+3]=s.radius*Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]))
}
function ballsOf(){
  if(balled!==walks.turned){
    for(let i=0;i<all.length;i++)if(what[i]===0)ballAt(i)
    measured.clear();balled=walks.turned;stats.balls++
    return
  }
  if(measured.size){
    for(let i=0;i<all.length;i++)if(what[i]===0&&measured.has(all[i].geometry))ballAt(i)
    measured.clear()
  }
  for(let n=Math.ceil(all.length/16);n--;){if(++look>=all.length)look=0;if(what[look]===0)ballAt(look)}
}
const outside=(x,y,z,r)=>{
  for(let i=0;i<24;i+=4)if(planes[i]*x+planes[i+1]*y+planes[i+2]*z+planes[i+3]<-r)return true
  return false
}
// Whether all of the ball is in the picture.
const within=(x,y,z,r)=>{
  for(let i=0;i<24;i+=4)if(planes[i]*x+planes[i+1]*y+planes[i+2]*z+planes[i+3]<r)return false
  return true
}
// Still in the scene where it was, and shown.
function shown(o,parent){
  if(o.parent!==parent)return false
  for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
  return false
}
// B1982: of a moving thing its place in the table of the matrix walk (freeze.js spots), and which of its parents' it is: few hold them all,
// and those are asked once a picture whether they are shown.
let seat=[],holder=[],holders=[],holderSpots=[],open=new Int8Array(0),holderOf=new Map()
function seatAt(i){
  const p=parents[i];let h=holderOf.get(p);if(h===undefined){holderOf.set(p,h=holders.push(p)-1);holderSpots[h]=p?spotOf(p):-1}
  holder[i]=h;return seat[i]=spotOf(all[i])
}
// (Math.hypot makes an object of each number it is given.)
const long=(x,y,z)=>Math.sqrt(x*x+y*y+z*z)
// B1982: the standing things as they were chosen for some pictures, in parts (keep-rules.js). stir: which of the list may move or are
// always handed over; members: which stand, by part. Of a part's last choice: stood: what is in it, loose: of that what no recording is
// played for, dark: what was hidden, beside: instances that lay outside, filled: their numbers then.
const some=()=>Array.from({length:PARTS},()=>[]),stir=[],members=some(),stood=some(),loose=some(),dark=some(),beside=some(),filled=some()
const looseOf=new Int32Array(PARTS)
let sorted=0,layings=1,known=[]
// A standing thing as the choice remembers it, whatever becomes of the list.
function recordOf(i){return known[i]??={o:all[i],parent:parents[i],crowd:what[i]===3,spot:seat[i]}}
function sorting(){
  for(;sorted<all.length;sorted++){
    const i=sorted,k=what[i]
    if(k!==0&&k!==3){stir.push(i);continue}
    const o=all[i],b=o.geometry?.boundingSphere?.center,m=o.matrixWorld.elements,s=seat[i]??=spotOf(o)
    const p=spots.part[s]=b?partOf(m[0]*b.x+m[4]*b.y+m[8]*b.z+m[12],m[2]*b.x+m[6]*b.y+m[10]*b.z+m[14]):0
    members[p].push(i)
    if(spots.listed[s]<layings-1)keep.stale[p]=1 // it was not in the list before
    spots.listed[s]=layings
  }
}
// What of the parts' choices no longer holds: something was moved, changed, hidden, shown or filled anew.
function stirred(){
  const {stale}=keep
  if(turnedAt!==walks.turned||!renderer.bundles?.steady(stale))stale.fill(1)
  turnedAt=walks.turned
  for(let p=0;p<PARTS;p++){
    if(stale[p])continue
    const d=dark[p],b=beside[p],f=filled[p]
    for(let k=0;k<d.length;k++){const {o,parent}=d[k];if(o.visible&&!(o.isInstancedMesh&&!o.count)&&shown(o,parent)){stale[p]=1;break}}
    for(let k=0;k<b.length;k++)if(b[k].o.instanceMatrix?.version!==f[k]){stale[p]=1;break}
  }
}
let turnedAt=-1
const order=[] // the places in the list that are looked at in this picture
function ordering(camera){
  sorting();stirred()
  const {position:a,quaternion:q}=camera
  parts({x:a.x,y:a.y,z:a.z,qx:q.x,qy:q.y,qz:q.z,qw:q.w,fov:camera.fov,aspect:camera.aspect})
  let n=0
  for(let k=0;k<stir.length;k++)order[n++]=stir[k]
  for(let p=0;p<PARTS;p++)if(keep.fresh[p]){
    stood[p].length=dark[p].length=beside[p].length=filled[p].length=loose[p].length=0
    const l=members[p];for(let k=0;k<l.length;k++)order[n++]=l[k]
  }
  return n
}
// Of the parts that are kept: what is drawn by itself.
function strays(n){
  for(let p=0;p<PARTS;p++){
    if(keep.fresh[p])continue
    const l=loose[p]
    if(looseOf[p]!==keep.ids[p]){looseOf[p]=keep.ids[p];l.length=0;for(const r of stood[p])if(spots.settled[r.spot]!==keep.ids[p])l.push(r)}
    for(let k=0;k<l.length;k++){
      const {o,parent}=l[k]
      if(!o.visible||o.matrixAutoUpdate||o.isInstancedMesh&&!o.count||spots.gone[l[k].spot]===spots.turn||spots.gone[l[k].spot]===-spots.turn)continue
      if(ballIn(o)&&outside(at4[0],at4[1],at4[2],at4[3])||!shown(o,parent))continue
      out[n]=o;sure[n++]=1
    }
  }
  return n
}
// The ball of a standing thing where it stands, in at4; false: it is never left out.
const at4=new Float64Array(4)
function ballIn(o){
  const s=o.frustumCulled?ballOf(o):null
  if(!s)return false
  const m=o.matrixWorld.elements,q=s.center
  at4[3]=s.radius*Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]))
  at4[0]=m[0]*q.x+m[4]*q.y+m[8]*q.z+m[12];at4[1]=m[1]*q.x+m[5]*q.y+m[9]*q.z+m[13];at4[2]=m[2]*q.x+m[6]*q.y+m[10]*q.z+m[14]
  return true
}
// keeps: what stands still is chosen in parts, with room to spare for the pictures after this one.
function pick(camera,keeps=false){
  if(laid!==layout.version||layout.added.length&&!add())lay()
  if(go(coming??=begin(),Math.ceil(size/again))){size=coming.looked;use(coming);coming=null}
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<6;i++){const p=frustum.planes[i];planes[i*4]=p.normal.x;planes[i*4+1]=p.normal.y;planes[i*4+2]=p.normal.z;planes[i*4+3]=p.constant}
  ballsOf()
  const c=camera.matrixWorld.elements,most=keeps?ordering(camera):all.length
  stats.walked=most
  let n=0,lost;turn++ // (written over, not emptied: nearcast.js)
  if(open.length<holders.length+8)open=new Int8Array(holders.length*2+16)
  open.fill(0)
  for(let a=0;a<most;a++){
    const i=keeps?order[a]:a,k=what[i]
    if(k===0){const j=i*4,x=balls[j],y=balls[j+1],z=balls[j+2],r=balls[j+3];if(outside(x,y,z,keeps?widen(r,long(x-c[12],y-c[13],z-c[14])):r))continue}
    const s=spots.on&&(k===2||k===4)?seat[i]??seatAt(i):-1
    // Written by this picture's walk, and it hangs where it did: all that is asked below is in the table.
    if(s>=0&&spots.at[s]===spots.now&&spots.home[s]===holderSpots[holder[i]]&&(k===4||spots.is[s]&KIDS)){
      const is=spots.is[s],x=spots.x[s],y=spots.y[s],z=spots.z[s]
      if(!(is&SEEN))continue
      if(!(is&KIDS)){spots.laze(s,(is&AWAY)!==0&&asleep(long(x-c[12],y-c[13],z-c[14])));continue}
      let q=marks[i]??=reach.get(all[i])
      if(q&&q.far!==Infinity&&q.at!==turn%again){
        const out=q.far>=0&&outside(x,y,z,room(q.far))
        spots.sleep(s,out&&asleep(long(x-c[12],y-c[13],z-c[14])-room(q.far)))
        if(out)continue
      }
      const h=holder[i];if(!open[h])open[h]=shown(holders[h],holders[h].parent)?1:-1
      if(open[h]<0)continue
    }
    // Instances unseen.js has turned off for this picture (in the mist, in a joined mesh, in a square out of it).
    if(k===3&&(lost=spots.gone[seat[i]??=spotOf(all[i])],lost===spots.turn||lost===-spots.turn))continue
    const o=all[i]
    const p=keeps&&(k===0||k===3)?spots.part[seat[i]]:-1
    if(!o.visible){if(p>=0)dark[p].push(recordOf(i));continue}
    let how=k===0||k===3?1:0
    if(k===3){
      if(o.isInstancedMesh&&!o.count){if(p>=0)dark[p].push(recordOf(i));continue}
      if(ballIn(o)){
        const [x,y,z,r]=at4
        if(outside(x,y,z,p>=0?widen(r,long(x-c[12],y-c[13],z-c[14])):r)){if(p>=0&&o.isInstancedMesh){beside[p].push(recordOf(i));filled[p].push(o.instanceMatrix.version)}continue}
      }
    }else if(k===2||k===4){
      // An actor unseen.js has put away for this picture has nothing to draw.
      const m=o.matrixWorld.elements
      if(!o.children.length&&(k===4||!draws(o)&&!o.isSprite)){spots.laze(s<0?spotOf(o):s,o.children===none&&asleep(long(m[12]-c[12],m[13]-c[13],m[14]-c[14])));continue}
      let q=marks[i]??=reach.get(o)
      // Measured when first seen, and again now and then: it keeps the farthest it has been.
      if(!q)reach.set(o,marks[i]=q={far:farthest(o,-1),at:turn%again})
      else if(q.at===turn%again&&q.far!==Infinity)q.far=farthest(o,q.far)
      if(q.far!==Infinity&&q.far>=0){
        const r=room(q.far),x=m[12],y=m[13],z=m[14],off=outside(x,y,z,r)
        spots.sleep(s<0?spotOf(o):s,off&&asleep(long(x-c[12],y-c[13],z-c[14])-r))
        if(off)continue
        if(stats.whole&&within(x,y,z,r))how=2
      }else spots.sleep(s<0?spotOf(o):s,false)
    }
    if(shown(o,parents[i])){
      // (What is seen through is in no recording: with room to spare it would only be drawn in vain.)
      if(p<0||!o.material?.transparent||!ballIn(o)||!outside(at4[0],at4[1],at4[2],at4[3])){out[n]=o;sure[n++]=how}
      if(p>=0){stood[p].push(recordOf(i));spots.still[seat[i]]=keep.ids[p]}
    }
    else if(p>=0)dark[p].push(recordOf(i))
  }
  if(keeps)n=strays(n)
  if(out.length!==n)out.length=n
  if(sure.length!==n)sure.length=n
  stats.given=n
  return out
}
// B1674: three.js's search below one thing, by its own rules, for what the game has.
const middle=new T.Vector4()
// B1982: and past a branch in which nothing draws (a figure's joints: gathered.js barren). seen: 1 it, 2 with all its parts
// is known to be in the picture. Says whether anything in it draws or may do so.
function hand(o,camera,order,to,clip,seen=0){
  if(o.barren)return false
  if(!o.visible)return true
  const kids=o.children
  let some=kids===none||!!(o.isLight||o.isSprite||o.isLOD)||draws(o)
  if(o.layers.test(camera.layers)){
    if(o.isGroup)order=o.renderOrder
    else if(o.isLight)to.pushLight(o)
    else if(o.isSprite){
      if(!o.frustumCulled||frustum.intersectsSprite(o)){
        middle.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view)
        if(o.material.visible)to.push(o,o.geometry,o.material,order,middle.z,null,clip)
      }
    }else if(draws(o)&&(seen||!o.frustumCulled||frustum.intersectsObject(o))){
      const {geometry,material}=o
      const c=ballOf(o)?.center??middle.set(0,0,0),m=o.matrixWorld.elements,v=view.elements
      const deep=v[2]*(m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12])+v[6]*(m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13])+v[10]*(m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14])+v[14]
      if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,order,deep,g,clip)}
      else if(material.visible)to.push(o,geometry,material,order,deep,null,clip)
    }
  }
  for(let i=0;i<kids.length;i++)if(hand(kids[i],camera,order,to,clip,seen===2?2:0))some=true
  if(!some&&stats.whole&&o!==scene&&o.parent?.isObject3D)o.barren=true
  return some
}
// The same for a map of the sun's: only what casts, and in no order (a map has only the nearest depth).
function throws(o,camera,to,clip){
  if(!o.visible)return
  if(o.castShadow&&draws(o)&&o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o))){
    const {geometry,material}=o
    if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,0,0,g,clip)}
    else if(material.visible)to.push(o,geometry,material,0,0,null,clip)
  }
  const kids=o.children
  for(let i=0;i<kids.length;i++)throws(kids[i],camera,to,clip)
}
// B1982: only what lights the city, for the piece of a picture that draws the shadows (slices.js).
function lights(){
  if(laid!==layout.version||layout.added.length&&!add())lay()
  out.length=0
  for(let i=0;i<all.length;i++)if(all[i].isLight&&all[i].visible&&shown(all[i],parents[i]))out.push(all[i])
  return out
}
// B1982: WebGL: the things handed over, in two: those three.js's list of the picture takes as they are (ready, put in when
// it begins the list), and those it is to search through itself (gathered.js). found: of what pick() gave, the still things
// it found in the picture itself, also for the later pieces of a picture (slices.js).
const ready=[],rest=[],found=new Set(),direct=o=>{ready.push(o)}
function spread(list,camera){
  ready.length=rest.length=0
  if(!stats.spread||sized())return list
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<list.length;i++){
    const o=list[i]
    if(o.matrixAutoUpdate)sortOut(o,frustum,camera,direct,rest)
    else if(!draws(o)||o.children.length)rest.push(o)
    else if(o.layers.test(camera.layers)){
      if(settled(o)&&(found.has(o)||!o.frustumCulled||frustum.intersectsObject(o)))ready.push(o)
      else if(!o.frustumCulled||frustum.intersectsObject(o)){note(o);rest.push(o)}
    }
  }
  stats.direct=ready.length;stats.rest=rest.length
  return rest
}
// The scene as it is, for whatever comes after three.js's search.
export function whole(){if(own){scene.children=own;own=null}}
onSetup(()=>{
  if(!scene.onBeforeRender)return
  if(isWebGPU(renderer)){
    // B1674: here three.js's search is a method, so it is given the list itself and the scene is left as it is. The sun's maps
    // are drawn from scenes of their own (webgpu-shadows.js) before it.
    const search=renderer._projectObject
    if(!search)return
    renderer._projectObject=function(o,camera,order,to,clip){
      if(!stats.on||camera.isArrayCamera||o!==scene&&!o.isShadowStage){if(o===scene){keep.now=0;keep.stale.fill(1)}return search.call(this,o,camera,order,to,clip)}
      if(o!==scene){
        frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
        if(keep.cast?.anew)for(const p of frustum.planes)p.constant+=ROOM
        for(let i=0;i<o.children.length;i++)throws(o.children[i],camera,to,clip)
        if(keep.cast&&!keep.cast.anew&&!to.opaque.length)renderer.bundles.one(to,keep.cast)
        return
      }
      // The picture itself, once: another camera's (a mirror, a photo) goes its own way, and all is chosen anew after it.
      const keeps=camera===eye&&!sized()&&keep.mode>0&&!scene.overrideMaterial&&!!renderer.bundles?.on
      keep.now=keeps?1:0;if(!keeps)keep.stale.fill(1)
      const list=pick(camera,keeps),size=sized()
      keep.mode=0;stats.handed=list.length
      for(let i=0;i<list.length;i++)hand(list[i],camera,0,to,clip,size?0:sure[i])
      // three.js passes over an empty list, and the recordings with it: then one of them is drawn by itself as well.
      if(keeps&&!to.opaque.length)renderer.bundles.one(to)
    }
    keep.part=o=>spots.part[o.spot]
    keep.stands=o=>o.spot!==undefined&&spots.still[o.spot]===keep.ids[spots.part[o.spot]]
    keep.settle=o=>{spots.settled[o.spot]=keep.ids[spots.part[o.spot]]}
    renderer.standing?.(scene,keep) // webgpu-bundles.js
    return
  }
  scene.onBeforeRender=(r,s,camera)=>{
    whole()
    if(!stats.on||r!==renderer||camera.isArrayCamera)return
    const picking=!(cut.open&&(cut.shading||cut.rest&&!cut.fresh))
    const list=cut.open&&cut.shading?lights():cut.open&&cut.rest&&!cut.fresh?cut.given:pick(camera)
    if(cut.open&&!cut.shading&&(!cut.rest||cut.fresh))cut.given=list.slice()
    if(picking){found.clear();for(let i=0;i<list.length;i++)if(sure[i]===1)found.add(list[i])}
    own=scene.children;scene.children=cut.open&&cut.shading?list:spread(list,camera)
  }
  canvas?.addEventListener?.('webglcontextrestored',forget)
  const {renderLists}=renderer,get=renderLists?.get
  if(get)renderLists.get=function(root,depth){
    const list=get.call(this,root,depth)
    if(root===scene&&!begun.has(list)){
      begun.add(list)
      const init=list.init
      // three.js empties the list just before it searches the scene.
      list.init=function(){init.call(this);for(let i=0;i<ready.length;i++)enter(ready[i],list,view.elements);ready.length=0}
    }
    return list
  }
})
testApi({drawList:stats})
