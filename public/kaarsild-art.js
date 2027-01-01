// B1782: Kaarsild as it is drawn: the slab with its cross beams, the tie beam between the walkways, the arch on its
// hangers, dark steel railings and the stone posts at their ends. Modelled here from the numbers of kaarsild-rules.js, in the
// tile's one mesh of bridges (bridge-strip.js), so it costs no draw call of its own. Each of the two tiles it lies in
// draws, and holds the solids of, its own part.
import {datum} from './streets.js'
import {long,heading,world,deck,deckAt,arch,archTop,archUnder,beam,beamTop,block,blockEnd,hangers,hangerSpots,railing,posts,solids,topAt} from './kaarsild-rules.js'

const TOP=.05 // the slab's top under the walkways' own surface
export function kaarsild(t,mesh,ground){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z,here=(s,v=0)=>{const q=world(s,v);return own(q.x,q.z)}
  const sn=Math.sin(heading),cs=Math.cos(heading)
  const P=(s,v,y)=>{const q=world(s,v);return [q.x,y-datum,q.z]}
  // A direction: along the bridge, sideways, up.
  const D=(a,v,y)=>{const l=Math.hypot(a,v,y)||1;return [(sn*a-cs*v)/l,y/l,(cs*a+sn*v)/l]}
  const slope=(f,s)=>(f(s+.05)-f(s-.05))/.1
  // A bar from s0 to s1 between v0 and v1 whose top and bottom follow two curves, smooth along it.
  const bar=(s0,s1,v0,v1,low,high,tint,{caps=false,bottom=true,top=true,level=false}={})=>{
    const mid=(s0+s1)/2,q=world(mid,(v0+v1)/2);mesh.low(ground(q.x,q.z))
    const n=(f,s,up)=>{const k=level?0:slope(f,s);return up?D(-k,0,1):D(k,0,-1)}
    for(const [v,side] of [[v0,-1],[v1,1]])mesh.quad(P(s0,v,low(s0)),P(s1,v,low(s1)),P(s1,v,high(s1)),P(s0,v,high(s0)),D(0,side,0),D(0,side,0),tint)
    if(top)mesh.quad(P(s0,v0,high(s0)),P(s1,v0,high(s1)),P(s1,v1,high(s1)),P(s0,v1,high(s0)),n(high,s0,true),n(high,s1,true),tint)
    if(bottom)mesh.quad(P(s0,v0,low(s0)),P(s1,v0,low(s1)),P(s1,v1,low(s1)),P(s0,v1,low(s0)),n(low,s0,false),n(low,s1,false),tint,.86)
    if(caps)for(const [s,dir] of [[s0,-1],[s1,1]])mesh.quad(P(s,v0,low(s)),P(s,v1,low(s)),P(s,v1,high(s)),P(s,v0,high(s)),D(dir,0,0),D(dir,0,0),tint)
  }
  // B2383: the same bar for a boat: its underside, or a wall down to the ground.
  const nx=-cs,nz=sn,station=s=>({...world(s,0),nx,nz})
  const under=(s0,s1,v0,v1,low)=>{const y=low&&[low(s0),low(s0),low(s1),low(s1)].map(h=>h-datum);mesh.span(station(s0),station(s1),{e:[v1,-v0,v1,-v0],y:y||[0,0,0,0],wall:!low})}
  const pieces=(a,b,step,fn)=>{const n=Math.max(1,Math.round((b-a)/step));for(let k=0;k<n;k++){const s0=a+(b-a)*k/n,s1=a+(b-a)*(k+1)/n;if(here((s0+s1)/2))fn(s0,s1,k,n)}}
  const at=(f,d)=>s=>f(s)+d
  // The slab, a rim along its edges and the deep beam under the arch.
  pieces(0,long,4.1,(s0,s1,k,n)=>{
    bar(s0,s1,-deck.half,deck.half,at(deckAt,-deck.slab),at(deckAt,-TOP),'white',{caps:!k||k===n-1})
    for(const v of [-1,1])bar(s0,s1,v>0?deck.half-.24:-deck.half,v>0?deck.half:-deck.half+.24,at(deckAt,-TOP),at(deckAt,.07),'white',{bottom:false,caps:!k||k===n-1})
    under(s0,s1,-deck.half,deck.half,at(deckAt,-deck.slab));under(s0,s1,-.6,.6,at(deckAt,-1))
    bar(s0,s1,-.6,.6,at(deckAt,-1),at(deckAt,-deck.slab),'white',{top:false})
    bar(s0,s1,-beam.width/2,beam.width/2,at(deckAt,-TOP),beamTop,'white',{bottom:false})
  })
  // Under each hanger a cross beam out to the slab's edges, and on the tie beam a plinth for the hanger's foot.
  for(const s of hangerSpots)if(here(s)){
    for(const v of [-1,1]){const a=.6*v,b=(deck.half-.5)*v;under(s-.15,s+.15,Math.min(a,b),Math.max(a,b),at(deckAt,-.62));bar(s-.15,s+.15,Math.min(a,b),Math.max(a,b),at(deckAt,-.62),at(deckAt,-deck.slab),'white',{caps:true,top:false,level:true})}
    if(archUnder(s)<beamTop(s)+.35)continue
    bar(s-.6,s+.6,-beam.width/2-.03,beam.width/2+.03,at(beamTop,-.25),at(beamTop,.09),'white',{caps:true,bottom:false})
    const top=()=>archUnder(s)+.12,low=()=>beamTop(s)
    bar(s-hangers.along/2,s+hangers.along/2,-hangers.across/2,hangers.across/2,low,top,'white',{caps:true,top:false,bottom:false,level:true})
  }
  // The arch, down to where it goes into the tie beam, and the blocks at its feet.
  pieces(blockEnd,long-blockEnd,1.9,(s0,s1)=>bar(s0,s1,-arch.width/2,arch.width/2,s=>Math.max(archUnder(s),beamTop(s)-.1),archTop,'white'))
  for(const [s0,s1] of [[-block.out,blockEnd],[long-blockEnd,long+block.out]])if(here((s0+s1)/2)){
    const q=world(s0<0?s0:s1,0),low=Math.min(ground(q.x,q.z)+datum,deckAt(s0))-.4
    under(s0,s1,-arch.width/2,arch.width/2)
    bar(s0,s1,-arch.width/2,arch.width/2,()=>low,topAt,'white',{caps:true,bottom:false})
  }
  // The abutments, down into the banks.
  for(const s of [.45,long-.45])if(here(s)){
    const low=Math.min(...[-3,0,3].map(v=>{const q=world(s<9?1.2:long-1.2,v);return ground(q.x,q.z)}))+datum-.6
    if(low<deckAt(s)-.9)under(s-.45,s+.45,-deck.half+.15,deck.half-.15)
    if(low<deckAt(s)-.9)bar(s-.45,s+.45,-deck.half+.15,deck.half-.15,()=>low,at(deckAt,-deck.slab),'white',{caps:true,top:false,bottom:false,level:true})
  }
  for(const v of [-posts.at,posts.at])for(const s of [-posts.along/2,long+posts.along/2])if(here(s)){
    const q=world(s,v),low=Math.min(ground(q.x,q.z)+datum,deckAt(s))-.5
    under(s-posts.along/2,s+posts.along/2,v-posts.across/2,v+posts.across/2)
    bar(s-posts.along/2,s+posts.along/2,v-posts.across/2,v+posts.across/2,()=>low,at(deckAt,posts.high),'white',{caps:true,bottom:false,level:true})
  }
  // The railings: a post every two metres, a broad handrail and three thin bars. Thin things cast no shadow (B1923).
  mesh.thin(true)
  for(const v of [-railing.at,railing.at]){
    pieces(0,long,4.1,(s0,s1)=>{
      bar(s0,s1,v-.05,v+.05,at(deckAt,railing.high-.06),at(deckAt,railing.high),'dark')
      for(const h of [.3,.56,.82])bar(s0,s1,v-.012,v+.012,at(deckAt,h),at(deckAt,h+.025),'dark',{bottom:false})
    })
    const n=Math.round(long/railing.post)
    for(let k=0;k<=n;k++){const s=long*k/n;if(here(s))bar(s-.035,s+.035,v-.035,v+.035,deckAt,at(deckAt,railing.high-.05),'dark',{caps:true,top:false,bottom:false,level:true})}
  }
  mesh.thin(false)
  for(const b of solids(datum))if(own(b.x,b.z))t.solids.push(b)
  // The lamps under the arch shine down its hangers after dark (night.js), every third of them.
  for(let k=0;k<hangerSpots.length;k+=3)if(here(hangerSpots[k])){const s=hangerSpots[k],q=world(s,0);(t.lamps??=[]).push([q.x,Math.max(archUnder(s),beamTop(s)+.6)-datum-.1,q.z,0,0,true])}
}
