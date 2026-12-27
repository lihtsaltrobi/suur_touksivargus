// B1982: what stands still (houses, ground, trees, furniture, signs: half of all that is drawn) is chosen for several pictures at once.
// It was looked for, tested, listed and compared anew for every picture, though the camera moves a hand's breadth between two of them,
// and the graphics card has time to spare. Now it is chosen as if the camera stood a little off its place and looked a little to every
// side of its way, and holds until the camera is about to leave that room, some pictures have gone by or something about the things has
// changed. Until then the recordings are played as they are (webgpu-bundles.js) and only what moves is looked for (draw-list.js,
// unseen.js). The card itself leaves out what lies beside the picture. WebGPU only.
import {Frustum,Vector3} from './vendor/three.module.min.js'

export const BEYOND=4,TURN=22*Math.PI/180 // metres and radians to spare
const SPREAD=2*Math.sin(TURN/2)
// The ball of radius r, d metres from the camera, as large as it has to be taken for the camera to have this room: no ball that comes
// into the picture of a camera within it is left out.
export const widen=(r,d)=>r+BEYOND+SPREAD*(d+BEYOND)
// The fog counts by the depth into the picture, not by the distance, and what is at its side comes nearer in depth when the camera turns
// away from it. The least depth it can have within the room: of what lies `deep` in, d metres off.
const COS=Math.cos(TURN),SIN=Math.sin(TURN)
export const nearest=(deep,d)=>deep*COS-Math.sqrt(Math.max(0,d*d-deep*deep))*SIN-BEYOND
// How much of the room is used up, 0..1, more than 1: left. was, now: {x, y, z, qx, qy, qz, qw, fov, aspect}. A view that widens (the
// speed) sees farther to its sides.
export function used(was,now){
  if(!was||was.aspect!==now.aspect)return Infinity
  const x=now.x-was.x,y=now.y-was.y,z=now.z-was.z,dot=Math.min(1,Math.abs(was.qx*now.qx+was.qy*now.qy+was.qz*now.qz+was.qw*now.qw))
  return Math.max(Math.sqrt(x*x+y*y+z*z)/BEYOND,(2*Math.acos(dot)+Math.max(0,now.fov-was.fov)*Math.PI/180*Math.max(1,now.aspect))/TURN)
}
// What unseen.js leaves out (the squares outside, the fog) is chosen first, and the standing things in PARTS parts by their squares, each
// from where the camera is at that moment and so long as both their choices hold: one part or so in a picture, so that no picture has
// all of it to do. speed: how much of the room a picture uses up: a fast turn renews more parts at once, before they run out.
export const BEAT=4 // pictures: how often the still part of the sun's near map is drawn (shadow-rules.js keptBy)
export const PARTS=8,LAST=8,SKY=.4 // pictures; the share of its room after which unseen.js looks again
// Squares of 80 m, as the recordings': those side by side are of different parts.
export const partOf=(x,z)=>(((Math.floor(x/80)*3+Math.floor(z/80))%PARTS)+PARTS)%PARTS
export const skyDue=(share,age,frame)=>share>SKY||age>=LAST+4||age>=LAST-1&&frame%BEAT===3 // (a picture in which no kept map is drawn)
export const quota=(speed,sky)=>speed>=1?PARTS:Math.min(PARTS,Math.max(sky?0:1,Math.ceil(PARTS*speed*2)))
// Which parts are chosen anew: those that have run out or were stirred, and of the others the nearest to it, up to `many`.
// use: how much of each one's room is used up, age: pictures since; both by part. fresh: written, 1 for each. Returns how many.
export function pickParts(use,age,stale,many,fresh){
  let n=0
  for(let p=0;p<PARTS;p++)n+=fresh[p]=stale[p]||use[p]>1||age[p]>=4*LAST?1:0
  while(n<many){
    let best=-1,most=-1
    for(let p=0;p<PARTS;p++)if(!fresh[p]){const w=use[p]+age[p]/LAST;if(w>most){most=w;best=p}}
    if(best<0)break
    fresh[best]=1;n++
  }
  return n
}
// The sun's further maps: what stands and casts into one is chosen with so many metres to spare round its square, and again when csm.js has
// gathered its list anew (`from`; every 20 pictures), or when the map's middle has moved nearly that far.
export const ROOM=10
// The choice of one map. set: what stands in it, loose: of that what no recording is played for (webgpu-bundles.js), moving: the rest.
export const castChoice=()=>({anew:true,at:null,from:null,set:new Set(),loose:[],moving:[],held:[],above:[],play:[],firsts:[],calls:0,triangles:0,ctx:null})
export const castDue=(c,at,from)=>!c.at||c.from!==from||Math.max(Math.abs(at.x-c.at.x),Math.abs(at.y-c.at.y),Math.abs(at.z-c.at.z))>ROOM*.7
// A frustum with that room around it: `from` is where the camera stands.
export class Wide extends Frustum{
  constructor(){super();this.isWide=true;this.from=new Vector3()}
  take(frustum,from){super.copy(frustum);this.from.copy(from);return this}
  copy(f){super.copy(f);if(f.from)this.from.copy(f.from);return this}
  intersectsSphere({center:c,radius:r}){
    const {from:f,planes}=this,far=widen(r,Math.sqrt((c.x-f.x)*(c.x-f.x)+(c.y-f.y)*(c.y-f.y)+(c.z-f.z)*(c.z-f.z)))
    for(let i=0;i<6;i++)if(planes[i].distanceToPoint(c)<-far)return false
    return true
  }
  // (By the ball round it, but no farther out than its own corners.)
  intersectsBox(box){
    const {min:a,max:b}=box,{from:f,planes}=this
    if(a.x>b.x)return false
    const x=Math.max(Math.abs(a.x-f.x),Math.abs(b.x-f.x)),y=Math.max(Math.abs(a.y-f.y),Math.abs(b.y-f.y)),z=Math.max(Math.abs(a.z-f.z),Math.abs(b.z-f.z)),far=widen(0,Math.sqrt(x*x+y*y+z*z))
    for(let i=0;i<6;i++){const {normal:n,constant}=planes[i];if(n.x*(n.x>0?b.x:a.x)+n.y*(n.y>0?b.y:a.y)+n.z*(n.z>0?b.z:a.z)+constant<-far)return false}
    return true
  }
}
// The state of it, shared by those who take part. mode: of the picture about to be drawn: 0 all as ever (a room, a lower tier), 1 unseen.js
// chooses anew, 2 it keeps what it chose; now: of the scene's search under way: 0 as ever, else 1 (draw-list.js). fresh: the parts chosen
// anew in it, stale: those that have to be at the next one, ids: the number of each one's choice. stands(o): whether a thing is in its
// part's choice; settle(o): a recording is played for it. frame: csm.js's count. anew: parts chosen so far, held: pictures that kept some.
export const keep={on:true,mode:0,now:0,frame:0,fresh:new Uint8Array(PARTS),stale:new Uint8Array(PARTS).fill(1),ids:new Int32Array(PARTS),
  cast:null,stands:()=>false,settle(){},part:()=>0,anew:0,held:0,stirred:0,skies:0}
