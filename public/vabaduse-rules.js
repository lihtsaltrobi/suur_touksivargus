// B2067: the sunken square at Vabaduse väljak and the underpass from it to the other side of Kaarli puiestee, as they are.
// Down from the square go some thirty broad granite steps, a ramp across them and ten deep steps of light concrete where
// people skateboard. From the floor at the bottom a lit passage runs under the street, up twelve steps, to a fork: one way
// up to the park in the middle of Kaarli puiestee, the other to the corner of Roosikrantsi.
//
// Measured, from the ground points of the Land Board's ALS point cloud of 2024 (tools/pack-vabaduse.py names the sheet;
// planes fitted, 2–4 cm off the points): the steps' slope and direction, the ramp, every deep step's top and front edge, the
// strip along the east wall, the floor, the parapets' tops, the stair in the middle of Kaarli puiestee and the landing and
// upper flight at Roosikrantsi. From OpenStreetMap: the number of steps in every flight and the passage's way (its middle
// line). Worked out from both: the passage's floor (15.4 m: twelve steps up from the square's floor and twenty-six down from
// the park come out within 10 cm of each other). Estimated, as nobody outside can measure it: the passage's width and height,
// its lights and tiles, the glass front beside its mouth.
//
// Pure: the ground one stands on (city.js height), the drawing (vabaduse-art.js), the walls and the tests come from the
// same numbers. x, z in the world's metres, heights in metres above sea level; the game's are `datum` lower.
// B2078: the Victory Column's side of the square is vabaduse-column-rules.js; whoever asks by place asks here for both.
import * as C from './vabaduse-column-rules.js'
export const datum=14.8
const clamp=(v,a,b)=>v<a?a:v>b?b:v

// ---- The sunken square ----
// Its rim: the inner faces of the west, south and east walls, and in the north the line where the steps begin. Clockwise
// as seen from above with north (−z) up.
export const pit=[[541.3,551.7],[580,535.5],[586.4,535.5],[586.6,580],[541.1,574.3]]
export const RIM=.85 // the parapets' tops over the street
export const bottom=(x,z)=>13.58-.0022*(x-541)
// The broad steps: thirty-one risers (OSM) over a measured plane, whose level lines run askew to the street.
export const RISE=.1384,STEPS=31
export const slope=(x,z)=>15.452-.09407*(x-560)-.18809*(z-555) // through the middle of every tread
// Across a line from the foot of the ramp to its top: how far south-east of it a point lies. The ramp lies between two such.
const RX=555.5,RZ=568,RL=Math.hypot(25.5,32),ux=25.5/RL,uz=-32/RL
export const across=(x,z)=>-(x-RX)*uz+(z-RZ)*ux
export const RAMP=[-2.5,-.35]
export const ramp=(x,z)=>15.258-.02795*(x-560)-.1335*(z-555)
// The deep steps, from the lowest: their tops and where their front edges run (along ledge(x,z) = const.).
export const TOPS=[13.95,14.31,14.66,15.04,15.41,15.77,16.14,16.49,16.86,17.21]
export const ledge=(x,z)=>z+.184*(x-570)
export const FRONT=565.3,DEEP=2.745
export const front=k=>FRONT-DEEP*k // of the step TOPS[k]
export const EAST=584.4 // from here to the east wall a plain slope of the same concrete
export const strip=(x,z)=>15.52-.1345*(z-550)

