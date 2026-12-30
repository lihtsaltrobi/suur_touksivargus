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
import {Row} from './rows.js'
import {again,room,asleep} from './draw-list-rules.js'
import {sized} from './tiny.js'
import {keep,ROOM,widen,parts,partOf,PARTS,push,farthest as reaches} from './keep-rules.js'
import {settled,note,sortOut,enter,forget,natureOf,LIGHT,SPRITE,LOD,DRAWS,GROUP} from './gathered.js'
import {boxOutside,stats as boxes} from './boxes.js'
import {begin as gather,take as piece,end as gathered,stats as loosePieces} from './loose-pieces.js'
import {before as houses} from './occlusion.js'

const draws=o=>o.isMesh||o.isLine||o.isPoints
// what: 0 a still thing that draws, 1 always handed over, 2 a group (or thing) that moves, 3 still instances, whose ball changes
// with them. 4: a group that moves and draws nothing itself.
const marks=[]
let all=[],what=[],parents=[]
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
const planes=new Float64Array(24),near=planes,wide=new Float64Array(24),view=new T.Matrix4(),frustum=new T.Frustum()
export const stats={on:true,whole:true,spread:true,all:0,given:0,veils:true,veiled:0,laid:0,balls:0,added:0,rested:0,direct:0,rest:0,walked:0,handed:0}
let laid=-1,own=null,turn=0

function ballOf(o){
  if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere?.();return o.boundingSphere}
  const g=o.geometry
  if(g&&!g.boundingSphere)g.computeBoundingSphere()
  return g?g.boundingSphere:null
}
// B1982: a list is laid out for every 32nd picture: its arrays are written over by turns, not made anew (n: how many are in it). in: which are
// in it, by their place in the table (freeze.js spots): those with this list's own number.
let laying=0
const lists=[],listNew=()=>({all:[],what:[],parents:[],n:0,in:new Int32Array(spots.is.length),id:0,stack:[],looked:0})
function list(){const to=lists.pop()??listNew();to.id=++laying;to.n=to.looked=to.stack.length=0;return to}
let current=list()
const holds=(to,c)=>c.spot!==undefined&&to.in[c.spot]===to.id
function put(to,c,k){
  const n=to.n++,s=spotOf(c)
  to.all[n]=c;to.what[n]=k;to.parents[n]=c.parent
  if(s>=to.in.length){const more=new Int32Array(spots.is.length);more.set(to.in);to.in=more}
  to.in[s]=to.id
  return false
}
const blank=(a,n)=>{if(a.length>n)a.length=n;a.fill(undefined);while(a.length<n)a.push(undefined)}
// One thing of the scene into a list; whether what hangs on it is to be looked at one by one.
function sort(c,to){
  if(c.isLight)return put(to,c,1)
  if(c.matrixAutoUpdate)return put(to,c,c.geometry||c.isLOD?2:4)
  const kids=away.get(c)||c.children
  // With things hung on it three.js goes on to those by itself; a group's own order holds for all in it.
  if((draws(c)||c.isSprite)&&(kids.length||!c.frustumCulled||c.isSprite)||c.isLOD||c.isGroup&&c.renderOrder)return put(to,c,1)
  if(draws(c))return put(to,c,c.isInstancedMesh||c.isBatchedMesh?3:0)
  return kids.length>0
}
function use(to){
  lists.push(current);current=to;({all,what,parents}=to);const {n}=to
  if(all.length>n)all.length=what.length=parents.length=n
  blank(marks,n);blank(known,n)
  if(seat.length<n){seat=new Int32Array(n+n/4|0);holder=new Int32Array(seat.length)}
  seat.fill(-1);holder.fill(-1)
  stir.length=sorted=0;layings++;for(const l of members)l.length=0;holders.length=holderSpots.length=0;holderOf.clear();balled=-1;stats.all=all.length;if(balls.length<all.length*4)balls=new Float64Array(all.length*5)}
