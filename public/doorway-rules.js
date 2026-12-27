// B1815: a real opening where a vehicle's doors stand open. The bodies are solid shapes joined into one mesh, with the
// shut doors on their sides; here the volume of the doorways and of the saloon is cut out of the triangles, and the plain
// inside seen through the opening is laid in (doorway.js makes one mesh of both). Pure, so a node test looks through.
import {bays,interior,W} from './bus-cabin-rules.js'
import {cabins} from './buswalk-rules.js'
import {shapes} from './transit-kinds-rules.js'
import {late,finish} from './build-steps.js'

// One polygon cut by a plane: the points on the side where sign*(p[axis]-at) is positive (or zero).
function half(poly,axis,at,sign){
  const out=[]
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],a=sign*(p[axis]-at),b=sign*(q[axis]-at)
    if(a>=0)out.push(p)
    if(a>0&&b<0||a<0&&b>0){const k=a/(a-b),c=[0,1,2].map(j=>p[j]+(q[j]-p[j])*k);c[axis]=at;out.push(c)}
  }
  return out
}
// at: 9 numbers a triangle, tint: the same (one colour a triangle; a whole one keeps those of its corners, which a lamp needs). boxes: {low:[x,y,z], high}, what is inside them goes.
// panes: the side walls' faces that look inwards go too (between low and high from the middle, above y), so from the
// doorway one looks out through the windows opposite. axis: the one across the vehicle, 0 or 2.
// spare: a colour (three numbers) whose faces stay whole (B1821: the wheel wells).
export const cut=(...a)=>finish(cutting(...a))
export function* cutting(at,tint,boxes,panes=null,axis=0,spare=null){ // B1982: in steps
  const kept=[],colour=[]
  const put=(poly,t)=>{for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]]){kept.push(...p);colour.push(tint[t],tint[t+1],tint[t+2])}}
  for(let t=0;t<at.length;t+=9){
    if(t%1152===0&&late())yield
    const tri=[0,3,6].map(i=>[at[t+i],at[t+i+1],at[t+i+2]])
    if(panes&&inward(tri,panes,axis))continue
    if(spare?.every((v,k)=>Math.abs(tint[t+k]-v)<1e-4)||boxes.every(({low,high})=>[0,1,2].some(k=>tri.every(p=>p[k]<=low[k])||tri.every(p=>p[k]>=high[k])))){
      for(let k=0;k<9;k++){kept.push(at[t+k]);colour.push(tint[t+k])}
      continue
    }
    let pieces=[tri]
    for(const {low,high} of boxes){
      const next=[]
      for(const poly of pieces){
        if([0,1,2].some(k=>poly.every(p=>p[k]<=low[k])||poly.every(p=>p[k]>=high[k]))){next.push(poly);continue}
        let rest=poly;const outside=[]
        for(let k=0;k<3&&rest.length>2;k++)for(const [v,s] of [[low[k],-1],[high[k],1]]){
          if(rest.length<3)break
          if(rest.some(p=>s*(p[k]-v)>1e-9)){outside.push(half(rest,k,v,s));rest=half(rest,k,v,-s)}
        }
        if(rest.length<3)next.push(poly)
        else next.push(...outside.filter(q=>q.length>2))
      }
      pieces=next
    }
    for(const poly of pieces)put(poly,t)
  }
  return {at:kept,tint:colour}
}
function inward([a,b,c],{low,high,y},k){
  const far=Math.min(...[a,b,c].map(p=>Math.abs(p[k])))
  if(far<low||[a,b,c].some(p=>Math.abs(p[k])>high||p[1]<y))return false
  const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>c[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  return n[k]*Math.sign(a[k])<-.9*Math.hypot(...n)
}
const part=(s,c,x,y,z,w,h,d,o={})=>({s,c,x,y,z,w,h,d,...o})
const ink=0x202838,yellow=0xffcb32,pane=0x305477

// A city bus, trolleybus (12 m) or a tram's section i: the openings on its right (the outside's window grid) and the
// saloon, cut out of the body; the saloon's own parts (bus-cabin-rules.js) without glass and shut doors, and the two
// leaves of each door swung out and aside along the body. B1821: body as in transit-kinds-rules.js. made: it is the one from
// Blender (bus.py, tram.py): a single skin with nothing in it, so only the doorways are cut, and its ends are not those
// of the hand-built one: ends has how far before them the saloon's side walls stop and where it ends altogether.
const ends={front:[.8,.74],rear:[.36,.3],joint:[.3,.28],nose:[1.65,1.6],oldnose:[1.5,1.45]}
const wells=[0x16,0x17,0x1a].map(v=>((v/255+.055)/1.055)**2.4) // the wheel wells' colour, linear as in the baked model
const endOf=(kind,i,n,rear)=>ends[(rear?i<n-1:i>0)?'joint':kind===4?'nose':kind==='old'?'oldnose':rear?'rear':'front']
export function busDoors(kind,i,made=false){
  const c=cabins[kind],holes=[],parts=[],doors=bays(c,i).filter(b=>b.door),pitch=doors[0].w,wide=pitch*.92,top=2.42
  for(const {z} of doors){
    holes.push({low:[1.1,.4,z-wide/2],high:[1.6,top,z+wide/2]})
    for(const s of [-1,1]){
      parts.push(part('box',ink,1.245,(.4+top)/2,z+s*(wide/2+.02),.15,top-.4,.05))
      parts.push(part('box',kind==='old'?0xf3efe2:ink,1.44,1.5,z+s*pitch*.66,.07,2.05,pitch*.42))
      // B1821: the panes glow from dusk on like the shut ones; the old tram's leaves are pale, with two narrow panes.
      for(const [u,v] of kind==='old'?[[-.105,.13],[.105,.13]]:[[0,.34]])parts.push(part('box',pane,1.48,1.56,z+s*pitch*(.66+u),.025,1.75,pitch*v,{pane:made}))
      parts.push(part('box',yellow,1.495,1.2,z+s*pitch*.52,.012,.43,.036))
      for(const y of [.62,2.3])parts.push(part('box',0x8d949c,1.34,y,z+s*pitch*.5,.22,.04,.04))
    }
    parts.push(part('box',ink,1.245,top+.02,z,.15,.05,wide+.1),part('box',0x8f9a8a,1.23,.38,z,.16,.05,wide))
  }
  // The body's corners are cut off from `end` on: there the saloon is narrower, its walls and long pieces end before it.
  const old=[c.L/2*.87-.02,c.L/2-.2],[endF,tipF]=made?endOf(kind,i,c.n).map(v=>c.L/2-v):old,[end,tip]=made?endOf(kind,i,c.n,true).map(v=>c.L/2-v):old,cab=c.cab.x===0&&!i?c.cab.z+c.cab.hz:null
  if(!made)holes.push({low:[-1.2,.44,-end],high:[1.2,2.8,end]},{low:[-1.14,.33,-end],high:[1.14,.44,end]},{low:[-1.05,.33,-tip],high:[1.05,2.62,-end]},{low:[-1.05,.33,end],high:[1.05,2.62,tip]})
  for(const s of [-1,1])for(const [y,p] of [[c.floor-.02,0x3f7f6e],[2.6,0xeceeee]]){const [e,t]=s<0?[endF,tipF]:[end,tip];parts.push(part('box',p,0,y,s*(e+t)/2,2.1,.04,t-e,{inside:true}))}
  for(const q of interior(c,i)){
    if(!['hard','cloth','glow'].includes(q.m)||q.s==='ring')continue
    // The shut leaves' middle rubber and yellow edge, as the rider sees them from within.
    if(q.x>W&&q.h>1.5&&doors.some(b=>Math.abs(q.z-b.z)<wide/2-.1))continue
    const broad=Math.abs(q.x)+q.w/2>1.06,lying=q.s==='tube'&&!!q.rx,long=lying?q.h:q.d,lo=Math.max(broad?-endF:-tipF,q.z-long/2),hi=Math.min(broad?end:tip,q.z+long/2)
    if(hi-lo<.004||q.z<-tipF||q.z>tip||cab!==null&&q.z<cab-.11&&Math.abs(q.x)<.6)continue
    const z=(lo+hi)/2
    // Below the knee the outer skin leans in: the floor stops short of it and the walls begin above it.
    let {x,y,w,h}=q
    if(broad&&y-h/2<.46){
      if(y+h/2>.6){h=y+h/2-.46;y=.46+h/2}
      else{const l=Math.max(-1.13,x-w/2),r=Math.min(1.13,x+w/2);x=(l+r)/2;w=r-l}
    }
    if(w<=0)continue
    parts.push({...q,x,y,w,h:lying?hi-lo:h,z,d:lying?q.d:hi-lo,s:q.s==='tube'?'tube':'box',c:q.m==='cloth'?0x2b4478:q.c,inside:true,glow:q.m==='glow'})
  }
  // B1821: over a wheel the saloon has its housing: the wall there would show through the arch from outside.
  for(const [a] of made&&shapes[kind].axles?.[i]||[]){
    const r=.6,top=1.08
    for(const q of [...parts]){
      if(!q.inside||Math.abs(q.x)+q.w/2<.82||q.y-q.h/2>top||q.z+q.d/2<a-r||q.z-q.d/2>a+r)continue
      parts.splice(parts.indexOf(q),1)
      const add=(z0,z1,y0=q.y-q.h/2)=>{const h=q.y+q.h/2-y0;if(z1-z0>.01&&h>.01)parts.push({...q,z:(z0+z1)/2,d:z1-z0,y:y0+h/2,h})}
      if(Math.abs(q.x)-q.w/2<.7&&q.w>1){parts.push({...q,w:1.56,x:0});for(const s of [-1,1])for(const [u,v] of [[q.z-q.d/2,a-r],[a+r,q.z+q.d/2]])if(v-u>.01)parts.push({...q,x:s*.93,w:.3,z:(u+v)/2,d:v-u});continue}
      add(q.z-q.d/2,a-r);add(Math.max(a-r,q.z-q.d/2),Math.min(a+r,q.z+q.d/2),Math.max(top,q.y-q.h/2));add(a+r,q.z+q.d/2)
    }
    for(const s of [-1,1])parts.push(part('box',0x5d6572,s*.77,.71,a,.02,.74,2*r,{inside:true}),part('box',0x5d6572,s*.97,1.09,a,.42,.02,2*r,{inside:true}))
  }
  return {holes,parts,panes:made?null:{low:1.2,high:1.4,y:.5},spare:made?wells:null,floor:c.floor,ceil:c.ceil}
}
// The intercity coach: one door at the front right with steps up to the floor over the hold, seats two and two, lockers.
export const coachDoor={z:-5.55,w:.96,low:.5,high:2.95}
export function coachDoors(made=false){
  const c=cabins[8],{z,w,low,high}=coachDoor,F=c.floor,C=3.2,front=made?-6.2:-6.72,back=made?6.42:6.6,parts=[],add=(...a)=>parts.push({...part(...a),inside:true})
  const holes=[{low:[.5,low,z-w/2],high:[1.5,high,z+w/2]},...made?[]:[{low:[-1.2,F-.04,front],high:[1.2,C+.04,back]}]]
  add('box',0x7a5c3e,0,F-.02,(z+w/2+back)/2,2.4,.04,back-z-w/2);add('box',0x3a3f47,-.35,F-.02,z,1.7,.04,w);add('box',0x3a3f47,0,F-.02,(front+z-w/2)/2,2.4,.04,z-w/2-front)
  // Two steps up from the door, their yellow edges, the well's walls.
  for(const [k,y] of [[0,.55],[1,.92]]){add('box',0x4a5059,1.02-k*.3,y-.03,z,.34,.06,w);add('box',yellow,1.18-k*.3,y+.003,z,.03,.01,w);add('box',0x5d6572,.86-k*.3,y+.16,z,.02,.36,w)}
  for(const s of [-1,1])add('box',0x5d6572,.88,(low+F)/2,z+s*(w/2+.01),.78,F-low,.02)
  add('box',0xeceeee,0,C+.02,(front+back)/2,2.4,.04,back-front)
  for(const d of [-1,1]){
    const from=d>0?z+w/2:front
    add('box',0xcfd2d6,d*1.2,(F+2)/2,(from+back)/2,.04,2-F,back-from);add('box',0xd8dadd,d*1,C-.2,(from+back)/2+.6,.42,.3,back-from-1.2)
    add('box',0xfff6df,d*.4,C-.01,.4,.12,.02,back-front-2,{glow:true})
  }
  for(const s of c.seats){add('box',0x473a6b,s.x,F+.44,s.z,s.hx*2-.04,.14,.44);add('box',0x473a6b,s.x,F+.86,s.z+.22,s.hx*2-.05,.78,.1)}
  // The driver's seat and wheel, and the dashboard.
  add('box',0x2b2f36,-.66,F+.35,-5.9,.5,.7,.5);add('box',0x2b2f36,-.66,F+.9,-5.68,.48,.7,.1);add('box',0x2c3038,0,F+.45,front+.12,2.3,.7,.3)
  add('tube',yellow,.42,(F+2.9)/2,z+w/2,.04,2.9-F,.04)
  // The door swung out and aside to the front of its opening, as on every coach: outwards and along the side.
  parts.push(part('box',ink,1.42,1.72,z+w*.98,.05,2.5,w),part('box',made?pane:0x1b2735,1.45,1.9,z+w*.98,.02,1.9,w-.16,{pane:made}),part('box',0x8d949c,1.34,2.7,z+w*.55,.16,.04,.04))
  for(const s of [-1,1])parts.push(part('box',ink,1.24,(low+high)/2,z+s*(w/2+.02),.12,high-low,.05))
  return {holes,parts,panes:made?null:{low:1.2,high:1.31,y:F},spare:made?wells:null,floor:F,ceil:C}
}
// A train car as trains-art.js builds it: x along it, the cab towards +x, its doors open on side (+1: larger z). length:
// over the gangways, end: where the straight body ends before a cab's nose. made: the colour of the leaves of the one from Blender
// (train.py), a single skin with nothing in it.
export const trainFloor=.62
export function trainDoors(doors,length,end,side,made=false){
  const F=trainFloor,C=2.95,W=1.41,w=1.5,top=2.86,from=-length/2+.4,to=end-.1,mid=(from+to)/2,parts=[],add=(...a)=>parts.push({...part(...a),inside:true})
  const holes=made?[]:[{low:[from,F-.03,-1.36],high:[to,C+.03,1.36]}]
  add('box',0x4b535c,mid,F-.015,0,to-from,.03,2.72);add('box',0xe4e6e7,mid,C+.015,0,to-from,.03,2.72)
  add('box',0xfff6df,mid,C-.005,0,to-from-1,.02,.3,{glow:true})
  for(const x of [from,to])add('box',0xd4d7d9,x,(F+C)/2,0,.05,C-F,2.7)
  for(const s of [-1,1]){
    const open=s===side?doors:[];let u=from
    for(const x of [...open,null]){
      const v=x==null?to:x-w/2
      add('box',0xd4d7d9,(u+v)/2,(F+1.55)/2,s*1.35,v-u,1.55-F,.04);u=x==null?u:x+w/2
    }
    add('box',0xd4d7d9,mid,(2.78+C)/2,s*1.35,to-from,C-2.78,.04)
  }
  for(const x of doors){
    holes.push(side>0?{low:[x-w/2,F-.03,1.2],high:[x+w/2,top,1.7]}:{low:[x-w/2,F-.03,-1.7],high:[x+w/2,top,-1.2]})
    add('box',yellow,x,F+.004,side*1.3,w,.008,.12)
    for(const s of [-1,1]){
      add('tube',0xf2b705,x+s*.95,(F+C)/2,side*1.02,.045,C-F,.045)
      // The leaves slide out and aside along the body.
      parts.push(part('box',made||0xd8dad6,x+s*1.16,1.75,side*1.5,.77,2.3,.05),part('box',made?pane:0x1c2026,x+s*1.16,2.05,side*1.53,.4,1.25,.02,{pane:!!made}),part('box',ink,x+s*(w/2+.02),(F+top)/2,side*1.4,.05,top-F,.12))
    }
    add('tube',0xf2b705,x,(F+C)/2,0,.045,C-F,.045)
  }
  // Seats two and two facing one another, clear of the vestibules.
  for(let x=from+.7;x<to-.6;x+=.95)if(!doors.some(d=>Math.abs(d-x)<1.35)){
    const way=Math.round((x-from)/.95)%2?1:-1
    for(const s of [-1,1]){add('box',0x35507c,x,F+.44,s*.83,.46,.13,.96);add('box',0x35507c,x-way*.25,F+.86,s*.83,.1,.74,.96)}
  }
  return {holes,parts,panes:made?null:{low:1.36,high:1.5,y:F},spare:made?wells:null,floor:F,ceil:C,axis:2}
}
