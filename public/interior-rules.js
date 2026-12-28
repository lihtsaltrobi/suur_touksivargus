// B1529: a place's room stands inside its own house in the city, behind the door one walks through, instead of
// being a separate room one is moved to. Pure: where the room goes, whether it fits, which rooms are built.
//
// The room is places.js's plain room (furnish): 14 x 15 m inside walls 0.4 m thick, the counter at -z and the
// street door at +z. Its frame stands so that the outer face of the front wall is 5 cm behind the facade, the
// door (entrances() in places.js, 1.1 m out on the pavement) straight in front of the opening.
import {frame} from './venues.js'

export const room={half:7.2,front:7.7,back:-7.7,tall:7,low:4.4,clear:.35}
// The facade lies 1.1 m behind the door point (frontageFor) and the front wall 5 cm behind the facade.
export const facade=room.front+.05,behind=facade+1.1
// The opening in the front wall and the facade, and the strip in front of it in which the walls of the houses give way.
export const door={half:.8,top:2.5,strip:1.2,side:1.3}
// How many rooms are built at once, and from how far: built within live metres, released beyond drop
// (the gap keeps a room from being built and released again at its edge), at most `most` at a time, one a check.
// Fitting is measured for the doors within scan metres.
export const budget={live:40,drop:55,most:3,perTick:1,scan:60}

// The room's frame for a door {x,z,a}: room-local x across, z out towards the street (+z), as a group turned by a.
// B1442: size {half, back} (outer half width and outer back wall) makes a smaller room for a shop (shop-room-rules.js
// sizes); f.r is the room's extent, room itself when none is given. The street wall is the same for all.
export function frameOf(d,size){
  const s=Math.sin(d.a),c=Math.cos(d.a)
  return Object.assign(frame(d.x-behind*s,d.z-behind*c,d.a),{r:size?{...room,half:size.half,back:size.back}:room})
}
// Where a world point is: 'room' within the outer walls, 'door' in the strip before the opening, else ''.
export function zone(f,x,z){
  const l=f.local(x,z),r=f.r||room
  if(Math.abs(l.x)<r.half&&l.z>r.back&&l.z<facade)return 'room'
  if(Math.abs(l.x)<door.side&&l.z>=facade&&l.z<facade+door.strip)return 'door'
  return ''
}
// How far in: 1 inside the front wall, easing to 0 at the outer end of the door strip (light and the floor ramp).
export function depth(f,x,z){
  const l=f.local(x,z),r=f.r||room
  if(Math.abs(l.x)>=r.half||l.z<=r.back||l.z>=facade&&Math.abs(l.x)>=door.side)return 0
  return Math.max(0,Math.min(1,(facade+door.strip-l.z)/(door.strip+.45)))
}
// The floor under a point: the room's own level inside, a ramp from the street up (or down) to it in the strip.
// street(x,z) is the ground of the city. Undefined outside both.
export function floorOf(f,y0,x,z,street){
  const l=f.local(x,z),r=f.r||room
  if(Math.abs(l.x)<r.half&&l.z>r.back&&l.z<facade)return y0
  if(Math.abs(l.x)<door.side&&l.z>=facade&&l.z<facade+door.strip){
    const k=(l.z-facade)/door.strip,out=f.world(l.x,facade+door.strip)
    return y0+(street(out.x,out.z)-y0)*k
  }
}

// Point in a footprint {line, holes}: inside the outline and in no courtyard.
function within(line,x,z){
  let hit=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const s=line[j],e=line[i],u=s[0],v=s[1],a=e[0],c=e[1]
    if((v>z)!==(c>z)&&x<(a-u)*(z-v)/(c-v)+u)hit=!hit
  }
  return hit
}
export const covers=(b,x,z)=>within(b.line,x,z)&&!b.holes?.some(h=>within(h,x,z))
// The points the room is checked at: a grid over its whole floor and walls, at most `step` m apart.
export function samples(f,step=.6){const out=[];all(f,step,q=>out.push(q));return out}
// The same one by one to ok, till one is not (B1982: most rooms are refused at one of the first of some 600).
function all(f,step,ok){
  const r=f.r||room,nx=Math.ceil(2*r.half/step),nz=Math.ceil((r.front-r.back)/step)
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=-r.half+2*r.half*i/nx,z=r.back+(r.front-r.back)*j/nz
    if(!ok(f.world(x,z)))return false
  }
  return true
}
// Whether the room fits in the houses at the door: every point of its floor under a house (one or several that
// stand together, so that the outside hides it all), no corner of a house poking in, and the room nowhere taller than
// the highest house over that point. houses: [{line, holes, top}] with top the roof's height above the door's ground. Gives
// {ok, h (the room's height), houses (indexes of those it stands in)}.
export function fits(f,houses){
  const near=houses.map((b,i)=>{
    if(!(b.line?.length>2))return null
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const [x,z] of b.line){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    return {b,i,x0,x1,z0,z1}
  }).filter(Boolean)
  const on=(o,x,z)=>x>=o.x0&&x<=o.x1&&z>=o.z0&&z<=o.z1&&covers(o.b,x,z)
  const used=new Set(),miss={ok:false,h:0,houses:[]}
  // Over each point the highest house there hides the room; the lowest of those tops bounds its height.
  let top=Infinity
  if(!all(f,.6,q=>{
    let over=-Infinity
    for(let n=0;n<near.length;n++){const o=near[n];if(on(o,q.x,q.z)){used.add(o.i);if(o.b.top>over)over=o.b.top}}
    if(over<top)top=over
    return over!==-Infinity
  }))return miss
  // A corner of a house inside the room could be a notch of open ground between two samples: the ground round it
  // must be covered too.
  const r=f.r||room
  const under=(x,z)=>{for(let n=0;n<near.length;n++)if(on(near[n],x,z))return true;return false}
  const clear=line=>{
    for(let k=0;k<line.length;k++){
      const x=line[k][0],z=line[k][1],l=f.local(x,z)
      if(Math.abs(l.x)>r.half||l.z<r.back||l.z>r.front)continue
      if(!under(x+.12,z)||!under(x-.12,z)||!under(x,z+.12)||!under(x,z-.12))return false
    }
    return true
  }
  for(let n=0;n<near.length;n++){
    const b=near[n].b
    if(!clear(b.line)||b.holes&&!b.holes.every(clear))return miss
  }
  const h=Math.min(room.tall,+(top-room.clear).toFixed(2))
  return h>=room.low?{ok:true,h,houses:[...used].sort((a,b)=>a-b)}:miss
}
// The level of the room's floor: just over the highest ground under it, so the ground never shows through. Null when
// the ground under it is too uneven for one floor, or too far from the street at the door for the step in.
export function level(f,ground,street){
  let hi=-Infinity,lo=Infinity
  for(const q of samples(f,1.2)){const y=ground(q.x,q.z);if(y>hi)hi=y;if(y<lo)lo=y}
  const y0=hi+.03
  return y0-lo>1.2||Math.abs(y0-street)>.45?null:+y0.toFixed(3)
}