let sky=null,skyAt=0,before=null,count=0
const own=new Array(PARTS).fill(null),above=new Array(PARTS).fill(null),made=new Int32Array(PARTS),use=new Float64Array(PARTS),age=new Int32Array(PARTS)
// For the picture about to be made, by unseen.js; can: whether it may be so at all. now: where the camera is.
export function choose(can,now){
  if(!can||!keep.on){sky=null;keep.stale.fill(1);return keep.mode=0}
  if(!sky||keep.frame<skyAt||skyDue(used(sky,now),keep.frame-skyAt,keep.frame)){sky=now;skyAt=keep.frame;keep.skies++;return keep.mode=1}
  return keep.mode=2
}
export const forget=()=>{sky=null;keep.stale.fill(1)}
// The parts for this picture, by draw-list.js, once what has been stirred is known.
export function parts(now){
  const speed=before?used(before,now):1;before=now
  for(let p=0;p<PARTS;p++){use[p]=own[p]?Math.max(used(own[p],now),used(above[p],now)):Infinity;age[p]=keep.frame-made[p]}
  let n=0;for(let p=0;p<PARTS;p++)n+=keep.stale[p]
  keep.stirred+=n
  n=pickParts(use,age,keep.stale,quota(speed,keep.mode===1),keep.fresh)
  for(let p=0;p<PARTS;p++)if(keep.fresh[p]){keep.stale[p]=0;keep.ids[p]=++count;own[p]=now;above[p]=sky??now;made[p]=keep.frame}
  keep.anew+=n;if(n<PARTS)keep.held++
  return n
}
