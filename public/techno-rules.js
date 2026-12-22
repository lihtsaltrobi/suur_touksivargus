// B1660: Tulika 9/11 in Kristiine, where hard techno plays round the clock and a few people dance before the
// door. Pure rules, so node tests can import them: where the door is, how loud the loop is at a distance, who
// dances where, and the loop's events on the clock everybody shares, so every client hears the same bar and
// sees the same step. techno.js builds the door and the dancers and makes the sound.
import {headingOf} from './facing.js'
import {project} from './projection.js'

export const name='Tulika 9/11',who=name+' · techno'
// Maa- ja Ruumiamet's In-ADS reference point of Tulika tn 11 (the 9/11 pair shares the yard), WGS84 lon, lat.
export const lonLat=[24.718685,59.430460]
const [x,z]=project(lonLat)
export const venue={x,z}
export const bpm=145,beat=60/bpm,step=beat/4 // sixteenths
// Built within build metres of the door, heard within hear, the sound nodes let go beyond quiet, dropped beyond drop;
// the dancers move only within watch.
export const reach={build:220,hear:90,quiet:130,drop:280,watch:120}
// How loud the loop is at a distance: full by the door, gone at reach.hear, a club through a wall rather than a stadium.
export const loudness=m=>m>=reach.hear?0:m<=8?1:(reach.hear-m)/(reach.hear-8)
// Whether a point lies inside a footprint (a ring of [x,z] points), by counting the edges a ray crosses.
export function inside(line,x,z){
  let hit=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const [xi,zi]=line[i],[xj,zj]=line[j]
    if(zi>z!==zj>z&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)hit=!hit
  }
  return hit
}
// The distance from a point to a polyline.
export function distanceTo(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [x0,z0]=line[i-1],[x1,z1]=line[i],dx=x1-x0,dz=z1-z0,len=dx*dx+dz*dz
    const t=len?Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/len)):0
    best=Math.min(best,Math.hypot(x-x0-dx*t,z-z0-dz*t))
  }
  return best
}
// Where the door stands. The address point is the middle of the house, so the door goes to the middle of the
// house's wall nearest a street, a step outside it, with its front to the street. Without a house round the
// point (open ground, or the tile not loaded yet) the point itself serves. a is the door group's turn: its
// front (local +z) then points along the wall's outward normal.
export const stepOut=2.2
export function doorAt(point,blocks=[],ways=[]){
  const house=blocks.find(b=>Array.isArray(b.line)&&b.line.length>=3&&inside(b.line,point.x,point.z))
  if(!house)return {x:point.x,z:point.z,a:0,nx:0,nz:1,found:false}
  const L=house.line,cx=L.reduce((s,q)=>s+q[0],0)/L.length,cz=L.reduce((s,q)=>s+q[1],0)/L.length
  let best=null
  for(let i=1;i<L.length;i++){
    const [x0,z0]=L[i-1],[x1,z1]=L[i],mx=(x0+x1)/2,mz=(z0+z1)/2,len=Math.hypot(x1-x0,z1-z0)
    if(len<1.5)continue
    const d=ways.length?Math.min(...ways.map(w=>distanceTo(w.line,mx,mz))):-len
    if(!best||d<best.d)best={d,mx,mz,x0,z0,x1,z1,len}
  }
  if(!best)return {x:point.x,z:point.z,a:0,nx:0,nz:1,found:false}
  let nx=-(best.z1-best.z0)/best.len,nz=(best.x1-best.x0)/best.len
  if((best.mx-cx)*nx+(best.mz-cz)*nz<0){nx=-nx;nz=-nz}
  return {x:best.mx+nx*stepOut,z:best.mz+nz*stepOut,a:Math.atan2(nx,nz),nx,nz,found:true}
}
// Who dances: a row of figures along the wall on both sides of the door, on the pavement, facing the street,
// each with a look, a move and a phase of their own. door carries the wall's outward normal (nx, nz); the row
// runs along the wall, a short step out from the door's line.
export const crowd=6,rowGap=1.5
export function dancers(seed=7,door={x:venue.x,z:venue.z,nx:0,nz:1}){
  const tx=-door.nz,tz=door.nx,out=[],a=headingOf(door.nx,door.nz)
  for(let i=0;i<crowd;i++){
    const side=i%2?1:-1,along=side*(1.6+Math.floor(i/2)*rowGap),outward=.2+(i%3)*.35
    out.push({x:door.x+tx*along+door.nx*outward,z:door.z+tz*along+door.nz*outward,a,seed:seed*31+i*7,move:1+i%3,phase:i*.37})
  }
  return out
}
// The loop's events between two clock times, in seconds, each with the time it sounds: the kick on every beat,
// a hat on every sixteenth (open on the off-beat), a clap on two and four, a saw bass between the kicks that
// jumps an octave every fourth bar, and a rumble on the first beat of every fourth bar. Steps count from the
// clock's zero, so the events never depend on who asks.
const notes=[33,33,45,33,36,33,40,38]
export function due(from,to){
  const out=[]
  for(let s=Math.ceil(from/step);s*step<to;s++){
    const t=s*step,bar=Math.floor(s/16),k=s%16
    if(k%4===0)out.push({when:t,v:'kick'})
    out.push({when:t,v:'hat',open:k%4===2,g:k%4===2?.3:k%2?.08:.14})
    if(k===4||k===12)out.push({when:t,v:'clap'})
    if(k%2===1)out.push({when:t,v:'bass',n:notes[(k-1)/2]+(bar%8>=4?12:0)})
    if(k===0&&bar%4===0)out.push({when:t,v:'rumble'})
  }
  return out
}
