// B1293 (M237): the face of a figure moves without a piece or a draw of its own. The corners of its brows and mouth (and of
// a walker's eyes) hang on joints of their own in the figure's one skinned mesh. A calm face's joints ARE the head's, so it
// is the face it was and costs nothing; one that feels or says something gets places of its own for a while. They stand
// outside the scene and are made when the skin is drawn (weld.js Limbs), from where the head is then.
import * as T from './vendor/three.module.min.js'
import {moods,ease,opening,syllable,sayFor,near,N,OPEN,EVEN} from './face-rules.js'

// Which joint a corner hangs on: one mark each for all figures, in the list of the limbs a skin is made of.
const mark=name=>{const g=new T.Group();g.name='face '+name;g.userData.mark=true;return g}
const BROWS=[mark('brow 0'),mark('brow 1')],MOUTH=[0,1,2,3,4].map(i=>mark('mouth '+i)),LIP=mark('lip'),EYES=[mark('eye 0'),mark('eye 1')]
// Without a lip and with one; and the same with the eyes (eyesIn). One list for all faces (B1982).
const PLAIN=[...BROWS,...MOUTH],LIPS=[...PLAIN,LIP],EYED=new Map([PLAIN,LIPS].map(l=>[l,[...l,...EYES]]))
export const isMark=g=>!!g.userData.mark
// The mouth is a line drawn over five places of the face, a joint for each: where one ends and the next begins, as shares of
// its width from his right corner (people.py face()).
const SHARES=[.15,.42,.66,.87],placeOf=(x,{lo,hi})=>{const f=(hi-x)/(hi-lo);let k=0;while(k<4&&f>SHARES[k])k++;return k}
// How the face falls back to the sides at the height of the mouth, metres.
const back=x=>{const a=Math.abs(x);return -.36*Math.min(a,.036)-.66*Math.max(0,a-.036)}
// The middles of the pieces and how the mouth lies, measured once for each shape.
const measured=new WeakMap()
function middle(p,pick){
  let n=0,x=0,y=0
  for(let i=0;i<p.count;i++)if(pick(p.getX(i))){n++;x+=p.getX(i);y+=p.getY(i)}
  return {x:n?x/n:0,y:n?y/n:0}
}
// How the corners picked lean, radians; 0 for a single station of the line.
function lean(p,pick,{x,y}){
  let xx=0,xy=0,a=Infinity,b=-Infinity
  for(let i=0;i<p.count;i++){const u=p.getX(i);if(pick(u)){xx+=(u-x)**2;xy+=(u-x)*(p.getY(i)-y);a=Math.min(a,u);b=Math.max(b,u)}}
  return b-a>.006?Math.atan2(xy,xx):0
}
function measure(brow,mouth){
  if(measured.has(mouth))return measured.get(mouth)
  const b=brow.attributes.position,m=mouth.attributes.position
  let lo=Infinity,hi=-Infinity;for(let i=0;i<m.count;i++){lo=Math.min(lo,m.getX(i));hi=Math.max(hi,m.getX(i))}
  const q={lo,hi,brows:[middle(b,x=>x<0),middle(b,x=>x>=0)],mouth:MOUTH.map((_,k)=>{const pick=x=>placeOf(x,{lo,hi})===k,c=middle(m,pick);return {...c,lean:lean(m,pick,c)}})}
  measured.set(mouth,q);return q
}
const ALONG=[1,.55,0,-.55,-1] // the five places on an even mouth, his right corner first
class Face{
  // meshes: {colour's name: mesh} of the piece 'face'; eye: where his eyes are ({x, y}); pupils: the four pieces of them, when
  // they move on their own; lids: shown in a blink.
  constructor(head,meshes,eye,pupils,lids){
    this.head=head;this.lids=lids;this.eye=eye;this.pupils=pupils;this.seed=Math.random()*97
    this.rest=measure(meshes.hairb.geometry,meshes.mouth.geometry)
    this.marks=meshes.lip?LIPS:PLAIN
    this.now=null // its mood by numbers, from when it first feels something (stepFaces)
    this.mood=null;this.until=0;this.base=null;this.asked=-1;this.saying=0;this.said=0;this.on=false
    this.joints=null;this.skeleton=null;this.first=0
  }
  // What each of its joints hangs on (weld.js).
  get limbs(){return this.marks.map(()=>this.head)}
  // The skin's skeleton and where in it the joints of the face begin: until then, and while calm, all of them are the head.
  wear(skeleton,first){this.skeleton=skeleton;this.first=first}
  show(on){
    if(this.on===on||!this.skeleton)return
    this.on=on
    const {bones}=this.skeleton
    if(on)this.now??=[...moods.calm]
    if(on&&!this.joints)this.joints=this.marks.map(()=>({matrixWorld:new T.Matrix4(),local:new T.Matrix4()}))
    for(let i=0;i<this.marks.length;i++)bones[this.first+i]=on?this.joints[i]:this.head
  }
  // Before the skin's joints are read.
  place(){if(this.on)for(const j of this.joints)j.matrixWorld.multiplyMatrices(this.head.matrixWorld,j.local)}
  // The joint i: about (x, y) of the head, turned by a, sized, moved by (dx, dy, dz).
  set(i,x,y,dx,dy,dz,a,w=1,h=1){
    const c=Math.cos(a),s=Math.sin(a),m00=c*w,m01=-s*h,m10=s*w,m11=c*h
    this.joints[i].local.set(m00,m01,0,x+dx-m00*x-m01*y,m10,m11,0,y+dy-m10*x-m11*y,0,0,1,dz,0,0,0,1)
  }
  pose(){
    const shut=this.lids.visible,[brow,tilt,,,even,half,corner,,down]=this.now,open=opening(this.now[OPEN],this.said),q=this.rest,wide=shut?1:this.now[2],high=shut?1:this.now[3] // a blink covers eyes of their own size
    for(let i=0;i<2;i++)this.set(i,q.brows[i].x,q.brows[i].y,0,brow,0,i?-tilt:tilt)
    // Its own line gives way to an even one about the middle of the face; the skin it lies on is further back to the sides.
    const m=q.mouth[2]
    for(let i=0;i<5;i++){
      const e=q.mouth[i],end=i===0||i===4,small=e.lean&&end?1-.7*even:1, // a corner of two points becomes one
        u=ALONG[i],x=even*(u*half-e.x),y=even*(m.y+corner*Math.abs(u)**1.5-e.y)-down*(end?even:1)
      this.set(2+i,e.x,e.y,x,y,back(e.x)-back(e.x+x)-.001*even,0,small,small*(1+open*(end?.3:i===2?1:.88)))
    }
    let k=7
    if(this.marks[k]===LIP)this.set(k++,m.x,m.y,-even*m.x,-down-open*.0036,0,0,1+even*(half/.047-1))
    if(this.pupils)this.look(wide,high)
    else for(let i=0;i<2;i++)this.set(k+i,i?-this.eye.x:this.eye.x,this.eye.y,0,0,0,0,wide,high)
  }
  // The size of eyes that move on their own (gaze() places them, eyes.js look() too).
  look(wide,high){
    if(this.pupils)for(const p of this.pupils)if(p.scale.x!==wide||p.scale.y!==high){p.scale.set(wide,high,1);p.updateMatrix()}
  }
}
// The face of a figure whose pieces are hung (person-art.js), null without brows and a mouth to move.
export function faceOn(head,meshes,eye,pupils,lids){
  if(!meshes.hairb||!meshes.mouth)return null
  const f=new Face(head,meshes,eye,pupils,lids)
  meshes.hairb.userData.hold=v=>BROWS[v.x<0?0:1]
  meshes.mouth.userData.hold=v=>MOUTH[placeOf(v.x,f.rest)]
  if(meshes.lip)meshes.lip.userData.hold=()=>LIP
  return f
}
// The eyes too hang on the skin's joints (a walker's, whose pupils are part of the head): 0 is the one at +x, as gaze() has it.
export function eyesIn(face){
  face.pupils.forEach((m,i)=>{m.userData.hold=()=>EYES[i%2]})
  face.pupils=null;face.marks=EYED.get(face.marks)
}
// --- who feels something now --------------------------------------------------------------------------------------------
const live=new Set() // the faces that are not calm, or about not to be
let clock=0,frame=0
// o: the figure, a player's or an actor's group ({body}), or a group with one figure in it.
const faceIn=o=>o?.userData&&(o.userData.face||o.body?.userData.face||o.children.find(c=>c.userData.face)?.userData.face)||null
// A mood for so many seconds; the later one counts.
export function feel(o,mood,seconds){
  const f=faceIn(o);if(!f||!moods[mood])return
  f.mood=mood;f.until=clock+seconds;live.add(f)
}
// A mood as long as it is asked for, every frame; one of feel() goes before it.
export function express(o,mood){
  const f=faceIn(o);if(!f||!mood)return
  f.base=mood;f.asked=frame;live.add(f)
}
// The mouth goes for so many seconds, or for as long as the words of a line take.
export function say(o,words){
  const f=faceIn(o);if(!f)return
  const until=clock+(typeof words==='number'?words:sayFor(words));if(until>f.saying)f.saying=until
  live.add(f)
}
// B1293: at once, when they are hit or walk away from it.
export function hush(o){const f=faceIn(o);if(f)f.saying=0}
// Once a frame after everybody has been asked: only the faces that move, and those near the camera (at) alone.
export function stepFaces(dt,at){
  clock+=dt
  for(const f of live){
    f.now??=[...moods.calm]
    const e=f.head.matrixWorld.elements,far=Math.abs(e[12]-at.x)>near||Math.abs(e[14]-at.z)>near
    const mood=clock<f.until?f.mood:f.asked===frame?f.base:null,talks=clock<f.saying
    if(far){for(let i=0;i<N;i++)f.now[i]=moods.calm[i];f.said=0;f.show(false);f.look(1,1);if(!mood&&!talks)live.delete(f);continue}
    const calm=ease(f.now,mood?moods[mood]:moods.calm,dt)
    f.said+=((talks?syllable(clock,f.seed):0)-f.said)*(1-Math.exp(-dt*32));if(!talks&&f.said<.01)f.said=0
    if(calm&&!f.said){f.show(false);f.look(1,1);if(!mood&&!talks)live.delete(f);continue}
    f.show(true);if(f.on)f.pose()
  }
  frame++
}
export const moving=()=>live.size