// ---- The passage ----
// Legs of its middle line: from a to b, floors ha and hb, `steps` in between, half its width. `roof` false: open above.
const HIGH=2.5 // floor to ceiling
export const mouth=[547.6,575.1]
const bend=[546.4,578.9],foot=[542.26,583.04],top=[538.19,587.58],fork=[520.45,607.48],south=[518.6,643.9]
const PARK=[[501.2,611],[507.22,607.83],[510.49,606.11],[511.24,605.71]] // the stair to the park: its top, where it goes under the roof, its foot; the bend before it
export const LOW=13.56,FLOOR=15.42,LANDING=17.93,PARKTOP=19.22,CORNER=19.72
const edge=PARKTOP-(PARKTOP-FLOOR)*.6 // the park stair's height where the roof begins
export const legs=[
  {a:mouth,b:bend,ha:LOW,hb:LOW,half:2},
  {a:bend,b:foot,ha:LOW,hb:LOW,half:2},
  {a:foot,b:top,ha:LOW,hb:FLOOR,steps:12,half:2},
  {a:top,b:fork,ha:FLOOR,hb:FLOOR,half:2},
  {a:fork,b:south,ha:FLOOR,hb:15.98,half:2},
  {a:south,b:[518.6,646.3],ha:15.98,hb:15.98+1.95*6/11,steps:6,half:1.3},
  {a:[518.6,646.3],b:[518.6,648.3],ha:15.98+1.95*6/11,hb:LANDING,steps:5,half:1.3,open:true},
  {a:[518.6,648.3],b:[518.6,653.2],ha:LANDING,hb:LANDING,half:1.3,open:true},
  {a:[519.9,651.2],b:[523.8,651.2],ha:LANDING,hb:CORNER,steps:12,half:2,open:true},
  {a:PARK[1],b:PARK[0],ha:edge,hb:PARKTOP,steps:16,half:2.3,open:true},
  {a:PARK[2],b:PARK[1],ha:FLOOR,hb:edge,steps:10,half:2.3},
  {a:fork,b:PARK[3],ha:FLOOR,hb:FLOOR,half:2.3},
  {a:PARK[3],b:PARK[2],ha:FLOOR,hb:FLOOR,half:2.3}
]
for(const l of legs){
  l.steps??=0
  l.len=Math.hypot(l.b[0]-l.a[0],l.b[1]-l.a[1]);l.dx=(l.b[0]-l.a[0])/l.len;l.dz=(l.b[1]-l.a[1])/l.len
  l.before=l.after=0
}
// Where the way bends each of the two legs goes on a little, as far as the outer corner.
for(const [i,j] of [[0,1],[1,2],[2,3],[3,4],[11,12]]){
  const p=legs[i],q=legs[j],more=p.half*Math.tan(Math.acos(Math.min(1,p.dx*q.dx+p.dz*q.dz))/2)
  p.after=q.before=more
}
legs[0].before=.8 // to the wall of the square, which it meets askew
legs[5].before=.15 // askew to the one before it
legs[5].on=legs[10].on=legs[6].from=legs[9].from=true // two of the flights are cut in two where the roof ends
// What a leg's ceiling is s metres along it: HIGH over the floor's line (over a stair too: it goes up with it).
export const ceilingOf=(l,s)=>l.ha+(l.hb-l.ha)*clamp(s/l.len,0,1)+HIGH

const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}