let coming=null,size=3000 // the list that is being made for later, and how many things the last one looked at
function go(to,n){
  const {stack}=to
  while(n--&&stack.length){
    const c=stack.pop();to.looked++
    if(!c.parent||holds(to,c)||!sort(c,to))continue
    const kids=away.get(c)||c.children;for(let i=kids.length;i--;)stack.push(kids[i])
  }
  return !stack.length
}
function begin(){const to=list();for(let i=scene.children.length;i--;)to.stack.push(scene.children[i]);return to}
function lay(){
  const to=begin();go(to,Infinity);use(to);size=to.looked
  laid=layout.version;layout.added.length=0;if(coming){lists.push(coming);coming=null}stats.laid++
}
// Goes on to what is on the stack, for the list in use.
function more(to){
  const n=all.length
  go(to,Infinity)
  if(balls.length<all.length*4){const more=new Float64Array(all.length*5);more.set(balls);balls=more}
  for(let i=n;i<all.length;i++)if(what[i]===0){ballOf(all[i]);ballAt(i)}
}
// B1982: a tile comes into the scene empty and free to move, is filled over many pictures and kept (freeze.js) last of all. In the list it
// was one thing that moves: all in it was handed over whole and drawn as movers are, until the list was next laid out, up to 64 pictures
// later. From the first picture that shows it its things are listed one by one (layout.kept: those that are not shown yet).
const GONE=5
function settleDown(){
  const {kept}=layout;let n=0
  for(const o of kept){
    if(!o.parent||o.matrixAutoUpdate||o.renderOrder)continue
    if(!shown(o,o.parent)){kept[n++]=o;continue}
    const kids=away.get(o)||o.children
    for(const to of [current,coming]){
      const i=to&&holds(to,o)?to.all.indexOf(o):-1;if(i<0||to.what[i]!==4)continue
      to.what[i]=GONE;for(let k=kids.length;k--;)to.stack.push(kids[k])
      if(to===current){more(to);stats.rested++}
    }
  }
  kept.length=n;stats.all=all.length
}
// What was put into kept things since the last picture goes to the end of the list (three.js sorts by order, depth and number, not by
// who came first). false: it changes more than that: it hangs on something that is handed over whole, was here before or is a light.
function add(){
  const {added}=layout,to=current
  for(const o of added){
    let q=o.parent
    if(!q)continue
    for(;q&&q!==scene;q=q.parent)if(q.matrixAutoUpdate||q.isSprite||q.isLOD||draws(q)||q.isGroup&&q.renderOrder)return false
    if(!q)continue
    let ok=true
    const seek=c=>{if(c.isLight||holds(to,c)){ok=false;return}if(c.matrixAutoUpdate)return;const kids=away.get(c)||c.children;for(let i=0;i<kids.length&&ok;i++)seek(kids[i])}
    // (One that moves is handed over whole, its lights with it.)
    seek(o);if(o.matrixAutoUpdate)o.traverse(c=>{if(c.isLight)ok=false})
    if(!ok)return false
    to.stack.push(o);more(to)
    // Also into the one being made: it may have been past this place already.
    if(coming){coming.stack.push(o);go(coming,0)}
  }
  stats.added+=added.length;added.length=0;stats.all=all.length
  return true
}
// The farthest a part of a moving thing has been from its origin in metres; Infinity when that cannot be told.
const from=new Float64Array(4) // its origin, and the farthest so far
let over=false // whether some part of it is drawn over what stands before it
const onTop=m=>Array.isArray(m)?m.some(onTop):m?.depthTest===false||m?.depthFunc!==undefined&&m.depthFunc!==T.LessEqualDepth
function farthest(o,known){
  const e=o.matrixWorld.elements
  from[0]=e[12];from[1]=e[13];from[2]=e[14];from[3]=known
  reaching(o)
  return from[3]
}
function reaching(q){
  if(q.material&&onTop(q.material))over=true
  if(q.isSprite&&q.frustumCulled&&q.material.sizeAttenuation){
    const dx=at4[0],dy=at4[1],dz=at4[2],r=at4[3];cardIn(q)
    const d=Math.sqrt((at4[0]-from[0])**2+(at4[1]-from[1])**2+(at4[2]-from[2])**2)+at4[3];if(d>from[3])from[3]=d
    at4[0]=dx;at4[1]=dy;at4[2]=dz;at4[3]=r
  }else if(q.isSprite||q.isLight||q.isInstancedMesh||q.isBatchedMesh||draws(q)&&!q.frustumCulled){from[3]=Infinity;return}
  if(draws(q)){
    const s=ballOf(q)
    if(!s||!(s.radius>=0)){if(!s||s.radius!==-1)from[3]=Infinity}
    else{
      const m=q.matrixWorld.elements,c=s.center
      const dx=m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12]-from[0],dy=m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13]-from[1],dz=m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14]-from[2]
      const d=Math.sqrt(dx*dx+dy*dy+dz*dz)+s.radius*q.matrixWorld.getMaxScaleOnAxis()
      if(d>from[3])from[3]=d
    }
  }
  for(let i=0;i<q.children.length&&from[3]!==Infinity;i++)reaching(q.children[i])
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
// B1982: the ball asked about is put into at4, not handed over: a number handed to a function that the browser does not build into the asking one is
// an object of its own, some 2000 a picture.
const at4=new Float64Array(4),eye3=new Float64Array(3)
const outside=(planes=near)=>{
  const x=at4[0],y=at4[1],z=at4[2],r=at4[3]
  for(let i=0;i<24;i+=4)if(planes[i]*x+planes[i+1]*y+planes[i+2]*z+planes[i+3]<-r)return true
  return false
}
// Whether all of the ball is in the picture.
const within=(planes=near)=>{
  const x=at4[0],y=at4[1],z=at4[2],r=at4[3]
  for(let i=0;i<24;i+=4)if(planes[i]*x+planes[i+1]*y+planes[i+2]*z+planes[i+3]<r)return false
  return true
}
// B1982: whether a house stands before all of the ball (occlusion.js): of what is seen through two thirds were hidden so, and each drawn.
let veiled=false
const behind=()=>veiled&&at4[3]<FAT&&houses.veils(at4,eye3)&&++stats.veiled>0
const FAT=12 // m: no wall hides more
// A name over a door or a head that turns to the camera: how far round its middle it reaches.
function cardIn(o){const m=o.matrixWorld.elements;at4[0]=m[12];at4[1]=m[13];at4[2]=m[14];at4[3]=.7072*o.matrixWorld.getMaxScaleOnAxis()+Math.max(Math.abs(o.center.x-.5),Math.abs(o.center.y-.5))*2*o.matrixWorld.getMaxScaleOnAxis()}
// Still in the scene where it was, and shown.
function shown(o,parent){
  if(o.parent!==parent)return false
  for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
  return false
}
// B1982: of a moving thing its place in the table of the matrix walk (freeze.js spots), and which of its parents' it is: few hold them all,
// and those are asked once a picture whether they are shown.
// (-1: not asked for yet.)
let seat=new Int32Array(0),holder=new Int32Array(0)
const holders=[],holderSpots=[],holderOf=new Map();let open=new Int8Array(0)
function seatAt(i){
  const p=parents[i];let h=holderOf.get(p);if(h===undefined){holderOf.set(p,h=holders.push(p)-1);holderSpots[h]=p?spotOf(p):-1}
  holder[i]=h;return seat[i]=spotOf(all[i])
}
// How far the ball's middle is from the camera (Math.hypot makes an object of each number it is given); whether all of it is so far off
// that a thing may doze.
const long=()=>reaches(keep.ahead,at4[0]-eye3[0],at4[1]-eye3[1],at4[2]-eye3[2]) // (or, on the way it is about to go, will be: keep-rules.js)
const dozes=()=>{const x=at4[0]-eye3[0],y=at4[1]-eye3[1],z=at4[2]-eye3[2];return asleep(Math.sqrt(x*x+y*y+z*z)-at4[3])}
// B1982: the standing things as they were chosen for some pictures, in parts (keep-rules.js). stir: which of the list may move or are
// always handed over; members: which stand, by part. Of a part's last choice: stood: what is in it, loose: of that what no recording is
// played for, dark: what was hidden, beside: instances that lay outside, filled: their numbers then, lent: those the one mesh of all the
// tiles was drawn for (tile-join.js).
const some=()=>Array.from({length:PARTS},()=>[]),stir=[],members=some(),stood=some(),loose=some(),dark=some(),beside=some(),filled=some(),lent=some()
const looseOf=new Int32Array(PARTS)
const known=[]
let sorted=0,layings=1
// A standing thing as the choice remembers it, whatever becomes of the list.
function recordOf(i){return known[i]??={o:all[i],parent:parents[i],crowd:what[i]===3,spot:seat[i]}}
function sorting(){
  for(;sorted<all.length;sorted++){
    const i=sorted,k=what[i]
    if(k!==0&&k!==3){stir.push(i);continue}
    const o=all[i],b=o.geometry?.boundingSphere?.center,m=o.matrixWorld.elements,s=seat[i]=spotOf(o)
    const had=spots.part[s],p=spots.part[s]=b?partOf(m[0]*b.x+m[4]*b.y+m[8]*b.z+m[12],m[2]*b.x+m[6]*b.y+m[10]*b.z+m[14]):0
    members[p].push(i)
    if(spots.listed[s]<layings-1||had!==p)keep.stale[p]=1 // it was not in the list before, or in another part (a wood's ball)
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
    const d=dark[p],b=beside[p],f=filled[p],l=lent[p]
    for(let k=0;k<d.length;k++){const {o,parent}=d[k];if(o.visible&&!(o.isInstancedMesh&&!o.count)&&shown(o,parent)){stale[p]=1;break}}
    for(let k=0;k<b.length;k++)if(b[k].o.instanceMatrix?.version!==f[k]){stale[p]=1;break}
    // (A wood come near has its own mesh again: it was out of the picture until its part was next chosen, some eight pictures later.)
    for(let k=0;k<l.length;k++)if(spots.lent[l[k].spot]!==spots.turn&&l[k].o.visible){stale[p]=1;break}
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
    stood[p].length=dark[p].length=beside[p].length=filled[p].length=loose[p].length=lent[p].length=0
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
      if(cored&&o.cored||!o.visible||o.matrixAutoUpdate||o.isInstancedMesh&&!o.count||spots.gone[l[k].spot]===spots.turn||spots.gone[l[k].spot]===-spots.turn)continue
      if(ballIn(o)&&(outside()||o.material?.transparent&&!onTop(o.material)&&behind())||!shown(o,parent))continue
      out[n]=o;sure[n++]=1
    }
  }
  return n
}
// The ball of a standing thing where it stands, in at4; false: it is never left out.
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
  if(layout.kept.length)settleDown()
  if(go(coming??=begin(),Math.ceil(size/again))){size=coming.looked;use(coming);coming=null}
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<6;i++){const p=frustum.planes[i];planes[i*4]=p.normal.x;planes[i*4+1]=p.normal.y;planes[i*4+2]=p.normal.z;planes[i*4+3]=p.constant}
  ballsOf()
  veiled=stats.veils&&camera===eye&&houses.of(camera)
  const c=camera.matrixWorld.elements;eye3[0]=c[12];eye3[1]=c[13];eye3[2]=c[14]
  const most=keeps?ordering(camera):all.length
  if(keeps)for(let i=0;i<24;i+=4){wide[i]=planes[i];wide[i+1]=planes[i+1];wide[i+2]=planes[i+2];wide[i+3]=planes[i+3]+push(keep.ahead,planes[i],planes[i+1],planes[i+2])}
  const still=keeps?wide:planes // what stands is asked about with room for the pictures after this one
  stats.walked=most
  let n=0,lost;turn++ // (written over, not emptied: nearcast.js)
  if(open.length<holders.length+8)open=new Int8Array(holders.length*2+16)
  open.fill(0)
  for(let a=0;a<most;a++){
    const i=keeps?order[a]:a,k=what[i]
    if(k===0){const j=i*4;at4[0]=balls[j];at4[1]=balls[j+1];at4[2]=balls[j+2];at4[3]=balls[j+3];if(keeps)at4[3]=widen(at4[3],long());if(outside(still))continue}
    const s=spots.on&&(k===2||k===4)?seat[i]<0?seatAt(i):seat[i]:-1
    // Written by this picture's walk, and it hangs where it did: all that is asked below is in the table.
    if(s>=0&&spots.at[s]===spots.now&&spots.home[s]===holderSpots[holder[i]]&&(k===4||spots.is[s]&KIDS)){
      const is=spots.is[s]
      if(!(is&SEEN))continue
      at4[0]=spots.x[s];at4[1]=spots.y[s];at4[2]=spots.z[s];at4[3]=0
      if(!(is&KIDS)){spots.laze(s,(is&AWAY)!==0&&dozes());continue}
      let q=marks[i]??=reach.get(all[i])
      if(q&&q.far!==Infinity&&q.at!==turn%again){
        at4[3]=room(q.far);const out=q.far>=0&&outside()
        spots.sleep(s,out&&dozes())
        if(out)continue
      }
      const h=holder[i];if(!open[h])open[h]=shown(holders[h],holders[h].parent)?1:-1
      if(open[h]<0)continue
    }
    if(k===GONE||cored&&(k===0||k===3)&&spots.core[seat[i]<0?seat[i]=spotOf(all[i]):seat[i]])continue
    // Instances unseen.js has turned off for this picture (in the mist, in a joined mesh, in a square out of it).
    if(k===3&&(lost=spots.gone[seat[i]<0?seat[i]=spotOf(all[i]):seat[i]],lost===spots.turn||lost===-spots.turn)){if(keeps&&spots.lent[seat[i]]===spots.turn)lent[spots.part[seat[i]]].push(recordOf(i));continue}
    const o=all[i]
    const p=keeps&&(k===0||k===3)?spots.part[seat[i]]:-1
    if(!o.visible){if(p>=0)dark[p].push(recordOf(i));continue}
    let how=k===0||k===3?1:0
    // (at4 is still the thing's ball)
    if(k===0){if(!within(still)&&boxOutside(o,still,keeps?eye3:null,keep.ahead))continue}
    else if(k===3){
      if(o.isInstancedMesh&&!o.count){if(p>=0)dark[p].push(recordOf(i));continue}
      if(ballIn(o)){
        if(p>=0)at4[3]=widen(at4[3],long())
        if(outside(still)){if(p>=0&&o.isInstancedMesh){beside[p].push(recordOf(i));filled[p].push(o.instanceMatrix.version)}continue}
        if(!within(still)&&boxOutside(o,still,p>=0?eye3:null,keep.ahead)){if(p>=0&&o.isInstancedMesh){beside[p].push(recordOf(i));filled[p].push(o.instanceMatrix.version)}continue}
      }
    }else if(o.userData.byBox&&!o.children.length&&boxOutside(o,planes))continue
    else if(k===2||k===4){
      // An actor unseen.js has put away for this picture has nothing to draw.
      const m=o.matrixWorld.elements;at4[0]=m[12];at4[1]=m[13];at4[2]=m[14];at4[3]=0
      if(!o.children.length&&(k===4||!draws(o)&&!o.isSprite)){spots.laze(s<0?spotOf(o):s,o.children===none&&dozes());continue}
      let q=marks[i]??=reach.get(o)
      // Measured when first seen, and again now and then: it keeps the farthest it has been.
      if(!q){over=false;reach.set(o,marks[i]=q={far:farthest(o,-1),at:turn%again,over:false});q.over=over}
      else if(q.at===turn%again&&q.far!==Infinity){over=false;q.far=farthest(o,q.far);q.over=over}
      if(q.far!==Infinity&&q.far>=0){
        at4[3]=room(q.far);const off=outside()
        spots.sleep(s<0?spotOf(o):s,off&&dozes())
        if(off)continue
        if(!q.over&&behind())continue
        if(stats.whole&&within())how=2
      }else spots.sleep(s<0?spotOf(o):s,false)
    }
    if(shown(o,parents[i])){
      // (What is seen through is in no recording: with room to spare it would only be drawn in vain.)
      // (at4 is still its ball; of what stands and is not seen through only what is not in a recording may be left out.)
      if(p<0){
        if(k===1&&o.isSprite&&!o.children.length)cardIn(o)
        if((k===0||k===3&&o.frustumCulled||k===1&&o.isSprite&&!o.children.length)&&!onTop(o.material)&&behind())continue
        out[n]=o;sure[n++]=how
      }else if(!o.material?.transparent||!ballIn(o)||!outside()&&(onTop(o.material)||!behind())){out[n]=o;sure[n++]=how}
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
let cored=false // B2297: the core draws its own of this picture (tuum-draws.js): they are passed over
let pooling=false // B1982: what is looked through now moves: its loose pieces go into the crowds of loose-pieces.js
function hand(o,camera,order,to,clip,seen=0){
  if(o.barren)return false
  if(!o.visible)return true
  const kids=o.children,is=o.nature??natureOf(o)
  let some=kids===none||(is&(LIGHT|SPRITE|LOD|DRAWS))!==0
  if(is&&!(cored&&o.cored)&&o.layers.test(camera.layers)){
    if(is&GROUP)order=o.renderOrder
    else if(is&LIGHT)to.pushLight(o)
    else if(is&SPRITE){
      if(!o.frustumCulled||frustum.intersectsSprite(o)){
        middle.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view)
        if(o.material.visible)to.push(o,o.geometry,o.material,order,middle.z,null,clip)
      }
    }else if(is&DRAWS&&(seen||(!o.frustumCulled||frustum.intersectsObject(o))&&!(o.userData.byBox&&boxOutside(o,planes)))){
      const {geometry,material}=o
      const c=ballOf(o)?.center??middle.set(0,0,0),m=o.matrixWorld.elements,v=view.elements
      const deep=v[2]*(m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12])+v[6]*(m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13])+v[10]*(m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14])+v[14]
      if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,order,deep,g,clip)}
      else if(material.visible&&!(pooling&&!order&&piece(o,deep)))to.push(o,geometry,material,order,deep,null,clip)
    }
  }
  for(let i=0;i<kids.length;i++)if(hand(kids[i],camera,order,to,clip,seen===2?2:0))some=true
  if(!some&&stats.whole&&o!==scene&&o.parent?.isObject3D)o.barren=true
  return some
}
// The same for a map of the sun's: only what casts, and in no order (a map has only the nearest depth).
function throws(o,camera,to,clip){
  if(!o.visible)return
  if((o.nature??natureOf(o))&DRAWS&&o.castShadow&&o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o))){
    const {geometry,material}=o
    if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,0,0,g,clip)}
    else if(material.visible&&!(pooling&&piece(o,0)))to.push(o,geometry,material,0,0,null,clip)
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
const ready=new Row(),rest=new Row(),direct=o=>{ready.push(o)}
let found=new Int32Array(0),finds=0 // by their place in the table (freeze.js spots): those of this picking have its number
function spread(list,camera){
  ready.begin();rest.begin()
  if(!stats.spread)return list
  const size=sized() // (there a thing in the picture may still be too small to be drawn: tiny.js, asked by the frustum)
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<list.length;i++){
    const o=list[i]
    if(o.matrixAutoUpdate)sortOut(o,frustum,camera,direct,rest,planes)
    else if(!draws(o)||o.children.length)rest.push(o)
    else if(o.layers.test(camera.layers)){
      if(settled(o)&&(!size&&found[o.spot]===finds||!o.frustumCulled||frustum.intersectsObject(o)))ready.push(o)
      else if(!o.frustumCulled||frustum.intersectsObject(o)){note(o);rest.push(o)}
    }
  }
  ready.end();stats.direct=ready.n;stats.rest=rest.n
  return rest.cut()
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
        if(keep.cast?.anew)for(const p of frustum.planes)p.constant+=ROOM+push(keep.cast.way,p.normal.x,p.normal.y,p.normal.z)
        const crowds=loosePieces.on
        if(crowds)gather(camera,false)
        for(let i=0;i<o.children.length;i++){const c=o.children[i];pooling=crowds&&c.matrixAutoUpdate&&!keep.cast?.set.has(c);throws(c,camera,to,clip)}
        pooling=false;if(crowds)gathered(to,clip)
        if(keep.cast&&!keep.cast.anew&&!(to.n??to.opaque.length))renderer.bundles.one(to,keep.cast)
        return
      }
      // The picture itself, once: another camera's (a mirror, a photo) goes its own way, and all is chosen anew after it.
      const keeps=camera===eye&&!sized()&&keep.mode>0&&!scene.overrideMaterial&&!!renderer.bundles?.on
      keep.now=keeps?1:0;if(!keeps)keep.stale.fill(1)
      cored=keeps&&!!renderer.cores?.begin(camera);keep.core=cored
      const list=pick(camera,keeps),size=sized()
      keep.mode=0;stats.handed=list.length
      const crowds=loosePieces.on&&camera===eye&&!scene.overrideMaterial
      if(crowds)gather(camera)
      for(let i=0;i<list.length;i++){pooling=crowds&&list[i].matrixAutoUpdate;hand(list[i],camera,0,to,clip,size?0:sure[i])}
      pooling=false;if(crowds)gathered(to,clip)
      // three.js passes over an empty list, and the recordings with it: then one of them is drawn by itself as well.
      if(keeps&&!to.opaque.length&&!(cored&&renderer.cores.one(to)))renderer.bundles.one(to)
      cored=false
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
    if(picking){
      finds++;for(let i=0;i<list.length;i++)if(sure[i]===1){const s=spotOf(list[i]);if(s>=found.length){const more=new Int32Array(spots.is.length);more.set(found);found=more}found[s]=finds}
    }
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
      list.init=function(){init.call(this);for(let i=0;i<ready.n;i++)enter(ready.at[i],list,view.elements);ready.begin()}
    }
    return list
  }
})
testApi({drawList:stats,boxes,loosePieces})
