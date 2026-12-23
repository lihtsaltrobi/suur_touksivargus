// B1035: buses, trolleybuses and trams keep one shared timetable (B979) and never see each other, so
// where their paths cross or run together two of them could stand in the same spot. This plans, once
// offline (tools/plan-transit.mjs), each line's minute and a hold at stops: extra seconds a vehicle
// waits so that it never meets another. Every line sends a vehicle each headway, so the whole network
// repeats every headway seconds and one hold per stop serves every departure. The holds go out with the routes, so every browser agrees.
import {shapes,isLong,bulk as long} from '../public/transit-kinds-rules.js'
import {point,timetable,reachAt,wait,start,headway,dwell} from '../public/transit.js'

// The holds as the line's own waits at its stops (B1039 per-line timing).
const set=r=>{r.waits=r.hold.map(h=>dwell+h);r.plan=null}
// Body length, sections and lane offset as buses.js draws them (transit-kinds-rules.js; a tram as the longer of its two);
// other modes look like a bus.
const bodyFor=r=>shapes[isLong(r)?'long':r.mode]||shapes[1]
// step: metres between lane points; touch: lane points closer than this put two bodies side by side
// (2.5 m wide each, 60 cm to spare for bodies cutting a curve); most: the longest hold; pad: seconds kept clear on each side.
const step=2,touch=3.1,most=240,pad=.6
// Metres of route a whole vehicle covers behind its front.
export const bulk=r=>long(bodyFor(r))
// Two boxes {x,z,a,hl,hw} (yaw a facing -z at zero) overlap unless an axis of either separates them.
export function overlap(a,b){
  const ax=[Math.cos(a.a),-Math.sin(a.a)],az=[-Math.sin(a.a),-Math.cos(a.a)],bx=[Math.cos(b.a),-Math.sin(b.a)],bz=[-Math.sin(b.a),-Math.cos(b.a)]
  const dx=b.x-a.x,dz=b.z-a.z
  for(const [ux,uz] of [ax,az,bx,bz]){
    const ra=a.hw*Math.abs(ax[0]*ux+ax[1]*uz)+a.hl*Math.abs(az[0]*ux+az[1]*uz)
    const rb=b.hw*Math.abs(bx[0]*ux+bx[1]*uz)+b.hl*Math.abs(bz[0]*ux+bz[1]*uz)
    if(Math.abs(dx*ux+dz*uz)>=ra+rb)return false
  }
  return true
}
// Where the routes meet: for each route and each lane point step metres apart, the stretches of the
// other routes' lanes within touch of it, as [other, from, to] in metres along each route.
export function zones(routes){
  const cell=4,grid=new Map(),pts=routes.map((r,ri)=>{
    const {side}=bodyFor(r),out=[]
    for(let j=0;j*step<=r.length;j++){
      const q=point(r,j*step,side),key=Math.floor(q.x/cell)*65536+Math.floor(q.z/cell)
      out.push(q.x,q.z)
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push(ri,j)
    }
    return out
  })
  return routes.map((r,ri)=>{
    const own=pts[ri],list=[]
    for(let j=0;j*2<own.length;j++){
      const x=own[2*j],z=own[2*j+1],gx=Math.floor(x/cell),gz=Math.floor(z/cell),hits=[]
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const c=grid.get((gx+u)*65536+gz+v)
        if(c)for(let n=0;n<c.length;n+=2){
          const oi=c[n],m=c[n+1],o=pts[oi]
          // A vehicle's own body is no meeting, nor a line's next departure on the same stretch.
          if(oi===ri&&Math.abs(m-j)*step<120)continue
          if((o[2*m]-x)**2+(o[2*m+1]-z)**2<touch*touch)hits.push(oi,m)
        }
      }
      // Join each route's points into stretches.
      const out=[]
      for(let n=0;n<hits.length;n+=2){
        const oi=hits[n],m=hits[n+1]*step,z=out.find(e=>e[0]===oi&&m>=e[1]-3*step&&m<=e[2]+3*step)
        if(z){z[1]=Math.min(z[1],m);z[2]=Math.max(z[2],m)}else out.push([oi,m,m])
      }
      list.push(out.map(([oi,a,b])=>[oi,a-step,b+step]))
    }
    return list
  })
}
// When the front of r is first at d and last at d, in seconds after its departure reached the
// first stop. It does not exist before the first stop.
function times(r,d){
  const {arrive,gone}=timetable(r),{stops}=r,n=stops.length
  if(d>=r.length)return [arrive[n],gone]
  d=Math.max(d,stops[0])
  let l=0
  while(l+1<n&&stops[l+1]<=d)l++
  const go=arrive[l]+wait(r,l),t=go+reachAt(r,l,d-stops[l])
  return [d===stops[l]?arrive[l]:t,t]
}
// The span of server time, inside one headway, when the body of r covers some of [a,b].
function span(r,a,b){return [times(r,a)[0]+start(r,0)-pad,times(r,b+bulk(r))[1]+start(r,0)+pad]}
// Seconds [x0,x1] shares with [y0,y1] repeated every headway.
export function meets(x0,x1,y0,y1){
  let t=0
  for(let m=Math.floor((x0-y1)/headway)+1;y0+headway*m<x1;m++)t+=Math.min(x1,y1+headway*m)-Math.max(x0,y0+headway*m)
  return t
}
// Holds for every route, in the order given (who goes first keeps its times), so that no two
// vehicles' bodies share a lane point at the same moment. Each leg takes the shortest hold at its
// stop that keeps it clear; where none does, the search steps back a leg and tries that stop's next
// clear hold (at most tries spans per route). Sets r.hold, r.waits and r.offset; returns the
// seconds of meeting it could not avoid in one headway. Only lines on the common headway. Lines
// that still meet one are planned again twice, against all the others.
export function plan(routes,order=routes.map((r,i)=>i),tries=2e5,shifts=12){
  const near=zones(routes),done=new Set(),left=new Map()
  const place=ri=>{
    const r=routes[ri],{stops}=r,n=stops.length,was=r.hold&&{offset:r.offset,hold:[...r.hold]}
    r.hold=new Array(n).fill(0);set(r)
    // The other routes' spans at each meeting of each leg, from their own fixed timetables.
    const checks=stops.map((s,i)=>{
      const end=i+1<n?stops[i+1]:r.length,out=[]
      // Every lane point its body covers while its front is on this leg.
      for(let j=Math.max(0,Math.floor((s-bulk(r))/step));j*step<=end&&j<near[ri].length;j++)for(const z of near[ri][j]){
        // Its own stretches further on are not timed yet; its own earlier ones move with it.
        if(z[0]===ri?z[2]+bulk(r)>s:!done.has(z[0]))continue
        const y=z[0]===ri?[NaN,NaN]:span(routes[z[0]],z[1],z[2])
        out.push(j*step,j*step+step,y[0],y[1],z[1],z[2])
      }
      return out
    })
    const cost=(i,h)=>{
      r.hold[i]=h;set(r)
      return clash(i)
    }
    const clash=i=>{
      const c=checks[i];let bad=0
      for(let k=0;k<c.length;k+=6){
        const [x0,x1]=span(r,c[k],c[k+1]),y=c[k+2]===c[k+2]?[c[k+2],c[k+3]]:span(r,c[k+4],c[k+5])
        bad+=meets(x0,x1,y[0],y[1])
      }
      return bad
    }
    // The holds leg by leg; returns how many meetings it could not avoid.
    const search=()=>{
      let i=0,floor=0,budget=tries,left=0
      const from=new Array(n+1).fill(0)
      r.hold.fill(0)
      while(i<n){
        let h=from[i]
        for(;h<=most&&budget>0;h++){budget-=checks[i].length/6+1;if(!cost(i,h))break}
        if(h<=most&&budget>0){r.hold[i]=h;from[i]=h+1;i++;from[i]=0;continue}
        r.hold[i]=0
        // Back to the leg before, to try its next clear hold.
        if(budget>0&&i>floor){i--;continue}
        // Out of tries: the hold with fewest meetings, and no stepping back past it.
        let best=null
        for(let h=0;h<=most;h++){const c=cost(i,h);if(!best||c<best.c)best={h,c}}
        r.hold[i]=best.h;set(r);left+=best.c
        i++;floor=i;from[i]=0;budget=tries
      }
      set(r)
      return left
    }
    // A second look keeps the old plan unless the new one meets less.
    let before=Infinity
    if(was){r.offset=was.offset;r.hold=[...was.hold];set(r);before=stops.reduce((c,s,i)=>c+clash(i),0)}
    // First the line's own minute in the headway: the few shifts that meet the fewest without
    // holds, then the one of those whose holds leave the fewest meetings and the least waiting.
    const base=r.base??=r.offset||0,top=[]
    for(let s=0;s<headway;s+=2){
      r.offset=(base+s)%headway;set(r)
      const bar=top.length<shifts?Infinity:top.at(-1).c
      let c=0
      for(let i=0;i<n&&c<bar;i++)c+=clash(i)
      if(c<bar){top.push({s,c});top.sort((a,b)=>a.c-b.c||a.s-b.s);top.length=Math.min(top.length,shifts)}
    }
    let best=null
    for(const {s} of top){
      r.offset=(base+s)%headway;set(r)
      const left=search(),idle=r.hold.reduce((a,b)=>a+b,0)
      if(!best||left<best.left||left===best.left&&idle<best.idle)best={s,left,idle,hold:[...r.hold]}
      if(!left&&!idle)break
    }
    if(best.left<before){r.offset=(base+best.s)%headway;r.hold=best.hold;left.set(ri,best.left)}
    else{r.offset=was.offset;r.hold=was.hold;left.set(ri,before)}
    set(r)
    done.add(ri)
  }
  for(const ri of order)place(ri)
  // Then the lines that still meet one, now against every other line's final times.
  for(let round=0;round<2;round++)for(const ri of order)if(left.get(ri)>0)place(ri)
  return [...left.values()].reduce((a,b)=>a+b,0)
}