// ---- Asked by place ----
// What is found at a place is left in here: numbers only, no garbage (it is asked for every foot and wheel).
//   walk: the height one goes along (on a flight the line over the treads' edges, as on Linnahall's); tread: the stone itself;
//   steps: whether it is a flight; open: nothing above; ceiling.
export const found={walk:0,tread:0,steps:false,open:true,ceiling:Infinity}
const EASE=.3 // metres before a deep step's front in which the feet and wheels go up it
export const box={x0:498,x1:588,z0:534,z1:655}
const NONE=0,PIT=1,WAY=2,FLIGHT=3
// NONE, PIT, WAY or, by the column, FLIGHT: a stair that lies over the ground as well as in it.
export function look(x,z){
  const by=C.find(x,z,found)
  if(by){found.open=true;found.ceiling=Infinity;return by===C.DITCH?PIT:FLIGHT}
  if(!(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1))return NONE
  if(z<581&&inRing(pit,x,z)){sunk(x,z);return PIT}
  let best=null,away=Infinity,at=0
  for(let i=0;i<legs.length;i++){
    const l=legs[i],u=x-l.a[0],v=z-l.a[1],s=u*l.dx+v*l.dz,c=Math.abs(u*l.dz-v*l.dx)
    if(c>l.half)continue
    if(s<-l.before-.001||s>l.len+l.after+.001)continue
    const out=s<0?-s:s>l.len?s-l.len:0
    if(out<away){away=out;best=l;at=s}
  }
  if(!best)return NONE
  const f=clamp(at/best.len,0,1),line=best.ha+(best.hb-best.ha)*f
  found.open=!!best.open;found.steps=best.steps>0&&away===0;found.ceiling=best.open?Infinity:line+HIGH
  if(!found.steps)found.walk=found.tread=line
  else{const r=(best.hb-best.ha)/best.steps;found.tread=best.ha+r*Math.min(best.steps,Math.floor(f*best.steps)+1);found.walk=line+r/2*(best.from?1:Math.min(1,at/.15));if(!best.on)found.walk=Math.min(best.hb,found.walk)}
  return WAY
}
function sunk(x,z){
  const low=bottom(x,z);let walk,tread,steps=false
  if(x>EAST)walk=tread=strip(x,z)
  else{
    const c=across(x,z)
    if(c>RAMP[1]){
      const q=ledge(x,z),k=q>FRONT?-1:Math.min(TOPS.length-1,Math.floor((FRONT-q)/DEEP))
      walk=tread=k<0?low:TOPS[k]
      if(k<TOPS.length-1){const e=q-front(k+1);if(e<EASE)walk+=(TOPS[k+1]-walk)*(1-e/EASE)}
      // Beside the ramp and the strip as well: one steps onto them from the side.
      if(c<RAMP[1]+EASE){const f=(c-RAMP[1])/EASE;walk=Math.max(low,ramp(x,z))*(1-f)+walk*f}
      else if(x>EAST-EASE){const f=(EAST-x)/EASE;walk=Math.max(low,strip(x,z))*(1-f)+walk*f}
      steps=true
    }else if(c>RAMP[0])walk=tread=ramp(x,z)
    else{
      const m=slope(x,z),k=clamp(Math.round((m-13.58)/RISE),0,STEPS)
      tread=k?13.58+k*RISE:low;walk=m+RISE/2;steps=k>0
    }
  }
  found.walk=Math.max(low,walk);found.tread=Math.max(low,tread);found.steps=steps;found.open=true;found.ceiling=Infinity
}
// The game's height for one at x,z whose feet are at y, where the street lies at `street` (a game height too). What is open
// above is the ground itself. In the passage it is the floor for whoever is under the street, and the street for everybody
// else, and for what is put there without a height.
const UNDER=1.5 // so far below the street one is under it (its floor lies 2.5 m or more below)
export function floorAt(x,z,y,street,known=true){
  if(!known)return street // the ground's data has not come yet, nor what is cut into it
  if(!(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1||x>C.box.x0&&x<C.box.x1&&z>C.box.z0&&z<C.box.z1))return street
  const at=look(x,z);if(!at)return street
  const h=found.walk-datum
  if(at===FLIGHT){const low=y!=null&&y>-Infinity&&y<h-UNDER?C.under(x,z):null;return low===null?h:low-datum}
  if(found.open)return h<street?h:street
  return y!=null&&y>-Infinity&&y<street-UNDER?h:street
}
// The walkers' ways down there (server/vabaduse.mjs), their ends on the very points of the tile's streets, which its joining
// (road-joins.js) may have moved a little. Made once for a tile's streets.
const joined=new WeakMap()
export function waysBelow({ways,plaza}){
  if(!plaza?.below)return []
  let out=joined.get(ways)
  if(!out){ // B2078: those over the square too, which are not painted on its stones
    const end=p=>{let best=2,at=p;for(const {line} of ways)for(const q of line){const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<best){best=d;at=q}}return at}
    out=plaza.below.map(w=>({...w,line:w.line.map((p,i)=>i&&i<w.line.length-1?p:end(p))}));joined.set(ways,out)
  }
  return out
}
// Whether x,z,y is under the wide stair up to the column, in the ditch.
const beneath=(x,z,y)=>{const low=C.under(x,z);return low!==null&&y>low-datum-1&&y<C.plane(C.uv(x,z)[0])-datum-UNDER}
// Whether x,z,y is in the covered part, under the street.
export function below(x,z,y){
  if(beneath(x,z,y)){found.ceiling=C.soffit(x,z);return true}
  return x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1&&look(x,z)===WAY&&!found.open&&y<found.ceiling-datum
}
// Whether x,z is on one of the two stairs by the column, where a walker's height may not be a stride old.
export const climbing=(x,z)=>x>C.box.x0&&x<C.box.x1&&z>C.box.z0&&z<504&&look(x,z)===FLIGHT
// The way of a walker there: whether x,z lies in the covered part at all.
export const covered=(x,z)=>look(x,z)===WAY&&!found.open
// For one who walks down there: 1 in the passage with room for his shoulders, -1 in its wall or the earth beside it, 0 where
// it is open above, or far from it.
export function aisle(x,z,room=.35){
  if(!(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1))return 0
  const at=look(x,z)
  if(at&&found.open)return 0
  if(at)return look(x-room,z)&&look(x+room,z)&&look(x,z-room)&&look(x,z+room)?1:-1
  for(let i=0;i<legs.length;i++){
    const l=legs[i],u=x-l.a[0],v=z-l.a[1],s=u*l.dx+v*l.dz
    if(!l.open&&s>-l.before-1&&s<l.len+l.after+1&&Math.abs(u*l.dz-v*l.dx)<l.half+2)return -1
  }
  return 0
}
// How high a head may go there: the ceiling's game height, or Infinity.
export const headroom=(x,z,y)=>below(x,z,y)?found.ceiling-datum:Infinity
// The stone a foot stands on, on a flight or a deep step near y; else null (foot-plant.js, rides.js).
export function treadAt(x,z,y){
  if(!look(x,z)||!found.steps)return null
  const h=found.tread-datum
  return Math.abs(h-y)<.6?h:null
}
export const onSteps=(x,z,y)=>treadAt(x,z,y)!==null

