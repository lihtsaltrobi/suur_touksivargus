// Furnishing from inside the room (B2068): what one looks at and where the thing in the hand would stand. Pure numbers for
// index.js and the tests; nothing here makes an object unless the thing in the hand moves.
import {catalog,HIGH,high,lift,angle,snap,snapFine,hang,facesOf,whyNot,onFloor} from './layout.js'
export const FAR=5 // how far from the player a thing can be put
// Where the look meets the room: floor, ceiling or a wall. face: the wall's (layout.js facesOf), null on a window front or a rail.
export const spot={x:0,y:0,z:0,far:0,face:null}
export function look(eye,way,start,rm){
  const W=rm.width/2,D=rm.depth/2,low=rm.y||0,top=low+(rm.high||HIGH) // B2074: y, high: of a floor in a home of several
  let far=Infinity,face=null
  const at=v=>v>start&&v<far?(far=v,true):false
  if(way.y<-1e-6)at((low-eye.y)/way.y);if(way.y>1e-6)at((top-eye.y)/way.y)
  if(way.x>1e-6)at((W-eye.x)/way.x);if(way.x<-1e-6)at((-W-eye.x)/way.x)
  if(way.z>1e-6)at((D-eye.z)/way.z);if(way.z<-1e-6)at((-D-eye.z)/way.z)
  const list=facesOf(rm)
  for(let i=0;i<list.length;i++){
    const f=list[i],side=f.r%2,toward=side?way.x:way.z
    if((f.r<2?-toward:toward)<=1e-6)continue
    const t=(f.at-(side?eye.x:eye.z))/toward
    if(!(t>start)||t>far+1e-4)continue
    const u=side?eye.z+way.z*t:eye.x+way.x*t,y=eye.y+way.y*t
    if(u<f.lo||u>f.hi||y<low||y>top)continue
    far=Math.min(far,t);face=f
  }
  if(far===Infinity)far=FAR
  spot.x=eye.x+way.x*far;spot.y=eye.y+way.y*far;spot.z=eye.z+way.z*far;spot.far=far;spot.face=face
  return spot
}
// Which item the look falls on, nearer than `far`; -1: none.
export function pointed(eye,way,start,far,items){
  let best=-1,near=far+.06
  for(let i=0;i<items.length;i++){
    const o=items[i],c=catalog[o.t],q=angle(o),k=Math.cos(q),s=Math.sin(q),y0=lift(o),y1=y0+Math.max(.06,high(o.t))
    const X=eye.x-o.x,Z=eye.z-o.z,px=X*k-Z*s,pz=X*s+Z*k,vx=way.x*k-way.z*s,vz=way.x*s+way.z*k,w=Math.max(.1,c.w/2),d=Math.max(.06,c.d/2)
    let a=start,b=near
    for(let n=0;n<3;n++){
      const p=n===0?px:n===1?eye.y-(y0+y1)/2:pz,v=n===0?vx:n===1?way.y:vz,h=n===0?w:n===1?(y1-y0)/2:d
      if(Math.abs(v)<1e-9){if(Math.abs(p)>h){b=-1;break}continue}
      const t=(-h-p)/v,u=(h-p)/v
      a=Math.max(a,Math.min(t,u));b=Math.min(b,Math.max(t,u))
    }
    if(a<=b&&a<near){near=a;best=i}
  }
  return best
}
// The table or shelf the look falls on, or the nearest within reach of where it falls.
function hostFor(eye,way,start,items){
  let best=null,near=Infinity
  for(const o of items){
    const c=catalog[o.t];if(!c.top)continue
    const y=lift(o)+c.top,t=(y-eye.y)/(way.y||1e-9),q=angle(o)
    const on=t>start&&t<spot.far+.4,x=(on?eye.x+way.x*t:spot.x)-o.x,z=(on?eye.z+way.z*t:spot.z)-o.z
    const u=x*Math.cos(q)-z*Math.sin(q),v=x*Math.sin(q)+z*Math.cos(q)
    const out=Math.hypot(Math.max(0,Math.abs(u)-c.w/2),Math.max(0,Math.abs(v)-c.d/2)),far=out?10+out+Math.abs(spot.y-y):t
    if(out<1.2&&far<near){near=far;best={o,u,v,y}}
  }
  return best
}
const mod=(n,m)=>((n%m)+m)%m
// The item as it would stand: hand {t, r, a, turned (by the player)}, me the player {x, z, a}, fine: in steps of 10 cm.
export function offer(hand,eye,way,start,me,fine,items,rm){
  const o=place(hand,eye,way,start,me,fine,items,rm)
  if(rm.f)o.f=rm.f
  return rm.home?onFloor(o,rm.home):o
}
function place(hand,eye,way,start,me,fine,items,rm){
  const {t}=hand,c=catalog[t],{r,a}=hand
  if(c.at==='wall'){
    let f=spot.face,y=spot.y-(rm.y||0),x=spot.x,z=spot.z
    if(!f){ // at the floor or the ceiling: the wall ahead
      const l=Math.hypot(way.x,way.z)||1
      look({x:me.x,y:(rm.y||0)+1.6,z:me.z},{x:way.x/l,y:0,z:way.z/l},0,rm);f=spot.face;x=spot.x;z=spot.z;y=1.5
    }
    return f?hang(t,f,f.r%2?z:x,y,fine?.1:.25):{t,r:0,x:snap(t,0,x,z,rm).x,z:snap(t,0,x,z,rm).z,y:1.5}
  }
  if(c.at==='top'){
    const host=hostFor(eye,way,start,items)
    if(host){
      const {o,u,v,y}=host,h=catalog[o.t],step=fine?.05:.1,swap=mod(r-(o.r||0),2),w=(swap?c.d:c.w)/2,d=(swap?c.w:c.d)/2
      const to=(n,most)=>Math.max(-most,Math.min(most,Math.round(n/step)*step)),X=to(u,Math.max(0,h.w/2-w)),Z=to(v,Math.max(0,h.d/2-d)),q=angle(o)
      const item={t,r,x:round(o.x+X*Math.cos(q)+Z*Math.sin(q)),z:round(o.z-X*Math.sin(q)+Z*Math.cos(q)),y:round(y-(rm.y||0))}
      if(o.a)item.a=o.a
      return item
    }
    return {t,r,x:round(spot.x),z:round(spot.z),y:0}
  }
  // From above (me null) right where the pointer is; from inside under the look, not further than a few steps.
  if(!me)return fine||a?snapFine(t,r,a,spot.x,spot.z,fine?.1:.5,rm):snap(t,r,spot.x,spot.z,rm)
  let x=spot.x-me.x,z=spot.z-me.z
  const l=Math.hypot(x,z),k=l>FAR?FAR/l:1;x=me.x+x*k;z=me.z+z*k
  const at=(x,z)=>fine||a?snapFine(t,r,a,x,z,fine?.1:.5,rm):snap(t,r,x,z,rm),item=at(x,z)
  const no=q=>rm.home?blocked(onFloor({...q,f:rm.f},rm.home),items,rm.home,me):blocked(q,items,rm,me)
  if(fine||!no(item))return item
  // Taken there: the nearest free place towards the player.
  const n=Math.min(1.5,Math.max(0,l*k-.5))
  for(let u=.25;u<=n;u+=.25){const q=at(x-(x-me.x)/(l*k)*u,z-(z-me.z)/(l*k)*u);if(!no(q))return q}
  return item
}
const round=v=>Math.round(v*1000)/1000||0
// Whether the player stands where a thing one cannot walk through would be.
export function onMe(item,me){
  const c=catalog[item.t];if(c.at!=='floor'||c.flat)return false
  const q=angle(item),x=me.x-item.x,z=me.z-item.z
  return Math.abs(x*Math.cos(q)-z*Math.sin(q))<c.w/2+.34&&Math.abs(x*Math.sin(q)+z*Math.cos(q))<c.d/2+.34
}
export const blocked=(item,items,rm,me)=>whyNot(item,items,rm)||(me&&onMe(item,me)?'Astu ise eest ära':'')
// With its front to the player, so that by a wall its back is to the wall.
export const facing=a=>mod(Math.round(a/(Math.PI/2)),4)
