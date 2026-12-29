// B1909: where a street cash machine stands: its back flush to a house's outer wall or, where no house is near, free on
// the pavement, facing the street. Never on a carriageway, rails or in water, in a house, in a doorway, on another thing,
// and with room in front for the one who uses it. tools/pack-atms.mjs finds the places on the bundled map; a tile asks
// again with the houses it really draws (LoD2 outlines, hand-made buildings), so the machine meets that wall. Pure.
// An angle a is a group's rotation: the machine looks towards (sin a, cos a).
import {inside,distance,anyAt} from './shapes.js'
import {late,finish} from './build-steps.js'

// Half the width, how far the back and the front reach from the middle, the height (atm-art.js body).
export const size={half:.58,back:.4,front:.48,h:2.02}
const GAP=.03,DOOR=1.9,STAND=1.05,ROAD=4 // a way this wide or wider carries cars
const TRACK=2.6
const ringBox=line=>{let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity];for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return {minX:a,maxX:b,minZ:c,maxZ:d}}
// A house as shapes.js inside() wants it: closed, with its box. A box solid big enough to be a building has walls too.
export const houseOf=b=>{
  const l=b.line,closed=l[0][0]===l.at(-1)[0]&&l[0][1]===l.at(-1)[1]?l:[...l,l[0]]
  return {line:closed,holes:b.holes,gaps:b.gaps,wall:b.wall!==false,...ringBox(closed)}
}
export function boxHouse(b){
  const c=b.c??Math.cos(b.a||0),s=b.s??Math.sin(b.a||0)
  return houseOf({line:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const p=u*b.w/2,q=v*b.d/2;return [b.x+p*c+q*s,b.z-p*s+q*c]})})
}
// What stands within r metres of x, z: {houses, boxes (solids that are no building), ways, tracks (lines), wet(x,z),
// lots (paved car parks and forecourts, as houses), bays [{x,z,a}] (parking places), doors [{x,z}], spots [[x,z,r]] kept free, machines [{x,z}], closed(x,z): a hand-made ground (the airfield, a rink)}.
export function around(w,x,z,r=70){
  const near=b=>b.minX<x+r&&b.maxX>x-r&&b.minZ<z+r&&b.maxZ>z-r,by=l=>distance(l,x,z,r)<r
  return {houses:(w.houses||[]).filter(near),lots:(w.lots||[]).filter(near),bays:(w.bays||[]).filter(b=>Math.hypot(b.x-x,b.z-z)<r+3),boxes:(w.boxes||[]).filter(b=>Math.abs(b.x-x)<r+b.w&&Math.abs(b.z-z)<r+b.d),ways:(w.ways||[]).filter(o=>o.line.length>1&&by(o.line)),
    tracks:(w.tracks||[]).filter(l=>l.length>1&&by(l)),wet:w.wet||(()=>false),closed:w.closed||(()=>false),doors:(w.doors||[]).filter(d=>Math.hypot(d.x-x,d.z-z)<r),
    spots:(w.spots||[]).filter(s=>Math.hypot(s[0]-x,s[1]-z)<r+s[2]),machines:(w.machines||[]).filter(m=>Math.hypot(m.x-x,m.z-z)<r)}
}
const at=(q,u,v)=>{const s=Math.sin(q.a),c=Math.cos(q.a);return [q.x+u*c+v*s,q.z-u*s+v*c]} // u to its side, v out of its front
const body=[-1,0,1].flatMap(i=>[-size.back,.04,size.front].map(v=>[i*size.half,v]))
const user=[[-.4,size.front+STAND],[0,size.front+STAND],[.4,size.front+STAND],[0,size.front+.5]]
// Every rule the machine {x, z, a} breaks in world w (around()): [] when it stands well. first: one is enough (B1982: a wall
// has some hundred places to try).
export function broken(w,q,first=false){
  const more=w.more||0 // the first search keeps a little further off, for the rounding of what it finds
  const out=new Set(),pts=body.map(([u,v])=>at(q,u,v)),feet=user.map(([u,v])=>at(q,u,v))
  for(const h of w.houses){
    if(pts.some(([x,z])=>inside(h,x,z,.005)))out.add('house')
    if(feet.some(([x,z])=>inside(h,x,z,.2)))out.add('front')
  }
  if(first&&out.size)return [...out]
  for(const b of w.boxes){
    if(pts.some(([x,z])=>inside(b,x,z,.02)))out.add('thing')
    if(feet.some(([x,z])=>inside(b,x,z,.15)))out.add('front')
  }
  if(first&&out.size)return [...out]
  for(const o of w.ways){
    const r=o.width/2
    if(o.width>=ROAD){if([...pts,...feet].some(([x,z])=>distance(o.line,x,z,r+1)<r+.05+more))out.add('road')}
    else if(distance(o.line,q.x,q.z,3)<Math.min(r,.6)+.5+more)out.add('path') // not in the middle of a footpath
  }
  if(first&&out.size)return [...out]
  for(const l of w.tracks)if([...pts,...feet].some(([x,z])=>distance(l,x,z,6)<TRACK))out.add('rails')
  if([...pts,...feet].some(([x,z])=>w.wet(x,z)))out.add('water')
  // On a car park or a forecourt only along a wall of a house, and in no parking place, nor the one who uses it.
  if(anyAt(w.lots,q.x,q.z,0)){
    const [x,z]=at(q,0,-size.back-.4)
    if(!anyAt(w.houses,x,z,.1))out.add('lot')
  }
  if(w.bays.some(b=>[...pts,...feet].some(([x,z])=>{
    const s=Math.sin(b.a),c=Math.cos(b.a),u=x-b.x,v=z-b.z
    return Math.abs(u*c-v*s)<1.2&&Math.abs(u*s+v*c)<2.4
  })))out.add('bay')
  if(w.closed(q.x,q.z)||w.closed(...feet[1]))out.add('ground')
  if(w.doors.some(d=>Math.hypot(d.x-q.x,d.z-q.z)<DOOR))out.add('door')
  if(w.spots.some(([x,z,r])=>Math.hypot(x-q.x,z-q.z)<r+size.half))out.add('spot')
  if(w.machines.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<2.4))out.add('machine')
  return [...out]
}
// How far the nearest way's edge is, at most `most`, and the direction to it.
function street(w,x,z,most=40){
  let best=null,d0=most
  for(const o of w.ways)for(let i=1;i<o.line.length;i++){
    const [a,b]=o.line[i-1],dx=o.line[i][0]-a,dz=o.line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    const u=a+dx*f-x,v=b+dz*f-z,d=Math.max(0,Math.hypot(u,v)-o.width/2)
    if(d<d0){d0=d;best={a:Math.atan2(u,v)}}
  }
  return {d:d0,a:best?.a??0}
}
// The best place at a wall within `reach` metres of x, z (whatever the walls of the house x, z is in), or null. a: the way
// it looked before, kept if it can be.
export const atWall=(...a)=>finish(walling(...a))
function* walling(w,{x,z,a},reach=12){ // B1982: in steps, as onPavement() and settle(): up to 8 ms for one machine
  const list=[]
  if(late())yield
  for(const h of w.houses){
    if(!h.wall)continue
    if(late())yield
    const {line}=h,own=inside(h,x,z,0)
    if(!own&&(x<h.minX-reach||x>h.maxX+reach||z<h.minZ-reach||z>h.maxZ+reach))continue
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],L=Math.hypot(bx-ax,bz-az)
      if(L<2*size.half+.1)continue
      const ux=(bx-ax)/L,uz=(bz-az)/L
      let nx=uz,nz=-ux
      if(inside(h,(ax+bx)/2+nx*.15,(az+bz)/2+nz*.15,0)){nx=-nx;nz=-nz}
      const lo=size.half+.05,hi=L-lo,mid=Math.max(lo,Math.min(hi,(x-ax)*ux+(z-az)*uz)),turn=Math.atan2(nx,nz)
      for(let k=0;k<=160;k++){
        const t=mid+(k%2?1:-1)*Math.ceil(k/2)*.5
        if(t<lo||t>hi)continue
        const q={x:ax+ux*t+nx*(size.back+GAP),z:az+uz*t+nz*(size.back+GAP),a:turn},d=Math.hypot(q.x-x,q.z-z)
        if(!own&&d>reach)continue
        list.push({q,wall:h,s:d+(a===undefined?0:3*(1-Math.cos(turn-a))),d})
      }
    }
  }
  // A yard behind the house or a gap between two is no place: the nearer a street the better.
  if(a===undefined)for(const o of list){if(late())yield;const [u,v]=at(o.q,0,size.front+STAND);o.s+=.6*Math.max(0,street(w,u,v).d-2.5)}
  list.sort((p,q)=>p.s-q.s)
  for(const {q,wall} of list){
    if(late())yield
    const [u,v]=at(q,0,-size.back-.4)
    if(inside(wall,u,v,0)&&!broken(w,q,true).length)return q // a wall behind it, not a passage's opening
  }
  return null
}
// Free on the pavement: its face to the nearest street.
export const onPavement=(...a)=>finish(paving(...a))
function* paving(w,{x,z,a},reach=30){
  const list=[]
  for(let r=0;r<=reach;r+=1)for(let k=0,n=r?Math.max(8,Math.round(r*4)):1;k<n;k++){
    if(!(k&7)&&late())yield
    const u=x+r*Math.sin(k/n*2*Math.PI),v=z+r*Math.cos(k/n*2*Math.PI),s=street(w,u,v)
    if(s.d<40)list.push({q:{x:u,z:v,a:r||a===undefined?s.a:a},s:r+.5*Math.abs(s.d-1.8)})
  }
  list.sort((p,q)=>p.s-q.s)
  for(const {q} of list){if(late())yield;if(!broken(w,q,true).length)return q}
  return null
}
// The first time (tools/pack-atms.mjs): {x, z, a, free} for a mapped point, or null where nothing fits.
export function find(world,x,z){
  const w={...around(world,x,z,140),more:.03},wall=atWall(w,{x,z},14)
  if(wall)return {...wall,free:false}
  const q=onPavement(w,{x,z})||null
  return q?{...q,free:true}:(q=>q&&{...q,free:false})(atWall(w,{x,z},40))
}
// How far a tile may move a machine from its packed place at most: the server adds it to its reach.
export const slack=9
// In a tile: the packed place q {x, z, a, free} against what the tile draws, or null when it cannot stand there.
export const settle=(...a)=>finish(settling(...a))
export function* settling(world,q){
  const w=around(world,q.x,q.z,30),near=p=>p&&Math.hypot(p.x-q.x,p.z-q.z)<=slack?p:null
  if(late())yield
  const wall=q.free?null:near(yield* walling(w,q,5))
  if(wall)return {...wall,free:false}
  if(!broken(w,q,true).length)return {x:q.x,z:q.z,a:q.a,free:true}
  const next=near(yield* walling(w,q,slack-1))
  if(next)return {...next,free:false}
  const free=near(yield* paving(w,q,slack-1))
  return free?{...free,free:true}:null
}