// ---- Built from it ----
// What is cut out of the street: convex rings, the sunken square and the open parts of the two ways up.
const quad=(l,s0,s1,half=l.half)=>{const P=(s,c)=>[l.a[0]+l.dx*s-l.dz*c,l.a[1]+l.dz*s+l.dx*c];return [P(s0,-half),P(s1,-half),P(s1,half),P(s0,half)]}
export const holes=[pit,...legs.filter(l=>l.open).map(l=>quad(l,0,l.len)),...C.holes]
// Nothing grows, stands or parks there: the open parts with a step's width round them.
export const taken=(x,z)=>C.taken(x,z)||x>box.x0-2&&x<box.x1+2&&z>box.z0-2&&z<box.z1+2&&(inRing(pit,x,z)||pit.some((a,i)=>{const b=pit[(i+1)%pit.length];return i!==0&&gap(a,b,x,z)<1.2})||
  legs.some(l=>l.open&&gap(l.a,l.b,x,z)<l.half+1.4))
// How far ahead of x,z towards (dx,dz), a unit, one of the openings begins, at most `far`: the paving of a street that is laid
// out to a house's wall ends there. Infinity: none.
export function openingAhead(x,z,dx,dz,far){
  if(Math.max(x,x+dx*far)<box.x0||Math.min(x,x+dx*far)>box.x1||Math.max(z,z+dz*far)<C.box.z0||Math.min(z,z+dz*far)>box.z1)return Infinity
  for(let d=0;d<=far;d+=.1)for(const h of holes)if(inRing(h,x+dx*d,z+dz*d))return Math.max(0,d-.1)
  return Infinity
}
function gap(a,b,x,z){const dx=b[0]-a[0],dz=b[1]-a[1],f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*f,z-a[1]-dz*f)}

