// B1532: where a bridge may stand on the ground. A pier, an abutment or a ramp wall never stands on a lane
// of a road, a track or a measured carriageway passing under the bridge, only beside it or on the median.
import {carrier,common,deckLevel,madeFor,nearest} from './grades.js'
import {late,finish} from './build-steps.js'

// Distance from x,z to a polyline.
export function apart(line,x,z){
  let best=Infinity
  for(let i=0;i<line.length;i++){
    const [ax,az]=line[i],[bx,bz]=line[i+1]||line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    const f=len2?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)):0
    best=Math.min(best,Math.hypot(x-ax-dx*f,z-az-dz*f))
  }
  return best
}
// What passes under deck g (a grades.js deck line, or a rail bridge's, whose own tracks run through its ends):
// the tile's ways, tracks and measured road corridors with their widths, piece by piece. A way the deck carries is
// its own road, and so is a piece heading along the deck inside its corridor (an OSM way running on past the
// ramp); a way on another deck stays in with that deck, so it counts only where it runs well below g. pad: the room
// kept between a pier's face and a carriageway's edge. measured: the rail ends are the ALS abutments, so under a
// rail bridge only the OSM ways count, without the measured corridors (pavements and shoulders too) or room.
export const roadsUnder=(...a)=>finish(roadsBelow(...a))
// B1982: a way at a time: whether a deck carries it took up to 10 ms of a tile with many.
export function* roadsBelow(t,g,{rails=true,measured=true,pad=.4}={}){
  const out=[],grades=t.grades||[]
  const own=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],p=nearest(g.line,...m)
    if(!p||p.d>g.half)return false
    const q=nearest(g.line,m[0]+dx/l,m[1]+dz/l)
    return Math.abs(q.s-p.s)>.9 // within 25 degrees of the line
  }
  // Only the pieces near the line, each with its box for a quick miss (a tile's ways are many, a deck's pieces too).
  const xs=g.line.map(p=>p[0]),zs=g.line.map(p=>p[1]),m=g.half+12,box=[Math.min(...xs)-m,Math.max(...xs)+m,Math.min(...zs)-m,Math.max(...zs)+m]
  const add=(line,width,on,ramps)=>{
    for(let i=1;i<line.length;i++){
      const [a,b]=[line[i-1],line[i]],reach=width/2+pad,x0=Math.min(a[0],b[0])-reach,x1=Math.max(a[0],b[0])+reach,z0=Math.min(a[1],b[1])-reach,z1=Math.max(a[1],b[1])+reach
      if(x1<box[0]||x0>box[1]||z1<box[2]||z0>box[3]||own(a,b))continue
      out.push({line:[a,b],reach,on,ramps,x0,x1,z0,z1})
    }
  }
  // B1927: a street that comes down from a deck on a ramp of its own is up there with it, and passes under neither.
  const ramps=grades.filter(r=>r.ramp)
  for(const w of t.ways||[]){if(late())yield;const c=carrier(grades,w);if(c!==g)add(w.line,w.width,c,!c&&ramps.length?ramps.filter(r=>madeFor(r,w)):null)}
  if(rails)for(const l of t.rails||[]){if(late())yield;add(l,3.3,null)}
  if(measured)for(const r of grades)if(r.kind==='road'){if(late())yield;add(r.line,r.width,null)}
  return out
}
// Whether a lane passing under at height y (game metres; Infinity for any) lies within r of x,z.
export function onLane(roads,x,z,r,y=Infinity){
  return roads.some(o=>x>o.x0-r&&x<o.x1+r&&z>o.z0-r&&z<o.z1+r&&apart(o.line,x,z)<r+o.reach&&(!o.on||(deckLevel(o.on,x,z,-Infinity,Infinity)??-Infinity)<y-3)&&!o.ramps?.some(g=>{const p=nearest(g.line,x,z);return p&&p.s<g.length-.01&&p.h>y-3}))
}
// Whether a footprint w wide across heading (ux,uz) and r long along it, at x,z, touches a lane: sampled
// every metre across.
export function blocks(roads,x,z,ux,uz,w,r,y){
  const n=Math.max(1,Math.ceil(w)),m=w/2+r
  roads=roads.filter(o=>x>o.x0-m&&x<o.x1+m&&z>o.z0-m&&z<o.z1+m) // B1771: those near it, once for all the samples
  if(!roads.length)return false
  for(let k=0;k<=n;k++){const o=-w/2+w*k/n;if(onLane(roads,x-uz*o,z+ux*o,r,y))return true}
  return false
}

