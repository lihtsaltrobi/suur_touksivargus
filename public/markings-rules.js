// B1539: the paint at junctions, the street lamps along main roads and the parts of a bridge. Where a zebra crossing
// and its stop line go on each arm of a junction, which turn arrows the lanes before it get when OpenStreetMap gives
// none, where the lamp posts stand and which pieces of a bridge get a pillar. Pure, for streets.js, road-lamps.js,
// water-bridges.js and the tests.
import {pointAt,nearest,lengthOf} from './road-joins.js'
import {flareAt} from './street-edge-rules.js' // B1746
import {lanesOf,laneOffset} from './traffic.js'
import {look} from './road-surface.js'
import {zebraFits} from './place-rules.js' // B2266

const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l]}
// A street that carries paint: 6 m and wide, asphalt or concrete, at street level. Footways, lanes, cobbles and
// gravel carry none.
export const painted=w=>w.width>=6&&look(w).paved&&look(w).lined
export const zebra={long:3.5,gap:1,stripe:.5,stop:.4,margin:1} // metres; a stop line 1 m behind the stripes
// The arms of junction j (junctions.js: {x, z, r, ways}): each way through or from its point, both ways along it.
// s: the arc length at the junction, sign: +1 out along the line, -1 back along it, dir: out of the junction, room:
// how far the way runs on that way, out: whether traffic may leave the junction along it (not up a one-way street).
export function arms(j){
  const out=[]
  for(const way of j.ways){
    if(!(way.width>3)||way.line.length<2)continue
    const {g,s}=nearest(way.line,[j.x,j.z])
    if(g>1)continue
    const total=lengthOf(way.line)
    for(const sign of [1,-1]){
      const room=sign>0?total-s:s
      if(room<1)continue
      const {p}=pointAt(way.line,s+sign*Math.min(3,room))
      out.push({way,s,sign,room,dir:unit(p[0]-j.x,p[1]-j.z),out:!way.oneway||sign>0})
    }
  }
  return out
}
// The zebra crossings of a tile's junctions: on each painted arm of a junction where at least three arms of real
// streets (5.5 m and up) meet, just past the asphalt of the others (covered(x,z,self,margin), streets.js asphalt()),
// on a straight stretch. Not on bridges, in tunnels or where the arm is too short to hold it and the paint behind.
// Each: {way, sign, near, far (arc lengths of its two edges), stop (of the stop line, or null where nobody drives
// towards the junction), j: the junction}.
export function crossings(list,covered){
  const out=[]
  for(const j of list)zebrasAt(j,covered,out)
  return out
}
// B1982: those of one junction, added to out (streets.js madeKerbs() takes a pause between them).
export function zebrasAt(j,covered,out){
  const all=arms(j)
  if(all.filter(a=>a.way.width>=5.5).length<3)return
  for(const a of all){
    const {way,s,sign,room}=a
    if(!painted(way)||way.bridge||way.passage)continue
    const half=way.width/2-.2,need=zebra.margin+zebra.long+zebra.gap+zebra.stop+6
    let clear=null
    for(let d=.5;d<=Math.min(30,room-need);d+=.5){
      const {p,dir}=pointAt(way.line,s+sign*d),nx=dir[1],nz=-dir[0]
      if([-1,-.5,0,.5,1].some(k=>covered(p[0]+nx*half*k,p[1]+nz*half*k,way,-.6)))continue
      clear=d;break
    }
    if(clear===null)continue
    // Only on a straight stretch: a bend (the ring of a roundabout) gets none.
    const a0=pointAt(way.line,s+sign*clear).dir,a1=pointAt(way.line,s+sign*(clear+need)).dir
    if(a0[0]*a1[0]+a0[1]*a1[1]<Math.cos(20*Math.PI/180))continue
    const near=s+sign*(clear+zebra.margin),far=near+sign*zebra.long
    if(!zebraFits(way,(near+far)/2))continue // B2266: the map would have one there
    if(out.some(z=>z.way===way&&Math.abs((z.near+z.far)/2-(near+far)/2)<zebra.long+6))continue
    out.push({way,sign,near,far,stop:!way.oneway||sign<0?far+sign*(zebra.gap+zebra.stop/2):null,j})
  }
}
// The stripes of a crossing as quads [[x,z]...], half a metre wide and as long as the crossing, across the carriageway.
export function stripes(z){
  const {way,near,far}=z,mid=(near+far)/2,l=flareAt(way,mid,1),r=flareAt(way,mid,-1),w=way.width+l+r,n=Math.max(1,Math.floor((w-.4)/(2*zebra.stripe)))
  const {p,dir}=pointAt(way.line,mid),[nx,nz]=[dir[1],-dir[0]],half=Math.abs(far-near)/2,out=[]
  for(let i=0;i<n;i++){
    const c=(i-(n-1)/2)*2*zebra.stripe+(l-r)/2
    out.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[p[0]+dir[0]*u*half+nx*(c+v*zebra.stripe/2),p[1]+dir[1]*u*half+nz*(c+v*zebra.stripe/2)]))
  }
  return out
}
// The stop line before a crossing: across the lanes that drive towards the junction, the right half of a two-way
// street seen by its drivers or the whole of a one-way one.
export function stopLine(z){
  if(z.stop==null)return null
  const {way,sign}=z,{p,dir}=pointAt(way.line,z.stop),h=[-dir[0]*sign,-dir[1]*sign],r=[-h[1],h[0]],w=way.width/2-.25
  const [a,b]=way.oneway?[-w,w]:[0,w],l=zebra.stop/2
  return [[a,-l],[b,-l],[b,l],[a,l]].map(([o,u])=>[p[0]+r[0]*o+h[0]*u,p[1]+r[1]*o+h[1]*u])
}
// The turns open from an approach heading h (a unit vector towards the junction) into the other arms, as turn:lanes
// letters (traffic.js turnOf: T through, L and R; a slight turn counts as through).
export function turnsFrom(h,others){
  const set=new Set()
  for(const {dir,out} of others){
    if(!out)continue
    const cos=h[0]*dir[0]+h[1]*dir[1],right=dir[0]*-h[1]+dir[1]*h[0]>0
    if(cos>.5)set.add('T');else if(cos>-.85)set.add(right?'R':'L')
  }
  return set
}
// The lanes' letters left to right for n lanes and the open turns: the left lane turns left, the right lane right,
// the rest go through; with two lanes each shares through traffic. Null with fewer than two lanes: a small street
// gets no arrows.
export function laneTurns(n,open){
  if(n<2||!open.size)return null
  const T=open.has('T'),L=open.has('L'),R=open.has('R')
  const lanes=Array(n).fill(T?'T':L?'L':'R')
  if(L)lanes[0]=n>2||!T?'L':'LT'
  if(R)lanes[n-1]=n>2||!T?'R':'TR'
  if(n===2&&L&&R&&!T){lanes[0]='L';lanes[1]='R'}
  return lanes.join('|')
}
// The lanes towards the end of a way (back 0 its last point, 1 its first) that meets junction j, from its turn:lanes
// or else from the junction's arms.
export function defaultTurns(way,back,j){
  if(!j||way.oneway&&back)return null
  const all=arms(j),own=all.find(a=>a.way===way&&a.sign===(back?1:-1))
  if(!own)return null
  const n=lanesOf(way)
  return laneTurns(n,turnsFrom([-own.dir[0],-own.dir[1]],all.filter(a=>a!==own)))
}
// Where the arrows go: {p, f (the heading of the lane), side (metres right of the centre), letters}. from and to: where
// the way's lanes start and stop (streets.js trims); plan[back]: {stop (the arc length of its stop line), turns
// (letters left to right for lanes without OSM turn:lanes)}. An arrow stands 3.5 m before the stop line, else 6 m
// before the end of the lanes.
export function arrowSpots(way,from,to,plan=[]){
  const n=lanesOf(way),out=[]
  if(!painted(way)||to-from<16)return out
  for(const back of [0,1]){
    if(back&&way.oneway)continue
    const {stop,turns}=plan[back]||{},list=way.turns?.[back]||turns
    if(!list)continue
    const lanes=list.split('|'),m=lanes.length,at=stop!=null?stop+(back?3.5:-3.5):back?from+6:to-6
    if(at<from+2||at>to-2)continue
    const {p,dir}=pointAt(way.line,at),f=back?[-dir[0],-dir[1]]:dir
    lanes.forEach((letters,j)=>{
      if(!letters)return
      const k=m===n?m-1-j:Math.round((m-1-j)*(n-1)/Math.max(1,m-1))
      out.push({p,f,side:laneOffset(way,k),letters})
    })
  }
  return out
}
// Street lamps along a main road (7 m and wider, painted, at street level): one every `every` metres along its whole
// line (so the tiles it crosses agree), on the pavement by the kerb, alternating sides on a two-way street and on the
// right, the outer side, of a one-way carriageway. None in the first and last 9 m, the mouths of junctions.
// Each: {along, side (1 left, -1 right, as point() in road-art.js), x, z, a (the heading of the arm, towards the road)}.
// B1716: inside a town (town) a named paved street of 5 m and more has them too.
export const lampEvery=34,lampBack=.95
export const lampLit=(way,town=false)=>!way.bridge&&!way.passage&&(way.width>=7?painted(way):town&&way.width>=5&&!!way.name&&look(way).paved)
// A post at d metres along the way, back metres behind the kerb.
export function lampAt(way,d,side,back=lampBack){
  const {p,dir}=pointAt(way.line,d),o=way.width/2+flareAt(way,d,side)+back
  return {along:d,side,x:p[0]+dir[1]*side*o,z:p[1]-dir[0]*side*o,a:Math.atan2(-dir[1]*side,dir[0]*side)}
}
// B1716: where a post goes when its own spot is taken: [metres along, metres behind the kerb, tight], the first free one.
// A pavement or cycle track is mapped along most of the main streets just where the posts are due, and every such post
// was left out (half of Narva mnt's, four in five round Kotzebue). So: the kerb a few metres on or back, behind the
// track, then (tight) the kerb's edge of the pavement itself, as in the real street, and last a good way along.
export const lampTries=[...[lampBack,.6].flatMap(b=>[0,3,-3,6,-6].map(s=>[s,b,false])),...[2.2,3.4,4.6].flatMap(b=>[0,4,-4].map(s=>[s,b,false])),
  ...[.6,lampBack,.4].flatMap(b=>[0,3,-3,6,-6].map(s=>[s,b,true])),...[lampBack,.6].flatMap(b=>[10,-10].map(s=>[s,b,false]))]