// Where the passage opens in the south wall: metres along that wall from pit[3] towards pit[4].
export const doorway=[-1,1].map(side=>{
  const l=legs[0],[a,b]=[pit[3],pit[4]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ex=(b[0]-a[0])/len,ez=(b[1]-a[1])/len
  const x=l.a[0]-l.dz*side*l.half-a[0],z=l.a[1]+l.dx*side*l.half-a[1]
  return (x*l.dz-z*l.dx)/(ex*l.dz-ez*l.dx)
}).sort((a,b)=>a-b)

// Half planes: what of a convex ring lies where f(point) >= 0, f linear.
export function clip(ring,f){
  const out=[]
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],p=f(a[0],a[1]),q=f(b[0],b[1])
    if(p>=0)out.push(a)
    if(p>0&&q<0||p<0&&q>0){const t=p/(p-q);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
  }
  return out.length>2?out:[]
}
export const area=ring=>{let s=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
// The pieces of a convex ring outside another convex one (the other's edges run so that area() > 0).
export function without(ring,hole){
  const out=[];let rest=ring
  for(let i=0;i<hole.length&&rest.length;i++){
    const a=hole[i],b=hole[(i+1)%hole.length],side=(x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])
    const off=clip(rest,(x,z)=>-side(x,z));if(off.length&&Math.abs(area(off))>1e-4)out.push(off)
    rest=clip(rest,side)
  }
  return {out,inside:rest.length>0&&Math.abs(area(rest))>1e-4}
}
// The passage's walls as pieces on the floor's plan, each seen from inside: {a,b, floor and ceiling at both ends, open}. Of
// every leg both sides, cut where they run inside another leg, and the ends that lead nowhere.
export const walls=[]
{
  const inside=(x,z,self)=>inRing(pit,x,z)||legs.some(l=>{
    if(l===self)return false
    const u=x-l.a[0],v=z-l.a[1],s=u*l.dx+v*l.dz
    return Math.abs(u*l.dz-v*l.dx)<l.half-.01&&s>-l.before-.02&&s<l.len+l.after+.02
  })
  const put=(l,a,b,s0,s1)=>{
    const h=s=>l.ha+(l.hb-l.ha)*clamp(s/l.len,0,1)
    walls.push({a,b,floor:[h(s0),h(s1)],ceiling:l.open?null:[h(s0)+HIGH,h(s1)+HIGH],open:!!l.open})
  }
  const run=(l,P,from,to,at)=>{ // the stretches of a line outside every other leg, in pieces of 2 m at most
    const n=Math.max(1,Math.ceil((to-from)/.1)),step=(to-from)/n
    let start=null
    const seam=(a,b)=>{for(let i=0,q=inside(...P(b),l);i<9;i++){const m=(a+b)/2;if(inside(...P(m),l)===q)b=m;else a=m}return b} // just where it meets another leg
    for(let i=0;i<=n;i++){
      let s=from+i*step;const free=i<n&&!inside(...P(s+step/2),l)
      if(free&&start===null)start=i?seam(s-step/2,s+step/2)-.03:s
      if(!free&&start!==null){
        if(i<n)s=seam(s-step/2,s+step/2)+.03
        if(s-start>.05){const m=Math.max(1,Math.ceil((s-start)/2));for(let k=0;k<m;k++){const p=start+(s-start)*k/m,q=start+(s-start)*(k+1)/m;put(l,P(p),P(q),at(p),at(q))}}
        start=null
      }
    }
  }
  legs.forEach((l,i)=>{
    for(const side of [-1,1])run(l,s=>[l.a[0]+l.dx*s-l.dz*side*l.half,l.a[1]+l.dz*s+l.dx*side*l.half],-l.before,l.len+l.after,s=>s)
    // Across its end: where the way gets narrower, and behind the landing.
    if(i===4||i===7)run(l,c=>[l.b[0]-l.dz*c,l.b[1]+l.dx*c],-l.half,l.half,()=>l.len)
  })
}