// Which rooms to build and which to release. doors: [{id,x,z,ok}] (ok: it fits); live: the ids built now; me {x,z}.
// The nearest fitting doors within live metres are built, those built stay until beyond drop metres, never more than
// most at once; a nearer door takes the place of the farthest. At most perTick new ones a call. pin: the room the player
// is in (or at the door of), which stays whatever else is nearer.
export function plan(doors,me,live,pin=null){
  const d=q=>Math.hypot(q.x-me.x,q.z-me.z)
  const keep=doors.filter(q=>q.ok&&(q.id===pin&&live.has(pin)||d(q)<(live.has(q.id)?budget.drop:budget.live)))
    .sort((a,b)=>(b.id===pin)-(a.id===pin)||d(a)-d(b)).slice(0,budget.most)
  const ids=new Set(keep.map(q=>q.id))
  return {build:keep.filter(q=>!live.has(q.id)).slice(0,budget.perTick).map(q=>q.id),drop:[...live].filter(id=>!ids.has(id))}
}
// The cut in the facade where the door opens: centre on the facade, the facade's direction (along) and how far the
// cut reaches each way. Building walls lose their pixels inside it (lit-windows.js).
export function cutOf(f,bottom,top){
  const at=f.world(0,facade)
  return {x:at.x,z:at.z,ax:Math.cos(f.a),az:-Math.sin(f.a),half:door.half,depth:.35,bottom,top}
}
// Whether two rooms (with the strips before their doors) would take the same ground: the outlines of both as turned
// rectangles, separated on none of their four axes. Two places in one house whose rooms would meet keep their old rooms.
export function overlaps(fa,fb){
  const corners=f=>{const r=f.r||room;return [[-r.half,r.back],[r.half,r.back],[r.half,facade+door.strip],[-r.half,facade+door.strip]].map(([x,z])=>f.world(x,z))}
  const a=corners(fa),b=corners(fb)
  for(const f of [fa,fb])for(const [ux,uz] of [[Math.cos(f.a),-Math.sin(f.a)],[Math.sin(f.a),Math.cos(f.a)]]){
    const span=q=>{let lo=Infinity,hi=-Infinity;for(const {x,z} of q){const t=x*ux+z*uz;if(t<lo)lo=t;if(t>hi)hi=t}return [lo,hi]}
    const [a0,a1]=span(a),[b0,b1]=span(b)
    if(a1<=b0||b1<=a0)return false
  }
  return true
}
// The solids of the front: the wall on both sides of the opening (room-local x .8 … 7.2, inside the facade) and the
// jambs that reach 0.1 m out of it, as city.js solid() makes them (world centre, size, top, turn).
export function front(f,y0,h){
  const {half}=f.r||room,out=[],put=(x,z,w,d,top)=>{const q=f.world(x,z);out.push({x:q.x,z:q.z,w,d,h:y0+top,a:f.a,c:Math.cos(f.a),s:Math.sin(f.a)})}
  for(const s of [-1,1]){
    put(s*(door.half+half)/2,room.front-.2,half-door.half,.4,h)
    put(s*1.2,facade-.175,.8,.55,door.top+.1)
  }
  return out
}
// B1982: whether one is only passing by, faster than `than` m/s since the last call. A first call, or one after a long pause, is not.
export const hurried=(than=8)=>{
  let x0=0,z0=0,t0=-Infinity,past=false
  return (x,z,now)=>{
    const dt=(now-t0)/1000
    if(dt<.05)return past
    past=dt<2&&Math.hypot(x-x0,z-z0)>than*dt
    x0=x;z0=z;t0=now
    return past
  }
}