export function lampPosts(way,every=lampEvery,town=false){
  const out=[]
  if(!lampLit(way,town))return out
  const total=lengthOf(way.line),[x0,z0]=way.line[0],phase=((Math.abs(x0*7.3+z0*3.1)%every)+every)%every
  for(let d=9+phase%(every/2),i=0;d<total-9;d+=every,i++){
    out.push(lampAt(way,d,way.oneway?-1:i%2?1:-1))
  }
  return out
}
// B1736: the low lamps of a footway or a path that the map says is lit (server/lit.mjs): one every pathLampEvery metres
// along its whole line, all on one side, none in its first and last 5 m. Posts as lampPosts gives them.
export const pathLampEvery=26,pathLit=way=>!!way.lit&&way.width<5&&!way.bridge&&!way.passage&&!way.off
export function pathLamps(way,every=pathLampEvery){
  const out=[]
  if(!pathLit(way))return out
  const total=lengthOf(way.line),[x0,z0]=way.line[0],key=Math.abs(Math.round(x0*7.3+z0*3.1)),side=key%2?1:-1
  for(let d=5+key%(every/2);d<total-5;d+=every)out.push(lampAt(way,d,side,.55))
  return out
}
// The pieces of an OSM bridge without a measured deck, every `piece` metres: the deck (deckAt(x,z)) and the ground
// under it, and whether a pillar stands there: every `every` metres, where the deck is high enough to need one and
// not on a road or track under it (blocked(x,z)), else on the next piece that is free.
export function bridgePieces(line,deckAt,groundAt,blocked=()=>false,{piece=2,every=16,high=2.6}={}){
  const out=[]
  let s=0,due=every/2
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az)
    if(l<.1)continue
    const ux=(bx-ax)/l,uz=(bz-az)/l,n=Math.max(1,Math.round(l/piece)),long=l/n
    for(let k=0;k<n;k++){
      const at=(k+.5)*long,x=ax+ux*at,z=az+uz*at,y=deckAt(x,z)
      if(y==null)continue
      const gap=y-groundAt(x,z),pillar=s+at>=due&&gap>high&&!blocked(x,z)
      if(pillar)due=s+at+every
      out.push({x,z,a:Math.atan2(ux,uz),y,gap,long,pillar,ends:[ax+ux*(at-long/2),az+uz*(at-long/2),ax+ux*(at+long/2),az+uz*(at+long/2)]})
    }
    s+=l
  }
  return out
}
