// B1450: speed limits and speeding, pure and tested in speeding.test.mjs. Estonia's defaults: 50 km/h in a built-up
// area, 90 outside it and 110 on a dual carriageway. B977: a street's own maxspeed from the map (way.limits, laid by
// server/signs.mjs) goes first; the signs (signs-rules.js) read the same limit, so a sign never shows another number.
// A built-up area is where houses stand close; a dual carriageway is a one-way trunk or motorway of the
// country map (tools/pack-country.mjs: [class, one way, from, to, x, z, dx, dz…], class 0 trunk).
import {unpack} from './trip-rules.js'
import {nearest} from './road-joins.js'
import {crimes} from './chase.js'

export const limits={town:50,road:90,motorway:110}
// Police let 20 km/h over pass, and one seen speeding is worth a star only once in a while.
export const margin=20,cooldown=30
export const townHouses=15,townRadius=120
const cell=500

// Houses whose first corner lies within townRadius of x,z, counted up to townHouses.
export function builtUp(blocks,x,z){
  let n=0
  for(const b of blocks){
    const [u,v]=b.line[0]
    if(Math.abs(u-x)<townRadius&&Math.abs(v-z)<townRadius&&Math.hypot(u-x,v-z)<townRadius&&++n>=townHouses)return true
  }
  return false
}
// The one-way trunk roads of the country map in a grid of segments.
export function carriageways(roads){
  const grid=new Map()
  for(const [c,one,,,...flat] of roads){
    if(c!==0||!one)continue
    const line=unpack(flat)
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i]
      for(let m=Math.floor(Math.min(a[0],b[0])/cell);m<=Math.floor(Math.max(a[0],b[0])/cell);m++)
        for(let n=Math.floor(Math.min(a[1],b[1])/cell);n<=Math.floor(Math.max(a[1],b[1])/cell);n++){
          const k=m+','+n;if(!grid.has(k))grid.set(k,[]);grid.get(k).push([a,b])
        }
    }
  }
  return grid
}
function gap([ax,az],[bx,bz],x,z){
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(ax+dx*t-x,az+dz*t-z)
}
// Within r metres of a dual carriageway (the map is simplified to about 9 m, so r is generous).
export function onCarriageway(grid,x,z,r=25){
  if(!grid)return false
  for(let m=Math.floor((x-r)/cell);m<=Math.floor((x+r)/cell);m++)for(let n=Math.floor((z-r)/cell);n<=Math.floor((z+r)/cell);n++)
    for(const [a,b] of grid.get(m+','+n)||[])if(gap(a,b,x,z)<r)return true
  return false
}
// The limit in km/h where the player drives, or null off the road. mapped: the street's own limit there (mappedNear).
export function limitAt({road,town,motorway,mapped=null}){
  if(!road)return null
  if(mapped)return mapped
  return town?limits.town:motorway?limits.motorway:limits.road
}
// B977: the limit the map gives a street (way.limits [[from, to, km/h]...], metres along its line) at s, else null.
export const mappedAt=(way,s)=>{for(const [a,b,v] of way?.limits||[])if(s>=a-.5&&s<=b+.5)return v;return null}
// The mapped limit of the car street (5 m and wider) whose carriageway x, z lies on (within a metre of its edge): the
// nearest one's, else null.
export function mappedNear(ways,x,z){
  let best=null,bd=Infinity
  for(const w of ways){
    if(w.width<5||!(w.line?.length>1))continue
    const r=w.width/2+1
    let lo=Infinity,hi=-Infinity,lz=Infinity,hz=-Infinity
    for(const [u,v] of w.line){if(u<lo)lo=u;if(u>hi)hi=u;if(v<lz)lz=v;if(v>hz)hz=v}
    if(x<lo-r||x>hi+r||z<lz-r||z>hz+r)continue
    const n=nearest(w.line,[x,z])
    if(n.g<r&&n.g<bd){bd=n.g;best=mappedAt(w,n.s)}
  }
  return best
}
// Whether police who see the player now give a star: far enough over the limit and not within the cooldown
// of the last speeding star (seconds).
export function speeding(kmh,limit,now,last=-Infinity){
  return limit!=null&&kmh>limit+margin&&now-last>=cooldown
}
// The chase after one look: s is {wanted,crime,last}; seen says police have the player in sight (B851).
// A star is one at most, and a worse crime keeps its name on the chase. Returns null when nothing changes.
export function ticket(s,kmh,limit,now,seen){
  if(!seen||!speeding(kmh,limit,now,s.last))return null
  return {wanted:Math.max(s.wanted,10),crime:s.wanted>0?s.crime:crimes.speeding,last:now}
}