// The pieces of a deck line every `piece` metres that keep(x,z) wants: the deck top, the gap to the ground
// (ground(x,z)), whether it is a ramp wall filled to the ground, the slab's depth and whether a pier stands under
// it. A pier is due every `every` metres and moves on to the next piece off the lanes under it, decided in plan
// alone so the tiles a line crosses agree. Over a lane the deck stays open with a slab thin enough to leave
// `clear`, never a wall.
// B1734: deckSteps() is the same with pauses, for the tile build.
export const deckPieces=(...a)=>finish(deckSteps(...a))
// B1771: the pieces fill the line from end to end. They used to start anew at every point of the line and be 4 m long
// each, so along a measured line (a point every 5.7 m) 1.4 m of every 5.7 had no beam. i: the piece's number along the
// line, the same in every tile and in deck-ribbon.js cuts(). wide(i): how wide the deck is drawn there. out.roads: what
// passes under.
export const PIECE=4
export function* deckSteps(t,g,ground,keep=()=>true,{piece=PIECE,slab=1.2,clear=4.5,every=32,wide=()=>0}={}){
  const roads=yield* roadsBelow(t,g),out=Object.assign([],{roads})
  let number=0
  let due=false // B1771: over the whole line: one due at the end of a short stretch was forgotten
  for(let j=1;j<g.line.length;j++){
    const [ax,az,ah,as]=g.line[j-1],[bx,bz,bh,bs]=g.line[j],len=bs-as
    if(len<.1)continue
    const ux=(bx-ax)/len,uz=(bz-az)/len,n=Math.max(1,Math.round(len/piece)),long=len/n
    for(let k=0;k<n;k++){
      if(late())yield
      const d=(k+.5)*long,i=number++
      const x=ax+ux*d,z=az+uz*d,s=as+d,y=ah+(bh-ah)*d/len,mine=keep(x,z)
      if(Math.floor(s/every)!==Math.floor((s-long)/every))due=true
      if(!mine&&!due)continue // another tile's, and no pier to find a place for
      const over=blocks(roads,x,z,ux,uz,Math.max(g.width-1.6,wide(i)),long/2+.15,y)
      const pier=due&&!over&&!blocks(roads,x,z,ux,uz,2.2,.7,y)
      if(pier)due=false
      if(!mine)continue
      const base=ground(x,z),at=e=>common(t.grades,g,x+ux*e,z+uz*e,base,Infinity),top=at(0)-.2
      let gap=top-base
      // B1771: a piece whose middle lies on the abutment while one end is already in the air is a piece all the same.
      if(gap<.2)for(const e of [-long/2,long/2])gap=Math.max(gap,y+(bh-ah)*e/len-.2-ground(x+ux*e,z+uz*e))
      if(gap<.2)continue
      const p={i,x,z,a:Math.atan2(ux,uz),top,gap,long,tilt:pier?(at(1)-at(-1))/2:(bh-ah)/len,slab,wall:false,pier:false}
      if(over)p.slab=Math.max(.3,Math.min(slab,gap-clear))
      // B1606: a deck over water (bridge-decks.json) never stands on a wall: the river flows under it, between piers.
      else if(g.water&&gap<clear+slab){p.slab=Math.max(.3,Math.min(slab,gap-.6));p.pier=pier&&gap>slab+1}
      else if(gap<clear+slab)p.wall=true
      else p.pier=pier
      out.push(p)
    }
  }
  return out
}
// B1532: how far each end of a rail bridge's abutment (`width` across, `thick` along) moves out along the bridge so
// it does not stand on a lane: [from end, to end] in metres, at most `most`.
export function abutmentShift(t,b,thick=1.2,most=20){
  const [[ax,az],[bx,bz]]=[b.from,b.to],len=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/len,uz=(bz-az)/len,far=most+10
  // The bridge as a line on past its ends, so a path along the embankment is its own, not one under it.
  const line=[[ax-ux*far,az-uz*far,b.y,0],[bx+ux*far,bz+uz*far,b.y,len+2*far]]
  const roads=roadsUnder(t,{line,half:b.width/2+2},{rails:false,measured:false,pad:0})
  return [-1,1].map(side=>{
    const [ex,ez]=side<0?b.from:b.to
    for(let e=0;e<=most;e++){
      const o=thick/2+e
      if(!blocks(roads,ex+ux*side*o,ez+uz*side*o,ux,uz,b.width+1,thick/2,b.y))return e
    }
    return 0 // nowhere clear near: leave it where it was measured
  })
}
